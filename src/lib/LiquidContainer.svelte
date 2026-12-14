<!--
  svelte-fluid — LiquidContainer

  Generalized, non-clickable Liquid Glass fluid-filled container (`div`, `nav`,
  `section`, `aside`, `header`, `footer`, `article`) combining Snell's-law
  convex bezel refraction (cached SVG displacement maps + WebGL bezel optics)
  with an optional live Navier-Stokes fluid interior on the shared WebGL2 host.

  Zero-GPU resting path on `motion="hover"`: wakes instantaneously on pointer
  entry and returns to zero per-frame GPU cost once idle.
-->
<script lang="ts" module>
	export type { LiquidContainerProps, ContainerTag } from './engine/types.js';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import Fluid from './Fluid.svelte';
	import type { FluidHandle, LiquidContainerProps, RGB } from './engine/types.js';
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

	let {
		as = 'div',
		variant = 'glass',
		shape = 'rounded',
		radius = undefined,
		motion = 'hover',
		fluid = true,
		interactive = true,
		glassAlpha,
		frostiness,
		palette = 'auto',
		colors,
		backColor,
		filter,
		glassRefraction,
		glassReflectivity,
		glassChromatic,
		glassThickness,
		curl,
		viscosity,
		splatStrength = 0.75,
		bloom,
		lazy = 'once',
		seed,
		maxPixelRatio,
		class: className = '',
		style,
		children,
		...rest
	}: LiquidContainerProps = $props();

	let rootEl = $state<HTMLElement | undefined>(undefined);
	let fluidComp = $state<{ handle: FluidHandle } | undefined>(undefined);
	let hovered = $state(false);
	let fluidAwake = $state(false);
	let fluidReady = $state(false);
	let reducedMotion = $state(false);
	let boxW = $state(0);
	let boxH = $state(0);
	let svgFilterId = $state<string | null>(null);
	let colorCursor = 0;
	let lastPointer: { u: number; v: number } | null = null;
	let sheenX = $state(28);
	let sheenY = $state(22);
	let rimAngle = $state(135);
	let sleepTimer: ReturnType<typeof setTimeout> | undefined;

	onMount(() => {
		const stop = watchReducedMotion((v) => (reducedMotion = v));
		let ro: ResizeObserver | undefined;
		if (rootEl && typeof ResizeObserver !== 'undefined') {
			const updateSize = (w: number, h: number) => {
				if (Math.abs(w - boxW) >= 2 || Math.abs(h - boxH) >= 2) {
					boxW = Math.round(w);
					boxH = Math.round(h);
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
			ro?.disconnect();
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
	const borderRadius = $derived(
		radius !== undefined && Number.isFinite(radius) && radius >= 0 ? `${radius}px` : shapeBorderRadius(shape)
	);
	const containerShape = $derived(shapeToContainerShape(shape));

	const blurPx = $derived(filterOverride?.blur ?? spec.filter.blur);
	const backdropBlurPx = $derived(filterOverride?.backdropBlur ?? spec.filter.backdropBlur);
	const isBlurred = $derived(blurPx >= 2.5);
	const resolvedGlassRefraction = $derived(glassRefraction ?? spec.glassRefraction);
	const resolvedGlassReflectivity = $derived(glassReflectivity ?? spec.glassReflectivity);
	const resolvedGlassChromatic = $derived(glassChromatic ?? spec.glassChromatic);
	const resolvedGlassThickness = $derived(glassThickness ?? spec.glassThickness);
	const resolvedCurl = $derived(curl ?? spec.curl);
	const resolvedViscosity = $derived(viscosity ?? spec.viscosity);
	const resolvedBloom = $derived(bloom ?? spec.bloom);
	const resolvedBackColor = $derived(backColor ?? spec.backColor);
	const resolvedAutoSplatColor = $derived.by(() => {
		if (resolvedPalette.colorful) return undefined;
		const c = resolvedPalette.colors[0];
		return { r: c.r * 0.18, g: c.g * 0.18, b: c.b * 0.18 };
	});
	const resolvedDpr = $derived(maxPixelRatio !== undefined ? maxPixelRatio : isBlurred ? 1 : 1.25);
	const isAlwaysLive = $derived(resolvedMotion === 'ambient' || resolvedMotion === 'energetic');
	const isStill = $derived(resolvedMotion === 'still');
	const mountFluid = $derived(fluid && !isStill && (isAlwaysLive || fluidAwake));
	const resolvedMaxFps = $derived(hovered ? 60 : isAlwaysLive ? 30 : 60);

	$effect(() => {
		if (!fluid || isStill || !isAlwaysLive) {
			if (!hovered) fluidAwake = false;
		}
	});

	$effect(() => {
		if (!spec.transparent || spec.bezel.strength <= 0 || boxW < 12 || boxH < 12) {
			svgFilterId = null;
			return;
		}
		const baseGeom = shapeOpticsGeometry(shape, boxW, boxH);
		const geomRadius =
			radius !== undefined && Number.isFinite(radius) && radius >= 0
				? Math.min(radius, Math.min(boxW, boxH) * 0.5)
				: baseGeom.radius;
		const baseRefract = glassRefraction ?? spec.glassRefraction;
		const refractScale = spec.glassRefraction > 0 ? baseRefract / spec.glassRefraction : 1;
		const hoverOpticalBoost = hovered ? 1.18 : 1;
		const strength = Math.max(0, Math.min(4.2, spec.bezel.strength * refractScale * hoverOpticalBoost));
		const dispersion = Math.max(0, Math.min(1.15, resolvedGlassChromatic));
		const innerBlur = backdropBlurPx > 1.2 ? Math.min(10, backdropBlurPx * 0.42) : 0;

		const handle: BackdropGlassHandle | null = acquireBackdropGlassFilter(
			{ width: boxW, height: boxH, radius: geomRadius, exponent: baseGeom.exponent },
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
		const cssBackdrop = resolvedFilter.backdropFilterCss;
		if (!svgFilterId) return cssBackdrop;
		return `url(#${svgFilterId}) ${cssBackdrop}`;
	});

	const cssLiquidWash = $derived.by(() => {
		const cols = resolvedPalette.colors;
		const c0 = cols[0] ?? { r: 0.4, g: 0.72, b: 0.98 };
		const c1 = cols[1] ?? cols[0] ?? { r: 0.2, g: 0.82, b: 0.92 };
		const c2 = cols[2] ?? cols[0] ?? { r: 0.6, g: 0.48, b: 0.96 };
		const rgb = (c: RGB, a: number) =>
			`rgba(${Math.round(Math.min(1, c.r) * 255)}, ${Math.round(Math.min(1, c.g) * 255)}, ${Math.round(Math.min(1, c.b) * 255)}, ${a})`;
		const a0 = spec.transparent ? 0.24 : 0.42;
		const a1 = spec.transparent ? 0.18 : 0.34;
		return [
			`radial-gradient(64% 120% at 24% 38%, ${rgb(c0, a0)}, transparent 72%)`,
			`radial-gradient(60% 115% at 76% 64%, ${rgb(c1, a1)}, transparent 74%)`,
			`radial-gradient(50% 90% at 50% 50%, ${rgb(c2, a1 * 0.7)}, transparent 78%)`
		].join(', ');
	});

	const liveOpacity = $derived.by(() => {
		const base = resolvedFilter.opacity;
		if (hovered) return Math.min(1, base * 1.08);
		return base;
	});

	function nextColor(boost = 1): RGB {
		const list = resolvedPalette.colors;
		const c = list[colorCursor % list.length] ?? { r: 0.5, g: 0.7, b: 1 };
		colorCursor++;
		return { r: c.r * boost, g: c.g * boost, b: c.b * boost };
	}

	function wakeFluid() {
		clearTimeout(sleepTimer);
		if (!fluid || isStill) return;
		if (!fluidAwake) fluidAwake = true;
		fluidComp?.handle.resume();
	}

	function scheduleSleep() {
		clearTimeout(sleepTimer);
		if (isAlwaysLive || !fluidAwake) return;
		sleepTimer = setTimeout(() => {
			if (!hovered) {
				fluidComp?.handle.pause();
				fluidAwake = false;
				fluidReady = false;
			}
		}, 1400);
	}

	function handleFluidReady() {
		fluidReady = true;
	}

	function relCoords(e: PointerEvent): { u: number; v: number } | null {
		if (!rootEl) return null;
		const rect = rootEl.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return null;
		return {
			u: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
			v: Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height))
		};
	}

	function handlePointerEnter(e: PointerEvent) {
		if (!interactive) return;
		hovered = true;
		lastPointer = relCoords(e);
		if (lastPointer) {
			sheenX = lastPointer.u * 100;
			sheenY = (1 - lastPointer.v) * 100;
			rimAngle = Math.round((Math.atan2(0.5 - lastPointer.v, lastPointer.u - 0.5) * 180) / Math.PI + 90);
		}
		if (fluid && !isStill) wakeFluid();
	}

	function handlePointerMove(e: PointerEvent) {
		if (!interactive) return;
		const pt = relCoords(e);
		if (!pt) return;
		sheenX = pt.u * 100;
		sheenY = (1 - pt.v) * 100;
		rimAngle = Math.round((Math.atan2(0.5 - pt.v, pt.u - 0.5) * 180) / Math.PI + 90);
		if (fluid && !isStill && lastPointer) {
			const dx = pt.u - lastPointer.u;
			const dy = pt.v - lastPointer.v;
			if (Math.hypot(dx, dy) > 0.008 && fluidComp?.handle) {
				const f = profile.splatForce * 0.2 * splatStrength;
				fluidComp.handle.splat(pt.u, pt.v, dx * f, dy * f, nextColor(0.5));
			}
		}
		lastPointer = pt;
	}

	function handlePointerLeave() {
		hovered = false;
		lastPointer = null;
		sheenX = 28;
		sheenY = 22;
		rimAngle = 135;
		scheduleSleep();
	}

	const rootStyleVars = $derived(
		[
			`--lc-radius: ${borderRadius}`,
			`--lc-bg: ${glassLayers.surface}`,
			`--lc-border: ${spec.borderColor}`,
			`--lc-rim: ${spec.rimLight}`,
			`--lc-rim-fill: ${spec.rimFill}`,
			`--lc-sheen: ${spec.sheenColor}`,
			`--lc-scrim: ${glassLayers.scrim}`,
			`--lc-shadow: ${spec.shadow}`,
			`--lc-filter: ${resolvedFilter.filterCss}`,
			`--lc-backdrop: ${resolvedBackdropFilter}`,
			`--lc-opacity: ${liveOpacity}`,
			`--lc-wash: ${cssLiquidWash}`,
			`--lc-mx: ${sheenX.toFixed(1)}%`,
			`--lc-my: ${sheenY.toFixed(1)}%`,
			`--lc-angle: ${rimAngle}deg`
		].join('; ')
	);

	const mergedStyle = $derived(style ? `${rootStyleVars}; ${style}` : rootStyleVars);
</script>

<svelte:element
	this={as}
	bind:this={rootEl}
	class={`lc-root lc-shape-${shape} ${className}`.trim()}
	class:lc-hovered={hovered}
	style={mergedStyle}
	onpointerenter={handlePointerEnter}
	onpointermove={handlePointerMove}
	onpointerleave={handlePointerLeave}
	{...rest}
>
	<span class="lc-layer lc-css-liquid" class:lc-hidden={mountFluid && (fluidReady || isAlwaysLive)} aria-hidden="true"></span>
	{#if mountFluid}
		<span class="lc-layer lc-fluid-layer" class:lc-ready={fluidReady || isAlwaysLive} aria-hidden="true">
			<Fluid
				bind:this={fluidComp}
				preferSharedContext
				lazy={isAlwaysLive ? lazy : false}
				{seed}
				maxPixelRatio={resolvedDpr}
				maxFps={resolvedMaxFps}
				simResolution={48}
				dyeResolution={isBlurred ? 64 : 96}
				pressureIterations={10}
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
	<span class="lc-layer lc-scrim" aria-hidden="true"></span>
	<span class="lc-layer lc-rim-stroke" aria-hidden="true"></span>
	<span class="lc-layer lc-rim" aria-hidden="true"></span>
	{@render children?.()}
</svelte:element>

<style>
	.lc-root {
		position: relative;
		box-sizing: border-box;
		border-radius: var(--lc-radius, 14px);
		background: var(--lc-bg);
		border: 1px solid var(--lc-border);
		box-shadow: var(--lc-shadow);
		backdrop-filter: var(--lc-backdrop);
		-webkit-backdrop-filter: var(--lc-backdrop);
		overflow: hidden;
		isolation: isolate;
	}

	.lc-root > :global(:not(.lc-layer)) {
		position: relative;
		z-index: 2;
	}

	.lc-css-liquid,
	.lc-fluid-layer {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		border-radius: inherit;
		overflow: hidden;
	}
	.lc-css-liquid {
		background-image: var(--lc-wash);
		opacity: var(--lc-opacity, 0.9);
		transition: opacity 220ms ease;
	}
	.lc-css-liquid.lc-hidden {
		opacity: 0;
	}
	.lc-fluid-layer {
		filter: var(--lc-filter);
		opacity: 0;
		transition: opacity 220ms ease;
	}
	.lc-fluid-layer.lc-ready {
		opacity: var(--lc-opacity, 0.92);
	}
	.lc-fluid-layer :global(.svelte-fluid-container),
	.lc-fluid-layer :global(canvas) {
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.lc-scrim {
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		background: var(--lc-scrim);
		pointer-events: none;
	}

	.lc-rim-stroke {
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		padding: 1px;
		background: linear-gradient(var(--lc-angle, 135deg), var(--lc-rim), transparent 48%, var(--lc-rim-fill));
		-webkit-mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		mask:
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask-composite: exclude;
		pointer-events: none;
	}

	.lc-rim {
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		background: radial-gradient(58% 72% at var(--lc-mx, 28%) var(--lc-my, 22%), var(--lc-sheen), transparent 70%);
		opacity: 0.72;
		pointer-events: none;
		transition: opacity 180ms ease;
	}
	.lc-root.lc-hovered .lc-rim {
		opacity: 1;
	}
</style>
