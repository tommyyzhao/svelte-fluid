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
		backColor,
		transparent
	}: ToroidalProps = $props();

	let hostEl = $state<HTMLDivElement | undefined>(undefined);
	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	// Re-injected each interval; colors and tangential speed match the registry's ring splats,
	// while coordinates adapt to the live container aspect ratio so splats always land mid-ring.
	const PRESET_SPLATS = TOROIDAL_CONFIG.presetSplats ?? [];
	const RING_RADIUS = 0.315;
	const RING_SPEED = 300;

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);

	// Re-inject the 8 ring splats every 2 s with seeded positional jitter
	// so the pattern stays organic while pausing cleanly offscreen / under reduced motion.
	onMount(() => {
		const rng = mulberry32((untrack(() => seed) ?? randomSeed()) >>> 0);
		const id = setInterval(() => {
			if (!inner || inner.handle.isPaused) return;
			const rect = hostEl?.getBoundingClientRect();
			const aspect = rect && rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1.3;
			const count = PRESET_SPLATS.length;
			for (let i = 0; i < count; i++) {
				const s = PRESET_SPLATS[i];
				const theta = (i / count) * Math.PI * 2;
				const jx = ((rng() - 0.5) * 0.04) / aspect;
				const jy = (rng() - 0.5) * 0.04;
				const x = Math.max(0.02, Math.min(0.98, 0.5 + (RING_RADIUS / aspect) * Math.cos(theta) + jx));
				const y = Math.max(0.02, Math.min(0.98, 0.5 + RING_RADIUS * Math.sin(theta) + jy));
				const dx = -RING_SPEED * Math.sin(theta);
				const dy = RING_SPEED * Math.cos(theta);
				inner.handle.splat(x, y, dx, dy, s.color);
			}
		}, 2000);
		return () => clearInterval(id);
	});
</script>

<div
	bind:this={hostEl}
	class={`toroidal-host ${className ?? ''}`.trim()}
	style:width={width != null ? `${width}px` : undefined}
	style:height={height != null ? `${height}px` : undefined}
	{style}
>
	<Fluid
		bind:this={inner}
		{...TOROIDAL_CONFIG}
		{maxPixelRatio}
		{maxFps}
		{seed}
		{lazy}
		{splatOnHover}
		aria-label={ariaLabel}
		backColor={backColor ?? TOROIDAL_CONFIG.backColor}
		transparent={transparent ?? TOROIDAL_CONFIG.transparent}
		clipBackColor={transparent ? true : undefined}
	/>
</div>

<style>
	.toroidal-host {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
</style>
