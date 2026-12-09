<!--
  svelte-fluid — FuzzyLiquid preset

  Visual intent: macro-still, micro-diffusive fuzzy liquid with dreamy AgX
  highlight roll-off and soft bloom. Opens from a warm glowing procedural fill
  with tiny calm micro-movements and velvety semi-Lagrangian diffusion (no big
  curls or vortexes), slowly cools along an asymptotic tail over ~5.5s, then
  locks at exact zero decay without darkening to black.

  The pinned configuration lives in `registry.ts` (FUZZY_LIQUID_CONFIG).
-->

<script lang="ts" module>
	export type { FuzzyLiquidProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { FuzzyLiquidProps, FluidHandle } from '../engine/types.js';
	import { FUZZY_LIQUID_CONFIG } from './registry.js';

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
		transparent,
		'aria-label': ariaLabel,
		backColor
	}: FuzzyLiquidProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...FUZZY_LIQUID_CONFIG}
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
	{transparent}
	aria-label={ariaLabel}
	backColor={backColor ?? FUZZY_LIQUID_CONFIG.backColor}
/>
