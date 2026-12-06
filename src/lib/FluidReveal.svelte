<!--
  svelte-fluid — FluidReveal component

  Fluid simulation as an opacity mask over slotted content. Cursor
  movement injects dye, and the REVEAL display shader converts dye
  intensity to transparency — "revealing" the children underneath.

  The canvas sits on top of the content (z-index 1). Where the shader
  outputs alpha < 1, browser compositing shows the content below.

  See ADR-0027 for design rationale.

  Contrast: the children are plain DOM, so their contrast is the consumer's
  text colour vs the page. Fully revealed pixels (cover alpha < 0.1) keep >= 80%
  of it (measured). The cover/fringe is a deliberate partial state and is not
  AA-guaranteed; reduced motion drops the cover entirely (ADR-0086).
-->

<script lang="ts" module>
	export type { FluidRevealProps } from './engine/types.js';
</script>

<script lang="ts">
	import type { FluidRevealProps, FluidHandle, RGB } from './engine/types.js';
	import { onMount } from 'svelte';
	import Fluid from './Fluid.svelte';
	import { forwardFluidHandle } from './engine/performance-governor.js';
	import { watchReducedMotion } from './engine/reduced-motion.js';

	let {
		// Deprecated aliases (sensitivity/curve/autoReveal*/coverColor/accentColor/
		// fringeColor/fadeSpeed): the FluidConfig-named prop wins when both are given.
		sensitivity = 0.1,
		revealSensitivity,
		curve = 0.5,
		revealCurve,
		fadeBack = true,
		fadeSpeed,
		autoReveal = false,
		autoRevealSpeed = 1.0,
		autoAnimate,
		autoAnimateSpeed,
		lazy = false,
		autoPause = true,
		width,
		height,
		class: className,
		style,
		children,
		// Reveal-friendly defaults (consumer can override).
		// curl=0 skips vorticity passes; pressure=1.0 disables pressure
		// relaxation for clean laminar flow (matches Ascend-Fluid reference);
		// multiplicative dissipation (activated by reveal=true) matches
		// the reference physics.
		densityDissipation: densityDissipationProp,
		splatRadius = 0.2,
		splatOnHover = false,
		initialSplatCount = 0,
		bloom = false,
		sunrays = false,
		shading = false,
		velocityDissipation = 0.98,
		pressure = 1.0,
		curl = 0,
		openBoundary = true,
		pointerInput = false,
		backColor = { r: 0, g: 0, b: 0 },
		coverColor,
		revealCoverColor,
		revealCoverImageUrl,
		accentColor,
		revealAccentColor,
		fringeColor,
		revealFringeColor,
		poster,
		...fluidProps
	}: FluidRevealProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	let canvasWrapperEl: HTMLDivElement | undefined = $state(undefined);
	const resolvedAutoAnimate = $derived(autoAnimate ?? autoReveal);
	const resolvedAutoAnimateSpeed = $derived(autoAnimateSpeed ?? autoRevealSpeed);
	// Reduced motion: drop the cover canvas so the content is shown still, in full.
	// Start false so SSR and client hydration match; watchReducedMotion updates on mount.
	let reduced = $state(false);

	// ---- Pointer-driven reveal splats ----
	// The display shader blends coverColor → accentColor based on dye
	// intensity, so the dye only needs to provide nonzero intensity for
	// the reveal threshold — the actual RGB doesn't affect output color.
	// White dye gives maximum intensity per splat.
	const revealDye: RGB = { r: 1, g: 1, b: 1 };
	// Pixel-based velocity to match Ascend-Fluid reference.
	// Ascend uses 5× pixel delta for mouse, 8× for touch.
	// The old approach (normalized delta × 6000) was canvas-size-dependent —
	// small canvases produced disproportionately high velocities.
	const MOUSE_FORCE = 5;
	const TOUCH_FORCE = 8;
	let prevClientX = -1;
	let prevClientY = -1;

	function handlePointerMove(e: PointerEvent) {
		const rect = canvasWrapperEl?.getBoundingClientRect();
		if (!rect || !inner) return;
		const x = (e.clientX - rect.left) / rect.width;
		// Flip to GL space (0 = bottom, 1 = top) — engine.splat() expects this.
		const y = 1.0 - (e.clientY - rect.top) / rect.height;
		if (prevClientX < 0) {
			prevClientX = e.clientX;
			prevClientY = e.clientY;
			return;
		}
		const force = e.pointerType === 'touch' ? TOUCH_FORCE : MOUSE_FORCE;
		const dx = (e.clientX - prevClientX) * force;
		const dy = -(e.clientY - prevClientY) * force;
		prevClientX = e.clientX;
		prevClientY = e.clientY;
		inner.handle.splat(x, y, dx, dy, revealDye);
	}

	function handlePointerLeave() {
		prevClientX = -1;
		prevClientY = -1;
	}

	// ---- Auto-reveal animation ----
	let autoRevealRaf: number | undefined;
	let autoRevealPrevX = 0.5;
	let autoRevealPrevY = 0.5;
	let userInteracted = false;

	function startAutoReveal() {
		let elapsed = 0;
		let previousReadyFrame: number | undefined;
		function tick(now: number) {
			if (userInteracted) {
				autoRevealRaf = undefined;
				return;
			}
			// inner may not be bound on the first tick, or the engine paused offscreen — keep retrying
			if (!inner || inner.handle.isPaused) {
				previousReadyFrame = undefined;
				autoRevealRaf = requestAnimationFrame(tick);
				return;
			}
			const firstFrame = previousReadyFrame === undefined;
			const dtMs =
				previousReadyFrame === undefined ? 1000 / 60 : Math.min(50, Math.max(0, now - previousReadyFrame));
			if (previousReadyFrame !== undefined) elapsed += now - previousReadyFrame;
			previousReadyFrame = now;
			const frameScale = Math.min(2, Math.max(0.25, (dtMs * 60) / 1000));
			const t = elapsed * 0.001 * resolvedAutoAnimateSpeed;
			const x = 0.5 + 0.25 * Math.cos(0.7 * t) * Math.sin(0.9 * t);
			const y = 0.5 + 0.15 * Math.sin(1.1 * t);
			if (firstFrame) {
				autoRevealPrevX = x;
				autoRevealPrevY = y;
			}
			const dx = (800 * (x - autoRevealPrevX)) / frameScale;
			const dy = (800 * (y - autoRevealPrevY)) / frameScale;
			autoRevealPrevX = x;
			autoRevealPrevY = y;
			// High-intensity white — dye color doesn't matter for reveal, only intensity
			const dose = 10 * frameScale;
			inner.handle.splat(x, y, dx, dy, { r: dose, g: dose, b: dose });
			autoRevealRaf = requestAnimationFrame(tick);
		}
		autoRevealRaf = requestAnimationFrame(tick);
	}

	function handleInteraction() {
		if (userInteracted) return;
		userInteracted = true;
		if (autoRevealRaf != null) {
			cancelAnimationFrame(autoRevealRaf);
			autoRevealRaf = undefined;
		}
	}

	// Multiplicative dissipation: 1.0 = no fade, 0.995 = slow fade.
	// Precedence: fadeSpeed > densityDissipation prop > fadeBack default.
	const dissipation = $derived(
		fadeSpeed !== undefined
			? fadeSpeed
			: densityDissipationProp !== undefined
				? densityDissipationProp
				: fadeBack
					? 0.995
					: 1.0
	);

	// Live reduced-motion toggle: the cover is hidden and auto-reveal stops while
	// reduced (ADR 0085); both come back when the preference clears.
	$effect(() => {
		if (!resolvedAutoAnimate || reduced) return;
		startAutoReveal();
		return () => {
			if (autoRevealRaf != null) cancelAnimationFrame(autoRevealRaf);
			autoRevealRaf = undefined;
		};
	});

	onMount(() => {
		const stopReduced = watchReducedMotion((v) => (reduced = v));

		const wrapper = canvasWrapperEl;
		if (wrapper) {
			// Pointer-driven reveal splats
			wrapper.addEventListener('pointermove', handlePointerMove);
			wrapper.addEventListener('pointerleave', handlePointerLeave);
			// Stop auto-reveal on first user interaction
			wrapper.addEventListener('pointerdown', handleInteraction);
			wrapper.addEventListener('touchstart', handleInteraction, { passive: true });
		}

		return () => {
			stopReduced();
			if (autoRevealRaf != null) cancelAnimationFrame(autoRevealRaf);
			if (wrapper) {
				wrapper.removeEventListener('pointermove', handlePointerMove);
				wrapper.removeEventListener('pointerleave', handlePointerLeave);
				wrapper.removeEventListener('pointerdown', handleInteraction);
				wrapper.removeEventListener('touchstart', handleInteraction);
			}
		};
	});

	/** Imperative API forwarded to the inner Fluid. */
	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<div
	class={`svelte-fluid-reveal ${className ?? ''}`.trim()}
	{style}
	style:width={width != null ? `${width}px` : undefined}
	style:height={height != null ? `${height}px` : undefined}
