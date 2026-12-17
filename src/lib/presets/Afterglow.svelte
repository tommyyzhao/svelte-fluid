<!--
  svelte-fluid — Afterglow preset

  Visual intent: Big Bang cooling into a locked tapestry — opens with stratified
  giant colliding multi-splats that flood the canvas homogeneously, cools gently
  along an asymptotic exponential tail into rich marbled filaments, then locks
  decay to exact zero. By default (`pointerMode="hybrid"`), hovering stirs the
  locked tapestry velocity-only while click-dragging paints fine ribbons with a
  whisper of anti-whiteout cooling that immediately re-locks on release.

  Supports three opening modes via `variant`:
  - `'splats'` (default): stratified giant colliding multi-splats + AgX highlight roll-off.
  - `'marbling'`: procedural cosmic-silk RGB marbling (`initialFill`) with AgX tone mapping.
  - `'thermal'`: procedural energy field mapped through an HDR hot-white → gold → crimson → indigo ramp.
-->

<script lang="ts" module>
	export type { AfterglowProps, AfterglowVariant } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { AfterglowProps, FluidHandle } from '../engine/types.js';
	import { AFTERGLOW_CONFIG } from './registry.js';
	import { AFTERGLOW_MARBLING_CONFIG, AFTERGLOW_THERMAL_CONFIG } from './registry.js';

	let {
		width,
		height,
		maxPixelRatio,
		maxFps,
		class: className,
		style,
		seed,
		lazy,
		pointerInput = true,
		splatOnHover = true,
		pointerMode,
		interactionDensityDissipation,
		ambientDrift,
		variant = 'splats',
		transparent,
		'aria-label': ariaLabel,
		backColor,
		initialBackColor,
		initialBackColorDuration
	}: AfterglowProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	const variantConfig = $derived(
		variant === 'thermal'
			? AFTERGLOW_THERMAL_CONFIG
			: variant === 'marbling'
				? AFTERGLOW_MARBLING_CONFIG
				: AFTERGLOW_CONFIG
	);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...AFTERGLOW_CONFIG}
	{...(variant === 'splats' ? {} : variantConfig)}
	colorRamp={variant === 'thermal' ? AFTERGLOW_THERMAL_CONFIG.colorRamp : null}
	colorRampRange={variant === 'thermal' ? AFTERGLOW_THERMAL_CONFIG.colorRampRange : undefined}
	{width}
	{height}
	{maxPixelRatio}
	{maxFps}
	class={className}
	{style}
	{seed}
	{lazy}
	{pointerInput}
	{splatOnHover}
	pointerMode={pointerMode ?? variantConfig.pointerMode}
	interactionDensityDissipation={interactionDensityDissipation ?? variantConfig.interactionDensityDissipation}
	ambientDrift={ambientDrift ?? variantConfig.ambientDrift}
	{transparent}
	aria-label={ariaLabel}
	backColor={backColor ?? AFTERGLOW_CONFIG.backColor}
	initialBackColor={initialBackColor !== undefined ? initialBackColor : variantConfig.initialBackColor}
	initialBackColorDuration={initialBackColorDuration ?? variantConfig.initialBackColorDuration}
/>
