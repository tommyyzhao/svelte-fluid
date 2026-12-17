/*
 * svelte-fluid — preset config registry (INTERNAL)
 *
 * Single source of truth for every preset's pinned `<Fluid>` configuration.
 * Each preset component imports its own `*_CONFIG` const and spreads it, so
 * the data exists in exactly one place. The demo site reads `PRESETS` to drive
 * Show Code, View-in-Playground, and the generated agent docs
 * (`/llms.txt`, `/llms-full.txt`, `/SKILL.md`).
 *
 * This module is NOT re-exported from `src/lib/index.ts`: it adds no public
 * API surface and no semver commitment. See ADR-0040.
 *
 * Boundaries:
 * - Forwarded/sizing props (width/height/class/style/seed/lazy/pointerInput/
 *   splatOnHover/aria-label/backColor override) stay component-level.
 * - Runtime behavior that is not config (e.g. Toroidal's re-injection
 *   interval) stays in the component.
 */

import type { FluidProps } from '../Fluid.svelte';
import type { ContainerShape, FlowConfig, Obstruction, PresetSplat, RGB } from '../engine/types.js';

/** Coarse grouping for the docs site and agent docs. */
export type PresetCategory = 'classic' | 'container' | 'flow';

/**
 * The exact, serializable set of `<Fluid>` props a preset wrapper pins,
 * including its default `backColor`. A subset of {@link FluidProps}.
 */
export type PresetConfig = Partial<FluidProps>;

export interface PresetDefinition {
	/** Stable id; matches the exported component name (e.g. `Karman`). */
	id: string;
	/** Human-readable display name. */
	name: string;
	category: PresetCategory;
	/** One-line description for cards, docs, and agent docs. */
	blurb: string;
	/** Canonical pinned config — the props the wrapper passes to `<Fluid>`. */
	config: PresetConfig;
	/** Wrapper markup the preset renders around `<Fluid>`; the scaffold snippet reproduces it. */
	frame?: { aspect: number; wallColor: string };
}

// ----------------------------------------------------------------------------
// Classic stylistic presets
// ----------------------------------------------------------------------------

export const LAVA_LAMP_CONFIG: PresetConfig = {
	containerShape: { type: 'roundedRect', cx: 0.5, cy: 0.5, halfW: 0.495, halfH: 0.495, cornerRadius: 0.08 },
	glass: true,
	glassRefraction: 0.3,
	glassReflectivity: 0.08,
	glassChromatic: 0.1,
	curl: 5,
	densityDissipation: 0,
	initialDensityDissipation: 0.25,
	initialDensityDissipationDuration: 1.0,
	velocityDissipation: 0,
	pressure: 0.8,
	splatRadius: 0.22,
	initialSplatRadius: 0.75,
	splatForce: 1800,
	shading: true,
	colorful: false,
	bloom: false,
	sunrays: false,
	dyeResolution: 384,
	initialSplatCount: 0,
	backColor: { r: 222, g: 218, b: 215 },
	presetSplats: [
		{ x: 0.12, y: 0.06, dx: 8, dy: 180, color: { r: 1.7, g: 0.12, b: 0.08 } },
		{ x: 0.28, y: 0.1, dx: -5, dy: 160, color: { r: 1.8, g: 0.45, b: 0.08 } },
		{ x: 0.45, y: 0.04, dx: 12, dy: 210, color: { r: 1.7, g: 0.95, b: 0.18 } },
		{ x: 0.62, y: 0.12, dx: -8, dy: 180, color: { r: 1.8, g: 0.62, b: 0.12 } },
		{ x: 0.78, y: 0.06, dx: -15, dy: 200, color: { r: 1.7, g: 0.3, b: 0.22 } },
		{ x: 0.9, y: 0.1, dx: -10, dy: 170, color: { r: 1.6, g: 0.18, b: 0.4 } },
		{ x: 0.5, y: 0.18, dx: 4, dy: 140, color: { r: 1.7, g: 0.55, b: 0.05 } },
		{ x: 0.24, y: 0.16, dx: 10, dy: 150, color: { r: 1.5, g: 0.08, b: 0.18 } }
	]
};

export const PLASMA_CONFIG: PresetConfig = {
	curl: 40,
	densityDissipation: 0.12,
	initialDensityDissipation: 0.6,
	initialDensityDissipationDuration: 2.0,
	velocityDissipation: 0.08,
	pressure: 0.8,
	splatRadius: 0.22,
	initialSplatRadius: 0.35,
	splatForce: 2400,
	shading: true,
	colorful: true,
	colorUpdateSpeed: 8,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.6,
	bloomIntensity: 1.5,
	sunrays: true,
	sunraysWeight: 0.5,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 4, g: 2, b: 12 },
	presetSplats: [
		{ x: 0.5, y: 0.95, dx: 0, dy: -600, color: { r: 1.8, g: 0.05, b: 0.1 } },
		{ x: 0.83, y: 0.83, dx: -424, dy: -424, color: { r: 1.8, g: 0.7, b: 0.05 } },
		{ x: 0.95, y: 0.5, dx: -600, dy: 0, color: { r: 1.5, g: 1.5, b: 0.05 } },
		{ x: 0.83, y: 0.17, dx: -424, dy: 424, color: { r: 0.1, g: 1.8, b: 0.2 } },
		{ x: 0.5, y: 0.05, dx: 0, dy: 600, color: { r: 0.05, g: 1.5, b: 1.8 } },
		{ x: 0.17, y: 0.17, dx: 424, dy: 424, color: { r: 0.1, g: 0.15, b: 2.2 } },
		{ x: 0.05, y: 0.5, dx: 600, dy: 0, color: { r: 1.0, g: 0.05, b: 2.0 } },
		{ x: 0.17, y: 0.83, dx: 424, dy: -424, color: { r: 1.8, g: 0.05, b: 1.2 } }
	],
	autoSplatRate: 0.4,
	autoSplatCount: 4,
	autoSplatEvenX: false,
	autoSplatCenterY: 0.5
};

