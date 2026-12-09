<!--
  svelte-fluid — FuzzyLiquid preset

  Visual intent: soft, fuzzy, dynamically mixing liquid plumes with dreamy AgX
  highlight roll-off and rich bloom. Stratified broad plumes diffuse smoothly
  through semi-Lagrangian advection and lively curl, cool gently over ~3.2s,
  then lock decay to exact zero so the mixed cloud holds indefinitely without
  darkening to black. Hovering stirs velocity-only; click-dragging paints soft
  ribbons.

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