>
	<div class="svelte-fluid-reveal__content">
		{@render children?.()}
	</div>
	<div class="svelte-fluid-reveal__canvas" class:reduced bind:this={canvasWrapperEl}>
		<Fluid
			bind:this={inner}
			reveal={true}
			revealSensitivity={revealSensitivity ?? sensitivity}
			revealCurve={revealCurve ?? curve}
			revealCoverColor={revealCoverColor ?? coverColor}
			{revealCoverImageUrl}
			revealAccentColor={revealAccentColor !== undefined ? revealAccentColor : accentColor}
			revealFringeColor={revealFringeColor !== undefined ? revealFringeColor : fringeColor}
			poster={poster ?? revealCoverImageUrl ?? undefined}
			densityDissipation={dissipation}
			{splatRadius}
			{splatOnHover}
			{initialSplatCount}
			{bloom}
			{sunrays}
			{shading}
			{velocityDissipation}
			{pressure}
			{curl}
			{openBoundary}
			{pointerInput}
			{backColor}
			{lazy}
			{autoPause}
			{...fluidProps}
		/>
	</div>
</div>

<style>
	.svelte-fluid-reveal {
		position: relative;
		overflow: hidden;
		width: 100%;
		height: 100%;
	}
	.svelte-fluid-reveal__content {
		position: relative;
		z-index: 0;
		width: 100%;
		height: 100%;
	}
	.svelte-fluid-reveal__canvas {
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: auto;
	}
	/* prefers-reduced-motion: no cover, so nothing is hidden or intercepted. */
	.svelte-fluid-reveal__canvas.reduced {
		display: none;
	}
</style>