export const INK_IN_WATER_CONFIG: PresetConfig = {
	curl: 8,
	densityDissipation: 0.3,
	velocityDissipation: 0.15,
	pressure: 0.85,
	splatRadius: 0.12,
	splatForce: 1400,
	shading: true,
	colorful: false,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomIntensity: 0.6,
	bloomThreshold: 0.4,
	sunrays: false,
	dyeResolution: 512,
	autoSplatRate: 0.2,
	autoSplatColor: { r: 0.06, g: 0.07, b: 0.5 },
	autoSplatVelocityX: 0,
	autoSplatVelocityY: -180,
	autoSplatCenterY: 0.9,
	initialSplatCount: 0,
	backColor: { r: 6, g: 8, b: 20 },
	presetSplats: [
		{ x: 0.3, y: 0.9, dx: 15, dy: -180, color: { r: 0.08, g: 0.06, b: 0.55 } },
		{ x: 0.5, y: 0.94, dx: -10, dy: -220, color: { r: 0.04, g: 0.1, b: 0.5 } },
		{ x: 0.7, y: 0.88, dx: 12, dy: -200, color: { r: 0.12, g: 0.05, b: 0.45 } },
		{ x: 0.42, y: 0.85, dx: -8, dy: -160, color: { r: 0.03, g: 0.08, b: 0.48 } },
		{ x: 0.6, y: 0.92, dx: 5, dy: -190, color: { r: 0.06, g: 0.04, b: 0.52 } }
	]
};

export const FROZEN_SWIRL_CONFIG: PresetConfig = {
	containerShape: { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.49 },
	curl: 65,
	densityDissipation: 0,
	velocityDissipation: 1.5,
	dyeAdvection: 'maccormack',
	pressure: 0.92,
	splatRadius: 0.16,
	initialSplatRadius: 0.34,
	splatForce: 2400,
	shading: true,
	colorful: false,
	toneMapping: 'neutral',
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.55,
	bloomIntensity: 0.9,
	sunrays: false,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 4, g: 10, b: 28 },
	presetSplats: [
		{ x: 0.5, y: 0.78, dx: -1250, dy: -160, color: { r: 0.06, g: 0.55, b: 2.4 } },
		{ x: 0.74, y: 0.62, dx: -320, dy: 1180, color: { r: 0.04, g: 1.75, b: 2.35 } },
		{ x: 0.72, y: 0.34, dx: 960, dy: 820, color: { r: 0.16, g: 0.28, b: 2.3 } },
		{ x: 0.5, y: 0.22, dx: 1250, dy: 160, color: { r: 0.04, g: 1.45, b: 2.15 } },
		{ x: 0.26, y: 0.38, dx: 320, dy: -1180, color: { r: 0.12, g: 2.1, b: 2.2 } },
		{ x: 0.28, y: 0.66, dx: -960, dy: -820, color: { r: 0.42, g: 1.15, b: 2.45 } }
	]
};

export const AURORA_CONFIG: PresetConfig = {
	curl: 40,
	densityDissipation: 0,
	velocityDissipation: 0.3,
	pressure: 0.85,
	splatRadius: 0.18,
	initialSplatRadius: 0.4,
	splatForce: 2200,
	shading: true,
	colorful: false,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomIntensity: 1.5,
	sunrays: true,
	sunraysWeight: 1.4,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 2, g: 4, b: 18 },
	presetSplats: [
		{ x: 0.15, y: 0.55, dx: 700, dy: 80, color: { r: 0.1, g: 1.6, b: 0.45 } },
		{ x: 0.45, y: 0.6, dx: 600, dy: -60, color: { r: 0.15, g: 1.4, b: 0.55 } },
		{ x: 0.78, y: 0.5, dx: -550, dy: 90, color: { r: 1.5, g: 0.25, b: 1.4 } },
		{ x: 0.3, y: 0.45, dx: 500, dy: 30, color: { r: 0.45, g: 0.9, b: 1.6 } },
		{ x: 0.65, y: 0.62, dx: -650, dy: -40, color: { r: 0.3, g: 1.5, b: 0.85 } }
	]
};

// ----------------------------------------------------------------------------
// Container-shape presets
// ----------------------------------------------------------------------------

export const CIRCULAR_FLUID_CONFIG: PresetConfig = {
	containerShape: { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.49 },
	curl: 35,
	densityDissipation: 0.15,
	initialDensityDissipation: 0.5,
	initialDensityDissipationDuration: 2.0,
	velocityDissipation: 0.06,
	pressure: 0.8,
	splatRadius: 0.22,
	initialSplatRadius: 0.38,
	splatForce: 2200,
	shading: true,
	colorful: true,
	colorUpdateSpeed: 8,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.6,
	bloomIntensity: 1.0,
	sunrays: false,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 4, g: 2, b: 12 },
	presetSplats: [
		{ x: 0.5, y: 0.85, dx: 0, dy: -500, color: { r: 0.9, g: 0.03, b: 0.05 } },
		{ x: 0.64, y: 0.75, dx: -354, dy: -354, color: { r: 0.9, g: 0.35, b: 0.03 } },
		{ x: 0.69, y: 0.5, dx: -500, dy: 0, color: { r: 0.8, g: 0.8, b: 0.03 } },
		{ x: 0.64, y: 0.25, dx: -354, dy: 354, color: { r: 0.05, g: 0.9, b: 0.1 } },
		{ x: 0.5, y: 0.15, dx: 0, dy: 500, color: { r: 0.03, g: 0.75, b: 0.9 } },
		{ x: 0.36, y: 0.25, dx: 354, dy: 354, color: { r: 0.05, g: 0.08, b: 1.1 } },
		{ x: 0.31, y: 0.5, dx: 500, dy: 0, color: { r: 0.5, g: 0.03, b: 1.0 } },
		{ x: 0.36, y: 0.75, dx: 354, dy: -354, color: { r: 0.9, g: 0.03, b: 0.6 } }
	],
	autoSplatRate: 1.2,
	autoSplatCount: 1,
	autoSplatCenterY: 0.5,
	autoSplatBandHeight: 0.8,
	autoSplatSwirl: 500
};

