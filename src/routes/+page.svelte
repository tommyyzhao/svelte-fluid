<script lang="ts">
	import { slide } from 'svelte/transition';
	import { base } from '$app/paths';
	import {
		AnnularFluid,
		Aurora,
		CircularFluid,
		Fluid,
		FluidBackground,
		FluidButton,
		FluidDistortion,
		FluidReveal,
		FluidStick,
		FrameFluid,
		FrozenSwirl,
		GasFlare,
		InkInWater,
		Karman,
		LavaLamp,
		Plasma,
		SvgPathFluid,
		TeslaValve,
		Toroidal,
		Venturi
	} from '$lib/index.js';
	import { presetUsageSnippet, presetScaffoldSnippet } from './components/presetSnippet.js';
	import Card from './components/Card.svelte';
	import CopyButton from './components/CopyButton.svelte';
	import Playground from './components/Playground.svelte';
	import SiteNav from './components/SiteNav.svelte';
	import {
		DEFAULT_THEME_ID,
		THEME_STORAGE_KEY,
		THEMES,
		hexToRgb01,
		hexToRgb255,
		mix01,
		themeById,
		themeStyle
	} from './components/themes.js';

	// ---- Theme (Paper Glass warm palette default) ----
	let themeId = $state(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));
	const paperColor = $derived(hexToRgb255(theme.paper));
	const cardColor = $derived(hexToRgb255(theme.card));
	const revealCoverColor = $derived(hexToRgb01(theme.card));
	const revealFringeColor = $derived(mix01(theme.card, theme.accent, 0.35));
	const revealAccentColor = $derived(hexToRgb01(theme.accent));

	$effect(() => {
		if (typeof window === 'undefined') return;
		const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
		if (saved && THEMES.some((t) => t.id === saved) && saved !== themeId) {
			themeId = saved;
		}
	});

	function handleSelectTheme(next: string) {
		themeId = next;
		try {
			window.localStorage.setItem(THEME_STORAGE_KEY, next);
		} catch {}
	}

	$effect(() => {
		if (typeof document === 'undefined') return;
		document.documentElement.style.background = theme.paper;
		document.body.style.background = theme.paper;
		document.body.style.color = theme.ink;
		return () => {
			document.documentElement.style.background = '';
			document.body.style.background = '';
			document.body.style.color = '';
		};
	});

	let reducedMotion = $state(false);
	$effect(() => {
		if (typeof window === 'undefined') return;
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = mq.matches;
		const onChange = (e: MediaQueryListEvent) => (reducedMotion = e.matches);
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	});
	const stickyAutoAnimate = $derived(!reducedMotion);

	const installCmd = 'npm install svelte-fluid';
	const lightning = 'M 55 5 L 25 55 L 45 55 L 35 95 L 75 40 L 55 40 L 70 5 Z';

	let heroShowCode = $state(false);
	let buttonShowCode = $state(false);
	let playground = $state<
		| {
				applyQuickPreset: (name: string, container?: 'none' | 'circle' | 'roundedRect' | 'frame' | 'annulus', scroll?: boolean) => void;
				openRegistryPreset: (id: string, scroll?: boolean) => void;
				openFlowScene: (scene: 'TeslaValve' | 'GasFlare' | 'Venturi' | 'Karman' | 'CustomFlow', scroll?: boolean) => void;
				openDistortion: (field: 'pressure' | 'acceleration' | 'velocity', scroll?: boolean) => void;
		  }
		| undefined
	>(undefined);

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';
	const SNIPPETS = {
		crystalOrb: `${S_OPEN}\n\timport { Fluid } from 'svelte-fluid';\n${S_CLOSE}\n\n<Fluid\n\tglass\n\tglassRefraction={0.85}\n\tglassReflectivity={0.18}\n\tglassChromatic={0.6}\n\tglassThickness={0.1}\n\tcontainerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.42 }}\n\tcurl={32}\n\tdensityDissipation={0.18}\n\tvelocityDissipation={0.06}\n\tsplatRadius={0.35}\n\tsplatForce={4500}\n\tbloomIntensity={0.4}\n\tsunrays={false}\n\tautoSplatRate={1.0}\n\tsplatOnHover\n/>`,
		svgPath: `${S_OPEN}\n\timport { Fluid } from 'svelte-fluid';\n${S_CLOSE}\n\n<Fluid\n\tglass\n\tglassRefraction={0.45}\n\tglassChromatic={0.35}\n\tcontainerShape={{ type: 'svgPath', d: '${lightning}', viewBox: [0, 0, 100, 100] }}\n\tcurl={32}\n\tdensityDissipation={0.3}\n\tsplatOnHover\n/>`,
		fluidButtons: `${S_OPEN}\n\timport { FluidButton } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidButton variant="primary" motion="ambient">Get started</FluidButton>\n<FluidButton variant="secondary">Washed-out secondary</FluidButton>\n<FluidButton variant="frosted" shape="squircle">Frosted glass</FluidButton>\n<FluidButton variant="prismatic" palette="copper">Prismatic</FluidButton>`,
		stickyFluid: `${S_OPEN}\n\timport { FluidStick } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidStick\n\ttext="FLUID"\n\tfont="900 110px Geist, Inter, sans-serif"\n\tautoAnimateDuration={4}\n\tdensityDissipation={0.92}\n\tsplatRadius={0.18}\n\tbloom={false}\n/>`,
		stickyInfinity: `${S_OPEN}\n\timport { FluidStick } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidStick\n\ttext="∞"\n\tfont="220px Georgia, serif"\n\tautoAnimateDuration={4}\n\tdensityDissipation={0.997}\n\tsplatRadius={0.18}\n\tbloom={false}\n/>`,
		revealScratch: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal velocityDissipation={0.95} pressureIterations={10}>\n\t<div>Revealed</div>\n</FluidReveal>`,
		revealAuto: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal autoAnimate autoAnimateSpeed={0.8} fadeBack={false} revealSensitivity={0.15}>\n\t<div>Auto reveal</div>\n</FluidReveal>`,
		distortPressure: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="pressure" distortionPower={0.3} intensity={20} />`,
		distortAcceleration: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="acceleration" distortionPower={0.3} intensity={20} />`,
		distortVelocity: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="velocity" distortionPower={0.3} intensity={20} />`
	};

	const heroUsageCode = presetUsageSnippet('TeslaValve');
	const heroScaffoldCode = presetScaffoldSnippet('TeslaValve');
</script>

<svelte:head>
	<title>svelte-fluid — fluid physics for Svelte 5</title>
	<meta
		name="description"
		content="Real WebGL Navier-Stokes fluid simulation for Svelte 5. Interactive presets, liquid-glass buttons, shaped containers, flow scenes, reveals, and distortion."
	/>
</svelte:head>

<FluidBackground
	exclude=".nav, .hero-valve, .hero-actions, .card, .button-showcase, .stage-card, .panel, .footer"
	excludeRadius={20}
	excludePad={6}
	maxPixelRatio={1}
	maxFps={30}
	colorful={false}
	shading
	bloom
	bloomIntensity={0.2}
	sunrays={false}
	simResolution={64}
	dyeResolution={384}
	autoSplatRate={stickyAutoAnimate ? 0.12 : 0}
	autoSplatCount={1}
	autoSplatSwirl={0.4}
	velocityDissipation={0.22}
	densityDissipation={0.84}
	splatRadius={0.14}
	backColor={paperColor}
	seed={777}
>
	<main class="page" style={themeStyle(theme)}>
		<SiteNav {theme} {themeId} active="home" onSelectTheme={handleSelectTheme} />

		<!-- HERO: Edge-to-edge transparent-wall TeslaValve front and center -->
		<section class="hero" aria-label="Featured fluid simulation">
			<div class="hero-valve">
				<TeslaValve seed={704} maxPixelRatio={1.5} aria-label="Interactive TeslaValve fluid simulation" />
			</div>

			<div class="hero-stage">
				<div class="hero-meta">
					<span class="hero-caption">
						<strong>TeslaValve</strong> · pulsed flame-salt emission · move cursor to stir
					</span>
					<div class="hero-meta-actions">
						<FluidButton
							variant="secondary"
							shape="pill"
							size="xs"
							motion="hover"
							onclick={() => playground?.openFlowScene('TeslaValve', true)}
						>
							Playground
						</FluidButton>
						<FluidButton
							variant={heroShowCode ? 'paper' : 'subtle'}
							shape="pill"
							size="xs"
							motion="hover"
							active={heroShowCode}
							onclick={() => (heroShowCode = !heroShowCode)}
							aria-expanded={heroShowCode}
						>
							{heroShowCode ? 'Hide code' : 'Code'}
						</FluidButton>
					</div>
				</div>

				{#if heroShowCode}
					<div class="hero-code-drawer" transition:slide={{ duration: 180 }}>
						<div class="drawer-block">
							<div class="drawer-bar">
								<span>Use the preset</span>
								<CopyButton text={heroUsageCode} label="Copy TeslaValve usage" />
							</div>
							<pre><code>{heroUsageCode}</code></pre>
						</div>
						<div class="drawer-block">
							<div class="drawer-bar">
								<span>From scratch with &lt;Fluid&gt;</span>
								<CopyButton text={heroScaffoldCode} label="Copy full TeslaValve recipe" />
							</div>
							<pre><code>{heroScaffoldCode}</code></pre>
						</div>
					</div>
				{/if}
			</div>

			<div class="hero-copy">
				<h1 class="hero-title">Fluid physics for Svelte 5.</h1>
				<p class="hero-sub">Real WebGL Navier–Stokes. Zero runtime dependencies.</p>
			</div>

			<div class="hero-actions">
				<FluidButton variant="primary" motion="ambient" size="md" href="{base}/docs" seed={101}>
					Get started
				</FluidButton>
				<FluidButton variant="secondary" motion="hover" size="md" href="#playground" seed={102}>
					Playground
				</FluidButton>
				<div class="install-pill" aria-label="Install command">
					<code><span class="prompt">$</span>{installCmd}</code>
					<CopyButton text={installCmd} label="Copy install command" />
				</div>
			</div>
		</section>

		<!-- VISUAL PRESETS -->
		<section class="section">
			<header class="section-head">
				<h2>Presets</h2>
				<p>Drop-in Svelte 5 components with zero configuration.</p>
			</header>
			<div class="grid grid-3">
				<Card
					title="LavaLamp"
					blurb="Slow warm blobs."
					snippet={presetUsageSnippet('LavaLamp')}
					fullSnippet={presetScaffoldSnippet('LavaLamp')}
					onCustomize={() => playground?.openRegistryPreset('LavaLamp')}
				>
					<LavaLamp seed={11} maxPixelRatio={1.5} backColor={cardColor} aria-label="LavaLamp preset" />
				</Card>
				<Card
					title="Plasma"
					blurb="Chromatic fluid jets."
					snippet={presetUsageSnippet('Plasma')}
					fullSnippet={presetScaffoldSnippet('Plasma')}
					onCustomize={() => playground?.openRegistryPreset('Plasma')}
				>
					<Plasma seed={22} maxPixelRatio={1.5} backColor={cardColor} aria-label="Plasma preset" />
				</Card>
				<Card
					title="InkInWater"
					blurb="Saturated dye dispersing."
					snippet={presetUsageSnippet('InkInWater')}
					fullSnippet={presetScaffoldSnippet('InkInWater')}
					onCustomize={() => playground?.openRegistryPreset('InkInWater')}
				>
					<InkInWater seed={33} maxPixelRatio={1.5} backColor={cardColor} aria-label="InkInWater preset" />
				</Card>
				<Card
					title="FrozenSwirl"
					blurb="Crystalline vortex."
					snippet={presetUsageSnippet('FrozenSwirl')}
					fullSnippet={presetScaffoldSnippet('FrozenSwirl')}
					onCustomize={() => playground?.openRegistryPreset('FrozenSwirl')}
				>
					<FrozenSwirl seed={44} maxPixelRatio={1.5} backColor={cardColor} aria-label="FrozenSwirl preset" />
				</Card>
				<Card
					title="Aurora"
					blurb="Drifting polar ribbons."
					snippet={presetUsageSnippet('Aurora')}
					fullSnippet={presetScaffoldSnippet('Aurora')}
					onCustomize={() => playground?.openRegistryPreset('Aurora')}
				>
					<Aurora seed={55} maxPixelRatio={1.5} backColor={cardColor} aria-label="Aurora preset" />
				</Card>
				<Card
					title="Toroidal"
					blurb="Annular storm."
					snippet={presetUsageSnippet('Toroidal')}
					fullSnippet={presetScaffoldSnippet('Toroidal')}
					onCustomize={() => playground?.openRegistryPreset('Toroidal')}
				>
					<Toroidal seed={66} maxPixelRatio={1.5} backColor={cardColor} aria-label="Toroidal preset" />
				</Card>
			</div>
		</section>

		<!-- FLOW SCENES (3-col, no duplicate TeslaValve) -->
		<section class="section" id="flow-scenes">
			<header class="section-head">
				<h2>Flow scenes</h2>
				<p>Sources, scalar fields, outlets, and physical obstruction masks. Stir with your cursor.</p>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="GasFlare"
					blurb="Buoyant thermal plume."
					snippet={presetUsageSnippet('GasFlare')}
					fullSnippet={presetScaffoldSnippet('GasFlare')}
					onCustomize={() => playground?.openFlowScene('GasFlare')}
				>
					<GasFlare seed={701} maxPixelRatio={1.5} aria-label="GasFlare flow scene" />
				</Card>
				<Card
					title="Venturi"
					blurb="Throat acceleration."
					snippet={presetUsageSnippet('Venturi')}
					fullSnippet={presetScaffoldSnippet('Venturi')}
					onCustomize={() => playground?.openFlowScene('Venturi')}
				>
					<Venturi seed={702} maxPixelRatio={1.5} backColor={cardColor} aria-label="Venturi flow scene" />
				</Card>
				<Card
					title="Karman"
					blurb="Vortex street behind a cylinder."
					snippet={presetUsageSnippet('Karman')}
					fullSnippet={presetScaffoldSnippet('Karman')}
					onCustomize={() => playground?.openFlowScene('Karman')}
				>
					<Karman seed={703} maxPixelRatio={1.5} aria-label="Karman flow scene" />
				</Card>
			</div>
		</section>

		<!-- SHAPES & OPTICAL GLASS (merged, zero duplication) -->
		<section class="section">
			<header class="section-head">
				<h2>Shapes &amp; optical glass</h2>
				<p>Analytical and SVG container boundaries with real shader refraction and chromatic fringe.</p>
			</header>
			<div class="grid grid-3">
				<Card
					title="CircularFluid"
					blurb="Circular vessel."
					snippet={presetUsageSnippet('CircularFluid')}
					fullSnippet={presetScaffoldSnippet('CircularFluid')}
					height={230}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'circle', true)}
				>
					<CircularFluid seed={81} maxPixelRatio={1.5} backColor={cardColor} aria-label="CircularFluid preset" />
				</Card>
				<Card
					title="FrameFluid"
					blurb="Flow around an inner cutout."
					snippet={presetUsageSnippet('FrameFluid')}
					fullSnippet={presetScaffoldSnippet('FrameFluid')}
					height={230}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'frame', true)}
				>
					<FrameFluid seed={82} maxPixelRatio={1.5} backColor={cardColor} aria-label="FrameFluid preset" />
				</Card>
				<Card
					title="AnnularFluid"
					blurb="Ring vortex."
					snippet={presetUsageSnippet('AnnularFluid')}
					fullSnippet={presetScaffoldSnippet('AnnularFluid')}
					height={230}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'annulus', true)}
				>
					<AnnularFluid seed={83} maxPixelRatio={1.5} backColor={cardColor} aria-label="AnnularFluid preset" />
				</Card>
				<Card
					title="Crystal orb"
					blurb="High refraction, prismatic rim."
					snippet={SNIPPETS.crystalOrb}
					height={230}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'circle', true)}
				>
					<Fluid
						seed={1111}
						maxPixelRatio={1.5}
						glass
						glassRefraction={0.85}
						glassReflectivity={0.18}
						glassChromatic={0.6}
						glassThickness={0.1}
						containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.485 }}
						backColor={cardColor}
						curl={32}
						densityDissipation={0.18}
						velocityDissipation={0.06}
						splatRadius={0.35}
						splatForce={4500}
						shading
						bloom
						bloomIntensity={0.4}
						sunrays={false}
						colorful
						initialSplatCount={12}
						autoSplatRate={stickyAutoAnimate ? 1.0 : 0}
						autoSplatBandHeight={0.8}
						autoSplatSwirl={500}
						splatOnHover
						aria-label="Crystal orb glass demo"
					/>
				</Card>
				<Card
					title="SVG Path"
					blurb="Arbitrary SVG mask boundary."
					snippet={SNIPPETS.svgPath}
					height={230}
				>
					<Fluid
						seed={605}
						maxPixelRatio={1.5}
						glass
						glassRefraction={0.45}
						glassReflectivity={0.1}
						glassChromatic={0.35}
						glassThickness={0.05}
						containerShape={{ type: 'svgPath', d: lightning, viewBox: [0, 0, 100, 100] }}
						backColor={cardColor}
						curl={32}
						densityDissipation={0.3}
						velocityDissipation={0.1}
						splatRadius={0.3}
						splatForce={4500}
						shading
						bloom
						bloomIntensity={0.55}
						sunrays={false}
						colorful
						initialSplatCount={10}
						autoSplatRate={stickyAutoAnimate ? 0.45 : 0}
						autoSplatBandHeight={1.6}
						autoSplatSwirl={350}
						splatOnHover
						aria-label="SVG path container demo"
					/>
				</Card>
				<Card
					title="SvgPathFluid"
					blurb="Text-mode glyph container."
					snippet={presetUsageSnippet('SvgPathFluid')}
					fullSnippet={presetScaffoldSnippet('SvgPathFluid')}
					height={230}
				>
					<SvgPathFluid seed={84} maxPixelRatio={1.5} backColor={cardColor} aria-label="SvgPathFluid preset" />
				</Card>
			</div>
		</section>

		<!-- LIQUID GLASS BUTTONS -->
		<section class="section">
			<header class="section-head">
				<h2>Liquid glass buttons</h2>
				<p>
					<code>&lt;FluidButton&gt;</code> — real optical bezel refraction over live Navier–Stokes fluid.
					Hover to stir wakes, click any button for an explosive ripple.
				</p>
			</header>
			<div class="button-showcase">
				<div class="button-showcase-stage">
					<FluidButton variant="glass" motion="ambient" size="md" seed={400}>Liquid glass</FluidButton>
					<FluidButton variant="primary" motion="ambient" size="md" seed={401}>Primary</FluidButton>
					<FluidButton variant="secondary" motion="hover" size="md" seed={402}>Washed-out</FluidButton>
					<FluidButton variant="frosted" shape="squircle" motion="ambient" size="md" seed={403}>
						Frosted glass
					</FluidButton>
					<FluidButton variant="milk" shape="pill" motion="hover" size="md" seed={404}>Milk glass</FluidButton>
					<FluidButton variant="obsidian" palette="copper" motion="ambient" size="md" seed={405}>
						Obsidian
					</FluidButton>
					<FluidButton variant="prismatic" shape="squircle" motion="ambient" size="md" seed={406}>
						Prismatic
					</FluidButton>
					<FluidButton variant="neon" motion="ambient" size="md" seed={407}>Neon rim</FluidButton>
					<FluidButton variant="glass" shape="circle" size="md" motion="hover" seed={408} aria-label="Add">
						<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
							<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
						</svg>
					</FluidButton>
				</div>
				<div class="button-showcase-foot">
					<span>Ten built-in material &amp; filter variants, five shapes, full native button &amp; link semantics.</span>
					<div class="card-actions">
						<FluidButton
							variant="secondary"
							shape="pill"
							size="xs"
							motion="hover"
							href="{base}/docs/components#fluidbutton"
						>
							Docs
						</FluidButton>
						<FluidButton
							variant={buttonShowCode ? 'paper' : 'subtle'}
							shape="pill"
							size="xs"
							motion="hover"
							active={buttonShowCode}
							onclick={() => (buttonShowCode = !buttonShowCode)}
						>
							{buttonShowCode ? 'Hide code' : 'Code'}
						</FluidButton>
					</div>
				</div>
				{#if buttonShowCode}
					<div class="drawer-block" transition:slide={{ duration: 180 }}>
						<div class="drawer-bar">
							<span>Svelte</span>
							<CopyButton text={SNIPPETS.fluidButtons} label="Copy FluidButton examples" />
						</div>
						<pre><code>{SNIPPETS.fluidButtons}</code></pre>
					</div>
				{/if}
			</div>
		</section>

		<!-- STICKY & REVEAL -->
		<section class="section">
			<header class="section-head">
				<h2>Sticky &amp; reveal</h2>
				<p>Dye that clings to typography, and simulations that uncover content as an opacity mask.</p>
			</header>
			<div class="grid grid-2">
				<Card
					title="FluidStick · quick fade"
					blurb="Trails cling to text then evaporate."
					snippet={SNIPPETS.stickyFluid}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Sticky', undefined, true)}
				>
					<FluidStick
						text="FLUID"
						font="900 110px Geist, Inter, sans-serif"
						seed={211}
						maxPixelRatio={1.5}
						autoAnimate={stickyAutoAnimate}
						autoAnimateDuration={4}
						colorful
						shading
						bloom={false}
						densityDissipation={0.92}
						splatRadius={0.18}
						backColor={cardColor}
					/>
				</Card>
				<Card
					title="FluidStick · persistent"
					blurb="Slow dissipation holds trails in the glyph."
					snippet={SNIPPETS.stickyInfinity}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Sticky', undefined, true)}
				>
					<FluidStick
						text="∞"
						font="220px Georgia, serif"
						seed={222}
						maxPixelRatio={1.5}
						autoAnimate={stickyAutoAnimate}
						autoAnimateDuration={4}
						colorful
						shading
						bloom={false}
						densityDissipation={0.997}
						splatRadius={0.18}
						backColor={cardColor}
					/>
				</Card>
				<Card
					title="FluidReveal · interactive"
					blurb="Move the cursor to wipe away the cover."
					snippet={SNIPPETS.revealScratch}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Reveal', undefined, true)}
				>
					<FluidReveal
						maxPixelRatio={1.5}
						velocityDissipation={0.95}
						pressureIterations={10}
						{revealCoverColor}
						{revealFringeColor}
						{revealAccentColor}
					>
						<div class="reveal-content">Revealed</div>
					</FluidReveal>
				</Card>
				<Card
					title="FluidReveal · auto"
					blurb="Self-animating reveal mask."
					snippet={SNIPPETS.revealAuto}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Reveal', undefined, true)}
				>
					<FluidReveal
						maxPixelRatio={1.5}
						autoAnimate={stickyAutoAnimate}
						autoAnimateSpeed={0.8}
						fadeBack={false}
						velocityDissipation={0.95}
						revealSensitivity={0.15}
						{revealCoverColor}
						{revealFringeColor}
						{revealAccentColor}
					>
						<div class="reveal-content">Auto reveal</div>
					</FluidReveal>
				</Card>
			</div>
		</section>

		<!-- DISTORTION -->
		<section class="section">
			<header class="section-head">
				<h2>Distortion</h2>
				<p>Warp imagery with pressure, acceleration, or velocity fields.</p>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="Pressure"
					blurb="Bulges at convergence, sinks into vortices."
					snippet={SNIPPETS.distortPressure}
					height={260}
					onCustomize={() => playground?.openDistortion('pressure')}
				>
					<FluidDistortion
						src="{base}/bosch-garden.jpg"
						seed={311}
						maxPixelRatio={1.5}
						distortionField="pressure"
						distortionPower={0.3}
						intensity={20}
						distortionScale={1.0}
						distortionFit="cover"
						initialSplats={6}
					/>
				</Card>
				<Card
					title="Acceleration"
					blurb="Displaces only where flow speeds up or turns."
					snippet={SNIPPETS.distortAcceleration}
					height={260}
					onCustomize={() => playground?.openDistortion('acceleration')}
				>
					<FluidDistortion
						src="{base}/bosch-garden.jpg"
						seed={311}
						maxPixelRatio={1.5}
						distortionField="acceleration"
						distortionPower={0.3}
						intensity={20}
						distortionScale={1.0}
						distortionFit="cover"
						initialSplats={6}
					/>
				</Card>
				<Card
					title="Velocity"
					blurb="Advects pixels directly along the flow."
					snippet={SNIPPETS.distortVelocity}
					height={260}
					onCustomize={() => playground?.openDistortion('velocity')}
				>
					<FluidDistortion
						src="{base}/bosch-garden.jpg"
						seed={311}
						maxPixelRatio={1.5}
						distortionField="velocity"
						distortionPower={0.3}
						intensity={20}
						distortionScale={1.0}
						distortionFit="cover"
						initialSplats={6}
					/>
				</Card>
			</div>
		</section>

		<!-- PLAYGROUND -->
		<Playground
			bind:this={playground}
			{paperColor}
			{cardColor}
			{revealCoverColor}
			{revealFringeColor}
			{revealAccentColor}
			{stickyAutoAnimate}
		/>

		<footer class="footer">
			<div class="footer-row">
				<span>svelte-fluid</span>
				<span class="footer-mid">
					Derived from
					<a
						href="https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu"
						target="_blank"
						rel="noopener"
					>
						GPU Gems Ch. 38 (Harris 2004)
					</a>
					· Jos Stam & Mark Harris (c) 2017
				</span>
				<span>MIT · 2026</span>
			</div>
		</footer>
	</main>
</FluidBackground>

<style>
	:global(html),
	:global(body) {
		background: #f4ede0;
		color: #1a1814;
	}
	:global(body) {
		margin: 0;
		overflow-x: clip;
		font-family: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}

	.page {
		--paper: #f4ede0;
		--card: #ebe3d2;
		--surface: rgba(235, 227, 210, 0.72);
		--code-bg: rgba(26, 24, 20, 0.04);
		--ink: #1a1814;
		--ink-soft: rgba(26, 24, 20, 0.62);
		--ink-faint: rgba(26, 24, 20, 0.14);
		--hairline: rgba(26, 24, 20, 0.11);
		--rule: rgba(26, 24, 20, 0.18);
		--hover: rgba(26, 24, 20, 0.045);
		--accent: #8c2a1d;
		--mono: 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace;
		position: relative;
		min-height: 100vh;
		padding: 18px 24px 64px;
		max-width: 1160px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: 60px;
		pointer-events: none;
	}
	/* :global(*) ensures child component roots (<SiteNav>, <Playground>) stay clickable. */
	.page > :global(*) {
		pointer-events: auto;
	}

	/* ---- Hero ---- */
	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 20px;
		padding-top: 0;
	}
	/* True edge-to-edge full bleed: SVG inlet/outlet align with literal viewport edges. */
	.hero-valve {
		width: 100vw;
		margin-inline: calc(50% - 50vw);
		margin-top: -20px;
		margin-bottom: -18px;
		aspect-ratio: 3 / 1;
		min-height: 160px;
		position: relative;
	}
	.hero-stage {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.hero-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		padding: 0 4px;
	}
	.hero-caption {
		font-size: 12.5px;
		color: var(--ink-soft);
		letter-spacing: -0.005em;
	}
	.hero-caption strong {
		color: var(--ink);
		font-weight: 600;
	}
	.hero-meta-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.hero-code-drawer {
		border-radius: 14px;
		border: 1px solid var(--hairline);
		background: var(--card);
		overflow: hidden;
	}

	.hero-copy {
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding-top: 4px;
	}
	.hero-title {
		margin: 0;
		font-size: clamp(26px, 3.4vw, 40px);
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.1;
		color: var(--ink);
	}
	.hero-sub {
		margin: 0;
		font-size: clamp(14.5px, 1.3vw, 16.5px);
		font-weight: 400;
		color: var(--ink-soft);
		letter-spacing: -0.005em;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 10px;
	}
	.install-pill {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		height: 40px;
		padding: 0 6px 0 14px;
		border-radius: 999px;
		background: var(--surface);
		border: 1px solid var(--hairline);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}
	.install-pill code {
		font-family: var(--mono);
		font-size: 12.5px;
		color: var(--ink);
		white-space: nowrap;
	}
	.prompt {
		color: var(--ink-soft);
		margin-right: 7px;
		user-select: none;
	}

	/* ---- Shared code drawer styling ---- */
	.drawer-block + .drawer-block {
		border-top: 1px solid var(--hairline);
	}
	.drawer-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 6px 10px 6px 16px;
		background: var(--card);
		border-bottom: 1px solid var(--hairline);
		font-family: var(--mono);
		font-size: 10.5px;
		font-weight: 500;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--ink-soft);
	}
	.drawer-block pre {
		margin: 0;
		padding: 12px 16px;
		max-height: 300px;
		overflow: auto;
		tab-size: 2;
		-moz-tab-size: 2;
		font-family: var(--mono);
		font-size: 11.5px;
		line-height: 1.55;
		color: var(--ink);
		background: var(--code-bg);
	}

	/* ---- Sections ---- */
	.section {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.section-head {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.section-head h2 {
		margin: 0;
		font-size: clamp(22px, 2.4vw, 28px);
		font-weight: 600;
		letter-spacing: -0.025em;
		color: var(--ink);
		line-height: 1.15;
	}
	.section-head p {
		margin: 0;
		font-size: 14px;
		color: var(--ink-soft);
		max-width: 60ch;
		line-height: 1.5;
	}
	.section-head code {
		font-family: var(--mono);
		font-size: 0.9em;
		color: var(--ink);
	}

	.grid {
		display: grid;
		gap: 18px;
		align-items: start;
	}
	.grid-3 {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.grid-2 {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.grid-fill {
		align-items: stretch;
	}

	/* ---- Liquid glass button showcase ---- */
	.button-showcase {
		border-radius: 14px;
		border: 1px solid var(--hairline);
		background: var(--card);
		overflow: hidden;
	}
	.button-showcase-stage {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 14px;
		padding: 38px 24px;
		background-color: var(--paper);
		background-image:
			radial-gradient(ellipse 52% 85% at 18% 30%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 72%),
			radial-gradient(ellipse 48% 80% at 82% 72%, rgba(28, 128, 168, 0.14), transparent 70%),
			linear-gradient(var(--hairline) 1px, transparent 1px),
			linear-gradient(90deg, var(--hairline) 1px, transparent 1px);
		background-size: 100% 100%, 100% 100%, 24px 24px, 24px 24px;
	}
	.button-showcase-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px 16px;
		padding: 12px 16px;
		border-top: 1px solid var(--hairline);
		font-size: 12.5px;
		color: var(--ink-soft);
	}
	.card-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.reveal-content {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		font-weight: 600;
		font-size: 1.35rem;
		color: var(--ink);
		background: var(--paper);
	}

	/* ---- Footer ---- */
	.footer {
		padding: 20px 4px 0;
		border-top: 1px solid var(--hairline);
	}
	.footer-row {
		display: grid;
		grid-template-columns: 1fr 2fr 1fr;
		gap: 16px;
		font-family: var(--mono);
		font-size: 11px;
		color: var(--ink-soft);
		letter-spacing: 0.03em;
	}
	.footer-mid {
		text-align: center;
	}
	.footer-mid a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--hairline);
		text-underline-offset: 3px;
	}
	.footer-row > :last-child {
		text-align: right;
	}

	@media (max-width: 860px) {
		.grid-3 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.grid-fill > :global(:last-child:nth-child(odd)) {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 680px) {
		.page {
			padding: 16px 14px 48px;
			gap: 48px;
		}
		.grid-3,
		.grid-2 {
			grid-template-columns: 1fr;
		}
		.footer-row {
			grid-template-columns: 1fr;
			text-align: left;
		}
		.footer-mid,
		.footer-row > :last-child {
			text-align: left;
		}
	}
</style>
