<!--
  svelte-fluid — FluidButton (true Liquid Glass fluid-filled button)

  A native <button> (or <a href> when `href` is given) combining:
  - First-principles Liquid Glass bezel refraction (Snell's-law convex lens
    with 3-channel RGB chromatic dispersion bending live DOM backdrops via
    cached SVG displacement maps, paired with our unified WebGL bezel glass
    shader + directional dual-lobe specular rim).
  - Real interactive Navier-Stokes fluid inside the lens on the shared WebGL2
    host (`preferSharedContext={true}` so buttons never consume dedicated
    hero context slots): silky hover wakes + explosive multi-ring radial
    click ripples on every button by default.
  - Zero-GPU resting path on `motion="hover"`: live DOM bezel refraction and
    palette-matched liquid glass shine at 0 WebGL contexts / 0 ms per frame
    at rest, waking instantaneously on hover, press, or keyboard focus.
-->
<script lang="ts" module>
	export type {
		FluidButtonProps,
		FluidButtonVariant,
		FluidButtonShape,
		FluidButtonSize,
		FluidButtonMotion,
		FluidButtonPalette,
		FluidButtonFilter
	} from './engine/types.js';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import Fluid from './Fluid.svelte';
	import type { FluidButtonProps, FluidHandle, RGB } from './engine/types.js';
	import {
		FLUID_BUTTON_VARIANTS,
		buildFluidCssFilter,
		frostFilter,
		glassAlphaLayers,
		motionProfile,
		resolveFluidButtonPalette,
		shapeBorderRadius,
		shapeOpticsGeometry,
		shapeToContainerShape
	} from './engine/fluid-button-presets.js';
	import { acquireBackdropGlassFilter, type BackdropGlassHandle } from './engine/liquid-glass.js';
	import { watchReducedMotion } from './engine/reduced-motion.js';
	import { notifyHost } from './engine/notify-host.js';

	let {
		variant = 'glass',
		shape = 'pill',
		size = 'md',
		motion = 'hover',
		fluid = true,
		glassAlpha,
		frostiness,
		palette = 'auto',
		colors,
		backColor,
		filter,
		active = false,
		magnetic = true,
		glassRefraction,
		glassReflectivity,
		glassChromatic,
		glassThickness,
		curl,
		viscosity,
		splatStrength = 1,
		bloom,
		lazy = 'once',
		seed,
		maxPixelRatio,
		href,
		target,
		rel,
		type = 'button',
		disabled = false,
		class: className = '',
		style,
		children,
		onpointerenter,
		onpointermove,
		onpointerleave,
		onpointerdown,
		onkeydown,
		onfocus,
		onblur,
		...rest
	}: FluidButtonProps = $props();

	let rootEl = $state<HTMLElement | undefined>(undefined);
	let fluidComp = $state<{ handle: FluidHandle } | undefined>(undefined);
	let hovered = $state(false);
	let pressed = $state(false);
	let focused = $state(false);
	let fluidAwake = $state(false);
	let fluidReady = $state(false);
	let reducedMotion = $state(false);
	let btnW = $state(0);
	let btnH = $state(0);
	let svgFilterId = $state<string | null>(null);
	let colorCursor = 0;
	let lastPointer: { x: number; y: number } | null = null;
	let sheenX = $state(28);
	let sheenY = $state(22);
	let rimAngle = $state(135);
	let rippleX = $state(50);
	let rippleY = $state(50);
	let rippleSeq = $state(0);
	let pressTimer: ReturnType<typeof setTimeout> | undefined;
	let wave2Timer: ReturnType<typeof setTimeout> | undefined;
	let sleepTimer: ReturnType<typeof setTimeout> | undefined;
	let pendingAction: (() => void) | null = null;

	onMount(() => {
		const stop = watchReducedMotion((v) => (reducedMotion = v));
		const clearPress = () => {
			if (!pressed) return;
			pressed = false;
			scheduleSleep();
		};
		window.addEventListener('pointerup', clearPress, { passive: true });
		window.addEventListener('pointercancel', clearPress, { passive: true });
		let ro: ResizeObserver | undefined;
		if (rootEl && typeof ResizeObserver !== 'undefined') {
			const updateSize = (w: number, h: number) => {
				if (Math.abs(w - btnW) >= 2 || Math.abs(h - btnH) >= 2) {
					btnW = Math.round(w);
					btnH = Math.round(h);
				}
			};
			const rect = rootEl.getBoundingClientRect();
			updateSize(rect.width, rect.height);
			ro = new ResizeObserver((entries) => {
				const r = entries[0]?.contentRect;
				if (r) updateSize(r.width, r.height);
			});
			ro.observe(rootEl);
		}
		return () => {
			stop();
			window.removeEventListener('pointerup', clearPress);
			window.removeEventListener('pointercancel', clearPress);
			ro?.disconnect();
			clearTimeout(pressTimer);
			clearTimeout(wave2Timer);
			clearTimeout(sleepTimer);
		};
	});

	const spec = $derived(FLUID_BUTTON_VARIANTS[variant] ?? FLUID_BUTTON_VARIANTS.glass);
	const resolvedMotion = $derived(reducedMotion ? 'still' : motion);
	const profile = $derived(motionProfile(resolvedMotion));
	const resolvedPalette = $derived(resolveFluidButtonPalette(variant, palette, colors));
	const filterOverride = $derived(frostFilter(frostiness, filter));
	const resolvedFilter = $derived(buildFluidCssFilter(spec.filter, filterOverride));
	const glassLayers = $derived(glassAlphaLayers(spec, glassAlpha));
	const borderRadius = $derived(shapeBorderRadius(shape));
	const containerShape = $derived(shapeToContainerShape(shape));

	// Read once: flipping it live would mount/unmount engines mid-interaction.
	// svelte-ignore state_referenced_locally
	const fluidEnabled = fluid;
	const isAlwaysLive = $derived(
		fluidEnabled && (resolvedMotion === 'ambient' || resolvedMotion === 'energetic')
	);
	// Mount WebGL only when always-live or woken by hover, press, or keyboard focus.
	const mountFluid = $derived(fluidEnabled && !disabled && (isAlwaysLive || fluidAwake));

	const blurPx = $derived(filterOverride?.blur ?? spec.filter.blur);
	const backdropBlurPx = $derived(filterOverride?.backdropBlur ?? spec.filter.backdropBlur);
	const isBlurred = $derived(blurPx >= 2.5);

	const liveOpacity = $derived.by(() => {
		const baseOp = resolvedFilter.opacity;
		if (resolvedMotion === 'hover' && !hovered && !active && !pressed) {
			return Math.min(baseOp, spec.restOpacity);
		}
		return baseOp;
	});

	const resolvedBackColor = $derived(backColor ?? spec.backColor);
	// Pre-scale palette RGB by 0.18 to match generateColor() before FluidEngine's
	// ~10x HDR multiplier so ambient plumes stay translucent and painterly.
	const resolvedAutoSplatColor = $derived.by(() => {
		if (resolvedPalette.colorful) return undefined;
		const c = resolvedPalette.colors[0];
		return { r: c.r * 0.18, g: c.g * 0.18, b: c.b * 0.18 };
	});
	const resolvedGlassRefraction = $derived(
		Math.min(1.35, (glassRefraction ?? spec.glassRefraction) * (pressed ? 1.32 : hovered ? 1.2 : 1))
	);
	const resolvedGlassReflectivity = $derived(
		Math.min(0.65, (glassReflectivity ?? spec.glassReflectivity) + (pressed ? 0.12 : hovered ? 0.08 : 0))
	);
	const resolvedGlassChromatic = $derived(
		Math.min(1.2, (glassChromatic ?? spec.glassChromatic) + (pressed ? 0.24 : hovered ? 0.16 : 0))
	);
	const resolvedGlassThickness = $derived(
		Math.min(0.28, (glassThickness ?? spec.glassThickness) * (pressed ? 1.22 : hovered ? 1.14 : 1))
	);
	const resolvedCurl = $derived(curl ?? spec.curl);
	const resolvedViscosity = $derived(viscosity ?? spec.viscosity);
	const resolvedBloom = $derived(bloom ?? spec.bloom);
	const resolvedDpr = $derived(maxPixelRatio !== undefined ? maxPixelRatio : isBlurred ? 1 : 1.25);
	const resolvedMaxFps = $derived(
		resolvedMotion === 'ambient' && !hovered && !pressed ? 30 : null
	);

	// Live DOM SVG bezel refraction lens (Chromium `backdrop-filter: url(#...)`).
	// Swells smoothly on hover/press so the glass visibly bends deeper under the pointer.
	$effect(() => {
		if (!spec.transparent || spec.bezel.strength <= 0 || btnW < 12 || btnH < 12) {
			svgFilterId = null;
			return;
		}
		const geom = shapeOpticsGeometry(shape, btnW, btnH);
		const baseRefract = glassRefraction ?? spec.glassRefraction;
		const refractScale = spec.glassRefraction > 0 ? baseRefract / spec.glassRefraction : 1;
		const hoverOpticalBoost = pressed ? 1.34 : hovered ? 1.24 : 1;
		const strength = Math.max(0, Math.min(4.2, spec.bezel.strength * refractScale * hoverOpticalBoost));
		const dispersion = Math.max(0, Math.min(1.15, resolvedGlassChromatic));
		// Light frost (<= 1.2px, the glass blob's ~0.7px) reads as clear glass, so it
		// skips the extra feGaussianBlur pass the compositor would rerun every frame
		// over the live backdrop. Heavier frost blurs after bezel displacement so the
		// edges stay crisp and seam-free.
		const innerBlur = backdropBlurPx > 1.2 ? Math.min(10, backdropBlurPx * 0.42) : 0;

		const handle: BackdropGlassHandle | null = acquireBackdropGlassFilter(
			{ width: btnW, height: btnH, radius: geom.radius, exponent: geom.exponent },
			{
				bezelDepth: spec.bezel.depth,
				maxBezelPx: spec.bezel.maxPx,
				strength,
				dispersion,
				blur: innerBlur
			}
		);
		svgFilterId = handle?.id ?? null;
		return () => {
			handle?.release();
		};
	});

	const resolvedBackdropFilter = $derived.by(() => {
		if (svgFilterId) {
			const sat = Math.round(118 + (filter?.saturate ?? spec.filter.saturate) * 38 + (hovered ? 16 : 0));
			const gain = (1 + spec.bezel.backdropGain + (hovered ? 0.04 : 0)).toFixed(2);
			return `url(#${svgFilterId}) saturate(${sat}%) brightness(${gain})`;
		}
		return resolvedFilter.backdropFilterCss;
	});

	function rgbCss(c: RGB, a: number): string {
		const r = Math.min(255, Math.round(c.r * 255));
		const g = Math.min(255, Math.round(c.g * 255));
		const b = Math.min(255, Math.round(c.b * 255));
		return `rgba(${r}, ${g}, ${b}, ${a})`;
	}

	// Zero-GPU resting liquid-glass wash derived from the active palette so resting
	// hover buttons already show clear, luminous liquid currents before WebGL wakes.
	const cssLiquidWash = $derived.by(() => {
		const c0 = resolvedPalette.colors[0];
		const c1 = resolvedPalette.colors[1 % resolvedPalette.colors.length];
		const c2 = resolvedPalette.colors[2 % resolvedPalette.colors.length];
		const a = spec.transparent ? 0.52 : 0.62;
		return [
			`radial-gradient(88% 120% at 22% 28%, ${rgbCss(c0, a)}, transparent 66%)`,
			`radial-gradient(84% 120% at 78% 72%, ${rgbCss(c1, a * 0.92)}, transparent 64%)`,
			`radial-gradient(68% 95% at 52% 46%, ${rgbCss(c2, a * 0.68)}, transparent 70%)`
		].join(', ');
	});

	function nextColor(boost = 1.2) {
		const list = resolvedPalette.colors;
		const c = list[colorCursor % list.length];
		colorCursor = (colorCursor + 1) % list.length;
		return { r: c.r * boost, g: c.g * boost, b: c.b * boost };
	}

	function normalizedPoint(e: PointerEvent): { nx: number; ny: number } | null {
		if (!rootEl) return null;
		const r = rootEl.getBoundingClientRect();
		if (r.width <= 0 || r.height <= 0) return null;
		const nx = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
		const ny = Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / r.height));
		return { nx, ny };
	}

	function wakeFluid(deferred?: () => void) {
		clearTimeout(sleepTimer);
		if (reducedMotion || disabled || !fluidEnabled) return;
		if (!mountFluid) {
			fluidAwake = true;
			fluidReady = false;
			if (deferred) pendingAction = deferred;
		} else {
			fluidAwake = true;
			if (deferred) {
				if (fluidReady || fluidComp?.handle) {
					fluidReady = true;
					deferred();
				} else {
					pendingAction = deferred;
				}
			}
		}
	}

	function scheduleSleep() {
		clearTimeout(sleepTimer);
		if (isAlwaysLive || !fluidAwake) return;
		sleepTimer = setTimeout(() => {
			if (!hovered && !pressed && !focused) {
				fluidAwake = false;
				fluidReady = false;
				pendingAction = null;
			}
		}, 2800);
	}

	function handleFluidReady() {
		fluidReady = true;
		if (pendingAction) {
			const fn = pendingAction;
			pendingAction = null;
			fn();
		}
	}

	/**
	 * Explosive two-wave radial fluid ripple emitted on click / tap / Enter / Space:
	 * - Wave 1 (instant): 10–12 high-impulse radial jets expanding 360° from the click point.
	 * - Wave 2 (+60ms): counter-swirling secondary ripple ring that rebounds off the glass bezel.
	 */
	function explodeRippleAt(nx: number, ny: number, scale = 1) {
		if (reducedMotion || disabled) return;
		rippleX = nx * 100;
		rippleY = ny * 100;
		rippleSeq++;

		const fire = () => {
			const h = fluidComp?.handle;
			if (!h) return;
			const count = Math.max(6, profile.clickBurstCount || 8);
			const baseForce = (profile.clickBurstForce || 480) * splatStrength * scale;
			const ringR = 0.05;
			const cy = 1 - ny;

			// Wave 1: outward radial liquid ripple
			for (let i = 0; i < count; i++) {
				const angle = (i / count) * Math.PI * 2 + 0.15;
				const ox = Math.max(0.04, Math.min(0.96, nx + Math.cos(angle) * ringR));
				const oy = Math.max(0.04, Math.min(0.96, cy + Math.sin(angle) * ringR));
				const swirl = angle + 0.25;
				h.splat(
					ox,
					oy,
					Math.cos(swirl) * baseForce,
					Math.sin(swirl) * baseForce,
					nextColor(1.05)
				);
			}

			// Wave 2: counter-rotating trailing ripple ring rebounding inside the bezel
			clearTimeout(wave2Timer);
			wave2Timer = setTimeout(() => {
				const h2 = fluidComp?.handle;
				if (!h2 || reducedMotion || disabled) return;
				const secondary = Math.max(6, Math.round(count * 0.65));
				const f2 = baseForce * 0.68;
				for (let i = 0; i < secondary; i++) {
					const angle = (i / secondary) * Math.PI * 2 + 0.5;
					const ox = Math.max(0.04, Math.min(0.96, nx + Math.cos(angle) * 0.09));
					const oy = Math.max(0.04, Math.min(0.96, cy + Math.sin(angle) * 0.09));
					const swirl = angle - 0.36;
					h2.splat(
						ox,
						oy,
						Math.cos(swirl) * f2,
						Math.sin(swirl) * f2,
						nextColor(0.85)
					);
				}
			}, 55);
		};

		wakeFluid(fire);
	}

	function handlePointerEnter(e: PointerEvent) {
		hovered = true;
		const pt = normalizedPoint(e);
		if (pt) {
			sheenX = pt.nx * 100;
			sheenY = pt.ny * 100;
			rimAngle = Math.round((Math.atan2(pt.ny - 0.5, pt.nx - 0.5) * 180) / Math.PI + 225);
			lastPointer = { x: e.clientX, y: e.clientY };
			if (!reducedMotion && !disabled) {
				wakeFluid(() => {
					const h = fluidComp?.handle;
					if (!h) return;
					const vx = (0.5 - pt.nx) * 260 * splatStrength;
					const vy = (pt.ny - 0.5) * 180 * splatStrength;
					// Smooth entry wake so hovering immediately produces cohesive swirling fluid
					h.splat(pt.nx, 1 - pt.ny, vx, vy, nextColor(0.9));
					h.splat(
						Math.max(0.08, Math.min(0.92, pt.nx + (0.5 - pt.nx) * 0.25)),
						Math.max(0.08, Math.min(0.92, 1 - pt.ny + 0.08)),
						vx * 0.75 + 70,
						vy * 0.75 + 80,
						nextColor(0.8)
					);
					h.splat(
						Math.max(0.08, Math.min(0.92, pt.nx + (0.5 - pt.nx) * 0.25)),
						Math.max(0.08, Math.min(0.92, 1 - pt.ny - 0.08)),
						vx * 0.75 - 70,
						vy * 0.75 - 80,
						nextColor(0.8)
					);
				});
			}
		}
		notifyHost(onpointerenter as ((e: PointerEvent) => void) | undefined, 'onpointerenter', e);
	}

	function handlePointerMove(e: PointerEvent) {
		const pt = normalizedPoint(e);
		if (pt) {
			sheenX = pt.nx * 100;
			sheenY = pt.ny * 100;
			rimAngle = Math.round((Math.atan2(pt.ny - 0.5, pt.nx - 0.5) * 180) / Math.PI + 225);
			if (lastPointer && !reducedMotion && !disabled && (fluidReady || fluidComp?.handle)) {
				const dx = e.clientX - lastPointer.x;
				const dy = e.clientY - lastPointer.y;
				const dist = Math.hypot(dx, dy);
				if (dist > 1.0) {
					const gain = 10 * Math.max(1.1, profile.hoverBoost) * splatStrength;
					const dyeScale = Math.min(1, Math.max(0.25, dist / 6));
					fluidComp?.handle?.splat(
						pt.nx,
						1 - pt.ny,
						Math.max(-420, Math.min(420, dx * gain)),
						Math.max(-420, Math.min(420, -dy * gain)),
						nextColor(0.88 * dyeScale)
					);
				}
			}
			lastPointer = { x: e.clientX, y: e.clientY };
		}
		notifyHost(onpointermove as ((e: PointerEvent) => void) | undefined, 'onpointermove', e);
	}

	function handlePointerLeave(e: PointerEvent) {
		hovered = false;
		pressed = false;
		lastPointer = null;
		sheenX = 28;
		sheenY = 22;
		rimAngle = 135;
		scheduleSleep();
		notifyHost(onpointerleave as ((e: PointerEvent) => void) | undefined, 'onpointerleave', e);
	}

	function handlePointerDown(e: PointerEvent) {
		if (e.button === 0 && !disabled) {
			pressed = true;
			clearTimeout(pressTimer);
			const pt = normalizedPoint(e) ?? { nx: 0.5, ny: 0.5 };
			explodeRippleAt(pt.nx, pt.ny, 1.15);
		}
		notifyHost(onpointerdown as ((e: PointerEvent) => void) | undefined, 'onpointerdown', e);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !disabled) {
			pressed = true;
			clearTimeout(pressTimer);
			pressTimer = setTimeout(() => (pressed = false), 260);
			explodeRippleAt(0.5, 0.5, 1.05);
		}
		notifyHost(onkeydown as ((e: KeyboardEvent) => void) | undefined, 'onkeydown', e);
	}

	function handleFocus(e: FocusEvent) {
		focused = true;
		notifyHost(onfocus as ((e: FocusEvent) => void) | undefined, 'onfocus', e);
	}

	function handleBlur(e: FocusEvent) {
		focused = false;
		scheduleSleep();
		notifyHost(onblur as ((e: FocusEvent) => void) | undefined, 'onblur', e);
	}

	const rootStyleVars = $derived(
		[
			`--fb-radius: ${borderRadius}`,
			`--fb-text: ${active ? spec.activeTextColor : spec.textColor}`,
			`--fb-bg: ${glassLayers.surface}`,
			`--fb-border: ${spec.borderColor}`,
			`--fb-rim: ${spec.rimLight}`,
			`--fb-rim-fill: ${spec.rimFill}`,
			`--fb-sheen: ${spec.sheenColor}`,
			`--fb-scrim: ${glassLayers.scrim}`,
			`--fb-shadow: ${spec.shadow}`,
			`--fb-filter: ${resolvedFilter.filterCss}`,
			`--fb-backdrop: ${resolvedBackdropFilter}`,
			`--fb-opacity: ${liveOpacity}`,
			`--fb-wash: ${cssLiquidWash}`,
			`--fb-mx: ${sheenX.toFixed(1)}%`,
			`--fb-my: ${sheenY.toFixed(1)}%`,
			`--fb-angle: ${rimAngle}deg`,
			`--fb-rx: ${rippleX.toFixed(1)}%`,
			`--fb-ry: ${rippleY.toFixed(1)}%`
		].join('; ')
	);

	const mergedStyle = $derived(style ? `${rootStyleVars}; ${style}` : rootStyleVars);
