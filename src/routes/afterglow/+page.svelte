<script lang="ts">
	import Tuner from './Tuner.svelte';
	import { tick } from 'svelte';
	import { randomSeed } from '$lib/engine/rng.js';
	import {
		Fluid,
		FluidBackground,
		type ContainerShape,
		type DissipationCurve,
		type DyeAdvection,
		type DyeMixMode,
		type FluidHandle,
		type InitialFillConfig,
		type InitialSplatDistribution,
		type PointerMode,
		type RGB,
		type ToneMapping
	} from '$lib/index.js';
	import {
		AFTERGLOW_CONFIG,
		AFTERGLOW_RANDOM_CONFIG,
		AFTERGLOW_MARBLING_CONFIG,
		AFTERGLOW_THERMAL_CONFIG
	} from '$lib/presets/registry.js';
	import SeoHead from '../components/SeoHead.svelte';

	type LookId = 'splats' | 'splatsFlat' | 'marbling' | 'thermal' | 'aurora' | 'obsidian';
	type StageMode = 'background' | 'card';
	type CardShape = 'none' | 'roundedRect' | 'circle';

	const LOOKS: Record<
		LookId,
		{
			label: string;
			opening: 'splats' | 'palette' | 'energy';
			hotHex: string;
			intensity: number;
			contrast: number;
			initialDecay: number;
			coolDuration: number;
			decayCurve: DissipationCurve;
			lockTarget: number;
			dragDecay: number;
			velocityDissipation: number;
			curl: number;
			shading: boolean;
			toneMapping: ToneMapping;
			colorRamp: ReadonlyArray<RGB> | null;
			colorRampRange: [number, number];
			backColor: RGB;
		}
	> = {
		splats: {
			label: 'Big Bang Splats (Default)',
			opening: 'splats',
			hotHex: '#fffaf0',
			intensity: 3.1,
			contrast: 0.48,
			initialDecay: AFTERGLOW_CONFIG.initialDensityDissipation ?? 0.32,
			coolDuration: AFTERGLOW_CONFIG.initialDensityDissipationDuration ?? 8,
			decayCurve: AFTERGLOW_CONFIG.initialDensityDissipationCurve ?? 'exp',
			lockTarget: 0,
			dragDecay: AFTERGLOW_CONFIG.interactionDensityDissipation ?? 0,
			velocityDissipation: AFTERGLOW_CONFIG.velocityDissipation ?? 0.62,
			curl: AFTERGLOW_CONFIG.curl ?? 30,
			shading: true,
			toneMapping: AFTERGLOW_CONFIG.toneMapping ?? 'none',
			colorRamp: null,
			colorRampRange: [0, 1],
			backColor: AFTERGLOW_CONFIG.backColor ?? { r: 6, g: 6, b: 10 }
		},
		splatsFlat: {
			label: 'Big Bang Splats (Flat Painterly)',
			opening: 'splats',
			hotHex: '#fffaf0',
			intensity: 3.1,
			contrast: 0.48,
			initialDecay: 1.95,
			coolDuration: 8.0,
			decayCurve: 'exp',
			lockTarget: 0,
			dragDecay: 0,
			velocityDissipation: 0.62,
			curl: 30,
			shading: false,
			toneMapping: 'none',
			colorRamp: null,
			colorRampRange: [0, 1],
			backColor: { r: 4, g: 4, b: 6 }
		},
		marbling: {
			label: 'Marbling (Procedural Fill)',
			opening: 'palette',
			hotHex: '#fffaf0',
			intensity: AFTERGLOW_MARBLING_CONFIG.initialFill?.intensity ?? 3.1,
			contrast: AFTERGLOW_MARBLING_CONFIG.initialFill?.contrast ?? 0.48,
			initialDecay: AFTERGLOW_MARBLING_CONFIG.initialDensityDissipation ?? 1.45,
			coolDuration: AFTERGLOW_MARBLING_CONFIG.initialDensityDissipationDuration ?? 2.4,
			decayCurve: AFTERGLOW_MARBLING_CONFIG.initialDensityDissipationCurve ?? 'easeOut',
			// Default off in the interactive preview so initialDecay / coolDuration always run their full schedule
			// unless the user explicitly enables peak-brightness early lock via the lockTarget slider.
			lockTarget: 0,
			dragDecay: 0,
			velocityDissipation: AFTERGLOW_MARBLING_CONFIG.velocityDissipation ?? 0.45,
			curl: AFTERGLOW_MARBLING_CONFIG.curl ?? 14,
			shading: true,
			toneMapping: 'agx',
			colorRamp: null,
			colorRampRange: [0, 1],
			backColor: AFTERGLOW_MARBLING_CONFIG.backColor ?? { r: 8, g: 7, b: 14 }
		},
		thermal: {
			label: 'Thermal Ramp',
			opening: 'energy',
			hotHex: '#fffaeb',
			intensity: AFTERGLOW_THERMAL_CONFIG.initialFill?.intensity ?? 2.4,
			contrast: AFTERGLOW_THERMAL_CONFIG.initialFill?.contrast ?? 0.52,
			initialDecay: 1.05,
			coolDuration: AFTERGLOW_THERMAL_CONFIG.initialDensityDissipationDuration ?? 2.4,
			decayCurve: 'easeOut',
			lockTarget: 0,
			dragDecay: 0,
			velocityDissipation: 0.45,
			curl: 14,
			shading: true,
			toneMapping: 'agx',
			colorRamp: AFTERGLOW_THERMAL_CONFIG.colorRamp ?? null,
			colorRampRange: AFTERGLOW_THERMAL_CONFIG.colorRampRange ?? [0.42, 1.02],
			backColor: { r: 8, g: 5, b: 14 }
		},
		aurora: {
			label: 'Aurora Ramp',
			opening: 'energy',
			hotHex: '#f5f8ff',
			intensity: 2.4,
			contrast: 0.52,
			initialDecay: 1.05,
			coolDuration: 2.4,
			decayCurve: 'easeOut',
			lockTarget: 0,
			dragDecay: 0,
			velocityDissipation: 0.45,
			curl: 14,
			shading: true,
			toneMapping: 'agx',
			colorRamp: [
				{ r: 0.02, g: 0.03, b: 0.1 },
				{ r: 0.07, g: 0.18, b: 0.45 },
				{ r: 0.14, g: 0.62, b: 0.78 },
				{ r: 0.56, g: 0.32, b: 0.86 },
				{ r: 0.95, g: 0.72, b: 0.96 },
				{ r: 1.6, g: 1.6, b: 1.65 }
			],
			colorRampRange: [0.42, 1.02],
			backColor: { r: 5, g: 7, b: 18 }
		},
		obsidian: {
			label: 'Obsidian Silk',
			opening: 'energy',
			hotHex: '#fffcf7',
			intensity: 2.4,
			contrast: 0.54,
			initialDecay: 1.05,
			coolDuration: 2.4,
			decayCurve: 'easeOut',
			lockTarget: 0,
			dragDecay: 0,
			velocityDissipation: 0.45,
			curl: 14,
			shading: true,
			toneMapping: 'agx',
			colorRamp: [
				{ r: 0.04, g: 0.04, b: 0.06 },
				{ r: 0.16, g: 0.18, b: 0.24 },
				{ r: 0.44, g: 0.46, b: 0.54 },
				{ r: 0.86, g: 0.78, b: 0.66 },
				{ r: 1.55, g: 1.52, b: 1.46 }
			],
			colorRampRange: [0.42, 1.02],
			backColor: { r: 10, g: 10, b: 14 }
		}
	};

	function hexToRgb01(hex: string): RGB {
		const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
		if (!m) return { r: 1, g: 0.98, b: 0.94 };
		return {
			r: parseInt(m[1], 16) / 255,
			g: parseInt(m[2], 16) / 255,
			b: parseInt(m[3], 16) / 255
		};
	}

	let stageMode = $state<StageMode>('background');
	let cardShape = $state<CardShape>('roundedRect');
	let lookId = $state<LookId>('splats');
	let pointerMode = $state<PointerMode>(AFTERGLOW_CONFIG.pointerMode ?? 'hybrid');
	let bursts = $state({
		stratified: {
			radius: AFTERGLOW_CONFIG.initialSplatRadius ?? 2.2,
			density: AFTERGLOW_CONFIG.initialSplatDensity ?? 24,
			intensity: AFTERGLOW_CONFIG.initialSplatIntensity ?? 12
		},
		random: {
			radius: AFTERGLOW_RANDOM_CONFIG.initialSplatRadius,
			density: AFTERGLOW_RANDOM_CONFIG.initialSplatDensity,
			intensity: AFTERGLOW_RANDOM_CONFIG.initialSplatIntensity
		}
	});
	let openingSeed = $state(randomSeed());
	let initialBackColorHex = $state('#ffffff');
	let initialBackColorDuration = $state(AFTERGLOW_CONFIG.initialBackColorDuration ?? 3.5);
	let useInitialBackColor = $state(AFTERGLOW_CONFIG.initialBackColor != null);
	let initialSplatDistribution = $state<InitialSplatDistribution>(
		AFTERGLOW_RANDOM_CONFIG.initialSplatDistribution
	);
	const burst = $derived(bursts[initialSplatDistribution]);
	let fillIntensity = $state(LOOKS.splats.intensity);
	let fillContrast = $state(LOOKS.splats.contrast);
	let fillSwirl = $state(22);
	let hotHex = $state(LOOKS.splats.hotHex);
	let decay = $state({
		stratified: LOOKS.splats.initialDecay,
		random: AFTERGLOW_RANDOM_CONFIG.initialDensityDissipation,
		fill: LOOKS.marbling.initialDecay
	});
	const decayKey = $derived(LOOKS[lookId].opening === 'splats' ? initialSplatDistribution : 'fill');
	const initialDecay = $derived(decay[decayKey]);
	let durations = $state({
		stratified: LOOKS.splats.coolDuration,
		random: AFTERGLOW_RANDOM_CONFIG.initialDensityDissipationDuration,
		fill: LOOKS.marbling.coolDuration
	});
	const coolDuration = $derived(durations[decayKey]);
	let decayCurve = $state<DissipationCurve>(LOOKS.splats.decayCurve);
	let dragDecay = $state(LOOKS.splats.dragDecay);
	let lockTarget = $state(LOOKS.splats.lockTarget);
	let steadyDecay = $state(0);
	let velocityDissipation = $state(LOOKS.splats.velocityDissipation);
	let ambientDrift = $state(AFTERGLOW_CONFIG.ambientDrift ?? 0);
	let pointerRadius = $state(AFTERGLOW_CONFIG.splatRadius ?? 0.09);
	let pointerForce = $state(AFTERGLOW_CONFIG.splatForce ?? 1600);
	let stirRadius = $state(AFTERGLOW_CONFIG.stirRadius ?? 0.012);
	let stirForce = $state(AFTERGLOW_CONFIG.stirForce ?? 160);
	let curl = $state(LOOKS.splats.curl);
	let shading = $state(LOOKS.splats.shading);
	let dyeAdvection = $state<DyeAdvection>(AFTERGLOW_CONFIG.dyeAdvection ?? 'marbled');
	let dyeMixMode = $state<DyeMixMode>('additive');
	let controlsOpen = $state(true);
	let showOverlayCopy = $state(false);
	let isLocked = $state(false);
	let manualLockActive = $state(false);
	let liveDecay = $state(0);
	let stageKey = $state(0);

	let bgRef = $state<{ handle: FluidHandle } | undefined>(undefined);
	let cardRef = $state<{ handle: FluidHandle } | undefined>(undefined);

	function hexToRgb255(hex: string): RGB {
		const clean = hex.replace('#', '').trim();
		if (clean.length !== 6) return { r: 255, g: 255, b: 255 };
		const n = Number.parseInt(clean, 16);
		if (!Number.isFinite(n)) return { r: 255, g: 255, b: 255 };
		return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
	}

	const initialBackColor = $derived<RGB | null>(useInitialBackColor ? hexToRgb255(initialBackColorHex) : null);

	const look = $derived(LOOKS[lookId]);
	const hotColor = $derived(hexToRgb01(hotHex));

	const initialFill = $derived.by<InitialFillConfig | null>(() => {
		if (look.opening === 'splats') return null;
		return {
			mode: look.opening,
			hotColor,
			colors: look.opening === 'palette' ? AFTERGLOW_MARBLING_CONFIG.initialFill?.colors : undefined,
			intensity: fillIntensity,
			scale: 2.3,
			contrast: fillContrast,
			swirl: fillSwirl
		};
	});

	const colorRamp = $derived.by<ReadonlyArray<RGB> | null>(() => {
		if (!look.colorRamp) return null;
		// Keep the hottest top stop tinted by the user's selected hotColor at HDR peak.
		const next = look.colorRamp.map((c) => ({ ...c }));
		const peak = next[next.length - 1];
		const peakBoost = Math.max(peak.r, peak.g, peak.b);
		next[next.length - 1] = {
			r: hotColor.r * peakBoost,
			g: hotColor.g * peakBoost,
			b: hotColor.b * peakBoost
		};
		return next;
	});

	const containerShape = $derived.by<ContainerShape | null>(() => {
		if (stageMode !== 'card') return null;
		if (cardShape === 'circle') return { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.46 };
		if (cardShape === 'roundedRect') {
			return { type: 'roundedRect', cx: 0.5, cy: 0.5, halfW: 0.49, halfH: 0.49, cornerRadius: 0.06 };
		}
		return null;
	});

	function activeHandle(): FluidHandle | undefined {
		return stageMode === 'background' ? bgRef?.handle : cardRef?.handle;
	}


	const panels = ['Cooling', 'Opening', 'Motion', 'Stage'] as const;
	let panel = $state<(typeof panels)[number]>('Cooling');

	// A snapshot includes the seed and the inactive distributions' settings.
	// Restoring it replays the same opening, independent of subsequent pointer input.
	function snapshot() {
		return $state.snapshot({
			stageMode, cardShape, lookId, pointerMode, bursts,
			openingSeed, initialBackColorHex, initialBackColorDuration, useInitialBackColor, initialSplatDistribution,
			fillIntensity, fillContrast, fillSwirl, hotHex, decay,
			durations, decayCurve, dragDecay, lockTarget, steadyDecay,
			velocityDissipation, ambientDrift, pointerRadius, pointerForce, stirRadius,
			stirForce, curl, shading, dyeAdvection, dyeMixMode,
			showOverlayCopy
		});
	}
	type Settings = ReturnType<typeof snapshot>;
	const defaults = snapshot();
	let bank = $state<'A' | 'B'>('A');
	let alternate = $state.raw<Settings | null>(null);
	let beforeReset = $state.raw<Settings | null>(null);

	function restore(settings: Settings) {
		({
			stageMode, cardShape, lookId, pointerMode, bursts,
			openingSeed, initialBackColorHex, initialBackColorDuration, useInitialBackColor, initialSplatDistribution,
			fillIntensity, fillContrast, fillSwirl, hotHex, decay,
			durations, decayCurve, dragDecay, lockTarget, steadyDecay,
			velocityDissipation, ambientDrift, pointerRadius, pointerForce, stirRadius,
			stirForce, curl, shading, dyeAdvection, dyeMixMode,
			showOverlayCopy
		} = structuredClone(settings));
		rebuild();
	}
	function compare() {
		const current = snapshot();
		const next = alternate ?? current;
		alternate = current;
		bank = bank === 'A' ? 'B' : 'A';
		beforeReset = null;
		restore(next);
	}

	function rebuild() {
		manualLockActive = false;
		isLocked = false;
		stageKey++;
	}

	// Match the solver's scheduled decay, before manual or brightness locks.
	const reference = $derived.by(() => {
		if (!alternate) return null;
		const key = LOOKS[alternate.lookId].opening === 'splats' ? alternate.initialSplatDistribution : 'fill';
		return {
			start: alternate.decay[key], end: alternate.steadyDecay,
			duration: alternate.durations[key], curve: alternate.decayCurve
		};
	});
	const peak = $derived(Math.max(2, initialDecay, steadyDecay, reference?.start ?? 0, reference?.end ?? 0));
	const seconds = $derived(Math.max(12, coolDuration, reference?.duration ?? 0));

	function plot(start: number, end: number, duration: number, curve: DissipationCurve) {
		const width = 300 * duration / seconds;
		const y = (rate: number) => 65 - 60 * rate / peak;
		if (!duration) return 'M0 ' + y(end) + ' H300';
		if (curve === 'step') return 'M0 ' + y(start) + ' H' + width + ' V' + y(end) + ' H300';
		return Array.from({ length: 101 }, (_, i) => {
			const t = i / 100;
			const weight = curve === 'linear' ? 1 - t
				: curve === 'easeOut' ? (1 - t) ** 2
				: (Math.exp(-4.6 * t) - Math.exp(-4.6)) / (1 - Math.exp(-4.6));
			return (i ? 'L' : 'M') + width * t + ' ' + y(end + (start - end) * weight);
		}).join(' ') + ' H300';
	}

	function selectLook(next: LookId) {
		lookId = next;
		ambientDrift = next === 'splats' ? AFTERGLOW_CONFIG.ambientDrift ?? 0 : 0;
		dyeAdvection = next === 'splats' ? 'marbled' : 'maccormack';
		const cfg = LOOKS[next];
		fillIntensity = cfg.intensity;
		fillContrast = cfg.contrast;
		hotHex = cfg.hotHex;
		if (cfg.opening !== 'splats') {
			decay.fill = cfg.initialDecay;
			durations.fill = cfg.coolDuration;
		}
		decayCurve = cfg.decayCurve;
		dragDecay = cfg.dragDecay;
		lockTarget = cfg.lockTarget;
		velocityDissipation = cfg.velocityDissipation;
		curl = cfg.curl;
		shading = cfg.shading;
		pointerMode = cfg.opening === 'splats' ? 'hybrid' : 'stir';
		rebuild();
	}

	function newOpening() {
		if (look.opening !== 'splats') return reignite();
		// A seed is construct-only. Keep it stable when comparing slider changes.
		openingSeed = randomSeed();
		stageKey++;
		manualLockActive = false;
		isLocked = false;
	}

	async function reignite() {
		// Wait for Svelte's reactive props effect to flush new config values to engine.setConfig()
		// before reseed() replays the opening fill/splats and resets simTime = 0.
		await tick();
		const h = activeHandle();
		if (h) h.reseed();
		else stageKey++;
		manualLockActive = false;
		isLocked = false;
	}

	function toggleLock() {
		const h = activeHandle();
		if (!h) return;
		if (manualLockActive) {
			h.unlockDecay();
			manualLockActive = false;
			isLocked = h.isDecayLocked;
		} else if (!h.isDecayLocked) {
			h.lockDecay();
			manualLockActive = true;
			isLocked = true;
		}
	}

	$effect(() => {
		if (typeof window === 'undefined') return;
		const id = window.setInterval(() => {
			const h = activeHandle();
			if (h) {
				isLocked = h.isDecayLocked;
				liveDecay = h.effectiveDensityDissipation;
			}
		}, 120);
		return () => window.clearInterval(id);
	});
