<!--
  svelte-fluid — FluidBackground component

  Full-viewport fluid canvas that sits behind page content, with
  automatic DOM element exclusion. The fluid physically cannot enter
  regions matched by the `exclude` CSS selector — velocity and dye
  are zeroed inside those zones every physics step.

  Implementation: measures excluded element bounding rects, generates
  an evenodd SVG path (outer viewport rect minus inner rounded-rect
  holes), and passes it as a `containerShape: 'svgPath'` to the
  engine's existing mask pipeline. An element that publishes an outline
  (`data-fluid-exclude-path` + `data-fluid-exclude-viewbox`) contributes
  that outline, mapped into its bounding rect, instead of a rectangle, so
  fluid can flow through the gaps of a non-rectangular silhouette. Mask
  rebuilds are throttled to at most one per 100 ms and skipped when the
  path string is unchanged.

  See ADR-0026 for design rationale and performance analysis.

  Contrast: the canvas is opaque and the text colour is the consumer's, so
  nothing is guaranteed by default (0.8.0 look). Opt in with `minContrast`
  (e.g. 4.5): every fluid pixel is then darkened/lightened until it meets that
  WCAG ratio against `contrastColor`, which defaults to the computed text
  colour of the content wrapper. Set it explicitly when text colours vary
  (ADR-0086).
-->

<script lang="ts" module>
	export type { FluidBackgroundProps } from './engine/types.js';
</script>

