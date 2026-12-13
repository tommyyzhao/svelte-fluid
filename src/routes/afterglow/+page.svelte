<script lang="ts">
	import { tick } from 'svelte';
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
			coolDuration: AFTERGLOW_CONFIG.initialDensityDissipationDuration ?? 3.2,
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
	let initialSplatRadius = $state(AFTERGLOW_CONFIG.initialSplatRadius ?? 2.2);
	let initialSplatDensity = $state(AFTERGLOW_CONFIG.initialSplatDensity ?? 24);
	let initialSplatIntensity = $state(AFTERGLOW_CONFIG.initialSplatIntensity ?? 12);
	let initialBackColorHex = $state('#ffffff');
	let initialBackColorDuration = $state(AFTERGLOW_CONFIG.initialBackColorDuration ?? 3.5);
	let useInitialBackColor = $state(AFTERGLOW_CONFIG.initialBackColor != null);
	let initialSplatDistribution = $state<InitialSplatDistribution>(
		AFTERGLOW_CONFIG.initialSplatDistribution ?? 'stratified'
	);
	let fillIntensity = $state(LOOKS.splats.intensity);
	let fillContrast = $state(LOOKS.splats.contrast);
	let fillSwirl = $state(22);
	let hotHex = $state(LOOKS.splats.hotHex);
	let initialDecay = $state(LOOKS.splats.initialDecay);
	let coolDuration = $state(LOOKS.splats.coolDuration);
	let decayCurve = $state<DissipationCurve>(LOOKS.splats.decayCurve);
	let dragDecay = $state(LOOKS.splats.dragDecay);
	let lockTarget = $state(LOOKS.splats.lockTarget);
	let steadyDecay = $state(0);
	let velocityDissipation = $state(LOOKS.splats.velocityDissipation);
	let ambientDrift = $state(0);
	let pointerRadius = $state(AFTERGLOW_CONFIG.splatRadius ?? 0.09);
	let pointerForce = $state(AFTERGLOW_CONFIG.splatForce ?? 1600);
	let curl = $state(LOOKS.splats.curl);
	let shading = $state(LOOKS.splats.shading);
	let dyeAdvection = $state<DyeAdvection>('maccormack');
	let dyeMixMode = $state<DyeMixMode>('additive');
	let controlsOpen = $state(true);
	let showOverlayCopy = $state(true);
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

	function selectLook(next: LookId) {
		lookId = next;
		const cfg = LOOKS[next];
		fillIntensity = cfg.intensity;
		fillContrast = cfg.contrast;
		hotHex = cfg.hotHex;
		initialDecay = cfg.initialDecay;
		coolDuration = cfg.coolDuration;
		decayCurve = cfg.decayCurve;
		dragDecay = cfg.dragDecay;
		lockTarget = cfg.lockTarget;
		velocityDissipation = cfg.velocityDissipation;
		curl = cfg.curl;
		shading = cfg.shading;
		pointerMode = cfg.opening === 'splats' ? 'hybrid' : 'stir';
		stageKey++;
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
				seed={704}
				maxPixelRatio={1.5}
				simResolution={128}
				dyeResolution={512}
				initialSplatCount={0}
				initialSplatDensity={look.opening === 'splats' ? initialSplatDensity : null}
				initialSplatRadius={look.opening === 'splats' ? initialSplatRadius : null}
				initialSplatIntensity={look.opening === 'splats' ? initialSplatIntensity : null}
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
				stirRadius={pointerRadius * 0.67}
				splatForce={pointerForce}
				stirForce={pointerForce * 0.8}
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
							Giant stratified splats flood the canvas, cool gently along an asymptotic curve, then lock.
							Hover to stir; click and drag to paint fine ribbons.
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
						seed={704}
						maxPixelRatio={1.5}
						simResolution={128}
						dyeResolution={512}
						initialSplatCount={0}
						initialSplatDensity={look.opening === 'splats' ? initialSplatDensity : null}
						initialSplatRadius={look.opening === 'splats' ? initialSplatRadius : null}
						initialSplatIntensity={look.opening === 'splats' ? initialSplatIntensity : null}
						{initialSplatDistribution}
						{initialFill}
						densityDissipation={steadyDecay}
						initialDensityDissipation={initialDecay}
						initialDensityDissipationDuration={coolDuration}
						initialDensityDissipationCurve={decayCurve}
						interactionDensityDissipation={dragDecay > 0 ? dragDecay : null}
						densityLockTarget={lockTarget > 0 ? lockTarget : null}
						{dyeAdvection}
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
						stirRadius={pointerRadius * 0.67}
						splatForce={pointerForce}
						stirForce={pointerForce * 0.8}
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
		<div class="hud-bar">
			<button type="button" class="btn primary" onclick={reignite}>Re-ignite</button>
			<button
				type="button"
				class="btn"
				class:active={isLocked}
				disabled={isLocked && !manualLockActive}
				onclick={toggleLock}
			>
				{#if isLocked}
					{manualLockActive ? 'Manual Lock (Unlock)' : 'Locked (0 decay)'}
				{:else}
					Cooling ({liveDecay.toFixed(2)}/s) · Lock
				{/if}
			</button>
			<button type="button" class="btn" onclick={() => (controlsOpen = !controlsOpen)}>
				{controlsOpen ? 'Hide controls' : 'Controls'}
			</button>
		</div>

		{#if controlsOpen}
			<aside class="drawer" aria-label="Afterglow preview controls">
				<div class="section">
					<div class="section-title">Stage</div>
					<div class="seg">
						<button
							type="button"
							class:active={stageMode === 'background'}
							onclick={() => {
								stageMode = 'background';
								stageKey++;
							}}
						>
							Full Background
						</button>
						<button
							type="button"
							class:active={stageMode === 'card'}
							onclick={() => {
								stageMode = 'card';
								stageKey++;
							}}
						>
							&lt;Fluid&gt; Card
						</button>
					</div>
					{#if stageMode === 'card'}
						<label class="row">
							<span>shape</span>
							<select bind:value={cardShape}>
								<option value="roundedRect">roundedRect</option>
								<option value="circle">circle</option>
								<option value="none">full rect</option>
							</select>
						</label>
					{:else}
						<label class="check">
							<input type="checkbox" bind:checked={showOverlayCopy} />
							<span>Show hero copy</span>
						</label>
					{/if}
				</div>

				<div class="section">
					<div class="section-title">Opening</div>
					<label class="row">
						<span>look</span>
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
							<span>splatDist</span>
							<select bind:value={initialSplatDistribution} onchange={() => stageKey++}>
								<option value="stratified">stratified (even)</option>
								<option value="random">random</option>
							</select>
						</label>
						<label class="row">
							<span>initRadius</span>
							<input type="range" min="0.5" max="5" step="0.1" bind:value={initialSplatRadius} onchange={() => stageKey++} />
							<span class="val">{initialSplatRadius.toFixed(1)}</span>
						</label>
						<label class="row">
							<span>initDensity</span>
							<input type="range" min="6" max="48" step="2" bind:value={initialSplatDensity} onchange={() => stageKey++} />
							<span class="val">{initialSplatDensity}</span>
						</label>
						<label class="row">
							<span>initIntensity</span>
							<input type="range" min="1" max="20" step="0.5" bind:value={initialSplatIntensity} onchange={() => stageKey++} />
							<span class="val">{initialSplatIntensity.toFixed(1)}×</span>
						</label>
					{:else}
						<label class="row">
							<span>hotColor</span>
							<div class="color-wrap">
								<input type="color" bind:value={hotHex} onchange={reignite} aria-label="Hottest opening color" />
								<code>{hotHex}</code>
							</div>
						</label>
						<label class="row">
							<span>intensity</span>
							<input type="range" min="1" max="4.5" step="0.1" bind:value={fillIntensity} onchange={reignite} />
							<span class="val">{fillIntensity.toFixed(1)}</span>
						</label>
						<label class="row">
							<span>contrast</span>
							<input type="range" min="0.1" max="0.9" step="0.02" bind:value={fillContrast} onchange={reignite} />
							<span class="val">{fillContrast.toFixed(2)}</span>
						</label>
						<label class="row">
							<span>initial swirl</span>
							<input type="range" min="0" max="60" step="1" bind:value={fillSwirl} onchange={reignite} />
							<span class="val">{fillSwirl}</span>
						</label>
					{/if}
				</div>

				<div class="section">
					<div class="section-title">Decay → Lock-In</div>
					<label class="row">
						<span>initialDecay</span>
						<input type="range" min="0" max="6" step="0.05" bind:value={initialDecay} onchange={reignite} />
						<span class="val">{initialDecay.toFixed(2)}</span>
					</label>
					<label class="row">
						<span>coolDuration</span>
						<input type="range" min="0" max="20" step="0.5" bind:value={coolDuration} onchange={reignite} />
						<span class="val">{coolDuration.toFixed(1)}s</span>
					</label>
					<label class="row">
						<span>curve</span>
						<select bind:value={decayCurve} onchange={reignite}>
							<option value="exp">exp (asymptotic)</option>
							<option value="easeOut">easeOut</option>
							<option value="linear">linear</option>
							<option value="step">step</option>
						</select>
					</label>
					<label class="row">
						<span>dragDecay</span>
						<input type="range" min="0" max="0.25" step="0.01" bind:value={dragDecay} />
						<span class="val">{dragDecay > 0 ? dragDecay.toFixed(2) : 'off'}</span>
					</label>
					<label class="row">
						<span>lockTarget</span>
						<input type="range" min="0" max="2" step="0.05" bind:value={lockTarget} onchange={reignite} />
						<span class="val">{lockTarget > 0 ? lockTarget.toFixed(2) : 'off'}</span>
					</label>
					{#if lockTarget > 0}
						<p class="hint">Auto-locks early once peak dye ≤ {lockTarget.toFixed(2)} (overrides coolDuration).</p>
					{/if}
					<label class="row">
						<span>steadyDecay</span>
						<input type="range" min="0" max="1" step="0.02" bind:value={steadyDecay} />
						<span class="val">{steadyDecay.toFixed(2)}</span>
					</label>
					<label class="row check">
						<input type="checkbox" bind:checked={useInitialBackColor} onchange={() => stageKey++} />
						<span>Match initial backdrop (no dark load flash)</span>
					</label>
					{#if useInitialBackColor}
						<label class="row">
							<span>initBg</span>
							<div class="color-wrap">
								<input type="color" bind:value={initialBackColorHex} onchange={() => stageKey++} aria-label="Initial backdrop color" />
								<code>{initialBackColorHex}</code>
							</div>
						</label>
						<label class="row">
							<span>bgFade</span>
							<input type="range" min="0" max="6" step="0.1" bind:value={initialBackColorDuration} onchange={() => stageKey++} />
							<span class="val">{initialBackColorDuration.toFixed(1)}s</span>
						</label>
					{/if}
				</div>

				<div class="section">
					<div class="section-title">Interaction &amp; Motion</div>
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
					<label class="row">
						<span>pointerRadius</span>
						<input type="range" min="0.02" max="0.4" step="0.01" bind:value={pointerRadius} />
						<span class="val">{pointerRadius.toFixed(2)}</span>
					</label>
					<label class="row">
						<span>pointerForce</span>
						<input type="range" min="100" max="4000" step="50" bind:value={pointerForce} />
						<span class="val">{pointerForce}</span>
					</label>
					<label class="row">
						<span>velDamping</span>
						<input type="range" min="0.05" max="1.2" step="0.05" bind:value={velocityDissipation} />
						<span class="val">{velocityDissipation.toFixed(2)}</span>
					</label>
					<label class="row">
						<span>ambientDrift</span>
						<input type="range" min="0" max="50" step="1" bind:value={ambientDrift} />
						<span class="val">{ambientDrift > 0 ? ambientDrift : 'idle'}</span>
					</label>
					<label class="row">
						<span>curl</span>
						<input type="range" min="0" max="50" step="1" bind:value={curl} />
						<span class="val">{curl}</span>
					</label>
					<label class="check">
						<input type="checkbox" bind:checked={shading} />
						<span>Shading &amp; specular</span>
					</label>
					<label class="check">
						<input
							type="checkbox"
							checked={dyeAdvection === 'maccormack'}
							onchange={(e) => {
								dyeAdvection = (e.currentTarget as HTMLInputElement).checked ? 'maccormack' : 'semilagrangian';
							}}
						/>
						<span>MacCormack dye</span>
					</label>
				</div>
			</aside>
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
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55);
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
		position: fixed;
		top: 1.25rem;
		right: 1.25rem;
		z-index: 20;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.65rem;
		pointer-events: auto;
	}
	.hud-bar {
		display: flex;
		gap: 0.45rem;
		flex-wrap: wrap;
		justify-content: flex-end;
	}
	.btn {
		appearance: none;
		border: 1px solid rgba(255, 255, 255, 0.18);
		background: rgba(14, 16, 22, 0.9);
		color: #f6f4ef;
		font-size: 0.78rem;
		font-weight: 500;
		padding: 0.48rem 0.85rem;
		border-radius: 999px;
		cursor: pointer;
		transition: background 140ms ease, border-color 140ms ease;
	}
	.btn:hover {
		background: rgba(26, 30, 40, 0.96);
		border-color: rgba(255, 255, 255, 0.32);
	}
	.btn.primary {
		background: #f6f4ef;
		color: #111318;
		border-color: transparent;
	}
	.btn.primary:hover {
		background: #ffffff;
	}
	.btn.active {
		border-color: rgba(96, 165, 250, 0.7);
		color: #bfdbfe;
	}
	.drawer {
		width: min(310px, calc(100vw - 2.5rem));
		max-height: calc(100vh - 5.5rem);
		overflow-y: auto;
		padding: 1rem;
		border-radius: 14px;
		background: rgba(14, 16, 22, 0.92);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		font-size: 0.78rem;
	}
	.section {
		display: flex;
		flex-direction: column;
		gap: 0.48rem;
		padding-bottom: 0.85rem;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
	}
	.section:last-child {
		padding-bottom: 0;
		border-bottom: none;
	}
	.section-title {
		font-size: 0.78rem;
		color: rgba(246, 244, 239, 0.86);
		font-weight: 600;
	}
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.35rem;
	}
	.seg button {
		appearance: none;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(255, 255, 255, 0.05);
		color: rgba(246, 244, 239, 0.8);
		padding: 0.38rem 0.5rem;
		border-radius: 8px;
		font-size: 0.74rem;
		cursor: pointer;
	}
	.seg button.active {
		background: rgba(255, 250, 240, 0.18);
		border-color: rgba(255, 250, 240, 0.45);
		color: #fff;
	}
	.row {
		display: grid;
		grid-template-columns: 5.5rem 1fr auto;
		align-items: center;
		gap: 0.5rem;
	}
	.row span:first-child {
		opacity: 0.78;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.72rem;
	}
	.row input[type='range'] {
		width: 100%;
		accent-color: #f6e7cb;
	}
	.row select {
		grid-column: span 2;
		background: rgba(255, 255, 255, 0.08);
		color: #f6f4ef;
		border: 1px solid rgba(255, 255, 255, 0.16);
		border-radius: 7px;
		padding: 0.3rem 0.45rem;
		font-size: 0.75rem;
	}
	.val {
		min-width: 2.5rem;
		text-align: right;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.72rem;
		opacity: 0.85;
	}
	.color-wrap {
		grid-column: span 2;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.color-wrap input[type='color'] {
		width: 1.8rem;
		height: 1.5rem;
		border: none;
		background: none;
		padding: 0;
		cursor: pointer;
	}
	.color-wrap code {
		font-size: 0.74rem;
		opacity: 0.85;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
		opacity: 0.9;
	}
	.hint {
		margin: -0.15rem 0 0;
		font-size: 0.69rem;
		line-height: 1.35;
		color: rgba(246, 231, 203, 0.78);
	}
</style>
