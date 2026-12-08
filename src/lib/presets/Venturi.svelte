<!--
  svelte-fluid — Venturi preset

  Visual intent: Bernoulli's principle made visible. A gentle left-to-right
  pressure-gradient-style body force drives fluid through a wide channel that
  is squeezed through a central throat formed by two concave islands.
  Continuity forces the flow to accelerate through the constriction; the
  display maps velocity magnitude to a CFD-style color axis.

  The pinned configuration lives in `registry.ts` (VENTURI_CONFIG); see that
  file and ADR-0040 — the two obstruction islands (≈5.3:1 area contraction),
  the pressure-gradient force, and the speed/CFD visualization are defined
  there.
-->

<script lang="ts" module>
	export type { VenturiProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { VenturiProps, FluidHandle } from '../engine/types.js';
	import { VENTURI_CONFIG } from './registry.js';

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
		'aria-label': ariaLabel,
		backColor,
		transparent
	}: VenturiProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...VENTURI_CONFIG}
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
	aria-label={ariaLabel}
	backColor={backColor ?? VENTURI_CONFIG.backColor}
	transparent={transparent ?? VENTURI_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
