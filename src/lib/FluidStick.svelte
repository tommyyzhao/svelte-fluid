<!--
  svelte-fluid — FluidStick component

  Fluid simulation where dye "sticks" to a mask shape (text or SVG path).
  The mask modulates three physics shaders: advection (reduced dissipation
  so dye persists on the mask), pressure (artificial repulsion so fluid
  flows around the shape), and splat (amplified intensity so more dye
  deposits on the mask).

  Unlike container shapes which *confine* fluid, sticky masks *attract*
  and retain dye while the fluid flows freely everywhere.
-->

<script lang="ts" module>
	export type { FluidStickProps } from './engine/types.js';
</script>

<script lang="ts">
	import type { FluidStickProps, FluidHandle, StickyMask } from './engine/types.js';
	import { onMount } from 'svelte';
	import Fluid from './Fluid.svelte';
	import { forwardFluidHandle } from './engine/performance-governor.js';
	import { prefersReducedMotion, watchReducedMotion } from './engine/reduced-motion.js';

	let {
		text,
		font = 'bold 72px sans-serif',
		d,
		maskViewBox,
		maskFillRule,
		maskResolution = 512,
		maskBlur = 4,
		maskPadding,
		// Deprecated aliases (strength/stickyPressureAmount/amplify): the
		// FluidConfig-named prop wins when both are given.
		strength = 0.95,
		stickyStrength,
		stickyPressureAmount = 0.15,
		stickyPressure,
		amplify = 2.0,
		stickyAmplify,
		autoAnimate = true,
		autoAnimateSpeed = 2.0,
		autoAnimateDuration = 5.0,
		lazy = false,
		autoPause = true,
		width,
		height,
		class: className,
		style,
		// Sticky uses multiplicative dissipation (like REVEAL mode).
		// 0.98 = 2%/frame off-mask fade — trails visible ~1-2s, matching
		// standard Fluid feel. On-mask (strength 0.95): mix → 0.999,
		// dye persists ~74% after 5s.
		densityDissipation = 0.98,
		velocityDissipation = 0.2,
		curl = 20,
		splatRadius = 0.35,
		splatForce = 2200,
		shading = true,
		colorful = true,
		bloom = false,
		sunrays = false,
		initialSplatCount = 20,
		backColor = { r: 0, g: 0, b: 0 },
		transparent = false,
		autoSplatRate = 0.4,
		autoSplatCount = 3,
		autoSplatSwirl = 500,
		autoSplatBandHeight = 0.92,
		pointerInput = true,
		splatOnHover = true,
		...fluidProps
	}: FluidStickProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	let reduced = $state(prefersReducedMotion());

	let stickyMask = $derived.by((): StickyMask => ({
		text,
		font,
		d,
		viewBox: maskViewBox,
		fillRule: maskFillRule,
		maskResolution,
		blur: maskBlur,
		padding: maskPadding,
	}));

	// Auto-animate: Lissajous curve deposits dye before user interaction
	let autoAnimateRaf: number | undefined;
	let prevX = 0.5;
	let prevY = 0.5;
	let userInteracted = false;

	function onPointerActivity() {
		userInteracted = true;
	}

	function startAutoAnimate() {
		let elapsed = 0;
		let previousReadyFrame: number | undefined;

		function tick(now: number) {
			if (userInteracted) {
				autoAnimateRaf = undefined;
				return;
			}
			// Wait for the engine, and while it is paused offscreen
			if (!inner || inner.handle.isPaused) {
				previousReadyFrame = undefined;
				autoAnimateRaf = requestAnimationFrame(tick);
				return;
			}
			const firstFrame = previousReadyFrame === undefined;
			const dtMs =
				previousReadyFrame === undefined ? 1000 / 60 : Math.min(50, Math.max(0, now - previousReadyFrame));
			if (previousReadyFrame !== undefined) elapsed += (now - previousReadyFrame) * 0.001;
			previousReadyFrame = now;
			if (autoAnimateDuration > 0 && elapsed > autoAnimateDuration) {
				autoAnimateRaf = undefined;
				return;
			}
			const frameScale = Math.min(2, Math.max(0.25, (dtMs * 60) / 1000));
			const t = elapsed * autoAnimateSpeed;
			const x = 0.5 - 0.45 * Math.sin(3.0 * t - 2);
			const y = 0.5 + 0.15 * Math.sin(2.5 * t) + 0.12 * Math.cos(2.0 * t);
			if (firstFrame) {
				prevX = x;
				prevY = y;
			}
			const dx = (900 * (x - prevX)) / frameScale;
			const dy = (900 * (y - prevY)) / frameScale;
			prevX = x;
			prevY = y;
			// Color-cycling splats: on-mask dye accumulates vivid
			// rainbow hues, off-mask fades once animation stops
			const hue = t * 2.0;
			const amp = 1.5 * frameScale;
			const r = amp * (Math.sin(hue) * 0.5 + 0.5);
			const g = amp * (Math.sin(hue + 2.094) * 0.5 + 0.5);
			const b = amp * (Math.sin(hue + 4.189) * 0.5 + 0.5);
			inner.handle.splat(x, y, dx, dy, { r, g, b });
			autoAnimateRaf = requestAnimationFrame(tick);
		}
		autoAnimateRaf = requestAnimationFrame(tick);
	}

	// Live reduced-motion toggle (ADR 0085).
	$effect(() => {
		if (!autoAnimate || reduced) return;
		startAutoAnimate();
		return () => {
			if (autoAnimateRaf != null) cancelAnimationFrame(autoAnimateRaf);
			autoAnimateRaf = undefined;
		};
	});

	onMount(() => watchReducedMotion((v) => (reduced = v)));

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="svelte-fluid-stick {className ?? ''}"
	style:width={width != null ? `${width}px` : undefined}
	style:height={height != null ? `${height}px` : undefined}
	{style}
	role={text ? 'img' : undefined}
	aria-label={text || undefined}
	onpointerdown={onPointerActivity}
	onpointermove={onPointerActivity}
>
	<Fluid
		bind:this={inner}
		sticky={true}
		{stickyMask}
		stickyStrength={stickyStrength ?? strength}
		stickyPressure={stickyPressure ?? stickyPressureAmount}
		stickyAmplify={stickyAmplify ?? amplify}
		{densityDissipation}
		{velocityDissipation}
		{curl}
		{splatRadius}
		{splatForce}
		{shading}
		{colorful}
		{bloom}
		{sunrays}
		{initialSplatCount}
		{backColor}
		{transparent}
		{autoSplatRate}
		{autoSplatCount}
		{autoSplatSwirl}
		{autoSplatBandHeight}
		{pointerInput}
		{splatOnHover}
		{lazy}
		{autoPause}
		{...fluidProps}
	/>
</div>

<style>
	.svelte-fluid-stick {
		width: 100%;
		height: 100%;
		position: relative;
	}
</style>
