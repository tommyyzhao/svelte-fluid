<script lang="ts">
	import { slide } from 'svelte/transition';
	import { base } from '$app/paths';
	import {
		AnnularFluid,
		Aurora,
		CircularFluid,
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
	import IconAction from './components/IconAction.svelte';
	import MetaballButtonLab from './components/MetaballButtonLab.svelte';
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
	const themeTone = $derived<'light' | 'dark'>(theme.group === 'Light' ? 'light' : 'dark');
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

	let heroShowCode = $state(false);
	let buttonShowCode = $state(false);
	let playground = $state<
		| {
				applyQuickPreset: (name: string, container?: 'none' | 'circle' | 'roundedRect' | 'frame' | 'annulus', scroll?: boolean) => void;
				openRegistryPreset: (id: string, scroll?: boolean) => void;
				openFlowScene: (scene: 'TeslaValve' | 'GasFlare' | 'Venturi' | 'Karman' | 'CustomFlow', scroll?: boolean) => void;
				openDistortion: (field: 'pressure' | 'acceleration' | 'velocity', scroll?: boolean) => void;
				openButtons: (
					opts?: {
						material?: 'mercury' | 'water' | 'jelly' | 'honey';
						cursorMode?: 'attract' | 'repel';
						shape?: 'pill' | 'circle' | 'squircle' | 'rounded';
						accent?: string;
					},
					scroll?: boolean
				) => void;
		  }
		| undefined
	>(undefined);

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';
	const SNIPPETS = {
		fluidButtons: `${S_OPEN}\n\timport { FluidButton } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidButton variant="primary" motion="ambient">Get started</FluidButton>\n<FluidButton variant="frosted" shape="squircle">Frosted glass</FluidButton>\n<FluidButton variant="obsidian" palette="copper">Obsidian</FluidButton>\n<FluidButton variant="prismatic" shape="squircle">Prismatic</FluidButton>`,
		stickyFluid: `${S_OPEN}\n\timport { FluidStick } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidStick\n\ttext="FLUID"\n\tfont="900 110px Geist, Inter, sans-serif"\n\tautoAnimateDuration={4}\n\tdensityDissipation={0.96}\n\tsplatRadius={0.18}\n\tbloom={false}\n/>`,
		revealCrisp: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal revealCurve={0.9} velocityDissipation={0.95} pressureIterations={10} fadeBack>\n\t<img src="/bosch-garden.jpg" alt="" />\n</FluidReveal>`,
		revealTexture: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal\n\trevealCoverImageUrl="/reveal-damask.svg"\n\trevealCoverFit="tile"\n\trevealCoverScale={0.65}\n\trevealCurve={1.1}\n\tfadeBack\n\trevealSensitivity={0.15}\n>\n\t<img src="/bosch-garden.jpg" alt="" />\n</FluidReveal>`,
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
		content="WebGL Navier-Stokes fluid simulation for Svelte 5: presets, liquid-glass buttons, shaped containers, flow scenes, reveals and distortion."
	/>
</svelte:head>

<FluidBackground
	exclude=".nav, .card, .button-showcase, .mb-lab, .stage-card, .panel, .footer"
	excludeRadius={20}
	excludePad={6}
	maxPixelRatio={1}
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
						<strong>TeslaValve</strong>
					</span>
					<div class="hero-meta-actions">
						<IconAction
							icon="playground"
							label="Open TeslaValve in playground"
							onclick={() => playground?.openFlowScene('TeslaValve', true)}
						/>
						<IconAction
							icon="code"
							label={heroShowCode ? 'Hide TeslaValve code' : 'View TeslaValve code'}
							active={heroShowCode}
							expanded={heroShowCode}
							onclick={() => (heroShowCode = !heroShowCode)}
						/>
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
				<p class="hero-sub">WebGL Navier–Stokes. Zero runtime dependencies.</p>
			</div>

			<div class="hero-actions">
				<FluidButton variant="primary" motion="ambient" size="md" href="{base}/docs" seed={101}>
					Get started
				</FluidButton>
				<a class="hero-secondary" href="#playground">Playground</a>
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
			</header>
			<div class="grid grid-3">
				<Card
					title="LavaLamp"
					height={295}
					snippet={presetUsageSnippet('LavaLamp')}
					fullSnippet={presetScaffoldSnippet('LavaLamp')}
					onCustomize={() => playground?.openRegistryPreset('LavaLamp')}
				>
					<LavaLamp seed={11} maxPixelRatio={1.5} backColor={cardColor} aria-label="LavaLamp preset" />
				</Card>
				<Card
					title="Plasma"
					height={295}
					snippet={presetUsageSnippet('Plasma')}
					fullSnippet={presetScaffoldSnippet('Plasma')}
					onCustomize={() => playground?.openRegistryPreset('Plasma')}
				>
					<Plasma seed={22} maxPixelRatio={1.5} backColor={cardColor} aria-label="Plasma preset" />
				</Card>
				<Card
					title="InkInWater"
					height={295}
					snippet={presetUsageSnippet('InkInWater')}
					fullSnippet={presetScaffoldSnippet('InkInWater')}
					onCustomize={() => playground?.openRegistryPreset('InkInWater')}
				>
					<InkInWater seed={33} maxPixelRatio={1.5} backColor={cardColor} aria-label="InkInWater preset" />
				</Card>
				<Card
					title="FrozenSwirl"
					height={295}
					snippet={presetUsageSnippet('FrozenSwirl')}
					fullSnippet={presetScaffoldSnippet('FrozenSwirl')}
					onCustomize={() => playground?.openRegistryPreset('FrozenSwirl')}
				>
					<FrozenSwirl seed={44} maxPixelRatio={1.5} backColor={cardColor} aria-label="FrozenSwirl preset" />
				</Card>
				<Card
					title="Aurora"
					height={295}
					snippet={presetUsageSnippet('Aurora')}
					fullSnippet={presetScaffoldSnippet('Aurora')}
					onCustomize={() => playground?.openRegistryPreset('Aurora')}
				>
					<Aurora seed={55} maxPixelRatio={1.5} backColor={cardColor} aria-label="Aurora preset" />
				</Card>
				<Card
					title="Toroidal"
					height={295}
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
				<p>Sources, scalar fields, outlets, and physical obstruction masks.</p>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="GasFlare"
					snippet={presetUsageSnippet('GasFlare')}
					fullSnippet={presetScaffoldSnippet('GasFlare')}
					onCustomize={() => playground?.openFlowScene('GasFlare')}
				>
					<GasFlare seed={701} maxPixelRatio={1.5} aria-label="GasFlare flow scene" />
				</Card>
				<Card
					title="Venturi"
					snippet={presetUsageSnippet('Venturi')}
					fullSnippet={presetScaffoldSnippet('Venturi')}
					onCustomize={() => playground?.openFlowScene('Venturi')}
				>
					<Venturi seed={702} maxPixelRatio={1.5} backColor={cardColor} aria-label="Venturi flow scene" />
				</Card>
				<Card
					title="Karman"
					snippet={presetUsageSnippet('Karman')}
					fullSnippet={presetScaffoldSnippet('Karman')}
					onCustomize={() => playground?.openFlowScene('Karman')}
				>
					<Karman seed={703} maxPixelRatio={1.5} aria-label="Karman flow scene" />
				</Card>
			</div>
		</section>

		<!-- SHAPES & OPTICAL GLASS -->
		<section class="section">
			<header class="section-head">
				<h2>Shapes &amp; optical glass</h2>
			</header>
			<div class="grid grid-2">
				<Card
					title="CircularFluid"
					snippet={presetUsageSnippet('CircularFluid')}
					fullSnippet={presetScaffoldSnippet('CircularFluid')}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'circle', true)}
				>
					<CircularFluid seed={81} maxPixelRatio={1.5} backColor={cardColor} aria-label="CircularFluid preset" />
				</Card>
				<Card
					title="FrameFluid"
					snippet={presetUsageSnippet('FrameFluid')}
					fullSnippet={presetScaffoldSnippet('FrameFluid')}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'frame', true)}
				>
					<FrameFluid seed={82} maxPixelRatio={1.5} backColor={cardColor} aria-label="FrameFluid preset" />
				</Card>
				<Card
					title="AnnularFluid"
					snippet={presetUsageSnippet('AnnularFluid')}
					fullSnippet={presetScaffoldSnippet('AnnularFluid')}
					height={240}
					onCustomize={() => playground?.applyQuickPreset('Glass', 'annulus', true)}
				>
					<AnnularFluid seed={83} maxPixelRatio={1.5} backColor={cardColor} aria-label="AnnularFluid preset" />
				</Card>
				<Card
					title="SvgPathFluid"
					snippet={presetUsageSnippet('SvgPathFluid')}
					fullSnippet={presetScaffoldSnippet('SvgPathFluid')}
					height={240}
				>
					<SvgPathFluid seed={84} maxPixelRatio={1.5} backColor={cardColor} aria-label="SvgPathFluid preset" />
				</Card>
			</div>
		</section>

		<!-- LIQUID GLASS BUTTONS -->
		<section class="section">
			<header class="section-head">
				<h2>Liquid Glass buttons that actually have Liquid</h2>
				<p><code>&lt;FluidButton&gt;</code> &amp; <code>&lt;MetaballButton&gt;</code></p>
			</header>
			<div class="button-showcase">
				<div class="button-showcase-stage">
					<FluidButton variant="glass" motion="ambient" size="md" seed={400}>Liquid glass</FluidButton>
					<FluidButton variant="primary" motion="ambient" size="md" seed={401}>Primary</FluidButton>
					<FluidButton variant="frosted" shape="squircle" motion="hover" size="md" seed={403}>
						Frosted glass
					</FluidButton>
					<FluidButton variant="obsidian" palette="copper" motion="hover" size="md" seed={405}>
						Obsidian
					</FluidButton>
					<FluidButton variant="prismatic" shape="squircle" motion="hover" size="md" seed={406}>
						Prismatic
					</FluidButton>
					<FluidButton variant="glass" shape="circle" size="md" motion="hover" seed={408} aria-label="Add">
						<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
							<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
						</svg>
					</FluidButton>
				</div>
				<div class="button-showcase-foot">
					<span>Ten material &amp; filter variants, five shapes, native button &amp; link semantics.</span>
					<div class="card-actions">
						<IconAction icon="docs" label="FluidButton docs" href="{base}/docs/components#fluidbutton" />
						<IconAction
							icon="code"
							label={buttonShowCode ? 'Hide FluidButton code' : 'View FluidButton code'}
							active={buttonShowCode}
							expanded={buttonShowCode}
							onclick={() => (buttonShowCode = !buttonShowCode)}
						/>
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

			<MetaballButtonLab {themeTone} onCustomize={(opts) => playground?.openButtons(opts, true)} />
		</section>

		<!-- STICKY & REVEAL -->
		<section class="section">
			<header class="section-head">
				<h2>Sticky &amp; reveal</h2>
			</header>
			<div class="grid grid-3">
				<Card
					title="FluidStick"
					snippet={SNIPPETS.stickyFluid}
					height={250}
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
						densityDissipation={0.96}
						splatRadius={0.18}
						backColor={cardColor}
					/>
				</Card>
				<Card
					title="FluidReveal"
					blurb="Crisp interactive cover that slowly regenerates."
					snippet={SNIPPETS.revealCrisp}
					height={250}
					onCustomize={() => playground?.applyQuickPreset('Reveal', undefined, true)}
				>
					<FluidReveal
						maxPixelRatio={1.5}
						fadeBack={true}
						revealCurve={0.9}
						velocityDissipation={0.95}
						pressureIterations={10}
						{revealCoverColor}
						{revealFringeColor}
						{revealAccentColor}
					>
						<img class="reveal-content" src="{base}/bosch-garden.jpg" alt="The Garden of Earthly Delights, Hieronymus Bosch" />
					</FluidReveal>
				</Card>
				<Card
					title="FluidReveal · cover texture"
					blurb="Custom cover image scratched open cleanly."
					snippet={SNIPPETS.revealTexture}
					height={250}
					onCustomize={() => playground?.applyQuickPreset('Reveal', undefined, true)}
				>
					<FluidReveal
						maxPixelRatio={1.5}
						revealCoverImageUrl="{base}/reveal-damask.svg"
						revealCoverFit="tile"
						revealCoverScale={0.65}
						revealCoverColor={{ r: 0.075, g: 0.16, b: 0.155 }}
						revealCurve={1.1}
						fadeBack={true}
						velocityDissipation={0.95}
						revealSensitivity={0.15}
					>
						<img class="reveal-content" src="{base}/bosch-garden.jpg" alt="The Garden of Earthly Delights, Hieronymus Bosch" />
					</FluidReveal>
				</Card>
			</div>
		</section>

		<!-- DISTORTION -->
		<section class="section">
			<header class="section-head">
				<h2>Distortion</h2>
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
			{themeTone}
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
		gap: 88px;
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
		gap: 24px;
		padding: 8px 0 48px;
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
	.hero-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 40px;
		padding: 0 18px;
		border-radius: 999px;
		background: var(--card);
		border: 1px solid var(--hairline);
		color: var(--ink);
		font-size: 13.5px;
		font-weight: 500;
		letter-spacing: -0.01em;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			transform 0.15s ease;
	}
	.hero-secondary:hover {
		background: var(--hover);
		border-color: var(--rule);
	}
	.hero-secondary:active {
		transform: scale(0.97);
	}
	.hero-secondary:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.install-pill {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		height: 40px;
		padding: 0 6px 0 14px;
		border-radius: 999px;
		background: var(--card);
		border: 1px solid var(--hairline);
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
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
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