export const FRAME_FLUID_CONFIG: PresetConfig = {
	// Base frame geometry; the component merges forwarded
	// innerCornerRadius/outerCornerRadius over this.
	containerShape: { type: 'frame', cx: 0.5, cy: 0.5, halfW: 0.25, halfH: 0.25 },
	curl: 30,
	densityDissipation: 0.08,
	initialDensityDissipation: 0.5,
	initialDensityDissipationDuration: 2.0,
	velocityDissipation: 0.06,
	pressure: 0.8,
	splatRadius: 0.24,
	initialSplatRadius: 0.42,
	splatForce: 2200,
	shading: true,
	colorful: true,
	colorUpdateSpeed: 8,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.6,
	bloomIntensity: 0.9,
	sunrays: false,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 0, g: 0, b: 0 },
	presetSplats: [
		{ x: 0.5, y: 0.92, dx: 400, dy: 0, color: { r: 0.9, g: 0.1, b: 0.1 } },
		{ x: 0.92, y: 0.5, dx: 0, dy: -400, color: { r: 0.1, g: 0.9, b: 0.1 } },
		{ x: 0.5, y: 0.08, dx: -400, dy: 0, color: { r: 0.1, g: 0.1, b: 0.9 } },
		{ x: 0.08, y: 0.5, dx: 0, dy: 400, color: { r: 0.9, g: 0.9, b: 0.1 } },
		{ x: 0.9, y: 0.9, dx: -300, dy: -300, color: { r: 0.9, g: 0.5, b: 0.1 } },
		{ x: 0.9, y: 0.1, dx: -300, dy: 300, color: { r: 0.1, g: 0.9, b: 0.5 } },
		{ x: 0.1, y: 0.1, dx: 300, dy: 300, color: { r: 0.5, g: 0.1, b: 0.9 } },
		{ x: 0.1, y: 0.9, dx: 300, dy: -300, color: { r: 0.9, g: 0.1, b: 0.9 } }
	],
	autoSplatRate: 0.5,
	autoSplatCount: 6,
	autoSplatCenterY: 0.5,
	autoSplatBandHeight: 0.92,
	autoSplatSwirl: 300
};

export const ANNULAR_FLUID_CONFIG: PresetConfig = {
	containerShape: { type: 'annulus', cx: 0.5, cy: 0.5, innerRadius: 0.14, outerRadius: 0.49 },
	curl: 35,
	densityDissipation: 0.08,
	initialDensityDissipation: 0.5,
	initialDensityDissipationDuration: 2.0,
	velocityDissipation: 0.06,
	pressure: 0.8,
	splatRadius: 0.22,
	initialSplatRadius: 0.38,
	splatForce: 2200,
	shading: true,
	colorful: true,
	colorUpdateSpeed: 8,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.6,
	bloomIntensity: 1.0,
	sunrays: false,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 4, g: 2, b: 12 },
	presetSplats: [
		{ x: 0.5, y: 0.8, dx: 400, dy: 0, color: { r: 0.9, g: 0.1, b: 0.1 } },
		{ x: 0.61, y: 0.71, dx: 283, dy: -283, color: { r: 0.9, g: 0.5, b: 0.1 } },
		{ x: 0.67, y: 0.5, dx: 0, dy: -400, color: { r: 0.8, g: 0.8, b: 0.1 } },
		{ x: 0.61, y: 0.29, dx: -283, dy: -283, color: { r: 0.1, g: 0.9, b: 0.2 } },
		{ x: 0.5, y: 0.2, dx: -400, dy: 0, color: { r: 0.1, g: 0.7, b: 0.9 } },
		{ x: 0.39, y: 0.29, dx: -283, dy: 283, color: { r: 0.1, g: 0.1, b: 0.9 } },
		{ x: 0.33, y: 0.5, dx: 0, dy: 400, color: { r: 0.6, g: 0.1, b: 0.9 } },
		{ x: 0.39, y: 0.71, dx: 283, dy: 283, color: { r: 0.9, g: 0.1, b: 0.6 } }
	],
	autoSplatRate: 0.5,
	autoSplatCount: 5,
	autoSplatCenterY: 0.5,
	autoSplatBandHeight: 0.8,
	autoSplatSwirl: 600
};

export const SVG_PATH_FLUID_CONFIG: PresetConfig = {
	containerShape: { type: 'svgPath', text: '&', font: 'bold 200px Georgia, serif', fillRule: 'evenodd' },
	curl: 30,
	densityDissipation: 0.3,
	velocityDissipation: 0.1,
	pressure: 0.8,
	splatRadius: 0.2,
	initialSplatRadius: 0.3,
	splatForce: 2200,
	shading: true,
	colorful: true,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomIntensity: 0.9,
	sunrays: false,
	dyeResolution: 512,
	initialSplatCount: 8,
	backColor: { r: 2, g: 2, b: 8 },
	autoSplatRate: 0.8,
	autoSplatCount: 1,
	autoSplatBandHeight: 0.92,
	autoSplatSwirl: 400
};