</script>

<SeoHead
	title="Afterglow — svelte-fluid"
	description="Unlisted interactive preview for the Afterglow preset and fluid lock-in controls."
	noindex
/>

<div
	class="preview-root"
	style:background={stageMode === 'background' && initialBackColor
		? `rgb(${initialBackColor.r}, ${initialBackColor.g}, ${initialBackColor.b})`
		: undefined}
>
	{#if stageMode === 'background'}
		{#key stageKey}
			<FluidBackground
				bind:this={bgRef}
				seed={look.opening === 'splats' ? openingSeed : 704}
				maxPixelRatio={1.5}
				simResolution={128}
				dyeResolution={512}
				initialSplatCount={0}
				initialSplatDensity={look.opening === 'splats' ? burst.density : null}
				initialSplatRadius={look.opening === 'splats' ? burst.radius : null}
				initialSplatIntensity={look.opening === 'splats' ? burst.intensity : null}
				{initialSplatDistribution}
				{initialFill}
				densityDissipation={steadyDecay}
				initialDensityDissipation={initialDecay}
				initialDensityDissipationDuration={coolDuration}
				initialDensityDissipationCurve={decayCurve}
				interactionDensityDissipation={dragDecay > 0 ? dragDecay : null}
				densityLockTarget={lockTarget > 0 ? lockTarget : null}
				{dyeAdvection}
				{dyeMixMode}
				{colorRamp}
				colorRampRange={look.colorRampRange}
				{velocityDissipation}
				viscosity={0}
				{ambientDrift}
				{curl}
				vorticityAdaptive={0.35}
				pressure={0.8}
				pressureIterations={24}
				{pointerMode}
				splatOnHover={true}
				splatRadius={pointerRadius}
				{stirRadius}
				splatForce={pointerForce}
				{stirForce}
				{shading}
				specular={shading ? 0.14 : 0}
				toneMapping={look.toneMapping}
				bloom={true}
				bloomIterations={5}
				bloomResolution={160}
				bloomIntensity={AFTERGLOW_CONFIG.bloomIntensity ?? 0.18}
				bloomThreshold={AFTERGLOW_CONFIG.bloomThreshold ?? 1.05}
				sunrays={false}
				backColor={look.backColor}
				{initialBackColor}
				{initialBackColorDuration}
			>
				{#if showOverlayCopy}
					<div class="hero-copy">
						<h1>Afterglow</h1>
						<p>
							 {pointerMode === 'hybrid' ? 'Hover to stir. Drag to paint.' : pointerMode === 'stir' ? 'Move the pointer to stir the colors.' : 'Move the pointer to paint.'}
						</p>
					</div>
				{/if}
			</FluidBackground>
		{/key}
	{:else}
		<div class="card-stage-wrap">
			<div class="card-stage">
				{#key stageKey}
					<Fluid
						bind:this={cardRef}
						seed={look.opening === 'splats' ? openingSeed : 704}
						maxPixelRatio={1.5}
						simResolution={128}
						dyeResolution={512}
						initialSplatCount={0}
						initialSplatDensity={look.opening === 'splats' ? burst.density : null}
						initialSplatRadius={look.opening === 'splats' ? burst.radius : null}
						initialSplatIntensity={look.opening === 'splats' ? burst.intensity : null}
						{initialSplatDistribution}
						{initialFill}
						densityDissipation={steadyDecay}
						initialDensityDissipation={initialDecay}
						initialDensityDissipationDuration={coolDuration}
						initialDensityDissipationCurve={decayCurve}
						interactionDensityDissipation={dragDecay > 0 ? dragDecay : null}
						densityLockTarget={lockTarget > 0 ? lockTarget : null}
						{dyeAdvection}
						{dyeMixMode}
						{colorRamp}
						colorRampRange={look.colorRampRange}
						{velocityDissipation}
						viscosity={0}
						{ambientDrift}
						{curl}
						vorticityAdaptive={0.35}
						pressure={0.8}
						pressureIterations={24}
						{pointerMode}
						splatOnHover={true}
						splatRadius={pointerRadius}
						{stirRadius}
						splatForce={pointerForce}
						{stirForce}
						{shading}
						specular={shading ? 0.14 : 0}
						toneMapping={look.toneMapping}
						bloom={true}
						bloomIterations={5}
						bloomResolution={160}
						bloomIntensity={AFTERGLOW_CONFIG.bloomIntensity ?? 0.18}
						bloomThreshold={AFTERGLOW_CONFIG.bloomThreshold ?? 1.05}
						sunrays={false}
						{containerShape}
						backColor={look.backColor}
						{initialBackColor}
						{initialBackColorDuration}
						aria-label="Afterglow preview container"
					/>
				{/key}
			</div>
		</div>
	{/if}

	<div class="hud-anchor" data-fluid-ignore>
		{#if controlsOpen}
			<aside class="drawer" aria-label="Afterglow preview controls">
				<div class="tools">
					<strong>Afterglow</strong>
					<div class="seg">
						{#each ['A','B'] as id}
							<button aria-pressed={bank === id} class:active={bank === id} onclick={() => { if (bank !== id) compare(); }}>{id}</button>
						{/each}
					</div>
					<button onclick={() => {
						if (beforeReset) { restore(beforeReset); beforeReset = null; }
						else { beforeReset = snapshot(); restore({...defaults, openingSeed}); }
					}}>{beforeReset ? 'Undo reset' : 'Reset'}</button>
					<button class="hide" aria-label="Hide controls" title="Hide controls" onclick={() => controlsOpen = false}>
						<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
					</button>
				</div>
				<p class="hint">{alternate ? 'Switch A and B to replay each version.' : 'Choose B to copy this setup and try a variation.'}</p>
				<div class="tabs">
					{#each panels as item}
						<button aria-pressed={panel === item} onclick={() => panel = item}>{item}</button>
					{/each}
				</div>
				{#key panel + bank + decayKey + Boolean(beforeReset)}
				<div class="body">
				{#if panel === 'Stage'}
					<div class="seg">
						<button
							type="button"
							class:active={stageMode === 'background'}
							onclick={() => {
								stageMode = 'background';
								rebuild();
							}}
						>
							Background
						</button>
						<button
							type="button"
							class:active={stageMode === 'card'}
							onclick={() => {
								stageMode = 'card';
								rebuild();
							}}
						>
							Card
						</button>
					</div>
					{#if stageMode === 'card'}
						<label class="row">
							<span>Shape</span>
							<select bind:value={cardShape}>
								<option value="roundedRect">roundedRect</option>
								<option value="circle">circle</option>
								<option value="none">full rect</option>
							</select>
						</label>
					{:else}
						<label class="check">
							<input type="checkbox" bind:checked={showOverlayCopy} />
							<span>Show title and instructions</span>
						</label>
					{/if}

				{:else if panel === 'Opening'}
					<label class="row">
						<span>Look</span>
						<select
							value={lookId}
							onchange={(e) => selectLook((e.currentTarget as HTMLSelectElement).value as LookId)}
						>
							{#each Object.entries(LOOKS) as [id, item] (id)}
								<option value={id}>{item.label}</option>
							{/each}
						</select>
					</label>
					{#if look.opening === 'splats'}
						<label class="row">
							<span>Placement</span>
							<select bind:value={initialSplatDistribution} onchange={() => rebuild()}>
								<option value="stratified">Even spacing</option>
								<option value="random">Random</option>
							</select>
						</label>
						<Tuner label="Splat radius" min={0.5} max={5} step={0.01} bind:value={burst.radius} commit={rebuild} />
						<Tuner label="Density" min={6} max={64} step={1} bind:value={burst.density} commit={rebuild} />
						<Tuner label="Brightness" min={1} max={20} step={0.01} bind:value={burst.intensity} unit="×" commit={rebuild} />
					{:else}
						<label class="row">
							<span>Peak color</span>
							<div class="color-wrap">
								<input type="color" bind:value={hotHex} onchange={reignite} aria-label="Hottest opening color" />
								<code>{hotHex}</code>
							</div>
						</label>
						<Tuner label="Brightness" min={1} max={4.5} step={0.01} bind:value={fillIntensity} unit="×" commit={reignite} />
						<Tuner label="Contrast" min={0.1} max={0.9} step={0.001} bind:value={fillContrast} commit={reignite} />
						<Tuner label="Swirl" min={0} max={60} step={0.01} bind:value={fillSwirl} commit={reignite} />
					{/if}

				{:else if panel === 'Cooling'}
					<div class="plot">
						<div>
							<strong>Decay over time</strong>
							{#if isLocked && !manualLockActive}
								<span>Locked</span>
							{:else}
								<span>{manualLockActive ? 'Locked' : liveDecay.toFixed(3) + ' /s'}</span>
								<button class="lock" onclick={toggleLock} title={manualLockActive ? 'Resume scheduled decay' : 'Stop dye decay while motion continues'}>
									<svg aria-hidden="true" viewBox="0 0 24 24">
										<rect x="5" y="10" width="14" height="11" rx="2"/>
										<path d={manualLockActive ? 'M8 10V7a4 4 0 0 1 8 0' : 'M8 10V7a4 4 0 0 1 8 0v3'}/>
									</svg>
									{manualLockActive ? 'Unlock' : 'Lock'}
								</button>
							{/if}
						</div>
						<svg viewBox="0 0 300 70" role="img" aria-label={`Planned decay from ${initialDecay} to ${steadyDecay} over ${coolDuration} seconds`}>
							<defs><linearGradient id="cool" x2="1" y2="0"><stop stop-color="#ffb979"/><stop offset="1" stop-color="#7de1e9"/></linearGradient></defs>
							<path d="M0 5H300 M0 35H300 M0 65H300 M75 5V65 M150 5V65 M225 5V65" stroke="#354050" stroke-dasharray="2 4"/>
							{#if reference}
								<path d={plot(reference.start, reference.end, reference.duration, reference.curve)} stroke="#a6b7d1" stroke-dasharray="4 4" stroke-width="2" fill="none"/>
							{/if}
							<path d={plot(initialDecay, steadyDecay, coolDuration, decayCurve)} fill="none" stroke="url(#cool)" stroke-width="2.5"/>
						</svg>
						<div><span>0 s</span>{#if reference}<span>Dashed · {bank === 'A' ? 'B' : 'A'}</span>{/if}<span>{seconds.toFixed(2)} s</span></div>
					</div>
					<Tuner label="Initial decay" min={0} max={6} step={0.001} bind:value={decay[decayKey]} unit="/s" commit={reignite} />
					<Tuner label="Cooling time" min={0} max={20} step={0.01} bind:value={durations[decayKey]} unit="s" commit={reignite} />
					<label class="row">
						<span>Curve</span>
						<select bind:value={decayCurve} onchange={reignite}>
							<option value="exp">Exponential</option>
							<option value="easeOut">Ease out</option>
							<option value="linear">Linear</option>
							<option value="step">Step</option>
						</select>
					</label>
					<details>
						<summary>Lock and painting</summary>
					<Tuner label="Decay while painting" min={0} max={0.25} step={0.001} bind:value={dragDecay} unit="/s" />
					<Tuner label="Lock threshold" min={0} max={2} step={0.001} bind:value={lockTarget} commit={reignite} />
					{#if lockTarget > 0}
						<p class="hint">Auto-locks early once peak dye ≤ {lockTarget.toFixed(2)} (overrides coolDuration).</p>
					{/if}
					<Tuner label="Steady decay" min={0} max={1} step={0.001} bind:value={steadyDecay} unit="/s" />
					</details>
					<details>
						<summary>Opening backdrop</summary>
					<label class="check">
						<input type="checkbox" bind:checked={useInitialBackColor} onchange={() => rebuild()} />
						<span>Tint backdrop and bright highlights</span>
					</label>
					{#if useInitialBackColor}
						<label class="row">
							<span>Color</span>
							<div class="color-wrap">
								<input type="color" bind:value={initialBackColorHex} onchange={() => rebuild()} aria-label="Backdrop and highlight color" />
								<code>{initialBackColorHex}</code>
							</div>
						</label>
						<Tuner label="Backdrop fade" min={0} max={6} step={0.01} bind:value={initialBackColorDuration} unit="s" commit={rebuild} />
						<p class="hint">Only the backdrop fades. Bright highlights keep this color.</p>
					{/if}

					</details>
				{:else if panel === 'Motion'}
					<div class="seg">
						<button type="button" class:active={pointerMode === 'hybrid'} onclick={() => (pointerMode = 'hybrid')}>
							Hybrid
						</button>
						<button type="button" class:active={pointerMode === 'stir'} onclick={() => (pointerMode = 'stir')}>
							Stir
						</button>
						<button type="button" class:active={pointerMode === 'splat'} onclick={() => (pointerMode = 'splat')}>
							Splat
						</button>
					</div>
					{#if pointerMode !== 'stir'}
						<div class="seg">
							<button type="button" class:active={dyeMixMode === 'additive'} onclick={() => (dyeMixMode = 'additive')}>
								Additive Dye
							</button>
							<button type="button" class:active={dyeMixMode === 'paint'} onclick={() => (dyeMixMode = 'paint')}>
								Paint (Ebru)
							</button>
						</div>
					{/if}
					{#if pointerMode !== 'splat'}
						<Tuner label="Stir radius" min={0.004} max={0.1} step={0.0001} bind:value={stirRadius} />
						<Tuner label="Stir force" min={0} max={1600} step={1} bind:value={stirForce} />
					{/if}
					{#if pointerMode !== 'stir'}
						<Tuner label="Paint radius" min={0.02} max={0.4} step={0.0001} bind:value={pointerRadius} />
						<Tuner label="Paint force" min={100} max={4000} step={1} bind:value={pointerForce} />
					{/if}
					<Tuner label="Velocity damping" min={0.05} max={1.2} step={0.001} bind:value={velocityDissipation} />
					<Tuner label="Ambient drift" min={0} max={50} step={0.01} bind:value={ambientDrift} />
					<Tuner label="Curl" min={0} max={50} step={0.01} bind:value={curl} />
					<label class="check">
						<input type="checkbox" bind:checked={shading} />
						<span>Shading &amp; specular</span>
					</label>
					<label class="row">
						<span>Color flow</span>
						<select bind:value={dyeAdvection}>
							<option value="marbled">Preserve marbling</option>
							<option value="maccormack">MacCormack</option>
							<option value="semilagrangian">Soft blend</option>
						</select>
					</label>
				{/if}
				</div>
				{/key}
				<footer>
					{#if look.opening === 'splats'}
						<button class="replay" onclick={reignite} title="Replay with the same seed">
							<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/></svg>
							Replay
						</button>
					{/if}
					<button class="primary" onclick={newOpening}>
						{#if look.opening === 'splats'}
							<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q2-3 4-3h2m-3-3 3 3-3 3"/></svg>
							Re-ignite
						{:else}
							Restart
						{/if}
					</button>
				</footer>
			</aside>
		{:else}
			<button class="show" onclick={() => controlsOpen = true}>Show controls</button>
		{/if}
	</div>
</div>

<style>
	.preview-root {
		position: relative;
		min-height: 100vh;
		background: #08070e;
		color: #f6f4ef;
		font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}
	.hero-copy {
		max-width: 34rem;
		padding: 3.5rem 2.5rem;
		user-select: none;
		background: radial-gradient(ellipse at top left, #08070edb, transparent 75%);
		text-shadow: 0 1px 6px #000b;
	}
	.hero-copy h1 {
		margin: 0 0 0.65rem;
		font-size: clamp(2.4rem, 5vw, 3.75rem);
		font-weight: 600;
		letter-spacing: -0.03em;
		line-height: 1.04;
	}
	.hero-copy p {
		margin: 0;
		font-size: 1rem;
		line-height: 1.55;
		opacity: 0.88;
	}
	.card-stage-wrap {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 2rem;
		box-sizing: border-box;
	}
	.card-stage {
		width: min(860px, 92vw);
		height: min(560px, 74vh);
		border-radius: 16px;
		overflow: hidden;
		box-shadow: 0 20px 64px rgba(0, 0, 0, 0.5);
		border: 1px solid rgba(255, 255, 255, 0.14);
	}
	.hud-anchor {
		--ice:#87e0ef;
		--muted:#b2bfd1;
		position:fixed;
		top:16px;
		right:16px;
		z-index:20;
		width:min(362px,calc(100vw - 32px));
		max-height:calc(100dvh - 32px);
		display:flex;
		flex-direction:column;
		align-items:flex-end;
		gap:8px;
		font: 500 13px/1.4 Geist, system-ui, sans-serif;
		color:#f4f7fc;
		color-scheme: dark;
	}
	.hud-anchor :global(:focus-visible) { outline:2px solid var(--ice); outline-offset:2px }
	.show,.drawer { background:#151923fa; border:1px solid #ffffff26; border-radius:16px; box-shadow:0 8px 32px #080e1e33; box-sizing:border-box }
	footer,.tools,.tabs,.seg,.plot div,.check,.color-wrap { display:flex; align-items:center; gap:6px }
	footer { padding:12px 16px; border-top:1px solid #323b4b; justify-content:space-between }
	footer button,.tools .hide,.lock { display:inline-flex; align-items:center; justify-content:center; gap:7px; flex:none }
	button svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
	footer button { min-height:40px }
	footer .primary { padding:0 22px; margin-left:auto }
	.replay { color:#dbe4f1 }
	.show { flex:none; padding:0 16px; min-height:42px }
	.show:hover { background:#273140 }
	.lock { color:var(--ice); font-size:12px; min-height:30px; border:1px solid #394556; gap:4px }
	.lock svg { width:14px; height:14px }
	.plot div:first-child { min-height:30px }
	.plot strong { margin-right:auto }
	button,select { font:inherit; color:inherit; background:none; border:0; padding:0 8px; min-height:34px; border-radius:9px; cursor:pointer }
	button { flex:1; white-space:nowrap }
	button:hover { background:#ffffff12 }
	button:disabled { color:var(--muted); cursor:default }
	.primary { background:var(--ice); color:#10252d; font-weight:650 }
	.primary:hover { background:#b6eff9 }
	.drawer { width:100%; min-height:0; display:flex; flex-direction:column; overflow:hidden }
	.tools { padding:12px 12px 0 16px; gap:6px }
	.tools strong { font-size:18px; letter-spacing:-.5px; margin-right:auto }
	.tools button { flex:none; min-width:32px }
	.tools > button { color:var(--muted); padding:0 4px }
	.seg { background:#0e1119; padding:3px; border-radius:10px; gap:2px }
	.seg button { color:var(--muted); padding:0 6px }
	.seg .active { background:#334050; color:white }
	.tabs { padding:0 12px; border-bottom:1px solid #323b4b; gap:0 }
	.tabs button { color:var(--muted); border-bottom:2px solid transparent; border-radius:0; padding:0 4px; min-height:40px }
	.tabs [aria-pressed=true] { color:var(--ice); border-color:currentColor }
	.body { overflow:auto; overscroll-behavior:contain; padding:14px 18px; display:grid; gap:10px; scrollbar-width:thin; grid-auto-rows:max-content; grid-template-columns:minmax(0,1fr) }
	.plot { padding:10px 12px; border-radius:10px; background:#0e1119; color:var(--muted); font-size:12px; font-variant-numeric:tabular-nums }
	.plot div { justify-content:space-between }
	.plot strong { color:#ffc08b; font-weight:550 }
	.plot > svg { display:block; width:100%; overflow:visible; margin:4px 0 }
	.row { display:grid; grid-template-columns:80px minmax(0,1fr); gap:8px; align-items:center }
	select { min-width:0; width:100%; background:#242c39; border:1px solid #414c5d }
	.check,summary { cursor:pointer; min-height:34px }
	.check input { accent-color:var(--ice); width:17px; height:17px }
	.color-wrap input { border:none; padding:0; width:36px; height:32px }
	details { border-top:1px solid #323b4b; padding-top:6px }
	summary { line-height:34px; color:#dbe4f1 }
	summary::marker { color:var(--ice) }
	.hint { font-size:12px; color:var(--muted); margin:6px 16px 10px }
	@media(max-width:700px) {
		.hud-anchor { top:auto; bottom:max(8px,env(safe-area-inset-bottom)); right:8px; width:calc(100vw - 16px); max-height:62dvh; flex-direction:column-reverse; gap:5px }
		.tools { padding:6px 8px 0 12px; gap:3px }
		.tools strong { font-size:16px }
		footer { padding:7px 12px }
		.hint { margin:3px 14px }
		.body { padding:10px 14px }
		.hero-copy { padding:2rem 1.25rem }
		.card-stage-wrap { align-items:start; padding:1rem 0 }
	}
	@media(max-height:500px) {
		.hud-anchor { max-height:calc(100dvh - 24px) }
		.hint { display:none }
	}
</style>
