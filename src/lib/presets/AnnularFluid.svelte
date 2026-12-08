<!--
  svelte-fluid — AnnularFluid preset

  Visual intent: a ring-vortex of fluid contained between two concentric
  circles. The simulation enforces the annular boundary — velocity and
  dye are zeroed inside the inner circle and outside the outer circle
  after every physics pass.

  The pinned configuration lives in `registry.ts` (ANNULAR_FLUID_CONFIG); see
  that file and ADR-0040. The annulus is centered at (0.5, 0.5) with
  innerRadius 0.15 and outerRadius 0.45; eight tangential jets seed a
  counter-clockwise ring vortex.
-->

<script lang="ts" module>
	export type { AnnularFluidProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { AnnularFluidProps, FluidHandle } from '../engine/types.js';
	import { ANNULAR_FLUID_CONFIG } from './registry.js';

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
	}: AnnularFluidProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...ANNULAR_FLUID_CONFIG}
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
	backColor={backColor ?? ANNULAR_FLUID_CONFIG.backColor}
	transparent={transparent ?? ANNULAR_FLUID_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