// Toroidal's ring splats are derived; compute the literal array here so the
// config stays plain serializable data while preserving the derivation.
const TOROIDAL_R = 0.315; // mid-ring radius
const TOROIDAL_A = 1.3; // approximate aspect ratio for x correction
const TOROIDAL_V = 300; // strong tangential kick
const TOROIDAL_S = TOROIDAL_V * 0.707;
const TOROIDAL_SPLATS: PresetSplat[] = [
	{ x: 0.5 + TOROIDAL_R / TOROIDAL_A, y: 0.5, dx: 0, dy: TOROIDAL_V, color: { r: 1.8, g: 0.05, b: 0.1 } },
	{ x: 0.5 + (TOROIDAL_R / TOROIDAL_A) * 0.707, y: 0.5 + TOROIDAL_R * 0.707, dx: -TOROIDAL_S, dy: TOROIDAL_S, color: { r: 1.8, g: 0.7, b: 0.05 } },
	{ x: 0.5, y: 0.5 + TOROIDAL_R, dx: -TOROIDAL_V, dy: 0, color: { r: 1.5, g: 1.5, b: 0.05 } },
	{ x: 0.5 - (TOROIDAL_R / TOROIDAL_A) * 0.707, y: 0.5 + TOROIDAL_R * 0.707, dx: -TOROIDAL_S, dy: -TOROIDAL_S, color: { r: 0.1, g: 1.8, b: 0.2 } },
	{ x: 0.5 - TOROIDAL_R / TOROIDAL_A, y: 0.5, dx: 0, dy: -TOROIDAL_V, color: { r: 0.05, g: 1.5, b: 1.8 } },
	{ x: 0.5 - (TOROIDAL_R / TOROIDAL_A) * 0.707, y: 0.5 - TOROIDAL_R * 0.707, dx: TOROIDAL_S, dy: -TOROIDAL_S, color: { r: 0.1, g: 0.15, b: 2.2 } },
	{ x: 0.5, y: 0.5 - TOROIDAL_R, dx: TOROIDAL_V, dy: 0, color: { r: 1.0, g: 0.05, b: 2.0 } },
	{ x: 0.5 + (TOROIDAL_R / TOROIDAL_A) * 0.707, y: 0.5 - TOROIDAL_R * 0.707, dx: TOROIDAL_S, dy: TOROIDAL_S, color: { r: 1.8, g: 0.05, b: 1.2 } }
];

export const TOROIDAL_CONFIG: PresetConfig = {
	containerShape: { type: 'annulus', cx: 0.5, cy: 0.5, innerRadius: 0.14, outerRadius: 0.49 },
	curl: 50,
	densityDissipation: 0.25,
	initialDensityDissipation: 0.6,
	initialDensityDissipationDuration: 2.0,
	velocityDissipation: 0.02,
	pressure: 0.8,
	splatRadius: 0.28,
	initialSplatRadius: 0.4,
	splatForce: 2400,
	shading: true,
	colorful: true,
	colorUpdateSpeed: 8,
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomThreshold: 0.5,
	bloomIntensity: 1.8,
	sunrays: true,
	sunraysWeight: 0.6,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 2, g: 2, b: 10 },
	presetSplats: TOROIDAL_SPLATS
};

// ----------------------------------------------------------------------------
// Flow-scene presets
// ----------------------------------------------------------------------------

// First-principles buoyant gas flare (CFL ~ 3.5, Fr ~ 2 at exit):
// - Free-standing open domain (no nozzle obstructions) so the flame origin
//   tracks the cursor smoothly anywhere on the canvas.
// - `inflow: true` bounds injected temperature and dye (no runaway T blowup).
// - Real viscosity + thermal diffusivity + radiative cooling produce a coherent
//   billowing diffusion flame instead of grid-scale embers/blobs.
const GAS_FLARE_FLOW: FlowConfig = {
	mode: 'live',
	walls: 'no-slip',
	boundary: { left: 'open', right: 'open', top: 'open', bottom: 'open' },
	sources: [
		{
			kind: 'line',
			from: { x: 0.468, y: 0.16 },
			to: { x: 0.532, y: 0.16 },
			inflow: true,
			velocity: { x: 6, y: 185 },
			dye: { r: 1.2, g: 0.42, b: 0.06 },
			scalars: { temperature: 2.2 },
			rate: 60,
			radius: 0.036,
			profile: 'parabolic'
		}
	],
	outlets: [
		{
			edge: 'top',
			from: 0,
			to: 1,
			width: 0.09,
			clearDye: 0.15,
			clearScalars: true,
			clearVelocity: true,
			velocity: 'relax',
			relaxRate: 12
		},
		{ edge: 'left', from: 0, to: 1, width: 0.035, clearDye: 0.35, clearScalars: false, clearVelocity: false },
		{ edge: 'right', from: 0, to: 1, width: 0.035, clearDye: 0.35, clearScalars: false, clearVelocity: false }
	],
	scalarFields: [
		{
			name: 'temperature',
			dissipation: 0.62,
			advection: 'standard',
			range: [0, 2.2],
			diffusivity: 0.0014,
			diffusionIterations: 2,
			wall: 'isothermal',
			radiativeCooling: 0.18
		}
	],
	forces: [
		{ kind: 'buoyancy', scalar: 'temperature', direction: { x: 0, y: 1 }, strength: 280, ambient: 0.04 },
		{
			kind: 'disturbance',
			acceleration: 95,
			scale: 3.4,
			correlationTime: 0.55,
			seed: 701,
			region: { x: 0.05, y: 0.05, width: 0.9, height: 0.9 }
		},
		{ kind: 'pressureGradient', vector: { x: 10, y: 0 } }
	],
	visualization: { colorBy: 'temperature', scalar: 'temperature', glowBy: 'scalar', transfer: 'fire', range: [0, 1.85], scale: 1.35 }
};

export const GAS_FLARE_CONFIG: PresetConfig = {
	flow: GAS_FLARE_FLOW,
	openBoundary: true,
	curl: 4,
	vorticityAdaptive: 0.8,
	viscosity: 0.004,
	viscosityIterations: 4,
	densityDissipation: 0.55,
	initialDensityDissipation: 0.65,
	velocityDissipation: 0.08,
	pressure: 0.88,
	pressureIterations: 20,
	splatRadius: 0.08,
	splatForce: 2000,
	shading: false,
	colorful: false,
	toneMapping: 'agx',
	bloom: true,
	bloomIterations: 4,
	bloomResolution: 160,
	bloomThreshold: 0.42,
	bloomIntensity: 1.05,
	sunrays: false,
	sunraysWeight: 0,
	simResolution: 128,
	dyeResolution: 384,
	autoPerformance: true,
	autoPerformanceMinPressureIterations: 14,
	initialSplatCount: 0,
	backColor: { r: 6, g: 6, b: 8 }
};

