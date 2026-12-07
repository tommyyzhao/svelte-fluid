<script lang="ts">
	import {
		Fluid,
		FluidBackground,
		type ContainerShape,
		type DissipationCurve,
		type DyeAdvection,
		type FluidHandle,
		type InitialFillConfig,
		type PointerMode,
		type RGB,
		type ToneMapping
	} from '$lib/index.js';
	import { AFTERGLOW_CONFIG, AFTERGLOW_THERMAL_CONFIG } from '$lib/presets/registry.js';

	type LookId = 'marbling' | 'thermal' | 'aurora' | 'obsidian';
	type StageMode = 'background' | 'card';
	type CardShape = 'none' | 'roundedRect' | 'circle';

	const LOOKS: Record<
		LookId,
		{
			label: string;
			fillMode: 'palette' | 'energy';
			hotHex: string;
			intensity: number;
			contrast: number;
			lockTarget: number;
			toneMapping: ToneMapping;
			colorRamp: ReadonlyArray<RGB> | null;
			colorRampRange: [number, number];
			backColor: RGB;
		}
	> = {
		marbling: {
			label: 'Marbling (RGB + AgX)',
			fillMode: 'palette',
			hotHex: '#fffaf0',
			intensity: AFTERGLOW_CONFIG.initialFill?.intensity ?? 3.1,
			contrast: AFTERGLOW_CONFIG.initialFill?.contrast ?? 0.48,
			lockTarget: AFTERGLOW_CONFIG.densityLockTarget ?? 1.25,
			toneMapping: 'agx',
			colorRamp: null,
			colorRampRange: [0, 1],
			backColor: AFTERGLOW_CONFIG.backColor ?? { r: 8, g: 7, b: 14 }
		},
		thermal: {
			label: 'Thermal Ramp',
			fillMode: 'energy',
			hotHex: '#fffaeb',
			intensity: AFTERGLOW_THERMAL_CONFIG.initialFill?.intensity ?? 2.4,
			contrast: AFTERGLOW_THERMAL_CONFIG.initialFill?.contrast ?? 0.52,
			lockTarget: AFTERGLOW_THERMAL_CONFIG.densityLockTarget ?? 1.05,
			toneMapping: 'agx',
			colorRamp: AFTERGLOW_THERMAL_CONFIG.colorRamp ?? null,
			colorRampRange: AFTERGLOW_THERMAL_CONFIG.colorRampRange ?? [0.42, 1.02],
			backColor: { r: 8, g: 5, b: 14 }
		},
		aurora: {
			label: 'Aurora Ramp',
			fillMode: 'energy',
			hotHex: '#f5f8ff',
			intensity: 2.4,
			contrast: 0.52,
			lockTarget: 1.05,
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
			fillMode: 'energy',
			hotHex: '#fffcf7',
			intensity: 2.4,
			contrast: 0.54,
			lockTarget: 1.05,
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
	let lookId = $state<LookId>('marbling');
	let pointerMode = $state<PointerMode>('stir');
	let fillIntensity = $state(LOOKS.marbling.intensity);
	let fillContrast = $state(LOOKS.marbling.contrast);
	let fillSwirl = $state(22);
	let hotHex = $state(LOOKS.marbling.hotHex);
	let initialDecay = $state(AFTERGLOW_CONFIG.initialDensityDissipation ?? 1.65);
	let coolDuration = $state(AFTERGLOW_CONFIG.initialDensityDissipationDuration ?? 2.1);
	let decayCurve = $state<DissipationCurve>('easeOut');
	let lockTarget = $state(LOOKS.marbling.lockTarget);
	let steadyDecay = $state(0);
	let velocityDissipation = $state(0.45);
	let ambientDrift = $state(0);
	let stirRadius = $state(0.18);
	let stirForce = $state(2600);
	let curl = $state(14);
	let dyeAdvection = $state<DyeAdvection>('maccormack');
	let controlsOpen = $state(true);
	let showOverlayCopy = $state(true);
	let isLocked = $state(false);
	let stageKey = $state(0);

	let bgRef = $state<{ handle: FluidHandle } | undefined>(undefined);
	let cardRef = $state<{ handle: FluidHandle } | undefined>(undefined);

	const look = $derived(LOOKS[lookId]);
	const hotColor = $derived(hexToRgb01(hotHex));

	const initialFill = $derived<InitialFillConfig>({
		mode: look.fillMode,
		hotColor,
		colors: look.fillMode === 'palette' ? AFTERGLOW_CONFIG.initialFill?.colors : undefined,
		intensity: fillIntensity,
		scale: 2.3,
		contrast: fillContrast,
		swirl: fillSwirl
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
		lockTarget = cfg.lockTarget;
		stageKey++;
	}

	function reignite() {
		const h = activeHandle();
		if (h) h.reseed();
		else stageKey++;
		isLocked = false;
	}

	function toggleLock() {
		const h = activeHandle();
		if (!h) return;
		if (h.isDecayLocked) {
			h.unlockDecay();
			isLocked = false;
		} else {
			h.lockDecay();
			isLocked = true;
		}
	}

	$effect(() => {
		if (typeof window === 'undefined') return;
		const id = window.setInterval(() => {
			const h = activeHandle();
			if (h) isLocked = h.isDecayLocked;
		}, 150);
		return () => window.clearInterval(id);
	});
</script>

<svelte:head>
	<title>Afterglow Preview — svelte-fluid</title>
	<meta name="robots" content="noindex, nofollow" />
	<meta name="description" content="Unlisted interactive preview for the Afterglow Big Bang -> locked tapestry fluid engine capabilities." />
</svelte:head>

<div class="preview-root">
	{#if stageMode === 'background'}
		{#key stageKey}
			<FluidBackground
				bind:this={bgRef}
				seed={704}
				maxPixelRatio={1.5}
				simResolution={128}
				dyeResolution={512}
				initialSplatCount={0}
				{initialFill}
				densityDissipation={steadyDecay}
				initialDensityDissipation={initialDecay}
				initialDensityDissipationDuration={coolDuration}
				initialDensityDissipationCurve={decayCurve}
				densityLockTarget={lockTarget > 0 ? lockTarget : null}
				{dyeAdvection}
				{colorRamp}
				colorRampRange={look.colorRampRange}
				{velocityDissipation}
				{ambientDrift}
				{curl}
				vorticityAdaptive={0.5}
				pressure={0.8}
				pressureIterations={16}
				{pointerMode}
				splatOnHover={true}
				splatRadius={stirRadius}
				{stirRadius}
				splatForce={stirForce}
				{stirForce}
				shading={true}
				specular={0.18}
				toneMapping={look.toneMapping}
				bloom={true}
				bloomIterations={5}
				bloomResolution={160}
				bloomIntensity={0.55}
				bloomThreshold={0.85}
				sunrays={false}
				backColor={look.backColor}
			>
				{#if showOverlayCopy}
					<div class="hero-copy">
						<span class="eyebrow">Unlisted Preview · v1.9</span>
						<h1>Afterglow</h1>
						<p>
							Homogeneous incandescent opening that cools into a locked tapestry. Move your cursor to stir
							and accelerate the fluid without decaying or introducing new splats.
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
						{initialFill}
						densityDissipation={steadyDecay}
						initialDensityDissipation={initialDecay}
						initialDensityDissipationDuration={coolDuration}
						initialDensityDissipationCurve={decayCurve}
						densityLockTarget={lockTarget > 0 ? lockTarget : null}
						{dyeAdvection}
						{colorRamp}
						colorRampRange={look.colorRampRange}
						{velocityDissipation}
						{ambientDrift}
						{curl}
						vorticityAdaptive={0.5}
						pressure={0.8}
						pressureIterations={16}
						{pointerMode}
						splatOnHover={true}
						splatRadius={stirRadius}
						{stirRadius}
						splatForce={stirForce}
						{stirForce}
						shading={true}
						specular={0.18}
						toneMapping={look.toneMapping}
						bloom={true}
						bloomIterations={5}
						bloomResolution={160}
						bloomIntensity={0.55}
						bloomThreshold={0.85}
						sunrays={false}
						{containerShape}
						backColor={look.backColor}
						aria-label="Afterglow preview container"
					/>
				{/key}
			</div>
		</div>
	{/if}

	<div class="hud-anchor">
		<div class="hud-bar">
			<button type="button" class="btn primary" onclick={reignite}>Re-ignite</button>
			<button type="button" class="btn" class:active={isLocked} onclick={toggleLock}>
				{isLocked ? 'Locked (0 decay)' : 'Cooling…'}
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
					<div class="section-title">Color &amp; Big Bang Opening</div>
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
				</div>

				<div class="section">
					<div class="section-title">Decay → Lock-In</div>
					<label class="row">
						<span>initialDecay</span>
						<input type="range" min="0" max="3" step="0.05" bind:value={initialDecay} />
						<span class="val">{initialDecay.toFixed(2)}</span>
					</label>
					<label class="row">
						<span>coolDuration</span>
						<input type="range" min="0" max="5" step="0.1" bind:value={coolDuration} />
						<span class="val">{coolDuration.toFixed(1)}s</span>
					</label>
					<label class="row">
						<span>curve</span>
						<select bind:value={decayCurve}>
							<option value="easeOut">easeOut</option>
							<option value="linear">linear</option>
							<option value="step">step</option>
						</select>
					</label>
					<label class="row">
						<span>lockTarget</span>
						<input type="range" min="0" max="2" step="0.05" bind:value={lockTarget} />
						<span class="val">{lockTarget > 0 ? lockTarget.toFixed(2) : 'off'}</span>
					</label>
					<label class="row">
						<span>steadyDecay</span>
						<input type="range" min="0" max="1" step="0.02" bind:value={steadyDecay} />
						<span class="val">{steadyDecay.toFixed(2)}</span>
					</label>
				</div>

				<div class="section">
					<div class="section-title">Stirring &amp; Motion</div>
					<div class="seg">
						<button type="button" class:active={pointerMode === 'stir'} onclick={() => (pointerMode = 'stir')}>
							Stir (velocity)
						</button>
						<button type="button" class:active={pointerMode === 'splat'} onclick={() => (pointerMode = 'splat')}>
							Splat (paint)
						</button>
					</div>
					<label class="row">
						<span>stirRadius</span>
						<input type="range" min="0.06" max="0.45" step="0.01" bind:value={stirRadius} />
						<span class="val">{stirRadius.toFixed(2)}</span>
					</label>
					<label class="row">
						<span>stirForce</span>
						<input type="range" min="600" max="6000" step="100" bind:value={stirForce} />
						<span class="val">{stirForce}</span>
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
						<input type="range" min="0" max="40" step="1" bind:value={curl} />
						<span class="val">{curl}</span>
					</label>
					<label class="check">
						<input
							type="checkbox"
							checked={dyeAdvection === 'maccormack'}
							onchange={(e) => {
								dyeAdvection = (e.currentTarget as HTMLInputElement).checked ? 'maccormack' : 'semilagrangian';
							}}
						/>
						<span>MacCormack dye (anti-mudding)</span>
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
		font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
	}
	.hero-copy {
		max-width: 34rem;
		padding: 3.5rem 2.5rem;
		user-select: none;
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55);
	}
	.eyebrow {
		display: inline-block;
		font-size: 0.72rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		opacity: 0.78;
		margin-bottom: 0.65rem;
	}
	.hero-copy h1 {
		margin: 0 0 0.75rem;
		font-size: clamp(2.4rem, 5vw, 4rem);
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
		border-radius: 22px;
		overflow: hidden;
		box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
		border: 1px solid rgba(255, 255, 255, 0.12);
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
		background: rgba(14, 13, 22, 0.72);
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		color: #f6f4ef;
		font-size: 0.78rem;
		font-weight: 500;
		padding: 0.48rem 0.85rem;
		border-radius: 999px;
		cursor: pointer;
		transition: background 140ms ease, border-color 140ms ease;
	}
	.btn:hover {
		background: rgba(28, 26, 42, 0.85);
		border-color: rgba(255, 255, 255, 0.32);
	}
	.btn.primary {
		background: rgba(255, 250, 240, 0.92);
		color: #111018;
		border-color: transparent;
	}
	.btn.primary:hover {
		background: #ffffff;
	}
	.btn.active {
		border-color: rgba(125, 211, 252, 0.65);
		color: #bae6fd;
	}
	.drawer {
		width: min(310px, calc(100vw - 2.5rem));
		max-height: calc(100vh - 5.5rem);
		overflow-y: auto;
		padding: 1rem;
		border-radius: 16px;
		background: rgba(12, 11, 20, 0.78);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		border: 1px solid rgba(255, 255, 255, 0.14);
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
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
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		opacity: 0.65;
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
</style>
