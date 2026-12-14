/*
 * svelte-fluid — public library entry
 *
 * WebGL Navier–Stokes fluid simulation components, liquid-glass and metaball
 * buttons, interface primitives, presets, and framework-agnostic engines.
 * Agent skill & docs: `node_modules/svelte-fluid/SKILL.md` or https://svelte-fluid.dev/llms.txt
 */

/** Core Svelte 5 fluid simulation canvas. Accepts all `FluidConfig` props and forwards `<canvas>` attributes. */
export { default as Fluid } from './Fluid.svelte';

/** Fixed full-viewport fluid layer behind slotted page content with live DOM exclusion zones (`exclude`, `data-fluid-exclude-path`). */
export { default as FluidBackground } from './FluidBackground.svelte';

/** Fluid-driven opacity mask that wipes away a solid or image cover to reveal decorative slotted content underneath. */
export { default as FluidReveal } from './FluidReveal.svelte';

/** Fluid-driven image warping (`pressure`, `acceleration`, or `velocity` fields). Pass `src`, `posterAlt`, and explicit size or CSS parent height. */
export { default as FluidDistortion } from './FluidDistortion.svelte';

/** Physics-level dye sticking to text or SVG path masks (`text` or `d`). */
export { default as FluidStick } from './FluidStick.svelte';

/** Fluid confined inside text letterforms with automatic aspect ratio and contrast halo. */
export { default as FluidText } from './FluidText.svelte';

/** Native `<button>` or `<a href>` with a live fluid core behind Snell-refracting liquid glass on the shared host context. */
export { default as FluidButton } from './FluidButton.svelte';

/** Generalized non-clickable Liquid Glass fluid-filled container (`div`, `nav`, `section`, `aside`, `header`, `footer`, `article`) on the shared host context. */
export { default as LiquidContainer } from './LiquidContainer.svelte';

/** Native `<button>` or `<a href>` backed by a Rayleigh–Lamb capillary metaball droplet (`glass`, `mercury`, `gel`, `fluid`) on the shared host context. */
export { default as MetaballButton } from './MetaballButton.svelte';

/** Generalized non-clickable Rayleigh–Lamb capillary metaball container (`div`, `nav`, `section`, `aside`, `header`, `footer`, `article`) on the shared host context. */
export { default as MetaballContainer } from './MetaballContainer.svelte';

// Interface primitives on the shared WebGL2 host. Without
// WebGL2 each falls back to a plain native control.
export { default as InkPaper } from './InkPaper.svelte';

/** @deprecated Prefer `<FluidButton>` for liquid-glass fluid buttons. */
export { default as LiquidButton } from './LiquidButton.svelte';

export { default as LiquidSegmented } from './LiquidSegmented.svelte';

export { default as LiquidDropZone } from './LiquidDropZone.svelte';

export { default as LiquidCaustics } from './LiquidCaustics.svelte';

export { default as LiquidToggle } from './LiquidToggle.svelte';

export { default as EnamelText } from './EnamelText.svelte';