</script>

{#snippet innerLayers()}
	<span class="fb-css-liquid" class:fb-hidden={mountFluid && (fluidReady || isAlwaysLive)} aria-hidden="true"></span>
	{#if mountFluid}
		<span class="fb-fluid-layer" class:fb-ready={fluidReady || isAlwaysLive} aria-hidden="true">
			<Fluid
				bind:this={fluidComp}
				preferSharedContext
				lazy={isAlwaysLive ? lazy : false}
				{seed}
				maxPixelRatio={resolvedDpr}
				maxFps={resolvedMaxFps}
				simResolution={48}
				dyeResolution={isBlurred ? 64 : 96}
				pressureIterations={12}
				transparent={spec.transparent}
				backColor={resolvedBackColor}
				{containerShape}
				glass
				glassRefraction={resolvedGlassRefraction}
				glassReflectivity={resolvedGlassReflectivity}
				glassChromatic={resolvedGlassChromatic}
				glassThickness={resolvedGlassThickness}
				curl={resolvedCurl}
				vorticityAdaptive={0.5}
				viscosity={resolvedViscosity}
				viscosityIterations={4}
				densityDissipation={spec.densityDissipation}
				velocityDissipation={spec.velocityDissipation}
				splatRadius={1.35}
				splatForce={profile.splatForce}
				shading={!isBlurred && spec.shading}
				toneMapping="neutral"
				bloom={resolvedBloom}
				bloomResolution={64}
				bloomIterations={3}
				bloomIntensity={spec.bloomIntensity}
				sunrays={false}
				colorful={resolvedPalette.colorful}
				initialSplatCount={isAlwaysLive ? Math.min(5, spec.initialSplats) : 3}
				autoSplatRate={profile.autoSplatRate}
				autoSplatCount={1}
				autoSplatColor={resolvedAutoSplatColor}
				autoSplatSwirl={profile.autoSplatSwirl}
				autoSplatBandWidth={0.76}
				autoSplatBandHeight={0.58}
				pointerInput={false}
				splatOnHover={false}
				fallbackText=""
				onReady={handleFluidReady}
			/>
		</span>
	{/if}
	<span class="fb-scrim" aria-hidden="true"></span>
	{#if rippleSeq > 0}
		{#key rippleSeq}
			<span class="fb-shockwave" aria-hidden="true"></span>
		{/key}
	{/if}
	<span class="fb-rim-stroke" aria-hidden="true"></span>
	<span class="fb-rim" aria-hidden="true"></span>
	<span class="fb-content">{@render children?.()}</span>
{/snippet}

{#if href}
	<a
		bind:this={rootEl}
		{href}
		{target}
		{rel}
		class={`fluid-btn fb-size-${size} fb-shape-${shape} ${className}`.trim()}
		class:fb-active={active}
		class:fb-hovered={hovered}
		class:fb-pressed={pressed}
		class:fb-magnetic={magnetic}
		style={mergedStyle}
		onpointerenter={handlePointerEnter}
		onpointermove={handlePointerMove}
		onpointerleave={handlePointerLeave}
		onpointerdown={handlePointerDown}
		onkeydown={handleKeyDown}
		onfocus={handleFocus}
		onblur={handleBlur}
		{...rest}
	>
		{@render innerLayers()}
	</a>
{:else}
	<button
		bind:this={rootEl}
		{type}
		{disabled}
		class={`fluid-btn fb-size-${size} fb-shape-${shape} ${className}`.trim()}
		class:fb-active={active}
		class:fb-hovered={hovered}
		class:fb-pressed={pressed}
		class:fb-magnetic={magnetic}
		style={mergedStyle}
		onpointerenter={handlePointerEnter}
		onpointermove={handlePointerMove}
		onpointerleave={handlePointerLeave}
		onpointerdown={handlePointerDown}
		onkeydown={handleKeyDown}
		onfocus={handleFocus}
		onblur={handleBlur}
		{...rest}
	>
		{@render innerLayers()}
	</button>
{/if}

<style>
	.fluid-btn {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45em;
		border: 1px solid var(--fb-border);
		border-radius: var(--fb-radius, 999px);
		background: var(--fb-bg);
		color: var(--fb-text);
		box-shadow: var(--fb-shadow);
		backdrop-filter: var(--fb-backdrop, none);
		-webkit-backdrop-filter: var(--fb-backdrop, none);
		font-family: inherit;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		overflow: hidden;
		isolation: isolate;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		transition:
			transform 0.26s cubic-bezier(0.22, 1.25, 0.36, 1),
			border-color 0.2s ease,
			box-shadow 0.24s ease,
			color 0.18s ease;
	}

	/* Sizes */
	.fb-size-xs {
		height: 26px;
		padding: 0 10px;
		font-size: 11px;
	}
	.fb-size-sm {
		height: 32px;
		padding: 0 13px;
		font-size: 12.5px;
	}
	.fb-size-md {
		height: 40px;
		padding: 0 18px;
		font-size: 13.5px;
	}
	.fb-size-lg {
		height: 48px;
		padding: 0 24px;
		font-size: 15px;
	}
	.fb-size-icon {
		width: 30px;
		height: 30px;
		padding: 0;
		font-size: 13px;
	}

	.fb-shape-circle.fb-size-xs,
	.fb-shape-square.fb-size-xs {
		width: 26px;
		padding: 0;
	}
	.fb-shape-circle.fb-size-sm,
	.fb-shape-square.fb-size-sm {
		width: 32px;
		padding: 0;
	}
	.fb-shape-circle.fb-size-md,
	.fb-shape-square.fb-size-md {
		width: 40px;
		padding: 0;
	}
	.fb-shape-circle.fb-size-lg,
	.fb-shape-square.fb-size-lg {
		width: 48px;
		padding: 0;
	}

	.fluid-btn.fb-magnetic:hover:not(:disabled) {
		transform: translateY(-1px) scale(1.022);
		border-color: color-mix(in srgb, var(--fb-border) 42%, rgba(255, 255, 255, 0.82) 58%);
		box-shadow:
			var(--fb-shadow),
			0 8px 26px rgba(20, 18, 16, 0.14);
	}
	.fluid-btn.fb-magnetic.fb-pressed:not(:disabled),
	.fluid-btn.fb-magnetic:active:not(:disabled) {
		transform: scale(0.962);
	}

	.fluid-btn.fb-active {
		border-color: color-mix(in srgb, var(--fb-border) 35%, currentColor 48%);
	}

	.fluid-btn:focus-visible {
		outline: 2px solid var(--accent, #8c2a1d);
		outline-offset: 2px;
	}

	.fluid-btn:disabled {
		opacity: 0.48;
		cursor: not-allowed;
		transform: none;
	}

	/* Zero-GPU resting liquid-glass wash (fades out seamlessly when live WebGL mounts) */
	.fb-css-liquid {
		position: absolute;
		inset: -4px;
		z-index: 0;
		pointer-events: none;
		border-radius: inherit;
		background: var(--fb-wash);
		filter: var(--fb-filter, none);
		opacity: var(--fb-opacity, 0.6);
		transition: opacity 0.22s ease;
	}
	.fb-css-liquid.fb-hidden {
		opacity: 0;
	}

	/* Live WebGL liquid-glass layer */
	.fb-fluid-layer {
		position: absolute;
		inset: -2px;
		z-index: 0;
		pointer-events: none;
		border-radius: inherit;
		overflow: hidden;
		filter: var(--fb-filter, none);
		opacity: 0;
		transition: opacity 0.2s ease;
	}
	.fb-fluid-layer.fb-ready {
		opacity: var(--fb-opacity, 0.85);
	}

	.fb-scrim {
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		border-radius: inherit;
		background: var(--fb-scrim);
	}

	/* Explosive refractive click shockwave expanding from press coordinate */
	.fb-shockwave {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		border-radius: inherit;
		background: radial-gradient(
			circle at var(--fb-rx, 50%) var(--fb-ry, 50%),
			rgba(255, 255, 255, 0.78) 0%,
			rgba(205, 240, 255, 0.42) 22%,
			rgba(255, 210, 238, 0.24) 40%,
			transparent 68%
		);
		animation: fb-ripple-burst 0.56s cubic-bezier(0.14, 1, 0.3, 1) forwards;
	}
	@keyframes fb-ripple-burst {
		0% {
			opacity: 1;
			transform: scale(0.24);
		}
		50% {
			opacity: 0.62;
		}
		100% {
			opacity: 0;
			transform: scale(1.85);
		}
	}

	/* Directional iOS-26-style 1.5px key + fill glass rim (rotates smoothly toward pointer) */
	.fb-rim-stroke {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		border-radius: inherit;
		padding: 1.5px;
		background: linear-gradient(
			var(--fb-angle, 135deg),
			var(--fb-rim) 0%,
			rgba(180, 232, 255, 0.22) 28%,
			rgba(255, 255, 255, 0.03) 56%,
			rgba(255, 198, 224, 0.16) 76%,
			var(--fb-rim-fill) 100%
		);
		-webkit-mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		mask-composite: exclude;
		opacity: 0.88;
		transition: opacity 0.2s ease;
	}
	.fluid-btn.fb-hovered .fb-rim-stroke,
	.fluid-btn.fb-pressed .fb-rim-stroke {
		opacity: 1;
	}

	/* Pointer-tracking glossy dome specular + optical caustic sheen */
	.fb-rim {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		border-radius: inherit;
		background:
			radial-gradient(
				95% 95% at var(--fb-mx, 28%) var(--fb-my, 22%),
				var(--fb-sheen) 0%,
				rgba(255, 255, 255, 0.14) 34%,
				transparent 62%
			),
			linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, transparent 42%);
		opacity: 0.64;
		transition: opacity 0.2s ease;
	}
	.fluid-btn.fb-hovered .fb-rim,
	.fluid-btn.fb-active .fb-rim {
		opacity: 1;
	}

	.fb-content {
		position: relative;
		z-index: 3;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45em;
		line-height: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.fluid-btn,
		.fb-css-liquid,
		.fb-fluid-layer,
		.fb-rim,
		.fb-rim-stroke {
			transition: none;
		}
		.fb-shockwave {
			display: none;
		}
		.fluid-btn.fb-magnetic:hover:not(:disabled),
		.fluid-btn.fb-magnetic:active:not(:disabled) {
			transform: none;
		}
	}

	@media (forced-colors: active) {
		.fluid-btn {
			border: 1px solid ButtonText;
			background: ButtonFace;
			color: ButtonText;
			box-shadow: none;
			backdrop-filter: none;
		}
		.fb-css-liquid,
		.fb-fluid-layer,
		.fb-scrim,
		.fb-shockwave,
		.fb-rim-stroke,
		.fb-rim {
			display: none;
		}
	}
</style>
