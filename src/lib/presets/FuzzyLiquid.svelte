<!--
  svelte-fluid — FuzzyLiquid preset

  Visual intent: macro-still, dusty pastel watercolor clouds carved with crisp,
  fractal lace micro-ruffles along every color boundary (zero viscosity + high
  vorticity confinement `curl: 30`, `vorticityAdaptive: 0.35`, MacCormack
  advection, AgX roll-off, and soft bloom). Cools gently over ~3.5s then locks
  decay to exact zero without darkening to black on hover.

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
