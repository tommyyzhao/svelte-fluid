<!--
  svelte-fluid — Aurora preset

  Visual intent: northern lights — green, magenta, and pale-blue ribbons
  layered across a deep night sky. Five horizontal-band splats give the
  initial composition a sideways push, then velocity dissipation lets the
  bands settle into a luminous steady wash; high bloom and sunrays
  produce the characteristic glow.

  The pinned configuration lives in `registry.ts` (AURORA_CONFIG); see that
  file and ADR-0040. Note `sunraysWeight: 1.4` is intentionally above the
  whiteout-resistant ceiling — the slow brightening wash is the desired look.
-->

<script lang="ts" module>
	export type { AuroraProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { AuroraProps, FluidHandle } from '../engine/types.js';
	import { AURORA_CONFIG } from './registry.js';

	let {
		width,
		height,
		maxPixelRatio,
		maxFps,
		class: className,
		style,
		seed,
		lazy,
		splatOnHover = true,
		'aria-label': ariaLabel,
		backColor
	}: AuroraProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...AURORA_CONFIG}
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
	backColor={backColor ?? AURORA_CONFIG.backColor}
/>
