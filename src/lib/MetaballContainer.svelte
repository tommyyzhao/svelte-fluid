<!--
  svelte-fluid — MetaballContainer

  Generalized, non-clickable Rayleigh-Lamb capillary metaball container on the
  shared WebGL2 host. Renders a semantic HTML container (`div`, `nav`, `section`,
  `aside`, `header`, `footer`, `article`) backed by a Liquid Glass, Mercury,
  Gel, or live Navier-Stokes Fluid Core metaball surface.

  Unlike `<MetaballButton />`, it is not a clickable button, keeps interior
  links/controls steady by default (`deformContent: false`), and defaults to
  non-pinching liquid glass (`pinchOff: false`, `splatter: false`).
-->
<script lang="ts" module>
	export type { MetaballContainerProps, ContainerTag } from './engine/types.js';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { FluidEngine } from './engine/FluidEngine.js';
	import { MetaballEngine } from './engine/metaball/MetaballEngine.js';
	import { notifyHost } from './engine/notify-host.js';
	import { watchReducedMotion } from './engine/reduced-motion.js';
	import { rectIn, resolveTone } from './engine/surface/attach.js';
	import type {
		MetaballContainerProps,
		MetaballLabelTransform,
		MetaballTone,
		RGB
	} from './engine/types.js';

	let {
		as = 'div',
		material = 'water',
		look = 'glass',
		cursorMode = 'attract',
		shape = 'pill',
		radius = undefined,
		tone = 'auto',
		interactive = true,
		deformContent = false,
		backdropFrost = true,
		pinchOff = false,
		splatter = false,
		pinchSpeedThreshold = 520,
		gravity = false,
		escapeBounds = true,
		accent = undefined,
		stiffness = 1,
		damping = 1,
		pull = 0.55,
		bleed = 28,
		maxPixelRatio = 1.5,
		onpinchoff,
		class: className = '',
		style: inlineStyle = '',
		children,
		...rest
	}: MetaballContainerProps = $props();

	let rootEl: HTMLElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let contentEl: HTMLDivElement | undefined = $state();

	let live = $state(false);
	let reducedMotion = $state(false);
	let resolvedTone = $state<MetaballTone>('light');

	let engine: MetaballEngine | null = null;
	let fluidEngine: FluidEngine | null = null;
	let fluidCanvas: HTMLCanvasElement | null = null;
	let visible = true;
	let pointerNear = false;
	let lastFluidX: number | null = null;
	let lastFluidY: number | null = null;
	let fluidColorIndex = 0;
	let cachedRect: DOMRect | null = null;
	let rectDirty = true;

	const FLUID_PALETTE: readonly RGB[] = [
		{ r: 0.14, g: 0.54, b: 0.96 },
		{ r: 0.08, g: 0.82, b: 0.88 },
		{ r: 0.52, g: 0.32, b: 0.96 },
		{ r: 0.94, g: 0.44, b: 0.24 }
	];

	function parseAccent(value: RGB | string | undefined): RGB | undefined {
		if (!value) return undefined;
		if (typeof value !== 'string') return value;
		const hex = value.trim().replace(/^#/, '');
		if (hex.length === 3) {
			const r = parseInt(hex[0] + hex[0], 16);
			const g = parseInt(hex[1] + hex[1], 16);
			const b = parseInt(hex[2] + hex[2], 16);
			if (Number.isFinite(r + g + b)) return { r: r / 255, g: g / 255, b: b / 255 };
		} else if (hex.length === 6) {
			const r = parseInt(hex.slice(0, 2), 16);
			const g = parseInt(hex.slice(2, 4), 16);
			const b = parseInt(hex.slice(4, 6), 16);
			if (Number.isFinite(r + g + b)) return { r: r / 255, g: g / 255, b: b / 255 };
		}
		return undefined;
	}

	const resolvedAccent = $derived(parseAccent(accent));
	const resolvedBleed = $derived(Math.max(12, Number.isFinite(bleed) ? bleed : 28));
	const resolvedDprCap = $derived(
		maxPixelRatio != null && Number.isFinite(maxPixelRatio) && maxPixelRatio > 0 ? maxPixelRatio : 2
	);

	const fallbackBg = $derived.by(() => {
		if (look === 'mercury') return 'linear-gradient(180deg, #f3f6fb 0%, #c8d0dc 52%, #e8ecf2 100%)';
		if (look === 'gel') {
			const a = resolvedAccent ?? { r: 0.14, g: 0.54, b: 0.96 };
			const r = Math.round(a.r * 255);
			const g = Math.round(a.g * 255);
			const b = Math.round(a.b * 255);
			return `linear-gradient(180deg, rgba(${r}, ${g}, ${b}, 0.88), rgba(${Math.round(r * 0.65)}, ${Math.round(g * 0.65)}, ${Math.round(b * 0.72)}, 0.95))`;
		}
		if (look === 'fluid') return 'linear-gradient(135deg, #121826, #1b2a44)';
		return resolvedTone === 'dark' ? 'rgba(20, 24, 34, 0.72)' : 'rgba(255, 255, 255, 0.72)';
	});

	const borderRadiusCss = $derived.by(() => {
		if (radius !== undefined && Number.isFinite(radius) && radius >= 0) {
			return `${radius}px`;
		}
		switch (shape) {
			case 'pill':
				return '999px';
			case 'circle':
				return '50%';
			case 'squircle':
				return '18px';
			case 'rounded':
				return '14px';
		}
	});

	function applyContentTransform(t: MetaballLabelTransform): void {
		if (!deformContent || !contentEl) return;
		if (t.tx === 0 && t.ty === 0 && t.sx === 1 && t.sy === 1) {
			contentEl.style.transform = '';
			return;
		}
		contentEl.style.transform = `translate3d(${t.tx.toFixed(2)}px, ${t.ty.toFixed(2)}px, 0) scale(${t.sx.toFixed(4)}, ${t.sy.toFixed(4)})`;
	}

	function measureConfig() {
		if (!rootEl || !canvasEl) return {};
		const rect = rectIn(rootEl, canvasEl);
		return {
			material,
			look,
			cursorMode,
			shape,
			radius,
			tone: resolvedTone,
			pinchOff,
			splatter,
			pinchSpeedThreshold,
			gravity,
			escapeBounds,
			accent: resolvedAccent,
			rect,
			stiffness,
			damping,
			pull: interactive ? pull : 0,
			bleed: resolvedBleed,
			focus: false,
			reducedMotion
		};
	}

	function teardownFluidCore(): void {
		if (fluidEngine) {
			fluidEngine.dispose();
			fluidEngine = null;
		}
		fluidCanvas = null;
		engine?.setFluidSource(null, false);
	}

	function ensureFluidCore(): void {
		if (!engine || !rootEl || look !== 'fluid' || reducedMotion) {
			teardownFluidCore();
			return;
		}
		if (fluidEngine && fluidCanvas) {
			engine.setFluidSource(fluidCanvas, visible);
			return;
		}
		try {
			const c = document.createElement('canvas');
			const r = rootEl.getBoundingClientRect();
			const w = Math.max(96, Math.min(512, Math.round(r.width * 0.75)));
			const h = Math.max(48, Math.min(256, Math.round(r.height * 1.1)));
			c.width = w;
			c.height = h;
			const base = resolvedAccent ?? { r: 0.18, g: 0.58, b: 0.96 };
			const fe = new FluidEngine({
				canvas: c,
				preferSharedContext: true,
				deferInit: true,
				config: {
					simResolution: 48,
					dyeResolution: 96,
					curl: 16,
					viscosity: 0,
					pressureIterations: 8,
					vorticityAdaptive: 0.5,
					densityDissipation: 0.42,
					velocityDissipation: 0.28,
					splatRadius: 1.4,
					splatForce: 3400,
					shading: false,
					bloom: false,
					sunrays: false,
					toneMapping: 'neutral',
					transparent: false,
					backColor: { r: 14, g: 19, b: 28 },
					colorful: false,
					autoSplatRate: 1.4,
					autoSplatSwirl: 160,
					autoSplatColor: { r: base.r * 0.26, g: base.g * 0.26, b: base.b * 0.26 },
					autoSplatBandWidth: 0.78,
					autoSplatBandHeight: 0.62,
					initialSplatCount: 4,
					maxFps: pointerNear ? null : 30,
					paused: !visible,
					pointerInput: false
				}
			});
			fluidCanvas = c;
			fluidEngine = fe;
			engine.setFluidSource(c, visible);
		} catch {
			teardownFluidCore();
		}
	}

	function nextFluidColor(): RGB {
		if (resolvedAccent) {
			return {
				r: resolvedAccent.r * 0.34,
				g: resolvedAccent.g * 0.34,
				b: resolvedAccent.b * 0.34
			};
		}
		const c = FLUID_PALETTE[fluidColorIndex % FLUID_PALETTE.length];
		fluidColorIndex++;
		return { r: c.r * 0.36, g: c.g * 0.36, b: c.b * 0.36 };
	}

	function getContainerRect(): DOMRect | null {
		if (!rootEl) return null;
		if (rectDirty || !cachedRect) {
			cachedRect = rootEl.getBoundingClientRect();
			rectDirty = false;
		}
		return cachedRect;
	}

	function syncSize(): void {
		rectDirty = true;
		if (!engine || !canvasEl) return;
		const r = canvasEl.getBoundingClientRect();
		if (r.width > 0 && r.height > 0) {
			engine.resize(r.width, r.height, Math.min(window.devicePixelRatio || 1, resolvedDprCap));
			engine.setConfig(measureConfig());
		}
	}

	onMount(() => {
		if (!rootEl || !canvasEl) return;
		resolvedTone = resolveTone(tone, rootEl);
		let destroyed = false;

		try {
			engine = new MetaballEngine({
				canvas: canvasEl,
				config: measureConfig(),
				onLabelTransform: applyContentTransform,
				onPinchOff: (info) => notifyHost(onpinchoff, 'onpinchoff', info),
				onFrameError: () => {
					live = false;
					teardownFluidCore();
					engine?.dispose();
					engine = null;
				},
				onContextLost: () => {
					live = false;
				},
				onContextRestored: () => {
					if (!destroyed) {
						live = true;
						syncSize();
					}
				}
			});
			live = true;
		} catch (error) {
			console.warn('svelte-fluid: metaball container surface unavailable; showing styled container', error);
			live = false;
			return;
		}

		const ro = new ResizeObserver(() => syncSize());
		ro.observe(rootEl);
		ro.observe(canvasEl);

		const setPointerNear = (next: boolean) => {
			if (pointerNear === next) return;
			pointerNear = next;
			fluidEngine?.setConfig({ maxFps: next ? null : 30 });
		};

		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) rectDirty = true;
			engine?.setVisible(visible);
			if (fluidEngine) {
				if (visible) fluidEngine.resume();
				else fluidEngine.pause();
			}
			if (!visible && pointerNear) {
				setPointerNear(false);
				engine?.leavePointer();
			}
		});
		io.observe(rootEl);

		const unwatchMotion = watchReducedMotion((rm) => {
			reducedMotion = rm;
			engine?.setConfig({ reducedMotion: rm });
			if (rm) {
				if (contentEl) contentEl.style.transform = '';
				teardownFluidCore();
			} else if (look === 'fluid') {
				ensureFluidCore();
			}
		});

		const onScroll = () => {
			rectDirty = true;
		};

		const onWindowPointerMove = (e: PointerEvent) => {
			if (!engine || !rootEl || !canvasEl || !visible || !interactive || reducedMotion) return;
			const bRect = getContainerRect();
			if (!bRect) return;
			const zone = resolvedBleed + 8;
			const inZone =
				e.clientX >= bRect.left - zone &&
				e.clientX <= bRect.right + zone &&
				e.clientY >= bRect.top - zone &&
				e.clientY <= bRect.bottom + zone;

			if (inZone || engine.hasActiveBead) {
				const canvasLeft = bRect.left - resolvedBleed;
				const canvasTop = bRect.top - resolvedBleed;
				engine.setPointerWithViewport(
					e.clientX - canvasLeft,
					e.clientY - canvasTop,
					e.clientX,
					e.clientY,
					e.timeStamp
				);
				setPointerNear(true);

				if (fluidEngine && bRect.width > 0 && bRect.height > 0) {
					const u = (e.clientX - bRect.left) / bRect.width;
					const v = 1 - (e.clientY - bRect.top) / bRect.height;
					if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
						if (lastFluidX !== null && lastFluidY !== null) {
							const dx = (u - lastFluidX) * 520;
							const dy = (v - lastFluidY) * 520;
							if (dx * dx + dy * dy > 1.5) {
								fluidEngine.splat(u, v, dx, dy, nextFluidColor());
							}
						}
						lastFluidX = u;
						lastFluidY = v;
					} else {
						lastFluidX = null;
						lastFluidY = null;
					}
				}
			} else if (pointerNear) {
				setPointerNear(false);
				lastFluidX = null;
				lastFluidY = null;
				engine.leavePointer();
			}
		};

		const onWindowLeave = () => {
			if (!pointerNear && !engine?.hasActiveBead) return;
			setPointerNear(false);
			lastFluidX = null;
			lastFluidY = null;
			engine?.leavePointer();
		};

		window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
		window.addEventListener('scroll', onScroll, { passive: true, capture: true });
		window.addEventListener('resize', onScroll, { passive: true });
		window.addEventListener('blur', onWindowLeave);
		document.addEventListener('pointerleave', onWindowLeave);

		syncSize();
		if (look === 'fluid') ensureFluidCore();

		return () => {
			destroyed = true;
			ro.disconnect();
			io.disconnect();
			unwatchMotion();
			window.removeEventListener('pointermove', onWindowPointerMove);
			window.removeEventListener('scroll', onScroll, true);
			window.removeEventListener('resize', onScroll);
			window.removeEventListener('blur', onWindowLeave);
			document.removeEventListener('pointerleave', onWindowLeave);
			teardownFluidCore();
			engine?.dispose();
			engine = null;
		};
	});

	$effect(() => {
		if (!rootEl) return;
		resolvedTone = resolveTone(tone, rootEl);
	});

	$effect(() => {
		void material;
		void look;
		void cursorMode;
		void shape;
		void radius;
		void resolvedTone;
		void interactive;
		void pinchOff;
		void splatter;
		void pinchSpeedThreshold;
		void gravity;
		void escapeBounds;
		void resolvedAccent;
		void stiffness;
		void damping;
		void pull;
		void resolvedBleed;
		void resolvedDprCap;
		void reducedMotion;
		if (!engine) return;
		syncSize();
		if (look === 'fluid' && !reducedMotion) ensureFluidCore();
		else teardownFluidCore();
		if (!interactive && pointerNear) {
			pointerNear = false;
			engine.leavePointer();
		}
	});

	$effect(() => {
		if (!deformContent && contentEl) {
			contentEl.style.transform = '';
		}
	});

	const rootStyle = $derived(
		[
			`--mc-bleed:${resolvedBleed}px`,
			`--mc-radius:${borderRadiusCss}`,
			`--mc-fallback-bg:${fallbackBg}`,
			inlineStyle
		]
			.filter(Boolean)
			.join(';')
	);
