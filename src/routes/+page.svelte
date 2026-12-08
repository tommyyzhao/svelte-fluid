<script lang="ts">
	import { goto } from '$app/navigation';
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
		MetaballButton,
		Plasma,
		SvgPathFluid,
		TeslaValve,
		Toroidal,
		Venturi
	} from '$lib/index.js';
	import { presetUsageSnippet, presetScaffoldSnippet } from './components/presetSnippet.js';
	import Card from './components/Card.svelte';
	import CodePopupLayer from './components/CodePopupLayer.svelte';
	import CopyButton from './components/CopyButton.svelte';
	import IconAction from './components/IconAction.svelte';
	import MetaballButtonLab from './components/MetaballButtonLab.svelte';
	import SiteNav from './components/SiteNav.svelte';
	import { codePopups } from './components/codePopups.svelte.js';
	import { revealOnScroll } from './components/revealOnScroll.js';
	import {
		DEFAULT_THEME_ID,
		THEME_STORAGE_KEY,
		hexToRgb01,
		hexToRgb255,
		mix01,
		resolveStoredThemeId,
		themeById,
		themeStyle,
		type DemoThemeId
	} from './components/themes.js';

	// ---- Theme (Light / Dark toggle, light default) ----
	let themeId = $state<DemoThemeId>(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));
	const themeTone = $derived<'light' | 'dark'>(theme.group === 'Light' ? 'light' : 'dark');
	const paperColor = $derived(hexToRgb255(theme.paper));
	const revealCoverColor = $derived(hexToRgb01(theme.card));
	const revealFringeColor = $derived(mix01(theme.card, theme.accent, 0.35));
	const revealAccentColor = $derived(hexToRgb01(theme.accent));

	$effect(() => {
		if (typeof window === 'undefined') return;
		const saved = resolveStoredThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
		if (saved !== themeId) {
			themeId = saved;
		}
	});

	function handleSelectTheme(next: DemoThemeId) {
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

	let heroValveHover = $state(false);
	let heroActionsEl = $state<HTMLDivElement | undefined>(undefined);
	let buttonActionsEl = $state<HTMLDivElement | undefined>(undefined);

	const heroCodeOpen = $derived(codePopups.isOpen('TeslaValve'));
	const buttonCodeOpen = $derived(codePopups.isOpen('FluidButton'));

	// Exact SVG exclusion silhouettes for shaped transparent-exterior vessels
	// (`FluidBackground` uses `fillRule: 'evenodd'`, so inner subpaths reopen fluid holes).
	const EXCLUDE_CIRCLE = 'M 50 1 A 49 49 0 1 0 50 99 A 49 49 0 1 0 50 1 Z';
	const EXCLUDE_ANNULUS =
		'M 50 1 A 49 49 0 1 0 50 99 A 49 49 0 1 0 50 1 Z M 50 36 A 14 14 0 1 0 50 64 A 14 14 0 1 0 50 36 Z';
	const EXCLUDE_FRAME = 'M 0 0 H 100 V 100 H 0 Z M 25 25 H 75 V 75 H 25 Z';

	// Preserve legacy deep links (`/?preset=<id>#playground` or `/#playground`).
	$effect(() => {
		if (typeof window === 'undefined') return;
		const params = new URLSearchParams(window.location.search);
		if (params.has('preset') || window.location.hash === '#playground') {
			void goto(`${base}/playground${window.location.search}`, { replaceState: true });
		}
	});

	function onHeroValveMove(e: PointerEvent) {
		const el = e.currentTarget as HTMLElement;
		const r = el.getBoundingClientRect();
		if (r.height <= 0) return;
		// TeslaValve viewBox (1220x257) letterboxes to 18.4%..81.6% vertically inside the 3:1 stage.
		const yFrac = (e.clientY - r.top) / r.height;
		heroValveHover = yFrac >= 0.18 && yFrac <= 0.82;
	}

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';
	const SNIPPETS = {
		fluidButtons: `${S_OPEN}\n\timport { FluidButton } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidButton variant="primary" motion="ambient">Get started</FluidButton>\n<FluidButton variant="frosted" shape="squircle">Frosted glass</FluidButton>\n<FluidButton variant="obsidian" palette="copper">Obsidian</FluidButton>\n<FluidButton variant="prismatic" shape="squircle">Prismatic</FluidButton>`,
		stickyFluid: `${S_OPEN}\n\timport { FluidStick } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidStick\n\ttext="FLUID"\n\tfont="900 110px Geist, Inter, sans-serif"\n\tautoAnimateDuration={4}\n\tdensityDissipation={0.96}\n\tsplatRadius={0.18}\n\tbloom={false}\n\ttransparent\n/>`,
		revealCrisp: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal revealCurve={0.9} velocityDissipation={0.95} pressureIterations={10} fadeBack>\n\t<img src="/bosch-garden.jpg" alt="" />\n</FluidReveal>`,
		revealTexture: `${S_OPEN}\n\timport { FluidReveal } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidReveal\n\trevealCoverImageUrl="/reveal-damask.svg"\n\trevealCoverFit="tile"\n\trevealCoverScale={0.65}\n\trevealCurve={1.1}\n\tfadeBack\n\trevealSensitivity={0.15}\n>\n\t<img src="/bosch-garden.jpg" alt="" />\n</FluidReveal>`,
		distortPressure: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="pressure" distortionPower={0.3} intensity={20} />`,
		distortAcceleration: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="acceleration" distortionPower={0.3} intensity={20} />`,
		distortVelocity: `${S_OPEN}\n\timport { FluidDistortion } from 'svelte-fluid';\n${S_CLOSE}\n\n<FluidDistortion src="/bosch-garden.jpg" distortionField="velocity" distortionPower={0.3} intensity={20} />`
	};

	const heroUsageCode = presetUsageSnippet('TeslaValve');
	const heroScaffoldCode = presetScaffoldSnippet('TeslaValve');

	function openHeroCode() {
		codePopups.open({
			id: 'TeslaValve',
			title: 'TeslaValve',
			snippet: heroUsageCode,
			fullSnippet: heroScaffoldCode,
			playgroundHref: `${base}/playground?mode=flow&scene=TeslaValve`,
			anchorRect: heroActionsEl?.getBoundingClientRect()
		});
	}

	function openButtonCode() {
		codePopups.open({
			id: 'FluidButton',
			title: 'FluidButton',
			snippet: SNIPPETS.fluidButtons,
			anchorRect: buttonActionsEl?.getBoundingClientRect()
		});
	}
</script>

<svelte:head>
	<title>svelte-fluid — fluid physics for Svelte 5</title>
	<meta
		name="description"
		content="WebGL Navier-Stokes fluid simulation for Svelte 5: presets, liquid-glass buttons, shaped containers, flow scenes, reveals and distortion."
	/>
</svelte:head>

<FluidBackground
	exclude=".nav, .fluid-exclude-rect, .button-showcase, .mb-lab, .footer"
	excludeRadius={14}
	excludePad={-1}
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
	densityDissipation={0.84}
	backColor={paperColor}
	seed={777}
>
	<main class="page" style={themeStyle(theme)}>
		<SiteNav {theme} {themeId} active="home" onSelectTheme={handleSelectTheme} />

		<!-- HERO: Edge-to-edge transparent-wall TeslaValve front and center -->
		<section class="hero" aria-label="Featured fluid simulation">
			<div
				class="hero-valve"
				role="presentation"
				onpointermove={onHeroValveMove}
				onpointerleave={() => (heroValveHover = false)}
			>
				<TeslaValve seed={704} maxPixelRatio={1.5} aria-label="Interactive TeslaValve fluid simulation" />
				<div
					bind:this={heroActionsEl}
					class="hero-valve-actions"
					class:visible={heroValveHover || heroCodeOpen}
					role="presentation"
					onpointerenter={() => (heroValveHover = true)}
				>
					<span class="hero-valve-name">TeslaValve</span>
					<IconAction
						icon="playground"
						label="Open TeslaValve in playground"
						href="{base}/playground?mode=flow&scene=TeslaValve"
					/>
					<span data-code-trigger>
						<IconAction
							icon="code"
							label={heroCodeOpen ? 'Close TeslaValve code' : 'View TeslaValve code'}
							active={heroCodeOpen}
							expanded={heroCodeOpen}
							onclick={openHeroCode}
						/>
					</span>
				</div>
			</div>

			<div class="hero-copy">
				<h1 class="hero-title">Fluid physics for Svelte 5.</h1>
				<p class="hero-sub">WebGL Navier–Stokes. Zero runtime dependencies.</p>
			</div>

			<div class="hero-actions">
				<MetaballButton
					look="glass"
					material="jelly"
					pinchOff={false}
					tone={themeTone}
					href="{base}/docs"
					class="hero-metaball-btn"
				>
					Get started
				</MetaballButton>
				<MetaballButton
					look="fluid"
					material="jelly"
					gravity
					tone={themeTone}
					href="{base}/playground"
					class="hero-metaball-btn"
				>
					Playground
				</MetaballButton>
				<div class="install-pill" aria-label="Install command">
					<code><span class="prompt">$</span>{installCmd}</code>
					<CopyButton text={installCmd} label="Copy install command" />
				</div>
			</div>
		</section>

		<!-- ROUND VESSELS: all four circular & annular presets grouped in close proximity -->
		<section class="section">
			<header class="section-head" use:revealOnScroll>
				<h2>Round vessels</h2>
			</header>
			<div class="grid grid-4">
				<Card
					title="Toroidal"
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_ANNULUS}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('Toroidal')}
					fullSnippet={presetScaffoldSnippet('Toroidal')}
					playgroundHref="{base}/playground?preset=Toroidal"
				>
					<Toroidal seed={66} maxPixelRatio={1.5} transparent aria-label="Toroidal preset" />
				</Card>
				<Card
					title="FrozenSwirl"
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_CIRCLE}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('FrozenSwirl')}
					fullSnippet={presetScaffoldSnippet('FrozenSwirl')}
					playgroundHref="{base}/playground?preset=FrozenSwirl"
				>
					<FrozenSwirl seed={44} maxPixelRatio={1.5} transparent aria-label="FrozenSwirl preset" />
				</Card>
				<Card
					title="CircularFluid"
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_CIRCLE}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('CircularFluid')}
					fullSnippet={presetScaffoldSnippet('CircularFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=circle"
				>
					<CircularFluid seed={81} maxPixelRatio={1.5} transparent aria-label="CircularFluid preset" />
				</Card>
				<Card
					title="AnnularFluid"
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_ANNULUS}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('AnnularFluid')}
					fullSnippet={presetScaffoldSnippet('AnnularFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=annulus"
				>
					<AnnularFluid seed={83} maxPixelRatio={1.5} transparent aria-label="AnnularFluid preset" />
				</Card>
			</div>
		</section>

		<!-- ATMOSPHERIC PRESETS: full-bleed & optical-glass fields -->
		<section class="section">
			<header class="section-head" use:revealOnScroll>
				<h2>Presets</h2>
			</header>
			<div class="grid grid-2">
				<Card
					title="Plasma"
					height={295}
					snippet={presetUsageSnippet('Plasma')}
					fullSnippet={presetScaffoldSnippet('Plasma')}
					playgroundHref="{base}/playground?preset=Plasma"
				>
					<Plasma seed={22} maxPixelRatio={1.5} aria-label="Plasma preset" />
				</Card>
				<Card
					title="InkInWater"
					height={295}
					snippet={presetUsageSnippet('InkInWater')}
					fullSnippet={presetScaffoldSnippet('InkInWater')}
					playgroundHref="{base}/playground?preset=InkInWater"
				>
					<InkInWater seed={33} maxPixelRatio={1.5} aria-label="InkInWater preset" />
				</Card>
				<Card
					title="Aurora"
					height={295}
					snippet={presetUsageSnippet('Aurora')}
					fullSnippet={presetScaffoldSnippet('Aurora')}
					playgroundHref="{base}/playground?preset=Aurora"
				>
					<Aurora seed={55} maxPixelRatio={1.5} aria-label="Aurora preset" />
				</Card>
				<Card
					title="LavaLamp"
					height={295}
					snippet={presetUsageSnippet('LavaLamp')}
					fullSnippet={presetScaffoldSnippet('LavaLamp')}
					playgroundHref="{base}/playground?preset=LavaLamp"
				>
					<LavaLamp seed={11} maxPixelRatio={1.5} transparent aria-label="LavaLamp preset" />
				</Card>
			</div>
		</section>

		<!-- FLOW SCENES (3-col, no duplicate TeslaValve) -->
		<section class="section" id="flow-scenes">
			<header class="section-head" use:revealOnScroll>
				<h2>Flow scenes</h2>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="GasFlare"
					height={280}
					snippet={presetUsageSnippet('GasFlare')}
					fullSnippet={presetScaffoldSnippet('GasFlare')}
					playgroundHref="{base}/playground?mode=flow&scene=GasFlare"
				>
					<GasFlare seed={701} maxPixelRatio={1.5} aria-label="GasFlare flow scene" />
				</Card>
				<Card
					title="Venturi (velocity view)"
					id="Venturi"
					shape="free"
					height={280}
					snippet={presetUsageSnippet('Venturi')}
					fullSnippet={presetScaffoldSnippet('Venturi')}
					playgroundHref="{base}/playground?mode=flow&scene=Venturi"
				>
					<Venturi seed={702} maxPixelRatio={1.5} transparent aria-label="Venturi flow scene" />
				</Card>
				<Card
					title="Karman"
					height={280}
					snippet={presetUsageSnippet('Karman')}
					fullSnippet={presetScaffoldSnippet('Karman')}
					playgroundHref="{base}/playground?mode=flow&scene=Karman"
				>
					<Karman seed={703} maxPixelRatio={1.5} aria-label="Karman flow scene" />
				</Card>
			</div>
		</section>

		<!-- GEOMETRIC & GLYPH SHAPES -->
		<section class="section">
			<header class="section-head" use:revealOnScroll>
				<h2>Geometric &amp; glyph shapes</h2>
			</header>
			<div class="grid grid-2 grid-shapes">
				<Card
					title="FrameFluid"
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_FRAME}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('FrameFluid')}
					fullSnippet={presetScaffoldSnippet('FrameFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=frame"
				>
					<FrameFluid seed={82} maxPixelRatio={1.5} transparent aria-label="FrameFluid preset" />
				</Card>
				<Card
					title="SvgPathFluid"
					shape="free"
					aspectRatio="1 / 1"
					snippet={presetUsageSnippet('SvgPathFluid')}
					fullSnippet={presetScaffoldSnippet('SvgPathFluid')}
					playgroundHref="{base}/playground?preset=SvgPathFluid"
				>
					<SvgPathFluid seed={84} maxPixelRatio={1.5} transparent aria-label="SvgPathFluid preset" />
				</Card>
			</div>
		</section>

		<!-- LIQUID GLASS BUTTONS -->
		<section class="section">
			<header class="section-head" use:revealOnScroll>
				<h2>Liquid Glass buttons that actually have Liquid</h2>
				<p><code>&lt;FluidButton&gt;</code> &amp; <code>&lt;MetaballButton&gt;</code></p>
			</header>
			<div class="button-showcase">
				<div class="button-showcase-stage">
					<FluidButton variant="glass" motion="ambient" size="md" seed={400}>Liquid glass</FluidButton>
					<FluidButton variant="primary" motion="ambient" size="md" seed={401}>Flamey</FluidButton>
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
					<code class="showcase-tag">&lt;FluidButton&gt;</code>
					<div bind:this={buttonActionsEl} class="card-actions">
						<IconAction icon="docs" label="FluidButton docs" href="{base}/docs/components#fluidbutton" />
						<span data-code-trigger>
							<IconAction
								icon="code"
								label={buttonCodeOpen ? 'Close FluidButton code' : 'View FluidButton code'}
								active={buttonCodeOpen}
								expanded={buttonCodeOpen}
								onclick={openButtonCode}
							/>
						</span>
					</div>
				</div>
			</div>

			<MetaballButtonLab {themeTone} />
		</section>

		<!-- STICKY & REVEAL -->
		<section class="section">
			<header class="section-head" use:revealOnScroll>
				<h2>Sticky &amp; reveal</h2>
			</header>
			<div class="grid grid-3">
				<Card
					title="FluidStick"
					shape="free"
					snippet={SNIPPETS.stickyFluid}
					height={250}
					playgroundHref="{base}/playground?mode=sticky"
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
						transparent
					/>
				</Card>
				<Card
					title="FluidReveal"
					snippet={SNIPPETS.revealCrisp}
					height={250}
					playgroundHref="{base}/playground?mode=reveal"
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
					snippet={SNIPPETS.revealTexture}
					height={250}
					playgroundHref="{base}/playground?mode=reveal"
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
			<header class="section-head" use:revealOnScroll>
				<h2>Distortion</h2>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="Pressure"
					snippet={SNIPPETS.distortPressure}
					height={260}
					playgroundHref="{base}/playground?mode=distortion&field=pressure"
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
					snippet={SNIPPETS.distortAcceleration}
					height={260}
					playgroundHref="{base}/playground?mode=distortion&field=acceleration"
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
					snippet={SNIPPETS.distortVelocity}
					height={260}
					playgroundHref="{base}/playground?mode=distortion&field=velocity"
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

		<footer class="footer">
			<div class="footer-row">
				<span>svelte-fluid</span>
				<span class="footer-mid">
					Based on Stam (1999, 2003) &amp;
					<a
						href="https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu"
						target="_blank"
						rel="noopener"
					>
						Harris (GPU Gems Ch. 38, 2004)
					</a>
				</span>
				<span>MIT · 2026</span>
			</div>
		</footer>

		<CodePopupLayer />
	</main>
</FluidBackground>

<style>
	:global(html),
	:global(body) {
		background: #f7f8fa;
		color: #111318;
	}
	:global(body) {
		margin: 0;
		overflow-x: clip;
		font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}

	.page {
		--paper: #f7f8fa;
		--card: #ffffff;
		--surface: rgba(255, 255, 255, 0.88);
		--code-bg: rgba(17, 19, 24, 0.035);
		--ink: #111318;
		--ink-soft: rgba(17, 19, 24, 0.62);
		--ink-faint: rgba(17, 19, 24, 0.14);
		--hairline: rgba(17, 19, 24, 0.1);
		--rule: rgba(17, 19, 24, 0.18);
		--hover: rgba(17, 19, 24, 0.045);
		--accent: #175cd3;
		--mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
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
	/* :global(*) ensures child component roots (<SiteNav>, <CodePopupLayer>) stay clickable. */
	.page > :global(*) {
		pointer-events: auto;
	}

	/* ---- Hero ---- */
	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24px;
		padding: 16px 0 96px;
	}
	/* True edge-to-edge full bleed: SVG inlet/outlet align with literal viewport edges. */
	.hero-valve {
		width: 100vw;
		margin-inline: calc(50% - 50vw);
		margin-top: -20px;
		margin-bottom: clamp(-44px, -3vw, -12px);
		aspect-ratio: 3 / 1;
		min-height: 160px;
		position: relative;
	}
	.hero-valve-actions {
		--paper: rgba(20, 22, 28, 0.88);
		--hover: rgba(42, 46, 56, 0.96);
		--ink: #f2f4f8;
		--ink-soft: rgba(242, 244, 248, 0.84);
		--hairline: rgba(255, 255, 255, 0.18);
		--rule: rgba(255, 255, 255, 0.34);
		position: absolute;
		top: 50%;
		right: max(18px, calc(50vw - 560px));
		transform: translateY(-50%) scale(0.96);
		z-index: 4;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 4px 5px 4px 12px;
		border-radius: 999px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(14, 16, 22, 0.86);
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.24);
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 0.18s ease,
			transform 0.18s ease;
	}
	.hero-valve-actions.visible,
	.hero-valve-actions:focus-within {
		opacity: 1;
		transform: translateY(-50%) scale(1);
		pointer-events: auto;
	}
	.hero-valve-name {
		color: var(--ink);
		font-size: 12.5px;
		font-weight: 500;
		letter-spacing: -0.01em;
		white-space: nowrap;
	}
	.hero-valve-actions :global(.icon-action) {
		width: 26px;
		height: 26px;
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
		position: relative;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 12px;
		overflow: visible;
	}
	:global(.hero-metaball-btn) {
		height: 40px;
		min-height: 40px;
		padding: 0 18px;
		font-size: 13.5px;
		font-weight: 500;
		letter-spacing: -0.01em;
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

	/* ---- Sections & smooth scroll-into-view header reveals ---- */
	.section {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.section-head {
		display: flex;
		flex-direction: column;
		gap: 4px;
		transition:
			opacity 0.52s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.52s cubic-bezier(0.22, 1, 0.36, 1);
	}
	:global(.section-head[data-reveal='waiting']) {
		opacity: 0;
		transform: translateY(14px);
	}
	:global(.section-head[data-reveal='visible']) {
		opacity: 1;
		transform: translateY(0);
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

	@media (prefers-reduced-motion: reduce) {
		.section-head {
			transition: none;
		}
		:global(.section-head[data-reveal='waiting']) {
			opacity: 1;
			transform: none;
		}
	}

	.grid {
		display: grid;
		gap: 20px;
		align-items: start;
	}
	.grid-4 {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 24px;
	}
	.grid-3 {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.grid-2 {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.grid-shapes {
		max-width: 760px;
		margin-inline: auto;
		width: 100%;
		gap: 36px;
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
			linear-gradient(var(--hairline) 1px, transparent 1px),
			linear-gradient(90deg, var(--hairline) 1px, transparent 1px);
		background-size: 24px 24px, 24px 24px;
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
	.showcase-tag {
		font-family: var(--mono);
		font-size: 12px;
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

	@media (max-width: 960px) {
		.grid-4 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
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
			gap: 52px;
		}
		.hero {
			padding: 8px 0 48px;
		}
		.grid-4,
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