const VENTURI_TOP = 'M0 0 L100 0 L100 18 C75 18 62 44 50 44 C38 44 25 18 0 18 Z';
const VENTURI_BOTTOM = 'M0 100 L100 100 L100 82 C75 82 62 56 50 56 C38 56 25 82 0 82 Z';

const VENTURI_FLOW: FlowConfig = {
	mode: 'live',
	boundary: { left: 'open', right: 'open', top: 'wall', bottom: 'wall' },
	forces: [{ kind: 'pressureGradient', vector: { x: 42, y: 0 } }],
	outlets: [{ edge: 'right', from: 0, to: 1, width: 0.05, clearDye: 0.35, clearScalars: true, clearVelocity: true }],
	visualization: { colorBy: 'speed', glowBy: 'none', transfer: 'cfd', range: [0, 170], scale: 1.12 }
};

export const VENTURI_CONFIG: PresetConfig = {
	obstructions: [
		{ d: VENTURI_TOP, fit: 'fill' },
		{ d: VENTURI_BOTTOM, fit: 'fill' }
	],
	flow: VENTURI_FLOW,
	openBoundary: true,
	curl: 0,
	densityDissipation: 0.35,
	velocityDissipation: 0.09,
	maxTimeStep: 1 / 60,
	substeps: 1,
	viscosity: 0.0128,
	viscosityIterations: 5,
	wallFriction: 0.16,
	wallFrictionWidth: 2,
	pressure: 0.9,
	pressureIterations: 26,
	splatRadius: 0.055,
	splatForce: 2200,
	shading: false,
	colorful: false,
	bloom: false,
	bloomThreshold: 0.6,
	bloomIntensity: 0.5,
	sunrays: false,
	simResolution: 160,
	dyeResolution: 512,
	initialSplatCount: 0,
	backColor: { r: 6, g: 10, b: 14 }
};

// True circular cylinder (`fit: 'contain'`, D = 0.11 H blockage vs legacy 0.20 H ellipse)
// placed at x = 0.24, y = 0.485 (1.5% vertical offset breaks symmetry cleanly so alternating
// shedding develops rapidly and 4–5 vortex pairs fit across the wake).
const KARMAN_CYLINDER: Obstruction = {
	d: 'M 44.5 50 A 5.5 5.5 0 1 0 55.5 50 A 5.5 5.5 0 1 0 44.5 50 Z',
	viewBox: [0, 0, 100, 100],
	offset: { x: -0.26, y: -0.015 },
	fit: 'contain'
};

const KARMAN_V0 = 360;
const KARMAN_SPLATS: PresetSplat[] = [
	{ x: 0.04, y: 0.2, dx: KARMAN_V0, dy: 0, color: { r: 0.16, g: 0.14, b: 0.28 } },
	{ x: 0.04, y: 0.36, dx: KARMAN_V0, dy: 0, color: { r: 0.08, g: 0.24, b: 0.3 } },
	{ x: 0.04, y: 0.5, dx: KARMAN_V0, dy: 0, color: { r: 0.28, g: 0.22, b: 0.1 } },
	{ x: 0.04, y: 0.64, dx: KARMAN_V0, dy: 0, color: { r: 0.08, g: 0.28, b: 0.18 } },
	{ x: 0.04, y: 0.8, dx: KARMAN_V0, dy: 0, color: { r: 0.28, g: 0.12, b: 0.18 } }
];

const KARMAN_RAKE_X = 0.06;
const KARMAN_RAKE_RATE = 32;
const KARMAN_RAKE_RADIUS = 0.018;
const karmanRakeLine = (y: number, dye: RGB) =>
	({
		kind: 'point',
		x: KARMAN_RAKE_X,
		y,
		dye,
		rate: KARMAN_RAKE_RATE,
		radius: KARMAN_RAKE_RADIUS,
		inflow: true
	}) as const;

// 4-filament smoke rake fits in one GPU source batch (MAX_FLOW_SOURCE_BATCH = 4) and
// feeds directly into the upper/lower separating shear layers of the no-slip cylinder.
// Paired no-slip viscosity (4 iters = 2 blits), 22 pressure iters (11 paired blits),
// and 512 dye resolution cut frame GPU cost ~3x vs legacy 192/1024/34/8 free-slip.
const KARMAN_FLOW: FlowConfig = {
	mode: 'live',
	walls: 'no-slip',
	boundary: { left: 'open', right: 'open', top: 'open', bottom: 'open' },
	forces: [{ kind: 'pressureGradient', vector: { x: 46, y: 0 } }],
	sources: [
		karmanRakeLine(0.39, { r: 0.92, g: 0.34, b: 0.12 }),
		karmanRakeLine(0.46, { r: 0.95, g: 0.72, b: 0.16 }),
		karmanRakeLine(0.54, { r: 0.12, g: 0.82, b: 0.68 }),
		karmanRakeLine(0.61, { r: 0.22, g: 0.48, b: 0.96 })
	],
	outlets: [
		{
			edge: 'right',
			from: 0,
			to: 1,
			width: 0.075,
			clearDye: 0.0064,
			clearScalars: true,
			clearVelocity: true,
			velocity: 'relax',
			relaxRate: 12
		},
		{ edge: 'top', from: 0, to: 1, width: 0.045, clearDye: 0.0144, clearScalars: true, clearVelocity: false },
		{ edge: 'bottom', from: 0, to: 1, width: 0.045, clearDye: 0.0144, clearScalars: true, clearVelocity: false },
		{ edge: 'left', from: 0, to: 1, width: 0.02, clearDye: 0.2025, clearScalars: true, clearVelocity: false }
	],
	visualization: { colorBy: 'dye' }
};

