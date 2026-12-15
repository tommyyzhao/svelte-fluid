<!--
	A native <button> (or <a href>) backed by a Rayleigh-Lamb capillary metaball
	droplet on the shared WebGL2 host. The decorative canvas overhangs the button
	so cursor attraction tethers, travelling capillary waves, and Plateau-Rayleigh
	pinched beads deform freely without shifting surrounding layout.
	Without WebGL2 it renders as a plain, styled native control.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { FluidEngine } from './engine/FluidEngine.js';
	import { MetaballEngine } from './engine/metaball/MetaballEngine.js';
	import { buildTextReliefCanvas } from './engine/metaball/relief.js';
	import { notifyHost } from './engine/notify-host.js';
	import { watchReducedMotion } from './engine/reduced-motion.js';
	import { rectIn, resolveTone } from './engine/surface/attach.js';
	import type {
		MetaballButtonProps,
		MetaballLabelTransform,
		MetaballTone,
		RGB
	} from './engine/types.js';

	let {
		material = 'water',
		look = 'glass',
		cursorMode = 'attract',
		shape = 'pill',
		size = 'md',
		tone = 'auto',
		pinchOff = true,
		splatter = true,
		pinchSpeedThreshold = 520,
		gravity = false,
		escapeBounds = true,
		accent = undefined,
		stiffness = 1,
		damping = 1,
		pull = 1,
		bleed = 56,
		href = undefined,
		target = undefined,
		rel = undefined,
		type = 'button',
		disabled = false,
		onpinchoff,
		onpointerdown,
		onkeydown,
		onfocus,
		onblur,
		class: className = '',
		style: inlineStyle = '',
		children,
		...rest
	}: MetaballButtonProps = $props();

	let rootEl: HTMLElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let labelEl: HTMLSpanElement | undefined = $state();

	let live = $state(false);
	let focused = $state(false);
	let reducedMotion = $state(false);
	let resolvedTone = $state<MetaballTone>('light');
	let hasImprintedText = $state(false);
	let lastReliefKey = '';

	let engine: MetaballEngine | null = null;
	let fluidEngine: FluidEngine | null = null;
	let fluidCanvas: HTMLCanvasElement | null = null;
	let visible = true;
	let pointerNear = false;
	let lastFluidX: number | null = null;
	let lastFluidY: number | null = null;
	let fluidColorIndex = 0;
	// Cached button viewport rect (invalidated passively on scroll/resize/ResizeObserver) so
	// rapid pointer slashes never force synchronous layout via getBoundingClientRect().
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
	const resolvedBleed = $derived(Math.max(16, Number.isFinite(bleed) ? bleed : 56));

	const textColor = $derived.by(() => {
		if (look === 'mercury') return '#14171d';
		if (look === 'gel') return '#ffffff';
		if (look === 'fluid') return '#f8f6f0';
		return resolvedTone === 'dark' ? '#f5f2eb' : 'var(--ink, #1a1814)';
	});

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
		return resolvedTone === 'dark' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.62)';
	});

	const borderRadiusCss = $derived.by(() => {
		switch (shape) {
			case 'pill':
				return '999px';
			case 'circle':
				return '50%';
			case 'squircle':
				return '16px';
			case 'rounded':
				return '10px';
		}
	});

	function applyLabelTransform(t: MetaballLabelTransform): void {
		if (!labelEl) return;
		if (t.tx === 0 && t.ty === 0 && t.sx === 1 && t.sy === 1) {
			labelEl.style.transform = '';
			return;
		}
		labelEl.style.transform = `translate3d(${t.tx.toFixed(2)}px, ${t.ty.toFixed(2)}px, 0) scale(${t.sx.toFixed(4)}, ${t.sy.toFixed(4)})`;
	}

	function measureConfig() {
		if (!rootEl || !canvasEl) return {};
		const rect = rectIn(rootEl, canvasEl);
		const focusVisible = focused && (rootEl.matches?.(':focus-visible') ?? false);
		return {
			material,
			look,
			cursorMode,
			shape,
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
			pull,
			bleed: resolvedBleed,
			focus: focusVisible,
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
			const w = Math.max(96, Math.round(r.width * 1.25));
			const h = Math.max(48, Math.round(r.height * 1.25));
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
					curl: 14,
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

	function syncTextRelief(force = false): void {
		if (!engine || !rootEl || !labelEl || look !== 'mercury') {
			if (hasImprintedText || lastReliefKey) {
				lastReliefKey = '';
				hasImprintedText = false;
				engine?.setTextRelief(null);
			}
			return;
		}
		// Keep inline icons (e.g. SVG in circle shape) as crisp native DOM glyphs.
		if (labelEl.querySelector('svg, img')) {
			lastReliefKey = '';
			hasImprintedText = false;
			engine.setTextRelief(null);
			return;
		}
		const text = labelEl.textContent?.trim() ?? '';
		if (!text) {
			lastReliefKey = '';
			hasImprintedText = false;
			engine.setTextRelief(null);
			return;
		}
		const rect = rootEl.getBoundingClientRect();
		if (rect.width <= 4 || rect.height <= 4) return;
		const cs = getComputedStyle(labelEl);
		const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
		const key = `${text}|${font}|${cs.letterSpacing}|${Math.round(rect.width)}x${Math.round(rect.height)}`;
		if (!force && key === lastReliefKey) return;
		lastReliefKey = key;
		const relief = buildTextReliefCanvas({
			text,
			font,
			letterSpacing: cs.letterSpacing !== 'normal' ? cs.letterSpacing : undefined,
			widthCss: rect.width,
			heightCss: rect.height
		});
		engine.setTextRelief(relief);
		hasImprintedText = Boolean(relief);
	}

	function getButtonRect(): DOMRect | null {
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
			engine.resize(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
			engine.setConfig(measureConfig());
			syncTextRelief();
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
				onLabelTransform: applyLabelTransform,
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
			console.warn('svelte-fluid: metaball surface unavailable; showing the native button', error);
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
				applyLabelTransform({ tx: 0, ty: 0, sx: 1, sy: 1 });
				teardownFluidCore();
			} else if (look === 'fluid') {
				ensureFluidCore();
			}
		});

		const onScroll = () => {
			rectDirty = true;
		};

		const onWindowPointerMove = (e: PointerEvent) => {
			if (!engine || !rootEl || !canvasEl || !visible || disabled || reducedMotion) return;
			const bRect = getButtonRect();
			if (!bRect) return;
			const zone = resolvedBleed + 8;
			const inZone =
				e.clientX >= bRect.left - zone &&
				e.clientX <= bRect.right + zone &&
				e.clientY >= bRect.top - zone &&
				e.clientY <= bRect.bottom + zone;

			// While a detached droplet is in flight, track the cursor continuously with no hard cutoff boundary.
			if (inZone || engine.hasActiveBead) {
				// Canvas is inset by -resolvedBleed around rootEl; derive origin without a second layout read.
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

				// Feed live Navier-Stokes swirl while moving across the button face.
				if (fluidEngine && bRect.width > 0 && bRect.height > 0) {
					const nx = (e.clientX - bRect.left) / bRect.width;
					const ny = 1 - (e.clientY - bRect.top) / bRect.height;
					if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
						if (lastFluidX !== null && lastFluidY !== null) {
							const dx = (nx - lastFluidX) * 2600;
							const dy = (ny - lastFluidY) * 2600;
							if (Math.hypot(dx, dy) > 12) {
								fluidEngine.splat(nx, ny, dx, dy, nextFluidColor());
							}
						}
						lastFluidX = nx;
						lastFluidY = ny;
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

		const onWindowBlur = () => {
			lastFluidX = null;
			lastFluidY = null;
			if (pointerNear || engine?.hasActiveBead) {
				setPointerNear(false);
				engine?.leavePointer(true);
			}
		};

		window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
		window.addEventListener('scroll', onScroll, { passive: true, capture: true });
		window.addEventListener('resize', syncSize, { passive: true });
		window.addEventListener('blur', onWindowBlur);
		document.addEventListener('pointerleave', onWindowBlur);

		syncSize();
		if (look === 'fluid' && !reducedMotion) ensureFluidCore();
		void document.fonts?.ready.then(() => {
			if (!destroyed) syncTextRelief(true);
		});

		return () => {
			destroyed = true;
			ro.disconnect();
			io.disconnect();
			unwatchMotion();
			window.removeEventListener('pointermove', onWindowPointerMove);
			window.removeEventListener('scroll', onScroll, true);
			window.removeEventListener('resize', syncSize);
			window.removeEventListener('blur', onWindowBlur);
			document.removeEventListener('pointerleave', onWindowBlur);
			teardownFluidCore();
			engine?.dispose();
			engine = null;
			applyLabelTransform({ tx: 0, ty: 0, sx: 1, sy: 1 });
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
		void resolvedTone;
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
		void focused;
		void reducedMotion;
		if (!engine) return;
		engine.setConfig(measureConfig());
		syncTextRelief();
		if (look === 'fluid' && !reducedMotion) ensureFluidCore();
		else teardownFluidCore();
	});

	function handlePointerDown(e: PointerEvent): void {
		if (e.button === 0 && !disabled && engine && canvasEl && rootEl) {
			const cRect = canvasEl.getBoundingClientRect();
			const strength = e.pointerType === 'pen' ? 0.65 + e.pressure * 0.7 : 1.05;
			engine.impulse(e.clientX - cRect.left, e.clientY - cRect.top, strength);
			if (fluidEngine) {
				const bRect = rootEl.getBoundingClientRect();
				const nx = Math.min(0.95, Math.max(0.05, (e.clientX - bRect.left) / Math.max(1, bRect.width)));
				const ny = Math.min(0.95, Math.max(0.05, 1 - (e.clientY - bRect.top) / Math.max(1, bRect.height)));
				const col = nextFluidColor();
				fluidEngine.splat(nx, ny, 280, 140, col);
				fluidEngine.splat(nx, ny, -220, -160, nextFluidColor());
			}
		}
		notifyHost(onpointerdown, 'onpointerdown', e as PointerEvent & { currentTarget: EventTarget & HTMLButtonElement });
	}

	function handleKeyDown(e: KeyboardEvent): void {
		if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !disabled && engine && canvasEl && rootEl) {
			const r = rectIn(rootEl, canvasEl);
			engine.impulse(r.x + r.width * 0.5, r.y + r.height * 0.5, 1.0);
		}
		notifyHost(onkeydown, 'onkeydown', e as KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement });
	}

	function handleFocus(e: FocusEvent): void {
		focused = true;
		notifyHost(onfocus, 'onfocus', e as FocusEvent & { currentTarget: EventTarget & HTMLButtonElement });
	}

	function handleBlur(e: FocusEvent): void {
		focused = false;
		notifyHost(onblur, 'onblur', e as FocusEvent & { currentTarget: EventTarget & HTMLButtonElement });
	}
</script>

{#if href}
	<a
		bind:this={rootEl}
		{href}
		{target}
		{rel}
		class="metaball-button metaball-size-{size} metaball-shape-{shape} metaball-look-{look} {className}"
		class:live
		class:imprinted={live && look === 'mercury' && hasImprintedText}
		style:--mb-bleed="{resolvedBleed}px"
		style:--mb-radius={borderRadiusCss}
		style:--mb-text={textColor}
		style:--mb-fallback-bg={fallbackBg}
		style={inlineStyle}
		onpointerdown={handlePointerDown}
		onkeydown={handleKeyDown}
		onfocus={handleFocus}
		onblur={handleBlur}
		{...rest as Record<string, unknown>}
	>
		<canvas bind:this={canvasEl} class="metaball-canvas" aria-hidden="true"></canvas>
		<span bind:this={labelEl} class="metaball-label">{@render children?.()}</span>
	</a>
{:else}
	<button
		bind:this={rootEl}
		{type}
		{disabled}
		class="metaball-button metaball-size-{size} metaball-shape-{shape} metaball-look-{look} {className}"
		class:live
		class:imprinted={live && look === 'mercury' && hasImprintedText}
		style:--mb-bleed="{resolvedBleed}px"
		style:--mb-radius={borderRadiusCss}
		style:--mb-text={textColor}
		style:--mb-fallback-bg={fallbackBg}
		style={inlineStyle}
		onpointerdown={handlePointerDown}
		onkeydown={handleKeyDown}
		onfocus={handleFocus}
		onblur={handleBlur}
		{...rest}
	>
		<canvas bind:this={canvasEl} class="metaball-canvas" aria-hidden="true"></canvas>
		<span bind:this={labelEl} class="metaball-label">{@render children?.()}</span>
	</button>
{/if}

<style>
	.metaball-button {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45em;
		border: 1px solid rgba(26, 24, 20, 0.14);
		border-radius: var(--mb-radius, 999px);
		background: var(--mb-fallback-bg);
		color: var(--mb-text);
		font: inherit;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		overflow: visible;
		isolation: isolate;
		box-sizing: border-box;
		vertical-align: middle;
	}

	.metaball-size-sm {
		min-height: 2.2rem;
		padding: 0.48rem 1.05rem;
		font-size: 0.84rem;
	}

	.metaball-size-md {
		min-height: 2.85rem;
		padding: 0.72rem 1.55rem;
		font-size: 0.95rem;
	}

	.metaball-size-lg {
		min-height: 3.45rem;
		padding: 0.92rem 2.1rem;
		font-size: 1.06rem;
	}

	.metaball-shape-circle.metaball-size-sm {
		width: 2.6rem;
		height: 2.6rem;
		padding: 0;
	}

	.metaball-shape-circle.metaball-size-md {
		width: 3.5rem;
		height: 3.5rem;
		padding: 0;
	}

	.metaball-shape-circle.metaball-size-lg {
		width: 4.4rem;
		height: 4.4rem;
		padding: 0;
	}

	.metaball-button:disabled {
		cursor: not-allowed;
		opacity: 0.55;
	}

	.metaball-button:focus-visible {
		outline: 2px solid #2470f2;
		outline-offset: 3px;
	}

	/* Live WebGL2 droplet replaces the static fallback background & border, and draws its own SDF focus ring. */
	.metaball-button.live {
		background: transparent;
		border-color: transparent;
	}

	.metaball-button.live:focus-visible {
		outline: none;
	}

	.metaball-canvas {
		position: absolute;
		inset: calc(-1 * var(--mb-bleed, 56px));
		width: calc(100% + 2 * var(--mb-bleed, 56px));
		height: calc(100% + 2 * var(--mb-bleed, 56px));
		z-index: -1;
		pointer-events: none;
		display: none;
	}

	.metaball-button.live .metaball-canvas {
		display: block;
	}

	.metaball-label {
		position: relative;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 0.45em;
		will-change: transform;
	}

	.metaball-look-mercury .metaball-label {
		text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55);
	}

	/* When WebGL imprinted relief is active on mercury chrome, hide the flat DOM ink while keeping full accessibility & layout. */
	.metaball-button.imprinted .metaball-label {
		color: transparent;
		text-shadow: none;
	}

	.metaball-look-gel .metaball-label,
	.metaball-look-fluid .metaball-label {
		text-shadow: 0 1px 2px rgba(10, 14, 24, 0.36);
	}
</style>