<script lang="ts">
	import type { FluidBackgroundProps, FluidHandle, ContainerShape, RGB } from './engine/types.js';
	import { onMount } from 'svelte';
	import Fluid from './Fluid.svelte';
	import { cssColorToRgb } from './engine/css-color.js';
	import { forwardFluidHandle } from './engine/performance-governor.js';
	import { parseViewBox, transformPath } from './engine/exclude-path.js';

	let {
		exclude: excludeSelector,
		excludeRadius = 16,
		excludePad = 0,
		class: className,
		style,
		children,
		// Background-optimized defaults (consumer can override).
		// Stick-in-water velocity coupling tracks actual cursor speed (~1.0x target
		// before Helmholtz projection), while a tight brush keeps wakes crisp behind
		// page content on the 64-grid full-viewport canvas.
		simResolution = 64,
		dyeResolution = 512,
		pressureIterations = 10,
		bloomIterations = 4,
		splatRadius = 0.075,
		splatForce = 2000,
		velocityDissipation = 0.45,
		autoSplatRate = 0,
		initialSplatCount = 0,
		backColor = { r: 8, g: 8, b: 16 },
		pointerTarget = 'window' as const,
		splatOnHover = false,
		splatOnClick = true,
		hoverDwellDelay = 3,
		hoverDwellDuration = 3,
		contrastColor,
		...fluidProps
	}: FluidBackgroundProps = $props();

	const MASK_RES = 512;
	const THROTTLE_MS = 100;

	let contentEl: HTMLDivElement | undefined = $state(undefined);
	let shape: ContainerShape | null = $state(null);
	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);
	let textColor = $state<RGB | undefined>(undefined);

	/** Build an SVG rounded-rect subpath for one exclusion zone. */
	function rrPath(x: number, y: number, w: number, h: number, r: number): string {
		r = Math.min(r, w / 2, h / 2);
		if (r <= 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
		return (
			`M${x + r},${y}H${x + w - r}` +
			`A${r},${r},0,0,1,${x + w},${y + r}V${y + h - r}` +
			`A${r},${r},0,0,1,${x + w - r},${y + h}H${x + r}` +
			`A${r},${r},0,0,1,${x},${y + h - r}V${y + r}` +
			`A${r},${r},0,0,1,${x + r},${y}Z`
		);
	}

	const OUTLINE = '[data-fluid-exclude-path]';

	/** Read an element's CSS corner radius (px), falling back to `excludeRadius` when unset/square. */
	function elementRadius(el: Element, fallback: number): number {
		if (typeof getComputedStyle !== 'function') return fallback;
		const raw = getComputedStyle(el).borderTopLeftRadius;
		if (!raw) return fallback;
		const parsed = Number.parseFloat(raw);
		if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
		return raw.endsWith('%') ? 9999 : parsed;
	}

	function buildPath(): string | null {
		if (!contentEl) return null;
		const outlines = contentEl.querySelectorAll(OUTLINE);
		if (!excludeSelector && outlines.length === 0) return null;
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const pad = excludePad;
		const r = excludeRadius;

		const q = (n: number) => Math.round(n);
		// A publisher inside an excluded element is already walled off by that
		// rectangle; a second subpath there would flip it back to fluid (evenodd).
		const inExcluded = (el: Element) => {
			if (!excludeSelector) return false;
			const a = el.parentElement?.closest(excludeSelector);
			return !!a && contentEl!.contains(a);
		};
		let d = `M0,0H${vw}V${vh}H0Z`;
		if (excludeSelector) {
			for (const el of contentEl.querySelectorAll(excludeSelector)) {
				if (el.matches(OUTLINE)) continue; // outline replaces the rectangle
				const b = el.getBoundingClientRect();
				const padMargin = Math.max(0, pad);
				if (
					b.bottom < -padMargin ||
					b.top > vh + padMargin ||
					b.right < -padMargin ||
					b.left > vw + padMargin
				)
					continue;
				const w = q(b.width + pad * 2);
				const h = q(b.height + pad * 2);
				if (w <= 0 || h <= 0) continue;
				const cornerR = elementRadius(el, r);
				d += rrPath(q(b.left - pad), q(b.top - pad), w, h, Math.max(0, cornerR + pad));
			}
		}
		for (const el of outlines) {
			if (inExcluded(el)) continue;
			const b = el.getBoundingClientRect();
			if (b.bottom < 0 || b.top > vh || b.right < 0 || b.left > vw) continue;
			const [x, y, w, h] = parseViewBox(el.getAttribute('data-fluid-exclude-viewbox'));
			// Same "xMidYMid meet" mapping the engine uses for a contain svgPath.
			const scale = Math.min(b.width / w, b.height / h);
			if (!(scale > 0)) continue;
			d += transformPath(
				el.getAttribute('data-fluid-exclude-path') ?? '',
				{
					scale,
					tx: q(b.left + (b.width - w * scale) / 2 - x * scale),
					ty: q(b.top + (b.height - h * scale) / 2 - y * scale)
				},
				1
			);
		}
		return d;
	}

	let prevD = '';
	function sync() {
		const d = buildPath();
		if (d === null) {
			if (shape !== null) {
				shape = null;
				prevD = '';
			}
			return;
		}
		if (d === prevD) return;
		prevD = d;
		shape = {
			type: 'svgPath',
			d,
			viewBox: [0, 0, window.innerWidth, window.innerHeight],
			fillRule: 'evenodd',
			maskResolution: MASK_RES
		};
	}

	let mounted = false;

	onMount(() => {
		mounted = true;
		sync();
		if (contentEl) textColor = cssColorToRgb(getComputedStyle(contentEl).color, backColor);

		let timer: ReturnType<typeof setTimeout> | undefined;
		const kick = () => {
			if (timer != null) return;
			timer = setTimeout(() => {
				timer = undefined;
				sync();
			}, THROTTLE_MS);
		};

		window.addEventListener('resize', kick);
		window.addEventListener('scroll', kick, { passive: true });

		// Detect content DOM changes (elements added/removed)
		const mo = new MutationObserver(kick);
		if (contentEl) {
			mo.observe(contentEl, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ['data-fluid-exclude-path', 'data-fluid-exclude-viewbox']
			});
		}

		return () => {
			mounted = false;
			window.removeEventListener('resize', kick);
			window.removeEventListener('scroll', kick);
			mo.disconnect();
			clearTimeout(timer);
		};
	});

	$effect(() => {
		void excludeSelector;
		void excludeRadius;
		void excludePad;
		if (mounted) sync();
	});

	/** Imperative API forwarded to the inner Fluid. */
	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<div class={`svelte-fluid-bg ${className ?? ''}`.trim()} {style}>
	<div class="svelte-fluid-bg__canvas">
		<Fluid
			bind:this={inner}
			containerShape={shape}
			{simResolution}
			{dyeResolution}
			{pressureIterations}
			{bloomIterations}
			{splatRadius}
			{splatForce}
			{velocityDissipation}
			{autoSplatRate}
			{initialSplatCount}
			{backColor}
			{pointerTarget}
			{splatOnHover}
			{splatOnClick}
			{hoverDwellDelay}
			{hoverDwellDuration}
			contrastColor={contrastColor ?? textColor}
			{...fluidProps}
		/>
	</div>
	<div class="svelte-fluid-bg__content" bind:this={contentEl}>
		{@render children?.()}
	</div>
</div>

<style>
	.svelte-fluid-bg {
		position: relative;
		min-height: 100vh;
	}
	.svelte-fluid-bg__canvas {
		position: fixed;
		inset: 0;
		z-index: 0;
	}
	.svelte-fluid-bg__canvas :global(canvas) {
		cursor: crosshair;
	}
	.svelte-fluid-bg__content {
		position: relative;
		z-index: 1;
		pointer-events: none;
	}
</style>