export const KARMAN_CONFIG: PresetConfig = {
	obstructions: [KARMAN_CYLINDER],
	obstructionColor: { r: 86, g: 98, b: 122 },
	flow: KARMAN_FLOW,
	openBoundary: true,
	curl: 2,
	vorticityAdaptive: 0.8,
	densityDissipation: 0.42,
	velocityDissipation: 0.05,
	maxTimeStep: 1 / 60,
	substeps: 1,
	viscosity: 0.004,
	viscosityIterations: 4,
	wallFriction: 0.22,
	wallFrictionWidth: 2,
	pressure: 0.9,
	pressureIterations: 22,
	splatRadius: 0.07,
	splatForce: 2200,
	shading: false,
	colorful: false,
	bloom: false,
	sunrays: false,
	simResolution: 144,
	dyeResolution: 512,
	autoPerformance: true,
	autoPerformanceMinPressureIterations: 16,
	initialSplatCount: 0,
	presetSplats: KARMAN_SPLATS,
	backColor: { r: 4, g: 6, b: 14 }
};

// Parametric G1-continuous 3-cell (6-bulb) Tesla valve with exact circular arcs
// (CFD-optimized `PhD Core-Shatter #1` geometry: 19.5° arm angle, 1:1 counter-jet
// impedance ratio, zero-bowtie 28.4 px EDT bottleneck). Even-odd holes are the
// six internal islands. Left mouth preserves the exact partial-open px=0 boundary.
const TESLA_VALVE_PATH = [
	'M 0 92.2 L 0.5 173.8 L 77.86 173.8 A 75 75 0 0 0 90.88 172.66 L 202.54 152.97 A 64 64 0 0 1 235.02 155.67 L 462.48 236.22 A 45 45 0 1 0 490.93 150.85 A 12.27 12.27 0 1 1 498.68 127.58 L 805.48 236.22 A 45 45 0 1 0 833.93 150.85 A 12.27 12.27 0 1 1 841.68 127.58 L 1148.48 236.22 A 45 45 0 1 0 1176.93 150.85 A 12.27 12.27 0 1 1 1184.68 127.58 L 1220 140.08 L 1220 54.19 L 1013.18 127.42 A 12.27 12.27 0 1 1 1005.43 104.15 A 45 45 0 1 0 976.98 18.78 L 670.18 127.42 A 12.27 12.27 0 1 1 662.43 104.15 A 45 45 0 1 0 633.98 18.78 L 327.18 127.42 A 12.27 12.27 0 1 1 319.43 104.15 A 45 45 0 1 0 290.98 18.78 L 103.09 85.32 A 120 120 0 0 1 63.03 92.2 L 0.5 92.2 Z',
	'M 305.5 59.79 A 15.75 15.75 0 0 1 316.01 89.48 L 227.34 120.88 A 0.14 0.14 0 0 1 227.25 120.88 L 180.38 104.28 A 0.1 0.1 0 0 1 180.38 104.09 Z',
	'M 648.5 59.79 A 15.75 15.75 0 0 1 659.01 89.48 L 570.34 120.88 A 0.14 0.14 0 0 1 570.25 120.88 L 523.38 104.28 A 0.1 0.1 0 0 1 523.38 104.09 Z',
	'M 991.5 59.79 A 15.75 15.75 0 0 1 1002.01 89.48 L 913.34 120.88 A 0.14 0.14 0 0 1 913.25 120.88 L 866.38 104.28 A 0.1 0.1 0 0 1 866.38 104.09 Z',
	'M 487.51 165.52 A 15.75 15.75 0 0 1 477 195.21 L 351.88 150.91 A 0.1 0.1 0 0 1 351.88 150.72 L 398.75 134.12 A 0.14 0.14 0 0 1 398.84 134.12 Z',
	'M 830.51 165.52 A 15.75 15.75 0 0 1 820 195.21 L 694.88 150.91 A 0.1 0.1 0 0 1 694.88 150.72 L 741.75 134.12 A 0.14 0.14 0 0 1 741.84 134.12 Z',
	'M 1173.51 165.52 A 15.75 15.75 0 0 1 1163 195.21 L 1037.88 150.91 A 0.1 0.1 0 0 1 1037.88 150.72 L 1084.75 134.12 A 0.14 0.14 0 0 1 1084.84 134.12 Z'
].join(' ');

const TESLA_VALVE_CHANNEL: ContainerShape = {
	type: 'svgPath',
	viewBox: [0, 0, 1220, 257],
	fillRule: 'evenodd',
	maskResolution: 2048,
	d: TESLA_VALVE_PATH
};

// Pulsed flame-salt jet (ADR 0132). Values are the lab `flame-jet` tuning at card budget:
// x2 grid ratio for the 256 grid, then x0.5 for the 128 grid (net x1 on drive, 56 and 240).
const SALT_COPPER: RGB = { r: 0.002, g: 2.4, b: 1.8 };
const SALT_POTASSIUM: RGB = { r: 1.8, g: 0.002, b: 2.4 };
const SALT_SODIUM: RGB = { r: 2.4, g: 1.2, b: 0.002 };

const TESLA_VALVE_FLOW: FlowConfig = {
	mode: 'live',
	walls: 'no-slip',
	boundary: { left: 'open', right: 'open', top: 'wall', bottom: 'wall' },
	forces: [{ kind: 'pressureGradient', vector: { x: 56, y: 0 } }],
	sources: [
		{
			kind: 'line',
			from: { x: 0.008, y: 0.389 },
			to: { x: 0.008, y: 0.59 },
			radius: 0.02,
			profile: 'parabolic',
			rate: 60,
			inflow: true,
			velocity: { x: 240, y: 0 },
			dye: SALT_COPPER,
			scalars: { temperature: 1 },
			pulse: { period: 1.2, floor: 1 / 3, sharpness: 12 },
			dyeCycle: { period: 6, colors: [SALT_COPPER, SALT_POTASSIUM, SALT_SODIUM] }
		}
	],
	scalarFields: [
		{
			name: 'temperature',
			dissipation: 0,
			diffusivity: 0.0016,
			diffusionIterations: 3,
			wall: 'isothermal',
			radiativeCooling: 0,
			temperatureRatio: 6
		}
	],
	visualization: { emission: { scalar: 'temperature', intensity: 2, excitation: 14 } },
	outlets: [{ edge: 'right', from: 0.16, to: 0.84, width: 0.08, clearDye: 1, clearScalars: false, clearVelocity: false }]
};

