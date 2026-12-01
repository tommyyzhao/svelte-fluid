<!--
  svelte-fluid — Toroidal preset

  Visual intent: a violent full-spectrum storm circulating in a toroidal
  ring. Eight high-velocity dye blobs orbit inside an annular container
  with strong tangential velocity that seeds fierce counter-clockwise
  flow. Periodic re-injection every 2 s keeps the ring fed with fresh
  color and momentum.

  The pinned configuration lives in `registry.ts` (TOROIDAL_CONFIG); see
  that file and ADR-0040. The re-injection interval below is runtime
  behavior (not config) and reuses the registry's ring splats.
-->

<script lang="ts" module>
	export type { ToroidalProps } from '../engine/types.js';
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import { mulberry32, randomSeed } from '../engine/rng.js';
	import type { ToroidalProps, FluidHandle } from '../engine/types.js';
	import { TOROIDAL_CONFIG } from './registry.js';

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
	}: ToroidalProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	// Re-injected each interval; same ring splats the config seeds initially.
	const PRESET_SPLATS = TOROIDAL_CONFIG.presetSplats ?? [];

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);

	// Re-inject the 8 ring splats every 2 s with seeded positional jitter
	// so the pattern stays organic while pausing cleanly offscreen / under reduced motion.
	onMount(() => {
		const rng = mulberry32((untrack(() => seed) ?? randomSeed()) >>> 0);
		const id = setInterval(() => {
			if (!inner || inner.handle.isPaused) return;
			for (const s of PRESET_SPLATS) {
				const jx = (rng() - 0.5) * 0.04;
				const jy = (rng() - 0.5) * 0.04;
				inner.handle.splat(s.x + jx, s.y + jy, s.dx, s.dy, s.color);
			}
		}, 2000);
		return () => clearInterval(id);
	});
</script>

<Fluid
	bind:this={inner}
	{...TOROIDAL_CONFIG}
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
	backColor={backColor ?? TOROIDAL_CONFIG.backColor}
/>
