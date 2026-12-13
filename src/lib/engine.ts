/*
 * svelte-fluid/engine — framework-agnostic WebGL fluid engine (ADR 0133).
 * Zero Svelte imports in runtime or declarations; safe for vanilla TS/JS,
 * React, Vue, Astro, or any bundler without a `.svelte` loader.
 */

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
	MetaballMaterial,
	MetaballLook,
	MetaballCursorMode,
	MetaballShape,
	MetaballTone,
	MetaballRect,
	MetaballLabelTransform,
	MetaballConfig,
	MetaballEngineOptions
} from './engine/engine-types.js';