export { FluidEngine, type FluidEngineOptions } from './engine/FluidEngine.js';
export { MetaballEngine } from './engine/metaball/MetaballEngine.js';
export {
	isWebGLAvailable,
	WebGLUnavailableError,
	type WebGLUnavailableReason,
	type ContextProbeAttributes
} from './engine/gl-support.js';
export type {
	FluidConfig,
	FluidHandle,
	PerformanceAction,
	PerformanceState,
	PerformanceTier,
	PresetSplat,
	RGB,
	ToneMapping,
	PointerMode,
	DissipationCurve,
	InitialSplatDistribution,
	DyeAdvection,
	DyeMixMode,
	InitialFillMode,
	InitialFillConfig,
	RevealCoverFit,
	ContainerShape,
	Obstruction,
	StickyMask,
	Vec2,
	FlowMode,
	FlowBoundary,
	FlowBoundaryKind,
	FlowSourceKind,
	FlowProfile,
	FlowScalarName,
	FlowAdvection,
	FlowVisualizationField,
	FlowTransfer,
	FlowSource,
	FlowPulse,
	FlowDyeCycle,
	FlowOutlet,
	FlowScalarField,
	FlowForce,
	FlowGridField,
	PrescribedFlowField,
	FlowVisualization,
	FlowConfig,
	FluidProps,
	PresetBaseProps,
	InteractivePresetProps,
	FluidBackgroundProps,
	FluidRevealProps,
	FluidDistortionProps,
	FluidStickProps,
	FluidTextProps,
	FluidButtonVariant,
	FluidButtonShape,
	FluidButtonSize,
	FluidButtonMotion,
	FluidButtonPalette,
	FluidButtonFilter,
	FluidButtonProps,
	InkBrush,
	InkPaperProps,
	LiquidTone,
	LiquidButtonProps,
	LiquidSegmentedOption,
	LiquidSegmentedProps,
	LiquidDropZoneProps,
	LiquidCausticsProps,
	LiquidToggleProps,
	EnamelTextProps,
	MetaballMaterial,
	MetaballLook,
	MetaballCursorMode,
	MetaballShape,
	MetaballTone,
	MetaballRect,
	MetaballLabelTransform,
	MetaballConfig,
	MetaballEngineOptions,
	MetaballButtonSize,
	MetaballButtonProps,
	ContainerTag,
	LiquidContainerProps,
	MetaballContainerProps
} from './engine/types.js';
// Deprecated helper re-exports. Thin wrappers (not `export { } from`) so the
// `@deprecated` tag lives on the root declaration, in the emitted .d.ts and in
// editors, while the library's own components keep importing `rng.ts` untagged.
import * as rngImpl from './engine/rng.js';
import type { GetContextOptions as GetContextOptionsImpl } from './engine/gl-support.js';
import type { RGB } from './engine/types.js';

/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. */
export type Rng = rngImpl.Rng;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. */
export type GetContextOptions = GetContextOptionsImpl;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. Mulberry32 seedable 32-bit PRNG. */
export const mulberry32: (seed: number) => Rng = rngImpl.mulberry32;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. Random unsigned 32-bit seed. */
export const randomSeed: () => number = rngImpl.randomSeed;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. Random splat colour (0-1) from a seeded RNG. */
export const generateColor: (rng: Rng) => RGB = rngImpl.generateColor;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. HSV (0-1) to RGB (0-1). */
export const HSVtoRGB: (h: number, s: number, v: number) => RGB = rngImpl.HSVtoRGB;
/** @deprecated Internal helper, not part of the supported API. Will be removed in 2.0. 0-255 RGB to 0-1 RGB. */
export const normalizeColor: (input: RGB) => RGB = rngImpl.normalizeColor;

// Preset wrapper components — opinionated, hard-coded `<Fluid />`
// configurations for common visual themes. See `src/lib/presets/`.
export { default as Afterglow, type AfterglowProps, type AfterglowVariant } from './presets/Afterglow.svelte';
export { default as FuzzyLiquid, type FuzzyLiquidProps } from './presets/FuzzyLiquid.svelte';
export { default as LavaLamp, type LavaLampProps } from './presets/LavaLamp.svelte';
export { default as Plasma, type PlasmaProps } from './presets/Plasma.svelte';
export { default as InkInWater, type InkInWaterProps } from './presets/InkInWater.svelte';
export { default as FrozenSwirl, type FrozenSwirlProps } from './presets/FrozenSwirl.svelte';
export { default as Aurora, type AuroraProps } from './presets/Aurora.svelte';
export { default as CircularFluid, type CircularFluidProps } from './presets/CircularFluid.svelte';
export { default as FrameFluid, type FrameFluidProps } from './presets/FrameFluid.svelte';
export { default as AnnularFluid, type AnnularFluidProps } from './presets/AnnularFluid.svelte';
export { default as SvgPathFluid, type SvgPathFluidProps } from './presets/SvgPathFluid.svelte';
export { default as Toroidal, type ToroidalProps } from './presets/Toroidal.svelte';
export { default as GasFlare, type GasFlareProps } from './presets/GasFlare.svelte';
export { default as Venturi, type VenturiProps } from './presets/Venturi.svelte';
export { default as Karman, type KarmanProps } from './presets/Karman.svelte';
export { default as TeslaValve, type TeslaValveProps } from './presets/TeslaValve.svelte';