</script>

<svelte:element
	this={as}
	bind:this={rootEl}
	class={`mc-root mc-look-${look} mc-shape-${shape} ${className}`.trim()}
	class:mc-live={live}
	class:mc-dark={resolvedTone === 'dark'}
	class:mc-frost={look === 'glass' && backdropFrost}
	style={rootStyle}
	{...rest}
>
	{#if look === 'glass' && backdropFrost}
		<span class="mc-layer mc-frost-layer" aria-hidden="true"></span>
	{/if}
	<canvas bind:this={canvasEl} class="mc-layer mc-canvas" aria-hidden="true"></canvas>
	{#if deformContent}
		<div bind:this={contentEl} class="mc-content">
			{@render children?.()}
		</div>
	{:else}
		{@render children?.()}
	{/if}
</svelte:element>

<style>
	.mc-root {
		position: relative;
		box-sizing: border-box;
		border-radius: var(--mc-radius, 999px);
		background: var(--mc-fallback-bg);
		overflow: visible;
		-webkit-tap-highlight-color: transparent;
		transition: background-color 160ms ease;
	}

	.mc-root.mc-live {
		background: transparent;
		border-color: transparent;
		box-shadow: none;
	}

	/* Keep consumer children above the decorative glass & canvas layers without altering flex/grid layout. */
	.mc-root > :global(:not(.mc-layer)) {
		position: relative;
		z-index: 1;
	}

	.mc-frost-layer {
		position: absolute;
		inset: 0;
		z-index: 0;
		border-radius: inherit;
		pointer-events: none;
		backdrop-filter: blur(12px) saturate(1.25);
		-webkit-backdrop-filter: blur(12px) saturate(1.25);
		background: rgba(255, 255, 255, 0.34);
	}

	.mc-root.mc-dark .mc-frost-layer {
		background: rgba(16, 20, 28, 0.42);
	}

	.mc-canvas {
		position: absolute;
		inset: calc(var(--mc-bleed, 28px) * -1);
		width: calc(100% + var(--mc-bleed, 28px) * 2);
		height: calc(100% + var(--mc-bleed, 28px) * 2);
		pointer-events: none;
		z-index: 0;
	}

	.mc-content {
		position: relative;
		z-index: 1;
		width: 100%;
		will-change: transform;
	}

	@media (prefers-reduced-motion: reduce) {
		.mc-content {
			transform: none !important;
		}
	}
</style>