/**
 * Wrapper markup the preset needs beyond `<Fluid>`: transparent outer walls with a subtle
 * floating shadow SVG under a borderless transparent glass canvas, letterboxed to 3:1 so
 * the inlet nozzle matches the pipe mouth.
 */
export const TESLA_VALVE_FRAME = { aspect: 3, wallColor: 'transparent' } as const;

export const TESLA_VALVE_CONFIG: PresetConfig = {
	containerShape: TESLA_VALVE_CHANNEL,
	flow: TESLA_VALVE_FLOW,
	simResolution: 128,
	dyeResolution: 384,
	substeps: 1,
	// dt is clamped to maxTimeStep x substeps: one step per frame, below real time at 60 Hz.
	maxTimeStep: 1 / 120,
	pressure: 0.9,
	pressureIterations: 60,
	viscosity: 0.005,
	viscosityIterations: 20,
	advectionScheme: 'maccormack',
	curl: 0,
	velocityDissipation: 0,
	densityDissipation: 0,
	wallFriction: 0,
	splatRadius: 0.085,
	splatForce: 2200,
	initialSplatCount: 0,
	shading: false,
	colorful: false,
	sunrays: false,
	glass: true,
	glassThickness: 0.03,
	glassRefraction: 0.5,
	glassReflectivity: 0.04,
	glassChromatic: 0.15,
	bloom: true,
	bloomResolution: 256,
	bloomIterations: 6,
	bloomIntensity: 0.5,
	bloomThreshold: 1,
	toneMapping: 'agx',
	// Sheds pressure iterations if a slower GPU misses 60 Hz.
	autoPerformance: true,
	autoPerformanceMinPressureIterations: 24,
	transparent: true,
	// Interactable like the other flow presets (ADR 0132). Mirrors the wrapper defaults so snippets are truthful.
	pointerInput: true,
	splatOnHover: true,
	backColor: { r: 0, g: 0, b: 0 }
};

export const AFTERGLOW_CONFIG: PresetConfig = {
	initialSplatCount: 0,
	initialSplatDensity: 24,
	initialSplatRadius: 2.2,
	initialSplatIntensity: 12,
	initialSplatDistribution: 'stratified',
	initialFill: null,
	densityDissipation: 0,
	initialDensityDissipation: 1.95,
	initialDensityDissipationDuration: 8.0,
	initialDensityDissipationCurve: 'exp',
	interactionDensityDissipation: null,
	densityLockTarget: null,
	dyeAdvection: 'marbled',
	velocityDissipation: 0.62,
	ambientDrift: 4,
	curl: 30,
	vorticityAdaptive: 0.35,
	pressure: 0.8,
	pressureIterations: 24,
	pointerInput: true,
	pointerMode: 'hybrid',
	splatOnHover: true,
	splatRadius: 0.09,
	stirRadius: 0.012,
	splatForce: 1600,
	stirForce: 160,
	shading: true,
	specular: 0.14,
	colorful: true,
	toneMapping: 'none',
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomIntensity: 0.18,
	bloomThreshold: 1.05,
	bloomSoftKnee: 0.7,
	sunrays: false,
	simResolution: 128,
	dyeResolution: 512,
	backColor: { r: 6, g: 6, b: 10 },
	initialBackColor: { r: 255, g: 255, b: 255 },
	initialBackColorDuration: 3.5
};

// Unlisted preview defaults for the random Big Bang opening.
export const AFTERGLOW_RANDOM_CONFIG = {
	...AFTERGLOW_CONFIG,
	initialSplatDistribution: 'random',
	initialSplatDensity: 64,
	initialSplatRadius: 1.0,
	initialSplatIntensity: 5.5,
	initialDensityDissipation: 0.9,
	initialDensityDissipationDuration: 11
} satisfies PresetConfig;

/**
 * Macro-still pastel clouds carved with crisp, fractal micro-ruffles and lace
 * boundaries (zero viscosity + high vorticity confinement `curl: 30`,
 * `vorticityAdaptive: 0.35` + MacCormack advection + AgX + soft bloom). Cools
 * gently over ~3.5s then locks decay to exact zero without darkening to black.
 */
export const FUZZY_LIQUID_CONFIG: PresetConfig = {
	initialSplatCount: 0,
	initialSplatDensity: 36,
	initialSplatRadius: 3.8,
	initialSplatDistribution: 'stratified',
	initialFill: null,
	densityDissipation: 0,
	initialDensityDissipation: 0.28,
	initialDensityDissipationDuration: 3.5,
	initialDensityDissipationCurve: 'exp',
	interactionDensityDissipation: null,
	densityLockTarget: null,
	dyeAdvection: 'maccormack',
	velocityDissipation: 0.62,
	ambientDrift: 0,
	curl: 30,
	vorticityAdaptive: 0.35,
	pressure: 0.8,
	pressureIterations: 24,
	pointerInput: true,
	pointerMode: 'hybrid',
	splatOnHover: true,
	splatRadius: 0.09,
	stirRadius: 0.06,
	splatForce: 1600,
	stirForce: 1300,
	shading: true,
	specular: 0.14,
	colorful: true,
	toneMapping: 'agx',
	bloom: true,
	bloomIterations: 5,
	bloomResolution: 160,
	bloomIntensity: 0.45,
	bloomThreshold: 0.9,
	bloomSoftKnee: 0.7,
	sunrays: false,
	simResolution: 128,
	dyeResolution: 512,
	backColor: { r: 6, g: 6, b: 10 },
	initialBackColor: { r: 255, g: 255, b: 255 },
	initialBackColorDuration: 2.2
};

