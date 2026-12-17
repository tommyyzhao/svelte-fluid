/*
 * svelte-fluid — FluidEngine
 *
 * GPU Eulerian stable-fluids solver following:
 * - Jos Stam, "Stable Fluids", SIGGRAPH 1999.
 * - Jos Stam, "Real-Time Fluid Dynamics for Games", GDC 2003.
 * - Mark Harris, "Fast Fluid Dynamics Simulation on the GPU", GPU Gems Ch. 38, 2004.
 *   https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu
 *
 * MIT License — Copyright (c) 2026 svelte-fluid contributors.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 *
 * --------------------------------------------------------------------------
 * Architectural notes:
 *  - This is a per-instance class. There is *no* module-level mutable state.
 *  - WebGL context, framebuffers, programs, listener set, frame subscription,
 *    RNG and pointer state are all owned by the instance and freed by
 *    `dispose()`. The only shared object is the GL-free frame scheduler, which
 *    drives every instance from one requestAnimationFrame (ADR 0080).
 *  - The Svelte component owns layout measurement; explicit resize transitions
 *    preserve the context and persistent fields without reading DOM layout.
 *  - All randomness is routed through a seeded RNG so reconstruction and
 *    context restore reproduce the configured opening scene.
 */

import { openingCoverage } from './opening-coverage.js';
import type { DoubleFBO, ExtInfo, FBO, ResolvedConfig } from './internal-types.js';
import { flowDyeAt, flowPulseGain, validateFlowSourceClock } from './flow-source-clock.js';
import type {
	ContainerShape,
	DissipationCurve,
	DyeAdvection,
	FlowConfig,
	FlowForce,
	FlowGridField,
	FlowOutlet,
	FlowScalarField,
	FlowSource,
	FluidConfig,
	FluidHandle,
	InitialFillConfig,
	PerformanceAction,
	PerformanceState,
	PerformanceTier,
	PointerMode,
	PresetSplat,
	PrescribedFlowField,
	RGB
} from './engine-types.js';
import {
	nextContinuousOverloadMs,
	nextFrameTimeEmaMs,
	performanceGovernorStep,
	sanitizePerformanceFrameSampleMs
} from './performance-governor.js';
import {
	type BlitFn,
	type GL,
	type ProgramWrap,
	Material,
	compileShader,
	correctRadius,
	createBlit,
	createDoubleFBO,
	createFBO,
	createProgram,
	disposeDoubleFBO,
	disposeFBO,
	finishProgram,
	linkDone,
	getResolution,
	getTextureScale,
	getWebGLContext,
	makeProgram,
	resizeDoubleFBO,
	wrap,
	WebGLUnavailableError
} from './gl-utils.js';
import { type DitheringTexture, createDitheringTexture } from './dithering.js';
import {
	type Pointer,
	DEFAULT_POINTER_DT,
	PointerSlots,
	boundCoalesced,
	clampToCanvas,
	computePointerStickPlan,
	createPointer,
	pointerDeltaToSimTexels,
	pressureScale,
	recordPointerMove,
	seedHoverPointer,
	updatePointerDownData,
	updatePointerUpData
} from './pointer.js';
import { type Rng, HSVtoRGB, generateColor, mulberry32, normalizeColor, randomSeed } from './rng.js';
import { fitDrawingBufferSize } from './resolution.js';
import { flowCanDriveSolver } from './solver-activity.js';
import { SETTLE_CHECKS, SETTLE_CHECK_INTERVAL, hasContinuousDriver, dyeVisibilityGain, heightVisibilityScale, isInertSolver, isQuiet, isQuietFlags } from './settle.js';
import { blurMaskData } from './sticky-blur.js';
import { createFrameGate, subscribeFrame } from './frame-scheduler.js';
import { notifyHost } from './notify-host.js';
import { acquireGlHost, releaseGlHost } from './gl-host.js';
import type { GlHost, GlHostInstance } from './gl-host.js';
import { JUMP_FLOOD_SOURCES, JumpFlood, startJumpFloodPrograms, supportsJumpFlood } from './jump-flood.js';
import {
	MAX_COALESCED_PER_EVENT,
	MAX_AUTO_SPLAT_COUNT,
	MAX_INITIAL_SPLATS,
	enqueueRandomSplats,
	isFiniteSplat,
	randomSplatsThisFrame,
	withoutNonFiniteConfig
} from './input-bounds.js';
import {
	containerShapeEqual,
	stickyMaskEqual,
	containerMask,
	maskAreaFraction,
	obstructionsEqual,
	obstructionMask,
	bakeSolidNeighborData,
	bakeSolidClearanceData,
	type MaskContext
} from './container-shapes.js';
import * as S from './shaders.js';
import * as T from './tracer-shaders.js';
import { FlowTracers, TRACERS, validateTracers, type TracerPrograms } from './tracers.js';
import { VORTICITY_ADAPTIVE_LO, VORTICITY_ADAPTIVE_HI } from './shaders.js';
import {
	EngineProfiler,
	createTimerQueryAdapter,
	estimateTextureBytes,
	type EngineProfileSnapshot,
	type ProfileEnvironment,
	type ProfileGroup,
	type ProfileLifecyclePhase,
	type ProfileResources
} from './engine-profiler.js';
import { OUTLINE_CSS_PX, contrastFloorFor, outlineColorFor } from './contrast.js';
import { adaptiveVorticityWeight, vorticityNormalizationScale } from './vorticity-normalization.js';
import { trackFps, untrackFps, type FpsCounter } from './fps-debug.js';

/**
 * Context tiers (ADR-0093). A new WebGL2 engine gets its own context while
 * fewer than OWN_CONTEXT_LIMIT engines hold one; later ones share the
 * gl-host context. Own contexts present by a zero-copy swap, while shared
 * ones pay a snapshot copy (+0.45 ms at DPR 2, +0.7 ms at DPR 3 per frame).
 * 8 leaves headroom under Chrome's ~16-context cap for the model-engine host
 * and third-party WebGL. This is a page-wide slot count, not GL state.
 * ponytail: fixed K. Upgrade path: adapt K to measured headroom, or drop
 * tiers if transferToImageBitmap is proven crash-free on current Chrome
 * (ADR-0088), making shared present zero-copy.
 */
const OWN_CONTEXT_LIMIT = 8;
let ownContextEngines = 0;
/**
 * A canvas keeps the tier of its first engine: once it is a 'bitmaprenderer'
 * it can never take a WebGL context, and an own canvas already holds one. Only
 * a canvas's first engine consults the count, so a rebuilt own canvas may push
 * the count past OWN_CONTEXT_LIMIT; it holds that context anyway.
 */
const canvasTiers = new WeakMap<HTMLCanvasElement, 'own' | 'shared'>();
type ContextTier = 'auto' | 'shared' | 'own';
let forcedTier: ContextTier = 'auto';

/** @internal Test hook: force the next engines' tier (`true` = shared, `false` = own). */
export function _setContextTier(tier: ContextTier | boolean): void {
	forcedTier = tier === true ? 'shared' : tier === false ? 'own' : tier;
}

/** @internal Live engines holding their own context (tests). */
export function _ownContextEngines(): number {
	return ownContextEngines;
}

const FLOW_SOURCE_BATCH_SIZE = 4;
const FLOW_OUTLET_BATCH_SIZE = 4;
const POINTER_SPLAT_BATCH_SIZE = 16;

function canUseGpuSvgMask(
	ext: Pick<ExtInfo, 'isWebGL2'> | undefined,
	useMacCormack: boolean,
	config: ResolvedConfig
): boolean {
	const shape = config.CONTAINER_SHAPE;
	return (
		ext?.isWebGL2 === true &&
		!useMacCormack &&
		!config.FLOW &&
		!(config.OBSTRUCTIONS && config.OBSTRUCTIONS.length) &&
		shape?.type === 'svgPath' &&
		!!shape.d
	);
}

function canUseThermalMrt(
	ext: Pick<ExtInfo, 'isWebGL2' | 'supportLinearFiltering'> | undefined,
	config: ResolvedConfig
): boolean {
	return (
		ext?.isWebGL2 === true &&
		ext?.supportLinearFiltering === true &&
		concentrationDyeActive(config) &&
		!config.STICKY &&
		!(config.OBSTRUCTIONS && config.OBSTRUCTIONS.length) &&
		(hasThermalFlow(config.FLOW) || !!config.FLOW?.visualization?.emission)
	);
}

/** Shared-host cache arguments for a display material variant. */
function displayProgramArgs(keywords: string[]): [string, string, string, string[]] {
	return ['fluid:display', S.baseVertexShader, S.displayShaderSource, keywords];
}

const CORE_PROGRAM_NAMES = [
	'copy',
	'clear',
	'splat',
	'advection',
	'divergence',
	'curl',
	'vorticity',
	'viscosity',
	'wallFriction',
	'pressure',
	'pressureJacobi2',
	'gradientSubtract',
	'settleMax'
] as const;

const OPTIONAL_PROGRAM_NAMES = [
	'blur',
	'bloomPrefilter',
	'bloomBlur',
	'bloomFinal',
	'sunraysMask',
	'sunrays',
	'advectionMacCormack',
	'dyeAdvectionMacCormack',
	'initialFill',
	'ambientDrift',
	'pointerSplat',
	'flowSource',
	'thermalAdvection',
	'thermalAdvectionMrt',
	'thermalCopy',
	'scalarDiffusion',
	'scalarDiffusionExtract',
	'scalarDiffusionMerge',
	'viscosityJacobi2',
	'scalarRadiation',
	'emission',
	'flowOutlet',
	'flowOutletReduce',
	'flowOutletRelax',
	'flowForce',
	'flowDisturbance',
	'tracerUpdate',
	'tracerSplat',
	'tracerProbe',
	'prescribedField',
	'applyMask',
	'solidMaskFromCoverage',
	'solidNeighborsFromMask',
	'glass'
] as const;

type CoreProgramName = (typeof CORE_PROGRAM_NAMES)[number];
type OptionalProgramName = (typeof OPTIONAL_PROGRAM_NAMES)[number];
type EngineProgramName = CoreProgramName | OptionalProgramName;

interface FlowSourceBatchEntry {
	kind: 0 | 1 | 2;
	profile: 0 | 1;
	fromX: number;
	fromY: number;
	toX: number;
	toY: number;
	rectX: number;
	rectY: number;
	rectW: number;
	rectH: number;
	color: RGB;
	radius: number;
	dose: number;
	inflow?: number;
	rate?: number;
	channels?: RGB;
}

interface FlowOutletBatchEntry {
	edge: 0 | 1 | 2 | 3;
	from: number;
	to: number;
	width: number;
	keep: number;
}

/**
 * @internal Display keyword for a `distortionField`; `null` keeps the original
 * velocity shader byte-identical. Throws on anything else so a typo cannot
 * silently fall back to another look.
 */
export function distortionFieldKeyword(mode: unknown): 'DISTORTION_ACCEL' | 'DISTORTION_PGRAD' | null {
	if (mode === 'velocity') return null;
	if (mode === 'acceleration') return 'DISTORTION_ACCEL';
	if (mode === 'pressure') return 'DISTORTION_PGRAD';
	throw new RangeError(`svelte-fluid: unknown distortion field ${String(mode)}`);
}

// ponytail: softness (the k in a / (|a| + k)) and the per-mode gain are fixed
// constants; not tunable. Expose `distortionSoftness` if users ask. The gain
// makes one `distortionPower` look comparably strong across fields (ADR 0131);
// velocity stays 1 and uses the original shader line.
const DISTORTION_SOFTNESS = 60;
const DISTORTION_GAIN = { pressure: 4, acceleration: 3, velocity: 1 } as const;

type ReadField = 'velocity' | 'dye' | 'pressure' | 'divergence' | 'curl' | 'scalar' | 'emission';

type ResourceInitMode = 'fresh' | 'preserve';

interface ReadFieldOptions {
	components?: 1 | 2 | 3 | 4;
}

/** @internal */
export interface ReadFieldResult {
	readonly data: Float32Array;
	readonly width: number;
	readonly height: number;
	readonly components: number;
}

/* -------------------------------------------------------------------------- */
/*                                  Defaults                                  */
/* -------------------------------------------------------------------------- */

/** @internal Exported for tests — not part of the public API. */
export const DEFAULTS: ResolvedConfig = {
	SIM_RESOLUTION: 128,
	DYE_RESOLUTION: 1024,
	DENSITY_DISSIPATION: 1,
	INITIAL_DENSITY_DISSIPATION: 1,
	INITIAL_DENSITY_DISSIPATION_DURATION: 0,
	INITIAL_DENSITY_DISSIPATION_CURVE: 'linear' as const,
	INTERACTION_DENSITY_DISSIPATION: null,
	DENSITY_LOCK_TARGET: null,
	DYE_ADVECTION: 'semilagrangian' as const,
	DYE_MIX_MODE: 'additive' as const,
	COLOR_RAMP: null,
	COLOR_RAMP_RANGE: [0, 1] as [number, number],
	POINTER_MODE: 'splat' as const,
	STIR_RADIUS: null,
	STIR_FORCE: null,
	AMBIENT_DRIFT: 0,
	INITIAL_FILL: null,
	VELOCITY_DISSIPATION: 0.2,
	ADVECTION_SCHEME: 'semilagrangian' as const,
	MAX_TIME_STEP: 1 / 60,
	SUBSTEPS: 1,
	VISCOSITY: 0,
	VISCOSITY_ITERATIONS: 8,
	WALL_FRICTION: 0,
	WALL_FRICTION_WIDTH: 1,
	PRESSURE: 0.8,
	PRESSURE_ITERATIONS: 20,
	AUTO_PERFORMANCE: false,
	AUTO_PERFORMANCE_TARGET_FRAME_MS: 1000 / 60,
	AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS: 8,
	AUTO_PERFORMANCE_MIN_SUBSTEPS: 1,
	CURL: 30,
	VORTICITY_ADAPTIVE: 0,
	SPLAT_RADIUS: 0.15,
	SPLAT_FORCE: 2200,
	SHADING: true,
	SPECULAR: 0,
	REFRACTION: 0,
	COLORFUL: true,
	COLOR_UPDATE_SPEED: 10,
	MAX_FPS: 0,
	PAUSED: false,
	BACK_COLOR: { r: 0, g: 0, b: 0 },
	INITIAL_BACK_COLOR: null,
	INITIAL_BACK_COLOR_DURATION: 0,
	TRANSPARENT: false,
	CLIP_BACK_COLOR: false,
	MIN_CONTRAST: 0,
	CONTRAST_MODE: 'floor',
	CONTRAST_COLOR: null,
	TONE_MAPPING: 'none' as const,
	BLOOM: true,
	BLOOM_ITERATIONS: 8,
	BLOOM_RESOLUTION: 256,
	BLOOM_INTENSITY: 0.8,
	BLOOM_THRESHOLD: 0.6,
	BLOOM_SOFT_KNEE: 0.7,
	SUNRAYS: true,
	SUNRAYS_RESOLUTION: 196,
	SUNRAYS_WEIGHT: 1.0,
	INITIAL_SPLAT_MIN: 5,
	INITIAL_SPLAT_MAX: 25,
	INITIAL_SPLAT_RADIUS: null,
	INITIAL_SPLAT_DENSITY: null,
	INITIAL_SPLAT_INTENSITY: null,
	INITIAL_SPLAT_DISTRIBUTION: 'random' as const,
	POINTER_INPUT: true,
	POINTER_TARGET: 'canvas' as const,
	SPLAT_ON_HOVER: false,
	SPLAT_ON_CLICK: false,
	HOVER_DWELL_DELAY: null,
	HOVER_DWELL_DURATION: 3,
	SEED: 0,
	REQUIRE_HARDWARE_ACCELERATION: false,
	AUTO_SPLAT_RATE: 0,
	AUTO_SPLAT_COUNT: 1,
	AUTO_SPLAT_COLOR: null,
	AUTO_SPLAT_VELOCITY_X: 0,
	AUTO_SPLAT_VELOCITY_Y: 0,
	AUTO_SPLAT_CENTER_Y: 0.5,
	AUTO_SPLAT_CENTER_X: 0.5,
	AUTO_SPLAT_EVEN_X: false,
	AUTO_SPLAT_SWIRL: 0,
	AUTO_SPLAT_BAND_HEIGHT: 0.1,
	AUTO_SPLAT_BAND_WIDTH: 1.0,
	CONTAINER_SHAPE: null,
	GLASS: false,
	GLASS_THICKNESS: 0.04,
	GLASS_REFRACTION: 0.4,
	GLASS_REFLECTIVITY: 0.12,
	GLASS_CHROMATIC: 0.15,
	REVEAL: false,
	REVEAL_SENSITIVITY: 0.1,
	REVEAL_CURVE: 0.5,
	REVEAL_COVER_COLOR: { r: 1, g: 1, b: 1 },
	REVEAL_COVER_IMAGE_URL: null,
	REVEAL_COVER_FIT: 'cover' as const,
	REVEAL_COVER_SCALE: 1.0,
	REVEAL_ACCENT_COLOR: { r: 0.05, g: 0.16, b: 0.32 },
	REVEAL_FRINGE_COLOR: { r: 0.6, g: 0.7, b: 0.85 },
	REVEAL_HAS_ACCENT_COLOR: false,
	REVEAL_HAS_FRINGE_COLOR: false,
	DISTORTION: false,
	DISTORTION_POWER: 0.4,
	DISTORTION_FIELD: 'pressure' as const,
	DISTORTION_IMAGE_URL: null,
	DISTORTION_FIT: 'cover' as const,
	DISTORTION_SCALE: 1.0,
	DISTORTION_BLEED_X: 0,
	DISTORTION_BLEED_Y: 0,
	OPEN_BOUNDARY: false,
	STICKY: false,
	STICKY_MASK: null,
	STICKY_STRENGTH: 0.9,
	STICKY_PRESSURE: 0.15,
	STICKY_AMPLIFY: 0.3,
	OBSTRUCTIONS: null,
	OBSTRUCTION_COLOR: null,
	FLOW: null
};
/**
 * @internal Exported for tests. Resolve a runtime patch against the committed
 * config. Construct-only fields are carried over unchanged: the opening scene
 * is replayed from the committed config on context restore, so a later patch
 * must not change what that replay paints.
 */
export function resolvePatch(patch: FluidConfig, current: ResolvedConfig): ResolvedConfig {
	const next = resolveConfig(patch, current);
	next.ADVECTION_SCHEME = current.ADVECTION_SCHEME;
	next.SEED = current.SEED;
	next.INITIAL_SPLAT_MIN = current.INITIAL_SPLAT_MIN;
	next.INITIAL_SPLAT_MAX = current.INITIAL_SPLAT_MAX;
	next.INITIAL_SPLAT_RADIUS = current.INITIAL_SPLAT_RADIUS;
	next.INITIAL_SPLAT_DENSITY = current.INITIAL_SPLAT_DENSITY;
	next.INITIAL_SPLAT_INTENSITY = current.INITIAL_SPLAT_INTENSITY;
	next.INITIAL_SPLAT_DISTRIBUTION = current.INITIAL_SPLAT_DISTRIBUTION;
	next.REQUIRE_HARDWARE_ACCELERATION = current.REQUIRE_HARDWARE_ACCELERATION;
	return next;
}

/** @internal Exported for tests — not part of the public API. */
export function resolveConfig(input: FluidConfig | undefined, base: ResolvedConfig): ResolvedConfig {
	const out: ResolvedConfig = { ...base };
	if (!input) return out;
	input = withoutNonFiniteConfig(input);
	const splatCount = (value: number, max: number) => Math.max(0, Math.min(max, Math.floor(value)));
	if (input.simResolution !== undefined) out.SIM_RESOLUTION = input.simResolution;
	if (input.dyeResolution !== undefined) out.DYE_RESOLUTION = input.dyeResolution;
	if (input.densityDissipation !== undefined) {
		out.DENSITY_DISSIPATION = input.densityDissipation;
		// Default `initialDensityDissipation` to match the steady-state
		// value so existing consumers see no behavior change.
		if (input.initialDensityDissipation === undefined) {
			out.INITIAL_DENSITY_DISSIPATION = input.densityDissipation;
		}
	}
	if (input.initialDensityDissipation !== undefined) out.INITIAL_DENSITY_DISSIPATION = input.initialDensityDissipation;
	if (input.initialDensityDissipationDuration !== undefined)
		out.INITIAL_DENSITY_DISSIPATION_DURATION = input.initialDensityDissipationDuration;
	if (
		input.initialDensityDissipationCurve === 'linear' ||
		input.initialDensityDissipationCurve === 'easeOut' ||
		input.initialDensityDissipationCurve === 'exp' ||
		input.initialDensityDissipationCurve === 'step'
	) {
		out.INITIAL_DENSITY_DISSIPATION_CURVE = input.initialDensityDissipationCurve;
	}
	if (input.interactionDensityDissipation !== undefined) {
		out.INTERACTION_DENSITY_DISSIPATION =
			input.interactionDensityDissipation === null || input.interactionDensityDissipation < 0
				? null
				: input.interactionDensityDissipation;
	}
	if (input.densityLockTarget !== undefined) {
		out.DENSITY_LOCK_TARGET =
			input.densityLockTarget === null || !(input.densityLockTarget > 0) ? null : input.densityLockTarget;
	}
	if (input.dyeAdvection === 'marbled' || input.dyeAdvection === 'maccormack' || input.dyeAdvection === 'semilagrangian') {
		out.DYE_ADVECTION = input.dyeAdvection;
	}
	if (input.dyeMixMode === 'additive' || input.dyeMixMode === 'paint') {
		out.DYE_MIX_MODE = input.dyeMixMode;
	}
	if (input.colorRamp !== undefined) {
		if (input.colorRamp === null || input.colorRamp.length === 0) {
			out.COLOR_RAMP = null;
		} else {
			const clean: RGB[] = [];
			for (let i = 0; i < Math.min(8, input.colorRamp.length); i++) {
				const c = input.colorRamp[i];
				if (c && Number.isFinite(c.r) && Number.isFinite(c.g) && Number.isFinite(c.b)) {
					clean.push({ r: Math.max(0, c.r), g: Math.max(0, c.g), b: Math.max(0, c.b) });
				}
			}
			out.COLOR_RAMP = clean.length >= 2 ? clean : null;
		}
	}
	if (
		input.colorRampRange !== undefined &&
		Array.isArray(input.colorRampRange) &&
		input.colorRampRange.length === 2 &&
		Number.isFinite(input.colorRampRange[0]) &&
		Number.isFinite(input.colorRampRange[1])
	) {
		out.COLOR_RAMP_RANGE = [input.colorRampRange[0], input.colorRampRange[1]];
	}
	if (input.pointerMode === 'splat' || input.pointerMode === 'stir' || input.pointerMode === 'hybrid') {
		out.POINTER_MODE = input.pointerMode;
	}
	if (input.stirRadius !== undefined) {
		out.STIR_RADIUS = input.stirRadius === null || !(input.stirRadius > 0) ? null : input.stirRadius;
	}
	if (input.stirForce !== undefined) {
		out.STIR_FORCE = input.stirForce === null || !(input.stirForce >= 0) ? null : input.stirForce;
	}
	if (input.ambientDrift !== undefined) {
		out.AMBIENT_DRIFT = Math.max(0, input.ambientDrift);
	}
	if (input.initialFill !== undefined) {
		if (input.initialFill === null) {
			out.INITIAL_FILL = null;
		} else {
			const fill = input.initialFill;
			const cleanColors = fill.colors
				?.slice(0, 6)
				.filter((c) => c && Number.isFinite(c.r) && Number.isFinite(c.g) && Number.isFinite(c.b))
				.map((c) => ({ r: Math.max(0, c.r), g: Math.max(0, c.g), b: Math.max(0, c.b) }));
			const hot =
				fill.hotColor &&
				Number.isFinite(fill.hotColor.r) &&
				Number.isFinite(fill.hotColor.g) &&
				Number.isFinite(fill.hotColor.b)
					? { r: Math.max(0, fill.hotColor.r), g: Math.max(0, fill.hotColor.g), b: Math.max(0, fill.hotColor.b) }
					: undefined;
			out.INITIAL_FILL = {
				mode: fill.mode === 'energy' ? 'energy' : 'palette',
				hotColor: hot,
				colors: cleanColors && cleanColors.length > 0 ? cleanColors : undefined,
				intensity:
					fill.intensity !== undefined && Number.isFinite(fill.intensity) ? Math.max(0.05, fill.intensity) : undefined,
				scale: fill.scale !== undefined && Number.isFinite(fill.scale) ? Math.max(0.1, fill.scale) : undefined,
				contrast: fill.contrast !== undefined && Number.isFinite(fill.contrast) ? clamp01(fill.contrast) : undefined,
				swirl: fill.swirl !== undefined && Number.isFinite(fill.swirl) ? Math.max(0, fill.swirl) : undefined
			};
		}
	}
	if (input.velocityDissipation !== undefined) out.VELOCITY_DISSIPATION = input.velocityDissipation;
	if (input.advectionScheme !== undefined)
		out.ADVECTION_SCHEME = input.advectionScheme === 'maccormack' ? 'maccormack' : 'semilagrangian';
	if (input.maxTimeStep !== undefined) out.MAX_TIME_STEP = Math.max(0.001, input.maxTimeStep);
	if (input.substeps !== undefined) out.SUBSTEPS = Math.max(1, Math.min(8, Math.floor(input.substeps)));
	if (input.viscosity !== undefined) out.VISCOSITY = Math.max(0, input.viscosity);
	if (input.viscosityIterations !== undefined)
		out.VISCOSITY_ITERATIONS = Math.max(0, Math.min(40, Math.floor(input.viscosityIterations)));
	if (input.wallFriction !== undefined) out.WALL_FRICTION = Math.max(0, Math.min(1, input.wallFriction));
	if (input.wallFrictionWidth !== undefined)
		out.WALL_FRICTION_WIDTH = Math.max(0, Math.min(4, input.wallFrictionWidth));
	if (input.pressure !== undefined) out.PRESSURE = input.pressure;
	if (input.pressureIterations !== undefined) out.PRESSURE_ITERATIONS = input.pressureIterations;
	if (input.autoPerformance !== undefined) out.AUTO_PERFORMANCE = input.autoPerformance;
	if (
		input.autoPerformanceTargetFrameMs !== undefined &&
		Number.isFinite(input.autoPerformanceTargetFrameMs)
	) {
		out.AUTO_PERFORMANCE_TARGET_FRAME_MS = Math.max(
			1,
			Math.min(1000, input.autoPerformanceTargetFrameMs)
		);
	}
	if (input.autoPerformanceMinPressureIterations !== undefined)
		out.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS = Math.max(
			0,
			Math.floor(input.autoPerformanceMinPressureIterations)
		);
	if (input.autoPerformanceMinSubsteps !== undefined)
		out.AUTO_PERFORMANCE_MIN_SUBSTEPS = Math.max(1, Math.min(8, Math.floor(input.autoPerformanceMinSubsteps)));
	if (input.curl !== undefined) out.CURL = input.curl;
	if (input.vorticityAdaptive !== undefined) {
		out.VORTICITY_ADAPTIVE = clamp01(input.vorticityAdaptive);
	}
	if (input.splatRadius !== undefined) out.SPLAT_RADIUS = input.splatRadius;
	if (input.splatForce !== undefined) out.SPLAT_FORCE = input.splatForce;
	if (input.shading !== undefined) out.SHADING = input.shading;
	if (input.specular !== undefined) out.SPECULAR = clamp01(input.specular);
	if (input.refraction !== undefined) out.REFRACTION = clamp01(input.refraction);
	if (input.colorful !== undefined) out.COLORFUL = input.colorful;
	if (input.colorUpdateSpeed !== undefined) out.COLOR_UPDATE_SPEED = input.colorUpdateSpeed;
	if (input.maxFps === null) out.MAX_FPS = 0;
	else if (input.maxFps !== undefined && input.maxFps >= 0) out.MAX_FPS = input.maxFps;
	if (input.paused !== undefined) out.PAUSED = input.paused;
	if (input.backColor !== undefined) out.BACK_COLOR = input.backColor;
	if (input.initialBackColor !== undefined) {
		out.INITIAL_BACK_COLOR = input.initialBackColor === null ? null : input.initialBackColor;
	}
	if (input.initialBackColorDuration !== undefined) {
		out.INITIAL_BACK_COLOR_DURATION =
			Number.isFinite(input.initialBackColorDuration) && input.initialBackColorDuration > 0
				? input.initialBackColorDuration
				: 0;
	}
	if (input.transparent !== undefined) out.TRANSPARENT = input.transparent;
	if (input.clipBackColor !== undefined) out.CLIP_BACK_COLOR = input.clipBackColor;
	if (input.minContrast !== undefined) out.MIN_CONTRAST = Number.isFinite(input.minContrast) ? Math.min(21, Math.max(0, input.minContrast)) : 0;
	if (input.contrastMode === 'floor' || input.contrastMode === 'outline') out.CONTRAST_MODE = input.contrastMode;
	if (input.contrastColor !== undefined) out.CONTRAST_COLOR = input.contrastColor ?? null;
	if (input.toneMapping === 'neutral' || input.toneMapping === 'agx' || input.toneMapping === 'none')
		out.TONE_MAPPING = input.toneMapping;
	if (input.bloom !== undefined) out.BLOOM = input.bloom;
	if (input.bloomIterations !== undefined) out.BLOOM_ITERATIONS = input.bloomIterations;
	if (input.bloomResolution !== undefined) out.BLOOM_RESOLUTION = input.bloomResolution;
	if (input.bloomIntensity !== undefined) out.BLOOM_INTENSITY = input.bloomIntensity;
	if (input.bloomThreshold !== undefined) out.BLOOM_THRESHOLD = input.bloomThreshold;
	if (input.bloomSoftKnee !== undefined) out.BLOOM_SOFT_KNEE = input.bloomSoftKnee;
	if (input.sunrays !== undefined) out.SUNRAYS = input.sunrays;
	if (input.sunraysResolution !== undefined) out.SUNRAYS_RESOLUTION = input.sunraysResolution;
	if (input.sunraysWeight !== undefined) out.SUNRAYS_WEIGHT = input.sunraysWeight;
	if (input.initialSplatCountMin !== undefined)
		out.INITIAL_SPLAT_MIN = splatCount(input.initialSplatCountMin, MAX_INITIAL_SPLATS);
	if (input.initialSplatCountMax !== undefined)
		out.INITIAL_SPLAT_MAX = splatCount(input.initialSplatCountMax, MAX_INITIAL_SPLATS);
	if (input.initialSplatCount !== undefined) {
		out.INITIAL_SPLAT_MIN = splatCount(input.initialSplatCount, MAX_INITIAL_SPLATS);
		out.INITIAL_SPLAT_MAX = out.INITIAL_SPLAT_MIN;
	}
	if (input.initialSplatRadius !== undefined) {
		out.INITIAL_SPLAT_RADIUS =
			input.initialSplatRadius === null || !(input.initialSplatRadius > 0) ? null : input.initialSplatRadius;
	}
	if (input.initialSplatDensity !== undefined) {
		out.INITIAL_SPLAT_DENSITY =
			input.initialSplatDensity === null || !(input.initialSplatDensity > 0) ? null : input.initialSplatDensity;
	}
	if (input.initialSplatIntensity !== undefined) {
		out.INITIAL_SPLAT_INTENSITY =
			input.initialSplatIntensity === null || !Number.isFinite(input.initialSplatIntensity) || input.initialSplatIntensity <= 0
				? null
				: Math.min(20, Math.max(0.1, input.initialSplatIntensity));
	}
	if (input.initialSplatDistribution === 'random' || input.initialSplatDistribution === 'stratified') {
		out.INITIAL_SPLAT_DISTRIBUTION = input.initialSplatDistribution;
	}
	if (input.pointerInput !== undefined) out.POINTER_INPUT = input.pointerInput;
	if (input.pointerTarget !== undefined) out.POINTER_TARGET = input.pointerTarget;
	if (input.splatOnHover !== undefined) out.SPLAT_ON_HOVER = input.splatOnHover;
	if (input.splatOnClick !== undefined) out.SPLAT_ON_CLICK = input.splatOnClick;
	if (input.hoverDwellDelay !== undefined) {
		out.HOVER_DWELL_DELAY =
			input.hoverDwellDelay === null || !(input.hoverDwellDelay > 0) ? null : input.hoverDwellDelay;
	}
	if (
		input.hoverDwellDuration !== undefined &&
		Number.isFinite(input.hoverDwellDuration) &&
		input.hoverDwellDuration >= 0
	) {
		out.HOVER_DWELL_DURATION = input.hoverDwellDuration;
	}
	if (input.seed !== undefined) out.SEED = input.seed >>> 0;
	if (input.requireHardwareAcceleration !== undefined)
		out.REQUIRE_HARDWARE_ACCELERATION = input.requireHardwareAcceleration;
	if (input.autoSplatRate !== undefined) out.AUTO_SPLAT_RATE = input.autoSplatRate;
	if (input.autoSplatCount !== undefined) out.AUTO_SPLAT_COUNT = splatCount(input.autoSplatCount, MAX_AUTO_SPLAT_COUNT);
	if (input.autoSplatColor !== undefined) out.AUTO_SPLAT_COLOR = input.autoSplatColor;
	if (input.autoSplatVelocityX !== undefined) out.AUTO_SPLAT_VELOCITY_X = input.autoSplatVelocityX;
	if (input.autoSplatVelocityY !== undefined) out.AUTO_SPLAT_VELOCITY_Y = input.autoSplatVelocityY;
	if (input.autoSplatCenterY !== undefined) out.AUTO_SPLAT_CENTER_Y = Math.max(0, Math.min(1, input.autoSplatCenterY));
	if (input.autoSplatCenterX !== undefined) out.AUTO_SPLAT_CENTER_X = Math.max(0, Math.min(1, input.autoSplatCenterX));
	if (input.autoSplatEvenX !== undefined) out.AUTO_SPLAT_EVEN_X = input.autoSplatEvenX;
	if (input.autoSplatSwirl !== undefined) out.AUTO_SPLAT_SWIRL = input.autoSplatSwirl;
	if (input.autoSplatBandHeight !== undefined) out.AUTO_SPLAT_BAND_HEIGHT = input.autoSplatBandHeight;
	if (input.autoSplatBandWidth !== undefined) out.AUTO_SPLAT_BAND_WIDTH = input.autoSplatBandWidth;
	if (input.containerShape !== undefined) out.CONTAINER_SHAPE = input.containerShape ?? null;
	if (input.glass !== undefined) out.GLASS = input.glass;
	if (input.glassThickness !== undefined) out.GLASS_THICKNESS = input.glassThickness;
	if (input.glassRefraction !== undefined) out.GLASS_REFRACTION = input.glassRefraction;
	if (input.glassReflectivity !== undefined) out.GLASS_REFLECTIVITY = input.glassReflectivity;
	if (input.glassChromatic !== undefined) out.GLASS_CHROMATIC = input.glassChromatic;
	if (input.reveal !== undefined) out.REVEAL = input.reveal;

	if (input.revealSensitivity !== undefined) out.REVEAL_SENSITIVITY = input.revealSensitivity;
	if (input.revealCurve !== undefined) out.REVEAL_CURVE = input.revealCurve;
	if (input.revealCoverColor !== undefined) out.REVEAL_COVER_COLOR = input.revealCoverColor;
	if (input.revealCoverImageUrl !== undefined) out.REVEAL_COVER_IMAGE_URL = input.revealCoverImageUrl || null;
	if (input.revealCoverFit !== undefined) {
		if (input.revealCoverFit !== 'cover' && input.revealCoverFit !== 'contain' && input.revealCoverFit !== 'tile') {
			throw new RangeError(`svelte-fluid: unknown revealCoverFit "${String(input.revealCoverFit)}"`);
		}
		out.REVEAL_COVER_FIT = input.revealCoverFit;
	}
	if (input.revealCoverScale !== undefined) out.REVEAL_COVER_SCALE = Math.max(0.01, input.revealCoverScale);
	if (input.revealAccentColor !== undefined) {
		if (input.revealAccentColor === null) {
			out.REVEAL_ACCENT_COLOR = DEFAULTS.REVEAL_ACCENT_COLOR;
			out.REVEAL_HAS_ACCENT_COLOR = false;
		} else {
			out.REVEAL_ACCENT_COLOR = input.revealAccentColor;
			out.REVEAL_HAS_ACCENT_COLOR = true;
		}
	}
	if (input.revealFringeColor !== undefined) {
		if (input.revealFringeColor === null) {
			out.REVEAL_FRINGE_COLOR = DEFAULTS.REVEAL_FRINGE_COLOR;
			out.REVEAL_HAS_FRINGE_COLOR = false;
		} else {
			out.REVEAL_FRINGE_COLOR = input.revealFringeColor;
			out.REVEAL_HAS_FRINGE_COLOR = true;
		}
	}
	if (input.distortion !== undefined) out.DISTORTION = input.distortion;
	if (input.distortionPower !== undefined) out.DISTORTION_POWER = input.distortionPower;
	if (input.distortionField !== undefined) {
		distortionFieldKeyword(input.distortionField);
		out.DISTORTION_FIELD = input.distortionField;
	}
	if (input.distortionImageUrl !== undefined) out.DISTORTION_IMAGE_URL = input.distortionImageUrl ?? null;
	if (input.distortionFit !== undefined) out.DISTORTION_FIT = input.distortionFit;
	if (input.distortionScale !== undefined) out.DISTORTION_SCALE = input.distortionScale;
	if (input.distortionBleedX !== undefined) out.DISTORTION_BLEED_X = Math.max(0, Math.min(0.5, input.distortionBleedX));
	if (input.distortionBleedY !== undefined) out.DISTORTION_BLEED_Y = Math.max(0, Math.min(0.5, input.distortionBleedY));
	if (input.openBoundary !== undefined) out.OPEN_BOUNDARY = input.openBoundary;
	if (input.sticky !== undefined) out.STICKY = input.sticky;
	if (input.stickyMask !== undefined) out.STICKY_MASK = input.stickyMask ?? null;
	if (input.stickyStrength !== undefined) out.STICKY_STRENGTH = input.stickyStrength;
	if (input.stickyPressure !== undefined) out.STICKY_PRESSURE = input.stickyPressure;
	if (input.stickyAmplify !== undefined) out.STICKY_AMPLIFY = input.stickyAmplify;
	if (input.obstructions !== undefined) out.OBSTRUCTIONS = input.obstructions ?? null;
	if (input.obstructionColor !== undefined) out.OBSTRUCTION_COLOR = input.obstructionColor ?? null;
	if (input.flow !== undefined) {
		validateThermalFlow(input.flow);
		out.FLOW = input.flow ?? null;
	}
	validateTracers(out.FLOW);
	return out;
}

function prescribedGridFieldEqual(a: FlowGridField | undefined, b: FlowGridField | undefined): boolean {
	if (!a && !b) return true;
	if (!a || !b) return false;
	return (
		a.width === b.width &&
		a.height === b.height &&
		(a.scale ?? null) === (b.scale ?? null) &&
		(a.version ?? null) === (b.version ?? null) &&
		a.data === b.data
	);
}

function prescribedFlowEqual(a: FlowConfig['prescribed'], b: FlowConfig['prescribed']): boolean {
	if (!a && !b) return true;
	if (!a || !b) return false;
	if (a.kind !== b.kind) return false;
	if (a.kind === 'grid' && b.kind === 'grid') {
		const aKeys = Object.keys(a.scalars ?? {}).sort();
		const bKeys = Object.keys(b.scalars ?? {}).sort();
		return (
			prescribedGridFieldEqual(a.velocity, b.velocity) &&
			aKeys.length === bKeys.length &&
			aKeys.every((key, i) => key === bKeys[i] && prescribedGridFieldEqual(a.scalars?.[key], b.scalars?.[key]))
		);
	}
	return false;
}

function flowScalarChannel(name: string | undefined, fields?: ReadonlyArray<FlowScalarField>): number {
	const n = name ?? fields?.[0]?.name ?? 'temperature';
	if (n === 'temperature') return 0;
	if (n === 'ink') return 1;
	const idx = fields?.findIndex((f) => f.name === n) ?? -1;
	if (idx >= 0) return Math.min(idx, 2);
	return 2;
}

function needsOutletRelax(flow: FlowConfig | null | undefined): boolean {
	return !!flow?.outlets?.some((outlet) => outlet.clearVelocity && outlet.velocity === 'relax');
}

function needsScalarFBOForFlow(flow: FlowConfig | null | undefined): boolean {
	if (!flow) return false;
	if (flow.visualization?.emission) return true;
	if (flow.scalarFields && flow.scalarFields.length > 0) return true;
	if (flow.visualization?.colorBy === 'temperature' || flow.visualization?.colorBy === 'scalar') return true;
	if (flow.sources?.some((s) => s.scalars && Object.keys(s.scalars).length > 0)) return true;
	if (flow.forces?.some((f) => f.kind === 'buoyancy')) return true;
	if (flow.prescribed && flow.prescribed.kind === 'grid' && flow.prescribed.scalars) return true;
	return false;
}

/** @internal Validate new thermal options before any GPU transition. */
export function validateThermalFlow(flow: FlowConfig | null | undefined): void {
	const nonnegative = (value: number | undefined, name: string) => {
		if (value !== undefined && (!Number.isFinite(value) || value < 0)) throw new RangeError(`svelte-fluid: ${name} must be finite and non-negative`);
	};
	if (flow?.walls !== undefined && flow.walls !== 'free-slip' && flow.walls !== 'no-slip') throw new RangeError('svelte-fluid: invalid flow.walls');
	for (const field of flow?.scalarFields ?? []) {
		nonnegative(field.diffusivity, 'diffusivity');
		nonnegative(field.radiativeCooling, 'radiativeCooling');
		if (field.diffusionIterations !== undefined && (!Number.isInteger(field.diffusionIterations) || field.diffusionIterations < 1)) throw new RangeError('svelte-fluid: diffusionIterations must be a positive integer');
		if (field.temperatureRatio !== undefined && (!Number.isFinite(field.temperatureRatio) || field.temperatureRatio < 1.01)) throw new RangeError('svelte-fluid: temperatureRatio must be at least 1.01');
		if (field.wall !== undefined && field.wall !== 'insulated' && field.wall !== 'isothermal') throw new RangeError('svelte-fluid: invalid thermal wall');
	}
	for (const outlet of flow?.outlets ?? []) {
		if (outlet.velocity !== undefined && outlet.velocity !== 'damp' && outlet.velocity !== 'relax') throw new RangeError('svelte-fluid: outlet.velocity must be damp or relax');
		if (outlet.relaxRate !== undefined && (!Number.isFinite(outlet.relaxRate) || outlet.relaxRate <= 0)) throw new RangeError('svelte-fluid: outlet.relaxRate must be finite and positive');
	}
	for (const force of flow?.forces ?? []) {
		if (force.kind !== 'disturbance') continue;
		if (!Number.isFinite(force.acceleration) || force.acceleration < 0) throw new RangeError('svelte-fluid: disturbance.acceleration must be finite and non-negative');
		if (!Number.isFinite(force.correlationTime) || force.correlationTime <= 0) throw new RangeError('svelte-fluid: disturbance.correlationTime must be finite and positive');
		if (!Number.isFinite(force.scale) || force.scale <= 0) throw new RangeError('svelte-fluid: disturbance.scale must be finite and positive');
		if (force.seed !== undefined && (!Number.isInteger(force.seed) || force.seed < 0 || force.seed > 65535)) throw new RangeError('svelte-fluid: disturbance.seed must be an integer in 0–65535');
		const r = force.region;
		if (r !== undefined && (!r || ![r.x, r.y, r.width, r.height].every(Number.isFinite) || r.width <= 0 || r.height <= 0 || r.x < 0 || r.y < 0 || r.x + r.width > 1 || r.y + r.height > 1)) throw new RangeError('svelte-fluid: disturbance.region must be a positive rectangle inside [0, 1]');
	}
	const absorption = flow?.visualization?.absorption;
	const emission = flow?.visualization?.emission;
	if (absorption) {
		if (emission) throw new RangeError('svelte-fluid: absorption and emission are mutually exclusive');
		if (!Array.isArray(absorption.absorbance) || absorption.absorbance.length !== 3) throw new RangeError('svelte-fluid: absorption requires three RGB absorbance vectors');
		for (const color of [...absorption.absorbance, absorption.backlight ?? { r: 1, g: 1, b: 1 }]) {
			if (!color || ![color.r, color.g, color.b].every((value) => Number.isFinite(value) && value >= 0)) throw new RangeError('svelte-fluid: absorption RGB must be finite and non-negative');
		}
	}
	if (emission) {
		nonnegative(emission.intensity, 'emission.intensity');
		nonnegative(emission.excitation, 'emission.excitation');
		if (!Number.isFinite(emission.intensity) || !Number.isFinite(emission.excitation) || !emission.scalar) throw new RangeError('svelte-fluid: emission requires scalar, intensity and excitation');
	}
	for (const source of flow?.sources ?? []) {
		validateFlowSourceClock(source);
		if (!source.inflow) continue;
		nonnegative(source.rate, 'inflow.rate');
		for (const value of Object.values(source.scalars ?? {})) nonnegative(value, 'inflow scalar');
		for (const value of Object.values(source.dye ?? {})) nonnegative(value, 'inflow dye');
	}
}

function thermalFields(flow: FlowConfig | null | undefined): readonly FlowScalarField[] {
	return (flow?.scalarFields ?? []).filter((field) => field.diffusivity !== undefined || field.wall !== undefined || field.radiativeCooling !== undefined || field.temperatureRatio !== undefined || flow?.visualization?.emission?.scalar === field.name);
}

function hasThermalFlow(flow: FlowConfig | null | undefined): boolean {
	return thermalFields(flow).length > 0 || !!flow?.visualization?.emission;
}

function needsThermalRhs(flow: FlowConfig | null | undefined): boolean {
	return !!flow?.scalarFields?.some((field) => field.diffusivity !== undefined);
}

function emissionActive(config: ResolvedConfig): boolean {
	return !!config.FLOW?.visualization?.emission && !config.REVEAL && !config.DISTORTION;
}

function absorptionActive(config: ResolvedConfig): boolean {
	return !!config.FLOW?.visualization?.absorption && !config.REVEAL && !config.DISTORTION;
}

function concentrationDyeActive(config: ResolvedConfig): boolean {
	return emissionActive(config) || absorptionActive(config);
}

function scalarDissipationForField(field: FlowScalarField | undefined, fallback: number): number {
	const dissipation = field?.dissipation ?? fallback;
	return field?.advection === 'low-dissipation' ? dissipation * 0.35 : dissipation;
}

function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

/** @internal Exported for deterministic timing-policy tests. */
export function clampSimulationDeltaSeconds(
	frameSeconds: number,
	maxTimeStep: number,
	requestedSubsteps: number
): number {
	return Math.min(frameSeconds, maxTimeStep * requestedSubsteps);
}

// Single-sourced in shaders.ts (alongside the GLSL that consumes them) to keep
// the GLSL band, this TypeScript mirror, and the tests from drifting apart.
// Imported above for local default-parameter use; re-exported so existing
// importers (and tests) that read these from FluidEngine keep working.
export { VORTICITY_ADAPTIVE_LO, VORTICITY_ADAPTIVE_HI };

/**
 * Resolution-aware viscosity coefficient used at the CPU-facing uniform site.
 *
 * We keep the old formula at N_actual = N_ref (screen-isotropic default resolution)
 * so existing default-presets stay byte-identical while preserving O(N^2)-invariant
 * diffusion behavior as sim resolution changes.
 */
export function viscosityAlpha(viscosity: number, dt: number, width: number, height: number, nRef = DEFAULTS.SIM_RESOLUTION): number {
	const nActual = Math.min(width, height);
	return viscosity * dt * Math.max(width, height) * (nActual / nRef);
}

/**
 * Resolution-aware vorticity confinement gain multiplier.
 *
 * This keeps the default-resolution gain unchanged and scales confinement strength
 * with 1/N when sim resolution increases, matching the same screen-space cell
 * size convention as viscosity scaling.
 */
export function curlScale(curl: number, width: number, height: number, nRef = DEFAULTS.SIM_RESOLUTION): number {
	const nActual = Math.min(width, height);
	if (nActual <= 0) return curl;
	// Never amplify curl on coarse grids (N < nRef); doing so destabilizes explicit
	// vorticity confinement on small button/badge surfaces (e.g. simResolution=24..48).
	return curl * Math.min(1, nRef / nActual);
}

/**
 * Keep vorticity confinement byte-identical when adaptive mix is 0, and
 * progressively gate the legacy magnitude only where local rotation is strong.
 *
 * `curlSample` is the legacy vorticity field value from `curlShader`, where
 * the actual vorticity magnitude is `2 * curlSample`.
 */
export function adaptiveConfinementMagnitude(
	curl: number,
	curlSample: number,
	adaptiveMix: number,
	lo = VORTICITY_ADAPTIVE_LO,
	hi = VORTICITY_ADAPTIVE_HI,
	width = DEFAULTS.SIM_RESOLUTION,
	height = DEFAULTS.SIM_RESOLUTION
): number {
	const epsLegacy = curl * curlSample;
	if (adaptiveMix <= 0 || lo >= hi) {
		return epsLegacy;
	}

	const scale = adaptiveVorticityWeight(curlSample, width, height, lo, hi);
	const epsAdaptive = epsLegacy * scale;
	const mix = clamp01(adaptiveMix);
	return epsLegacy + (epsAdaptive - epsLegacy) * mix;
}

/**
 * Compute the boundary confinement attenuation from pre-baked face-solidity flags.
 *
 * Neighbors are stored in rgba order L/R/T/B with binary values; any solid
 * adjacent face suppresses confinement for that cell by attenuating the force
 * all the way to zero.
 */
export function solidNeighborConfinementAttenuation(left: number, right: number, top: number, bottom: number): number {
	return clamp01(1.0 - Math.max(Math.max(left, right), Math.max(top, bottom)));
}

/* -------------------------------------------------------------------------- */
/*                                FluidEngine                                 */
/* -------------------------------------------------------------------------- */

export interface FluidEngineOptions {
	canvas: HTMLCanvasElement;
	config?: FluidConfig;
	/** @internal Construct without auto-starting the requestAnimationFrame loop. */
	autoStart?: boolean;
	/**
	 * @internal Never wait on a shader link in the constructor: if links are
	 * still compiling (KHR_parallel_shader_compile), the frame loop finishes
	 * construction once they are done. Any GL-touching call finishes it first,
	 * synchronously. A cold link set can block the main thread 100+ ms.
	 */
	deferInit?: boolean;
	/**
	 * @internal Whole-frame benchmark instrumentation. Uses disjoint timer
	 * queries when available and an explicit CPU submission-time fallback.
	 */
	instrument?: boolean | 'cpu';
	/**
	 * @internal Bench/test override for {@link FluidConfig.advectionScheme}. This
	 * keeps the readback harness able to A/B schemes without mutating scene config.
	 */
	advectionScheme?: 'semilagrangian' | 'maccormack';
	/**
	 * @internal Called once when the shared frame scheduler evicts this engine
	 * because a frame threw. The engine stays stopped (no retry loop); the host
	 * decides how to surface it (ADR 0085).
	 */
	onFrameError?: (error: unknown) => void;
	/**
	 * Prefer the shared WebGL2 host immediately rather than consuming one of
	 * the dedicated per-canvas context slots. Recommended for small UI controls
	 * (`FluidButton`, `FluidText`, micro-widgets) so full-size simulations keep
	 * zero-copy dedicated contexts and shared widgets reuse cached shaders.
	 */
	preferSharedContext?: boolean;
}

/** Fixed opening-settle length for the reduced-motion still frame (ADR 0085). */
const STILL_STEPS = 60;
const STILL_DT = 1 / 60;
// Upper texel bound where paired Jacobi outperforms single-pass; shared by pressure and no-slip viscosity.
const PAIRED_JACOBI_MAX_TEXELS = 330_672;

const VELOCITY_SNAPSHOT_VERTEX = `#version 300 es
in vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }`;
const VELOCITY_SNAPSHOT_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D source;
uniform vec2 outputSize;
out vec4 result;
void main() {
	vec2 n = vec2(textureSize(source, 0));
	vec2 lo = floor(gl_FragCoord.xy) * n / outputSize;
	vec2 hi = (floor(gl_FragCoord.xy) + 1.0) * n / outputSize;
	vec2 sum = vec2(0.0);
	// Exact area/box average of piecewise-constant texels, including fractional edges.
	// Explicit texelFetch avoids hardware linear-filter and extension dependence.
	for (int y = int(floor(lo.y)); y < int(ceil(hi.y)); y++) {
		for (int x = int(floor(lo.x)); x < int(ceil(hi.x)); x++) {
			vec2 w = max(vec2(0.0), min(hi, vec2(x + 1, y + 1)) - max(lo, vec2(x, y)));
			sum += texelFetch(source, clamp(ivec2(x, y), ivec2(0), ivec2(n) - 1), 0).xy * w.x * w.y;
		}
	}
	// Advection traces dt * velocity * simTexelSize: normalize each axis separately.
	result = vec4(sum / ((hi.x - lo.x) * (hi.y - lo.y)) / n, 0.0, 0.0);
}`;

export class FluidEngine implements FluidHandle {
	// --- Owned references ---
	private canvas: HTMLCanvasElement;
	private gl!: GL;
	private ext!: ExtInfo;
	/**
	 * Shared WebGL2 host (ADR-0082/0093): one hidden context and program cache
	 * for every instance. Null on the per-canvas path (WebGL1, a canvas that
	 * already holds another context, or requireHardwareAcceleration).
	 */
	private host: GlHost | null = null;
	private readonly hostInstance: GlHostInstance;
	/** >0 while inside host.run(); nested entry points must not reset its state. */
	private glDepth = 0;
	/** Holds one of the OWN_CONTEXT_LIMIT own-context slots until dispose. */
	private ownSlot = false;
	private readonly preferSharedContext: boolean;
	private lastPresent: Promise<void> = Promise.resolve();
	/** A shared-host transition failed: terminal for this instance only. */
	private failed = false;
	private config: ResolvedConfig;
	private rng: Rng;
	// Bucket-D input is retained as an immutable value snapshot solely so a
	// context restore can rebuild the same opening scene as construction.
	private readonly openingPresetSplats: readonly PresetSplat[];

	// --- GL buffers ---
	private vertexBuffer!: WebGLBuffer;
	private indexBuffer!: WebGLBuffer;
	private blit!: BlitFn;

	// --- Shaders kept for dispose ---
	private baseVertexShader!: WebGLShader;
	private baseVertexShader300: WebGLShader | null = null;
	private blurVertexShader!: WebGLShader;
	private fragmentShaders: WebGLShader[] = [];

	// --- Programs ---
	private blurProgram!: ProgramWrap;
	private copyProgram!: ProgramWrap;
	private clearProgram!: ProgramWrap;
	private bloomPrefilterProgram!: ProgramWrap;
	private bloomBlurProgram!: ProgramWrap;
	private bloomFinalProgram!: ProgramWrap;
	private sunraysMaskProgram!: ProgramWrap;
	private sunraysProgram!: ProgramWrap;
	private splatProgram!: ProgramWrap;
	private advectionProgram!: ProgramWrap;
	private advectionMacCormackProgram!: ProgramWrap;
	private dyeAdvectionMacCormackProgram!: ProgramWrap;
	private initialFillProgram!: ProgramWrap;
	private ambientDriftProgram!: ProgramWrap;
	private divergenceProgram!: ProgramWrap;
	private curlProgram!: ProgramWrap;
	private vorticityProgram!: ProgramWrap;
	private viscosityProgram!: ProgramWrap;
	private viscosityJacobi2Program!: ProgramWrap;
	private wallFrictionProgram!: ProgramWrap;
	private pressureProgram!: ProgramWrap;
	private pressureJacobi2Program!: ProgramWrap;
	private gradientSubtractProgram!: ProgramWrap;
	private settleMaxProgram!: ProgramWrap;
	private pointerSplatProgram!: ProgramWrap;
	private pointerSplatFailed = false;
	private pointerSegBuf = new Float32Array(POINTER_SPLAT_BATCH_SIZE * 4);
	private pointerVelBuf = new Float32Array(POINTER_SPLAT_BATCH_SIZE * 2);
	private flowSourceProgram!: ProgramWrap;
	private thermalAdvectionProgram!: ProgramWrap;
	private thermalAdvectionMrtProgram!: ProgramWrap;
	private thermalCopyProgram!: ProgramWrap;
	private scalarDiffusionProgram!: ProgramWrap;
	private scalarDiffusionExtractProgram!: ProgramWrap;
	private scalarDiffusionMergeProgram!: ProgramWrap;
	private scalarRadiationProgram!: ProgramWrap;
	private emissionProgram!: ProgramWrap;
	private flowOutletProgram!: ProgramWrap;
	private flowOutletReduceProgram!: ProgramWrap;
	private flowOutletRelaxProgram!: ProgramWrap;
	/** ADR 0125: transient scaled section sums, columns then rows; absent on legacy scenes. */
	private outletReduceChains: [FBO[], FBO[]] = [[], []];
	private flowForceProgram!: ProgramWrap;
	private flowDisturbanceProgram!: ProgramWrap;
	private tracerPrograms: Partial<TracerPrograms> = {};
	private tracerVertices: Partial<Record<'tracerUpdate' | 'tracerSplat' | 'tracerProbe', WebGLShader>> = {};
	private tracers: FlowTracers | null = null;
	private tracerFailure: string | null = null;
	private tracerWarned = false;
	private tracerDisplayMaterial: Material | null = null;
	private prescribedFieldProgram!: ProgramWrap;
	private displayMaterial!: Material;
	private applyMaskProgram!: ProgramWrap;
	private solidMaskFromCoverageProgram!: ProgramWrap;
	private solidNeighborsFromMaskProgram!: ProgramWrap;
	private glassProgram!: ProgramWrap;

	// --- Reveal cover image texture ---
	private revealCoverTexture: WebGLTexture | null = null;
	private revealCoverImgRatio = 1.0;
	private revealCoverLoadedUrl: string | null = null;
	private revealCoverReady = false;
	private revealCoverTextureW = 0;
	private revealCoverTextureH = 0;

	// --- Distortion image texture ---
	private distortionTexture: WebGLTexture | null = null;
	private distortionImgRatio = 1.0;
	private distortionLoadedUrl: string | null = null;
	private distortionTextureW = 0;
	private distortionTextureH = 0;
	/** Velocity at the previous presented frame; allocated only in 'acceleration' mode. */
	private accelPrev: FBO | null = null;
	/** False until accelPrev holds a presented frame, so the first frame has a = 0. */
	private accelValid = false;
	/** Solver time (simTime) at which accelPrev was captured. */
	private accelSnapTime = 0;
	private lastStepDt = 1 / 60;

	// --- Prescribed grid textures (8-bit encoded, decoded in shader) ---
	private prescribedVelocityTexture: WebGLTexture | null = null;
	private prescribedVelocityScale = 1;
	private prescribedScalarTexture: WebGLTexture | null = null;
	private prescribedScalarScale = 1;

	// --- Mask texture for svgPath shapes ---
	private maskTexture: WebGLTexture | null = null;
	private maskData: Uint8Array | null = null;
	private maskW = 0;
	private maskH = 0;
	private maskAreaFractionCache = 1.0;
	private maskCanvas: OffscreenCanvas | HTMLCanvasElement | null = null;
	private maskCanvasCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
	private maskPathProbe: { path: Path2D; fillRule: CanvasFillRule; width: number; height: number } | null = null;

	// --- Jump-flood signed distance fields (ADR-0084, WebGL2 only) ---
	// Built from the coverage masks when they change; R16F, in mask texels,
	// negative inside. Programs and seed buffers are created on first use.
	private jumpFlood: JumpFlood | null = null;
	private containerSdf: FBO | null = null;
	private obstructionSdf: FBO | null = null;

	// --- Sticky mask texture ---
	private stickyMaskTexture: WebGLTexture | null = null;
	private stickyFallbackTexture: WebGLTexture | null = null;
	private stickyMaskW = 0;
	private stickyMaskH = 0;

	// --- Combined interior-obstruction mask (union of all obstructions) ---
	private obstructionMaskTexture: WebGLTexture | null = null;
	private obstructionMaskData: Uint8Array | null = null;
	private obstructionMaskW = 0;
	private obstructionMaskH = 0;

	// --- Combined solid mask for pressure/projection (container exterior + obstructions) ---
	private solidMaskTexture: WebGLTexture | null = null;
	private solidMaskFBO: FBO | null = null;
	private solidMaskData: Uint8Array | null = null;
	private solidMaskW = 0;
	private solidMaskH = 0;

	// --- Precomputed neighbor-solidity (face apertures) at sim resolution ---
	// One RGBA fetch replaces four per-fragment solidAt probes (epic 0001 1b).
	private solidNeighborTexture: WebGLTexture | null = null;
	private solidNeighborFBO: FBO | null = null;
	// Conservative MacCormack trace/stencil clearance at sim resolution.
	private solidClearanceTexture: WebGLTexture | null = null;

	// --- Framebuffers ---
	private dye!: DoubleFBO;
	private dyeFloat = false;
	private velocity!: DoubleFBO;
	private velocitySource!: FBO;
	private divergence!: FBO;
	private curlFBO!: FBO;
	/** ADR 0099 max-pool chains (8x per pass down to 1x1), rebuilt when the field size changes. */
	private settleVelocityChain: FBO[] = [];
	private settleDyeChain: FBO[] = [];
	/** Async probe readback: 2 RGBA float pixels (velocity max, dye max). */
	private settlePbo: WebGLBuffer | null = null;
	private velocitySnapshotTarget: FBO | null = null;
	private velocitySnapshotProgram: ProgramWrap | null = null;
	private velocitySnapshotEpoch = 0;
	private velocitySnapshotSequence = 0;
	private velocitySnapshotSlots: {
		buffer: WebGLBuffer;
		sync: WebGLSync | null;
		tick: number;
		sequence: number;
	}[] = [];
	private settleProbe: { sync: WebGLSync | null; epoch: number; velocityLevel: number; dyeLevel: number; bytes: boolean; inert: boolean; ready?: boolean } | null = null;
	/** Changed fields or eligibility invalidate any probe already in flight. */
	private settleEpoch = 0;
	private settlePixels = new Float32Array(8);
	private settleBytes = new Uint8Array(8);
	private settleByteTargets = new WeakSet<FBO>();
	private lockProbe: { sync: WebGLSync | null; epoch: number; dyeLevel: number; bytes: boolean; scale: number; ready?: boolean } | null = null;
	private lockPbo: WebGLBuffer | null = null;
	private lockPixels = new Float32Array(4);
	private lockBytes = new Uint8Array(4);
	private lockEpoch = 0;
	private lockCheckFrames = 0;
	private manualDecayLock = false;
	private targetDecayLock = false;
	private colorRampBuffer = new Float32Array(24);
	private initialFillPaletteBuffer = new Float32Array(18);
	/** Internal capability seam; re-evaluated for every snapshot, including after restore. */
	private canReadSettleFloat(): boolean {
		return this.ext.isWebGL2 && this.gl.getExtension('EXT_color_buffer_float') !== null;
	}
	private pressure!: DoubleFBO;
	private scalar: DoubleFBO | null = null;
	private scalarFloat = false;
	private scalarRhs: FBO | null = null;
	private scalarDiffusionRhs: FBO | null = null;
	private scalarDiffusion: DoubleFBO | null = null;
	private scalarAdvected: FBO | null = null;
	private dyeAdvected: FBO | null = null;
	private marbleSource: FBO | null = null;
	private marbleCaptured = false;
	private thermalMrtFbo: WebGLFramebuffer | null = null;
	private pairThermalAdvection = false;
	private emission: FBO | null = null;
	private bloom: FBO | null = null;
	private bloomFramebuffers: FBO[] = [];
	private sunrays: FBO | null = null;
	private sunraysTemp: FBO | null = null;
	private sceneFBO: FBO | null = null;
	private ditheringTexture!: DitheringTexture;

	// --- Runtime state ---
	private pointers: Pointer[] = [createPointer()];
	/** Random splats requested but not yet run; bounded by input-bounds.ts. */
	private pendingRandomSplats = 0;
	private lastUpdateTime = 0;
	/** Unclamped wall-clock frame interval (s) for pointer speed estimation. */
	private lastFrameDt = DEFAULT_POINTER_DT;
	/** Use DEFAULT_POINTER_DT on the first frame after wake/resume/reseed to avoid short wake-to-RAF spikes. */
	private resetPointerDtOnNextFrame = false;
	private engineStartTime = 0;
	private simTime = 0;
	private deterministicMode = false;
	private colorUpdateTimer = 0;
	private autoSplatTimer = 0;
	/** Unsubscribe from the shared frame scheduler; non-null exactly while subscribed. */
	private stopFrames: (() => void) | null = null;
	/** Debug readout counters (localhost + `?fps` only); null otherwise. */
	private fps: FpsCounter | null = null;
	private disposed = false;
	private pointerListenersInstalled = false;
	private rafRunning = false;
	private normalizedBackColor: RGB = { r: 0, g: 0, b: 0 };
	private normalizedInitialBackColor: RGB | null = null;
	private activeBackColor: RGB = { r: 0, g: 0, b: 0 };
	private contextLost = false;
	private dyeMayContainContent = false;
	/** Monotonic within a live context; reset only when fresh zero fields are created. */
	private solverMayContainContent = false;
	/** True when the default framebuffer no longer represents engine state. */
	private renderDirty = true;
	private readonly presentationGate = createFrameGate();
	private flowSourceBatchKind = new Int32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowSourceBatchProfile = new Int32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowSourceBatchFrom = new Float32Array(FLOW_SOURCE_BATCH_SIZE * 2);
	private flowSourceBatchTo = new Float32Array(FLOW_SOURCE_BATCH_SIZE * 2);
	private flowSourceBatchRect = new Float32Array(FLOW_SOURCE_BATCH_SIZE * 4);
	private flowSourceBatchColor = new Float32Array(FLOW_SOURCE_BATCH_SIZE * 3);
	private flowSourceBatchRadius = new Float32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowSourceBatchInflow = new Float32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowSourceBatchRate = new Float32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowSourceBatchChannels = new Float32Array(FLOW_SOURCE_BATCH_SIZE * 3);
	private flowSourceBatchDose = new Float32Array(FLOW_SOURCE_BATCH_SIZE);
	private flowOutletBatchEdge = new Int32Array(FLOW_OUTLET_BATCH_SIZE);
	private flowOutletBatchFrom = new Float32Array(FLOW_OUTLET_BATCH_SIZE);
	private flowOutletBatchTo = new Float32Array(FLOW_OUTLET_BATCH_SIZE);
	private flowOutletBatchWidth = new Float32Array(FLOW_OUTLET_BATCH_SIZE);
	private autoStart = true;
	/** True after settleStill() until resume(): no RAF; a context restore re-settles once. */
	private still = false;
	/** ADR 0099: loop stopped because velocity and dye are quiet; any input wakes it. */
	private settled = false;
	private settleFrames = 0;
	private settleQuietChecks = 0;
	private settleInterval = SETTLE_CHECK_INTERVAL;
	private readonly onFrameError?: (error: unknown) => void;
	private benchmarkInstrument = false;
	private benchmarkForceCpu = false;
	private performanceEmaMs = 0;
	private performanceTier: PerformanceTier = 'none';
	private performanceMsSinceLastChange = 0;
	private performanceContinuousOverloadMs = 0;
	private performanceLastAction: PerformanceAction = 'none';
	private performancePressureIterations = 0;
	private performanceSubsteps = 1;
	// The requested advection scheme is construct-only; useMacCormack is the
	// capability-gated effective decision, recomputed alongside MANUAL_FILTERING
	// so a context restore re-derives it from the (possibly new) GL feature set.
	private useMacCormack = false;
	// Contrast-floor uniforms are derived once per resolved config object (hot path stays allocation-free).
	private contrastFloorFor: ResolvedConfig | null = null;
	private contrastFloorUniform: [number, number, number, number] = [0, 0, -1, 2];
	private contrastRefUniform: RGB = { r: 0, g: 0, b: 0 };
	private contrastOutlineUniform: [number, number, number] = [0, 0, 0];
	private contrastOutlinePx = 0;
	private contrastDevicePx = 0;
	private readbackUint8Buffer = new Uint8Array(0);
	private readbackFloatBuffer = new Float32Array(0);
	private profiler: EngineProfiler | null = null;
	private flowOutletBatchKeep = new Float32Array(FLOW_OUTLET_BATCH_SIZE);

	// --- Bound listeners ---
	private onPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
	private onPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
	private onPointerUp = (e: PointerEvent) => this.handlePointerUp(e);
	private userPaused = false;
	private onPointerLeave = (e: PointerEvent) => this.handlePointerLeave(e);
	private onLostPointerCapture = (e: PointerEvent) => this.handlePointerUp(e);
	private onWindowBlur = () => this.clearPressedPointers();
	private onDocumentPointerLeave = () => this.clearHoverPointer();
	private onContextLost = (e: Event) => this.handleContextLost(e);
	private onContextRestored = () => this.handleContextRestored();
	private tick = (now: number) => this.update(now);

	constructor(opts: FluidEngineOptions) {
		this.canvas = opts.canvas;
		this.hostInstance = {
			canvas: this.canvas,
			onContextLost: () => this.handleContextLost(),
			onContextRestored: () => this.handleContextRestored()
		};
		const seed = opts.config?.seed ?? randomSeed();
		this.config = resolveConfig({ ...opts.config, seed }, DEFAULTS);
		this.resetPerformanceGovernor();
		this.openingPresetSplats = (opts.config?.presetSplats ?? []).map((s) => ({
			...s,
			color: { ...s.color }
		}));
		this.benchmarkInstrument = !!opts.instrument;
		this.benchmarkForceCpu = opts.instrument === 'cpu';
		if (opts.advectionScheme !== undefined) {
			this.config.ADVECTION_SCHEME = opts.advectionScheme;
		}
		this.autoStart = opts.autoStart ?? true;
		this.preferSharedContext = !!opts.preferSharedContext;
		this.onFrameError = opts.onFrameError;
		this.deterministicMode = !this.autoStart;
		this.normalizedBackColor = normalizeColor(this.config.BACK_COLOR);
		this.normalizedInitialBackColor = this.config.INITIAL_BACK_COLOR
			? normalizeColor(this.config.INITIAL_BACK_COLOR)
			: null;
		this.rng = mulberry32(this.config.SEED);

		// Any construction failure (a context that cannot be created, a
		// shader-compile failure per ADR-0008, a GL error) releases the context
		// slot or host registration already held, then re-throws.
		const contextStart = this.benchmarkInstrument ? performance.now() : 0;
		try {
			this.acquireContext();
			this.initBenchmarkProfiler();
			this.profiler?.recordLifecycle('contextCreate', performance.now() - contextStart);
			// A shared context lost before this instance could allocate: stay
			// registered and build everything in the host's restore fan-out, like
			// an own context lost after construction.
			if (!this.contextLost) {
				this.withGl(() => {
					this.clearGlErrors();
					this.profileLifecycle('shaderCompile', () => this.compileShaders());
					this.startPrograms();
					if (opts.deferInit && !this.programsLinked()) this.initPending = true;
					else this.completeInit('construction');
				});
			}

			if (this.config.POINTER_INPUT) {
				this.installPointerListeners();
			}

			// The shared host fans loss/restore out itself (hostInstance).
			if (!this.host) {
				this.canvas.addEventListener('webglcontextlost', this.onContextLost);
				this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
			}

			if (this.autoStart && !this.contextLost) {
				this.startRaf();
			}
			this.fps = trackFps(this.canvas);
		} catch (err) {
			// Unlike dispose() (which deliberately keeps the context for lazy
			// rebuild — invariant #6), a construction failure has no instance to
			// rebuild, so free all partial resources and any owned GPU context slot.
			const ownGl = !this.host ? this.gl : null;
			this.dispose();
			ownGl?.getExtension('WEBGL_lose_context')?.loseContext();
			throw err;
		}
	}

	/** Finish links, allocate, and replay the opening scene (construction and restore). */
	private completeInit(phase: string): void {
		this.profileLifecycle('programLink', () => this.finishPrograms());
		this.profileLifecycle('initialAllocation', () => this.allocateResources());
		this.checkGlErrors(phase);
		// Images are GL textures: (re)load them with every fresh resource set.
		if (this.config.DISTORTION_IMAGE_URL) {
			this.loadDistortionImage(this.config.DISTORTION_IMAGE_URL);
		}
		if (this.config.REVEAL_COVER_IMAGE_URL) {
			this.loadRevealCoverImage(this.config.REVEAL_COVER_IMAGE_URL);
		}
		this.replayOpeningScene();
	}

	/** Finish a deferred construction now, waiting on any link still compiling. */
	private ensureReady(): void {
		if (!this.initPending) return;
		this.initPending = false;
		this.withGl(() => this.completeInit('construction'));
	}

	/** Every GL resource group, freshly allocated (construction and restore). */
	private allocateResources(): void {
		this.ditheringTexture = createDitheringTexture(
			this.gl,
			() => this.invalidateRender(),
			(upload) => void this.withGl(upload)
		);
		this.initDistortionFallback();
		this.updateKeywords();
		// After a context loss every group takes its fresh path: preserve/resize
		// would retain dead same-sized handles.
		this.initDyeFramebuffers('fresh');
		this.initSimulationFramebuffers('fresh');
		this.initPostprocessFramebuffers('fresh');
		this.initMaskTexture();
		this.initStickyMaskTexture();
		this.initObstructionMaskTexture();
		this.initSolidMaskTexture();
		this.initSolidDerivedTextures();
		this.initPrescribedGridTextures();
		this.initGlassFramebuffer();
		this.initTracers();
	}

	/**
	 * Run GL work for this instance. On the shared host this goes through
	 * host.run(), which sizes the hidden drawing buffer to this canvas and
	 * resets framebuffer, viewport, blend, program and VAO, so nothing a sibling
	 * left behind is observable. Nested calls run inline. Returns undefined
	 * (without running) while the shared context is lost.
	 */
	private withGl<T>(fn: () => T): T | undefined {
		// After dispose a shared engine has no host scope: never touch the context.
		if (this.disposed) return undefined;
		this.ensureReady();
		const host = this.host;
		if (!host || this.glDepth > 0) return fn();
		let out: T | undefined;
		this.glDepth++;
		try {
			host.run(this.hostInstance, (gl) => {
				// host.run() resets FBO/viewport/blend/program/VAO. createFBO() clears
				// with the current clear colour, which a sibling (e.g. a pigment
				// engine) may have changed: restore the per-canvas default.
				gl.clearColor(0, 0, 0, 1);
				out = fn();
			});
		} finally {
			this.glDepth--;
		}
		return out;
	}

	/**
	 * Per-instance GL error scope for resource transitions on the shared
	 * context: drain errors first so a sibling's are never blamed on us.
	 * Per-canvas engines keep their historical behaviour (no getError stall).
	 */
	private clearGlErrors(): void {
		if (!this.host) return;
		const gl = this.gl;
		for (let i = 0; i < 16 && gl.getError() !== gl.NO_ERROR; i++);
	}

	private checkGlErrors(phase: string): void {
		if (!this.host) return;
		const gl = this.gl;
		const error = gl.getError();
		if (error === gl.NO_ERROR || error === gl.CONTEXT_LOST_WEBGL) return;
		this.clearGlErrors();
		throw new Error(`svelte-fluid: GL error 0x${error.toString(16)} during ${phase}`);
	}

	/**
	 * A resource transition failed on the shared context. Only this instance
	 * stops; the host decides how to surface it (Fluid shows the terminal
	 * render-failed fallback and disposes us, freeing only our fields).
	 */
	private failTransition(error: unknown): void {
		this.failed = true;
		this.stopRaf();
		notifyHost(this.onFrameError, 'onFrameError', error);
	}

	/** Run a resource transition; on the shared host a GL error fails only this instance. */
	private transition(phase: string, fn: () => void): void {
		if (!this.host) {
			fn();
			return;
		}
		try {
			this.withGl(() => {
				this.clearGlErrors();
				fn();
				this.checkGlErrors(phase);
			});
		} catch (error) {
			this.failTransition(error);
		}
	}

	/** Snapshot the shared drawing buffer to this canvas; call right after a screen render. */
	private present(): void {
		if (this.fps) this.fps.p++;
		if (this.host) this.lastPresent = this.host.present(this.hostInstance);
	}

	/**
	 * This instance's drawing-buffer size. On the shared host the hidden
	 * surface uses a high-water-mark size (never shrunk per sibling draw),
	 * so this canvas's physical size is always the source of truth.
	 */
	private bufferWidth(): number {
		const cw = Math.max(1, this.canvas.width);
		if (!this.host) return this.gl.drawingBufferWidth;
		return this.glDepth > 0 ? Math.min(cw, this.gl.drawingBufferWidth) : cw;
	}

	private bufferHeight(): number {
		const ch = Math.max(1, this.canvas.height);
		if (!this.host) return this.gl.drawingBufferHeight;
		return this.glDepth > 0 ? Math.min(ch, this.gl.drawingBufferHeight) : ch;
	}

	/** @internal True when this instance renders through the shared WebGL2 host. */
	get sharedContext(): boolean {
		return this.host !== null;
	}

	/** @internal Resolves once the latest shared-host frame is on the visible canvas. */
	presented(): Promise<void> {
		return this.lastPresent;
	}

	/**
	 * Compute the density dissipation for this frame.
	 *
	 * Manual or target-triggered decay locks immediately freeze dissipation to
	 * its zero-decay value (0 in additive mode; 1 in multiplicative reveal/sticky
	 * mode). Otherwise, when `INITIAL_DENSITY_DISSIPATION_DURATION > 0`,
	 * interpolate from `INITIAL_DENSITY_DISSIPATION` toward `DENSITY_DISSIPATION`
	 * on simulation time (`simTime`) using `INITIAL_DENSITY_DISSIPATION_CURVE`
	 * so paused/hidden tabs never skip the opening cool-down.
	 */
	private hasPressedPointer(): boolean {
		for (const p of this.pointers) {
			if (p.pressed) return true;
		}
		return false;
	}

	private currentDensityDissipation(): number {
		const isMultiplicative = this.config.REVEAL || this.config.STICKY;
		if (this.manualDecayLock) {
			return isMultiplicative ? 1 : 0;
		}
		let base: number;
		if (this.targetDecayLock) {
			base = isMultiplicative ? 1 : 0;
		} else {
			const duration = this.config.INITIAL_DENSITY_DISSIPATION_DURATION;
			if (duration <= 0) {
				base = this.config.DENSITY_DISSIPATION;
			} else {
				const elapsed = this.simTime;
				if (elapsed >= duration) {
					base = this.config.DENSITY_DISSIPATION;
				} else {
					const t = Math.max(0, Math.min(1, elapsed / duration));
					let eased = t;
					if (this.config.INITIAL_DENSITY_DISSIPATION_CURVE === 'easeOut') {
						eased = 1 - (1 - t) * (1 - t);
					} else if (this.config.INITIAL_DENSITY_DISSIPATION_CURVE === 'exp') {
						// Normalized exponential cooling tail (k = 4.6 -> e^-4.6 ≈ 0.01):
						// mirrors a multi-stage asymptotic cool-down into exact steady-state lock.
						const floor = Math.exp(-4.6);
						const weight = (Math.exp(-4.6 * t) - floor) / (1 - floor);
						eased = 1 - weight;
					} else if (this.config.INITIAL_DENSITY_DISSIPATION_CURVE === 'step') {
						eased = 0;
					}
					base = this.config.INITIAL_DENSITY_DISSIPATION * (1 - eased) + this.config.DENSITY_DISSIPATION * eased;
				}
			}
		}
		if (
			!isMultiplicative &&
			this.config.INTERACTION_DENSITY_DISSIPATION !== null &&
			this.config.POINTER_MODE !== 'stir' &&
			this.hasPressedPointer()
		) {
			return Math.max(base, this.config.INTERACTION_DENSITY_DISSIPATION);
		}
		return base;
	}

	private effectiveBackColor(base: RGB | null): RGB {
		if (!base) {
			this.activeBackColor.r = 0;
			this.activeBackColor.g = 0;
			this.activeBackColor.b = 0;
			return this.activeBackColor;
		}
		const init = this.normalizedInitialBackColor;
		const dur = this.config.INITIAL_BACK_COLOR_DURATION;
		if (!init || !(dur > 0) || this.simTime >= dur) {
			return base;
		}
		const t = Math.max(0, Math.min(1, this.simTime / dur));
		// Hold at the opening saturation colour for the first 35% of the window,
		// then smoothstep-fade into the steady-state backColor.
		const hold = 0.35;
		const s = t <= hold ? 0 : (t - hold) / (1 - hold);
		const blend = s * s * (3 - 2 * s);
		this.activeBackColor.r = init.r + (base.r - init.r) * blend;
		this.activeBackColor.g = init.g + (base.g - init.g) * blend;
		this.activeBackColor.b = init.b + (base.b - init.b) * blend;
		return this.activeBackColor;
	}

	private splatTo(
		target: DoubleFBO,
		x: number,
		y: number,
		color: RGB,
		radius: number,
		stickyAmplify = 0,
		dose = 0,
		blend = 0
	): void {
		const gl = this.gl;
		this.splatProgram.bind();
		this.bindStickyMask();
		gl.uniform1i(this.splatProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(this.splatProgram.uniforms.uStickyAmplify, stickyAmplify);
		gl.uniform1i(this.splatProgram.uniforms.uTarget, target.read.attach(0));
		gl.uniform1f(this.splatProgram.uniforms.aspectRatio, this.canvas.width / this.canvas.height);
		gl.uniform2f(this.splatProgram.uniforms.point, x, y);
		gl.uniform3f(this.splatProgram.uniforms.color, color.r, color.g, color.b);
		gl.uniform1f(this.splatProgram.uniforms.uDose, dose);
		gl.uniform1f(this.splatProgram.uniforms.uBlend, blend);
		gl.uniform1f(this.splatProgram.uniforms.radius, correctRadius(radius, this.canvas.width / this.canvas.height));
		this.blit(target.write);
		target.swap();
	}

	/* ---------------------------------------------------------------------- */
	/*                                Public API                              */
	/* ---------------------------------------------------------------------- */

	splat(x: number, y: number, dx: number, dy: number, color: RGB): void {
		const dyeBlend = this.config.DYE_MIX_MODE === 'paint' ? 0.85 : 0;
		this.splatWithDose(x, y, dx, dy, color, S.DYE_SPLAT_DOSE, undefined, dyeBlend);
	}

	stir(x: number, y: number, dx: number, dy: number, radius?: number): void {
		if (this.disposed || this.contextLost || this.failed) return;
		if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
		const rawRadius =
			radius !== undefined && Number.isFinite(radius) && radius > 0
				? radius
				: (this.config.STIR_RADIUS ?? this.config.SPLAT_RADIUS);
		const normalizedRadius = rawRadius / 100.0;
		if (!Number.isFinite(normalizedRadius) || normalizedRadius <= 0) return;
		this.wake();
		this.cancelSettleProbe();
		this.solverMayContainContent = true;
		this.withGl(() => {
			this.splatTo(this.velocity, x, y, { r: dx, g: dy, b: 0 }, normalizedRadius, 0);
		});
		this.invalidateRender();
	}

	lockDecay(): void {
		if (this.disposed) return;
		this.manualDecayLock = true;
		this.cancelLockProbe();
		this.invalidateRender();
	}

	unlockDecay(): void {
		if (this.disposed) return;
		this.manualDecayLock = false;
		this.targetDecayLock = false;
		this.cancelLockProbe();
		this.cancelSettleProbe();
		this.wake();
		this.invalidateRender();
	}

	get effectiveDensityDissipation(): number {
		return this.currentDensityDissipation();
	}

	get isDecayLocked(): boolean {
		const zeroDecay = this.config.REVEAL || this.config.STICKY ? 1 : 0;
		return this.currentDensityDissipation() === zeroDecay;
	}

	reseed(): void {
		if (this.disposed || this.contextLost || this.failed) return;
		this.cancelSettleProbe();
		this.cancelLockProbe();
		this.manualDecayLock = false;
		this.targetDecayLock = false;
		this.wake();
		this.withGl(() => {
			const gl = this.gl;
			gl.disable(gl.BLEND);
			const clearTarget = (fbo: DoubleFBO | null) => {
				if (!fbo) return;
				this.clearProgram.bind();
				gl.uniform1i(this.clearProgram.uniforms.uTexture, fbo.read.attach(0));
				gl.uniform1f(this.clearProgram.uniforms.value, 0.0);
				this.blit(fbo.write);
				fbo.swap();
				gl.uniform1i(this.clearProgram.uniforms.uTexture, fbo.read.attach(0));
				gl.uniform1f(this.clearProgram.uniforms.value, 0.0);
				this.blit(fbo.write);
				fbo.swap();
			};
			clearTarget(this.velocity);
			clearTarget(this.pressure);
			clearTarget(this.dye);
			clearTarget(this.scalar);
			this.replayOpeningScene();
		});
		if (this.still) {
			this.withGl(() => {
				this.settleSteps();
				this.renderOnce();
			});
		}
	}

	private splatWithDose(
		x: number,
		y: number,
		dx: number,
		dy: number,
		color: RGB,
		dyeDose: number,
		radiusOverride?: number,
		dyeBlend = 0
	): void {
		if (this.disposed || this.contextLost || this.failed || !isFiniteSplat(x, y, dx, dy, color)) return;
		// Conservatively activate even for a numerically zero splat. Proving a
		// caller's future values are zero is not worth a false-idle solver.
		this.wake();
		this.cancelSettleProbe();
		const radius = (radiusOverride ?? this.config.SPLAT_RADIUS) / 100.0;
		if (!Number.isFinite(radius) || radius <= 0) return;
		this.solverMayContainContent = true;
		this.withGl(() => {
			this.splatTo(this.velocity, x, y, { r: dx, g: dy, b: 0 }, radius, 0);
			this.dyeMayContainContent = true;
			this.splatTo(this.dye, x, y, color, radius, this.config.STICKY ? this.config.STICKY_AMPLIFY : 0, dyeDose, dyeBlend);
		});
		this.invalidateRender();
	}

	randomSplats(count: number): void {
		if (this.disposed) return;
		this.wake();
		this.pendingRandomSplats = enqueueRandomSplats(this.pendingRandomSplats, count);
	}

	/** Stop the animation loop. The GL context stays alive. Idempotent. */
	pause(): void {
		this.cancelSettleProbe();
		// Explicit pause wins over a settled state.
		this.settled = false;
		this.userPaused = true;
		if (!this.rafRunning || this.disposed) return;
		this.stopRaf();
		this.resetPerformanceGovernor();
	}

	/** Restart the animation loop after a pause. Idempotent. */
	resume(): void {
		this.cancelSettleProbe();
		this.settled = false;
		this.userPaused = false;
		this.settleFrames = 0;
		this.settleQuietChecks = 0;
		if (this.rafRunning || this.disposed || this.contextLost || this.still || this.failed) return;
		this.lastUpdateTime = performance.now();
		this.resetPointerDtOnNextFrame = true;
		this.startRaf();
	}

	/**
	 * @internal Reduced-motion still (ADR 0085): stop the loop, advance a fixed
	 * number of steps at a fixed dt so the opening splats resolve into a finished
	 * frame, render once, and stay stopped. resume() leaves the still.
	 */
	settleStill(): void {
		this.ensureReady();
		if (this.disposed) return;
		this.stopRaf();
		this.resetPerformanceGovernor();
		this.still = true;
		if (this.contextLost || this.failed) return;
		this.withGl(() => {
			this.settleSteps();
			this.renderOnce();
		});
	}

	/** @internal Leave the still and restart the loop. */
	endStill(): void {
		if (!this.still) return;
		this.still = false;
		this.resume();
	}

	/** Fixed-dt settle; the density ramp follows sim time, not the page clock. */
	private settleSteps(): void {
		const deterministic = this.deterministicMode;
		this.deterministicMode = true;
		this.simTime = 0;
		this.marbleCaptured = false;
		// When an opening cool-down or backdrop fade is configured, advance past both
		// ramps so prefers-reduced-motion lands on the cooled tapestry instead of the hot flash.
		const bgDur = this.config.INITIAL_BACK_COLOR ? this.config.INITIAL_BACK_COLOR_DURATION : 0;
		const rampDur = Math.max(
			this.config.INITIAL_FILL || (this.config.INITIAL_SPLAT_INTENSITY ?? 1) > 1
				? this.config.INITIAL_DENSITY_DISSIPATION_DURATION
				: 0,
			bgDur
		);
		const steps =
			rampDur > 0
				? Math.min(240, Math.max(STILL_STEPS, Math.ceil((rampDur + 0.15) / STILL_DT)))
				: STILL_STEPS;
		try {
			this.advance(steps, STILL_DT);
		} finally {
			this.deterministicMode = deterministic;
		}
	}

	/** @internal Present a stale frame while the loop is stopped (resize/config change in a still). */
	renderOnce(): void {
		this.ensureReady();
		if (this.disposed || this.contextLost || this.failed || this.rafRunning || !this.renderDirty) return;
		this.renderCore(null);
		this.renderDirty = false;
	}

	/**
	 * @internal Resize the drawing buffer without replacing the GL context or
	 * programs. Persistent fields are resampled only when the aspect ratio
	 * changes; canvas-sized presentation resources are rebuilt every time.
	 *
	 * Returns `true` when the requested drawing-buffer size changed. During a
	 * lost context the dimensions are retained and the normal restore path
	 * rebuilds resources against them.
	 */
	resize(width: number, height: number): boolean {
		this.ensureReady();
		if (this.disposed || !Number.isFinite(width) || !Number.isFinite(height)) return false;
		const viewport = this.contextLost
			? null
			: (this.gl.getParameter(this.gl.MAX_VIEWPORT_DIMS) as Int32Array | number[] | null);
		const fitted = fitDrawingBufferSize(
			width,
			height,
			viewport ? Number(viewport[0]) : width,
			viewport ? Number(viewport[1]) : height
		);
		const nextWidth = fitted.width;
		const nextHeight = fitted.height;
		const oldWidth = this.canvas.width;
		const oldHeight = this.canvas.height;
		if (oldWidth === nextWidth && oldHeight === nextHeight) return false;

		// Stage tracer depth against requested dimensions before changing canvas/fields.
		const aspectChanged = oldWidth * nextHeight !== nextWidth * oldHeight;
		const tracerDepth = !this.contextLost && aspectChanged && this.tracers
			? this.withGl(() => {
				const size = getResolution(this.gl, this.config.DYE_RESOLUTION, nextWidth, nextHeight);
				return this.tracers!.prepareDepth(size.width, size.height);
			})
			: undefined;
		this.cancelSettleProbe();
		this.invalidateVelocitySnapshots();
		this.canvas.width = nextWidth;
		this.canvas.height = nextHeight;
		this.presentationGate.reset();
		this.invalidateRender();
		this.wake();
		if (this.contextLost) return true;

		this.transition('resize', () => this.profileLifecycle('resize', () => {
			try {
				if (aspectChanged) {
					// getResolution() and every rasterized mask are aspect-driven. Preserve
					// persistent fields while rebuilding transient and derived resources.
					this.initDyeFramebuffers('preserve');
					this.initSimulationFramebuffers('preserve');
					this.initPostprocessFramebuffers('preserve');
					this.initMaskTexture();
					this.initObstructionMaskTexture();
					this.initSolidMaskTexture();
					this.initSolidDerivedTextures();
					this.initStickyMaskTexture();
				}
				// Glass renders through an RGBA8 buffer at physical canvas size, so it
				// must follow both same-aspect scale changes and aspect changes.
				this.initGlassFramebuffer();
				this.tracers?.commitDepth(tracerDepth);
			} finally {
				// Inside the GL scope: a shared transition failure disposes this engine
				// after the callback unwinds, and dispose cannot see an uncommitted depth.
				if (tracerDepth && this.tracers?.depth !== tracerDepth) disposeFBO(this.gl, tracerDepth);
			}
		}));
		if (this.still) this.renderOnce();
		return true;
	}

	/**
	 * @internal Advance the simulator by a fixed number of identical steps.
	 *
	 * Deterministic harnesses call this with fixed `dt` instead of relying on
	 * wall-clock timing. This uses the same private step path as the live RAF
	 * loop while keeping the timebase deterministic.
	 */
	advance(steps: number, dt: number): void {
		this.ensureReady();
		if (this.disposed || this.contextLost || this.failed) return;
		if (!Number.isFinite(steps) || steps <= 0 || dt <= 0) return;
		const count = Math.max(0, Math.floor(steps));
		this.withGl(() => {
			for (let i = 0; i < count; i++) {
				if (!this.profiler) {
					this.step(dt);
					if (this.shouldSimulateDye()) this.checkDensityLockTarget();
					continue;
				}
				this.profiler.beginFrame();
				try {
					this.profileGroup('solver', () => {
						this.step(dt);
						if (this.shouldSimulateDye()) this.checkDensityLockTarget();
					});
				} finally {
					this.profiler.endFrame();
				}
			}
		});
		this.invalidateRender();
	}

	/**
	 * @internal Read a field into a new float array.
	 *
	 * Useful for deterministic regression tests that need CPU-side reductions.
	 * `readField` intentionally avoids touching Svelte state and uses an
	 * instance-owned staging buffer so repeated calls do not allocate.
	 * Dye RGBA is pigment RGB plus passive thickness in canvas-height units,
	 * NOT display coverage. The byte fallback quantizes/clips this readback.
	 */
	readField(field: ReadField, options: ReadFieldOptions = {}): ReadFieldResult {
		this.ensureReady();
		if (this.disposed || this.contextLost) {
			throw new Error('svelte-fluid: cannot readField while context is unavailable');
		}
		const result = this.withGl(() => this.readFieldInner(field, options));
		if (!result) throw new Error('svelte-fluid: cannot readField while context is unavailable');
		return result;
	}

	/**
	 * @internal Queue a nonblocking velocity snapshot; false when unavailable or all 3 slots are busy.
	 * Vectors are signed normalized-domain units/s (x right, y up), interleaved xy,
	 * row-major BOTTOM row first. Exact area/box average, not point/linear sampling.
	 */
	queueVelocitySnapshot(tick: number, width: number, height: number): boolean {
		this.ensureReady();
		if (this.disposed || this.contextLost || this.failed) return false;
		if (
			!Number.isSafeInteger(tick) ||
			tick < 0 ||
			!Number.isInteger(width) ||
			width < 1 ||
			width > 96 ||
			!Number.isInteger(height) ||
			height < 1 ||
			height > 60
		)
			throw new RangeError(
				'svelte-fluid: snapshot needs a nonnegative integer tick and size 1..96 by 1..60'
			);
		return (
			this.withGl(() => {
				if (!this.canReadSettleFloat()) return false;
				const gl = this.gl as WebGL2RenderingContext;
				if (this.velocitySnapshotSlots.length === 3 && this.velocitySnapshotSlots.every((v) => v.sync)) return false;
				const target = this.velocitySnapshotTarget;
				if (!target || target.width !== width || target.height !== height) {
					this.invalidateVelocitySnapshots(true);
					this.velocitySnapshotTarget = createFBO(
						gl,
						width,
						height,
						gl.RGBA32F,
						gl.RGBA,
						gl.FLOAT,
						gl.NEAREST
					);
					if (
						gl.checkFramebufferStatus(gl.FRAMEBUFFER) !==
						gl.FRAMEBUFFER_COMPLETE
					) {
						this.invalidateVelocitySnapshots(true);
						return false;
					}
				}
				let slot = this.velocitySnapshotSlots.find((v) => !v.sync);
				if (!slot && this.velocitySnapshotSlots.length === 3) return false;
				if (!slot) {
					const buffer = gl.createBuffer();
					if (!buffer)
						throw new Error(
							'svelte-fluid: velocity snapshot PBO allocation failed'
						);
					slot = { buffer, sync: null, tick: 0, sequence: 0 };
					this.velocitySnapshotSlots.push(slot);
				}
				if (!this.velocitySnapshotProgram) {
					if (this.host)
						this.velocitySnapshotProgram = this.host.program(
							'fluid:velocitySnapshot',
							VELOCITY_SNAPSHOT_VERTEX,
							VELOCITY_SNAPSHOT_FRAGMENT
						);
					else {
						const vs = compileShader(
							gl,
							gl.VERTEX_SHADER,
							VELOCITY_SNAPSHOT_VERTEX
						);
						let fs: WebGLShader | null = null;
						try {
							fs = compileShader(
								gl,
								gl.FRAGMENT_SHADER,
								VELOCITY_SNAPSHOT_FRAGMENT
							);
							this.velocitySnapshotProgram = makeProgram(gl, vs, fs);
						} finally {
							gl.deleteShader(vs);
							if (fs) gl.deleteShader(fs);
						}
					}
				}
				const p = this.velocitySnapshotProgram;
				gl.disable(gl.BLEND);
				gl.disable(gl.SCISSOR_TEST);
				gl.colorMask(true, true, true, true);
				p.bind();
				gl.uniform1i(p.uniforms.source, this.velocity.read.attach(0));
				gl.uniform2f(p.uniforms.outputSize, width, height);
				this.blit(this.velocitySnapshotTarget!);
				try {
					gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.buffer);
					gl.bufferData(
						gl.PIXEL_PACK_BUFFER,
						width * height * 16,
						gl.STREAM_READ
					);
					gl.readBuffer(gl.COLOR_ATTACHMENT0);
					gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, 0);
					slot.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
					if (!slot.sync)
						throw new Error(
							'svelte-fluid: velocity snapshot fence allocation failed'
						);
					slot.tick = tick;
					slot.sequence = this.velocitySnapshotSequence++;
					gl.flush();
				} finally {
					gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
					gl.bindFramebuffer(gl.FRAMEBUFFER, null);
				}
				return true;
			}) ?? false
		);
	}

	/** @internal Oldest completed snapshot; zero-wait polling, null until a fence signals. See queueVelocitySnapshot for units/row order. */
	pollVelocitySnapshot(): {
		tick: number;
		epoch: number;
		width: number;
		height: number;
		data: Float32Array;
	} | null {
		if (
			this.disposed ||
			this.contextLost ||
			this.failed ||
			!this.velocitySnapshotTarget
		)
			return null;
		return (
			this.withGl(() => {
				const gl = this.gl as WebGL2RenderingContext;
				const slot = this.velocitySnapshotSlots
					.filter((v) => v.sync)
					.sort((a, b) => a.sequence - b.sequence)[0];
				if (
					!slot ||
					gl.getSyncParameter(slot.sync!, gl.SYNC_STATUS) !== gl.SIGNALED
				)
					return null;
				const { width, height } = this.velocitySnapshotTarget!;
				const rgba = new Float32Array(width * height * 4);
				try {
					gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.buffer);
					gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, rgba);
				} finally {
					gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
				}
				gl.deleteSync(slot.sync);
				slot.sync = null;
				const data = new Float32Array(width * height * 2);
				for (let i = 0; i < width * height; i++) {
					data[i * 2] = rgba[i * 4];
					data[i * 2 + 1] = rgba[i * 4 + 1];
				}
				return {
					tick: slot.tick,
					epoch: this.velocitySnapshotEpoch,
					width,
					height,
					data,
				};
			}) ?? null
		);
	}

	/** New epoch before any velocity-domain rebuild. Lost-context handles are simply forgotten. */
	private invalidateVelocitySnapshots(release = false): void {
		this.velocitySnapshotEpoch++;
		if (!this.contextLost)
			this.withGl(() => {
				const gl = this.gl as WebGL2RenderingContext;
				for (const slot of this.velocitySnapshotSlots) {
					if (slot.sync) gl.deleteSync(slot.sync);
					slot.sync = null;
					if (release) gl.deleteBuffer(slot.buffer);
				}
				if (release && this.velocitySnapshotTarget)
					disposeFBO(gl, this.velocitySnapshotTarget);
			});
		if (release || this.contextLost) {
			this.velocitySnapshotSlots = [];
			this.velocitySnapshotTarget = null;
		}
	}

	private readFieldInner(field: ReadField, options: ReadFieldOptions): ReadFieldResult {

		let spec: { fbo: FBO; components: 1 | 2 | 3 | 4 };
		if (field === 'velocity') spec = { fbo: this.velocity.read, components: 2 };
		else if (field === 'dye') spec = { fbo: this.dye.read, components: 4 };
		else if (field === 'pressure') spec = { fbo: this.pressure.read, components: 1 };
		else if (field === 'divergence') spec = { fbo: this.divergence, components: 1 };
		else if (field === 'curl') spec = { fbo: this.curlFBO, components: 1 };
		else if (field === 'scalar') {
			if (!this.scalar) {
				throw new Error('svelte-fluid: scalar field is not allocated for this engine');
			}
			spec = { fbo: this.scalar.read, components: 4 };
		} else if (field === 'emission') {
			this.prepareEmission();
			spec = { fbo: this.requireOptionalFBO(this.emission, 'emission'), components: 4 };
		} else {
			throw new Error(`svelte-fluid: unknown readField target "${field}"`);
		}

		let components = options.components ?? spec.components;
		if (components > spec.components) {
			components = spec.components;
		}

		const width = spec.fbo.width;
		const height = spec.fbo.height;
		// Always read RGBA. WebGL2 readPixels only reliably accepts RGBA (or the
		// driver's queried IMPLEMENTATION_COLOR_READ_FORMAT); RG/RED + FLOAT raises
		// INVALID_OPERATION on common drivers (ANGLE) and silently leaves the
		// staging buffer zero-filled. We slice the wanted channels below.
		const sourceComponents = 4;
		const pixelCount = width * height;
		const sourceCount = pixelCount * sourceComponents;
		this.ensureReadFieldBuffers(sourceCount);

		const gl = this.gl;
		gl.bindFramebuffer(gl.FRAMEBUFFER, spec.fbo.fbo);
		// Re-query instead of caching extension objects in {@link ExtInfo}; the
		// extension can become unavailable on context restores or browser-variant
		// drivers, and this path is strictly read-only.
		const floatPath = this.ext.isWebGL2 && gl.getExtension('EXT_color_buffer_float') !== null;
		if (floatPath) {
			const gl2 = gl as WebGL2RenderingContext;
			const format = sourceComponents === 4 ? gl2.RGBA : sourceComponents === 2 ? gl2.RG : gl2.RED;
			gl2.readPixels(0, 0, width, height, format, gl.FLOAT, this.readbackFloatBuffer);
		} else {
			// The byte path normalizes by /255, which only makes sense for the
			// 0..1 dye field. velocity/pressure/divergence/curl carry signed and
			// large-magnitude values, so /255 would silently return garbage.
			if (field !== 'dye') {
				throw new Error(
					`svelte-fluid: readField('${field}') requires EXT_color_buffer_float; only dye is byte-readable`
				);
			}
			const gl2 = gl as WebGL2RenderingContext;
			const format = this.ext.isWebGL2
				? sourceComponents === 4
					? gl2.RGBA
					: sourceComponents === 2
						? gl2.RG
						: gl2.RED
				: gl.RGBA;
			gl.readPixels(0, 0, width, height, format, gl.UNSIGNED_BYTE, this.readbackUint8Buffer);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		const data = new Float32Array(width * height * components);
		if (floatPath) {
			for (let i = 0; i < pixelCount; i++) {
				const sourceOffset = i * sourceComponents;
				const outOffset = i * components;
				for (let c = 0; c < components; c++) {
					data[outOffset + c] = this.readbackFloatBuffer[sourceOffset + c];
				}
			}
		} else {
			for (let i = 0; i < pixelCount; i++) {
				const sourceOffset = i * sourceComponents;
				const outOffset = i * components;
				for (let c = 0; c < components; c++) {
					data[outOffset + c] = this.readbackUint8Buffer[sourceOffset + c] / 255;
				}
			}
		}

		return { data, width, height, components };
	}

	private ensureReadFieldBuffers(sourceCount: number): void {
		if (this.readbackFloatBuffer.length < sourceCount) {
			this.readbackFloatBuffer = new Float32Array(sourceCount);
		}
		if (this.readbackUint8Buffer.length < sourceCount) {
			this.readbackUint8Buffer = new Uint8Array(sourceCount);
		}
	}

	get isPaused(): boolean {
		return !this.rafRunning;
	}

	/** @internal True while the loop is stopped because the fluid decayed (ADR 0099). */
	get isSettled(): boolean {
		return this.settled;
	}

	getPerformanceState(): PerformanceState {
		const enabled = this.config.AUTO_PERFORMANCE;
		return {
			enabled,
			tier: enabled ? this.performanceTier : 'none',
			emaMs: enabled ? this.performanceEmaMs : 0,
			msSinceLastChange: enabled ? this.performanceMsSinceLastChange : 0,
			targetFrameMs: this.config.AUTO_PERFORMANCE_TARGET_FRAME_MS,
			pressureIterations: this.performancePressureIterations,
			substeps: this.performanceSubsteps,
			minPressureIterations: this.config.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS,
			minSubsteps: this.config.AUTO_PERFORMANCE_MIN_SUBSTEPS,
			lastAction: enabled ? this.performanceLastAction : 'none'
		};
	}

	/**
	 * Update config fields on a running engine. Omitted (`undefined`) fields keep
	 * their current value. Fields fall into four groups by cost:
	 *
	 * - **Hot-updatable** (most scalars and booleans, colours, splat and glass
	 *   tuning): picked up on the next frame. `pointerInput` and `pointerTarget`
	 *   also reinstall the pointer listeners.
	 * - **Recompiles the display shader** when these change: `shading`, `bloom`,
	 *   `sunrays`, `toneMapping`, `specular` or `refraction` crossing 0,
	 *   `minContrast` crossing 1, `contrastMode`, `contrastColor` appearing or
	 *   clearing, `transparent`, `reveal`, `distortion`, `distortionField`, `flow`, and
	 *   `obstructionColor` appearing or clearing. Other values of these fields
	 *   are hot uniforms.
	 * - **Rebuilds render targets or textures**: `simResolution`, `dyeResolution`,
	 *   `bloomResolution`, `bloomIterations`, `sunraysResolution` (only the owning
	 *   group is rebuilt; contents are preserved). Also `containerShape`,
	 *   `obstructions`, `openBoundary` (solid mask), `glass` (scene target),
	 *   `sticky` and `stickyMask` (sticky mask), `flow` (prescribed grids, scalar
	 *   storage), and `distortionImageUrl` (starts a new async image load), and
	 *   `distortionField` (`acceleration` keeps one extra previous-velocity target).
	 * - **Construct-only**, ignored here: `seed`, `initialSplatCount`,
	 *   `initialSplatCountMin`, `initialSplatCountMax`, `presetSplats`,
	 *   `requireHardwareAcceleration` and `advectionScheme`. They shape the opening
	 *   scene or the context, so changing them later would also change what a
	 *   context restore replays.
	 *
	 * If the display shader fails to compile, the call is a no-op: the previous
	 * config and resources stay live. No-op after dispose, context loss or a
	 * failed frame.
	 */
	setConfig(patch: FluidConfig): void {
		this.ensureReady();
		if (this.disposed || this.contextLost || this.failed) return;
		const next = resolvePatch(patch, this.config);
		this.applyHardwareLimits(next);
		const a = this.config;
		const b = next;

		const outletRelaxChanged = needsOutletRelax(a.FLOW) !== needsOutletRelax(b.FLOW);
		const simChanged = a.SIM_RESOLUTION !== b.SIM_RESOLUTION;
		const dyeChanged = a.DYE_RESOLUTION !== b.DYE_RESOLUTION;
		const bloomChanged = a.BLOOM_RESOLUTION !== b.BLOOM_RESOLUTION || a.BLOOM_ITERATIONS !== b.BLOOM_ITERATIONS;
		const sunraysChanged = a.SUNRAYS_RESOLUTION !== b.SUNRAYS_RESOLUTION;
		const bloomResourceChanged = bloomChanged || a.BLOOM !== b.BLOOM;
		const sunraysResourceChanged = sunraysChanged || a.SUNRAYS !== b.SUNRAYS;
		const kwChanged =
			a.SHADING !== b.SHADING || a.BLOOM !== b.BLOOM || a.SUNRAYS !== b.SUNRAYS || a.TONE_MAPPING !== b.TONE_MAPPING ||
			(a.SPECULAR > 0) !== (b.SPECULAR > 0) || (a.REFRACTION > 0) !== (b.REFRACTION > 0) ||
			a.MIN_CONTRAST > 1 !== b.MIN_CONTRAST > 1 || a.CONTRAST_MODE !== b.CONTRAST_MODE ||
			(a.CONTRAST_COLOR === null) !== (b.CONTRAST_COLOR === null) || a.TRANSPARENT !== b.TRANSPARENT;
		const shapeChanged = !containerShapeEqual(a.CONTAINER_SHAPE, b.CONTAINER_SHAPE);
		const glassChanged = (a.GLASS && !!a.CONTAINER_SHAPE) !== (b.GLASS && !!b.CONTAINER_SHAPE);
		const revealChanged = a.REVEAL !== b.REVEAL;
		const revealCoverImageChanged = a.REVEAL_COVER_IMAGE_URL !== b.REVEAL_COVER_IMAGE_URL;
		const distortionChanged = a.DISTORTION !== b.DISTORTION;
		const distortionFieldChanged = a.DISTORTION_FIELD !== b.DISTORTION_FIELD;
		const distortionImageChanged = a.DISTORTION_IMAGE_URL !== b.DISTORTION_IMAGE_URL;
		const stickyChanged = a.STICKY !== b.STICKY;
		const stickyMaskChanged = !stickyMaskEqual(a.STICKY_MASK, b.STICKY_MASK);
		const openBoundaryChanged = a.OPEN_BOUNDARY !== b.OPEN_BOUNDARY;
		// Bucket-C-like: rebuild the combined obstruction mask texture, and
		// recompile the display shader to toggle the OBSTRUCTION_MASK keyword.
		const obstructionsChanged = !obstructionsEqual(a.OBSTRUCTIONS, b.OBSTRUCTIONS);
		// Bucket B: the OBSTRUCTION_FILL keyword tracks color *presence*; the
		// color value itself is a per-frame uniform (Bucket A).
		const obstructionColorChanged = !!a.OBSTRUCTION_COLOR !== !!b.OBSTRUCTION_COLOR;
		const tracersChanged = !!a.FLOW?.tracers !== !!b.FLOW?.tracers || (a.FLOW?.tracers?.capacity ?? TRACERS.capacity) !== (b.FLOW?.tracers?.capacity ?? TRACERS.capacity);
		const scalarNeedChanged =
			needsScalarFBOForFlow(a.FLOW) !== needsScalarFBOForFlow(b.FLOW) ||
			needsThermalRhs(a.FLOW) !== needsThermalRhs(b.FLOW) ||
			emissionActive(a) !== emissionActive(b) ||
			concentrationDyeActive(a) !== concentrationDyeActive(b) ||
			hasThermalFlow(a.FLOW) !== hasThermalFlow(b.FLOW) ||
			canUseThermalMrt(this.ext, a) !== canUseThermalMrt(this.ext, b) ||
			a.DYE_ADVECTION !== b.DYE_ADVECTION;
		const prescribedChanged = !prescribedFlowEqual(a.FLOW?.prescribed, b.FLOW?.prescribed) || (a.FLOW?.visualization?.scalar ?? a.FLOW?.scalarFields?.[0]?.name) !== (b.FLOW?.visualization?.scalar ?? b.FLOW?.scalarFields?.[0]?.name);
		const displayChanged = this.displayKeywords(a).join(',') !== this.displayKeywords(b).join(',');
		const solidDefinitionChanged = shapeChanged || obstructionsChanged || openBoundaryChanged;
		const pointerInputChanged = a.POINTER_INPUT !== b.POINTER_INPUT;
		const pointerTargetChanged = a.POINTER_TARGET !== b.POINTER_TARGET;
		const performanceResetChanged =
			a.AUTO_PERFORMANCE !== b.AUTO_PERFORMANCE ||
			a.PAUSED !== b.PAUSED ||
			a.AUTO_PERFORMANCE_TARGET_FRAME_MS !== b.AUTO_PERFORMANCE_TARGET_FRAME_MS ||
			a.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS !== b.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS ||
			a.AUTO_PERFORMANCE_MIN_SUBSTEPS !== b.AUTO_PERFORMANCE_MIN_SUBSTEPS ||
			patch.pressureIterations !== undefined ||
			patch.substeps !== undefined;
		const configChanged = (Object.keys(b) as (keyof ResolvedConfig)[]).some((key) => a[key] !== b[key]);

		// Programs and the display keyword variant are prepared before config is
		// committed. A compile/link failure leaves the old config and resources live.
		let preparedOutletChains: [FBO[], FBO[]] | undefined;
		let preparedTracers: FlowTracers | null | undefined;
		let preparedTracerDepth: FBO | undefined;
		const preparedDisplayVariant = this.withGl(() => {
			this.ensureProgramsFor(b);
			if (b.FLOW?.tracers && !this.tracerFailure && this.ext.isWebGL2) this.prepareTracerDisplay(b);
			const display = this.displayMaterial.prepareKeywords(this.displayKeywords(b));
			// Stage this optional group before config or simulation resize can commit.
			if (outletRelaxChanged || (simChanged && needsOutletRelax(b.FLOW))) {
				const size = getResolution(this.gl, b.SIM_RESOLUTION, this.bufferWidth(), this.bufferHeight());
				preparedOutletChains = this.createOutletRelaxChains(b, size.width, size.height);
			}
			if (tracersChanged || dyeChanged || simChanged) {
				const options = b.FLOW?.tracers;
				if (!options) preparedTracers = null;
				else if (!this.tracerFailure) {
					try {
						if (!this.ext.isWebGL2 || !this.gl.getExtension('EXT_color_buffer_float')) throw new Error('RGBA32F state requires WebGL2/EXT_color_buffer_float');
						const size = getResolution(this.gl, b.DYE_RESOLUTION, this.bufferWidth(), this.bufferHeight());
						if (tracersChanged) preparedTracers = new FlowTracers(this.gl as WebGL2RenderingContext, options.capacity ?? TRACERS.capacity, this.tracerPrograms as TracerPrograms, size.width, size.height, this.ext.supportLinearFiltering);
						else preparedTracerDepth = this.tracers?.prepareDepth(size.width, size.height);
					} catch (error) {
						// Existing healthy inventory/config survive allocation failures; retry is allowed.
						if (this.tracers) {
							// The staged outlet group is not committed yet: free it with the failed update.
							for (const chain of preparedOutletChains ?? []) for (const fbo of chain) disposeFBO(this.gl, fbo);
							throw error;
						}
						this.warnTracers(error);
					}
				}
			}
			return display;
		});
		if (preparedDisplayVariant === undefined) return;
		this.config = b;
		if (!b.FLOW?.tracers) this.tracerFailure = null;
		this.withGl(() => {
			if (preparedTracers !== undefined) { this.tracers?.dispose(); this.tracers = preparedTracers; }
			this.tracers?.commitDepth(preparedTracerDepth);
		});
		if (a.PAUSED && !b.PAUSED) this.presentationGate.reset();
		if (a.DENSITY_LOCK_TARGET !== b.DENSITY_LOCK_TARGET) {
			this.targetDecayLock = false;
			this.cancelLockProbe();
		}
		this.cancelSettleProbe();
		this.wake();
		if (performanceResetChanged) this.resetPerformanceGovernor();
		if (a.BACK_COLOR !== b.BACK_COLOR) {
			this.normalizedBackColor = normalizeColor(b.BACK_COLOR);
		}
		if (a.INITIAL_BACK_COLOR !== b.INITIAL_BACK_COLOR) {
			this.normalizedInitialBackColor = b.INITIAL_BACK_COLOR ? normalizeColor(b.INITIAL_BACK_COLOR) : null;
		}
		if (
			b.SPLAT_ON_HOVER ||
			!b.POINTER_INPUT ||
			b.HOVER_DWELL_DELAY === null ||
			a.HOVER_DWELL_DELAY !== b.HOVER_DWELL_DELAY
		) {
			this.clearHoverDwell();
		}

		const applyResourceChanges = () => {
			try {
				if (dyeChanged || concentrationDyeActive(a) !== concentrationDyeActive(b)) this.initDyeFramebuffers('preserve');
				else if (scalarNeedChanged) this.syncScalarFramebuffer('preserve');
				if (simChanged) this.initSimulationFramebuffers('preserve', preparedOutletChains);
				else if (preparedOutletChains) this.replaceOutletRelaxChains(preparedOutletChains);
				if (bloomResourceChanged) this.initBloomFramebuffers('preserve');
				if (sunraysResourceChanged) this.initSunraysFramebuffers('preserve');
				if (shapeChanged) this.initMaskTexture();
				if (obstructionsChanged) this.initObstructionMaskTexture();
				if (solidDefinitionChanged) this.initSolidMaskTexture();
				if (simChanged || solidDefinitionChanged) this.initSolidDerivedTextures();
				if (prescribedChanged) this.initPrescribedGridTextures();
				if (glassChanged) this.initGlassFramebuffer();
				if (displayChanged) this.updateKeywords(preparedDisplayVariant);
				if (distortionChanged || distortionFieldChanged) this.syncAccelTarget();
				if (stickyChanged || stickyMaskChanged) this.initStickyMaskTexture();
				if (distortionImageChanged) this.loadDistortionImage(b.DISTORTION_IMAGE_URL);
				if (revealCoverImageChanged) this.loadRevealCoverImage(b.REVEAL_COVER_IMAGE_URL);
			} finally {
				// Free unadopted staged outlet targets inside the GL scope, before a shared
				// transition failure can dispose this engine (adopted ones dispose frees).
				if (preparedOutletChains && this.outletReduceChains !== preparedOutletChains) {
					for (const chain of preparedOutletChains) for (const fbo of chain) disposeFBO(this.gl, fbo);
				}
			}
		};
		const otherResourceChanged =
			outletRelaxChanged || tracersChanged || simChanged || dyeChanged || scalarNeedChanged || bloomResourceChanged || sunraysResourceChanged ||
			obstructionsChanged || openBoundaryChanged || prescribedChanged || displayChanged || glassChanged ||
			kwChanged || revealChanged || revealCoverImageChanged || distortionChanged || distortionFieldChanged || obstructionColorChanged ||
			stickyChanged || stickyMaskChanged || distortionImageChanged;
		const resourceChanged = shapeChanged || otherResourceChanged;
		// In-place GPU svgPath updates (e.g. FluidBackground scrolling) reuse the
		// existing mask texture, solid FBOs, and SDF without allocating GL objects,
		// so they skip the synchronous gl.getError() round-trips in transition().
		const inPlaceGpuSvgMaskUpdate =
			shapeChanged &&
			!otherResourceChanged &&
			this.canUseGpuSvgMask(b) &&
			this.maskTexture !== null &&
			this.solidMaskFBO !== null &&
			this.solidNeighborFBO !== null &&
			a.CONTAINER_SHAPE?.type === 'svgPath' &&
			(a.CONTAINER_SHAPE.maskResolution ?? 512) === (b.CONTAINER_SHAPE?.type === 'svgPath' ? (b.CONTAINER_SHAPE.maskResolution ?? 512) : -1);
		// Outlet chains are only staged when outletRelaxChanged/simChanged, both resource changes.
		if (resourceChanged) {
			if (inPlaceGpuSvgMaskUpdate) {
				this.withGl(() => this.profileLifecycle('reconfigure', applyResourceChanges));
			} else {
				this.transition('reconfigure', () => this.profileLifecycle('reconfigure', applyResourceChanges));
			}
		}
		if (pointerInputChanged || pointerTargetChanged) {
			// Reinstall listeners when input toggles or target changes
			this.removePointerListeners();
			if (b.POINTER_INPUT) {
				this.installPointerListeners();
			}
		}
		if (configChanged) this.invalidateRender();
		if (this.still) this.renderOnce();
	}

	/* ---------------------------------------------------------------------- */
	/*                         RAF + context loss                             */
	/* ---------------------------------------------------------------------- */

	private startRaf(): void {
		if (this.rafRunning) return;
		this.presentationGate.reset();
		this.rafRunning = true;
		// The scheduler evicts a throwing tick so siblings keep rendering; mirror
		// that here so isPaused reports the stopped loop and resume() can retry.
		this.stopFrames = subscribeFrame(this.tick, (error) => {
			this.stopFrames = null;
			this.rafRunning = false;
			notifyHost(this.onFrameError, 'onFrameError', error);
		});
	}

	private stopRaf(): void {
		this.stopFrames?.();
		this.stopFrames = null;
		this.rafRunning = false;
	}

	private handleContextLost(e?: Event): void {
		e?.preventDefault(); // Signals to the browser we intend to restore
		this.contextLost = true;
		// Restore rebuilds everything, a pending deferred construction included.
		this.startedPrograms = null;
		this.startedJumpFlood = null;
		this.initPending = false;
		this.invalidateVelocitySnapshots();
		this.velocitySnapshotProgram = null;
		this.cancelSettleProbe();
		this.profiler?.rejectContextLost();
		this.stopRaf();
	}

	private handleContextRestored(): void {
		if (this.disposed || this.failed) return;
		const restoreStart = this.benchmarkInstrument ? performance.now() : 0;
		this.contextLost = false;
		this.disposeBenchmarkProfiler();
		this.invalidateLostContextHandles();
		// Full reinit — the GL state is wiped on context loss. The shared host
		// fans restore out to its instances one after another, so a failure here
		// stops only this instance (ADR-0085 render-failed), never its siblings.
		try {
			this.initContext();
			this.initBenchmarkProfiler();
			this.withGl(() => {
				this.clearGlErrors();
				this.profileLifecycle('shaderCompile', () => this.compileShaders());
				this.startPrograms();
				this.completeInit('context restore');
			});
		} catch (error) {
			this.failTransition(error);
			return;
		}
		this.profiler?.recordLifecycle('contextRestore', performance.now() - restoreStart);
		if (this.config.POINTER_INPUT && !this.pointerListenersInstalled) {
			this.installPointerListeners();
		}
		if (this.still) {
			this.withGl(() => {
				this.settleSteps();
				this.renderOnce();
			});
		} else if (this.autoStart && !this.userPaused) {
			this.settled = false;
			this.settleFrames = 0;
			this.settleQuietChecks = 0;
			this.startRaf();
		}
	}

	/**
	 * Drop framebuffer/texture references the browser already destroyed with the
	 * lost context. Deleting them after restoration is both unnecessary and can
	 * generate invalid-object GL errors; CPU config is retained and rebuilt.
	 */
	private invalidateLostContextHandles(): void {
		// Context loss already destroyed these programs/shaders; detach on restore is invalid.
		this.displayMaterial = undefined!;
		this.resetOptionalProgramHandles();
		this.blurVertexShader = undefined!;
		// Absent when the engine was built against an already-lost shared context.
		this.ditheringTexture?.dispose();
		this.distortionTexture = null;
		this.distortionLoadedUrl = null;
		this.distortionTextureW = 0;
		this.distortionTextureH = 0;
		this.revealCoverTexture = null;
		this.revealCoverLoadedUrl = null;
		this.revealCoverReady = false;
		this.revealCoverTextureW = 0;
		this.revealCoverTextureH = 0;
		this.accelPrev = null;
		this.accelValid = false;
		this.maskTexture = null;
		this.maskData = null;
		this.maskPathProbe = null;
		this.maskW = 0;
		this.maskH = 0;
		this.jumpFlood = null;
		this.containerSdf = null;
		this.obstructionSdf = null;
		this.stickyMaskTexture = null;
		this.stickyMaskW = 0;
		this.stickyMaskH = 0;
		this.stickyFallbackTexture = null;
		this.obstructionMaskTexture = null;
		this.obstructionMaskData = null;
		this.obstructionMaskW = 0;
		this.obstructionMaskH = 0;
		this.solidMaskTexture = null;
		this.solidMaskFBO = null;
		this.solidMaskData = null;
		this.solidMaskW = 0;
		this.solidMaskH = 0;
		this.solidNeighborTexture = null;
		this.solidNeighborFBO = null;
		this.solidClearanceTexture = null;
		this.prescribedVelocityTexture = null;
		this.prescribedScalarTexture = null;
		this.scalar = null;
		this.scalarRhs = null;
		this.scalarDiffusionRhs = null;
		this.scalarDiffusion = null;
		this.scalarAdvected = null;
		this.dyeAdvected = null;
		this.marbleSource = null;
		this.marbleCaptured = false;
		this.thermalMrtFbo = null;
		this.baseVertexShader300 = null;
		this.emission = null;
		this.tracers = null;
		this.tracerFailure = null;
		this.tracerVertices = {};
		this.tracerDisplayMaterial = null;
		this.bloom = null;
		this.bloomFramebuffers = [];
		this.sunrays = null;
		this.sunraysTemp = null;
		this.sceneFBO = null;
		this.outletReduceChains = [[], []];
		this.settleVelocityChain = [];
		this.settleDyeChain = [];
		this.settlePbo = null;
		this.settleProbe = null;
		this.lockPbo = null;
		this.lockProbe = null;
	}

	/** Rebuild the configured deterministic opening after construction/restore. */
	private replayOpeningScene(): void {
		this.invalidateVelocitySnapshots();
		this.cancelLockProbe();
		this.manualDecayLock = false;
		this.targetDecayLock = false;
		this.rng = mulberry32(this.config.SEED);
		this.colorUpdateTimer = 0;
		this.autoSplatTimer = 0;
		this.dyeMayContainContent = false;
		this.solverMayContainContent = false;
		if (this.config.INITIAL_FILL) {
			this.applyInitialFill(this.config.INITIAL_FILL);
		}
		this.multipleSplats(this.initialRandomSplatCount(), true);
		const openingRadius = this.config.INITIAL_SPLAT_RADIUS ?? undefined;
		for (const s of this.openingPresetSplats) {
			this.splatWithDose(s.x, s.y, s.dx, s.dy, s.color, S.DYE_SPLAT_DOSE, openingRadius);
		}
		this.lastUpdateTime = performance.now();
		this.resetPointerDtOnNextFrame = true;
		this.engineStartTime = this.lastUpdateTime;
		this.simTime = 0;
		this.marbleCaptured = false;
		this.invalidateRender();
	}

	dispose(): void {
		if (this.disposed) return;
		// A deferred construction that never finished: drop its links, build nothing.
		if (this.initPending) {
			this.initPending = false;
			if (!this.host) for (const program of this.startedPrograms?.programs.values() ?? []) if (program) this.gl.deleteProgram(program);
			this.startedPrograms = null;
		}
		this.clearHoverDwell();
		this.cancelSettleProbe();
		this.cancelLockProbe();
		this.invalidateVelocitySnapshots(true);
		this.withGl(() => {
			if (!this.host && this.velocitySnapshotProgram) this.gl.deleteProgram(this.velocitySnapshotProgram.program);
		});
		this.velocitySnapshotProgram = null;
		this.disposed = true;

		this.stopRaf();
		untrackFps(this.fps);
		this.fps = null;
		this.disposeBenchmarkProfiler();

		if (!this.host) {
			this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
			this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
		}
		// A lazy scroll-out frees the slot; scroll-in re-acquires through the same rule.
		this.releaseOwnSlot();

		if (this.pointerListenersInstalled) {
			this.removePointerListeners();
		}

		const gl = this.gl;
		if (!gl) {
			if (this.host) {
				releaseGlHost(this.hostInstance);
				this.host = null;
			}
			return;
		}

		const disposeTracers = () => {
			this.tracers?.dispose();
			this.tracers = null;
			this.tracerDisplayMaterial?.dispose();
			if (!this.host) for (const p of Object.values(this.tracerPrograms)) gl.deleteProgram(p.program);
			for (const v of Object.values(this.tracerVertices)) gl.deleteShader(v);
		};
		if (this.host && !this.contextLost) this.host.run(this.hostInstance, disposeTracers);
		else if (!this.contextLost) disposeTracers();
		// FBOs
		disposeDoubleFBO(gl, this.dye);
		disposeDoubleFBO(gl, this.velocity);
		disposeFBO(gl, this.accelPrev ?? undefined);
		this.accelPrev = null;
		this.accelValid = false;
		disposeFBO(gl, this.velocitySource);
		disposeFBO(gl, this.divergence);
		disposeFBO(gl, this.curlFBO);
		for (const chain of this.outletReduceChains) for (const fbo of chain) disposeFBO(gl, fbo);
		for (const fbo of [...this.settleVelocityChain, ...this.settleDyeChain]) disposeFBO(gl, fbo);
		this.outletReduceChains = [[], []];
		this.settleVelocityChain = [];
		this.settleDyeChain = [];
		if (this.settlePbo) gl.deleteBuffer(this.settlePbo);
		this.settleProbe = null;
		this.settlePbo = null;
		if (this.lockPbo) gl.deleteBuffer(this.lockPbo);
		this.lockProbe = null;
		this.lockPbo = null;
		disposeDoubleFBO(gl, this.pressure);
		if (this.scalar) {
			disposeDoubleFBO(gl, this.scalar);
			this.scalar = null;
		}
		disposeFBO(gl, this.scalarDiffusionRhs ?? undefined);
		if (this.scalarDiffusion) disposeDoubleFBO(gl, this.scalarDiffusion);
		disposeFBO(gl, this.scalarRhs ?? undefined);
		disposeFBO(gl, this.scalarAdvected ?? undefined);
		disposeFBO(gl, this.dyeAdvected ?? undefined);
		disposeFBO(gl, this.marbleSource ?? undefined);
		if (this.thermalMrtFbo) gl.deleteFramebuffer(this.thermalMrtFbo);
		disposeFBO(gl, this.emission ?? undefined);
		this.scalarRhs = null;
		this.scalarAdvected = null;
		this.dyeAdvected = null;
		this.marbleSource = null;
		this.marbleCaptured = false;
		this.thermalMrtFbo = null;
		this.emission = null;
		disposeFBO(gl, this.bloom ?? undefined);
		this.bloom = null;
		for (const fbo of this.bloomFramebuffers) disposeFBO(gl, fbo);
		this.bloomFramebuffers = [];
		disposeFBO(gl, this.sunrays ?? undefined);
		disposeFBO(gl, this.sunraysTemp ?? undefined);
		this.sunrays = null;
		this.sunraysTemp = null;
		if (this.sceneFBO) {
			disposeFBO(gl, this.sceneFBO);
			this.sceneFBO = null;
		}

		if (this.ditheringTexture) {
			this.ditheringTexture.dispose();
			gl.deleteTexture(this.ditheringTexture.texture);
		}

		// Distortion texture
		if (this.distortionTexture) {
			gl.deleteTexture(this.distortionTexture);
			this.distortionTexture = null;
			this.distortionLoadedUrl = null;
		}
		this.distortionTextureW = 0;
		this.distortionTextureH = 0;

		// Reveal cover image texture
		if (this.revealCoverTexture) {
			gl.deleteTexture(this.revealCoverTexture);
			this.revealCoverTexture = null;
			this.revealCoverLoadedUrl = null;
		}
		this.revealCoverReady = false;
		this.revealCoverTextureW = 0;
		this.revealCoverTextureH = 0;

		// Mask texture
		if (this.maskTexture) {
			gl.deleteTexture(this.maskTexture);
			this.maskTexture = null;
			this.maskData = null;
		}
		this.maskPathProbe = null;
		this.maskCanvas = null;
		this.maskCanvasCtx = null;

		disposeFBO(gl, this.containerSdf ?? undefined);
		disposeFBO(gl, this.obstructionSdf ?? undefined);
		this.containerSdf = null;
		this.obstructionSdf = null;
		this.jumpFlood?.dispose();
		this.jumpFlood = null;
		for (const program of this.takeStartedJumpFlood() ?? []) gl.deleteProgram(program);

		// Sticky mask texture
		if (this.stickyMaskTexture) {
			gl.deleteTexture(this.stickyMaskTexture);
			this.stickyMaskTexture = null;
		}
		this.stickyMaskW = 0;
		this.stickyMaskH = 0;
		if (this.stickyFallbackTexture) {
			gl.deleteTexture(this.stickyFallbackTexture);
			this.stickyFallbackTexture = null;
		}

		// Obstruction mask texture
		if (this.obstructionMaskTexture) {
			gl.deleteTexture(this.obstructionMaskTexture);
			this.obstructionMaskTexture = null;
			this.obstructionMaskData = null;
		}

		this.disposeSolidMask();
		this.disposeSolidNeighbors();

		if (this.solidClearanceTexture) {
			gl.deleteTexture(this.solidClearanceTexture);
			this.solidClearanceTexture = null;
		}

		if (this.prescribedVelocityTexture) {
			gl.deleteTexture(this.prescribedVelocityTexture);
			this.prescribedVelocityTexture = null;
		}
		if (this.prescribedScalarTexture) {
			gl.deleteTexture(this.prescribedScalarTexture);
			this.prescribedScalarTexture = null;
		}

		// Programs
		const programs = [
			this.blurProgram,
			this.copyProgram,
			this.clearProgram,
			this.bloomPrefilterProgram,
			this.bloomBlurProgram,
			this.bloomFinalProgram,
			this.sunraysMaskProgram,
			this.sunraysProgram,
			this.splatProgram,
			this.advectionProgram,
			this.advectionMacCormackProgram,
			this.dyeAdvectionMacCormackProgram,
			this.initialFillProgram,
			this.ambientDriftProgram,
			this.divergenceProgram,
			this.curlProgram,
			this.vorticityProgram,
			this.viscosityProgram,
			this.viscosityJacobi2Program,
			this.wallFrictionProgram,
			this.pressureProgram,
			this.pressureJacobi2Program,
			this.gradientSubtractProgram,
			this.settleMaxProgram,
			this.pointerSplatProgram,
			this.flowSourceProgram,
			this.thermalAdvectionProgram,
			this.thermalAdvectionMrtProgram,
			this.thermalCopyProgram,
			this.scalarDiffusionProgram,
			this.scalarDiffusionExtractProgram,
			this.scalarDiffusionMergeProgram,
			this.scalarRadiationProgram,
			this.emissionProgram,
			this.flowOutletProgram,
			this.flowOutletReduceProgram,
			this.flowOutletRelaxProgram,
			this.flowForceProgram,
			this.flowDisturbanceProgram,
			this.prescribedFieldProgram,
			this.applyMaskProgram,
			this.solidMaskFromCoverageProgram,
			this.solidNeighborsFromMaskProgram,
			this.glassProgram
		].filter((program): program is ProgramWrap => program != null);
		this.displayMaterial?.dispose();
		if (this.host) {
			// Programs and the quad belong to the shared cache; this instance owned
			// only the fields freed above. The last release frees the context slot
			// (ADR-0088); never lose a context siblings still use.
			this.resetOptionalProgramHandles();
			releaseGlHost(this.hostInstance);
			this.host = null;
			return;
		}
		for (const p of programs) gl.deleteProgram(p.program);

		// Shaders
		if (this.baseVertexShader) gl.deleteShader(this.baseVertexShader);
		if (this.baseVertexShader300) gl.deleteShader(this.baseVertexShader300);
		this.baseVertexShader300 = null;
		if (this.blurVertexShader) gl.deleteShader(this.blurVertexShader);
		for (const s of this.fragmentShaders) gl.deleteShader(s);
		this.fragmentShaders = [];

		// Buffers
		if (this.vertexBuffer) gl.deleteBuffer(this.vertexBuffer);
		if (this.indexBuffer) gl.deleteBuffer(this.indexBuffer);
	}

	/* ---------------------------------------------------------------------- */
	/*                              Initialization                            */
	/* ---------------------------------------------------------------------- */

	/**
	 * Choose the GL surface once per engine. WebGL2 instances share one hidden
	 * context (ADR-0082 option A); WebGL1, a canvas already bound to another
	 * context, and requireHardwareAcceleration (the shared context cannot carry
	 * failIfMajorPerformanceCaveat per instance) keep a context per canvas.
	 * Capability-driven: there is no public backend option.
	 */
	private acquireContext(): void {
		const previous = canvasTiers.get(this.canvas);
		const shared = previous
			? previous === 'shared'
			: forcedTier === 'shared' ||
				(forcedTier === 'auto' && (this.preferSharedContext || ownContextEngines >= OWN_CONTEXT_LIMIT));
		if (shared && !this.config.REQUIRE_HARDWARE_ACCELERATION) {
			try {
				this.host = acquireGlHost(this.hostInstance);
			} catch (error) {
				// No WebGL2 (or no bitmaprenderer): fall through to the per-canvas path,
				// which classifies the failure. Anything else is a real bug.
				if (!(error instanceof WebGLUnavailableError) && !/bitmaprenderer/.test(String(error))) throw error;
				this.host = null;
			}
		}
		// Recorded at once: the canvas is now a bitmaprenderer for good.
		if (this.host) canvasTiers.set(this.canvas, 'shared');
		if (this.host?.gl.isContextLost()) {
			this.gl = this.host.gl;
			this.ext = this.host.ext;
			this.contextLost = true;
		} else {
			this.initContext();
		}
		if (!this.host) {
			canvasTiers.set(this.canvas, 'own');
			this.ownSlot = true;
			ownContextEngines++;
		}
	}

	private releaseOwnSlot(): void {
		if (!this.ownSlot) return;
		this.ownSlot = false;
		ownContextEngines--;
	}

	private initContext(): void {
		let gl: GL;
		let ext: ExtInfo;
		if (this.host) {
			({ gl, ext } = this.host);
		} else {
			({ gl, ext } = getWebGLContext(this.canvas, {
				requireHardwareAcceleration: this.config.REQUIRE_HARDWARE_ACCELERATION
			}));
		}
		this.gl = gl;
		this.ext = ext;
		const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | number[] | null;
		const fitted = fitDrawingBufferSize(
			this.canvas.width,
			this.canvas.height,
			viewport ? Number(viewport[0]) : this.canvas.width,
			viewport ? Number(viewport[1]) : this.canvas.height
		);
		// Assigning even an unchanged size clears a canvas (on the shared path it
		// would blank the presented bitmap), so only write a real change.
		if (this.canvas.width !== fitted.width) this.canvas.width = fitted.width;
		if (this.canvas.height !== fitted.height) this.canvas.height = fitted.height;

		this.applyHardwareLimits(this.config);
	}

	private applyHardwareLimits(config: ResolvedConfig): void {
		if (!this.ext || this.ext.supportLinearFiltering !== false) return;
		config.SHADING = false;
		config.BLOOM = false;
		config.SUNRAYS = false;
		config.GLASS = false;
		config.DYE_RESOLUTION = Math.min(config.DYE_RESOLUTION, 512);
	}

	private initBenchmarkProfiler(): void {
		this.profiler = this.benchmarkInstrument
			? new EngineProfiler(createTimerQueryAdapter(this.gl, this.benchmarkForceCpu))
			: null;
	}

	private disposeBenchmarkProfiler(): void {
		this.profiler?.dispose();
		this.profiler = null;
	}

	/** @internal */
	isBenchmarkTimed(): boolean {
		return !!this.profiler && this.profiler.timerKind !== 'cpu';
	}

	private profileLifecycle<T>(phase: ProfileLifecyclePhase, action: () => T): T {
		if (!this.profiler) return action();
		const start = performance.now();
		try {
			return action();
		} finally {
			this.profiler.recordLifecycle(phase, performance.now() - start);
		}
	}

	/** @internal Whole-frame/lifecycle profiler snapshot for the dev bench. */
	getBenchProfile(): EngineProfileSnapshot | null {
		if (!this.profiler) return null;
		return this.profiler.snapshot(this.profileEnvironment(), this.profileResources());
	}

	private profileEnvironment(): ProfileEnvironment {
		const gl = this.gl;
		const debug = gl.getExtension('WEBGL_debug_renderer_info') as {
			UNMASKED_RENDERER_WEBGL: number;
			UNMASKED_VENDOR_WEBGL: number;
		} | null;
		const rect = this.canvas.getBoundingClientRect();
		const cssWidth = rect.width || this.canvas.clientWidth || this.canvas.width;
		const cssHeight = rect.height || this.canvas.clientHeight || this.canvas.height;
		return {
			browser: typeof navigator === 'undefined' ? 'unknown' : navigator.userAgent,
			webglVersion: this.ext.isWebGL2 ? 'WebGL2' : 'WebGL1',
			renderer: String(debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
			vendor: String(debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)),
			devicePixelRatio: typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1,
			effectivePixelRatioX: cssWidth > 0 ? this.bufferWidth() / cssWidth : 0,
			effectivePixelRatioY: cssHeight > 0 ? this.bufferHeight() / cssHeight : 0,
			cssWidth,
			cssHeight,
			drawingBufferWidth: this.bufferWidth(),
			drawingBufferHeight: this.bufferHeight(),
			canvasPixels: this.bufferWidth() * this.bufferHeight(),
			simWidth: this.velocity.width,
			simHeight: this.velocity.height,
			dyeWidth: this.dye.width,
			dyeHeight: this.dye.height,
			linearFiltering: this.ext.supportLinearFiltering,
			timerQuery: this.profiler?.timerKind ?? 'cpu',
			contextLost: this.contextLost
		};
	}

	private profileResources(): ProfileResources {
		const gl = this.gl;
		const half = this.ext.halfFloatTexType;
		let bytes = 0;
		const add = (fbo: FBO | null | undefined, format: number, type = half) => {
			if (fbo) bytes += estimateTextureBytes(gl, fbo.width, fbo.height, format, type, half);
		};
		const addDouble = (fbo: DoubleFBO | null | undefined, format: number, type = half) => {
			if (!fbo) return;
			add(fbo.read, format, type);
			add(fbo.write, format, type);
		};
		addDouble(this.dye, this.ext.formatRGBA.format, this.dyeFloat ? gl.FLOAT : half);
		const scalarType = this.scalarFloat ? gl.FLOAT : half;
		addDouble(this.scalar, this.ext.formatRGBA.format, scalarType);
		add(this.scalarRhs, this.ext.formatRGBA.format, scalarType);
		add(this.scalarDiffusionRhs, (gl as WebGL2RenderingContext).RED, gl.FLOAT);
		addDouble(this.scalarDiffusion, (gl as WebGL2RenderingContext).RED, gl.FLOAT);
		add(this.scalarAdvected, this.ext.formatRGBA.format, scalarType);
		add(this.dyeAdvected, this.ext.formatRGBA.format, scalarType);
		add(this.marbleSource, this.ext.formatRGBA.format);
		add(this.emission, this.ext.formatRGBA.format);
		addDouble(this.velocity, this.ext.formatRG.format);
		add(this.velocitySource, this.ext.formatRG.format);
		for (const chain of this.outletReduceChains) for (const fbo of chain) add(fbo, this.ext.formatRG.format);
		add(this.divergence, this.ext.formatR.format);
		add(this.curlFBO, this.ext.formatR.format);
		addDouble(this.pressure, this.ext.formatR.format);
		add(this.bloom, this.ext.formatRGBA.format);
		for (const fbo of this.bloomFramebuffers) add(fbo, this.ext.formatRGBA.format);
		add(this.sunrays, this.ext.formatR.format);
		add(this.sunraysTemp, this.ext.formatR.format);
		add(this.sceneFBO, gl.RGBA, gl.UNSIGNED_BYTE);
		const byteTexture = (exists: unknown, width: number, height: number, channels: number) => {
			if (exists) bytes += Math.max(0, width) * Math.max(0, height) * channels;
		};
		byteTexture(this.maskTexture, this.maskW, this.maskH, 1);
		for (const sdf of [this.containerSdf, this.obstructionSdf]) byteTexture(sdf, sdf?.width ?? 0, sdf?.height ?? 0, 2);
		bytes += this.jumpFlood?.seedBytes() ?? 0;
		byteTexture(this.stickyMaskTexture, this.stickyMaskW, this.stickyMaskH, 1);
		byteTexture(this.stickyFallbackTexture, 1, 1, 1);
		byteTexture(this.obstructionMaskTexture, this.obstructionMaskW, this.obstructionMaskH, 1);
		byteTexture(this.solidMaskTexture, this.solidMaskW, this.solidMaskH, 1);
		byteTexture(this.solidNeighborTexture, this.velocity.width, this.velocity.height, 4);
		byteTexture(this.solidClearanceTexture, this.velocity.width, this.velocity.height, 1);
		byteTexture(this.distortionTexture, this.distortionTextureW, this.distortionTextureH, 4);
		byteTexture(this.revealCoverTexture, this.revealCoverTextureW, this.revealCoverTextureH, 4);
		byteTexture(this.ditheringTexture?.texture, this.ditheringTexture?.width ?? 0, this.ditheringTexture?.height ?? 0, 3);
		const prescribed = this.config.FLOW?.prescribed;
		if (prescribed?.kind === 'grid') {
			byteTexture(this.prescribedVelocityTexture, prescribed.velocity?.width ?? 0, prescribed.velocity?.height ?? 0, 4);
			const scalar = Object.values(prescribed.scalars ?? {})[0];
			byteTexture(this.prescribedScalarTexture, scalar?.width ?? 0, scalar?.height ?? 0, 4);
		}
		bytes += this.tracers?.memoryBytes ?? 0;
		return { estimatedTextureBytes: bytes, canvasPixels: this.bufferWidth() * this.bufferHeight() };
	}

	private compileShaders(): void {
		// Context restore invalidates every shader. Rebuild only the set selected
		// by the effective, capability-gated configuration.
		this.fragmentShaders = [];
		this._fragmentShadersByName = {};
		this.blurVertexShader = undefined!;
		this.resetOptionalProgramHandles();
		this.useMacCormack = this.config.ADVECTION_SCHEME === 'maccormack' && this.ext.supportLinearFiltering;
		// Shared host: programs are compiled and linked once per page by its cache.
		if (this.host) return;

		const gl = this.gl;
		this.baseVertexShader = compileShader(gl, gl.VERTEX_SHADER, S.baseVertexShader);

		const selected = this.selectedOptionalPrograms(this.config);
		if (selected.has('blur')) {
			this.blurVertexShader = compileShader(gl, gl.VERTEX_SHADER, S.blurVertexShader);
		}
		for (const name of [...CORE_PROGRAM_NAMES, ...selected]) {
			if (name.startsWith('tracer') && this.tracerFailure) continue;
			try {
				const fragment = this.compileFragmentShader(name);
				this._fragmentShadersByName[name] = fragment;
				this.fragmentShaders.push(fragment);
			} catch (error) { if (!name.startsWith('tracer')) throw error; this.warnTracers(error); }
		}
	}

	private _fragmentShadersByName: Partial<Record<EngineProgramName, WebGLShader>> = {};
	/** Links begun by startPrograms; null once finishPrograms assigned them. */
	private startedPrograms: { names: EngineProgramName[]; programs: Map<EngineProgramName, WebGLProgram | null>; display: string[]; jumpFlood: boolean } | null = null;
	/** deferInit construction waiting on links; see ensureReady. */
	private initPending = false;
	/** Own-context jump-flood links started with the batch, finished by buildMaskSdf. */
	private startedJumpFlood: WebGLProgram[] | null = null;

	/** Buffers, the display material and every link the config selects, started without waiting. */
	private startPrograms(): void {
		const gl = this.gl;
		const host = this.host;

		let rawBlit: BlitFn;
		if (host) {
			// The host quad VAO is rebound on every blit, so attribute 0 never
			// depends on what a sibling (or a model engine) left bound.
			rawBlit = (target, clear) => host.blit(target, clear);
		} else {
			this.vertexBuffer = gl.createBuffer()!;
			this.indexBuffer = gl.createBuffer()!;
			rawBlit = createBlit(gl, this.vertexBuffer, this.indexBuffer);
		}
		if (this.profiler) {
			this.blit = (target, clear) => {
				const pixels = target ? target.width * target.height : this.bufferWidth() * this.bufferHeight();
				this.profiler?.recordDraw(pixels);
				rawBlit(target, clear);
			};
		} else {
			this.blit = rawBlit;
		}

		// On restore, Material still owns stale handles from the lost context.
		if (this.displayMaterial) this.displayMaterial.dispose();
		this.displayMaterial = host
			? new Material(gl, (keywords) => host.program(...displayProgramArgs(keywords)), S.displayShaderSource)
			: new Material(gl, this.baseVertexShader, S.displayShaderSource);

		// Start every link, the display variant included, before the first
		// status query (see createProgram).
		const names = [...CORE_PROGRAM_NAMES, ...this.selectedOptionalPrograms(this.config)].filter(
			(name) => !(name.startsWith('tracer') && this.tracerFailure)
		);
		const display = this.displayKeywords(this.config);
		const c = this.config;
		const jumpFlood = !this.jumpFlood && supportsJumpFlood(this.ext) && (c.CONTAINER_SHAPE?.type === 'svgPath' || !!c.OBSTRUCTIONS?.length);
		this.startedPrograms = { names, programs: new Map(names.map((name) => [name, this.startProgram(name)])), display, jumpFlood };
		if (host) host.prefetch(...displayProgramArgs(display));
		else this.displayMaterial.prefetchKeywords(display);
		// The mask SDF (allocateResources) would otherwise link these afterwards, serially.
		if (jumpFlood) {
			if (host) for (const [name, src] of Object.entries(JUMP_FLOOD_SOURCES)) host.prefetch(name, S.baseVertexShader, src);
			else this.startedJumpFlood ??= startJumpFloodPrograms(gl, this.baseVertexShader);
		}
		// Send the links to the GPU process now; queued commands otherwise wait
		// for the end of the task (other engines may still be mounting), and
		// COMPLETION_STATUS_KHR cannot turn true before they arrive.
		gl.flush();
	}

	/** Whether finishPrograms would return without waiting on a link. */
	private programsLinked(): boolean {
		const started = this.startedPrograms;
		if (!started) return true;
		const host = this.host;
		if (host) {
			return (
				started.names.every((name) => host.ready(...this.hostProgramArgs(name))) &&
				host.ready(...displayProgramArgs(started.display)) &&
				(!started.jumpFlood || Object.entries(JUMP_FLOOD_SOURCES).every(([name, src]) => host.ready(name, S.baseVertexShader, src)))
			);
		}
		for (const program of [...started.programs.values(), ...(this.startedJumpFlood ?? [])]) if (program && !linkDone(this.gl, program)) return false;
		return this.displayMaterial.linked(started.display);
	}

	/** Wait for the links startPrograms began and assign them. */
	private finishPrograms(): void {
		const gl = this.gl;
		const started = this.startedPrograms!;
		this.startedPrograms = null;
		for (const name of started.names) {
			try { this.assignProgram(name, this.host ? this.cachedProgram(name) : finishProgram(gl, started.programs.get(name)!)); }
			catch (error) { if (!name.startsWith('tracer')) throw error; this.warnTracers(error); }
		}

		// 1x1 black fallback for sticky mask (prevents undefined sampler reads)
		if (this.stickyFallbackTexture) gl.deleteTexture(this.stickyFallbackTexture);
		this.stickyFallbackTexture = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, this.stickyFallbackTexture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
	}

	private selectedOptionalPrograms(config: ResolvedConfig): Set<OptionalProgramName> {
		const selected = new Set<OptionalProgramName>();
		if (config.BLOOM) {
			selected.add('blur');
			selected.add('bloomPrefilter');
			selected.add('bloomBlur');
			selected.add('bloomFinal');
		}
		if (config.SUNRAYS) {
			selected.add('blur');
			selected.add('sunraysMask');
			selected.add('sunrays');
		}
		if (this.useMacCormack) selected.add('advectionMacCormack');
		if (config.DYE_ADVECTION !== 'semilagrangian' && this.ext.supportLinearFiltering) selected.add('dyeAdvectionMacCormack');
		if (config.INITIAL_FILL) selected.add('initialFill');
		if (config.AMBIENT_DRIFT > 0) selected.add('ambientDrift');
		if (config.GLASS && config.CONTAINER_SHAPE) selected.add('glass');

		const flow = config.FLOW;
		if (flow?.walls === 'no-slip') selected.add('viscosityJacobi2');
		if (flow?.sources?.length) selected.add('flowSource');
		if (hasThermalFlow(flow) || concentrationDyeActive(config)) {
			selected.add('thermalAdvection');
			selected.add('thermalCopy');
			if (canUseThermalMrt(this.ext, config)) selected.add('thermalAdvectionMrt');
		}
		if (needsThermalRhs(flow)) {
			selected.add('scalarDiffusion');
			if (this.supportsThermalFloat()) {
				selected.add('scalarDiffusionExtract');
				selected.add('scalarDiffusionMerge');
			}
		}
		if (flow?.scalarFields?.some((field) => field.radiativeCooling !== undefined)) selected.add('scalarRadiation');
		if (emissionActive(config)) selected.add('emission');
		if (flow?.tracers && this.ext.isWebGL2 && !this.tracerFailure) { selected.add('tracerUpdate'); selected.add('tracerSplat'); selected.add('tracerProbe'); }
		if (flow?.outlets?.length) selected.add('flowOutlet');
		if (needsOutletRelax(flow)) {
			selected.add('flowOutletReduce');
			selected.add('flowOutletRelax');
		}
		for (const force of flow?.forces ?? []) {
			selected.add(force.kind === 'disturbance' ? 'flowDisturbance' : 'flowForce');
		}
		if (flow?.prescribed && (flow.mode ?? 'live') !== 'live') {
			selected.add('prescribedField');
			const physicalMask =
				!!(config.OBSTRUCTIONS && config.OBSTRUCTIONS.length) ||
				(!!config.CONTAINER_SHAPE && !config.OPEN_BOUNDARY);
			if (physicalMask) selected.add('applyMask');
		}
		if (canUseGpuSvgMask(this.ext, this.useMacCormack, config)) {
			selected.add('solidMaskFromCoverage');
			selected.add('solidNeighborsFromMask');
		}
		return selected;
	}

	private useMacCormackDye(config = this.config): boolean {
		return config.DYE_ADVECTION !== 'semilagrangian' && this.ext.supportLinearFiltering;
	}

	private canUseGpuSvgMask(config = this.config): boolean {
		return canUseGpuSvgMask(this.ext, this.useMacCormack, config);
	}

	private disposeSolidMask(): void {
		if (this.solidMaskFBO) {
			disposeFBO(this.gl, this.solidMaskFBO);
			this.solidMaskFBO = null;
			this.solidMaskTexture = null;
		} else if (this.solidMaskTexture) {
			this.gl.deleteTexture(this.solidMaskTexture);
			this.solidMaskTexture = null;
		}
		this.solidMaskData = null;
	}

	private disposeSolidNeighbors(): void {
		if (this.solidNeighborFBO) {
			disposeFBO(this.gl, this.solidNeighborFBO);
			this.solidNeighborFBO = null;
			this.solidNeighborTexture = null;
		} else if (this.solidNeighborTexture) {
			this.gl.deleteTexture(this.solidNeighborTexture);
			this.solidNeighborTexture = null;
		}
	}

	private ensureOptionalProgram(name: OptionalProgramName): ProgramWrap | undefined {
		const existing = this.optionalProgram(name);
		if (existing) return existing;
		if (this.host) {
			const prog = this.profileLifecycle('programLink', () => this.cachedProgram(name));
			this.assignProgram(name, prog);
			return prog;
		}
		let fragment!: WebGLShader;
		this.profileLifecycle('shaderCompile', () => {
			if (name === 'blur' && !this.blurVertexShader) {
				this.blurVertexShader = compileShader(this.gl, this.gl.VERTEX_SHADER, S.blurVertexShader);
			}
			fragment = this.compileFragmentShader(name);
		});
		try {
			const program = this.profileLifecycle('programLink', () =>
				makeProgram(this.gl, this.programVertex(name), fragment)
			);
			this.fragmentShaders.push(fragment);
			this.assignProgram(name, program);
			return program;
		} catch (error) {
			this.gl.deleteShader(fragment);
			throw error;
		}
	}

	private ensureProgramsFor(config: ResolvedConfig): void {
		for (const name of this.selectedOptionalPrograms(config)) {
			if (name.startsWith('tracer') && this.tracerFailure) continue;
			try {
				this.ensureOptionalProgram(name);
			} catch (error) { if (!name.startsWith('tracer')) throw error; this.warnTracers(error); }
		}
	}

	private compileFragmentShader(name: EngineProgramName): WebGLShader {
		const keywords = (name === 'advection' || name === 'thermalAdvection') && !this.ext.supportLinearFiltering ? ['MANUAL_FILTERING'] : null;
		return compileShader(this.gl, this.gl.FRAGMENT_SHADER, this.fragmentSource(name), keywords);
	}

	private fragmentSource(name: EngineProgramName): string {
		switch (name) {
			case 'blur': return S.blurShader;
			case 'copy': return S.copyShader;
			case 'clear': return S.clearShader;
			case 'bloomPrefilter': return S.bloomPrefilterShader;
			case 'bloomBlur': return S.bloomBlurShader;
			case 'bloomFinal': return S.bloomFinalShader;
			case 'sunraysMask': return S.sunraysMaskShader;
			case 'sunrays': return S.sunraysShader;
			case 'splat': return S.splatShader;
			case 'advection': return S.advectionShader;
			case 'advectionMacCormack': return S.advectionMacCormackShader;
			case 'dyeAdvectionMacCormack': return S.dyeAdvectionMacCormackShader;
			case 'initialFill': return S.initialFillShader;
			case 'ambientDrift': return S.ambientDriftShader;
			case 'divergence': return S.divergenceShader;
			case 'curl': return S.curlShader;
			case 'vorticity': return S.vorticityShader;
			case 'viscosity': return S.viscosityShader;
			case 'wallFriction': return S.wallFrictionShader;
			case 'pressure': return S.pressureShader;
			case 'pressureJacobi2': return S.pressureJacobi2Shader;
			case 'gradientSubtract': return S.gradientSubtractShader;
			case 'settleMax': return S.settleMaxShader;
			case 'thermalAdvection': return S.thermalAdvectionShader;
			case 'thermalAdvectionMrt': return S.thermalAdvectionMrtShader;
			case 'thermalCopy': return S.thermalCopyShader;
			case 'scalarDiffusion': return S.scalarDiffusionShader;
			case 'scalarDiffusionExtract': return S.scalarDiffusionExtractShader;
			case 'scalarDiffusionMerge': return S.scalarDiffusionMergeShader;
			case 'viscosityJacobi2': return S.viscosityJacobi2Shader;
			case 'scalarRadiation': return S.scalarRadiationShader;
			case 'emission': return S.emissionShader;
			case 'pointerSplat': return S.pointerSplatShader;
			case 'flowSource': return S.flowSourceShader;
			case 'flowOutlet': return S.flowOutletShader;
			case 'flowOutletReduce': return S.flowOutletReduceShader;
			case 'flowOutletRelax': return S.flowOutletRelaxShader;
			case 'flowForce': return S.flowForceShader;
			case 'flowDisturbance': return S.flowDisturbanceShader;
			case 'tracerUpdate': return T.tracerUpdateShader;
			case 'tracerSplat': return T.tracerSplatShader;
			case 'tracerProbe': return T.tracerBlendProbeShader;
			case 'prescribedField': return S.prescribedFieldShader;
			case 'applyMask': return S.applyMaskShader;
			case 'solidMaskFromCoverage': return S.solidMaskFromCoverageShader;
			case 'solidNeighborsFromMask': return S.solidNeighborsFromMaskShader;
			case 'glass': return S.glassShaderSource;
		}
	}

	/** Program from the shared host cache; keyed by engine pass name plus defines. */
	private cachedProgram(name: EngineProgramName): ProgramWrap {
		return this.host!.program(...this.hostProgramArgs(name));
	}

	private hostProgramArgs(name: EngineProgramName): [string, string, string, string[] | undefined] {
		const vertex =
			name === 'tracerSplat'
				? T.tracerSplatVertex
				: name.startsWith('tracer')
					? T.tracerTriangleVertex
					: name === 'thermalAdvectionMrt'
						? S.baseVertexShader300
						: name === 'blur'
							? S.blurVertexShader
							: S.baseVertexShader;
		const defines = (name === 'advection' || name === 'thermalAdvection') && !this.ext.supportLinearFiltering ? ['MANUAL_FILTERING'] : undefined;
		return [`fluid:${name}`, vertex, this.fragmentSource(name), defines];
	}

	/** Start the link without waiting; null on the host, whose cache holds it. */
	private startProgram(name: EngineProgramName): WebGLProgram | null {
		if (this.host) {
			this.host.prefetch(...this.hostProgramArgs(name));
			return null;
		}
		const fragment = this._fragmentShadersByName[name];
		if (!fragment) throw new Error(`svelte-fluid: selected shader ${name} was not compiled`);
		const vertex = this.programVertex(name);
		if (!vertex) throw new Error(`svelte-fluid: selected vertex shader for ${name} was not compiled`);
		return createProgram(this.gl, vertex, fragment);
	}

	private programVertex(name: EngineProgramName): WebGLShader {
		if (name === 'tracerUpdate' || name === 'tracerSplat' || name === 'tracerProbe') return this.tracerVertices[name] ??= compileShader(this.gl, this.gl.VERTEX_SHADER, name === 'tracerSplat' ? T.tracerSplatVertex : T.tracerTriangleVertex);
		if (name === 'thermalAdvectionMrt') return (this.baseVertexShader300 ??= compileShader(this.gl, this.gl.VERTEX_SHADER, S.baseVertexShader300));
		return name === 'blur' ? this.blurVertexShader : this.baseVertexShader;
	}

	private optionalProgram(name: OptionalProgramName): ProgramWrap | null {
		if (name === 'tracerUpdate' || name === 'tracerSplat' || name === 'tracerProbe') return this.tracerPrograms[name] ?? null;
		switch (name) {
			case 'blur': return this.blurProgram;
			case 'bloomPrefilter': return this.bloomPrefilterProgram;
			case 'bloomBlur': return this.bloomBlurProgram;
			case 'bloomFinal': return this.bloomFinalProgram;
			case 'sunraysMask': return this.sunraysMaskProgram;
			case 'sunrays': return this.sunraysProgram;
			case 'advectionMacCormack': return this.advectionMacCormackProgram;
			case 'dyeAdvectionMacCormack': return this.dyeAdvectionMacCormackProgram;
			case 'initialFill': return this.initialFillProgram;
			case 'ambientDrift': return this.ambientDriftProgram;
			case 'thermalAdvection': return this.thermalAdvectionProgram;
			case 'thermalAdvectionMrt': return this.thermalAdvectionMrtProgram;
			case 'thermalCopy': return this.thermalCopyProgram;
			case 'scalarDiffusion': return this.scalarDiffusionProgram;
			case 'scalarDiffusionExtract': return this.scalarDiffusionExtractProgram;
			case 'scalarDiffusionMerge': return this.scalarDiffusionMergeProgram;
			case 'viscosityJacobi2': return this.viscosityJacobi2Program;
			case 'scalarRadiation': return this.scalarRadiationProgram;
			case 'emission': return this.emissionProgram;
			case 'pointerSplat': return this.pointerSplatProgram;
			case 'flowSource': return this.flowSourceProgram;
			case 'flowOutlet': return this.flowOutletProgram;
			case 'flowOutletReduce': return this.flowOutletReduceProgram;
			case 'flowOutletRelax': return this.flowOutletRelaxProgram;
			case 'flowForce': return this.flowForceProgram;
			case 'flowDisturbance': return this.flowDisturbanceProgram;
			case 'prescribedField': return this.prescribedFieldProgram;
			case 'applyMask': return this.applyMaskProgram;
			case 'solidMaskFromCoverage': return this.solidMaskFromCoverageProgram;
			case 'solidNeighborsFromMask': return this.solidNeighborsFromMaskProgram;
			case 'glass': return this.glassProgram;
		}
	}

	private assignProgram(name: EngineProgramName, program: ProgramWrap): void {
		if (name === 'tracerUpdate' || name === 'tracerSplat' || name === 'tracerProbe') { this.tracerPrograms[name] = program; return; }
		switch (name) {
			case 'blur': this.blurProgram = program; break;
			case 'copy': this.copyProgram = program; break;
			case 'clear': this.clearProgram = program; break;
			case 'bloomPrefilter': this.bloomPrefilterProgram = program; break;
			case 'bloomBlur': this.bloomBlurProgram = program; break;
			case 'bloomFinal': this.bloomFinalProgram = program; break;
			case 'sunraysMask': this.sunraysMaskProgram = program; break;
			case 'sunrays': this.sunraysProgram = program; break;
			case 'splat': this.splatProgram = program; break;
			case 'advection': this.advectionProgram = program; break;
			case 'advectionMacCormack': this.advectionMacCormackProgram = program; break;
			case 'dyeAdvectionMacCormack': this.dyeAdvectionMacCormackProgram = program; break;
			case 'initialFill': this.initialFillProgram = program; break;
			case 'ambientDrift': this.ambientDriftProgram = program; break;
			case 'divergence': this.divergenceProgram = program; break;
			case 'curl': this.curlProgram = program; break;
			case 'vorticity': this.vorticityProgram = program; break;
			case 'viscosity': this.viscosityProgram = program; break;
			case 'wallFriction': this.wallFrictionProgram = program; break;
			case 'pressure': this.pressureProgram = program; break;
			case 'pressureJacobi2': this.pressureJacobi2Program = program; break;
			case 'gradientSubtract': this.gradientSubtractProgram = program; break;
			case 'settleMax': this.settleMaxProgram = program; break;
			case 'thermalAdvection': this.thermalAdvectionProgram = program; break;
			case 'thermalAdvectionMrt': this.thermalAdvectionMrtProgram = program; break;
			case 'thermalCopy': this.thermalCopyProgram = program; break;
			case 'scalarDiffusion': this.scalarDiffusionProgram = program; break;
			case 'scalarDiffusionExtract': this.scalarDiffusionExtractProgram = program; break;
			case 'scalarDiffusionMerge': this.scalarDiffusionMergeProgram = program; break;
			case 'viscosityJacobi2': this.viscosityJacobi2Program = program; break;
			case 'scalarRadiation': this.scalarRadiationProgram = program; break;
			case 'emission': this.emissionProgram = program; break;
			case 'pointerSplat': this.pointerSplatProgram = program; break;
			case 'flowSource': this.flowSourceProgram = program; break;
			case 'flowOutlet': this.flowOutletProgram = program; break;
			case 'flowOutletReduce': this.flowOutletReduceProgram = program; break;
			case 'flowOutletRelax': this.flowOutletRelaxProgram = program; break;
			case 'flowForce': this.flowForceProgram = program; break;
			case 'flowDisturbance': this.flowDisturbanceProgram = program; break;
			case 'prescribedField': this.prescribedFieldProgram = program; break;
			case 'applyMask': this.applyMaskProgram = program; break;
			case 'solidMaskFromCoverage': this.solidMaskFromCoverageProgram = program; break;
			case 'solidNeighborsFromMask': this.solidNeighborsFromMaskProgram = program; break;
			case 'glass': this.glassProgram = program; break;
		}
	}

	private resetOptionalProgramHandles(): void {
		this.tracerPrograms = {};
		this.blurProgram = undefined!;
		this.bloomPrefilterProgram = undefined!;
		this.bloomBlurProgram = undefined!;
		this.bloomFinalProgram = undefined!;
		this.sunraysMaskProgram = undefined!;
		this.sunraysProgram = undefined!;
		this.advectionMacCormackProgram = undefined!;
		this.dyeAdvectionMacCormackProgram = undefined!;
		this.initialFillProgram = undefined!;
		this.ambientDriftProgram = undefined!;
		this.thermalAdvectionProgram = undefined!;
		this.thermalAdvectionMrtProgram = undefined!;
		this.thermalCopyProgram = undefined!;
		this.scalarDiffusionProgram = undefined!;
		this.scalarDiffusionExtractProgram = undefined!;
		this.scalarDiffusionMergeProgram = undefined!;
		this.viscosityJacobi2Program = undefined!;
		this.scalarRadiationProgram = undefined!;
		this.emissionProgram = undefined!;
		this.pointerSplatProgram = undefined!;
		this.pointerSplatFailed = false;
		this.flowSourceProgram = undefined!;
		this.flowOutletProgram = undefined!;
		this.flowOutletReduceProgram = undefined!;
		this.flowOutletRelaxProgram = undefined!;
		this.flowForceProgram = undefined!;
		this.flowDisturbanceProgram = undefined!;
		this.prescribedFieldProgram = undefined!;
		this.applyMaskProgram = undefined!;
		this.solidMaskFromCoverageProgram = undefined!;
		this.solidNeighborsFromMaskProgram = undefined!;
		this.glassProgram = undefined!;
	}

	private warnTracers(error: unknown): void {
		this.tracerFailure = error instanceof Error ? error.message : String(error);
		if (!this.tracerWarned) { console.warn('svelte-fluid: tracers disabled: ' + this.tracerFailure); this.tracerWarned = true; }
	}

	private prepareTracerDisplay(config: ResolvedConfig): string | undefined {
		const keywords = [...this.displayKeywords(config), 'TRACERS'];
		if (!this.tracerDisplayMaterial) this.tracerDisplayMaterial = this.host
			? new Material(this.gl, (keys) => this.host!.program('fluid:tracerDisplay', S.baseVertexShader, T.tracerDisplaySource(S.displayShaderSource, keys), keys), S.displayShaderSource)
			: new Material(this.gl, this.baseVertexShader, T.tracerDisplaySource(S.displayShaderSource, keywords));
		try { return this.tracerDisplayMaterial.prepareKeywords(keywords); } catch (error) { if (this.tracers) throw error; this.tracerDisplayMaterial.dispose(); this.tracerDisplayMaterial = null; this.warnTracers(error); }
	}

	private initTracers(): void {
		const options = this.config.FLOW?.tracers;
		if (!options) { this.tracers?.dispose(); this.tracers = null; return; }
		if (this.tracerFailure) return;
		try {
			if (!this.ext.isWebGL2 || !this.gl.getExtension('EXT_color_buffer_float')) throw new Error('RGBA32F state requires WebGL2/EXT_color_buffer_float');
			this.prepareTracerDisplay(this.config);
			if (this.tracerFailure) return;
			const capacity = options.capacity ?? TRACERS.capacity;
			if (this.tracers?.capacity !== capacity) { const next = new FlowTracers(this.gl as WebGL2RenderingContext, capacity, this.tracerPrograms as TracerPrograms, this.dye.width, this.dye.height, this.ext.supportLinearFiltering); this.tracers?.dispose(); this.tracers = next; }
			else this.tracers.resize(this.dye.width, this.dye.height);
		} catch (error) { if (this.tracers) throw error; this.warnTracers(error); }
	}

	private advanceTracers(dt: number): void {
		if (this.tracers) this.tracers.advance(this.velocity.read, dt, this.config.FLOW!.tracers!, this.solidMaskTexture ?? this.stickyFallbackTexture!, [this.solidMaskW || 1, this.solidMaskH || 1], !!this.solidMaskTexture, this.flowOpenEdges());
	}

	private supportsThermalFloat(): boolean {
		return this.ext.isWebGL2 && this.ext.supportLinearFiltering && !!this.gl.getExtension('EXT_color_buffer_float');
	}

	/** Owns persistent dye plus the optional dye-resolution scalar field. */
	private initDyeFramebuffers(mode: ResourceInitMode): void {
		const gl = this.gl;
		const dyeRes = getResolution(gl, this.config.DYE_RESOLUTION, this.bufferWidth(), this.bufferHeight());
		const fullFloat = concentrationDyeActive(this.config) && this.supportsThermalFloat();
		const formatChanged = fullFloat !== this.dyeFloat;
		const texType = fullFloat ? gl.FLOAT : this.ext.halfFloatTexType;
		const rgba = this.ext.formatRGBA;
		const internalFormat = fullFloat ? (gl as WebGL2RenderingContext).RGBA32F : rgba.internalFormat;
		const copy = fullFloat || this.dyeFloat ? this.thermalCopyProgram : this.copyProgram;
		const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

		gl.disable(gl.BLEND);

		// createFBO clears with current GL state. Only dye owns thickness; other
		// fields retain their historical alpha. Resize copies the full read RGBA.
		gl.clearColor(0, 0, 0, 0);
		try {
			if (mode === 'fresh' || this.dye == null) {
				this.dye = createDoubleFBO(gl, dyeRes.width, dyeRes.height, internalFormat, rgba.format, texType, filtering);
			} else if (formatChanged) {
				const previous = this.dye;
				this.dye = createDoubleFBO(gl, dyeRes.width, dyeRes.height, internalFormat, rgba.format, texType, filtering);
				copy.bind();
				gl.uniform1i(copy.uniforms.uTexture, previous.read.attach(0));
				this.blit(this.dye.read);
				disposeDoubleFBO(gl, previous);
			} else {
				this.dye = resizeDoubleFBO(
					gl,
					this.dye,
					dyeRes.width,
					dyeRes.height,
					internalFormat,
					rgba.format,
					texType,
					filtering,
					copy,
					this.blit
				);
			}
		} finally {
			gl.clearColor(0, 0, 0, 1);
		}
		this.dyeFloat = fullFloat;
		this.syncScalarFramebuffer(mode);
	}

	/** Scalar existence follows flow semantics but never owns or rebuilds dye. */
	private syncScalarFramebuffer(mode: ResourceInitMode): void {
		const gl = this.gl;
		// Half-float stores erase the small correction and Jacobi increments over thousands of steps.
		const fullFloat = (hasThermalFlow(this.config.FLOW) || concentrationDyeActive(this.config)) && this.supportsThermalFloat();
		const formatChanged = this.scalarFloat !== fullFloat;
		const rgba = this.ext.formatRGBA;
		const internalFormat = fullFloat ? (gl as WebGL2RenderingContext).RGBA32F : rgba.internalFormat;
		const texType = fullFloat ? gl.FLOAT : this.ext.halfFloatTexType;
		if (this.needsScalarFBO()) {
			const dyeRes = getResolution(gl, this.config.DYE_RESOLUTION, this.bufferWidth(), this.bufferHeight());
			const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
			if (mode === 'fresh' || this.scalar == null) {
				this.scalar = createDoubleFBO(
					gl,
					dyeRes.width,
					dyeRes.height,
					internalFormat,
					rgba.format,
					texType,
					filtering
				);
			} else if (formatChanged) {
				const previous = this.scalar;
				this.scalar = createDoubleFBO(gl, dyeRes.width, dyeRes.height, internalFormat, rgba.format, texType, filtering);
				const copy = this.thermalCopyProgram;
				copy.bind();
				gl.uniform1i(copy.uniforms.uTexture, previous.read.attach(0));
				this.blit(this.scalar.read);
				disposeDoubleFBO(gl, previous);
			} else {
				this.scalar = resizeDoubleFBO(
					gl,
					this.scalar,
					dyeRes.width,
					dyeRes.height,
					internalFormat,
					rgba.format,
					texType,
					filtering,
					fullFloat ? this.thermalCopyProgram : this.copyProgram,
					this.blit
				);
			}
		} else if (this.scalar) {
			disposeDoubleFBO(gl, this.scalar);
			this.scalar = null;
		}
		const sync = (previous: FBO | null, needed: boolean, thermal = true): FBO | null => {
			if (!needed) { disposeFBO(gl, previous ?? undefined); return null; }
			if (previous && !(thermal && formatChanged) && previous.width === this.dye.width && previous.height === this.dye.height) return previous;
			const next = createFBO(gl, this.dye.width, this.dye.height, thermal ? internalFormat : rgba.internalFormat, rgba.format, thermal ? texType : this.ext.halfFloatTexType, !thermal && this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST);
			disposeFBO(gl, previous ?? undefined);
			return next;
		};
		this.scalarRhs = sync(this.scalarRhs, needsThermalRhs(this.config.FLOW));
		const narrow = !!this.scalarRhs && fullFloat;
		if (!narrow || this.scalarDiffusion?.width !== this.dye.width || this.scalarDiffusion?.height !== this.dye.height) {
			disposeFBO(gl, this.scalarDiffusionRhs ?? undefined);
			if (this.scalarDiffusion) disposeDoubleFBO(gl, this.scalarDiffusion);
			this.scalarDiffusionRhs = null;
			this.scalarDiffusion = null;
			if (narrow) {
				const gl2 = gl as WebGL2RenderingContext;
				this.scalarDiffusionRhs = createFBO(gl, this.dye.width, this.dye.height, gl2.R32F, gl2.RED, gl.FLOAT, gl.NEAREST);
				this.scalarDiffusion = createDoubleFBO(gl, this.dye.width, this.dye.height, gl2.R32F, gl2.RED, gl.FLOAT, gl.NEAREST);
			}
		}
		this.scalarAdvected = sync(this.scalarAdvected, this.useMacCormack && (hasThermalFlow(this.config.FLOW) || concentrationDyeActive(this.config)));
		const useMrt = canUseThermalMrt(this.ext, this.config);
		const needThermalMrtDye = this.useMacCormack && useMrt;
		const needMacCormackDye = this.useMacCormackDye();
		this.dyeAdvected = sync(this.dyeAdvected, needThermalMrtDye || needMacCormackDye, needThermalMrtDye);
		const marble = sync(this.marbleSource, needMacCormackDye && this.config.DYE_ADVECTION === 'marbled', false);
		if (marble !== this.marbleSource) this.marbleCaptured = false;
		this.marbleSource = marble;
		if (!useMrt && this.thermalMrtFbo) {
			gl.deleteFramebuffer(this.thermalMrtFbo);
			this.thermalMrtFbo = null;
		}
		this.emission = sync(this.emission, emissionActive(this.config), false);
		this.scalarFloat = fullFloat;
	}

	/** Owns the persistent velocity field and all transient solver targets. */
	private initSimulationFramebuffers(mode: ResourceInitMode, preparedOutletChains?: [FBO[], FBO[]]): void {
		this.invalidateVelocitySnapshots();
		const gl = this.gl;
		const simRes = getResolution(gl, this.config.SIM_RESOLUTION, this.bufferWidth(), this.bufferHeight());
		const texType = this.ext.halfFloatTexType;
		const rg = this.ext.formatRG;
		const r = this.ext.formatR;
		const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
		const nextOutletChains = preparedOutletChains ?? this.createOutletRelaxChains(this.config, simRes.width, simRes.height);

		gl.disable(gl.BLEND);

		try {
			if (mode === 'fresh' || this.velocity == null) {
				this.velocity = createDoubleFBO(
					gl,
					simRes.width,
					simRes.height,
					rg.internalFormat,
					rg.format,
					texType,
					filtering
				);
			} else {
				this.velocity = resizeDoubleFBO(
					gl,
					this.velocity,
					simRes.width,
					simRes.height,
					rg.internalFormat,
					rg.format,
					texType,
					filtering,
					this.copyProgram,
					this.blit
				);
			}

			// Single-buffer FBOs are recreated unconditionally — their contents are
			// transient (recomputed every step), so no copy is needed.
			if (mode === 'preserve') {
				disposeFBO(gl, this.velocitySource);
				disposeFBO(gl, this.divergence);
				disposeFBO(gl, this.curlFBO);
				disposeDoubleFBO(gl, this.pressure);
			}

			this.velocitySource = createFBO(gl, simRes.width, simRes.height, rg.internalFormat, rg.format, texType, gl.NEAREST);
			this.divergence = createFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
			this.curlFBO = createFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
			// Pressure stays plain half-float R16F on purpose: both a packed
			// RG16F (divergence in G) and an RG32F variant measured SLOWER on the
			// stressed bench — every Jacobi neighbor fetch drags the extra bytes
			// along, and the loop is the hottest path in the engine. See ADR-0038.
			this.pressure = createDoubleFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
			this.replaceOutletRelaxChains(nextOutletChains);
			// Sim size may have changed: rebuild so the first frame after is a = 0.
			this.syncAccelTarget(true);
		} catch (error) {
			if (!preparedOutletChains) for (const chain of nextOutletChains) for (const fbo of chain) disposeFBO(gl, fbo);
			throw error;
		}
	}

	/**
	 * Own the previous-velocity target: present exactly while distortion runs in
	 * 'acceleration' mode. `rebuild` drops a live target first (sim resize).
	 */
	private syncAccelTarget(rebuild = false): void {
		const gl = this.gl;
		const need = this.config.DISTORTION_FIELD === 'acceleration' && this.config.DISTORTION;
		if (this.accelPrev && (!need || rebuild)) {
			disposeFBO(gl, this.accelPrev);
			this.accelPrev = null;
		}
		if (!need) {
			this.accelValid = false;
			return;
		}
		if (this.accelPrev) return;
		const rg = this.ext.formatRG;
		this.accelPrev = createFBO(
			gl,
			this.velocity.width,
			this.velocity.height,
			rg.internalFormat,
			rg.format,
			this.ext.halfFloatTexType,
			this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST
		);
		this.accelValid = false;
	}

	private replaceOutletRelaxChains(next: [FBO[], FBO[]]): void {
		for (const chain of this.outletReduceChains) for (const fbo of chain) disposeFBO(this.gl, fbo);
		this.outletReduceChains = next;
	}

	/** Both axes stay allocated so changing an outlet's edge is a uniform-only update. */
	private createOutletRelaxChains(config: ResolvedConfig, simWidth: number, simHeight: number): [FBO[], FBO[]] {
		const next: [FBO[], FBO[]] = [[], []];
		if (!needsOutletRelax(config.FLOW)) return next;
		const gl = this.gl, rg = this.ext.formatRG;
		try {
			for (let axis = 0; axis < 2; axis++) {
				let width = simWidth, height = simHeight;
				do {
					if (axis === 0) height = Math.ceil(height / 8);
					else width = Math.ceil(width / 8);
					next[axis].push(createFBO(gl, width, height, rg.internalFormat, rg.format, this.ext.halfFloatTexType, gl.NEAREST));
				} while ((axis === 0 ? height : width) > 1);
			}
			return next;
		} catch (error) {
			for (const chain of next) for (const fbo of chain) disposeFBO(gl, fbo);
			throw error;
		}
	}

	/** Synchronize only the optional post-process groups enabled by config. */
	private initPostprocessFramebuffers(mode: ResourceInitMode): void {
		this.initBloomFramebuffers(mode);
		this.initSunraysFramebuffers(mode);
	}

	private initBloomFramebuffers(mode: ResourceInitMode): void {
		const gl = this.gl;
		if (!this.config.BLOOM) {
			disposeFBO(gl, this.bloom ?? undefined);
			for (const fbo of this.bloomFramebuffers) disposeFBO(gl, fbo);
			this.bloom = null;
			this.bloomFramebuffers = [];
			return;
		}
		const res = getResolution(gl, this.config.BLOOM_RESOLUTION, this.bufferWidth(), this.bufferHeight());
		const texType = this.ext.halfFloatTexType;
		const rgba = this.ext.formatRGBA;
		const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

		let nextBloom: FBO | null = null;
		const nextChain: FBO[] = [];
		try {
			nextBloom = createFBO(gl, res.width, res.height, rgba.internalFormat, rgba.format, texType, filtering);
			for (let i = 0; i < this.config.BLOOM_ITERATIONS; i++) {
				const width = res.width >> (i + 1);
				const height = res.height >> (i + 1);
				if (width < 2 || height < 2) break;
				nextChain.push(createFBO(gl, width, height, rgba.internalFormat, rgba.format, texType, filtering));
			}
		} catch (error) {
			disposeFBO(gl, nextBloom ?? undefined);
			for (const fbo of nextChain) disposeFBO(gl, fbo);
			throw error;
		}
		if (mode === 'preserve') {
			disposeFBO(gl, this.bloom ?? undefined);
			for (const fbo of this.bloomFramebuffers) disposeFBO(gl, fbo);
		}
		this.bloom = nextBloom;
		this.bloomFramebuffers = nextChain;
	}

	private initSunraysFramebuffers(mode: ResourceInitMode): void {
		const gl = this.gl;
		if (!this.config.SUNRAYS) {
			disposeFBO(gl, this.sunrays ?? undefined);
			disposeFBO(gl, this.sunraysTemp ?? undefined);
			this.sunrays = null;
			this.sunraysTemp = null;
			return;
		}
		const res = getResolution(gl, this.config.SUNRAYS_RESOLUTION, this.bufferWidth(), this.bufferHeight());
		const texType = this.ext.halfFloatTexType;
		const r = this.ext.formatR;
		const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

		let nextSunrays: FBO | null = null;
		let nextTemp: FBO | null = null;
		try {
			nextSunrays = createFBO(gl, res.width, res.height, r.internalFormat, r.format, texType, filtering);
			nextTemp = createFBO(gl, res.width, res.height, r.internalFormat, r.format, texType, filtering);
		} catch (error) {
			disposeFBO(gl, nextSunrays ?? undefined);
			disposeFBO(gl, nextTemp ?? undefined);
			throw error;
		}
		if (mode === 'preserve') {
			disposeFBO(gl, this.sunrays ?? undefined);
			disposeFBO(gl, this.sunraysTemp ?? undefined);
		}
		this.sunrays = nextSunrays;
		this.sunraysTemp = nextTemp;
	}

	/**
	 * Allocate or dispose the scene FBO used by the glass post-processing pass.
	 * RGBA8 at canvas resolution — the display shader output is LDR gamma-space.
	 */
	private initGlassFramebuffer(): void {
		const gl = this.gl;
		if (this.sceneFBO) {
			disposeFBO(gl, this.sceneFBO);
			this.sceneFBO = null;
		}
		if (!this.config.GLASS || !this.config.CONTAINER_SHAPE) return;
		this.sceneFBO = createFBO(
			gl,
			this.bufferWidth(),
			this.bufferHeight(),
			gl.RGBA,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			gl.LINEAR
		);
	}

	/**
	 * Create a 1x1 white fallback so the distortion shader never samples
	 * an unbound texture while the real image is loading asynchronously.
	 */
	private initDistortionFallback(): void {
		const gl = this.gl;
		if (!this.distortionTexture) {
			this.distortionTexture = gl.createTexture()!;
		}
		gl.bindTexture(gl.TEXTURE_2D, this.distortionTexture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
		this.distortionTextureW = 1;
		this.distortionTextureH = 1;
		this.distortionImgRatio = 1;
	}

	/**
	 * Load an image from a URL and upload it as the distortion texture.
	 * Follows the same async pattern as the dithering texture.
	 */
	private loadDistortionImage(url: string | null): void {
		const gl = this.gl;

		if (!url) {
			if (this.distortionTexture) {
				gl.deleteTexture(this.distortionTexture);
				this.distortionTexture = null;
				this.distortionLoadedUrl = null;
				this.distortionTextureW = 0;
				this.distortionTextureH = 0;
			}
			if (this.config.DISTORTION) this.initDistortionFallback();
			this.invalidateRender();
			return;
		}
		if (url === this.distortionLoadedUrl) return;

		const image = new Image();
		image.crossOrigin = 'anonymous';
		image.onload = () => {
			if (this.disposed || this.contextLost) return;
			// URL may have changed while loading — ignore stale loads
			if (this.config.DISTORTION_IMAGE_URL !== url) return;

			try {
				this.withGl(() => this.uploadDistortionImage(gl, image, url));
			} catch {
				// Context lost between check and GL calls — silently ignore
			}
		};
		image.onerror = () => {
			if (this.disposed || this.contextLost) return;
			if (this.config.DISTORTION_IMAGE_URL !== url) return;
			this.withGl(() => {
				if (this.distortionTexture) {
					gl.deleteTexture(this.distortionTexture);
					this.distortionTexture = null;
					this.distortionTextureW = 0;
					this.distortionTextureH = 0;
				}
				this.distortionLoadedUrl = null;
				this.initDistortionFallback();
			});
			this.invalidateRender();
		};
		image.src = url;
	}

	private uploadDistortionImage(gl: GL, image: HTMLImageElement, url: string): void {
		if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) return;
		if (!this.distortionTexture) {
			this.distortionTexture = gl.createTexture()!;
		}
		gl.bindTexture(gl.TEXTURE_2D, this.distortionTexture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
		this.distortionImgRatio = image.naturalWidth / image.naturalHeight;
		this.distortionLoadedUrl = url;
		this.distortionTextureW = image.naturalWidth;
		this.distortionTextureH = image.naturalHeight;
		this.invalidateRender();
	}

	/**
	 * Load an image from a URL and upload it as the reveal cover texture.
	 * While loading or on error, `revealCoverReady` stays false so the shader
	 * falls back to solid `revealCoverColor` without exposing hidden content.
	 */
	private loadRevealCoverImage(url: string | null): void {
		if (!url) {
			if (this.revealCoverTexture) {
				this.gl.deleteTexture(this.revealCoverTexture);
				this.revealCoverTexture = null;
			}
			this.revealCoverLoadedUrl = null;
			this.revealCoverReady = false;
			this.revealCoverTextureW = 0;
			this.revealCoverTextureH = 0;
			this.revealCoverImgRatio = 1.0;
			this.invalidateRender();
			return;
		}
		if (url === this.revealCoverLoadedUrl && this.revealCoverReady) return;

		const image = new Image();
		image.crossOrigin = 'anonymous';
		image.onload = () => {
			if (this.disposed || this.contextLost) return;
			if (this.config.REVEAL_COVER_IMAGE_URL !== url) return;
			try {
				this.withGl(() => this.uploadRevealCoverImage(this.gl, image, url));
			} catch {
				// Context lost between check and GL calls — ignore
			}
		};
		image.onerror = () => {
			if (this.disposed || this.contextLost) return;
			if (this.config.REVEAL_COVER_IMAGE_URL !== url) return;
			this.withGl(() => {
				if (this.revealCoverTexture) {
					this.gl.deleteTexture(this.revealCoverTexture);
					this.revealCoverTexture = null;
				}
			});
			this.revealCoverLoadedUrl = null;
			this.revealCoverReady = false;
			this.revealCoverTextureW = 0;
			this.revealCoverTextureH = 0;
			this.revealCoverImgRatio = 1.0;
			this.invalidateRender();
		};
		image.src = url;
	}

	private uploadRevealCoverImage(gl: GL, image: HTMLImageElement, url: string): void {
		if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) return;
		if (!this.revealCoverTexture) {
			this.revealCoverTexture = gl.createTexture()!;
		}
		gl.bindTexture(gl.TEXTURE_2D, this.revealCoverTexture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
		this.revealCoverImgRatio = image.naturalWidth / image.naturalHeight;
		this.revealCoverLoadedUrl = url;
		this.revealCoverReady = true;
		this.revealCoverTextureW = image.naturalWidth;
		this.revealCoverTextureH = image.naturalHeight;
		this.invalidateRender();
	}

	/** Shared 2D mask rasterizer: aspect-matched dims (min 1px) + OffscreenCanvas/Canvas2D fallback. */
	private createMaskCanvas(baseDim: number, reuse = false): {
		ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
		canvas: OffscreenCanvas | HTMLCanvasElement;
		width: number;
		height: number;
	} {
		const aspect = Math.max(1e-4, this.bufferWidth() / Math.max(1, this.bufferHeight()));
		const width = Math.max(1, aspect >= 1 ? baseDim : Math.round(baseDim * aspect));
		const height = Math.max(1, aspect >= 1 ? Math.round(baseDim / aspect) : baseDim);
		if (reuse && this.maskCanvas && this.maskCanvasCtx) {
			if (this.maskCanvas.width !== width || this.maskCanvas.height !== height) {
				this.maskCanvas.width = width;
				this.maskCanvas.height = height;
			} else {
				this.maskCanvasCtx.setTransform(1, 0, 0, 1, 0, 0);
				this.maskCanvasCtx.clearRect(0, 0, width, height);
			}
			this.maskCanvasCtx.fillStyle = 'white';
			return { ctx: this.maskCanvasCtx, canvas: this.maskCanvas, width, height };
		}
		let canvas: OffscreenCanvas | HTMLCanvasElement;
		let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
		if (typeof OffscreenCanvas !== 'undefined') {
			canvas = new OffscreenCanvas(width, height);
			ctx = canvas.getContext('2d')!;
		} else {
			const el = document.createElement('canvas');
			el.width = width;
			el.height = height;
			canvas = el;
			ctx = el.getContext('2d')!;
		}
		ctx.fillStyle = 'white';
		if (reuse) {
			this.maskCanvas = canvas;
			this.maskCanvasCtx = ctx;
		}
		return { ctx, canvas, width, height };
	}

	/** Draw one SVG path or text mask item into `ctx` (guards degenerate/whitespace bounds). */
	private drawMaskItem(
		ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
		maskW: number,
		maskH: number,
		spec: {
			d?: string;
			text?: string;
			font?: string;
			viewBox?: [number, number, number, number];
			fillRule?: CanvasFillRule;
			fit?: 'contain' | 'fill';
			scale?: number;
			offset?: { x: number; y: number };
			padding?: number;
		}
	): Path2D | null {
		const extraScale = spec.scale ?? 1;
		// Canvas-y points down vs UV-y up, so positive UV y moves upward.
		const offX = (spec.offset?.x ?? 0) * maskW;
		const offY = -(spec.offset?.y ?? 0) * maskH;
		if (spec.d) {
			const [vx, vy, vw, vh] = spec.viewBox ?? [0, 0, 100, 100];
			if (!(vw > 0 && vh > 0)) return null;
			ctx.translate(offX, offY);
			if (spec.fit === 'fill') {
				ctx.scale((maskW / vw) * extraScale, (maskH / vh) * extraScale);
				ctx.translate(-vx, -vy);
			} else {
				const s = Math.min(maskW / vw, maskH / vh) * extraScale;
				ctx.translate((maskW - vw * s) / 2, (maskH - vh * s) / 2);
				ctx.scale(s, s);
				ctx.translate(-vx, -vy);
			}
			const path = new Path2D(spec.d);
			ctx.fill(path, spec.fillRule ?? 'nonzero');
			return path;
		} else if (spec.text) {
			ctx.font = spec.font ?? 'bold 72px sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'alphabetic';
			const metrics = ctx.measureText(spec.text);
			const textW = metrics.width;
			const ascent = metrics.actualBoundingBoxAscent;
			const descent = metrics.actualBoundingBoxDescent;
			const textH = ascent + descent;
			if (!(textW > 0 && textH > 0)) return null;
			const pad = spec.padding ?? 0.9;
			const scale = Math.min((maskW * pad) / textW, (maskH * pad) / textH) * extraScale;
			ctx.setTransform(scale, 0, 0, scale, maskW / 2 + offX, maskH / 2 + offY);
			ctx.fillText(spec.text, 0, (ascent - descent) / 2);
		}
		return null;
	}

	/**
	 * Upload a white-on-transparent mask canvas directly to an R8 WebGL2 texture
	 * on the GPU (zero getImageData readback / GPU pipeline stall). Because fill
	 * is white, premultiplied R equals alpha exactly.
	 */
	private uploadAlphaMaskDirect(
		canvas: OffscreenCanvas | HTMLCanvasElement,
		width: number,
		height: number
	): WebGLTexture {
		const gl2 = this.gl as WebGL2RenderingContext;
		const reuse = this.maskTexture !== null && this.maskW === width && this.maskH === height;
		const texture = reuse ? this.maskTexture! : gl2.createTexture()!;
		if (!reuse && this.maskTexture) gl2.deleteTexture(this.maskTexture);
		gl2.bindTexture(gl2.TEXTURE_2D, texture);
		if (!reuse) {
			gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MIN_FILTER, gl2.LINEAR);
			gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MAG_FILTER, gl2.LINEAR);
			gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_WRAP_S, gl2.CLAMP_TO_EDGE);
			gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_WRAP_T, gl2.CLAMP_TO_EDGE);
		}
		gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl2.pixelStorei(gl2.UNPACK_ALIGNMENT, 1);
		if (reuse) {
			gl2.texSubImage2D(gl2.TEXTURE_2D, 0, 0, 0, gl2.RED, gl2.UNSIGNED_BYTE, canvas);
		} else {
			gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.R8, gl2.RED, gl2.UNSIGNED_BYTE, canvas);
		}
		gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl2.pixelStorei(gl2.UNPACK_ALIGNMENT, 4);
		return texture;
	}

	/** Coarse 16x16 Path2D coverage estimate for hdrMultiplier without getImageData. */
	private estimatePathAreaFraction(
		ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
		path: Path2D,
		fillRule: CanvasFillRule,
		width: number,
		height: number
	): number {
		const N = 16;
		let inside = 0;
		for (let j = 0; j < N; j++) {
			const y = ((j + 0.5) / N) * height;
			for (let i = 0; i < N; i++) {
				if (ctx.isPointInPath(path, ((i + 0.5) / N) * width, y, fillRule)) inside++;
			}
		}
		return inside / (N * N);
	}

	/** Extract alpha from `ctx`, optionally blur, and upload as a single-channel LINEAR texture. */
	private uploadAlphaMask(
		ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
		width: number,
		height: number,
		opts?: { blur?: number; textureUnit?: number }
	): { data: Uint8Array; texture: WebGLTexture } {
		const imageData = ctx.getImageData(0, 0, width, height);
		const data = new Uint8Array(width * height);
		for (let i = 0; i < data.length; i++) data[i] = imageData.data[i * 4 + 3];
		if (opts?.blur && opts.blur > 0) blurMaskData(data, width, height, opts.blur);

		const gl = this.gl;
		if (opts?.textureUnit !== undefined) gl.activeTexture(opts.textureUnit);
		const texture = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		if (this.ext.isWebGL2) {
			const gl2 = gl as WebGL2RenderingContext;
			gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.R8, width, height, 0, gl2.RED, gl2.UNSIGNED_BYTE, data);
		} else {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, width, height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
		}
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		return { data, texture };
	}

	/** Rasterize the current svgPath container shape to a mask texture (OffscreenCanvas + Path2D). */
	private initMaskTexture(): void {
		const gl = this.gl;
		const shape = this.config.CONTAINER_SHAPE;

		if (!shape || shape.type !== 'svgPath') {
			if (this.maskTexture) {
				gl.deleteTexture(this.maskTexture);
				this.maskTexture = null;
				this.maskData = null;
			}
			this.maskPathProbe = null;
			disposeFBO(gl, this.containerSdf ?? undefined);
			this.containerSdf = null;
			return;
		}

		if (this.canUseGpuSvgMask()) {
			const { ctx, canvas, width, height } = this.createMaskCanvas(shape.maskResolution ?? 512, true);
			const path = this.drawMaskItem(ctx, width, height, shape);
			const fillRule = shape.fillRule ?? 'nonzero';
			this.maskTexture = this.uploadAlphaMaskDirect(canvas, width, height);
			this.maskData = null;
			this.maskW = width;
			this.maskH = height;
			this.maskPathProbe = path ? { path, fillRule, width, height } : null;
			this.maskAreaFractionCache = path
				? this.estimatePathAreaFraction(ctx, path, fillRule, width, height)
				: 1.0;
			this.containerSdf = this.buildMaskSdf(this.maskTexture, width, height, this.containerSdf);
			return;
		}

		if (this.maskTexture) {
			gl.deleteTexture(this.maskTexture);
			this.maskTexture = null;
			this.maskData = null;
		}
		this.maskPathProbe = null;
		const { ctx, width, height } = this.createMaskCanvas(shape.maskResolution ?? 512);
		this.drawMaskItem(ctx, width, height, shape);
		const { data, texture } = this.uploadAlphaMask(ctx, width, height);
		this.maskData = data;
		this.maskW = width;
		this.maskH = height;
		this.maskAreaFractionCache = maskAreaFraction({ data, width, height });
		this.maskTexture = texture;
		this.containerSdf = this.buildMaskSdf(texture, width, height, this.containerSdf);
	}

	/**
	 * Rebuild a mask's jump-flood SDF into `previous` (reused when same size).
	 * Returns null on WebGL1, which keeps the coverage-texture edge.
	 */
	private takeStartedJumpFlood(): WebGLProgram[] | null {
		const started = this.startedJumpFlood;
		this.startedJumpFlood = null;
		return started;
	}

	private buildMaskSdf(source: WebGLTexture, w: number, h: number, previous: FBO | null): FBO | null {
		if (!supportsJumpFlood(this.ext)) return null;
		const host = this.host;
		this.jumpFlood ??= new JumpFlood(
			this.gl,
			this.ext,
			host ? (name, fragment) => host.program(name, S.baseVertexShader, fragment) : (this.takeStartedJumpFlood() ?? this.baseVertexShader),
			this.blit
		);
		return this.jumpFlood.build(source, w, h, previous);
	}

	/**
	 * @internal Signed distance to a mask edge, for edge effects that follow a
	 * shape (outlines, wetting bands, focus rings). R16F, LINEAR, texture rows
	 * top-down like the coverage masks (sample at `(u, 1 - v)`); values are in
	 * texels of `width`×`height`, negative inside. Null on WebGL1 or with no mask.
	 */
	getMaskSdf(kind: 'container' | 'obstruction'): { texture: WebGLTexture; width: number; height: number } | null {
		const sdf = kind === 'container' ? this.containerSdf : this.obstructionSdf;
		return sdf ? { texture: sdf.texture, width: sdf.width, height: sdf.height } : null;
	}

	/** Rasterize all interior obstructions into ONE combined union mask texture (ADR-0034). */
	private initObstructionMaskTexture(): void {
		const gl = this.gl;
		const obstructions = this.config.OBSTRUCTIONS;

		if (this.obstructionMaskTexture) {
			gl.deleteTexture(this.obstructionMaskTexture);
			this.obstructionMaskTexture = null;
			this.obstructionMaskData = null;
		}
		if (!obstructions || obstructions.length === 0) {
			disposeFBO(gl, this.obstructionSdf ?? undefined);
			this.obstructionSdf = null;
			return;
		}

		const { ctx, width, height } = this.createMaskCanvas(512);
		for (const ob of obstructions) {
			ctx.save();
			this.drawMaskItem(ctx, width, height, ob);
			ctx.restore();
		}
		const { data, texture } = this.uploadAlphaMask(ctx, width, height);
		this.obstructionMaskData = data;
		this.obstructionMaskW = width;
		this.obstructionMaskH = height;
		this.obstructionMaskTexture = texture;
		this.obstructionSdf = this.buildMaskSdf(texture, width, height, this.obstructionSdf);
	}

	/**
	 * Build one binary solid texture for boundary-aware solver passes.
	 *
	 * `containerShape` textures encode *fluid allowed* as white; obstruction
	 * textures encode *solid blocked* as white. Divergence, pressure,
	 * gradient-subtract, viscosity, and wall friction all need the latter
	 * convention, so this combines them once on the CPU:
	 *
	 *   solid = outside(physical container) OR inside(any obstruction)
	 *
	 * Open-boundary containers remain visual crops, matching applyMask().
	 */
	private initSolidMaskTexture(): void {
		const gl = this.gl;
		const shape = this.config.OPEN_BOUNDARY ? null : this.config.CONTAINER_SHAPE;
		const hasObstruction = !!this.obstructionMaskData;
		if (!shape && !hasObstruction) {
			this.disposeSolidMask();
			this.solidMaskW = 0;
			this.solidMaskH = 0;
			return;
		}

		// Zero-readback GPU solid mask for svgPath containers without obstructions/MacCormack/flow.
		if (
			this.canUseGpuSvgMask() &&
			!this.config.OPEN_BOUNDARY &&
			this.maskTexture &&
			this.solidMaskFromCoverageProgram
		) {
			const gl2 = gl as WebGL2RenderingContext;
			const w = this.maskW;
			const h = this.maskH;
			if (!this.solidMaskFBO || this.solidMaskFBO.width !== w || this.solidMaskFBO.height !== h) {
				this.disposeSolidMask();
				this.solidMaskFBO = createFBO(gl2, w, h, gl2.R8, gl2.RED, gl2.UNSIGNED_BYTE, gl2.NEAREST);
			}
			gl.disable(gl.BLEND);
			this.solidMaskFromCoverageProgram.bind();
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
			gl.uniform1i(this.solidMaskFromCoverageProgram.uniforms.uMaskTexture, 0);
			this.blit(this.solidMaskFBO);
			this.solidMaskTexture = this.solidMaskFBO.texture;
			this.solidMaskData = null;
			this.solidMaskW = w;
			this.solidMaskH = h;
			return;
		}

		this.disposeSolidMask();

		const baseDim = Math.max(shape?.type === 'svgPath' ? (shape.maskResolution ?? 512) : 512, hasObstruction ? 512 : 0);
		const aspect = this.bufferWidth() / this.bufferHeight();
		const maskW = aspect >= 1 ? baseDim : Math.round(baseDim * aspect);
		const maskH = aspect >= 1 ? Math.round(baseDim / aspect) : baseDim;
		const containerCtx = this.getMaskCtx();
		const obstructionCtx = this.getObstructionCtx();
		const data = new Uint8Array(maskW * maskH);

		for (let y = 0; y < maskH; y++) {
			const uvY = 1 - (y + 0.5) / maskH;
			for (let x = 0; x < maskW; x++) {
				const uvX = (x + 0.5) / maskW;
				const outsideContainer = shape ? containerMask(shape, uvX, uvY, aspect, containerCtx) < 0.5 : false;
				const insideObstruction = obstructionMask(uvX, uvY, obstructionCtx) >= 0.5;
				data[y * maskW + x] = outsideContainer || insideObstruction ? 255 : 0;
			}
		}

		this.solidMaskData = data;
		this.solidMaskW = maskW;
		this.solidMaskH = maskH;

		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		if (this.ext.isWebGL2) {
			const gl2 = gl as WebGL2RenderingContext;
			gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.R8, maskW, maskH, 0, gl2.RED, gl2.UNSIGNED_BYTE, data);
		} else {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, maskW, maskH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
		}
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		this.solidMaskTexture = tex;
	}

	/** Solver-grid textures derived jointly from the current solid CPU mask. */
	private initSolidDerivedTextures(): void {
		this.initSolidNeighborTexture();
		this.initSolidClearanceTexture();
	}

	/**
	 * Bake the sim-resolution neighbor-solidity (face aperture) texture from
	 * the combined solid mask (epic 0001 1b). RGBA = (L, R, T, B) neighbor
	 * solidity, binary in Phase 1. Rebuilt whenever the solid mask or the
	 * sim resolution changes; a single fetch of this texture replaces four
	 * dependent solidAt() probes in the solver shaders.
	 */
	private initSolidNeighborTexture(): void {
		const gl = this.gl;
		if (!this.velocity || (!this.solidMaskData && !this.solidMaskFBO)) {
			this.disposeSolidNeighbors();
			return;
		}
		const simW = this.velocity.width;
		const simH = this.velocity.height;
		if (this.solidMaskFBO && this.solidMaskTexture && this.solidNeighborsFromMaskProgram) {
			const gl2 = gl as WebGL2RenderingContext;
			if (!this.solidNeighborFBO || this.solidNeighborFBO.width !== simW || this.solidNeighborFBO.height !== simH) {
				this.disposeSolidNeighbors();
				this.solidNeighborFBO = createFBO(gl2, simW, simH, gl2.RGBA8, gl2.RGBA, gl2.UNSIGNED_BYTE, gl2.NEAREST);
			}
			gl.disable(gl.BLEND);
			this.solidNeighborsFromMaskProgram.bind();
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.solidMaskTexture);
			gl.uniform1i(this.solidNeighborsFromMaskProgram.uniforms.uSolidMask, 0);
			gl.uniform2f(this.solidNeighborsFromMaskProgram.uniforms.texelSize, 1 / simW, 1 / simH);
			this.blit(this.solidNeighborFBO);
			this.solidNeighborTexture = this.solidNeighborFBO.texture;
			return;
		}
		this.disposeSolidNeighbors();
		if (!this.solidMaskData) return;
		const data = bakeSolidNeighborData(
			{ data: this.solidMaskData, width: this.solidMaskW, height: this.solidMaskH },
			simW,
			simH
		);
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, simW, simH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
		this.solidNeighborTexture = tex;
	}

	/**
	 * Bake a distance-to-solid field for the MacCormack validity guard. One
	 * clearance lookup conservatively covers both traces and both 2x2 stencils,
	 * avoiding a variable-length mask walk in WebGL1 fragment shaders.
	 */
	private initSolidClearanceTexture(): void {
		const gl = this.gl;
		if (this.solidClearanceTexture) {
			gl.deleteTexture(this.solidClearanceTexture);
			this.solidClearanceTexture = null;
		}
		if (!this.useMacCormack || !this.solidMaskData || !this.velocity) return;
		const simW = this.velocity.width;
		const simH = this.velocity.height;
		const data = bakeSolidClearanceData(
			{ data: this.solidMaskData, width: this.solidMaskW, height: this.solidMaskH },
			simW,
			simH
		);
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		if (this.ext.isWebGL2) {
			const gl2 = gl as WebGL2RenderingContext;
			gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.R8, simW, simH, 0, gl2.RED, gl2.UNSIGNED_BYTE, data);
		} else {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, simW, simH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
		}
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		this.solidClearanceTexture = tex;
	}

	private initPrescribedGridTextures(): void {
		const gl = this.gl;
		const prescribed = this.config.FLOW?.prescribed;

		if (this.prescribedVelocityTexture) {
			gl.deleteTexture(this.prescribedVelocityTexture);
			this.prescribedVelocityTexture = null;
		}
		if (this.prescribedScalarTexture) {
			gl.deleteTexture(this.prescribedScalarTexture);
			this.prescribedScalarTexture = null;
		}
		this.prescribedVelocityScale = 1;
		this.prescribedScalarScale = 1;

		if (!prescribed || prescribed.kind !== 'grid') return;
		if (prescribed.velocity) {
			this.prescribedVelocityScale = prescribed.velocity.scale ?? 1000;
			this.prescribedVelocityTexture = this.createPrescribedTexture(
				prescribed.velocity,
				2,
				this.prescribedVelocityScale,
				true
			);
		}
		const scalarName =
			this.config.FLOW?.visualization?.scalar ?? this.config.FLOW?.scalarFields?.[0]?.name ?? 'temperature';
		const scalarGrid = prescribed.scalars?.[scalarName] ?? Object.values(prescribed.scalars ?? {})[0];
		if (scalarGrid) {
			this.prescribedScalarScale = scalarGrid.scale ?? 1;
			this.prescribedScalarTexture = this.createPrescribedTexture(scalarGrid, 1, this.prescribedScalarScale, false);
		}
	}

	private createPrescribedTexture(field: FlowGridField, channels: 1 | 2, scale: number, signed: boolean): WebGLTexture {
		const gl = this.gl;
		const data = new Uint8Array(field.width * field.height * 4);
		for (let i = 0; i < field.width * field.height; i++) {
			if (channels === 2) {
				const x = Number(field.data[i * 2] ?? 0);
				const y = Number(field.data[i * 2 + 1] ?? 0);
				data[i * 4] = Math.round(clamp01((x / scale) * 0.5 + 0.5) * 255);
				data[i * 4 + 1] = Math.round(clamp01((y / scale) * 0.5 + 0.5) * 255);
			} else {
				const v = Number(field.data[i] ?? 0);
				data[i * 4] = Math.round(clamp01(signed ? (v / scale) * 0.5 + 0.5 : v / scale) * 255);
				data[i * 4 + 1] = data[i * 4];
				data[i * 4 + 2] = data[i * 4];
			}
			data[i * 4 + 3] = 255;
		}
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, field.width, field.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		return tex;
	}

	/** True when any masking work (container shape or obstructions) is active. */
	private hasMaskWork(): boolean {
		return !!(this.config.CONTAINER_SHAPE || (this.config.OBSTRUCTIONS && this.config.OBSTRUCTIONS.length));
	}

	private needsScalarFBO(): boolean {
		return needsScalarFBOForFlow(this.config.FLOW);
	}

	/**
	 * Whether physics masking should run this frame. Container shapes are
	 * physical walls only with a closed boundary (open boundary turns them
	 * into a visual-only crop); obstructions are always physical, so the mask
	 * pass runs whenever obstructions exist — even under an open boundary.
	 */
	private shouldMaskPhysics(): boolean {
		const obstructionsActive = !!(this.config.OBSTRUCTIONS && this.config.OBSTRUCTIONS.length);
		return obstructionsActive || (!!this.config.CONTAINER_SHAPE && !this.config.OPEN_BOUNDARY);
	}

	/** Rasterize the current sticky mask to a texture on unit 7 (its dedicated slot). */
	private initStickyMaskTexture(): void {
		const gl = this.gl;
		const mask = this.config.STICKY_MASK;

		if (this.stickyMaskTexture) {
			gl.deleteTexture(this.stickyMaskTexture);
			this.stickyMaskTexture = null;
		}
		this.stickyMaskW = 0;
		this.stickyMaskH = 0;

		if (!this.config.STICKY || !mask || (!mask.text && !mask.d)) return;

		const { ctx, width, height } = this.createMaskCanvas(mask.maskResolution ?? 512);
		this.drawMaskItem(ctx, width, height, mask);
		const { texture } = this.uploadAlphaMask(ctx, width, height, {
			blur: mask.blur,
			textureUnit: gl.TEXTURE7
		});
		this.stickyMaskTexture = texture;
		this.stickyMaskW = width;
		this.stickyMaskH = height;
	}

	/** Bind the sticky mask texture (or 1x1 black fallback) to texture unit 7. */
	private bindStickyMask(): void {
		const gl = this.gl;
		gl.activeTexture(gl.TEXTURE7);
		gl.bindTexture(gl.TEXTURE_2D, this.stickyMaskTexture ?? this.stickyFallbackTexture);
	}

	/** Multiply a DoubleFBO's contents by the container shape + obstruction mask in place. */
	private applyMask(target: DoubleFBO): void {
		// Container masking is a physical wall only with a closed boundary; an
		// open boundary makes the container a visual-only crop (handled in the
		// display shader). Obstructions, by contrast, are ALWAYS physical — a
		// solid obstacle blocks flow regardless of the canvas-edge behavior —
		// so under an open boundary we mask with obstructions alone.
		const shape = this.config.OPEN_BOUNDARY ? null : this.config.CONTAINER_SHAPE;
		const hasObstruction = !!this.obstructionMaskTexture;
		// Runs when a container shape OR any obstruction is active.
		if (!shape && !hasObstruction) return;
		const gl = this.gl;

this.applyMaskProgram.bind();
gl.uniform1i(this.applyMaskProgram.uniforms.uTarget, target.read.attach(0));

		// Obstruction uniforms apply on every path (analytical, svgPath, and
		// the no-container case). Bound on unit 2 — free in this pass.
		gl.uniform1f(this.applyMaskProgram.uniforms.uHasObstruction, hasObstruction ? 1.0 : 0.0);
		// Always bind: the program may be shared, so a sibling's sampler unit must
		// never be left pointing at one of this instance's render targets.
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.obstructionMaskTexture ?? this.stickyFallbackTexture);
		gl.uniform1i(this.applyMaskProgram.uniforms.uObstructionMask, 2);

		if (!shape) {
			// No container: uShapeType has no matching branch so mask stays 1.0,
			// leaving only the obstruction subtraction to act.
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, -1);
			this.blit(target.write);
			target.swap();
			return;
		}

		if (shape.type === 'svgPath') {
			if (!this.maskTexture) return;
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, 4);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
			gl.uniform1i(this.applyMaskProgram.uniforms.uMaskTexture, 1);
			this.blit(target.write);
			target.swap();
			return;
		}

		gl.uniform1f(this.applyMaskProgram.uniforms.uCx, shape.cx);
		gl.uniform1f(this.applyMaskProgram.uniforms.uCy, shape.cy);

		if (shape.type === 'circle') {
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, 0);
			gl.uniform1f(this.applyMaskProgram.uniforms.uRadius, shape.radius);
			gl.uniform1f(this.applyMaskProgram.uniforms.uAspect, this.bufferWidth() / this.bufferHeight());
		} else if (shape.type === 'frame') {
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, 1);
			gl.uniform1f(this.applyMaskProgram.uniforms.uAspect, this.bufferWidth() / this.bufferHeight());
			gl.uniform1f(this.applyMaskProgram.uniforms.uHalfW, shape.halfW);
			gl.uniform1f(this.applyMaskProgram.uniforms.uHalfH, shape.halfH);
			gl.uniform1f(this.applyMaskProgram.uniforms.uInnerCornerRadius, shape.innerCornerRadius ?? 0);
			gl.uniform1f(this.applyMaskProgram.uniforms.uOuterHalfW, shape.outerHalfW ?? 0.5);
			gl.uniform1f(this.applyMaskProgram.uniforms.uOuterHalfH, shape.outerHalfH ?? 0.5);
			gl.uniform1f(this.applyMaskProgram.uniforms.uOuterCornerRadius, shape.outerCornerRadius ?? 0);
		} else if (shape.type === 'roundedRect') {
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, 2);
			gl.uniform1f(this.applyMaskProgram.uniforms.uAspect, this.bufferWidth() / this.bufferHeight());
			gl.uniform1f(this.applyMaskProgram.uniforms.uHalfW, shape.halfW);
			gl.uniform1f(this.applyMaskProgram.uniforms.uHalfH, shape.halfH);
			gl.uniform1f(this.applyMaskProgram.uniforms.uInnerCornerRadius, shape.cornerRadius);
		} else if (shape.type === 'annulus') {
			gl.uniform1i(this.applyMaskProgram.uniforms.uShapeType, 3);
			gl.uniform1f(this.applyMaskProgram.uniforms.uRadius, shape.outerRadius);
			gl.uniform1f(this.applyMaskProgram.uniforms.uInnerRadius, shape.innerRadius);
			gl.uniform1f(this.applyMaskProgram.uniforms.uAspect, this.bufferWidth() / this.bufferHeight());
		}

		this.blit(target.write);
		target.swap();
	}

	/**
	 * Colour the pixels must contrast with: the caller's `contrastColor` (page behind a
	 * transparent canvas, or the text colour over an opaque one). The halo on an opaque
	 * canvas sits over the back colour, so that is its reference. Null = unknown, so no
	 * correction: guessing a page colour paints the whole canvas grey (ADR-0086).
	 */
	private contrastRef(config: ResolvedConfig): RGB | null {
		return !config.TRANSPARENT && this.contrastOutlineFor(config) ? config.BACK_COLOR : config.CONTRAST_COLOR;
	}

	/** Halo from the svgPath mask: SDF on WebGL2, neighbouring coverage taps on WebGL1. */
	private contrastOutlineFor(config: ResolvedConfig): boolean {
		return (
			config.CONTRAST_MODE === 'outline' && !config.DISTORTION && !config.REVEAL &&
			config.CONTAINER_SHAPE?.type === 'svgPath'
		);
	}

	private colorRampActive(config = this.config): boolean {
		return (
			!!config.COLOR_RAMP &&
			config.COLOR_RAMP.length >= 2 &&
			!config.REVEAL &&
			!config.DISTORTION &&
			!absorptionActive(config) &&
			!emissionActive(config)
		);
	}

	private displayKeywords(config: ResolvedConfig): string[] {
		const keywords: string[] = [];
		if (emissionActive(config)) keywords.push('EMISSION');
		if (absorptionActive(config)) keywords.push('ABSORPTION');
		if (
			config.COLOR_RAMP &&
			config.COLOR_RAMP.length >= 2 &&
			!config.REVEAL &&
			!config.DISTORTION &&
			!absorptionActive(config) &&
			!emissionActive(config)
		) {
			keywords.push('COLOR_RAMP');
		}
		if (config.SHADING && !concentrationDyeActive(config)) keywords.push('SHADING');
		if (config.SPECULAR > 0 && !config.REVEAL && !concentrationDyeActive(config)) keywords.push('SPECULAR');
		if (config.REFRACTION > 0 && config.DISTORTION) keywords.push('REFRACTION');
		if (config.BLOOM && !absorptionActive(config)) keywords.push('BLOOM');
		if (config.SUNRAYS && !absorptionActive(config)) keywords.push('SUNRAYS');
		if (config.TONE_MAPPING === 'agx') keywords.push('TONE_MAP_AGX');
		else if (config.TONE_MAPPING === 'neutral') keywords.push('TONE_MAP_NEUTRAL');
		if (config.CONTAINER_SHAPE) keywords.push('CONTAINER_MASK');
		if (config.MIN_CONTRAST > 1 && this.contrastRef(config)) keywords.push(this.contrastOutlineFor(config) ? 'CONTRAST_OUTLINE' : 'CONTRAST_FLOOR');
		// Obstructions and distortion share display texture unit 6; the
		// obstruction mask is only bound when distortion is off, so the
		// keyword must match that guard or the display samples a stale unit.
		if (!config.DISTORTION && config.OBSTRUCTIONS && config.OBSTRUCTIONS.length) {
			keywords.push('OBSTRUCTION_MASK');
			// Paint obstruction footprints in a solid color (ADR-0039).
			if (config.OBSTRUCTION_COLOR) keywords.push('OBSTRUCTION_FILL');
		}
		// Pixel-width mask edges from the jump-flood SDFs (ADR-0084).
		if (
			supportsJumpFlood(this.ext) &&
			(config.CONTAINER_SHAPE?.type === 'svgPath' || keywords.includes('OBSTRUCTION_MASK'))
		) keywords.push('MASK_SDF');
		if (this.flowVisualizationActiveFor(config)) keywords.push('FLOW_VISUALIZATION');
		// DISTORTION and REVEAL are mutually exclusive display modes
		if (config.DISTORTION) {
			keywords.push('DISTORTION');
			const field = distortionFieldKeyword(config.DISTORTION_FIELD);
			if (field) keywords.push(field);
		} else if (config.REVEAL) keywords.push('REVEAL');
		if (config.REVEAL && !config.DISTORTION && config.REVEAL_COVER_IMAGE_URL) {
			keywords.push('REVEAL_COVER_IMAGE');
		}
		return keywords;
	}

	private updateKeywords(preparedVariant?: string): void {
		const variant = preparedVariant ?? this.displayMaterial.prepareKeywords(this.displayKeywords(this.config));
		this.displayMaterial.activatePrepared(variant);
	}

	/* ---------------------------------------------------------------------- */
	/*                                 Update loop                            */
	/* ---------------------------------------------------------------------- */

	/** Mark the paused presentation as stale without changing RAF ownership. */
	private invalidateRender(): void {
		this.renderDirty = true;
		// Async invalidations (distortion image load, mask raster) must reach a settled canvas.
		this.wake();
	}

	/** Pending input may write GL state even while simulation stepping is paused. */
	private hasPendingFrameInput(): boolean {
		return this.pendingRandomSplats > 0 || this.pointers.some((pointer) => pointer.moved);
	}

	/** Seconds on the same clock as currentDensityDissipation(). */
	private elapsedSeconds(): number {
		return this.simTime;
	}

	private wake(): void {
		if (!this.settled) return;
		this.settled = false;
		this.settleFrames = 0;
		this.settleQuietChecks = 0;
		this.settleInterval = SETTLE_CHECK_INTERVAL;
		this.resetPointerDtOnNextFrame = true;
		this.resume();
	}

	/**
	 * ADR 0099: three quiet issue-time snapshots; inert exact-zero transport is
	 * a fixed point, ordinary thresholds retain their snapshot limits. Freeze both first reductions every SETTLE_CHECK_INTERVAL
	 * frames (backing off while actively moving); finish one immutable-chain draw per later frame, then read back
	 * asynchronously. This deliberately delays the existing snapshot verdict.
	 */
	private trackSettle(): void {
		if (
			!this.autoStart || this.deterministicMode || this.config.PAUSED || this.hasPendingFrameInput() ||
			this.lockProbe !== null ||
			(this.config.DENSITY_LOCK_TARGET !== null && this.config.DENSITY_LOCK_TARGET > 0 && !this.manualDecayLock && !this.targetDecayLock && this.currentDensityDissipation() > 0 && !this.config.REVEAL && !this.config.STICKY) ||
			this.pointers.some((p) => p.pressed || p.moved) || hasContinuousDriver(this.config, this.elapsedSeconds()) || !!this.tracers ||
			// ponytail: field-aware flow convergence needs pressure/scalar probes; dye cannot prove it.
			(this.flowVisualizationActive() && this.solverMayContainContent)
		) {
			this.settleFrames = 0;
			this.settleQuietChecks = 0;
			this.settleInterval = SETTLE_CHECK_INTERVAL;
			// Drivers and pointers write fields without splat(); an in-flight probe missed that.
			this.cancelSettleProbe();
			return;
		}
		const quiet = this.pollSettleProbe();
		if (this.failed) return;
		if (quiet === false) {
			this.settleQuietChecks = 0;
			const perpetual =
				this.config.DENSITY_DISSIPATION === 0 &&
				this.config.VELOCITY_DISSIPATION === 0 &&
				this.config.VISCOSITY === 0 &&
				this.config.WALL_FRICTION === 0;
			const maxInterval = perpetual ? 480 : 90;
			this.settleInterval = Math.min(maxInterval, this.settleInterval * 2);
		} else if (quiet === true) {
			this.settleInterval = SETTLE_CHECK_INTERVAL;
			if (++this.settleQuietChecks >= SETTLE_CHECKS) {
				// The final solve may have missed its presentation deadline. Never stop stale.
				if (this.renderDirty) {
					this.renderCore(null);
					this.renderDirty = false;
				}
				this.settled = true;
				this.stopRaf();
				this.resetPerformanceGovernor();
				return;
			}
		}
		this.advanceSettleProbe();
		if (this.failed) return;
		if (++this.settleFrames >= this.settleInterval && !this.settleProbe) {
			this.settleFrames = 0;
			this.issueSettleProbe();
		}
	}

	private settleCheckMs = 0;
	private settleCheckCount = 0;
	private settleReadbackMs = 0;

	/** @internal Quiet checks completed and CPU ms spent issuing/polling them (benchmark observability). */
	get settleCheckStats(): { checks: number; totalMs: number; stageMs: number; readbackMs: number } {
		return { checks: this.settleCheckCount, totalMs: this.settleCheckMs, stageMs: this.settleCheckMs - this.settleReadbackMs, readbackMs: this.settleReadbackMs };
	}

	/** Forget a snapshot before input or lifecycle changes can make it stale. */
	private cancelLockProbe(): void {
		this.lockEpoch++;
		this.lockCheckFrames = 0;
		if (this.lockProbe?.sync && !this.contextLost) {
			this.withGl(() => (this.gl as WebGL2RenderingContext).deleteSync(this.lockProbe!.sync));
		}
		this.lockProbe = null;
	}

	/**
	 * Monitor peak dye RGB against `densityLockTarget` and latch `targetDecayLock`
	 * once the opening glow cools to or below the target. Uses non-blocking async PBO
	 * readback in live RAF and synchronous exact reduction in deterministic mode.
	 */
	private checkDensityLockTarget(): void {
		const target = this.config.DENSITY_LOCK_TARGET;
		if (
			target === null ||
			!(target > 0) ||
			this.manualDecayLock ||
			this.targetDecayLock ||
			!this.dyeMayContainContent ||
			this.config.REVEAL ||
			this.config.STICKY ||
			this.currentDensityDissipation() <= 0 ||
			this.disposed ||
			this.contextLost ||
			this.failed
		) {
			return;
		}
		if (this.settleProbe) return;

		const gl = this.gl;
		const bytes = !this.canReadSettleFloat();
		const scale = bytes ? Math.max(1, target * 2) : 1;

		if (this.deterministicMode) {
			this.cancelLockProbe();
			this.prepareSettleChain(this.dye.read, this.settleDyeChain, bytes);
			this.settleReducePass(this.dye.read, this.settleDyeChain[0], 1, 1, 1, 0, 0, 1 / scale, false);
			for (let i = 1; i < this.settleDyeChain.length; i++) {
				this.settleReducePass(this.settleDyeChain[i - 1], this.settleDyeChain[i], 1, 0, 0, 0);
			}
			const last = this.settleDyeChain[this.settleDyeChain.length - 1];
			if (this.ext.isWebGL2) (gl as WebGL2RenderingContext).bindBuffer((gl as WebGL2RenderingContext).PIXEL_PACK_BUFFER, null);
			gl.bindFramebuffer(gl.FRAMEBUFFER, last.fbo);
			let peak: number;
			if (bytes) {
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.lockBytes);
				peak = (this.lockBytes[0] / 255) * scale;
			} else {
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, this.lockPixels);
				peak = this.lockPixels[0];
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			if (Number.isFinite(peak) && peak <= target) {
				this.targetDecayLock = true;
			}
			return;
		}

		// Live RAF: poll an in-flight probe, advance one reduction tail level per frame,
		// or start a fresh reduction every 4 frames.
		const probe = this.lockProbe;
		if (probe) {
			if (probe.epoch !== this.lockEpoch) {
				this.cancelLockProbe();
				return;
			}
			if (probe.ready && probe.bytes) {
				this.lockProbe = null;
				const peak = (this.lockBytes[0] / 255) * probe.scale;
				if (Number.isFinite(peak) && peak <= target) this.targetDecayLock = true;
				return;
			}
			if (probe.sync) {
				const gl2 = gl as WebGL2RenderingContext;
				const status = gl2.getSyncParameter(probe.sync, gl2.SYNC_STATUS);
				if (status === gl2.UNSIGNALED) return;
				gl2.deleteSync(probe.sync);
				this.lockProbe = null;
				if (status !== gl2.SIGNALED || probe.epoch !== this.lockEpoch) return;
				this.lockPixels.fill(NaN);
				gl2.bindBuffer(gl2.PIXEL_PACK_BUFFER, this.lockPbo);
				gl2.getBufferSubData(gl2.PIXEL_PACK_BUFFER, 0, this.lockPixels);
				gl2.bindBuffer(gl2.PIXEL_PACK_BUFFER, null);
				const peak = this.lockPixels[0];
				if (Number.isFinite(peak) && peak <= target) this.targetDecayLock = true;
				return;
			}
			if (probe.dyeLevel < this.settleDyeChain.length) {
				const i = probe.dyeLevel++;
				this.settleReducePass(this.settleDyeChain[i - 1], this.settleDyeChain[i], 1, 0, 0, 0);
				return;
			}
			const last = this.settleDyeChain[this.settleDyeChain.length - 1];
			if (probe.bytes) {
				if (this.ext.isWebGL2) (gl as WebGL2RenderingContext).bindBuffer((gl as WebGL2RenderingContext).PIXEL_PACK_BUFFER, null);
				gl.bindFramebuffer(gl.FRAMEBUFFER, last.fbo);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.lockBytes);
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
				this.lockProbe = null;
				const peak = (this.lockBytes[0] / 255) * probe.scale;
				if (Number.isFinite(peak) && peak <= target) this.targetDecayLock = true;
				return;
			}
			const gl2 = gl as WebGL2RenderingContext;
			if (!this.lockPbo) {
				this.lockPbo = gl2.createBuffer();
				if (!this.lockPbo) { this.cancelLockProbe(); return; }
				gl2.bindBuffer(gl2.PIXEL_PACK_BUFFER, this.lockPbo);
				gl2.bufferData(gl2.PIXEL_PACK_BUFFER, this.lockPixels.byteLength, gl2.STREAM_READ);
			}
			gl2.bindBuffer(gl2.PIXEL_PACK_BUFFER, this.lockPbo);
			gl2.bindFramebuffer(gl2.FRAMEBUFFER, last.fbo);
			gl2.readPixels(0, 0, 1, 1, gl2.RGBA, gl2.FLOAT, 0);
			gl2.bindBuffer(gl2.PIXEL_PACK_BUFFER, null);
			gl2.bindFramebuffer(gl2.FRAMEBUFFER, null);
			const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
			if (!sync) { this.cancelLockProbe(); return; }
			probe.sync = sync;
			gl2.flush();
			return;
		}

		if (++this.lockCheckFrames < 4) return;
		this.lockCheckFrames = 0;
		this.prepareSettleChain(this.dye.read, this.settleDyeChain, bytes);
		this.settleReducePass(this.dye.read, this.settleDyeChain[0], 1, 1, 1, 0, 0, 1 / scale, false);
		this.lockProbe = { sync: null, epoch: this.lockEpoch, dyeLevel: 1, bytes, scale };
	}

	private cancelSettleProbe(): void {
		this.settleEpoch++;
		this.settleQuietChecks = 0;
		this.settleInterval = SETTLE_CHECK_INTERVAL;
		if (this.settleProbe?.sync && !this.contextLost) {
			this.withGl(() => (this.gl as WebGL2RenderingContext).deleteSync(this.settleProbe!.sync));
		}
		this.settleProbe = null;
	}

	/** Freeze both first reduced fields at one issue-time epoch; never retain live ping-pong fields. */
	private issueSettleProbe(): void {
		if (this.settleProbe || this.disposed || this.contextLost || this.failed) return;
		const t0 = performance.now();
		try { this.withGl(() => {
			const bytes = !this.canReadSettleFloat();
			const inert = isInertSolver(this.config, this.elapsedSeconds(), [this.velocity.width, this.velocity.height, this.dye.width, this.dye.height]) &&
				!this.maskTexture && !this.obstructionMaskTexture && !this.solidMaskTexture && !this.stickyMaskTexture && !this.scalar;
			const gl = this.gl;
			const allocNeeded = this.settleVelocityChain.length === 0 || this.settleDyeChain.length === 0;
			if (allocNeeded) {
				// Shared siblings' errors must not be attributed to chain allocation.
				for (let i = 0; i < 16 && gl.getError() !== gl.NO_ERROR; i++);
			}
			this.prepareSettleChain(this.velocity.read, this.settleVelocityChain, bytes);
			this.prepareSettleChain(this.dye.read, this.settleDyeChain, bytes);
			this.settleReducePass(this.velocity.read, this.settleVelocityChain[0], 1, 1, 0, bytes ? 1 : 0);
			this.settleReducePass(this.dye.read, this.settleDyeChain[0], 1, 1, 1, bytes ? 2 : 0, inert ? 0 : heightVisibilityScale(this.config), inert ? 1 : dyeVisibilityGain(this.config), inert);
			if (allocNeeded) this.checkSettleGl();
			this.settleProbe = { sync: null, epoch: this.settleEpoch, velocityLevel: 1, dyeLevel: 1, bytes, inert };
		}); } catch (error) {
			this.cancelSettleProbe();
			this.failTransition(error);
		}
		this.settleCheckMs += performance.now() - t0;
	}

	/** At most one tail draw per frame, then queue the existing two-pixel readback. */
	private advanceSettleProbe(): void {
		const probe = this.settleProbe;
		if (!probe || probe.sync || probe.ready || this.disposed || this.contextLost || this.failed) return;
		if (probe.epoch !== this.settleEpoch) { this.cancelSettleProbe(); return; }
		const t0 = performance.now();
		try { this.withGl(() => {
			const gl = this.gl as WebGL2RenderingContext;
			if (probe.velocityLevel < this.settleVelocityChain.length) {
				const i = probe.velocityLevel++;
				this.settleReducePass(this.settleVelocityChain[i - 1], this.settleVelocityChain[i], 1, probe.bytes ? 1 : 0, probe.bytes ? 1 : 0, probe.bytes ? 3 : 0);
				return;
			}
			if (probe.dyeLevel < this.settleDyeChain.length) {
				const i = probe.dyeLevel++;
				this.settleReducePass(this.settleDyeChain[i - 1], this.settleDyeChain[i], 1, probe.bytes ? 1 : 0, probe.bytes ? 1 : 0, probe.bytes ? 3 : 0);
				return;
			}
			// Drain prior sibling errors once before the readback so checkSettleGl attributes only this readPixels.
			for (let i = 0; i < 16 && gl.getError() !== gl.NO_ERROR; i++);
			const v = this.settleVelocityChain[this.settleVelocityChain.length - 1];
			const d = this.settleDyeChain[this.settleDyeChain.length - 1];
			if (probe.bytes) {
				// Eight bytes limit transfer size, not the synchronous GPU stall.
				this.settleBytes.fill(127);
				const readStart = performance.now();
				if (this.ext.isWebGL2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
				gl.bindFramebuffer(gl.FRAMEBUFFER, v.fbo);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.settleBytes.subarray(0, 4));
				gl.bindFramebuffer(gl.FRAMEBUFFER, d.fbo);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.settleBytes.subarray(4, 8));
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
				this.checkSettleGl();
				this.settleReadbackMs += performance.now() - readStart;
				probe.ready = true;
				return;
			}
			if (!this.settlePbo) {
				this.settlePbo = gl.createBuffer();
				if (!this.settlePbo) throw new Error('svelte-fluid: settle PBO allocation failed');
				gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.settlePbo);
				gl.bufferData(gl.PIXEL_PACK_BUFFER, this.settlePixels.byteLength, gl.STREAM_READ);
			}
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.settlePbo);
			gl.bindFramebuffer(gl.FRAMEBUFFER, v.fbo);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 0);
			gl.bindFramebuffer(gl.FRAMEBUFFER, d.fbo);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 16);
			// Every other readPixels in the engine targets client memory.
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			this.checkSettleGl();
			const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
			if (!sync) {
				if (gl.isContextLost()) { this.cancelSettleProbe(); return; }
				throw new Error('svelte-fluid: settle fence allocation failed');
			}
			probe.sync = sync;
			gl.flush();
		}); } catch (error) {
			// Never turn an unsuccessful readback's zero-filled buffer into a quiet verdict.
			this.withGl(() => {
				const gl = this.gl as WebGL2RenderingContext;
				if (this.ext.isWebGL2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			});
			this.cancelSettleProbe();
			this.failTransition(error);
		}
		this.settleCheckMs += performance.now() - t0;
	}

	/** Quiet verdict of a finished probe; null while none is ready (or it went stale). */
	private pollSettleProbe(): boolean | null {
		const probe = this.settleProbe;
		if (!probe || (!probe.sync && !probe.ready) || this.disposed || this.contextLost || this.failed) return null;
		if (probe.bytes && probe.ready) {
			this.settleProbe = null;
			if (probe.epoch !== this.settleEpoch) return null;
			this.settleCheckCount++;
			if (!Number.isFinite(this.config.DENSITY_DISSIPATION) || this.config.DENSITY_DISSIPATION < 0) return false;
			return isQuietFlags(this.settleBytes, this.config.DISTORTION || this.config.REVEAL, probe.inert);
		}
		if (probe.epoch !== this.settleEpoch) { this.cancelSettleProbe(); return null; }
		const sync = probe.sync!;
		const t0 = performance.now();
		let result: boolean | null | undefined = null;
		try { result = this.withGl(() => {
			const gl = this.gl as WebGL2RenderingContext;
			const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
			// Avoid synchronous gl.getError() IPC stalls on every unsignaled frame.
			if (status === gl.UNSIGNALED) return null;
			if (status !== gl.SIGNALED) {
				this.checkSettleGl();
				throw new Error('svelte-fluid: settle fence status check failed');
			}
			for (let i = 0; i < 16 && gl.getError() !== gl.NO_ERROR; i++);
			gl.deleteSync(sync);
			this.settleProbe = null;
			// Field/config changes since issue invalidate the old quietness verdict.
			if (probe.epoch !== this.settleEpoch) {
				this.settleQuietChecks = 0;
				return null;
			}
			this.settlePixels.fill(NaN);
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.settlePbo);
			gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.settlePixels);
			gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			this.checkSettleGl();
			if (!Number.isFinite(this.settlePixels[0]) || !Number.isFinite(this.settlePixels[4]) || this.settlePixels[0] === 65504 || this.settlePixels[4] === 65504) return false;
			this.settleCheckCount++;
			if (!Number.isFinite(this.config.DENSITY_DISSIPATION) || this.config.DENSITY_DISSIPATION < 0) return false;
			if (probe.inert) return this.settlePixels[0] === 0;
			// Arbitrary image frequency/power and reveal curves can amplify any nonzero dye.
			if (this.config.DISTORTION || this.config.REVEAL) return this.settlePixels[4] === 0;
			return isQuiet(this.settlePixels[0], this.settlePixels[4], this.currentDensityDissipation());
		}); } catch (error) {
			this.withGl(() => {
				const gl = this.gl as WebGL2RenderingContext;
				if (this.ext.isWebGL2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
			});
			this.cancelSettleProbe();
			this.failTransition(error);
		}
		const readbackMs = performance.now() - t0;
		this.settleReadbackMs += readbackMs;
		this.settleCheckMs += readbackMs;
		return result ?? null;
	}

	/**
	 * Max |channel| of `src` over the masked channels, max-pooled 8x per pass
	 * into a 1x1 R16F target (returned). Binds every piece of state it reads
	 * (shared tier).
	 */
	private prepareSettleChain(src: FBO, chain: FBO[], bytes = false): void {
		const gl = this.gl;
		const w0 = Math.ceil(src.width / 8);
		const h0 = Math.ceil(src.height / 8);
		if (chain[0]?.width !== w0 || chain[0]?.height !== h0 || this.settleByteTargets.has(chain[0]) !== bytes) {
			const candidate: FBO[] = [];
			const fmt = this.ext.formatR;
			try {
				for (let w = w0, h = h0; ; w = Math.ceil(w / 8), h = Math.ceil(h / 8)) {
					const target = createFBO(gl, w, h, bytes ? (this.ext.isWebGL2 ? (gl as WebGL2RenderingContext).RGBA8 : gl.RGBA) : fmt.internalFormat, bytes ? gl.RGBA : fmt.format, bytes ? gl.UNSIGNED_BYTE : this.ext.halfFloatTexType, gl.NEAREST);
					candidate.push(target);
					if (bytes) this.settleByteTargets.add(target);
					if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
						throw new Error('svelte-fluid: incomplete settle framebuffer');
					}
					this.checkSettleGl();
					if (w === 1 && h === 1) break;
				}
			} catch (error) {
				for (const fbo of candidate) disposeFBO(gl, fbo);
				throw error;
			}
			for (const fbo of chain) disposeFBO(gl, fbo);
			chain.splice(0, chain.length, ...candidate);
		}
	}

	private settleReducePass(src: FBO, target: FBO, r: number, g: number, b: number, flagMode = 0, heightVisibility = 0, dyeGain = 1, inert = false): void {
		const gl = this.gl;
		const program = this.settleMaxProgram;
		gl.disable(gl.BLEND);
		program.bind();
		gl.uniform1i(program.uniforms.uSource, src.attach(0));
		gl.uniform2f(program.uniforms.uSourceTexel, src.texelSizeX, src.texelSizeY);
		gl.uniform4f(program.uniforms.uChannels, r, g, b, 0);
		gl.uniform1i(program.uniforms.uFlagMode, flagMode);
		gl.uniform1f(program.uniforms.uHeightVisibility, heightVisibility);
		gl.uniform1f(program.uniforms.uDyeVisibilityGain, dyeGain);
			gl.uniform1f(program.uniforms.uInertSolver, inert ? 1 : 0);
		gl.uniform1f(program.uniforms.uFade, 1 - 1 / (1 + this.config.DENSITY_DISSIPATION / 60));
		this.blit(target);
	}

	/** A failed max probe cannot prove quietness, on either context tier. */
	private checkSettleGl(): void {
		const error = this.gl.getError();
		if (error !== this.gl.NO_ERROR && error !== this.gl.CONTEXT_LOST_WEBGL) {
			throw new Error(`svelte-fluid: GL error 0x${error.toString(16)} during settle probe`);
		}
	}

	private update(now?: number): void {
		if (this.disposed || this.contextLost || this.failed || !this.rafRunning) return;
		// Deferred construction: skip frames until every link is done, never wait.
		if (this.initPending) {
			if (!this.programsLinked()) return;
			this.ensureReady();
		}
		const dt = this.calcDeltaTime();
		// Manual test/readback drivers have no RAF timestamp: keep their explicit renders ungated.
		const presentDue = now === undefined || this.presentationGate.shouldSubmit(now, this.config.MAX_FPS);
		if (this.config.PAUSED && !this.renderDirty && !this.hasPendingFrameInput()) {
			// Keep pointer colors and the timebase current, but submit no GL work and
			// do not manufacture profiler frames while the paused image is stable.
			this.updateColors(dt);
			return;
		}

		this.withGl(() => {
			if (this.profiler) {
				this.profiler.beginFrame();
				try {
					this.profileGroup('solver', () => this.simulateFrame(dt, this.lastFrameDt));
					if (!this.config.PAUSED) this.renderDirty = true;
					if (this.renderDirty && (this.config.PAUSED || presentDue)) {
						this.renderProfiled(null);
						this.renderDirty = false;
					}
				} finally {
					this.profiler.endFrame();
				}
			} else {
				this.simulateFrame(dt, this.lastFrameDt);
				if (!this.config.PAUSED) this.renderDirty = true;
				if (this.renderDirty && (this.config.PAUSED || presentDue)) {
					this.renderCore(null);
					this.renderDirty = false;
				}
			}
		});
		this.trackSettle();
	}

	private simulateFrame(dt: number, pointerDt = dt): void {
		this.updateColors(dt);
		this.applyInputs(pointerDt);
		if (!this.config.PAUSED) {
			this.accumulateAutoSplatTimer(dt);
			const stepCount = this.simulationSubsteps(dt);
			const stepDt = dt / stepCount;
			for (let i = 0; i < stepCount; i++) {
				this.step(stepDt);
			}
			if (this.shouldSimulateDye()) this.checkDensityLockTarget();
		}
	}

	private profileGroup<T>(group: ProfileGroup, action: () => T): T {
		const profiler = this.profiler;
		if (!profiler) return action();
		profiler.beginGroup(group);
		try {
			return action();
		} finally {
			profiler.endGroup();
		}
	}

	private calcDeltaTime(): number {
		const now = performance.now();
		const frameMs = Math.max(0, now - this.lastUpdateTime);
		this.recordPerformanceFrameTime(frameMs);
		let dt = frameMs / 1000;
		if (this.resetPointerDtOnNextFrame) {
			this.resetPointerDtOnNextFrame = false;
			this.lastFrameDt = DEFAULT_POINTER_DT;
		} else {
			this.lastFrameDt = dt;
		}
		const effectiveSubsteps = this.config.AUTO_PERFORMANCE ? this.performanceSubsteps : this.config.SUBSTEPS;
		dt = clampSimulationDeltaSeconds(dt, this.config.MAX_TIME_STEP, effectiveSubsteps);
		this.lastUpdateTime = now;
		return dt;
	}

	private resetPerformanceGovernor(): void {
		this.performanceEmaMs = 0;
		this.performanceTier = 'none';
		this.performanceMsSinceLastChange = 0;
		this.performanceContinuousOverloadMs = 0;
		this.performanceLastAction = 'none';
		this.performancePressureIterations = this.config.PRESSURE_ITERATIONS;
		this.performanceSubsteps = this.config.SUBSTEPS;
	}

	private recordPerformanceFrameTime(frameMs: number): PerformanceAction {
		if (!this.config.AUTO_PERFORMANCE || this.deterministicMode || this.config.PAUSED) {
			return 'none';
		}

		const sampleMs = sanitizePerformanceFrameSampleMs(frameMs);
		const thresholds = { targetFrameMs: this.config.AUTO_PERFORMANCE_TARGET_FRAME_MS };
		this.performanceEmaMs = nextFrameTimeEmaMs(this.performanceEmaMs, sampleMs);
		this.performanceContinuousOverloadMs = nextContinuousOverloadMs(
			this.performanceContinuousOverloadMs,
			this.performanceEmaMs,
			sampleMs,
			thresholds
		);
		this.performanceMsSinceLastChange += sampleMs;
		const decision = performanceGovernorStep({
			emaMs: this.performanceEmaMs,
			currentTier: this.performanceTier,
			msSinceLastChange: this.performanceMsSinceLastChange,
			continuousOverloadMs: this.performanceContinuousOverloadMs,
			pressureIterations: this.performancePressureIterations,
			substeps: this.performanceSubsteps,
			floors: {
				pressureIterations: this.config.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS,
				substeps: this.config.AUTO_PERFORMANCE_MIN_SUBSTEPS
			},
			thresholds
		});

		if (!decision.changed) {
			return 'none';
		}

		this.performancePressureIterations = decision.pressureIterations;
		this.performanceSubsteps = decision.substeps;
		this.performanceTier = decision.tier;
		this.performanceMsSinceLastChange = 0;
		this.performanceContinuousOverloadMs = 0;
		this.performanceLastAction = decision.action;
		return decision.action;
	}

	private simulationSubsteps(dt: number): number {
		const configured = Math.max(1, Math.min(8, Math.floor(this.performanceSubsteps)));
		const required = Math.max(1, Math.ceil(dt / this.config.MAX_TIME_STEP - 1e-6));
		return Math.max(configured, required);
	}

	private updateColors(dt: number): void {
		if (!this.config.COLORFUL) return;
		this.colorUpdateTimer += dt * this.config.COLOR_UPDATE_SPEED;
		if (this.colorUpdateTimer >= 1) {
			this.colorUpdateTimer = wrap(this.colorUpdateTimer, 0, 1);
			for (const p of this.pointers) {
				p.color = generateColor(this.rng);
			}
		}
	}

	private applyInputs(dt: number): void {
		if (this.pendingRandomSplats > 0) {
			const count = randomSplatsThisFrame(this.pendingRandomSplats);
			this.pendingRandomSplats -= count;
			this.multipleSplats(count);
		}
		for (const p of this.pointers) {
			if (p.moved) {
				p.moved = false;
				this.splatPointer(p, dt);
			}
		}
	}

	private accumulateAutoSplatTimer(dt: number): void {
		const rate = this.config.AUTO_SPLAT_RATE;
		if (rate <= 0) {
			this.autoSplatTimer = 0;
			return;
		}
		this.autoSplatTimer += dt;
		const baseInterval = 1 / rate;
		// Cap accumulated time to prevent a burst avalanche when autoPause is
		// false and the browser throttled RAF while the tab was hidden.
		const maxAccumulation = baseInterval * 3.0;
		if (this.autoSplatTimer > maxAccumulation) {
			this.autoSplatTimer = maxAccumulation;
		}
		const hdr = this.hdrMultiplier();
		const shape = this.config.CONTAINER_SHAPE;
		const aspect = this.bufferWidth() / this.bufferHeight();
		// Re-jitter interval each iteration so back-to-back splats don't
		// all subtract the same value. Wide 0.3–2.0× range gives organic
		// timing — occasional quick double-drips and long pauses.
		for (;;) {
			const interval = baseInterval * (0.3 + this.rng() * 1.7);
			if (this.autoSplatTimer < interval) break;
			this.autoSplatTimer -= interval;
			const count = this.config.AUTO_SPLAT_COUNT;
			const evenSpacing = this.config.AUTO_SPLAT_EVEN_X;
			for (let i = 0; i < count; i++) {
				let color: RGB;
				if (this.config.AUTO_SPLAT_COLOR) {
					color = { ...this.config.AUTO_SPLAT_COLOR };
					color.r *= hdr;
					color.g *= hdr;
					color.b *= hdr;
				} else {
					color = generateColor(this.rng);
					color.r *= hdr;
					color.g *= hdr;
					color.b *= hdr;
				}
				const spawnX = this.config.AUTO_SPLAT_CENTER_X;
				const spawnY = this.config.AUTO_SPLAT_CENTER_Y;
				const spreadX = this.config.AUTO_SPLAT_BAND_WIDTH;
				const spreadY = this.config.AUTO_SPLAT_BAND_HEIGHT;
				let x = evenSpacing ? (i + 0.5) / count : Math.max(0, Math.min(1, spawnX + (this.rng() - 0.5) * spreadX));
				let y = Math.max(0, Math.min(1, spawnY + (this.rng() - 0.5) * spreadY));
				if (shape || this.config.OBSTRUCTIONS) {
					const mc = this.getMaskCtx();
					const octx = this.getObstructionCtx();
					// Accept only inside the container (if any) AND outside every
					// obstruction. Same attempt cap + continue-on-exhaustion as before.
					const rejected = (xx: number, yy: number) =>
						(shape ? this.isOutsideContainer(shape, xx, yy, aspect, mc) : false) || obstructionMask(xx, yy, octx) >= 0.5;
					let attempts = 10;
					while (attempts > 0 && rejected(x, y)) {
						if (!evenSpacing) x = Math.max(0, Math.min(1, spawnX + (this.rng() - 0.5) * spreadX));
						y = Math.max(0, Math.min(1, spawnY + (this.rng() - 0.5) * spreadY));
						attempts--;
					}
					if (attempts === 0) continue;
				}
				let splatDx = this.config.AUTO_SPLAT_VELOCITY_X;
				let splatDy = this.config.AUTO_SPLAT_VELOCITY_Y;
				const swirl = this.config.AUTO_SPLAT_SWIRL;
				if (swirl !== 0) {
					const s = this.config.CONTAINER_SHAPE;
					const cx = s && s.type !== 'svgPath' ? s.cx : 0.5;
					const cy = s && s.type !== 'svgPath' ? s.cy : 0.5;
					splatDx = -(y - cy) * swirl;
					splatDy = (x - cx) * aspect * swirl;
				}
				this.splat(x, y, splatDx, splatDy, color);
			}
		}
	}

	private flowMode(): 'live' | 'prescribed' | 'hybrid' {
		return this.config.FLOW?.mode ?? 'live';
	}

	private applyFlowSources(dt: number, includeVelocity: boolean): void {
		const flow = this.config.FLOW;
		if (!flow?.sources?.length) return;

		const velocityBatch: FlowSourceBatchEntry[] = [];
		const dyeBatch: FlowSourceBatchEntry[] = [];
		const scalarBatch: FlowSourceBatchEntry[] = [];
		// step() has already advanced simTime, so the first step samples t = 0.
		const t = this.simTime - dt;

		for (const source of flow.sources) {
			const sourceThickness = source.kind === 'line' ? source.thickness : undefined;
			const radius = (source.radius ?? sourceThickness ?? this.config.SPLAT_RADIUS) / 100.0;
			const rate = source.rate ?? 60;
			if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(radius) || radius <= 0) continue;
			const scaleBase = rate * dt;
			if (!Number.isFinite(scaleBase) || scaleBase <= 0) continue;
			if (includeVelocity && source.velocity) {
				const gain = source.pulse ? flowPulseGain(source.pulse, t) : 1;
				velocityBatch.push(
					this.flowSourceBatchEntry(
						source,
						{
							r: source.velocity.x * scaleBase * gain,
							g: source.velocity.y * scaleBase * gain,
							b: 0
						},
						radius
					)
				);
			}
			const dye = source.dyeCycle ? flowDyeAt(source.dyeCycle, t) : source.dye;
			if (dye) {
				this.dyeMayContainContent = true;
				dyeBatch.push(
					this.flowSourceBatchEntry(
						source,
						{
							r: dye.r * (source.inflow ? 1 : scaleBase),
							g: dye.g * (source.inflow ? 1 : scaleBase),
							b: dye.b * (source.inflow ? 1 : scaleBase)
						},
						radius,
						S.DYE_SPLAT_DOSE * scaleBase,
						source.inflow ? scaleBase : 0,
						{ r: 1, g: 1, b: 1 }
					)
				);
			}
			if (source.scalars && this.scalar) {
				const channels = this.scalarColor(Object.fromEntries(Object.keys(source.scalars).filter((name) => source.scalars?.[name] !== undefined).map((name) => [name, 1])), 1);
				scalarBatch.push(this.flowSourceBatchEntry(source, this.scalarColor(source.scalars, source.inflow ? 1 : scaleBase), radius, 0, source.inflow ? scaleBase : 0, channels));
			}
		}

		this.applyFlowSourceBatches(this.velocity, velocityBatch, 0);
		this.applyFlowSourceBatches(this.dye, dyeBatch, this.config.STICKY ? this.config.STICKY_AMPLIFY : 0);
		if (this.scalar) this.applyFlowSourceBatches(this.scalar, scalarBatch, 0);
	}

	private flowSourceBatchEntry(source: FlowSource, color: RGB, radius: number, dose = 0, rate = 0, channels: RGB = { r: 0, g: 0, b: 0 }): FlowSourceBatchEntry {
		const aspect = this.canvas.width / this.canvas.height;
		if (source.kind === 'point') {
			return {
				kind: 0,
				profile: source.profile === 'parabolic' ? 1 : 0,
				fromX: source.x,
				fromY: source.y,
				toX: source.x,
				toY: source.y,
				rectX: 0,
				rectY: 0,
				rectW: 0,
				rectH: 0,
				color,
				radius: correctRadius(radius, aspect),
				dose, inflow: rate > 0 ? 1 : 0, rate, channels
			};
		}
		if (source.kind === 'line') {
			return {
				kind: 1,
				profile: source.profile === 'parabolic' ? 1 : 0,
				fromX: source.from.x,
				fromY: source.from.y,
				toX: source.to.x,
				toY: source.to.y,
				rectX: 0,
				rectY: 0,
				rectW: 0,
				rectH: 0,
				color,
				radius: correctRadius(radius, aspect),
				dose, inflow: rate > 0 ? 1 : 0, rate, channels
			};
		}
		return {
			kind: 2,
			profile: source.profile === 'parabolic' ? 1 : 0,
			fromX: 0,
			fromY: 0,
			toX: 0,
			toY: 0,
			rectX: source.x,
			rectY: source.y,
			rectW: source.width,
			rectH: source.height,
			color,
			radius: correctRadius(radius, aspect),
			dose, inflow: rate > 0 ? 1 : 0, rate, channels
		};
	}

	private applyFlowSourceBatches(target: DoubleFBO, entries: FlowSourceBatchEntry[], stickyAmplify: number): void {
		for (let start = 0; start < entries.length; start += FLOW_SOURCE_BATCH_SIZE) {
			this.applyFlowSourceBatch(
				target,
				entries,
				start,
				Math.min(FLOW_SOURCE_BATCH_SIZE, entries.length - start),
				stickyAmplify
			);
		}
	}

	private applyFlowSourceBatch(
		target: DoubleFBO,
		entries: FlowSourceBatchEntry[],
		start: number,
		count: number,
		stickyAmplify: number
	): void {
		if (count <= 0) return;
		const gl = this.gl;
		this.flowSourceProgram.bind();
		this.bindStickyMask();
		gl.uniform1i(this.flowSourceProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(this.flowSourceProgram.uniforms.uStickyAmplify, stickyAmplify);
		gl.uniform1i(this.flowSourceProgram.uniforms.uTarget, target.read.attach(0));
		gl.uniform1f(this.flowSourceProgram.uniforms.aspectRatio, this.canvas.width / this.canvas.height);
		gl.uniform1i(this.flowSourceProgram.uniforms.uCount, count);

		for (let i = 0; i < FLOW_SOURCE_BATCH_SIZE; i++) {
			const entry = i < count ? entries[start + i] : undefined;
			this.flowSourceBatchKind[i] = entry?.kind ?? 0;
			this.flowSourceBatchProfile[i] = entry?.profile ?? 0;
			this.flowSourceBatchFrom[i * 2] = entry?.fromX ?? 0;
			this.flowSourceBatchFrom[i * 2 + 1] = entry?.fromY ?? 0;
			this.flowSourceBatchTo[i * 2] = entry?.toX ?? 0;
			this.flowSourceBatchTo[i * 2 + 1] = entry?.toY ?? 0;
			this.flowSourceBatchRect[i * 4] = entry?.rectX ?? 0;
			this.flowSourceBatchRect[i * 4 + 1] = entry?.rectY ?? 0;
			this.flowSourceBatchRect[i * 4 + 2] = entry?.rectW ?? 0;
			this.flowSourceBatchRect[i * 4 + 3] = entry?.rectH ?? 0;
			this.flowSourceBatchColor[i * 3] = entry?.color.r ?? 0;
			this.flowSourceBatchColor[i * 3 + 1] = entry?.color.g ?? 0;
			this.flowSourceBatchColor[i * 3 + 2] = entry?.color.b ?? 0;
			this.flowSourceBatchRadius[i] = entry?.radius ?? 0;
			this.flowSourceBatchDose[i] = entry?.dose ?? 0;
			this.flowSourceBatchInflow[i] = entry?.inflow ?? 0;
			this.flowSourceBatchRate[i] = entry?.rate ?? 0;
			this.flowSourceBatchChannels[i * 3] = Math.min(1, entry?.channels?.r ?? 0);
			this.flowSourceBatchChannels[i * 3 + 1] = Math.min(1, entry?.channels?.g ?? 0);
			this.flowSourceBatchChannels[i * 3 + 2] = Math.min(1, entry?.channels?.b ?? 0);
		}

		gl.uniform1iv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uKind'), this.flowSourceBatchKind);
		gl.uniform1iv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uProfile'), this.flowSourceBatchProfile);
		gl.uniform2fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uFrom'), this.flowSourceBatchFrom);
		gl.uniform2fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uTo'), this.flowSourceBatchTo);
		gl.uniform4fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uRect'), this.flowSourceBatchRect);
		gl.uniform3fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uColor'), this.flowSourceBatchColor);
		gl.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uRadius'), this.flowSourceBatchRadius);
		gl.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uDose'), this.flowSourceBatchDose);
		gl.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uInflow'), this.flowSourceBatchInflow);
		gl.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uRate'), this.flowSourceBatchRate);
		gl.uniform3fv(this.arrayUniform(this.flowSourceProgram.uniforms, 'uChannels'), this.flowSourceBatchChannels);

		this.blit(target.write);
		target.swap();
	}

	private scalarColor(scalars: NonNullable<FlowSource['scalars']>, weight: number): RGB {
		const fields = this.config.FLOW?.scalarFields;
		let r = 0,
			g = 0,
			b = 0;
		for (const [name, value] of Object.entries(scalars)) {
			const v = (value ?? 0) * weight;
			const ch = flowScalarChannel(name, fields);
			if (ch === 0) r += v;
			else if (ch === 1) g += v;
			else b += v;
		}
		return { r, g, b };
	}

	private applyFlowForces(dt: number): void {
		const forces = this.config.FLOW?.forces;
		if (!forces?.length) return;
		for (const force of forces) {
			this.applyFlowForce(force, dt);
		}
	}

	private applyFlowForce(force: FlowForce, dt: number): void {
		const gl = this.gl;
		if (force.kind === 'disturbance') {
			// A zero coefficient must not even round-trip the half-float velocity.
			if (force.acceleration === 0) return;
			const p = this.flowDisturbanceProgram;
			const region = force.region;
			p.bind();
			gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
			gl.uniform1f(p.uniforms.dt, dt);
			gl.uniform1f(p.uniforms.uNoiseTime, this.simTime);
			gl.uniform1f(p.uniforms.uNoiseTau, force.correlationTime);
			gl.uniform1f(p.uniforms.uNoiseScale, force.scale);
			gl.uniform1f(p.uniforms.uNoiseAcceleration, force.acceleration);
			gl.uniform1f(p.uniforms.uSeed, force.seed ?? 704);
			gl.uniform1f(p.uniforms.uAspect, this.bufferWidth() / this.bufferHeight());
			gl.uniform4f(p.uniforms.uRegion, region?.x ?? 0, region?.y ?? 0, region?.width ?? 1, region?.height ?? 1);
			this.blit(this.velocity.write);
			this.velocity.swap();
			return;
		}
		this.flowForceProgram.bind();
		gl.uniform1i(this.flowForceProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		if (this.scalar) {
			gl.uniform1i(this.flowForceProgram.uniforms.uScalar, this.scalar.read.attach(1));
		} else {
			this.bindStickyMask();
			gl.uniform1i(this.flowForceProgram.uniforms.uScalar, 7);
		}
		this.bindSolidMaskUniforms(this.flowForceProgram.uniforms, 2, 3);
		gl.uniform2f(this.flowForceProgram.uniforms.uSimTexelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		gl.uniform1f(this.flowForceProgram.uniforms.dt, dt);
		if (force.kind === 'gravity' || force.kind === 'pressureGradient') {
			gl.uniform2f(this.flowForceProgram.uniforms.uGravity, force.vector.x, force.vector.y);
			gl.uniform2f(this.flowForceProgram.uniforms.uBuoyancyDirection, 0, 1);
			gl.uniform1f(this.flowForceProgram.uniforms.uBuoyancyStrength, 0);
			gl.uniform1f(this.flowForceProgram.uniforms.uBuoyancyAmbient, 0);
			gl.uniform1i(this.flowForceProgram.uniforms.uScalarChannel, 0);
		} else {
			const dir = force.direction ?? { x: 0, y: 1 };
			gl.uniform2f(this.flowForceProgram.uniforms.uGravity, 0, 0);
			gl.uniform2f(this.flowForceProgram.uniforms.uBuoyancyDirection, dir.x, dir.y);
			gl.uniform1f(this.flowForceProgram.uniforms.uBuoyancyStrength, force.strength);
			gl.uniform1f(this.flowForceProgram.uniforms.uBuoyancyAmbient, force.ambient ?? 0);
			gl.uniform1i(
				this.flowForceProgram.uniforms.uScalarChannel,
				flowScalarChannel(force.scalar, this.config.FLOW?.scalarFields)
			);
		}
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private applyFlowOutlets(targets: Array<'velocity' | 'dye' | 'scalar'>, dt = 1 / 60): void {
		const outlets = this.config.FLOW?.outlets;
		if (!outlets?.length) return;
		for (const target of targets) {
			if (target === 'scalar' && !this.scalar) continue;
			const fbo = target === 'velocity' ? this.velocity : target === 'dye' ? this.dye : this.scalar!;
			const batch: FlowOutletBatchEntry[] = [];

			for (const outlet of outlets) {
				if (target === 'velocity' && !outlet.clearVelocity) continue;
				if (target === 'velocity' && outlet.velocity === 'relax') {
					this.applyFlowOutletBatch(fbo, batch, dt);
					batch.length = 0;
					this.applyFlowOutletRelax(outlet, dt);
					continue;
				}
				if (target === 'scalar' && (!this.scalar || outlet.clearScalars === false)) continue;
				batch.push({
					edge: this.flowOutletEdgeCode(outlet.edge),
					from: clamp01(outlet.from ?? 0),
					to: clamp01(outlet.to ?? 1),
					width: Math.max(0.001, outlet.width ?? 0.035),
					keep: target === 'dye' ? outlet.clearDye ?? 0 : target === 'scalar' ? 0 : 0.25
				});
				if (batch.length === FLOW_OUTLET_BATCH_SIZE) {
					this.applyFlowOutletBatch(fbo, batch, dt);
					batch.length = 0;
				}
			}

			this.applyFlowOutletBatch(fbo, batch, dt);
		}
	}

	/** ADR 0125: each outlet reduces its own fluid interval before applying its sponge. */
	private applyFlowOutletRelax(outlet: FlowOutlet, dt: number): void {
		const gl = this.gl;
		const edge = this.flowOutletEdgeCode(outlet.edge);
		const axis = edge < 2 ? 0 : 1;
		const from = clamp01(outlet.from ?? 0), to = clamp01(outlet.to ?? 1);
		const reduce = this.flowOutletReduceProgram;
		let source = this.velocity.read;
		reduce.bind();
		this.bindSolidMaskUniforms(reduce.uniforms, 1, 2);
		gl.uniform1i(reduce.uniforms.uAxis, axis);
		gl.uniform1f(reduce.uniforms.uFrom, from);
		gl.uniform1f(reduce.uniforms.uTo, to);
		for (const [level, target] of this.outletReduceChains[axis].entries()) {
			gl.uniform1i(reduce.uniforms.uFirst, level === 0 ? 1 : 0);
			gl.uniform2f(reduce.uniforms.uSourceSize, source.width, source.height);
			gl.uniform1i(reduce.uniforms.uTarget, source.attach(0));
			this.blit(target);
			source = target;
		}
		const relax = this.flowOutletRelaxProgram;
		relax.bind();
		this.bindSolidMaskUniforms(relax.uniforms, 2, 3);
		gl.uniform1i(relax.uniforms.uTarget, this.velocity.read.attach(0));
		gl.uniform1i(relax.uniforms.uMean, source.attach(1));
		gl.uniform1i(relax.uniforms.uEdge, edge);
		gl.uniform1f(relax.uniforms.uFrom, from);
		gl.uniform1f(relax.uniforms.uTo, to);
		gl.uniform1f(relax.uniforms.uWidth, Math.max(0.001, outlet.width ?? 0.035));
		gl.uniform1f(relax.uniforms.uRate, outlet.relaxRate ?? 10);
		gl.uniform1f(relax.uniforms.dt, dt);
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private flowOutletEdgeCode(edge: FlowOutlet['edge']): 0 | 1 | 2 | 3 {
		return edge === 'left' ? 0 : edge === 'right' ? 1 : edge === 'top' ? 2 : 3;
	}

	private applyFlowOutletBatch(target: DoubleFBO, batch: FlowOutletBatchEntry[], dt = 1 / 60): void {
		if (batch.length === 0) return;
		const gl = this.gl;
		this.flowOutletProgram.bind();
		gl.uniform1f(this.flowOutletProgram.uniforms.uHeightCeiling, target === this.dye ? S.DYE_HEIGHT_CEILING : 0);
		gl.uniform1f(this.flowOutletProgram.uniforms.dt, Number.isFinite(dt) ? dt : 1 / 60);
		gl.uniform1i(this.flowOutletProgram.uniforms.uTarget, target.read.attach(0));
		gl.uniform1i(this.flowOutletProgram.uniforms.uCount, batch.length);

		for (let i = 0; i < FLOW_OUTLET_BATCH_SIZE; i++) {
			const entry = batch[i];
			this.flowOutletBatchEdge[i] = entry?.edge ?? 0;
			this.flowOutletBatchFrom[i] = entry?.from ?? 0;
			this.flowOutletBatchTo[i] = entry?.to ?? 0;
			this.flowOutletBatchWidth[i] = entry?.width ?? 0.001;
			this.flowOutletBatchKeep[i] = entry?.keep ?? 1;
		}

		gl.uniform1iv(this.arrayUniform(this.flowOutletProgram.uniforms, 'uEdge'), this.flowOutletBatchEdge);
		gl.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms, 'uFrom'), this.flowOutletBatchFrom);
		gl.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms, 'uTo'), this.flowOutletBatchTo);
		gl.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms, 'uWidth'), this.flowOutletBatchWidth);
		gl.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms, 'uKeep'), this.flowOutletBatchKeep);

		this.blit(target.write);
		target.swap();
	}

	private applyPrescribedFields(): void {
		const prescribed = this.config.FLOW?.prescribed;
		if (!prescribed) return;
		const mode = this.flowMode() === 'hybrid' ? 1 : 0;
		if (prescribed.kind === 'grid') {
			if (this.prescribedVelocityTexture)
				this.applyPrescribedGridField(
					this.velocity,
					this.prescribedVelocityTexture,
					this.prescribedVelocityScale,
					0,
					mode
				);
			if (this.scalar && this.prescribedScalarTexture)
				this.applyPrescribedGridField(this.scalar, this.prescribedScalarTexture, this.prescribedScalarScale, 1, mode);
		}
	}

	private applyPrescribedGridField(
		target: DoubleFBO,
		texture: WebGLTexture,
		scale: number,
		outputKind: 0 | 1,
		mode: 0 | 1
	): void {
		const gl = this.gl;
		this.prescribedFieldProgram.bind();
		gl.uniform1i(this.prescribedFieldProgram.uniforms.uTarget, target.read.attach(0));
		gl.uniform1i(this.prescribedFieldProgram.uniforms.uMode, mode);
		gl.uniform1i(this.prescribedFieldProgram.uniforms.uOutputKind, outputKind);
		gl.uniform1i(this.prescribedFieldProgram.uniforms.uUseGrid, 1);
		gl.uniform1i(
			this.prescribedFieldProgram.uniforms.uScalarChannel,
			flowScalarChannel(this.config.FLOW?.visualization?.scalar, this.config.FLOW?.scalarFields)
		);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.uniform1i(this.prescribedFieldProgram.uniforms.uGridTexture, 1);
		gl.uniform1f(this.prescribedFieldProgram.uniforms.uGridScale, scale);
		this.blit(target.write);
		target.swap();
	}

	private scalarDissipationVector(): RGB {
		const fields = this.config.FLOW?.scalarFields;
		const fallback = this.currentDensityDissipation();
		const out: RGB = { r: fallback, g: fallback, b: fallback };
		for (const field of fields ?? []) {
			const dissipation = scalarDissipationForField(field, fallback);
			const ch = flowScalarChannel(field.name, fields);
			if (ch === 0) out.r = dissipation;
			else if (ch === 1) out.g = dissipation;
			else out.b = dissipation;
		}
		return out;
	}

	private flowScalarField(name: string | undefined): FlowScalarField | undefined {
		const fields = this.config.FLOW?.scalarFields;
		const n = name ?? fields?.[0]?.name ?? 'temperature';
		return fields?.find((field) => field.name === n) ?? fields?.[0];
	}

	private advectVelocity(dt: number): void {
		if (this.useMacCormack) {
			this.advectVelocityMacCormack(dt);
			return;
		}
		const gl = this.gl;
		this.advectionProgram.bind();
		gl.uniform1f(this.advectionProgram.uniforms.uHeightCeiling, 0);
		this.bindInlineMaskUniforms(this.advectionProgram.uniforms, 2, 3);
		gl.uniform1f(this.advectionProgram.uniforms.uMultiplicative, this.config.REVEAL || this.config.STICKY ? 1.0 : 0.0);
		this.bindStickyMask();
		gl.uniform1i(this.advectionProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(
			this.advectionProgram.uniforms.uStickyStrength,
			this.config.STICKY ? -(this.config.STICKY_STRENGTH * 0.8) : 0.0
		);
		gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		if (!this.ext.supportLinearFiltering) {
			gl.uniform2f(this.advectionProgram.uniforms.dyeTexelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		}
		const velocityId = this.velocity.read.attach(0);
		gl.uniform1i(this.advectionProgram.uniforms.uVelocity, velocityId);
		gl.uniform1i(this.advectionProgram.uniforms.uSource, velocityId);
		gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
		gl.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector, 0.0);
		gl.uniform4f(this.advectionProgram.uniforms.dissipationVector, 0, 0, 0, 0);
		gl.uniform1f(
			this.advectionProgram.uniforms.dissipation,
			this.config.REVEAL || this.config.STICKY
				? this.config.VELOCITY_DISSIPATION > 0.5
					? this.config.VELOCITY_DISSIPATION
					: 0.98
				: this.config.VELOCITY_DISSIPATION
		);
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	/**
	 * Opt-in second-order MacCormack advection for the velocity field (epic 0001
	 * Phase 2). Two passes: forward semi-Lagrangian advect into the velocitySource
	 * scratch FBO (phi_hat), then the MacCormack correction into velocity.write.
	 * Only reached when {@link useMacCormack} is set (requires linear filtering).
	 */
	private advectVelocityMacCormack(dt: number): void {
		const gl = this.gl;
		// Mirrors the SL velocity-dissipation expression below so the two schemes
		// dissipate identically (apples-to-apples comparison).
		const velocityDissipation =
			this.config.REVEAL || this.config.STICKY
				? this.config.VELOCITY_DISSIPATION > 0.5
					? this.config.VELOCITY_DISSIPATION
					: 0.98
				: this.config.VELOCITY_DISSIPATION;

		// Pass A — forward semi-Lagrangian advect of velocity into velocitySource
		// with NO dissipation / sticky / mask, so phi_hat is the raw advected
		// field; the compositing is applied once in pass B. velocitySource is
		// borrowed transiently here: applyViscosity repopulates it AFTER advection
		// (advect runs before viscosity in step()), so this reuse is safe.
		this.advectionProgram.bind();
		gl.uniform1f(this.advectionProgram.uniforms.uHeightCeiling, 0);
		this.bindInlineMaskUniforms(this.advectionProgram.uniforms, 2, 3);
		gl.uniform1f(this.advectionProgram.uniforms.uApplyInlineMask, 0.0);
		gl.uniform1f(this.advectionProgram.uniforms.uMultiplicative, 0.0);
		this.bindStickyMask();
		gl.uniform1i(this.advectionProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(this.advectionProgram.uniforms.uStickyStrength, 0.0);
		gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		const fwdVelocityId = this.velocity.read.attach(0);
		gl.uniform1i(this.advectionProgram.uniforms.uVelocity, fwdVelocityId);
		gl.uniform1i(this.advectionProgram.uniforms.uSource, fwdVelocityId);
		gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
		gl.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector, 0.0);
		gl.uniform4f(this.advectionProgram.uniforms.dissipationVector, 0, 0, 0, 0);
		gl.uniform1f(this.advectionProgram.uniforms.dissipation, 0.0);
		this.blit(this.velocitySource);

		// Pass B — MacCormack correction. Reads phi^n (velocity.read, unit 0) and
		// phi_hat (velocitySource, unit 1); mask samplers go on units 2/3, solid
		// clearance on unit 4, and sticky on unit 7. Every sampler is bound to a
		// dedicated unit (ADR-0038) so none aliases velocity.write.
		this.advectionMacCormackProgram.bind();
		this.bindInlineMaskUniforms(this.advectionMacCormackProgram.uniforms, 2, 3);
		this.bindMacCormackClearanceUniforms(this.advectionMacCormackProgram.uniforms, 4);
		gl.uniform1f(
			this.advectionMacCormackProgram.uniforms.uMultiplicative,
			this.config.REVEAL || this.config.STICKY ? 1.0 : 0.0
		);
		this.bindStickyMask();
		gl.uniform1i(this.advectionMacCormackProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(
			this.advectionMacCormackProgram.uniforms.uStickyStrength,
			this.config.STICKY ? -(this.config.STICKY_STRENGTH * 0.8) : 0.0
		);
		gl.uniform2f(
			this.advectionMacCormackProgram.uniforms.texelSize,
			this.velocity.texelSizeX,
			this.velocity.texelSizeY
		);
		const edges = this.flowOpenEdges();
		gl.uniform4f(this.advectionMacCormackProgram.uniforms.uOpenEdges, edges[0], edges[1], edges[2], edges[3]);
		gl.uniform1i(this.advectionMacCormackProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1i(this.advectionMacCormackProgram.uniforms.uPhiHat, this.velocitySource.attach(1));
		gl.uniform1f(this.advectionMacCormackProgram.uniforms.dt, dt);
		gl.uniform1f(this.advectionMacCormackProgram.uniforms.uUseDissipationVector, 0.0);
		gl.uniform4f(this.advectionMacCormackProgram.uniforms.dissipationVector, 0, 0, 0, 0);
		gl.uniform1f(this.advectionMacCormackProgram.uniforms.dissipation, velocityDissipation);
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private applyInitialFill(fill: InitialFillConfig): void {
		const gl = this.gl;
		if (!this.initialFillProgram) this.ensureProgramsFor(this.config);
		const p = this.initialFillProgram;
		if (!p) return;

		const defaultPalette: ReadonlyArray<RGB> = [
			{ r: 0.08, g: 0.14, b: 0.48 },
			{ r: 0.1, g: 0.56, b: 0.86 },
			{ r: 0.68, g: 0.22, b: 0.66 },
			{ r: 0.96, g: 0.54, b: 0.22 },
			{ r: 1.0, g: 0.92, b: 0.78 }
		];
		const palette = fill.colors && fill.colors.length > 0 ? fill.colors : defaultPalette;
		const count = Math.min(6, palette.length);
		const buf = this.initialFillPaletteBuffer;
		buf.fill(0);
		for (let i = 0; i < count; i++) {
			buf[3 * i] = palette[i].r;
			buf[3 * i + 1] = palette[i].g;
			buf[3 * i + 2] = palette[i].b;
		}
		const hot = fill.hotColor ?? { r: 1, g: 1, b: 1 };
		const intensity = fill.intensity ?? 2.6;
		const scale = fill.scale ?? 2.2;
		const contrast = fill.contrast ?? 0.45;
		const swirl = fill.swirl ?? 18;
		const aspect = this.bufferWidth() / Math.max(1, this.bufferHeight());

		gl.disable(gl.BLEND);
		p.bind();
		this.bindInlineMaskUniforms(p.uniforms, 2, 3);
		gl.uniform1f(p.uniforms.uSeed, this.config.SEED % 65536);
		gl.uniform1f(p.uniforms.uFieldAspect, aspect);
		gl.uniform1i(p.uniforms.uFillMode, fill.mode === 'energy' ? 1 : 0);
		gl.uniform1f(p.uniforms.uIntensity, intensity);
		gl.uniform1f(p.uniforms.uScale, scale);
		gl.uniform1f(p.uniforms.uContrast, contrast);
		gl.uniform1f(p.uniforms.uSwirl, swirl);
		gl.uniform3f(p.uniforms.uHotColor, hot.r, hot.g, hot.b);
		gl.uniform3fv(this.arrayUniform(p.uniforms, 'uPalette'), buf);
		gl.uniform1i(p.uniforms.uPaletteCount, count);

		// Pass 0: seed full-canvas dye + height field.
		gl.uniform1i(p.uniforms.uOutputKind, 0);
		this.blit(this.dye.write);
		this.dye.swap();

		// Pass 1: seed aligned divergence-free curl velocity.
		if (swirl > 0) {
			gl.uniform1i(p.uniforms.uOutputKind, 1);
			this.blit(this.velocity.write);
			this.velocity.swap();
		}

		this.dyeMayContainContent = true;
		this.solverMayContainContent = true;
	}

	private applyAmbientDrift(dt: number): void {
		const strength = this.config.AMBIENT_DRIFT;
		if (!(strength > 0)) return;
		if (!this.ambientDriftProgram) this.ensureProgramsFor(this.config);
		const p = this.ambientDriftProgram;
		if (!p) return;
		const gl = this.gl;
		p.bind();
		this.bindInlineMaskUniforms(p.uniforms, 2, 3);
		gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1f(p.uniforms.dt, dt);
		gl.uniform1f(p.uniforms.uTime, this.simTime);
		gl.uniform1f(p.uniforms.uDriftStrength, strength);
		gl.uniform1f(p.uniforms.uSeed, this.config.SEED % 65536);
		gl.uniform1f(p.uniforms.uFieldAspect, this.bufferWidth() / Math.max(1, this.bufferHeight()));
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private advectDye(dt: number): void {
		if (concentrationDyeActive(this.config) && !this.config.STICKY) {
			this.advectThermalScalar(dt, this.dye);
			return;
		}
		const gl = this.gl;
		if (this.useMacCormackDye() && this.dyeAdvected && this.dyeAdvectionMacCormackProgram) {
			const p = this.dyeAdvectionMacCormackProgram;
			// Capture only after cooling. Sampling an immutable field keeps the
			// color source from diffusing along with the live dye.
			const marble = this.isDecayLocked ? this.marbleSource : null;
			if (marble && !this.marbleCaptured) {
				this.copyProgram.bind();
				gl.uniform1i(this.copyProgram.uniforms.uTexture, this.dye.read.attach(0));
				this.blit(marble);
				this.marbleCaptured = true;
			}
			p.bind();
			gl.uniform1i(p.uniforms.uMarble, marble ? marble.attach(5) : 1);
			gl.uniform1f(p.uniforms.uRestore, marble ? -Math.expm1(-0.65 * dt) : 0);
			gl.uniform1f(p.uniforms.uMarbleTime, this.simTime);
			this.bindInlineMaskUniforms(p.uniforms, 2, 3);
			this.bindStickyMask();
			gl.uniform1i(p.uniforms.uStickyMask, 7);
			gl.uniform1f(p.uniforms.uStickyStrength, this.config.STICKY ? this.config.STICKY_STRENGTH : 0.0);
			gl.uniform1f(p.uniforms.uMultiplicative, this.config.REVEAL || this.config.STICKY ? 1.0 : 0.0);
			gl.uniform1f(p.uniforms.uHeightCeiling, S.DYE_HEIGHT_CEILING);
			gl.uniform2f(p.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform2f(p.uniforms.uDyeTexelSize, this.dye.texelSizeX, this.dye.texelSizeY);
			gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
			gl.uniform1i(p.uniforms.uSource, this.dye.read.attach(1));
			gl.uniform1f(p.uniforms.dt, dt);
			gl.uniform1f(p.uniforms.dissipation, this.currentDensityDissipation());

			// Pass 0: forward SL estimate into dyeAdvected (immutable for pass 1 reverse trace).
			gl.uniform1i(p.uniforms.uPhiHat, 1);
			gl.uniform1f(p.uniforms.uCorrection, 0.0);
			this.blit(this.dyeAdvected);

			// Pass 1: reverse trace + Selle 2x2 donor limiter + dissipation.
			gl.uniform1i(p.uniforms.uPhiHat, this.dyeAdvected.attach(4));
			gl.uniform1f(p.uniforms.uCorrection, 1.0);
			this.blit(this.dye.write);
			this.dye.swap();
			return;
		}
		this.advectionProgram.bind();
		gl.uniform1f(this.advectionProgram.uniforms.uHeightCeiling, S.DYE_HEIGHT_CEILING);
		this.bindInlineMaskUniforms(this.advectionProgram.uniforms, 2, 3);
		gl.uniform1f(this.advectionProgram.uniforms.uMultiplicative, this.config.REVEAL || this.config.STICKY ? 1.0 : 0.0);
		this.bindStickyMask();
		gl.uniform1i(this.advectionProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(
			this.advectionProgram.uniforms.uStickyStrength,
			this.config.STICKY ? this.config.STICKY_STRENGTH : 0.0
		);
		gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		if (!this.ext.supportLinearFiltering) {
			gl.uniform2f(this.advectionProgram.uniforms.dyeTexelSize, this.dye.texelSizeX, this.dye.texelSizeY);
		}
		gl.uniform1i(this.advectionProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1i(this.advectionProgram.uniforms.uSource, this.dye.read.attach(1));
		gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
		gl.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector, 0.0);
		gl.uniform4f(this.advectionProgram.uniforms.dissipationVector, 0, 0, 0, 0);
		gl.uniform1f(this.advectionProgram.uniforms.dissipation, this.currentDensityDissipation());
		this.blit(this.dye.write);
		this.dye.swap();
	}

	private advectScalar(dt: number): void {
		const pair = this.pairThermalAdvection;
		this.pairThermalAdvection = false;
		if (!this.scalar) return;
		if (pair && this.canUseThermalMrtNow()) {
			this.advectThermalPair(dt);
			return;
		}
		if (thermalFields(this.config.FLOW).length || this.config.FLOW?.visualization?.emission) {
			this.advectThermalScalar(dt);
			return;
		}
		const gl = this.gl;
		this.advectionProgram.bind();
		gl.uniform1f(this.advectionProgram.uniforms.uHeightCeiling, 0);
		this.bindInlineMaskUniforms(this.advectionProgram.uniforms, 2, 3);
		gl.uniform1f(this.advectionProgram.uniforms.uMultiplicative, 0.0);
		this.bindStickyMask();
		gl.uniform1i(this.advectionProgram.uniforms.uStickyMask, 7);
		gl.uniform1f(this.advectionProgram.uniforms.uStickyStrength, 0.0);
		gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		if (!this.ext.supportLinearFiltering) {
			gl.uniform2f(this.advectionProgram.uniforms.dyeTexelSize, this.scalar.texelSizeX, this.scalar.texelSizeY);
		}
		gl.uniform1i(this.advectionProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1i(this.advectionProgram.uniforms.uSource, this.scalar.read.attach(1));
		gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
		const dissipation = this.scalarDissipationVector();
		gl.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector, 1.0);
		gl.uniform4f(
			this.advectionProgram.uniforms.dissipationVector,
			dissipation.r,
			dissipation.g,
			dissipation.b,
			this.currentDensityDissipation()
		);
		gl.uniform1f(this.advectionProgram.uniforms.dissipation, this.currentDensityDissipation());
		this.blit(this.scalar.write);
		this.scalar.swap();
	}

	private thermalChannelVector(value: (field: FlowScalarField) => number): [number, number, number, number] {
		const out: [number, number, number, number] = [0, 0, 0, 0];
		for (const field of thermalFields(this.config.FLOW)) out[flowScalarChannel(field.name, this.config.FLOW?.scalarFields)] = value(field);
		return out;
	}

	private advectThermalScalar(dt: number, scalar = this.scalar!): void {
		const salt = scalar === this.dye;
		const gl = this.gl;
		const p = this.thermalAdvectionProgram;
		p.bind();
		this.bindInlineMaskUniforms(p.uniforms, 2, 3);
		this.bindSolidMaskUniforms(p.uniforms, 4, 5);
		gl.uniform2f(p.uniforms.uSolidMaskSize, this.solidMaskW || 1, this.solidMaskH || 1);
		// Conservative clearance SDF on unit 7: when -sdf(vUv) exceeds the trace +
		// donor stencil reach, every forward/reverse segment and bilinear donor is
		// guaranteed fluid without running 15 per-fragment mask-grid DDA raymarches.
		const clearanceSdf =
			this.containerSdf &&
			this.config.CONTAINER_SHAPE?.type === 'svgPath' &&
			!this.config.OPEN_BOUNDARY &&
			!this.obstructionMaskTexture &&
			this.containerSdf.width === this.solidMaskW &&
			this.containerSdf.height === this.solidMaskH
				? this.containerSdf
				: null;
		gl.activeTexture(gl.TEXTURE7);
		gl.bindTexture(gl.TEXTURE_2D, clearanceSdf?.texture ?? this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uClearanceSdf, 7);
		gl.uniform1f(p.uniforms.uHasClearanceSdf, clearanceSdf ? 1.0 : 0.0);
		gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1i(p.uniforms.uSource, scalar.read.attach(1));
		gl.uniform2f(p.uniforms.texelSize, scalar.texelSizeX, scalar.texelSizeY);
		gl.uniform2f(p.uniforms.uVelocityTexel, this.velocity.texelSizeX, this.velocity.texelSizeY);
		const channels: [number, number, number, number] = salt ? [1, 1, 1, 0] : this.thermalChannelVector(() => 1);
		const emission = this.config.FLOW?.visualization?.emission;
		if (emission && !salt) channels[flowScalarChannel(emission.scalar, this.config.FLOW?.scalarFields)] = 1;
		gl.uniform4f(p.uniforms.uThermalChannels, ...channels);
		gl.uniform1f(p.uniforms.uHeightCeiling, salt ? S.DYE_HEIGHT_CEILING : 0);
		const decay = this.currentDensityDissipation();
		const dissipation = salt ? { r: decay, g: decay, b: decay } : this.scalarDissipationVector();
		gl.uniform4f(p.uniforms.dissipationVector, dissipation.r, dissipation.g, dissipation.b, this.currentDensityDissipation());
		gl.uniform4f(p.uniforms.uOpenEdges, ...this.flowOpenEdges());
		gl.uniform1f(p.uniforms.dt, dt);
		gl.uniform1f(p.uniforms.uCorrection, 0);
		gl.activeTexture(gl.TEXTURE6);
		gl.bindTexture(gl.TEXTURE_2D, this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uPhiHat, 6);
		if (this.scalarAdvected) {
			// Forward RHS stays immutable for the reverse estimate and limiter.
			gl.uniform4f(p.uniforms.dissipationVector, 0, 0, 0, 0);
			this.blit(this.scalarAdvected);
			gl.uniform1i(p.uniforms.uPhiHat, this.scalarAdvected.attach(6));
			gl.uniform1f(p.uniforms.uCorrection, 1);
			gl.uniform4f(p.uniforms.dissipationVector, dissipation.r, dissipation.g, dissipation.b, this.currentDensityDissipation());
		}
		this.blit(scalar.write);
		scalar.swap();
	}

	/** Draw fullscreen quad into two WebGL2 MRT color attachments simultaneously. */
	private blitMrt(att0: FBO, att1: FBO): void {
		const gl2 = this.gl as WebGL2RenderingContext;
		const fbo = (this.thermalMrtFbo ??= gl2.createFramebuffer());
		gl2.bindFramebuffer(gl2.FRAMEBUFFER, fbo);
		gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT0, gl2.TEXTURE_2D, att0.texture, 0);
		gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT1, gl2.TEXTURE_2D, att1.texture, 0);
		gl2.drawBuffers([gl2.COLOR_ATTACHMENT0, gl2.COLOR_ATTACHMENT1]);
		gl2.viewport(0, 0, att0.width, att0.height);
		gl2.drawElements(gl2.TRIANGLES, 6, gl2.UNSIGNED_SHORT, 0);
		gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT0, gl2.TEXTURE_2D, null, 0);
		gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT1, gl2.TEXTURE_2D, null, 0);
		gl2.bindFramebuffer(gl2.FRAMEBUFFER, null);
	}

	/** Advect concentration dye and thermal scalar together in one WebGL2 MRT pass pair. */
	private canUseThermalMrtNow(): boolean {
		return (
			canUseThermalMrt(this.ext, this.config) &&
			this.thermalAdvectionMrtProgram != null &&
			this.scalar != null &&
			this.dye.width === this.scalar.width &&
			this.dye.height === this.scalar.height &&
			(!this.scalarAdvected || this.dyeAdvected != null)
		);
	}

	private advectThermalPair(dt: number): void {
		const scalar = this.scalar!;
		const gl = this.gl;
		const p = this.thermalAdvectionMrtProgram;
		p.bind();
		// Stay within WebGL1-guaranteed units 0..7:
		// 0=vel, 1=dye, 2=scalar, 3=dyePhiHat, 4=scalarPhiHat, 5=solidMask, 6=clearanceSdf, 7=containerMask.
		// Obstructions are excluded by canUseThermalMrt(), so uObstructionMask (unit 5)
		// is never sampled; unit 5 is immediately bound to uSolidMask below.
		this.bindInlineMaskUniforms(p.uniforms, 7, 5);
		const hasSolid = !!this.solidMaskTexture && !!this.solidNeighborTexture;
		gl.uniform1f(p.uniforms.uHasSolidMask, hasSolid ? 1.0 : 0.0);
		gl.activeTexture(gl.TEXTURE5);
		gl.bindTexture(gl.TEXTURE_2D, hasSolid ? this.solidMaskTexture : this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uSolidMask, 5);
		gl.uniform2f(p.uniforms.uSolidMaskSize, this.solidMaskW || 1, this.solidMaskH || 1);
		const clearanceSdf =
			this.containerSdf &&
			this.config.CONTAINER_SHAPE?.type === 'svgPath' &&
			!this.config.OPEN_BOUNDARY &&
			!this.obstructionMaskTexture &&
			this.containerSdf.width === this.solidMaskW &&
			this.containerSdf.height === this.solidMaskH
				? this.containerSdf
				: null;
		gl.activeTexture(gl.TEXTURE6);
		gl.bindTexture(gl.TEXTURE_2D, clearanceSdf?.texture ?? this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uClearanceSdf, 6);
		gl.uniform1f(p.uniforms.uHasClearanceSdf, clearanceSdf ? 1.0 : 0.0);

		gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
		gl.uniform1i(p.uniforms.uDye, this.dye.read.attach(1));
		gl.uniform1i(p.uniforms.uScalar, scalar.read.attach(2));
		gl.uniform2f(p.uniforms.texelSize, this.dye.texelSizeX, this.dye.texelSizeY);
		gl.uniform2f(p.uniforms.uVelocityTexel, this.velocity.texelSizeX, this.velocity.texelSizeY);

		const scalarChannels = this.thermalChannelVector(() => 1);
		const emission = this.config.FLOW?.visualization?.emission;
		if (emission) scalarChannels[flowScalarChannel(emission.scalar, this.config.FLOW?.scalarFields)] = 1;
		gl.uniform4f(p.uniforms.uDyeChannels, 1, 1, 1, 0);
		gl.uniform4f(p.uniforms.uScalarChannels, ...scalarChannels);
		gl.uniform1f(p.uniforms.uDyeHeightCeiling, S.DYE_HEIGHT_CEILING);

		const decay = this.currentDensityDissipation();
		const sDiss = this.scalarDissipationVector();
		gl.uniform4f(p.uniforms.uOpenEdges, ...this.flowOpenEdges());
		gl.uniform1f(p.uniforms.dt, dt);
		gl.uniform1f(p.uniforms.uCorrection, 0);
		gl.activeTexture(gl.TEXTURE3);
		gl.bindTexture(gl.TEXTURE_2D, this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uDyePhiHat, 3);
		gl.activeTexture(gl.TEXTURE4);
		gl.bindTexture(gl.TEXTURE_2D, this.stickyFallbackTexture);
		gl.uniform1i(p.uniforms.uScalarPhiHat, 4);

		if (this.scalarAdvected && this.dyeAdvected) {
			gl.uniform4f(p.uniforms.uDyeDissipation, 0, 0, 0, 0);
			gl.uniform4f(p.uniforms.uScalarDissipation, 0, 0, 0, 0);
			this.blitMrt(this.dyeAdvected, this.scalarAdvected);
			gl.uniform1i(p.uniforms.uDyePhiHat, this.dyeAdvected.attach(3));
			gl.uniform1i(p.uniforms.uScalarPhiHat, this.scalarAdvected.attach(4));
			gl.uniform1f(p.uniforms.uCorrection, 1);
		}
		gl.uniform4f(p.uniforms.uDyeDissipation, decay, decay, decay, decay);
		gl.uniform4f(p.uniforms.uScalarDissipation, sDiss.r, sDiss.g, sDiss.b, decay);
		this.blitMrt(this.dye.write, scalar.write);
		this.dye.swap();
		scalar.swap();
	}

	private applyScalarTransport(dt: number): void {
		const scalar = this.scalar;
		if (!scalar) return;
		const fields = thermalFields(this.config.FLOW);
		const gl = this.gl;
		const iterations = Math.max(0, ...fields.filter((field) => (field.diffusivity ?? 0) > 0).map((field) => field.diffusionIterations ?? 40));
		if (iterations > 0) {
			const alpha = this.thermalChannelVector((field) => viscosityAlpha(field.diffusivity ?? 0, dt, scalar.width, scalar.height));
			const isothermal = this.thermalChannelVector((field) => field.wall === 'isothermal' ? 1 : 0);
			const channel = alpha.findIndex((value) => value > 0);
			const narrow = this.scalarDiffusion && this.scalarDiffusionRhs && alpha.filter((value) => value > 0).length === 1;
			const rhs = narrow ? this.scalarDiffusionRhs! : this.requireOptionalFBO(this.scalarRhs, 'thermal RHS');
			const target = narrow ? this.scalarDiffusion! : scalar;
			const selector: [number, number, number, number] = [0, 0, 0, 0];
			if (narrow) {
				selector[channel] = 1;
				const extract = this.scalarDiffusionExtractProgram;
				extract.bind();
				gl.uniform1i(extract.uniforms.uSource, scalar.read.attach(0));
				gl.uniform4f(extract.uniforms.uChannel, ...selector);
			} else {
				this.thermalCopyProgram.bind();
				gl.uniform1i(this.thermalCopyProgram.uniforms.uTexture, scalar.read.attach(0));
			}
			this.blit(rhs);
			const p = this.scalarDiffusionProgram;
			p.bind();
			gl.uniform1i(p.uniforms.uRhs, rhs.attach(1));
			gl.uniform2f(p.uniforms.texelSize, scalar.texelSizeX, scalar.texelSizeY);
			const solveAlpha: [number, number, number, number] = narrow ? [alpha[channel], 0, 0, 0] : alpha;
			const solveWall: [number, number, number, number] = narrow ? [isothermal[channel], 0, 0, 0] : isothermal;
			gl.uniform4f(p.uniforms.uAlpha, ...solveAlpha);
			gl.uniform4f(p.uniforms.uIsothermal, ...solveWall);
			gl.uniform4f(p.uniforms.uOpenEdges, ...this.flowOpenEdges());
			this.bindSolidMaskUniforms(p.uniforms, 2, 3);
			for (let i = 0; i < iterations; i++) {
				// The original initial guess is RHS; no extra scratch copy is needed.
				gl.uniform1i(p.uniforms.uSource, (narrow && i === 0 ? rhs : target.read).attach(0));
				this.blit(target.write);
				target.swap();
			}
			if (narrow) {
				const merge = this.scalarDiffusionMergeProgram;
				merge.bind();
				gl.uniform1i(merge.uniforms.uSource, scalar.read.attach(0));
				gl.uniform1i(merge.uniforms.uDiffused, target.read.attach(1));
				gl.uniform4f(merge.uniforms.uChannel, ...selector);
				this.blit(scalar.write);
				scalar.swap();
			}
		}
		if (fields.some((field) => (field.radiativeCooling ?? 0) > 0)) {
			const p = this.scalarRadiationProgram;
			p.bind();
			gl.uniform1i(p.uniforms.uSource, scalar.read.attach(0));
			gl.uniform4f(p.uniforms.uCoolingDt, ...this.thermalChannelVector((field) => (field.radiativeCooling ?? 0) * dt));
			const ratios = this.thermalChannelVector((field) => field.temperatureRatio ?? 6).map((value) => value || 6) as [number, number, number, number];
			gl.uniform4f(p.uniforms.uTemperatureRatio, ...ratios);
			this.blit(scalar.write);
			scalar.swap();
		}
	}

	private prepareEmission(): void {
		if (!emissionActive(this.config)) return;
		const emission = this.config.FLOW!.visualization!.emission!;
		const target = this.requireOptionalFBO(this.emission, 'emission');
		const scalar = this.scalar!;
		const gl = this.gl;
		gl.disable(gl.BLEND);
		const p = this.emissionProgram;
		p.bind();
		gl.uniform1i(p.uniforms.uDye, this.dye.read.attach(0));
		gl.uniform1i(p.uniforms.uScalar, scalar.read.attach(1));
		const ch = flowScalarChannel(emission.scalar, this.config.FLOW?.scalarFields);
		gl.uniform3f(p.uniforms.uChannel, ch === 0 ? 1 : 0, ch === 1 ? 1 : 0, ch === 2 ? 1 : 0);
		gl.uniform1f(p.uniforms.uIntensity, emission.intensity);
		gl.uniform1f(p.uniforms.uExcitation, emission.excitation);
		gl.uniform1f(p.uniforms.uTemperatureRatio, this.flowScalarField(emission.scalar)?.temperatureRatio ?? 6);
		this.blit(target);
	}

	private flowOpenEdges(): [number, number, number, number] {
		const b = this.config.FLOW?.boundary;
		const fallback = this.config.OPEN_BOUNDARY ? 1 : 0;
		const edge = (kind: 'wall' | 'open' | undefined) => (kind === 'open' ? 1 : kind === 'wall' ? 0 : fallback);
		return [edge(b?.left), edge(b?.right), edge(b?.top), edge(b?.bottom)];
	}

	private flowVisualizationActive(): boolean {
		return this.flowVisualizationActiveFor(this.config);
	}

	private flowVisualizationActiveFor(config: ResolvedConfig): boolean {
		const colorBy = config.FLOW?.visualization?.colorBy;
		return !!colorBy && colorBy !== 'dye' && !config.REVEAL && !config.DISTORTION && !concentrationDyeActive(config);
	}

	private flowVisualizationMode(): number {
		const colorBy = this.config.FLOW?.visualization?.colorBy ?? 'dye';
		if (colorBy === 'speed') return 1;
		if (colorBy === 'pressure') return 2;
		if (colorBy === 'temperature' || colorBy === 'scalar') return 3;
		return 0;
	}

	private shouldSimulateDye(): boolean {
		return this.dyeMayContainContent;
	}

	private flowTransferKind(): number {
		const transfer = this.config.FLOW?.visualization?.transfer;
		if (transfer === 'water') return 1;
		if (transfer === 'ink') return 2;
		if (transfer === 'viridis') return 3;
		if (transfer === 'cfd') return 4;
		return 0;
	}

	private arrayUniform(
		uniforms: Record<string, WebGLUniformLocation | null>,
		name: string
	): WebGLUniformLocation | null {
		return uniforms[`${name}[0]`] ?? uniforms[name] ?? null;
	}

	private bindSolidMaskUniforms(
		uniforms: Record<string, WebGLUniformLocation | null>,
		unit: number,
		neighborUnit: number
	): void {
		const gl = this.gl;
		const has = !!this.solidMaskTexture && !!this.solidNeighborTexture;
		gl.uniform1f(uniforms.uHasSolidMask, has ? 1.0 : 0.0);
		// Samplers always point at their dedicated units with a real or 1×1
		// fallback texture bound. A sampler left at a stale unit can alias a
		// later render target — ANGLE flags that as a framebuffer feedback
		// loop even when the shader branch never samples it.
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, has ? this.solidMaskTexture : this.stickyFallbackTexture);
		gl.uniform1i(uniforms.uSolidMask, unit);
		// Programs without a uSolidNeighbors uniform (wall friction) get a
		// null location here, which WebGL silently ignores.
		gl.activeTexture(gl.TEXTURE0 + neighborUnit);
		gl.bindTexture(gl.TEXTURE_2D, has ? this.solidNeighborTexture : this.stickyFallbackTexture);
		gl.uniform1i(uniforms.uSolidNeighbors, neighborUnit);
	}

	/** Bind the optional MacCormack clearance field without aliasing a target. */
	private bindMacCormackClearanceUniforms(
		uniforms: Record<string, WebGLUniformLocation | null>,
		unit: number
	): void {
		const gl = this.gl;
		const has = !!this.solidClearanceTexture;
		gl.uniform1f(uniforms.uHasSolidClearance, has ? 1.0 : 0.0);
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, this.solidClearanceTexture ?? this.stickyFallbackTexture);
		gl.uniform1i(uniforms.uSolidClearance, unit);
	}

	/**
	 * Set the inline container/obstruction mask uniforms on a solver program
	 * (epic 0001 1a). Mirrors `applyMask()`'s shape/texture decisions exactly,
	 * including the svgPath-without-texture no-op; when masking is inactive
	 * only `uApplyInlineMask = 0` is written and the shader multiplies by 1.
	 */
	private bindInlineMaskUniforms(
		uniforms: Record<string, WebGLUniformLocation | null>,
		maskUnit: number,
		obstructionUnit: number
	): boolean {
		const gl = this.gl;
		const shape = this.config.OPEN_BOUNDARY ? null : this.config.CONTAINER_SHAPE;
		const hasObstruction = !!this.obstructionMaskTexture;
		const svgPathMissingTexture = shape?.type === 'svgPath' && !this.maskTexture;
		const active = (!!shape || hasObstruction) && !svgPathMissingTexture;
		gl.uniform1f(uniforms.uApplyInlineMask, active ? 1.0 : 0.0);

		// Both samplers always point at their dedicated units with a real or
		// 1×1 fallback texture bound. A sampler left at a stale unit can alias
		// a later render target — ANGLE flags that as a framebuffer feedback
		// loop even when the shader branch never samples it (e.g. unit 5 still
		// holding velocity.read from the speed-visualization display pass).
		const svgMask = active && shape?.type === 'svgPath' ? this.maskTexture : null;
		gl.activeTexture(gl.TEXTURE0 + maskUnit);
		gl.bindTexture(gl.TEXTURE_2D, svgMask ?? this.stickyFallbackTexture);
		gl.uniform1i(uniforms.uMaskTexture, maskUnit);
		gl.activeTexture(gl.TEXTURE0 + obstructionUnit);
		gl.bindTexture(gl.TEXTURE_2D, (active ? this.obstructionMaskTexture : null) ?? this.stickyFallbackTexture);
		gl.uniform1i(uniforms.uObstructionMask, obstructionUnit);
		if (!active) return false;

		gl.uniform1f(uniforms.uHasObstruction, hasObstruction ? 1.0 : 0.0);

		if (!shape) {
			// No container: no uShapeType branch matches, mask stays 1.0 and
			// only the obstruction subtraction acts.
			gl.uniform1i(uniforms.uShapeType, -1);
			return true;
		}

		if (shape.type === 'svgPath') {
			gl.uniform1i(uniforms.uShapeType, 4);
			return true;
		}

		gl.uniform1f(uniforms.uCx, shape.cx);
		gl.uniform1f(uniforms.uCy, shape.cy);
		const aspect = this.bufferWidth() / this.bufferHeight();
		if (shape.type === 'circle') {
			gl.uniform1i(uniforms.uShapeType, 0);
			gl.uniform1f(uniforms.uRadius, shape.radius);
			gl.uniform1f(uniforms.uAspect, aspect);
		} else if (shape.type === 'frame') {
			gl.uniform1i(uniforms.uShapeType, 1);
			gl.uniform1f(uniforms.uAspect, aspect);
			gl.uniform1f(uniforms.uHalfW, shape.halfW);
			gl.uniform1f(uniforms.uHalfH, shape.halfH);
			gl.uniform1f(uniforms.uInnerCornerRadius, shape.innerCornerRadius ?? 0);
			gl.uniform1f(uniforms.uOuterHalfW, shape.outerHalfW ?? 0.5);
			gl.uniform1f(uniforms.uOuterHalfH, shape.outerHalfH ?? 0.5);
			gl.uniform1f(uniforms.uOuterCornerRadius, shape.outerCornerRadius ?? 0);
		} else if (shape.type === 'roundedRect') {
			gl.uniform1i(uniforms.uShapeType, 2);
			gl.uniform1f(uniforms.uAspect, aspect);
			gl.uniform1f(uniforms.uHalfW, shape.halfW);
			gl.uniform1f(uniforms.uHalfH, shape.halfH);
			gl.uniform1f(uniforms.uInnerCornerRadius, shape.cornerRadius);
		} else if (shape.type === 'annulus') {
			gl.uniform1i(uniforms.uShapeType, 3);
			gl.uniform1f(uniforms.uRadius, shape.outerRadius);
			gl.uniform1f(uniforms.uInnerRadius, shape.innerRadius);
			gl.uniform1f(uniforms.uAspect, aspect);
		}
		return true;
	}

	private applyViscosity(dt: number): void {
		const iterations = this.config.VISCOSITY_ITERATIONS;
		if (this.config.VISCOSITY <= 0 || iterations <= 0) return;
		const gl = this.gl;

		this.copyProgram.bind();
		gl.uniform1i(this.copyProgram.uniforms.uTexture, this.velocity.read.attach(0));
		this.blit(this.velocitySource);

		const pairs = this.config.FLOW?.walls === 'no-slip' && this.velocity.width * this.velocity.height <= PAIRED_JACOBI_MAX_TEXELS ? Math.floor(iterations / 2) : 0;
		if (pairs > 0) {
			const p = this.viscosityJacobi2Program;
			p.bind();
			gl.uniform2f(p.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform1i(p.uniforms.uSource, this.velocitySource.attach(1));
			gl.uniform1f(p.uniforms.uAlpha, viscosityAlpha(this.config.VISCOSITY, dt, this.velocity.width, this.velocity.height));
			gl.uniform4f(p.uniforms.uOpenEdges, ...this.flowOpenEdges());
			this.bindSolidMaskUniforms(p.uniforms, 2, 3);
			const maskActive = this.bindInlineMaskUniforms(p.uniforms, 4, 5);
			// Only the outermost final iterate is cropped, never inner solves or earlier pairs.
			gl.uniform1f(p.uniforms.uApplyInlineMask, 0.0);
			for (let i = 0; i < pairs; i++) {
				if (i === pairs - 1 && pairs * 2 === iterations && maskActive) {
					gl.uniform1f(p.uniforms.uApplyInlineMask, 1.0);
				}
				gl.uniform1i(p.uniforms.uVelocity, this.velocity.read.attach(0));
				this.blit(this.velocity.write);
				this.velocity.swap();
			}
			if (pairs * 2 === iterations) return;
		}
		this.viscosityProgram.bind();
		gl.uniform1f(this.viscosityProgram.uniforms.uNoSlip, this.config.FLOW?.walls === 'no-slip' ? 1 : 0);
		gl.uniform4f(this.viscosityProgram.uniforms.uOpenEdges, ...this.flowOpenEdges());
		gl.uniform2f(this.viscosityProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		gl.uniform1i(this.viscosityProgram.uniforms.uSource, this.velocitySource.attach(1));
		this.bindSolidMaskUniforms(this.viscosityProgram.uniforms, 2, 3);
		gl.uniform1f(
			this.viscosityProgram.uniforms.uAlpha,
			viscosityAlpha(this.config.VISCOSITY, dt, this.velocity.width, this.velocity.height)
		);
		// Mask samplers bind up front so their units never alias the velocity
		// FBO mid-loop; the crop itself applies only on the final iteration —
		// equivalent to the old single applyMask blit after the loop.
		const maskActive = this.bindInlineMaskUniforms(this.viscosityProgram.uniforms, 4, 5);
		gl.uniform1f(this.viscosityProgram.uniforms.uApplyInlineMask, 0.0);
		for (let i = pairs * 2; i < iterations; i++) {
			if (i === iterations - 1 && maskActive) {
				gl.uniform1f(this.viscosityProgram.uniforms.uApplyInlineMask, 1.0);
			}
			gl.uniform1i(this.viscosityProgram.uniforms.uVelocity, this.velocity.read.attach(0));
			this.blit(this.velocity.write);
			this.velocity.swap();
		}
	}

	private applyWallFriction(dt = 1 / 60): void {
		if (this.config.WALL_FRICTION <= 0 || !this.solidMaskTexture) return;
		const gl = this.gl;
		this.wallFrictionProgram.bind();
		gl.uniform2f(this.wallFrictionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		gl.uniform1i(this.wallFrictionProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		this.bindSolidMaskUniforms(this.wallFrictionProgram.uniforms, 1, 2);
		gl.uniform1f(this.wallFrictionProgram.uniforms.uWallFriction, this.config.WALL_FRICTION);
		gl.uniform1f(this.wallFrictionProgram.uniforms.uWallFrictionWidth, this.config.WALL_FRICTION_WIDTH);
		gl.uniform1f(this.wallFrictionProgram.uniforms.dt, Number.isFinite(dt) ? dt : 1 / 60);
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private projectVelocity(dt = 1 / 60): void {
		const gl = this.gl;
		this.divergenceProgram.bind();
		gl.uniform2f(this.divergenceProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		gl.uniform1i(this.divergenceProgram.uniforms.uVelocity, this.velocity.read.attach(0));
		const edges = this.flowOpenEdges();
		gl.uniform4f(this.divergenceProgram.uniforms.uOpenEdges, edges[0], edges[1], edges[2], edges[3]);
		this.bindSolidMaskUniforms(this.divergenceProgram.uniforms, 2, 3);
		this.blit(this.divergence);

		const stepDt = Number.isFinite(dt) ? dt : 1 / 60;
		const dtScale = stepDt * 60;
		const basePressure = this.config.PRESSURE;
		const warmStart =
			stepDt <= 0
				? 1
				: Math.abs(dtScale - 1) < 1e-3
					? basePressure
					: basePressure > 0
						? Math.pow(basePressure, dtScale)
						: 0;

		const iterations = this.performancePressureIterations;
		if (iterations <= 0) {
			// Degenerate config: keep the old standalone warm-start decay so
			// stored pressure doesn't freeze at its last value forever.
			this.clearProgram.bind();
			gl.uniform1i(this.clearProgram.uniforms.uTexture, this.pressure.read.attach(0));
			gl.uniform1f(this.clearProgram.uniforms.value, warmStart);
			this.blit(this.pressure.write);
			this.pressure.swap();
		}

		// Jacobi runs as paired-iteration passes (two exact iterations per
		// blit — the loop is pass-count bound, see ADR-0038), plus one single
		// pass for an odd remainder. Warm start folds into the first inner
		// level: Jacobi reads the previous iterate only through neighbor
		// fetches, so scaling those by PRESSURE reproduces the old clear pass
		// without the extra blit.
		const stickyPressure = this.config.STICKY ? this.config.STICKY_PRESSURE : 0.0;
		// Paired passes win strongly up to ~330k texels while keeping margin for more fragment-bound GPUs.
		const usePairs = this.velocity.width * this.velocity.height <= PAIRED_JACOBI_MAX_TEXELS;
		const pairs = usePairs ? Math.floor(iterations / 2) : 0;
		const singles = iterations - pairs * 2;
		if (pairs > 0) {
			this.pressureJacobi2Program.bind();
			gl.uniform2f(this.pressureJacobi2Program.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform1i(this.pressureJacobi2Program.uniforms.uDivergence, this.divergence.attach(1));
			this.bindStickyMask();
			gl.uniform1i(this.pressureJacobi2Program.uniforms.uStickyMask, 7);
			this.bindSolidMaskUniforms(this.pressureJacobi2Program.uniforms, 2, 3);
			gl.uniform1f(this.pressureJacobi2Program.uniforms.uStickyPressure, stickyPressure);
			for (let k = 0; k < pairs; k++) {
				gl.uniform1f(this.pressureJacobi2Program.uniforms.uScaleInner, k === 0 ? warmStart : 1.0);
				gl.uniform1i(this.pressureJacobi2Program.uniforms.uPressure, this.pressure.read.attach(0));
				this.blit(this.pressure.write);
				this.pressure.swap();
			}
		}
		if (singles > 0) {
			this.pressureProgram.bind();
			gl.uniform2f(this.pressureProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform1i(this.pressureProgram.uniforms.uDivergence, this.divergence.attach(1));
			this.bindStickyMask();
			gl.uniform1i(this.pressureProgram.uniforms.uStickyMask, 7);
			this.bindSolidMaskUniforms(this.pressureProgram.uniforms, 2, 3);
			gl.uniform1f(this.pressureProgram.uniforms.uStickyPressure, stickyPressure);
			for (let i = 0; i < singles; i++) {
				gl.uniform1f(
					this.pressureProgram.uniforms.uPressureScale,
					pairs === 0 && i === 0 ? warmStart : 1.0
				);
				gl.uniform1i(this.pressureProgram.uniforms.uPressure, this.pressure.read.attach(0));
				this.blit(this.pressure.write);
				this.pressure.swap();
			}
		}
		this.gradientSubtractProgram.bind();
		gl.uniform2f(this.gradientSubtractProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
		gl.uniform1i(this.gradientSubtractProgram.uniforms.uPressure, this.pressure.read.attach(0));
		gl.uniform1i(this.gradientSubtractProgram.uniforms.uVelocity, this.velocity.read.attach(1));
		this.bindSolidMaskUniforms(this.gradientSubtractProgram.uniforms, 2, 3);
		this.bindInlineMaskUniforms(this.gradientSubtractProgram.uniforms, 4, 5);
		this.blit(this.velocity.write);
		this.velocity.swap();
	}

	private step(dt: number): void {
		// Disturbance follows executed solver time on RAF and deterministic paths alike.
		this.simTime += dt;
		this.lastStepDt = dt;
		if (!this.solverMayContainContent) {
			if (!flowCanDriveSolver(this.config.FLOW) && !(this.config.AMBIENT_DRIFT > 0)) {
				this.advanceTracers(dt);
				return;
			}
			this.solverMayContainContent = true;
		}
		if (this.fps) this.fps.s++;
		const gl = this.gl;
		gl.disable(gl.BLEND);
		const prescribedOnly = this.flowMode() === 'prescribed';

		if (this.config.FLOW?.prescribed && this.flowMode() !== 'live') {
			this.applyPrescribedFields();
			if (this.shouldMaskPhysics()) this.applyMask(this.velocity);
		}

		this.applyFlowSources(dt, !prescribedOnly);
		if (!prescribedOnly) this.applyFlowForces(dt);
		if (!prescribedOnly && this.config.AMBIENT_DRIFT > 0) this.applyAmbientDrift(dt);
		if (!prescribedOnly) this.applyFlowOutlets(['velocity'], dt);

		if (prescribedOnly) {
			this.advanceTracers(dt);
			const simulateDye = this.shouldSimulateDye();
			// Container/obstruction masking is folded into the advection
			// shader itself (epic 0001 1a) — no separate applyMask blits.
			if (simulateDye) {
				if (this.canUseThermalMrtNow()) this.pairThermalAdvection = true;
				else this.advectDye(dt);
			}
			this.advectScalar(dt);
			this.applyScalarTransport(dt);
			this.applyFlowOutlets(simulateDye ? ['dye', 'scalar'] : ['scalar'], dt);
			return;
		}

		if (this.config.CURL > 0) {
			this.curlProgram.bind();
			gl.uniform2f(this.curlProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform1i(this.curlProgram.uniforms.uVelocity, this.velocity.read.attach(0));
			this.blit(this.curlFBO);
			this.vorticityProgram.bind();
			gl.uniform2f(this.vorticityProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
			gl.uniform1i(this.vorticityProgram.uniforms.uVelocity, this.velocity.read.attach(0));
			gl.uniform1i(this.vorticityProgram.uniforms.uCurl, this.curlFBO.attach(1));
			gl.uniform1f(
				this.vorticityProgram.uniforms.curl,
				curlScale(this.config.CURL, this.velocity.width, this.velocity.height)
			);
			gl.uniform1f(this.vorticityProgram.uniforms.dt, dt);
			gl.uniform1f(this.vorticityProgram.uniforms.uAdaptiveMix, this.config.VORTICITY_ADAPTIVE);
			gl.uniform1f(
				this.vorticityProgram.uniforms.uVorticityScale,
				vorticityNormalizationScale(this.velocity.width, this.velocity.height)
			);
			this.bindSolidMaskUniforms(this.vorticityProgram.uniforms, 2, 3);
			this.blit(this.velocity.write);
			this.velocity.swap();
		}

		// Container/obstruction masking is folded into the advection,
		// viscosity (final iteration), and gradient-subtract shaders
		// (epic 0001 1a) — the old per-stage applyMask blits are gone.
		this.advectVelocity(dt);
		this.applyViscosity(dt);
		this.applyWallFriction(dt);
		this.projectVelocity(dt);
		this.advanceTracers(dt);

		const simulateDye = this.shouldSimulateDye();
		if (simulateDye) {
			if (this.canUseThermalMrtNow()) this.pairThermalAdvection = true;
			else this.advectDye(dt);
		}
		this.advectScalar(dt);
		this.applyScalarTransport(dt);
		this.applyFlowOutlets(simulateDye ? ['dye', 'scalar'] : ['scalar'], dt);
	}

	private renderProfiled(target: FBO | null): void {
		this.withGl(() => {
			this.renderProfiledInner(target);
			if (target === null) this.present();
		});
	}

	private renderProfiledInner(target: FBO | null): void {
		const gl = this.gl;
		this.prepareEmission();
		const light = this.emission ?? this.dye.read;
		const hasDyeContent = this.shouldSimulateDye();
		if (this.config.BLOOM && hasDyeContent && !absorptionActive(this.config)) {
			const bloom = this.requireOptionalFBO(this.bloom, 'bloom');
			this.profileGroup('bloom', () => this.applyBloom(light, bloom));
		}
		if (this.config.SUNRAYS && hasDyeContent && !absorptionActive(this.config)) {
			const sunrays = this.requireOptionalFBO(this.sunrays, 'sunrays');
			const sunraysTemp = this.requireOptionalFBO(this.sunraysTemp, 'sunrays temporary');
			this.profileGroup('sunrays', () => {
				this.applySunrays(light, sunraysTemp, sunrays);
				this.blur(sunrays, sunraysTemp, 1);
			});
		}

		if (this.config.DISTORTION || this.config.REVEAL) {
			gl.disable(gl.BLEND);
			this.profileGroup('display', () => this.drawDisplay(target));
			return;
		}

		const useGlass = this.config.GLASS && this.config.CONTAINER_SHAPE && this.sceneFBO;
		const displayTarget = useGlass ? this.sceneFBO! : target;
		gl.disable(gl.BLEND);
		if (this.config.TRANSPARENT) this.clearRenderTarget(displayTarget, 0, 0, 0, 0);
		this.profileGroup('display', () =>
			this.drawDisplay(displayTarget, this.config.TRANSPARENT ? null : this.normalizedBackColor)
		);
		if (useGlass) this.profileGroup('glass', () => this.drawGlass(target));
	}

	/** Render, then present to the visible canvas when drawing to the screen. */
	private renderCore(target: FBO | null): void {
		this.withGl(() => {
			this.renderCoreInner(target);
			if (target === null) this.present();
		});
	}

	private renderCoreInner(target: FBO | null): void {
		const gl = this.gl;
		this.prepareEmission();
		const light = this.emission ?? this.dye.read;

		const hasDyeContent = this.shouldSimulateDye();
		if (this.config.BLOOM && hasDyeContent && !absorptionActive(this.config)) {
			this.applyBloom(light, this.requireOptionalFBO(this.bloom, 'bloom'));
		}
		if (this.config.SUNRAYS && hasDyeContent && !absorptionActive(this.config)) {
			const sunrays = this.requireOptionalFBO(this.sunrays, 'sunrays');
			const sunraysTemp = this.requireOptionalFBO(this.sunraysTemp, 'sunrays temporary');
			this.applySunrays(light, sunraysTemp, sunrays);
			this.blur(sunrays, sunraysTemp, 1);
		}

		// Distortion mode: image distorted by velocity, no background, no glass
		if (this.config.DISTORTION) {
			gl.disable(gl.BLEND);
			this.drawDisplay(target);
			return;
		}

		// Reveal mode: premultiplied alpha output, no background, no glass
		if (this.config.REVEAL) {
			gl.disable(gl.BLEND);
			this.drawDisplay(target);
			return;
		}

		// When glass is active, route the scene through sceneFBO first
		const useGlass = this.config.GLASS && this.config.CONTAINER_SHAPE && this.sceneFBO;
		const displayTarget = useGlass ? this.sceneFBO! : target;

		gl.disable(gl.BLEND);
		if (this.config.TRANSPARENT) {
			// Clear to transparent so the canvas composites cleanly with
			// whatever is behind it in the DOM stacking context.
			this.clearRenderTarget(displayTarget, 0, 0, 0, 0);
		}
		this.drawDisplay(displayTarget, this.config.TRANSPARENT ? null : this.normalizedBackColor);

		if (useGlass) {
			this.drawGlass(target);
		}
	}

	private clearRenderTarget(target: FBO | null, r: number, g: number, b: number, a: number): void {
		const gl = this.gl;
		if (target == null) {
			const w = this.bufferWidth();
			const h = this.bufferHeight();
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, w, h);
			if (this.host) {
				gl.enable(gl.SCISSOR_TEST);
				gl.scissor(0, 0, w, h);
				gl.clearColor(r, g, b, a);
				gl.clear(gl.COLOR_BUFFER_BIT);
				gl.disable(gl.SCISSOR_TEST);
				return;
			}
		} else {
			gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
			gl.viewport(0, 0, target.width, target.height);
		}
		gl.clearColor(r, g, b, a);
		gl.clear(gl.COLOR_BUFFER_BIT);
	}

	private requireOptionalFBO(target: FBO | null, owner: string): FBO {
		if (!target) throw new Error(`svelte-fluid: ${owner} framebuffer invariant violated`);
		return target;
	}

	private drawDisplay(target: FBO | null, backgroundColor: RGB | null = null): void {
		const original = this.displayMaterial;
		try {
			if (this.tracers && absorptionActive(this.config)) {
				const o = this.config.FLOW!.tracers!, a = this.config.FLOW!.visualization!.absorption!;
				this.tracers.accumulate(this.velocity.read, o, a.absorbance, this.solidMaskTexture ?? this.stickyFallbackTexture!, [this.solidMaskW || 1, this.solidMaskH || 1], !!this.solidMaskTexture);
				const variant = this.prepareTracerDisplay(this.config);
				if (this.tracerDisplayMaterial && variant !== undefined) {
					this.displayMaterial = this.tracerDisplayMaterial;
					this.displayMaterial.activatePrepared(variant);
					this.displayMaterial.bind();
					this.gl.uniform1i(this.displayMaterial.uniforms.uTracerDepth, this.tracers.depth.attach(5));
					this.gl.uniform1f(this.displayMaterial.uniforms.uTracersEnabled, 1);
				}
			}
			this.drawDisplayInner(target, backgroundColor);
		} finally { this.displayMaterial = original; }
	}

	private drawDisplayInner(target: FBO | null, backgroundColor: RGB | null = null): void {
		const gl = this.gl;
		const width = target == null ? this.bufferWidth() : target.width;
		const height = target == null ? this.bufferHeight() : target.height;

		this.displayMaterial.bind();
		gl.uniform2f(this.displayMaterial.uniforms.texelSize, 1.0 / width, 1.0 / height);
		const clipBg =
			!backgroundColor &&
			this.config.TRANSPARENT &&
			this.config.CLIP_BACK_COLOR &&
			(this.config.CONTAINER_SHAPE != null || (this.config.OBSTRUCTIONS?.length ?? 0) > 0);
		const initialBgActive =
			Boolean(backgroundColor) &&
			this.normalizedInitialBackColor !== null &&
			this.config.INITIAL_BACK_COLOR_DURATION > 0 &&
			this.simTime < this.config.INITIAL_BACK_COLOR_DURATION;
		gl.uniform1f(
			this.displayMaterial.uniforms.uCompositeBackground,
			initialBgActive ? 3.0 : backgroundColor ? 1.0 : clipBg ? 2.0 : 0.0
		);
		const bg = this.effectiveBackColor(backgroundColor ?? (clipBg ? this.normalizedBackColor : null));
		gl.uniform3f(this.displayMaterial.uniforms.uBackColor, bg.r, bg.g, bg.b);
		// Only the backdrop follows the fade timer. Dye can stay overexposed
		// indefinitely after decay locks, so let the shader weight tint by brightness.
		const tint = backgroundColor ? this.normalizedInitialBackColor : null;
		if (tint && (tint.r !== 1 || tint.g !== 1 || tint.b !== 1)) {
			gl.uniform4f(this.displayMaterial.uniforms.uOpeningTint, tint.r, tint.g, tint.b, 1);
		} else {
			// Shared display programs retain uniforms between engines.
			gl.uniform4f(this.displayMaterial.uniforms.uOpeningTint, 0, 0, 0, 0);
		}
		gl.uniform1i(this.displayMaterial.uniforms.uTexture, (this.emission ?? this.dye.read).attach(0));
		if (this.colorRampActive()) {
			const ramp = this.config.COLOR_RAMP!;
			const count = Math.min(8, ramp.length);
			const buf = this.colorRampBuffer;
			buf.fill(0);
			for (let i = 0; i < count; i++) {
				buf[3 * i] = ramp[i].r;
				buf[3 * i + 1] = ramp[i].g;
				buf[3 * i + 2] = ramp[i].b;
			}
			gl.uniform3fv(this.arrayUniform(this.displayMaterial.uniforms, 'uColorRamp'), buf);
			gl.uniform1i(this.displayMaterial.uniforms.uColorRampCount, count);
			gl.uniform2f(
				this.displayMaterial.uniforms.uColorRampRange,
				this.config.COLOR_RAMP_RANGE[0],
				this.config.COLOR_RAMP_RANGE[1]
			);
		}
		if (absorptionActive(this.config)) {
			const absorption = this.config.FLOW!.visualization!.absorption!;
			const [a, b, c] = absorption.absorbance;
			gl.uniform3f(this.displayMaterial.uniforms.uAbsorbance0, a.r, a.g, a.b);
			gl.uniform3f(this.displayMaterial.uniforms.uAbsorbance1, b.r, b.g, b.b);
			gl.uniform3f(this.displayMaterial.uniforms.uAbsorbance2, c.r, c.g, c.b);
			const light = absorption.backlight ?? { r: 1, g: 1, b: 1 };
			gl.uniform3f(this.displayMaterial.uniforms.uBacklight, light.r, light.g, light.b);
		}
		gl.uniform1i(this.displayMaterial.uniforms.uHeightTexture, 0);
		gl.uniform2f(this.displayMaterial.uniforms.uHeightTexel, this.dye.texelSizeX, this.dye.texelSizeY);
		gl.uniform1f(this.displayMaterial.uniforms.uHeightAspect, this.canvas.width / this.canvas.height);
		gl.uniform1f(this.displayMaterial.uniforms.uSpecular, this.config.SPECULAR);
		gl.uniform1f(this.displayMaterial.uniforms.uRefraction, this.config.REFRACTION);
		const contrastRef = this.contrastRef(this.config);
		if (this.config.MIN_CONTRAST > 1 && contrastRef && !this.config.DISTORTION && !this.config.REVEAL) {
			if (this.contrastFloorFor !== this.config || this.contrastDevicePx !== width) {
				const ref = contrastRef;
				this.contrastFloorUniform = contrastFloorFor(this.config.MIN_CONTRAST, ref);
				this.contrastRefUniform = normalizeColor(ref);
				this.contrastOutlineUniform = outlineColorFor(this.config.MIN_CONTRAST, ref) ?? [0, 0, 0];
				const cssW = this.canvas.getBoundingClientRect().width;
				this.contrastOutlinePx = OUTLINE_CSS_PX * (cssW > 0 ? width / cssW : (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));
				this.contrastDevicePx = width;
				this.contrastFloorFor = this.config;
			}
			if (this.contrastOutlineFor(this.config)) {
				const o = this.contrastOutlineUniform;
				gl.uniform3f(this.displayMaterial.uniforms.uOutlineColor, o[0], o[1], o[2]);
				gl.uniform1f(this.displayMaterial.uniforms.uOutlinePx, this.contrastOutlinePx);
			} else {
				gl.uniform4f(this.displayMaterial.uniforms.uContrastFloor, ...this.contrastFloorUniform);
				gl.uniform3f(this.displayMaterial.uniforms.uContrastRef, this.contrastRefUniform.r, this.contrastRefUniform.g, this.contrastRefUniform.b);
			}
		}
		// Every output mode dithers its final 8-bit write (ADR-0081).
		gl.uniform1i(this.displayMaterial.uniforms.uDithering, this.ditheringTexture.attach(2));
		const ditherScale = getTextureScale(this.ditheringTexture, width, height);
		gl.uniform2f(this.displayMaterial.uniforms.ditherScale, ditherScale.x, ditherScale.y);
		if (this.config.BLOOM) {
			gl.uniform1i(this.displayMaterial.uniforms.uBloom, this.requireOptionalFBO(this.bloom, 'bloom').attach(1));
		}
		if (this.config.SUNRAYS) {
			gl.uniform1i(this.displayMaterial.uniforms.uSunrays, this.requireOptionalFBO(this.sunrays, 'sunrays').attach(3));
		}
		if (this.config.CONTAINER_SHAPE) {
			this.setContainerShapeUniforms(this.displayMaterial.uniforms, width, height, 4);
		}
		// Obstruction mask on unit 6. Guarded by !DISTORTION because unit 6 is
		// distortion's velocity sampler; obstruction presets never use distortion.
		// The OBSTRUCTION_MASK keyword gates the sampler in the shader.
		if (!this.config.DISTORTION && this.obstructionMaskTexture) {
			gl.activeTexture(gl.TEXTURE6);
			gl.bindTexture(gl.TEXTURE_2D, this.obstructionMaskTexture);
			gl.uniform1i(this.displayMaterial.uniforms.uObstructionMask, 6);
			if (this.config.OBSTRUCTION_COLOR) {
				const oc = normalizeColor(this.config.OBSTRUCTION_COLOR);
				gl.uniform3f(this.displayMaterial.uniforms.uObstructionFillColor, oc.r, oc.g, oc.b);
			}
		}
		// MASK_SDF variants read the distance fields instead of the coverage
		// masks, so they take over units 4/6 (keeps the WebGL1 0–7 budget).
		// The scale converts mask texels to target pixels; masks follow the
		// canvas aspect, so one factor per mask serves both axes (ADR-0084).
		if (this.containerSdf && this.config.CONTAINER_SHAPE?.type === 'svgPath') {
			gl.uniform1i(this.displayMaterial.uniforms.uContainerSdf, this.containerSdf.attach(4));
		}
		if (!this.config.DISTORTION && this.obstructionSdf) {
			gl.uniform1i(this.displayMaterial.uniforms.uObstructionSdf, this.obstructionSdf.attach(6));
		}
		gl.uniform2f(
			this.displayMaterial.uniforms.uSdfScale,
			this.containerSdf ? width / this.containerSdf.width : 1,
			this.obstructionSdf ? width / this.obstructionSdf.width : 1
		);
		if (this.flowVisualizationActive()) {
			const mode = this.flowVisualizationMode();
			const primary =
				mode === 1 ? this.velocity.read : mode === 2 ? this.pressure.read : this.scalar?.read ?? this.dye.read;
			gl.uniform1i(this.displayMaterial.uniforms.uFlowPrimary, primary.attach(5));
			gl.uniform1i(this.displayMaterial.uniforms.uFlowVelocity, this.velocity.read.attach(7));
			gl.uniform1i(this.displayMaterial.uniforms.uFlowVisMode, mode);
			gl.uniform1i(
				this.displayMaterial.uniforms.uFlowScalarChannel,
				flowScalarChannel(this.config.FLOW?.visualization?.scalar, this.config.FLOW?.scalarFields)
			);
			gl.uniform1i(this.displayMaterial.uniforms.uFlowTransfer, this.flowTransferKind());
			const glowBy = this.config.FLOW?.visualization?.glowBy;
			gl.uniform1i(this.displayMaterial.uniforms.uFlowGlowMode, glowBy === 'speed' ? 1 : glowBy === 'scalar' ? 2 : 0);
			const visualizationRange = this.config.FLOW?.visualization?.range;
			gl.uniform1i(this.displayMaterial.uniforms.uFlowUseRange, visualizationRange || mode === 3 ? 1 : 0);
			gl.uniform1f(
				this.displayMaterial.uniforms.uFlowScale,
				this.config.FLOW?.visualization?.scale ??
					(visualizationRange ? 1.0 : mode === 1 ? 0.002 : mode === 2 ? 1.0 : 1.0)
			);
			const field = this.flowScalarField(this.config.FLOW?.visualization?.scalar);
			const range = visualizationRange ?? field?.range ?? [0, 1];
			const color = field?.color ?? { r: 1, g: 1, b: 1 };
			gl.uniform2f(this.displayMaterial.uniforms.uFlowScalarRange, range[0], range[1]);
			gl.uniform3f(this.displayMaterial.uniforms.uFlowScalarColor, color.r, color.g, color.b);
		}
		if (this.config.DISTORTION) {
			gl.activeTexture(gl.TEXTURE5);
			gl.bindTexture(gl.TEXTURE_2D, this.distortionTexture);
			gl.uniform1i(this.displayMaterial.uniforms.uDistortionTexture, 5);
			gl.uniform1i(this.displayMaterial.uniforms.uVelocity, this.velocity.read.attach(6));
			gl.uniform1f(this.displayMaterial.uniforms.uDistortionPower, this.config.DISTORTION_POWER);
			gl.uniform1f(this.displayMaterial.uniforms.uImgRatio, this.distortionImgRatio);
			gl.uniform1f(this.displayMaterial.uniforms.uCanvasRatio, this.canvas.width / this.canvas.height);
			gl.uniform1f(this.displayMaterial.uniforms.uDistortionScale, this.config.DISTORTION_SCALE);
			gl.uniform1i(this.displayMaterial.uniforms.uDistortionFit, this.config.DISTORTION_FIT === 'cover' ? 0 : 1);
			gl.uniform2f(
				this.displayMaterial.uniforms.uBleed,
				this.config.DISTORTION_BLEED_X,
				this.config.DISTORTION_BLEED_Y
			);
			if (this.config.DISTORTION_FIELD !== 'velocity') this.bindDistortionField();
		} else if (this.config.REVEAL) {
			gl.uniform1f(this.displayMaterial.uniforms.uRevealSensitivity, this.config.REVEAL_SENSITIVITY);
			gl.uniform1f(this.displayMaterial.uniforms.uRevealCurve, this.config.REVEAL_CURVE);
			const cc = this.config.REVEAL_COVER_COLOR;
			gl.uniform3f(this.displayMaterial.uniforms.uRevealCoverColor, cc.r, cc.g, cc.b);
			const ac = this.config.REVEAL_ACCENT_COLOR;
			gl.uniform3f(this.displayMaterial.uniforms.uRevealAccentColor, ac.r, ac.g, ac.b);
			const fc = this.config.REVEAL_FRINGE_COLOR;
			gl.uniform3f(this.displayMaterial.uniforms.uRevealFringeColor, fc.r, fc.g, fc.b);
			if (this.config.REVEAL_COVER_IMAGE_URL) {
				const ready = this.revealCoverReady && this.revealCoverTexture != null;
				gl.activeTexture(gl.TEXTURE5);
				gl.bindTexture(gl.TEXTURE_2D, ready ? this.revealCoverTexture : this.stickyFallbackTexture);
				gl.uniform1i(this.displayMaterial.uniforms.uRevealCoverTexture, 5);
				gl.uniform1f(this.displayMaterial.uniforms.uHasRevealCoverImage, ready ? 1.0 : 0.0);
				gl.uniform1f(this.displayMaterial.uniforms.uRevealImgRatio, this.revealCoverImgRatio);
				gl.uniform1f(this.displayMaterial.uniforms.uRevealCanvasRatio, width / Math.max(height, 1));
				gl.uniform1f(this.displayMaterial.uniforms.uRevealCoverScale, this.config.REVEAL_COVER_SCALE);
				const fitCode =
					this.config.REVEAL_COVER_FIT === 'tile'
						? 2
						: this.config.REVEAL_COVER_FIT === 'contain'
							? 1
							: 0;
				gl.uniform1i(this.displayMaterial.uniforms.uRevealCoverFit, fitCode);
				gl.uniform1f(this.displayMaterial.uniforms.uRevealUseFringe, this.config.REVEAL_HAS_FRINGE_COLOR ? 1.0 : 0.0);
				gl.uniform1f(this.displayMaterial.uniforms.uRevealUseAccent, this.config.REVEAL_HAS_ACCENT_COLOR ? 1.0 : 0.0);
			}
		}
		this.blit(target);
		if (this.config.DISTORTION && this.config.DISTORTION_FIELD === 'acceleration') this.snapshotAccelVelocity();
	}

	/** Uniforms and aux texture (unit 7) for the acceleration and pressure warps. */
	private bindDistortionField(): void {
		const gl = this.gl;
		const u = this.displayMaterial.uniforms;
		const field = this.config.DISTORTION_FIELD;
		gl.uniform1f(u.uAccelSoftness, DISTORTION_SOFTNESS);
		gl.uniform1f(u.uDistortionGain, DISTORTION_GAIN[field]);
		if (field === 'pressure') {
			// The projection subtracts grad p once per step, so p / dt is the pressure acceleration.
			gl.uniform1i(u.uDistortionAux, this.pressure.read.attach(7));
			gl.uniform2f(u.uAccelTexel, this.pressure.texelSizeX, this.pressure.texelSizeY);
			gl.uniform1f(u.uAccelInvDt, 1 / Math.max(this.lastStepDt, 1e-6));
			return;
		}
		const prev = this.requireOptionalFBO(this.accelPrev, 'acceleration previous-velocity');
		// dt is solver time since the previous presented frame; 0 (a = 0) on the first frame
		// after (re)allocation and on redraws where the solver did not advance.
		const dt = this.accelValid ? this.simTime - this.accelSnapTime : 0;
		gl.uniform1i(u.uDistortionAux, prev.attach(7));
		gl.uniform1f(u.uAccelInvDt, dt > 1e-9 ? 1 / dt : 0);
	}

	/** Capture velocity for the next frame's Δv, only when solver time moved (or first/rewound). */
	private snapshotAccelVelocity(): void {
		const prev = this.accelPrev;
		if (!prev) return;
		const dt = this.simTime - this.accelSnapTime;
		if (this.accelValid && dt >= -1e-9 && dt <= 1e-9) return;
		const gl = this.gl;
		this.copyProgram.bind();
		gl.uniform1i(this.copyProgram.uniforms.uTexture, this.velocity.read.attach(0));
		this.blit(prev);
		this.accelSnapTime = this.simTime;
		this.accelValid = true;
	}

	/**
	 * Set container shape uniforms on a program. Shared by drawDisplay and drawGlass.
	 * `maskUnit` is the texture unit to bind the svgPath mask texture to.
	 */
	private setContainerShapeUniforms(
		uniforms: Record<string, WebGLUniformLocation | null>,
		width: number,
		height: number,
		maskUnit: number
	): void {
		const gl = this.gl;
		const s = this.config.CONTAINER_SHAPE;
		if (!s) return;

		if (s.type === 'svgPath') {
			gl.uniform1i(uniforms.uContainerShapeType, 4);
			if (this.maskTexture) {
				gl.activeTexture(gl.TEXTURE0 + maskUnit);
				gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
				gl.uniform1i(uniforms.uContainerMaskTexture, maskUnit);
			}
		} else {
			gl.uniform2f(uniforms.uContainerCenter, s.cx, s.cy);
			if (s.type === 'circle') {
				gl.uniform1i(uniforms.uContainerShapeType, 0);
				gl.uniform1f(uniforms.uContainerRadius, s.radius);
				gl.uniform1f(uniforms.uContainerAspect, width / height);
			} else if (s.type === 'frame') {
				gl.uniform1i(uniforms.uContainerShapeType, 1);
				gl.uniform1f(uniforms.uContainerAspect, width / height);
				gl.uniform1f(uniforms.uContainerHalfW, s.halfW);
				gl.uniform1f(uniforms.uContainerHalfH, s.halfH);
				gl.uniform1f(uniforms.uContainerInnerCornerRadius, s.innerCornerRadius ?? 0);
				gl.uniform1f(uniforms.uContainerOuterHalfW, s.outerHalfW ?? 0.5);
				gl.uniform1f(uniforms.uContainerOuterHalfH, s.outerHalfH ?? 0.5);
				gl.uniform1f(uniforms.uContainerOuterCornerRadius, s.outerCornerRadius ?? 0);
			} else if (s.type === 'roundedRect') {
				gl.uniform1i(uniforms.uContainerShapeType, 2);
				gl.uniform1f(uniforms.uContainerAspect, width / height);
				gl.uniform1f(uniforms.uContainerHalfW, s.halfW);
				gl.uniform1f(uniforms.uContainerHalfH, s.halfH);
				gl.uniform1f(uniforms.uContainerInnerCornerRadius, s.cornerRadius);
			} else if (s.type === 'annulus') {
				gl.uniform1i(uniforms.uContainerShapeType, 3);
				gl.uniform1f(uniforms.uContainerRadius, s.outerRadius);
				gl.uniform1f(uniforms.uContainerInnerRadius, s.innerRadius);
				gl.uniform1f(uniforms.uContainerAspect, width / height);
			}
		}
	}

	/** Glass post-processing: reads sceneFBO, applies refraction + specular, writes to target. */
	private drawGlass(target: FBO | null): void {
		const gl = this.gl;
		const width = target == null ? this.bufferWidth() : target.width;
		const height = target == null ? this.bufferHeight() : target.height;

		gl.disable(gl.BLEND);
		this.glassProgram.bind();

		gl.uniform1i(this.glassProgram.uniforms.uScene, this.sceneFBO!.attach(0));
		gl.uniform1i(this.glassProgram.uniforms.uHeightTexture, this.dye.read.attach(3));
		gl.uniform2f(this.glassProgram.uniforms.uHeightTexel, this.dye.texelSizeX, this.dye.texelSizeY);
		gl.uniform1f(this.glassProgram.uniforms.uHeightAspect, this.canvas.width / this.canvas.height);
		gl.uniform1f(this.glassProgram.uniforms.uRefraction, this.config.REFRACTION);
		gl.uniform1f(this.glassProgram.uniforms.uGlassThickness, this.config.GLASS_THICKNESS);
		gl.uniform1f(this.glassProgram.uniforms.uGlassRefraction, this.config.GLASS_REFRACTION);
		gl.uniform1f(this.glassProgram.uniforms.uGlassReflectivity, this.config.GLASS_REFLECTIVITY);
		gl.uniform1f(this.glassProgram.uniforms.uGlassChromatic, this.config.GLASS_CHROMATIC);
		gl.uniform1f(this.glassProgram.uniforms.uTransparent, this.config.TRANSPARENT ? 1.0 : 0.0);

		const pointer = this.pointers[0];
		gl.uniform2f(this.glassProgram.uniforms.uLightScreenPos, pointer.texcoordX, pointer.texcoordY);

		// Container shape uniforms — mask texture on unit 1 (unit 0 = sceneFBO)
		this.setContainerShapeUniforms(this.glassProgram.uniforms, width, height, 1);

		// Dedicated sampler even without an SDF: stale units can alias a render target.
		const sdf = this.config.CONTAINER_SHAPE?.type === 'svgPath' ? this.containerSdf : null;
		gl.activeTexture(gl.TEXTURE4);
		gl.bindTexture(gl.TEXTURE_2D, sdf?.texture ?? this.stickyFallbackTexture);
		gl.uniform1i(this.glassProgram.uniforms.uGlassSdf, 4);
		gl.uniform1f(this.glassProgram.uniforms.uGlassHasSdf, sdf ? 1 : 0);
		gl.uniform2f(this.glassProgram.uniforms.uGlassSdfTexel, sdf ? 1 / sdf.width : 1, sdf ? 1 / sdf.height : 1);
		gl.uniform1f(this.glassProgram.uniforms.uGlassMaskHeight, sdf?.height ?? 1);
		gl.uniform1f(this.glassProgram.uniforms.uGlassPixelWidth, sdf ? sdf.height / height : 1);

		// Obstruction mask on unit 2 (free in the glass pass): cut out a clean hole.
		const hasObstruction = !!this.obstructionMaskTexture;
		gl.uniform1f(this.glassProgram.uniforms.uHasObstruction, hasObstruction ? 1.0 : 0.0);
		if (hasObstruction) {
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, this.obstructionMaskTexture);
			gl.uniform1i(this.glassProgram.uniforms.uObstructionMask, 2);
		}

		this.blit(target);
	}

	private applyBloom(source: FBO, destination: FBO): void {
		if (this.bloomFramebuffers.length < 2) return;

		const gl = this.gl;
		let last = destination;

		gl.disable(gl.BLEND);
		this.bloomPrefilterProgram.bind();
		const knee = this.config.BLOOM_THRESHOLD * this.config.BLOOM_SOFT_KNEE + 0.0001;
		const curve0 = this.config.BLOOM_THRESHOLD - knee;
		const curve1 = knee * 2;
		const curve2 = 0.25 / knee;
		gl.uniform3f(this.bloomPrefilterProgram.uniforms.curve, curve0, curve1, curve2);
		gl.uniform1f(this.bloomPrefilterProgram.uniforms.threshold, this.config.BLOOM_THRESHOLD);
		gl.uniform1i(this.bloomPrefilterProgram.uniforms.uTexture, source.attach(0));
		this.blit(last);

		this.bloomBlurProgram.bind();
		for (let i = 0; i < this.bloomFramebuffers.length; i++) {
			const dest = this.bloomFramebuffers[i];
			gl.uniform2f(this.bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
			gl.uniform1f(this.bloomBlurProgram.uniforms.uKaris, i === 0 ? 1 : 0);
			gl.uniform1i(this.bloomBlurProgram.uniforms.uTexture, last.attach(0));
			this.blit(dest);
			last = dest;
		}

		gl.uniform1f(this.bloomBlurProgram.uniforms.uKaris, 0);
		gl.blendFunc(gl.ONE, gl.ONE);
		gl.enable(gl.BLEND);

		for (let i = this.bloomFramebuffers.length - 2; i >= 0; i--) {
			const baseTex = this.bloomFramebuffers[i];
			gl.uniform2f(this.bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
			gl.uniform1i(this.bloomBlurProgram.uniforms.uTexture, last.attach(0));
			gl.viewport(0, 0, baseTex.width, baseTex.height);
			this.blit(baseTex);
			last = baseTex;
		}

		gl.disable(gl.BLEND);
		this.bloomFinalProgram.bind();
		gl.uniform2f(this.bloomFinalProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
		gl.uniform1i(this.bloomFinalProgram.uniforms.uTexture, last.attach(0));
		gl.uniform1f(this.bloomFinalProgram.uniforms.intensity, this.config.BLOOM_INTENSITY);
		this.blit(destination);
	}

	private applySunrays(source: FBO, mask: FBO, destination: FBO): void {
		const gl = this.gl;
		gl.disable(gl.BLEND);
		this.sunraysMaskProgram.bind();
		gl.uniform1i(this.sunraysMaskProgram.uniforms.uTexture, source.attach(0));
		this.blit(mask);

		this.sunraysProgram.bind();
		gl.uniform1f(this.sunraysProgram.uniforms.weight, this.config.SUNRAYS_WEIGHT);
		gl.uniform1i(this.sunraysProgram.uniforms.uTexture, mask.attach(0));
		this.blit(destination);
	}

	private blur(target: FBO, temp: FBO, iterations: number): void {
		const gl = this.gl;
		this.blurProgram.bind();
		for (let i = 0; i < iterations; i++) {
			gl.uniform2f(this.blurProgram.uniforms.texelSize, target.texelSizeX, 0.0);
			gl.uniform1i(this.blurProgram.uniforms.uTexture, target.attach(0));
			this.blit(temp);

			gl.uniform2f(this.blurProgram.uniforms.texelSize, 0.0, target.texelSizeY);
			gl.uniform1i(this.blurProgram.uniforms.uTexture, temp.attach(0));
			this.blit(target);
		}
	}

	private splatPointerBatch(
		target: DoubleFBO,
		count: number,
		color: RGB,
		radius: number,
		stickyAmplify: number,
		dose: number,
		blend: number,
		velocityMode: boolean
	): void {
		const gl = this.gl;
		const p = this.pointerSplatProgram;
		p.bind();
		this.bindStickyMask();
		gl.uniform1i(p.uniforms.uStickyMask, 7);
		gl.uniform1f(p.uniforms.uStickyAmplify, stickyAmplify);
		const aspect = this.canvas.width / Math.max(1, this.canvas.height);
		const corrR = correctRadius(radius, aspect);
		gl.uniform1f(p.uniforms.aspectRatio, aspect);
		gl.uniform1i(p.uniforms.uCount, count);
		gl.uniform4fv(this.arrayUniform(p.uniforms, 'uSeg'), this.pointerSegBuf);
		gl.uniform2fv(this.arrayUniform(p.uniforms, 'uVel'), this.pointerVelBuf);
		gl.uniform3f(p.uniforms.color, color.r, color.g, color.b);
		gl.uniform1f(p.uniforms.uDose, dose);
		gl.uniform1f(p.uniforms.uBlend, blend);
		gl.uniform1f(p.uniforms.radius, corrR);
		gl.uniform1i(p.uniforms.uTarget, target.read.attach(0));
		gl.uniform1f(p.uniforms.uMode, velocityMode ? 1.0 : 0.0);
		this.blit(target.write);
		target.swap();
	}

	private splatPointer(pointer: Pointer, dt: number): void {
		const n = pointer.sampleCount;
		pointer.sampleCount = 0;
		if (n <= 0 || this.disposed || this.contextLost || this.failed) return;
		const s = pointer.samples;
		const stirOnly =
			this.config.POINTER_MODE === 'stir' || (this.config.POINTER_MODE === 'hybrid' && !pointer.pressed);
		const rawRadius = stirOnly ? (this.config.STIR_RADIUS ?? this.config.SPLAT_RADIUS) : this.config.SPLAT_RADIUS;
		const normalizedRadius = rawRadius / 100.0;
		if (!Number.isFinite(normalizedRadius) || normalizedRadius <= 0) return;

		const force =
			(stirOnly ? (this.config.STIR_FORCE ?? this.config.SPLAT_FORCE) : this.config.SPLAT_FORCE) *
			pointer.pressureScale;
		const aspect = this.canvas.width / Math.max(1, this.canvas.height);
		const simW = this.velocity.width;
		const simH = this.velocity.height;
		const plan = computePointerStickPlan(s, n, dt, aspect, simW, simH, rawRadius, force);
		const injectVelocity = plan.frameBlend > 0 && plan.targetSpeed > 0;
		if (stirOnly && !injectVelocity) return;

		this.wake();
		this.cancelSettleProbe();
		this.solverMayContainContent = true;

		const stickyAmp = this.config.STICKY ? this.config.STICKY_AMPLIFY : 0;
		const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
		const texelDelta = { x: 0, y: 0 };
		const validDye =
			!stirOnly &&
			Number.isFinite(pointer.color.r) &&
			Number.isFinite(pointer.color.g) &&
			Number.isFinite(pointer.color.b);

		if (!this.pointerSplatProgram && !this.pointerSplatFailed) {
			try {
				this.withGl(() => {
					this.ensureOptionalProgram('pointerSplat');
				});
			} catch {
				// Fall back to sequential splatShader passes if batched shader cannot link (e.g. tight uniform cap).
				this.pointerSplatFailed = true;
			}
		}

		if (this.pointerSplatProgram) {
			const segs = this.pointerSegBuf;
			const vels = this.pointerVelBuf;
			let count = 0;
			const limit = Math.min(n, POINTER_SPLAT_BATCH_SIZE);
			for (let i = 0; i < limit; i++) {
				const x = s[4 * i];
				const y = s[4 * i + 1];
				const dx = s[4 * i + 2];
				const dy = s[4 * i + 3];
				if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(dx) || !Number.isFinite(dy)) continue;
				const rawDx = safeAspect < 1 ? dx / safeAspect : dx;
				const rawDy = safeAspect > 1 ? dy * safeAspect : dy;
				const o4 = count * 4;
				segs[o4] = x - rawDx;
				segs[o4 + 1] = y - rawDy;
				segs[o4 + 2] = x;
				segs[o4 + 3] = y;
				const o2 = count * 2;
				if (injectVelocity) {
					pointerDeltaToSimTexels(dx, dy, safeAspect, simW, simH, texelDelta);
					const segLen = Math.hypot(texelDelta.x, texelDelta.y);
					if (segLen > 0) {
						const scale = plan.targetSpeed / segLen;
						vels[o2] = texelDelta.x * scale;
						vels[o2 + 1] = texelDelta.y * scale;
					} else {
						vels[o2] = 0;
						vels[o2 + 1] = 0;
					}
				} else {
					vels[o2] = 0;
					vels[o2 + 1] = 0;
				}
				count++;
			}
			if (count > 0) {
				this.withGl(() => {
					if (injectVelocity) {
						this.splatPointerBatch(
							this.velocity,
							count,
							pointer.color,
							normalizedRadius,
							0,
							0,
							plan.frameBlend,
							true
						);
					}
					if (validDye) {
						this.dyeMayContainContent = true;
						const paintMode = this.config.DYE_MIX_MODE === 'paint';
						// generateColor() scales vivid hues by 0.15 for additive accumulation;
						// normalize to display-strength pigment (~0.9) and relax exponentially in paint mode.
						const dyeColor = paintMode
							? { r: pointer.color.r * 6.0, g: pointer.color.g * 6.0, b: pointer.color.b * 6.0 }
							: pointer.color;
						const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(1 / 20, Math.max(1 / 240, dt)) : DEFAULT_POINTER_DT;
						const dyeBlend = paintMode ? 1 - Math.exp(-36 * safeDt) : 0;
						this.splatPointerBatch(
							this.dye,
							count,
							dyeColor,
							normalizedRadius,
							stickyAmp,
							S.DYE_SPLAT_DOSE,
							dyeBlend,
							false
						);
					}
				});
			}
			this.invalidateRender();
			return;
		}

		// Fallback if pointerSplatProgram is unavailable.
		const paintMode = this.config.DYE_MIX_MODE === 'paint';
		const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(1 / 20, Math.max(1 / 240, dt)) : DEFAULT_POINTER_DT;
		const dyeBlend = paintMode ? 1 - Math.exp((-36 * safeDt) / Math.max(1, n)) : 0;
		const color =
			!stirOnly
				? paintMode
					? { r: pointer.color.r * 6.0, g: pointer.color.g * 6.0, b: pointer.color.b * 6.0 }
					: n > 1
						? { r: pointer.color.r / n, g: pointer.color.g / n, b: pointer.color.b / n }
						: pointer.color
				: pointer.color;
		const dose = S.DYE_SPLAT_DOSE / n;
		const velColor: RGB = { r: 0, g: 0, b: 0 };
		this.withGl(() => {
			for (let i = 0; i < n; i++) {
				const x = s[4 * i];
				const y = s[4 * i + 1];
				if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
				if (injectVelocity) {
					const dx = s[4 * i + 2];
					const dy = s[4 * i + 3];
					if (Number.isFinite(dx) && Number.isFinite(dy)) {
						pointerDeltaToSimTexels(dx, dy, safeAspect, simW, simH, texelDelta);
						const segLen = Math.hypot(texelDelta.x, texelDelta.y);
						if (segLen > 0) {
							const scale = plan.targetSpeed / segLen;
							velColor.r = texelDelta.x * scale;
							velColor.g = texelDelta.y * scale;
							this.splatTo(this.velocity, x, y, velColor, normalizedRadius, 0, 0, plan.blend);
						}
					}
				}
				if (validDye) {
					this.dyeMayContainContent = true;
					this.splatTo(this.dye, x, y, color, normalizedRadius, stickyAmp, dose, dyeBlend);
				}
			}
		});
		this.invalidateRender();
	}

	/** Build a MaskContext for CPU-side mask sampling, or undefined if N/A. */
	private getMaskCtx(): MaskContext | undefined {
		if (!this.maskData) return undefined;
		return { data: this.maskData, width: this.maskW, height: this.maskH };
	}

	/** Check whether UV lies outside the container, using Path2D when the GPU mask skipped CPU readback. */
	private isOutsideContainer(
		shape: ContainerShape,
		uvX: number,
		uvY: number,
		aspect: number,
		mc?: MaskContext
	): boolean {
		if (shape.type === 'svgPath' && !mc && this.maskPathProbe && this.maskCanvasCtx) {
			return !this.maskCanvasCtx.isPointInPath(
				this.maskPathProbe.path,
				uvX * this.maskPathProbe.width,
				(1 - uvY) * this.maskPathProbe.height,
				this.maskPathProbe.fillRule
			);
		}
		return containerMask(shape, uvX, uvY, aspect, mc) < 0.5;
	}

	/** Build a MaskContext for CPU-side obstruction sampling, or undefined if N/A. */
	private getObstructionCtx(): MaskContext | undefined {
		if (!this.obstructionMaskData) return undefined;
		return {
			data: this.obstructionMaskData,
			width: this.obstructionMaskW,
			height: this.obstructionMaskH
		};
	}

	private hdrMultiplier(): number {
		const shape = this.config.CONTAINER_SHAPE;
		if (!shape) return 10.0;
		// Radii are height-normalized, so circular areas in UV space must be
		// divided by the aspect ratio to account for the non-square UV domain.
		const aspect = this.bufferWidth() / this.bufferHeight();
		// Approximate area fraction of the container vs full canvas
		let areaFraction = 1.0;
		if (shape.type === 'circle') {
			areaFraction = (Math.PI * shape.radius * shape.radius) / aspect;
		} else if (shape.type === 'frame') {
			const outerArea = 2 * (shape.outerHalfW ?? 0.5) * (2 * (shape.outerHalfH ?? 0.5));
			const innerArea = 2 * shape.halfW * (2 * shape.halfH);
			areaFraction = Math.max(0, outerArea - innerArea);
		} else if (shape.type === 'roundedRect') {
			areaFraction = 2 * shape.halfW * (2 * shape.halfH);
		} else if (shape.type === 'annulus') {
			areaFraction = (Math.PI * Math.max(0, shape.outerRadius ** 2 - shape.innerRadius ** 2)) / aspect;
		} else if (shape.type === 'svgPath') {
			areaFraction = this.maskAreaFractionCache;
		}
		// Scale the 10x base by area fraction, clamped to reasonable range
		return Math.max(3.0, 10.0 * Math.sqrt(areaFraction));
	}

	private multipleSplats(amount: number, opening = false): void {
		const hdr = this.hdrMultiplier();
		const shape = this.config.CONTAINER_SHAPE;
		const aspect = this.bufferWidth() / this.bufferHeight();
		const radiusOverride = opening && this.config.INITIAL_SPLAT_RADIUS !== null ? this.config.INITIAL_SPLAT_RADIUS : undefined;
		const intensityOverride = opening && this.config.INITIAL_SPLAT_INTENSITY !== null ? this.config.INITIAL_SPLAT_INTENSITY : 1;
		// High-intensity Big Bang openings carry a small white-hot floor (sat 0.86 at intensity >= 5)
		// so every pixel clips cleanly to homogeneous pure white at t=0 while keeping a ~7:1 channel
		// ratio that blooms directly into vivid colored ribbons as dissipation cools below 1.0.
		const openingSaturation = intensityOverride > 1 ? 1 - 0.14 * Math.min(1, (intensityOverride - 1) / 4) : 1;
		const stratified = opening && this.config.INITIAL_SPLAT_DISTRIBUTION === 'stratified';
		// 2D plastic-constant R2 quasi-random sequence for even edge-to-edge coverage.
		const r2Ox = stratified ? this.rng() : 0;
		const r2Oy = stratified ? this.rng() : 0;
		// Reserve more placements for filling gaps when plumes are small.
		// The seed still controls all colors and velocities.
		const scatterCount = amount * Math.min(0.5, (radiusOverride ?? 2) / 4);
		const cover = !stratified && intensityOverride >= 5 && radiusOverride && amount >= 8 &&
			this.config.INITIAL_SPLAT_DENSITY !== null && !this.config.OBSTRUCTIONS
			? openingCoverage(aspect, radiusOverride, (x, y) =>
				!shape || !this.isOutsideContainer(shape, x, y, aspect, this.getMaskCtx()))
			: null;
		for (let i = 0; i < amount; i++) {
			let color: RGB;
			if (openingSaturation < 1) {
				const hue = this.rng();
				color = HSVtoRGB(hue, openingSaturation, 1.0);
				const scale = 0.15 * hdr * intensityOverride;
				color.r *= scale;
				color.g *= scale;
				color.b *= scale;
			} else {
				color = generateColor(this.rng);
				const scale = hdr * intensityOverride;
				color.r *= scale;
				color.g *= scale;
				color.b *= scale;
			}
			let x: number;
			let y: number;
			if (stratified) {
				// Anchor the 4 corners on open canvases so corners don't suffer 4x lower
				// quadrant density than the interior, then distribute the rest via R2.
				if (!shape && amount >= 8 && i < 4) {
					const cx = i % 2 === 0 ? 0.05 : 0.95;
					const cy = i < 2 ? 0.05 : 0.95;
					x = Math.max(0.01, Math.min(0.99, cx + (this.rng() - 0.5) * 0.06));
					y = Math.max(0.01, Math.min(0.99, cy + (this.rng() - 0.5) * 0.06));
				} else {
					const idx = !shape && amount >= 8 ? i - 3 : i + 1;
					const u = (r2Ox + idx * 0.7548776662466927) % 1;
					const v = (r2Oy + idx * 0.5698402909980532) % 1;
					x = ((u + (this.rng() - 0.5) * 0.06) % 1 + 1) % 1;
					y = ((v + (this.rng() - 0.5) * 0.06) % 1 + 1) % 1;
				}
			} else {
				x = this.rng();
				y = this.rng();
				const gap = i >= scatterCount ? cover?.gap() : null;
				if (gap) {
					x = gap.x;
					y = gap.y;
				}
			}
			if (shape || this.config.OBSTRUCTIONS) {
				const mc = this.getMaskCtx();
				const octx = this.getObstructionCtx();
				const rejected = (xx: number, yy: number) =>
					(shape ? this.isOutsideContainer(shape, xx, yy, aspect, mc) : false) || obstructionMask(xx, yy, octx) >= 0.5;
				// Opening splats run once, so afford more tries than per-frame auto
				// splats: 10 dropped the only splat for ~4% of seeds in small shapes.
				let attempts = 64;
				while (attempts > 0 && rejected(x, y)) {
					x = this.rng();
					y = this.rng();
					attempts--;
				}
				if (attempts === 0) continue;
			}
			cover?.add(x, y, Math.min(color.r, color.g, color.b));
			let dx = 1000 * (this.rng() - 0.5);
			let dy = 1000 * (this.rng() - 0.5);
			// Preserve direction and seeded RNG consumption, including the
			// exact-zero draw. Ordinary bursts retain their original distribution.
			if (opening && this.config.INITIAL_SPLAT_INTENSITY !== null) {
				const speed = Math.hypot(dx, dy);
				if (speed < 200) {
					dx = speed ? (200 * dx) / speed : 200;
					dy = speed ? (200 * dy) / speed : 0;
				}
			}
			this.splatWithDose(x, y, dx, dy, color, S.DYE_SPLAT_DOSE, radiusOverride);
		}
	}

	private initialRandomSplatCount(): number {
		if (this.config.INITIAL_SPLAT_DENSITY !== null && this.config.INITIAL_SPLAT_DENSITY > 0) {
			const aspect = Math.max(0.25, this.bufferWidth() / Math.max(1, this.bufferHeight()));
			// correctRadius already stretches landscape splat area proportionally to aspect,
			// so landscape coverage is invariant at scale = 1; only portrait scales down.
			const scale = aspect < 1 ? Math.max(0.5, aspect) : 1;
			return Math.max(4, Math.min(MAX_INITIAL_SPLATS, Math.round(this.config.INITIAL_SPLAT_DENSITY * scale)));
		}
		const lo = this.config.INITIAL_SPLAT_MIN;
		const hi = this.config.INITIAL_SPLAT_MAX;
		if (lo === hi) return lo;
		return Math.floor(this.rng() * (hi - lo + 1)) + lo;
	}

	/* ---------------------------------------------------------------------- */
	/*                              Pointer events                            */
	/* ---------------------------------------------------------------------- */

	private installedPointerTarget: EventTarget | null = null;
	private installedTouchAction: string | null = null;
	private pointerSlots = new PointerSlots();
	private capturedPointers = new Set<number>();
	private hoverDwellState: 'idle' | 'armed' | 'trailing' = 'idle';
	private hoverDwellAnchorX = 0;
	private hoverDwellAnchorY = 0;
	private hoverDwellPointerId = 0;
	private hoverDwellTimer: ReturnType<typeof setTimeout> | null = null;
	private hoverDwellPulseTimer: ReturnType<typeof setInterval> | null = null;
	private hoverTrailTimer: ReturnType<typeof setTimeout> | null = null;
	private hoverTrailUntil = 0;

	private installPointerListeners(): void {
		if (this.pointerListenersInstalled) return;
		const useWindow = this.config.POINTER_TARGET === 'window';
		const target: EventTarget = useWindow ? window : this.canvas;
		this.installedPointerTarget = target;

		target.addEventListener('pointerdown', this.onPointerDown as EventListener);
		target.addEventListener('pointermove', this.onPointerMove as EventListener);
		if (!useWindow) {
			this.canvas.addEventListener('pointerleave', this.onPointerLeave as EventListener);
			this.canvas.addEventListener('lostpointercapture', this.onLostPointerCapture as EventListener);
		} else if (typeof document !== 'undefined') {
			document.documentElement.addEventListener('pointerleave', this.onDocumentPointerLeave);
		}
		// Window-level so a release or focus loss outside the canvas still ends the stroke.
		window.addEventListener('pointerup', this.onPointerUp as EventListener);
		window.addEventListener('pointercancel', this.onPointerUp as EventListener);
		window.addEventListener('blur', this.onWindowBlur);
		// ADR 0083: only a canvas that owns drags blocks touch scrolling.
		if (!useWindow && this.canvas.style) {
			this.installedTouchAction = this.canvas.style.touchAction;
			this.canvas.style.touchAction = 'none';
		}
		this.pointerListenersInstalled = true;
	}

	private removePointerListeners(): void {
		this.clearHoverDwell();
		if (!this.pointerListenersInstalled) return;
		const target = this.installedPointerTarget ?? this.canvas;

		target.removeEventListener('pointerdown', this.onPointerDown as EventListener);
		target.removeEventListener('pointermove', this.onPointerMove as EventListener);
		this.canvas.removeEventListener('pointerleave', this.onPointerLeave as EventListener);
		this.canvas.removeEventListener('lostpointercapture', this.onLostPointerCapture as EventListener);
		if (typeof document !== 'undefined') {
			document.documentElement.removeEventListener('pointerleave', this.onDocumentPointerLeave);
		}
		window.removeEventListener('pointerup', this.onPointerUp as EventListener);
		window.removeEventListener('pointercancel', this.onPointerUp as EventListener);
		window.removeEventListener('blur', this.onWindowBlur);
		if (this.installedTouchAction !== null) {
			this.canvas.style.touchAction = this.installedTouchAction;
			this.installedTouchAction = null;
		}
		for (const id of this.capturedPointers) {
			try {
				this.canvas.releasePointerCapture(id);
			} catch {
				// Already released.
			}
		}
		this.capturedPointers.clear();
		this.pointerSlots.clear();
		// Drain in-flight state so a half-press can't keep splatting.
		for (const p of this.pointers) {
			p.down = false;
			p.pressed = false;
			p.moved = false;
			p.sampleCount = 0;
		}
		this.installedPointerTarget = null;
		this.pointerListenersInstalled = false;
	}

	private getCanvasOffset(clientX: number, clientY: number, rectOverride?: DOMRect): { x: number; y: number } {
		const rect = rectOverride ?? this.canvas.getBoundingClientRect();
		const sx = rect.width > 0 ? this.canvas.width / rect.width : 1;
		const sy = rect.height > 0 ? this.canvas.height / rect.height : 1;
		return {
			x: Math.floor((clientX - rect.left) * sx),
			y: Math.floor((clientY - rect.top) * sy)
		};
	}

	/** Backbuffer position, clamped near the canvas; null for non-finite input. */
	private pointerCanvasPos(clientX: number, clientY: number, rect?: DOMRect): { x: number; y: number } | null {
		const { x, y } = this.getCanvasOffset(clientX, clientY, rect);
		const cx = clampToCanvas(x, this.canvas.width);
		const cy = clampToCanvas(y, this.canvas.height);
		return cx === null || cy === null ? null : { x: cx, y: cy };
	}

	private pointerFor(slot: number): Pointer {
		while (this.pointers.length <= slot) this.pointers.push(createPointer());
		return this.pointers[slot];
	}

	private clearPressedPointers(): void {
		this.clearHoverDwell();
		this.capturedPointers.clear();
		this.pointerSlots.clear();
		for (const p of this.pointers) {
			p.down = false;
			p.pressed = false;
		}
	}

	private clearHoverPointer(): void {
		this.clearHoverDwell();
		const pointer = this.pointers[0];
		if (pointer && !pointer.pressed) {
			updatePointerUpData(pointer);
		}
	}

	private clearHoverDwell(): void {
		if (this.hoverDwellTimer !== null) {
			clearTimeout(this.hoverDwellTimer);
			this.hoverDwellTimer = null;
		}
		if (this.hoverDwellPulseTimer !== null) {
			clearInterval(this.hoverDwellPulseTimer);
			this.hoverDwellPulseTimer = null;
		}
		if (this.hoverTrailTimer !== null) {
			clearTimeout(this.hoverTrailTimer);
			this.hoverTrailTimer = null;
		}
		this.hoverDwellState = 'idle';
		this.hoverTrailUntil = 0;
	}

	private scheduleHoverDwell(clientX: number, clientY: number, pointerId: number): void {
		const delaySec = this.config.HOVER_DWELL_DELAY;
		if (this.hoverDwellTimer !== null) {
			clearTimeout(this.hoverDwellTimer);
			this.hoverDwellTimer = null;
		}
		if (!(delaySec && delaySec > 0) || this.config.SPLAT_ON_HOVER || !this.config.POINTER_INPUT) {
			return;
		}
		this.hoverDwellAnchorX = clientX;
		this.hoverDwellAnchorY = clientY;
		this.hoverDwellPointerId = pointerId;
		this.hoverDwellTimer = setTimeout(() => {
			this.hoverDwellTimer = null;
			this.activateHoverDwell();
		}, delaySec * 1000);
	}

	private emitAmbientPointerBloom(uvX: number, uvY: number, isClick: boolean): void {
		if (this.disposed || this.contextLost || this.failed || this.config.PAUSED) return;
		const stirOnly =
			this.config.POINTER_MODE === 'stir' || (this.config.POINTER_MODE === 'hybrid' && !isClick);
		const rawRadius = stirOnly ? (this.config.STIR_RADIUS ?? this.config.SPLAT_RADIUS) : this.config.SPLAT_RADIUS;
		const angle = this.rng() * Math.PI * 2;
		const speed = isClick ? 120 : 95;
		const dx = Math.cos(angle) * speed;
		const dy = Math.sin(angle) * speed;
		if (stirOnly) {
			this.stir(uvX, uvY, dx, dy, rawRadius);
			return;
		}
		const base = generateColor(this.rng);
		const paintMode = this.config.DYE_MIX_MODE === 'paint';
		const scale = paintMode ? 6.0 : isClick ? 2.2 : 1.6;
		const color: RGB = { r: base.r * scale, g: base.g * scale, b: base.b * scale };
		this.splatWithDose(uvX, uvY, dx, dy, color, S.DYE_SPLAT_DOSE, rawRadius, paintMode ? 0.7 : 0);
	}

	private activateHoverDwell(): void {
		if (
			this.disposed ||
			this.contextLost ||
			this.failed ||
			this.config.PAUSED ||
			!this.config.POINTER_INPUT ||
			this.config.SPLAT_ON_HOVER ||
			!(this.config.HOVER_DWELL_DELAY && this.config.HOVER_DWELL_DELAY > 0) ||
			this.hasPressedPointer()
		) {
			return;
		}
		const rect = this.canvas.getBoundingClientRect();
		if (
			this.hoverDwellAnchorX < rect.left ||
			this.hoverDwellAnchorX > rect.right ||
			this.hoverDwellAnchorY < rect.top ||
			this.hoverDwellAnchorY > rect.bottom
		) {
			return;
		}
		const pos = this.pointerCanvasPos(this.hoverDwellAnchorX, this.hoverDwellAnchorY, rect);
		if (!pos) return;
		this.hoverDwellState = 'armed';
		this.wake();
		const pointer = this.pointers[0];
		if (pointer && !pointer.pressed) {
			seedHoverPointer(
				pointer,
				this.hoverDwellPointerId,
				pos.x,
				pos.y,
				this.canvas.width,
				this.canvas.height,
				generateColor(this.rng)
			);
		}
		const uvX = pos.x / Math.max(1, this.canvas.width);
		const uvY = 1.0 - pos.y / Math.max(1, this.canvas.height);
		this.emitAmbientPointerBloom(uvX, uvY, false);
		if (this.hoverDwellPulseTimer !== null) clearInterval(this.hoverDwellPulseTimer);
		this.hoverDwellPulseTimer = setInterval(() => {
			if (this.hoverDwellState !== 'armed' || this.disposed || this.contextLost || this.failed || this.config.PAUSED) {
				if (this.hoverDwellPulseTimer !== null) {
					clearInterval(this.hoverDwellPulseTimer);
					this.hoverDwellPulseTimer = null;
				}
				return;
			}
			this.emitAmbientPointerBloom(uvX, uvY, false);
		}, 650);
	}

	private endHoverDwellTrail(): void {
		if (this.hoverTrailTimer !== null) {
			clearTimeout(this.hoverTrailTimer);
			this.hoverTrailTimer = null;
		}
		if (this.hoverDwellPulseTimer !== null) {
			clearInterval(this.hoverDwellPulseTimer);
			this.hoverDwellPulseTimer = null;
		}
		this.hoverDwellState = 'idle';
		this.hoverTrailUntil = 0;
		const pointer = this.pointers[0];
		if (pointer && !pointer.pressed && !this.config.SPLAT_ON_HOVER) {
			updatePointerUpData(pointer);
		}
	}

	private isIgnoredWindowTarget(target: EventTarget | null): boolean {
		if (!target) return false;
		if (typeof HTMLCanvasElement !== 'undefined' && target instanceof HTMLCanvasElement && target !== this.canvas) {
			return true;
		}
		if (typeof (target as Element).closest !== 'function') return false;
		return Boolean((target as Element).closest('button, input, select, textarea, a, label, [data-fluid-ignore]'));
	}

	private handlePointerDown(e: PointerEvent): void {
		// Ignore secondary/context clicks so right-click menus never stick `pressed`.
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		if (this.config.POINTER_TARGET === 'window' && this.isIgnoredWindowTarget(e.target)) return;
		const slot = this.pointerSlots.slotFor(e.pointerId, e.pointerType, true);
		if (slot < 0) return;
		this.clearHoverDwell();
		this.wake();
		const pos = this.pointerCanvasPos(e.clientX, e.clientY);
		if (!pos) return;
		const { x, y } = pos;
		const pointer = this.pointerFor(slot);
		updatePointerDownData(pointer, e.pointerId, x, y, this.canvas.width, this.canvas.height, generateColor(this.rng));
		pointer.pressureScale = pressureScale(e.pointerType, e.pressure);
		if (this.config.SPLAT_ON_CLICK) {
			this.emitAmbientPointerBloom(pointer.texcoordX, pointer.texcoordY, true);
		}
		// Canvas target: keep the stroke alive after the pointer leaves the canvas.
		if (this.config.POINTER_TARGET !== 'window') {
			try {
				this.canvas.setPointerCapture(e.pointerId);
				this.capturedPointers.add(e.pointerId);
			} catch {
				// Unsupported or already-ended pointer; stroke just stops at the edge.
			}
		}
	}

	private handlePointerMove(e: PointerEvent): void {
		const slot = this.pointerSlots.slotFor(e.pointerId, e.pointerType, false);
		if (slot < 0) return;
		const pointer = this.pointers[slot];
		if (!pointer) return;
		// Self-heal stale pressed state when release happened outside the window/UI dialog.
		if (pointer.pressed && e.pointerType !== 'touch' && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
			pointer.pressed = false;
		}

		// Do not stir behind the controls or connect a stroke across the panel.
		if (!pointer.pressed && this.config.POINTER_TARGET === 'window' && this.config.SPLAT_ON_HOVER &&
			(e.target as Element | null)?.closest?.('[data-fluid-ignore]')) {
			updatePointerUpData(pointer);
			pointer.sampleCount = 0;
			pointer.moved = false;
			return;
		}
		let hoverAllowed = this.config.SPLAT_ON_HOVER;
		if (!pointer.pressed && !hoverAllowed) {
			const dwellDelay = this.config.HOVER_DWELL_DELAY;
			if (e.pointerType === 'touch' || !(dwellDelay && dwellDelay > 0)) {
				this.clearHoverDwell();
				if (pointer.down) updatePointerUpData(pointer);
				return;
			}
			if (this.config.POINTER_TARGET === 'window' && this.isIgnoredWindowTarget(e.target)) {
				this.clearHoverDwell();
				if (pointer.down) updatePointerUpData(pointer);
				return;
			}
			const HOVER_DWELL_JITTER_PX = 6;
			if (this.hoverDwellState === 'idle') {
				const movedFar =
					this.hoverDwellTimer === null ||
					Math.hypot(e.clientX - this.hoverDwellAnchorX, e.clientY - this.hoverDwellAnchorY) > HOVER_DWELL_JITTER_PX;
				if (movedFar) {
					this.scheduleHoverDwell(e.clientX, e.clientY, e.pointerId);
				}
				if (pointer.down) updatePointerUpData(pointer);
				return;
			}
			if (this.hoverDwellState === 'armed') {
				const dist = Math.hypot(e.clientX - this.hoverDwellAnchorX, e.clientY - this.hoverDwellAnchorY);
				if (dist <= HOVER_DWELL_JITTER_PX) return;
				// User started moving after dwell activation: stop stationary pulse and trail for hoverDwellDuration.
				if (this.hoverDwellPulseTimer !== null) {
					clearInterval(this.hoverDwellPulseTimer);
					this.hoverDwellPulseTimer = null;
				}
				const durMs = Math.max(0, this.config.HOVER_DWELL_DURATION * 1000);
				if (durMs <= 0) {
					this.endHoverDwellTrail();
					return;
				}
				this.hoverDwellState = 'trailing';
				this.hoverDwellAnchorX = e.clientX;
				this.hoverDwellAnchorY = e.clientY;
				this.hoverDwellPointerId = e.pointerId;
				this.hoverTrailUntil = performance.now() + durMs;
				if (this.hoverTrailTimer !== null) clearTimeout(this.hoverTrailTimer);
				this.hoverTrailTimer = setTimeout(() => {
					this.hoverTrailTimer = null;
					this.endHoverDwellTrail();
				}, durMs);
				hoverAllowed = true;
			} else if (this.hoverDwellState === 'trailing') {
				this.hoverDwellAnchorX = e.clientX;
				this.hoverDwellAnchorY = e.clientY;
				this.hoverDwellPointerId = e.pointerId;
				if (performance.now() >= this.hoverTrailUntil) {
					this.endHoverDwellTrail();
					return;
				}
				hoverAllowed = true;
			}
		}

		if (!pointer.down) {
			// Hover never applies to touch (slotFor only returns slot 0 for mouse/pen).
			if (!hoverAllowed || e.pointerType === 'touch') return;
			this.wake();
			const pos = this.pointerCanvasPos(e.clientX, e.clientY);
			if (!pos) return;
			const { x, y } = pos;
			// First hover move seeds position for deltas WITHOUT marking a button as pressed.
			seedHoverPointer(pointer, e.pointerId, x, y, this.canvas.width, this.canvas.height, generateColor(this.rng));
			return;
		}
		pointer.pressureScale = pointer.pressed ? pressureScale(e.pointerType, e.pressure) : 1;
		const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
		const events: readonly PointerEvent[] = coalesced.length
			? boundCoalesced(coalesced, MAX_COALESCED_PER_EVENT)
			: [e];
		const rect = this.canvas.getBoundingClientRect();
		for (const ev of events) {
			const pos = this.pointerCanvasPos(ev.clientX, ev.clientY, rect);
			if (!pos) continue;
			recordPointerMove(pointer, pos.x, pos.y, this.canvas.width, this.canvas.height);
		}
		// Wake a settled engine on subsequent hover/drag movement even when pointer.down stayed seeded.
		if (pointer.moved) this.wake();
	}

	private handlePointerUp(e: PointerEvent): void {
		const slot = this.pointerSlots.slotFor(e.pointerId, e.pointerType, false);
		this.pointerSlots.release(e.pointerId);
		this.capturedPointers.delete(e.pointerId);
		if (slot < 0) return;
		const pointer = this.pointers[slot];
		if (pointer) updatePointerUpData(pointer);
	}

	private handlePointerLeave(e: PointerEvent): void {
		// End the hover-splat stream and any pending dwell when the cursor leaves the canvas so
		// re-entering doesn't stretch a splat across the gap. A captured (pressed) stroke continues.
		if (e.pointerType === 'touch') return;
		if (this.capturedPointers.has(e.pointerId)) return;
		this.clearHoverDwell();
		if (!this.config.SPLAT_ON_HOVER) {
			const pointer = this.pointers[0];
			if (pointer && !pointer.pressed) updatePointerUpData(pointer);
			return;
		}
		const pointer = this.pointers[0];
		if (pointer) updatePointerUpData(pointer);
	}
}
