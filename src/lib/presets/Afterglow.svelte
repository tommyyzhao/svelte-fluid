<!--
  svelte-fluid — Afterglow preset

  Visual intent: Big Bang cooling into a relic tapestry — opens in a luminous,
  homogeneous incandescent glow, cools gently across the filmic/ramp shoulder
  into sweeping marbled filaments, then locks decay to zero. Moving the cursor
  stirs and accelerates the locked fluid (zero new splats, zero further decay),
  kept crisp by 2nd-order MacCormack dye advection.

  Supports two visual modes via `variant`:
  - `'marbling'` (default): curated cosmic-silk RGB marbling with AgX tone mapping.
  - `'thermal'`: scalar energy field mapped through an HDR hot-white → gold → crimson → indigo ramp.
-->

<script lang="ts" module>
	export type { AfterglowProps, AfterglowVariant } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { AfterglowProps, FluidHandle } from '../engine/types.js';
	import { AFTERGLOW_CONFIG } from './registry.js';
	import { AFTERGLOW_THERMAL_CONFIG } from './registry.js';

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
		pointerMode = 'stir',
		ambientDrift = 0,
		variant = 'marbling',
		'aria-label': ariaLabel,
		backColor
	}: AfterglowProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	const thermal = $derived(variant === 'thermal');

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...AFTERGLOW_CONFIG}
	initialFill={thermal ? AFTERGLOW_THERMAL_CONFIG.initialFill : AFTERGLOW_CONFIG.initialFill}
	densityLockTarget={thermal ? AFTERGLOW_THERMAL_CONFIG.densityLockTarget : AFTERGLOW_CONFIG.densityLockTarget}
	colorRamp={thermal ? AFTERGLOW_THERMAL_CONFIG.colorRamp : null}
	colorRampRange={thermal ? AFTERGLOW_THERMAL_CONFIG.colorRampRange : undefined}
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
	{pointerMode}
	{ambientDrift}
	aria-label={ariaLabel}
	backColor={backColor ?? AFTERGLOW_CONFIG.backColor}
/>