export const AFTERGLOW_MARBLING_CONFIG: PresetConfig = {
	...AFTERGLOW_CONFIG,
	dyeAdvection: 'maccormack',
	ambientDrift: 0,
	initialSplatDensity: null,
	initialSplatRadius: null,
	initialSplatIntensity: null,
	initialSplatDistribution: 'random',
	initialFill: {
		mode: 'palette',
		hotColor: { r: 1.0, g: 0.98, b: 0.94 },
		colors: [
			{ r: 0.08, g: 0.14, b: 0.48 },
			{ r: 0.1, g: 0.56, b: 0.86 },
			{ r: 0.68, g: 0.22, b: 0.66 },
			{ r: 0.96, g: 0.54, b: 0.22 },
			{ r: 1.0, g: 0.92, b: 0.78 }
		],
		intensity: 3.1,
		scale: 2.3,
		contrast: 0.48,
		swirl: 22
	},
	initialDensityDissipation: 1.45,
	initialDensityDissipationDuration: 2.4,
	initialDensityDissipationCurve: 'easeOut',
	densityLockTarget: 1.25,
	velocityDissipation: 0.45,
	viscosity: 0,
	curl: 14,
	toneMapping: 'agx',
	pointerMode: 'stir'
};

export const AFTERGLOW_THERMAL_CONFIG: PresetConfig = {
	...AFTERGLOW_MARBLING_CONFIG,
	initialFill: {
		mode: 'energy',
		hotColor: { r: 1.0, g: 0.98, b: 0.92 },
		intensity: 2.4,
		scale: 2.2,
		contrast: 0.52,
		swirl: 22
	},
	initialDensityDissipation: 1.45,
	densityLockTarget: 1.05,
	colorRamp: [
		{ r: 0.03, g: 0.02, b: 0.08 },
		{ r: 0.18, g: 0.05, b: 0.34 },
		{ r: 0.68, g: 0.12, b: 0.32 },
		{ r: 0.98, g: 0.46, b: 0.1 },
		{ r: 1.15, g: 0.88, b: 0.45 },
		{ r: 1.65, g: 1.58, b: 1.48 }
	],
	colorRampRange: [0.42, 1.02]
};

// ----------------------------------------------------------------------------
// Aggregate
// ----------------------------------------------------------------------------

/** Ordered preset definitions: classic → container → flow. */
export const PRESETS: readonly PresetDefinition[] = [
	{
		id: 'Afterglow',
		name: 'Afterglow',
		category: 'classic',
		blurb: 'Homogeneous incandescent opening that cools into a locked tapestry you stir without decaying or spawning splats.',
		config: AFTERGLOW_CONFIG
	},
	{
		id: 'FuzzyLiquid',
		name: 'Fuzzy Liquid',
		category: 'classic',
		blurb: 'Macro-still pastel clouds with crisp, fractal lace micro-ruffles (zero viscosity, high curl, MacCormack + AgX) that cool gently and lock.',
		config: FUZZY_LIQUID_CONFIG
	},
	{ id: 'LavaLamp', name: 'Lava Lamp', category: 'classic', blurb: 'Warm buoyant blobs rising in a glass vessel.', config: LAVA_LAMP_CONFIG },
	{
		id: 'Plasma',
		name: 'Plasma',
		category: 'classic',
		blurb: 'A visual fluid preset of full-spectrum jets churning at the center.',
		config: PLASMA_CONFIG
	},
	{ id: 'InkInWater', name: 'Ink in Water', category: 'classic', blurb: 'Ink droplets sinking through dark water.', config: INK_IN_WATER_CONFIG },
	{ id: 'FrozenSwirl', name: 'Frozen Swirl', category: 'classic', blurb: 'A single icy whirlpool that spins out and freezes in place.', config: FROZEN_SWIRL_CONFIG },
	{ id: 'Aurora', name: 'Aurora', category: 'classic', blurb: 'Green and magenta ribbons, like northern lights.', config: AURORA_CONFIG },
	{ id: 'CircularFluid', name: 'Circular Fluid', category: 'container', blurb: 'Fluid swirling inside a circular container.', config: CIRCULAR_FLUID_CONFIG },
	{ id: 'FrameFluid', name: 'Frame Fluid', category: 'container', blurb: 'Fluid circulating around a rectangular cutout.', config: FRAME_FLUID_CONFIG },
	{ id: 'AnnularFluid', name: 'Annular Fluid', category: 'container', blurb: 'A ring-vortex orbiting between two concentric circles.', config: ANNULAR_FLUID_CONFIG },
	{ id: 'SvgPathFluid', name: 'SVG Path Fluid', category: 'container', blurb: 'Fluid confined to an ampersand glyph (text container shape).', config: SVG_PATH_FLUID_CONFIG },
	{ id: 'Toroidal', name: 'Toroidal', category: 'container', blurb: 'Full-spectrum flow circulating in a ring.', config: TOROIDAL_CONFIG },
	{ id: 'GasFlare', name: 'Gas Flare', category: 'flow', blurb: 'A hot buoyant flame whose origin tracks your cursor.', config: GAS_FLARE_CONFIG },
	{ id: 'Venturi', name: 'Venturi', category: 'flow', blurb: 'Flow accelerating through a pinched throat.', config: VENTURI_CONFIG },
	{ id: 'Karman', name: 'Kármán Vortex Street', category: 'flow', blurb: 'Flow past a cylinder, evoking a von Kármán vortex street.', config: KARMAN_CONFIG },
	{ id: 'TeslaValve', name: 'Tesla Valve', category: 'flow', blurb: 'A pulsed hot jet through a Tesla-valve channel.', config: TESLA_VALVE_CONFIG, frame: TESLA_VALVE_FRAME }
];

/** Lookup by preset id. */
export const PRESET_BY_ID: Record<string, PresetDefinition> = Object.fromEntries(
	PRESETS.map((p) => [p.id, p])
);

/** Get a preset definition by id, or `undefined` if unknown. */
export function getPreset(id: string): PresetDefinition | undefined {
	return PRESET_BY_ID[id];
}
