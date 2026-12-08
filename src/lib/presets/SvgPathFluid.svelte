<!--
  svelte-fluid — SvgPathFluid preset

  Visual intent: fluid flowing inside a bold ampersand "&"
  glyph, demonstrating text-mode container shapes. The letter is
  rasterized to a mask texture via Canvas 2D fillText, with evenodd
  fill rule so the counter (hole) in the glyph stays transparent.

  Random splats spawn via rejection sampling against the CPU-side mask.

  The pinned configuration lives in `registry.ts` (SVG_PATH_FLUID_CONFIG);
  see that file and ADR-0040.
-->

<script lang="ts" module>
	export type { SvgPathFluidProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { SvgPathFluidProps, FluidHandle } from '../engine/types.js';
	import { SVG_PATH_FLUID_CONFIG } from './registry.js';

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
	}: SvgPathFluidProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...SVG_PATH_FLUID_CONFIG}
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
	backColor={backColor ?? SVG_PATH_FLUID_CONFIG.backColor}
	transparent={transparent ?? SVG_PATH_FLUID_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
