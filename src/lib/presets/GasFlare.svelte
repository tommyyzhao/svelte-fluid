<!--
  svelte-fluid — GasFlare preset

  Visual intent: a live buoyant gas flame rising into still air, whose base
  tracks the user's cursor instead of injecting random hover splats.

  Honest note: this is a qualitative incompressible jet/plume scene. The
  solver captures entrainment, advection, thermal diffusion, radiative
  cooling, and scalar buoyancy; it does not solve combustion chemistry,
  compressibility, soot, or heat release.

  The pinned base configuration lives in `registry.ts` (GAS_FLARE_CONFIG).
-->

<script lang="ts" module>
	export type { GasFlareProps } from '../engine/types.js';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { FlowConfig, GasFlareProps, FluidHandle } from '../engine/types.js';
	import { GAS_FLARE_CONFIG } from './registry.js';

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
		splatOnHover = false,
		'aria-label': ariaLabel,
		backColor
	}: GasFlareProps = $props();

	const REST_X = 0.5;
	const REST_Y = 0.16;
	const HALF_WIDTH = 0.032;

	let hostEl = $state<HTMLDivElement | undefined>(undefined);
	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	let originX = $state(REST_X);
	let originY = $state(REST_Y);

	const liveFlow = $derived.by((): FlowConfig => {
		const base = GAS_FLARE_CONFIG.flow!;
		const primary = base.sources?.[0];
		if (!primary || primary.kind !== 'line') return base;
		if (originX === REST_X && originY === REST_Y) return base;
		const left = Math.max(0.02, originX - HALF_WIDTH);
		const right = Math.min(0.98, originX + HALF_WIDTH);
		return {
			...base,
			sources: [
				{
					...primary,
					from: { x: left, y: originY },
					to: { x: right, y: originY }
				},
				...(base.sources?.slice(1) ?? [])
			]
		};
	});

	onMount(() => {
		const el = hostEl;
		if (!el) return;
		let returnRaf = 0;

		const cancelReturn = () => {
			if (returnRaf) {
				cancelAnimationFrame(returnRaf);
				returnRaf = 0;
			}
		};

		const updateOrigin = (e: PointerEvent) => {
			if (!pointerInput) return;
			const rect = el.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			cancelReturn();
			const nx = (e.clientX - rect.left) / rect.width;
			const ny = 1 - (e.clientY - rect.top) / rect.height;
			originX = Math.max(0.06, Math.min(0.94, nx));
			originY = Math.max(0.08, Math.min(0.86, ny));
		};

		const returnHome = () => {
			if (!pointerInput) return;
			cancelReturn();
			const startX = originX;
			const startY = originY;
			if (Math.abs(startX - REST_X) < 0.001 && Math.abs(startY - REST_Y) < 0.001) {
				originX = REST_X;
				originY = REST_Y;
				return;
			}
			const t0 = performance.now();
			const duration = 280;
			const step = (now: number) => {
				const p = Math.min(1, (now - t0) / duration);
				const ease = 1 - (1 - p) * (1 - p) * (1 - p);
				originX = startX + (REST_X - startX) * ease;
				originY = startY + (REST_Y - startY) * ease;
				if (p < 1) {
					returnRaf = requestAnimationFrame(step);
				} else {
					returnRaf = 0;
					originX = REST_X;
					originY = REST_Y;
				}
			};
			returnRaf = requestAnimationFrame(step);
		};

		el.addEventListener('pointermove', updateOrigin, { passive: true });
		el.addEventListener('pointerdown', updateOrigin, { passive: true });
		el.addEventListener('pointerleave', returnHome, { passive: true });
		el.addEventListener('pointercancel', returnHome, { passive: true });

		return () => {
			cancelReturn();
			el.removeEventListener('pointermove', updateOrigin);
			el.removeEventListener('pointerdown', updateOrigin);
			el.removeEventListener('pointerleave', returnHome);
			el.removeEventListener('pointercancel', returnHome);
		};
	});

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<div
	bind:this={hostEl}
	class={`gas-flare-host ${className ?? ''}`.trim()}
	style:width={width != null ? `${width}px` : undefined}
	style:height={height != null ? `${height}px` : undefined}
	{style}
>
	<Fluid
		bind:this={inner}
		{...GAS_FLARE_CONFIG}
		flow={liveFlow}
		{maxPixelRatio}
		{maxFps}
		{seed}
		{lazy}
		pointerInput={pointerInput && splatOnHover}
		{splatOnHover}
		aria-label={ariaLabel}
		backColor={backColor ?? GAS_FLARE_CONFIG.backColor}
	/>
</div>

<style>
	.gas-flare-host {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
</style>
