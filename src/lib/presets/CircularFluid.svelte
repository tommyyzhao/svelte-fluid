<!--
  svelte-fluid — CircularFluid preset

  Visual intent: vivid swirling fluid contained inside a circle.
  The simulation enforces the circular boundary — velocity is zeroed
  outside after every physics pass and dye is masked after advection,
  so fluid accumulates and swirls strictly within the circle.

  The pinned configuration lives in `registry.ts` (CIRCULAR_FLUID_CONFIG);
  see that file and ADR-0040. The container circle is centered at (0.5, 0.5)
  with radius 0.45; eight inward compass jets seed a self-sustaining vortex.

  For a transparent background — showing the CSS parent background through the
  circle exterior — add `transparent`.
-->

<script lang="ts" module>
	export type { CircularFluidProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { CircularFluidProps, FluidHandle } from '../engine/types.js';
	import { CIRCULAR_FLUID_CONFIG } from './registry.js';

	let {
		width,
		height,
		maxPixelRatio,
		maxFps,
		class: className,
		style,
		seed,
		lazy,
		'aria-label': ariaLabel,
		splatOnHover = true,
		backColor,
		transparent
	}: CircularFluidProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...CIRCULAR_FLUID_CONFIG}
	{width}
	{height}
	{maxPixelRatio}
	{maxFps}
	class={className}
	{style}
	{seed}
	{lazy}
	{splatOnHover}
	aria-label={ariaLabel}
	backColor={backColor ?? CIRCULAR_FLUID_CONFIG.backColor}
	transparent={transparent ?? CIRCULAR_FLUID_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
