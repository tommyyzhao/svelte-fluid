<script lang="ts">
	import { onMount } from 'svelte';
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
		FuzzyLiquid,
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
	import { PRESET_BY_ID } from '$lib/presets/registry.js';
	import Card from './components/Card.svelte';
	import CodePopupLayer from './components/CodePopupLayer.svelte';
	import CopyButton from './components/CopyButton.svelte';
	import IconAction from './components/IconAction.svelte';
	import MetaballButtonLab from './components/MetaballButtonLab.svelte';
	import SeoHead from './components/SeoHead.svelte';
	import SiteNav from './components/SiteNav.svelte';
	import { homeGraph } from './components/seo.js';
	import { codePopups } from './components/codePopups.svelte.js';
	import { createMagneticChapters, type ChapterMeta } from './components/magneticSnap.svelte.js';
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

	// ---- Magnetic single-section chapters ----
	const CHAPTERS: ChapterMeta[] = [
		{ id: 'hero', label: 'Overview' },
		{ id: 'round-vessels', label: 'Round vessels' },
		{ id: 'presets', label: 'Presets' },
		{ id: 'flow-scenes', label: 'Flow scenes' },
		{ id: 'shapes', label: 'Geometric & glyph shapes' },
		{ id: 'buttons', label: 'Liquid Glass buttons' },
		{ id: 'sticky-reveal', label: 'Sticky & reveal' },
		{ id: 'distortion', label: 'Distortion' }
	];

	let pageEl = $state<HTMLElement | undefined>(undefined);
	let activeChapter = $state(0);

	const magnetic = createMagneticChapters(
		() => (pageEl ? Array.from(pageEl.querySelectorAll<HTMLElement>('[data-chapter]')) : []),
		(idx) => {
			activeChapter = idx;
		}
	);

	onMount(() => magnetic.mount());

	const installCmd = 'npm install svelte-fluid';

	let heroValveEl = $state<HTMLDivElement | undefined>(undefined);
	let heroValveHover = $state(false);
	let heroValveExpanded = $state(false);
	let heroActionsEl = $state<HTMLDivElement | undefined>(undefined);
	let buttonRowEl = $state<HTMLDivElement | undefined>(undefined);
	let buttonRowHover = $state(false);
	let buttonRowExpanded = $state(false);
	let buttonHudEl = $state<HTMLDivElement | undefined>(undefined);

	const heroCodeOpen = $derived(codePopups.isOpen('TeslaValve'));
	const heroDetailVisible = $derived(heroValveHover || heroValveExpanded || heroCodeOpen);
	const buttonCodeOpen = $derived(codePopups.isOpen('FluidButton'));
	const buttonDetailVisible = $derived(buttonRowHover || buttonRowExpanded || buttonCodeOpen);

	const presetBlurb = (id: string) => PRESET_BY_ID[id]?.blurb ?? '';

	onMount(() => {
		const onOutside = (e: PointerEvent) => {
			const target = e.target as Node | null;
			if (heroValveExpanded && (!target || !heroValveEl?.contains(target))) {
				heroValveExpanded = false;
			}
			if (buttonRowExpanded && (!target || !buttonRowEl?.contains(target))) {
				buttonRowExpanded = false;
			}
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				heroValveExpanded = false;
				buttonRowExpanded = false;
			}
		};
		window.addEventListener('pointerdown', onOutside, true);
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('pointerdown', onOutside, true);
			window.removeEventListener('keydown', onKey);
		};
	});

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
			anchorRect: buttonHudEl?.getBoundingClientRect()
		});
	}
</script>

<SeoHead
	title="svelte-fluid — WebGL fluid physics for Svelte 5"
	description="WebGL Navier-Stokes fluid simulation for Svelte 5: interactive backgrounds, splash cursors, liquid-glass and metaball buttons, shaped containers, flow scenes, reveals, and image distortion. Zero runtime dependencies."
	markdownHref="/llms.txt"
	jsonLd={homeGraph()}
/>

<FluidBackground
	exclude=".nav, .fluid-exclude-rect, .footer"
	excludeRadius={14}
	excludePad={-2}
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
	<main bind:this={pageEl} class="page" style={themeStyle(theme)}>
		<div class="nav-dock">
			<SiteNav {theme} {themeId} active="home" onSelectTheme={handleSelectTheme} />
		</div>

		<!-- Quiet right-edge chapter rail for magnetic navigation -->
		<nav class="chapter-rail" aria-label="Page sections">
			{#each CHAPTERS as ch, i (ch.id)}
				<button
					type="button"
					class="rail-dot"
					class:is-active={activeChapter === i}
					aria-label={`Jump to ${ch.label}`}
					aria-current={activeChapter === i ? 'step' : undefined}
					title={ch.label}
					onclick={() => magnetic.goTo(i)}
				>
					<span class="rail-label">{ch.label}</span>
					<span class="rail-pip" aria-hidden="true"></span>
				</button>
			{/each}
		</nav>

		<!-- 0 · HERO: Edge-to-edge transparent-wall TeslaValve front and center -->
		<section class="chapter hero" id="hero" data-chapter="0" aria-label="Featured fluid simulation">
			<div
				bind:this={heroValveEl}
				class="hero-valve"
				class:is-open={heroDetailVisible}
				role="presentation"
				onpointerenter={(e) => {
					if (e.pointerType !== 'touch') heroValveHover = true;
				}}
				onpointerleave={(e) => {
					if (e.pointerType !== 'touch') heroValveHover = false;
				}}
			>
				<TeslaValve seed={704} maxPixelRatio={1.5} aria-label="Interactive TeslaValve fluid simulation" />
				<div class="hero-valve-hud">
					<button
						type="button"
						class="hero-label-btn"
						aria-expanded={heroDetailVisible}
						aria-label="TeslaValve details"
						onclick={() => (heroValveExpanded = !heroValveExpanded)}
					>
						<span>TeslaValve</span>
						<svg class="hero-label-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
							<path d="M3 4.75L6 7.75L9 4.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
						</svg>
					</button>
					<div
						bind:this={heroActionsEl}
						class="hero-valve-actions"
						class:visible={heroDetailVisible}
						role="presentation"
						onpointerenter={(e) => {
							if (e.pointerType !== 'touch') heroValveHover = true;
						}}
					>
						<div class="hero-detail-head">
							<span class="hero-valve-name">TeslaValve</span>
							<div class="hero-detail-btns">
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
						<p class="hero-valve-desc">
							Pulsed flame-salt jet through a glass Tesla-valve channel with no-slip walls, thermal emission, and edge refraction.
						</p>
					</div>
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

		<!-- 1 · ROUND VESSELS: all four circular & annular presets grouped together -->
		<section class="chapter section" id="round-vessels" data-chapter="1">
			<header class="section-head" class:is-active={activeChapter === 1}>
				<h2>Round vessels</h2>
			</header>
			<div class="grid grid-4">
				<Card
					title="Toroidal"
					description={presetBlurb('Toroidal')}
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_ANNULUS}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('Toroidal')}
					fullSnippet={presetScaffoldSnippet('Toroidal')}
					playgroundHref="{base}/playground?preset=Toroidal"
				>
					<Toroidal seed={66} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="Toroidal preset" />
				</Card>
				<Card
					title="FrozenSwirl"
					description={presetBlurb('FrozenSwirl')}
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_CIRCLE}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('FrozenSwirl')}
					fullSnippet={presetScaffoldSnippet('FrozenSwirl')}
					playgroundHref="{base}/playground?preset=FrozenSwirl"
				>
					<FrozenSwirl seed={44} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="FrozenSwirl preset" />
				</Card>
				<Card
					title="CircularFluid"
					description={presetBlurb('CircularFluid')}
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_CIRCLE}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('CircularFluid')}
					fullSnippet={presetScaffoldSnippet('CircularFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=circle"
				>
					<CircularFluid seed={81} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="CircularFluid preset" />
				</Card>
				<Card
					title="AnnularFluid"
					description={presetBlurb('AnnularFluid')}
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_ANNULUS}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('AnnularFluid')}
					fullSnippet={presetScaffoldSnippet('AnnularFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=annulus"
				>
					<AnnularFluid seed={83} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="AnnularFluid preset" />
				</Card>
			</div>
		</section>

		<!-- 2 · ATMOSPHERIC PRESETS: theme-matched full-bleed & glass fields -->
		<section class="chapter section" id="presets" data-chapter="2">
			<header class="section-head" class:is-active={activeChapter === 2}>
				<h2>Presets</h2>
			</header>
			<div class="grid grid-2">
				<Card
					title="FuzzyLiquid"
					description={presetBlurb('FuzzyLiquid')}
					height={235}
					snippet={presetUsageSnippet('FuzzyLiquid')}
					fullSnippet={presetScaffoldSnippet('FuzzyLiquid')}
					playgroundHref="{base}/playground?preset=FuzzyLiquid"
				>
					<FuzzyLiquid seed={704} maxPixelRatio={1.5} backColor={paperColor} aria-label="FuzzyLiquid preset" />
				</Card>
				<Card
					title="Plasma"
					description={presetBlurb('Plasma')}
					height={235}
					snippet={presetUsageSnippet('Plasma')}
					fullSnippet={presetScaffoldSnippet('Plasma')}
					playgroundHref="{base}/playground?preset=Plasma"
				>
					<Plasma seed={22} maxPixelRatio={1.5} backColor={paperColor} aria-label="Plasma preset" />
				</Card>
				<Card
					title="InkInWater"
					description={presetBlurb('InkInWater')}
					height={235}
					snippet={presetUsageSnippet('InkInWater')}
					fullSnippet={presetScaffoldSnippet('InkInWater')}
					playgroundHref="{base}/playground?preset=InkInWater"
				>
					<InkInWater seed={33} maxPixelRatio={1.5} backColor={paperColor} aria-label="InkInWater preset" />
				</Card>
				<Card
					title="Aurora"
					description={presetBlurb('Aurora')}
					height={235}
					snippet={presetUsageSnippet('Aurora')}
					fullSnippet={presetScaffoldSnippet('Aurora')}
					playgroundHref="{base}/playground?preset=Aurora"
				>
					<Aurora seed={55} maxPixelRatio={1.5} backColor={paperColor} aria-label="Aurora preset" />
				</Card>
				<Card
					title="LavaLamp"
					description={presetBlurb('LavaLamp')}
					height={235}
					snippet={presetUsageSnippet('LavaLamp')}
					fullSnippet={presetScaffoldSnippet('LavaLamp')}
					playgroundHref="{base}/playground?preset=LavaLamp"
				>
					<LavaLamp seed={11} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="LavaLamp preset" />
				</Card>
			</div>
		</section>

		<!-- 3 · FLOW SCENES: dark thermal & CFD stages for emission/velocity contrast -->
		<section class="chapter section" id="flow-scenes" data-chapter="3">
			<header class="section-head" class:is-active={activeChapter === 3}>
				<h2>Flow scenes</h2>
			</header>
			<div class="grid grid-3 grid-fill">
				<Card
					title="GasFlare"
					description={presetBlurb('GasFlare')}
					height={275}
					snippet={presetUsageSnippet('GasFlare')}
					fullSnippet={presetScaffoldSnippet('GasFlare')}
					playgroundHref="{base}/playground?mode=flow&scene=GasFlare"
				>
					<GasFlare seed={701} maxPixelRatio={1.5} aria-label="GasFlare flow scene" />
				</Card>
				<Card
					title="Venturi (velocity view)"
					description={presetBlurb('Venturi')}
					id="Venturi"
					shape="free"
					height={275}
					snippet={presetUsageSnippet('Venturi')}
					fullSnippet={presetScaffoldSnippet('Venturi')}
					playgroundHref="{base}/playground?mode=flow&scene=Venturi"
				>
					<Venturi seed={702} maxPixelRatio={1.5} transparent aria-label="Venturi flow scene" />
				</Card>
				<Card
					title="Karman"
					description={presetBlurb('Karman')}
					height={275}
					snippet={presetUsageSnippet('Karman')}
					fullSnippet={presetScaffoldSnippet('Karman')}
					playgroundHref="{base}/playground?mode=flow&scene=Karman"
				>
					<Karman seed={703} maxPixelRatio={1.5} aria-label="Karman flow scene" />
				</Card>
			</div>
		</section>

		<!-- 4 · GEOMETRIC & GLYPH SHAPES -->
		<section class="chapter section" id="shapes" data-chapter="4">
			<header class="section-head" class:is-active={activeChapter === 4}>
				<h2>Geometric &amp; glyph shapes</h2>
			</header>
			<div class="grid grid-2 grid-shapes">
				<Card
					title="FrameFluid"
					description={presetBlurb('FrameFluid')}
					shape="free"
					aspectRatio="1 / 1"
					excludePath={EXCLUDE_FRAME}
					excludeViewBox="0 0 100 100"
					snippet={presetUsageSnippet('FrameFluid')}
					fullSnippet={presetScaffoldSnippet('FrameFluid')}
					playgroundHref="{base}/playground?quick=Glass&container=frame"
				>
					<FrameFluid seed={82} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="FrameFluid preset" />
				</Card>
				<Card
					title="SvgPathFluid"
					description={presetBlurb('SvgPathFluid')}
					shape="free"
					aspectRatio="1 / 1"
					snippet={presetUsageSnippet('SvgPathFluid')}
					fullSnippet={presetScaffoldSnippet('SvgPathFluid')}
					playgroundHref="{base}/playground?preset=SvgPathFluid"
				>
					<SvgPathFluid seed={84} maxPixelRatio={1.5} backColor={paperColor} transparent aria-label="SvgPathFluid preset" />
				</Card>
			</div>
		</section>

		<!-- 5 · LIQUID GLASS BUTTONS: unified cardless showcase for FluidButton & MetaballButton -->
		<section class="chapter section" id="buttons" data-chapter="5">
			<header class="section-head" class:is-active={activeChapter === 5}>
				<h2>Liquid Glass buttons that actually have Liquid</h2>
				<p><code>&lt;FluidButton&gt;</code> &amp; <code>&lt;MetaballButton&gt;</code></p>
			</header>
			<div class="buttons-stack">
				<div
					bind:this={buttonRowEl}
					class="fb-row"
					class:is-open={buttonDetailVisible}
					role="presentation"
					onpointerenter={(e) => {
						if (e.pointerType !== 'touch') buttonRowHover = true;
					}}
					onpointerleave={(e) => {
						if (e.pointerType !== 'touch') buttonRowHover = false;
					}}
				>
					<div class="fb-stage">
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

					<div class="row-caption">
						<button
							type="button"
							class="row-label-btn"
							aria-expanded={buttonDetailVisible}
							aria-label="FluidButton details"
							onclick={() => (buttonRowExpanded = !buttonRowExpanded)}
						>
							<span>&lt;FluidButton&gt;</span>
							<svg class="row-label-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
								<path d="M3 4.75L6 7.75L9 4.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
							</svg>
						</button>
						<div bind:this={buttonHudEl} class="row-hud-wrap" class:visible={buttonDetailVisible}>
							<div class="row-hud">
								<div class="row-detail-head">
									<span class="row-name">&lt;FluidButton&gt;</span>
									<div class="row-actions">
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
								<p class="row-detail-desc">
									Interactive buttons filled with live Navier–Stokes fluid, convex glass bezel refraction, and click ripples.
								</p>
							</div>
						</div>
					</div>
				</div>

				<MetaballButtonLab {themeTone} />
			</div>
		</section>

		<!-- 6 · STICKY & REVEAL -->
		<section class="chapter section" id="sticky-reveal" data-chapter="6">
			<header class="section-head" class:is-active={activeChapter === 6}>
				<h2>Sticky &amp; reveal</h2>
			</header>
			<div class="grid grid-3">
				<Card
					title="FluidStick"
					description="Dye clings to a rasterized text or SVG glyph mask while surrounding fluid shears past and clears."
					shape="free"
					snippet={SNIPPETS.stickyFluid}
					height={260}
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
					description="Wipe away an opaque fluid-driven veil with a two-tone edge fringe to uncover media beneath."
					snippet={SNIPPETS.revealCrisp}
					height={260}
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
					description="Tiled SVG damask veil dissolved by fluid strokes that smoothly heals back over the artwork."
					snippet={SNIPPETS.revealTexture}
					height={260}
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

		<!-- 7 · DISTORTION + FOOTER -->
		<section class="chapter section chapter-last" id="distortion" data-chapter="7">
			<div class="chapter-body">
				<header class="section-head" class:is-active={activeChapter === 7}>
					<h2>Distortion</h2>
				</header>
				<div class="grid grid-3 grid-fill">
					<Card
						title="Pressure"
						description="Warps the image along pressure gradients (-∇p), creating crisp compressive ripples around strokes."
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
						description="Warps pixels along local fluid acceleration (dv/dt), highlighting sudden impulses and eddy turns."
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
						description="Classic velocity-field image advection that stretches and smears pixels directly along streamlines."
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
			</div>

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
		</section>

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
		padding: 0 24px;
		max-width: 1160px;
		margin: 0 auto;
		pointer-events: none;
	}
	.page > :global(*) {
		pointer-events: auto;
	}

	/* ---- Fixed floating top navigation ---- */
	.nav-dock {
		position: fixed;
		top: 14px;
		left: 50%;
		transform: translateX(-50%);
		width: min(1112px, calc(100vw - 32px));
		z-index: 30;
		pointer-events: auto;
	}

	/* ---- Quiet right-edge magnetic chapter rail ---- */
	.chapter-rail {
		position: fixed;
		right: 16px;
		top: 50%;
		transform: translateY(-50%);
		z-index: 25;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8px;
		pointer-events: auto;
	}
	.rail-dot {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 4px 4px;
		border: 0;
		background: transparent;
		cursor: pointer;
		color: var(--ink-soft);
	}
	.rail-pip {
		width: 6px;
		height: 6px;
		border-radius: 999px;
		background: var(--rule);
		transition:
			height 0.22s cubic-bezier(0.22, 1, 0.36, 1),
			background-color 0.2s ease,
			transform 0.2s ease;
	}
	.rail-dot:hover .rail-pip {
		background: var(--ink-soft);
		transform: scale(1.25);
	}
	.rail-dot.is-active .rail-pip {
		height: 18px;
		background: var(--ink);
	}
	.rail-label {
		position: absolute;
		right: 20px;
		padding: 3px 9px;
		border-radius: 999px;
		border: 1px solid var(--hairline);
		background: var(--card);
		color: var(--ink);
		font-size: 11.5px;
		font-weight: 500;
		white-space: nowrap;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
		opacity: 0;
		transform: translateX(4px);
		pointer-events: none;
		transition:
			opacity 0.15s ease,
			transform 0.16s ease;
	}
	.rail-dot:hover .rail-label,
	.rail-dot:focus-visible .rail-label {
		opacity: 1;
		transform: translateX(0);
	}
	.rail-dot:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 999px;
	}

	/* ---- Full-viewport centered chapters (one section in view at a time) ---- */
	.chapter {
		min-height: 100svh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 84px 0 56px;
		box-sizing: border-box;
	}
	.chapter-last {
		justify-content: space-between;
		padding-bottom: 28px;
	}
	.chapter-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 24px;
	}

	/* ---- Hero ---- */
	.hero {
		align-items: center;
		gap: 22px;
	}
	/* True edge-to-edge full bleed: SVG inlet/outlet align with literal viewport edges at any width. */
	.hero-valve {
		width: 100vw;
		margin-inline: calc(50% - 50vw);
		margin-top: -12px;
		margin-bottom: clamp(-36px, -2.5vw, -8px);
		aspect-ratio: 3 / 1;
		min-height: 160px;
		position: relative;
	}
	.hero-valve.is-open {
		z-index: 12;
	}
	/* Quiet minimal label anchored at the top-right corner of the hero stage, clear of the glass valve. */
	.hero-valve-hud {
		position: absolute;
		top: 8px;
		right: max(18px, calc(50vw - 556px));
		z-index: 8;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}
	.hero-label-btn {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink-soft);
		font: inherit;
		font-size: 12.5px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
		cursor: pointer;
		transition:
			color 0.16s ease,
			background-color 0.16s ease;
	}
	.hero-label-btn:hover,
	.hero-label-btn:focus-visible,
	.hero-valve.is-open .hero-label-btn {
		color: var(--ink);
		background: var(--hover);
	}
	.hero-label-btn:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.hero-label-chevron {
		flex-shrink: 0;
		opacity: 0.5;
		transition:
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.16s ease;
	}
	.hero-valve.is-open .hero-label-chevron {
		opacity: 0.85;
		transform: rotate(180deg);
	}
	.hero-valve-actions {
		position: absolute;
		top: 100%;
		right: 0;
		margin-top: 6px;
		width: max-content;
		max-width: min(300px, calc(100vw - 28px));
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 9px 10px 10px 12px;
		border-radius: 13px;
		border: 1px solid var(--hairline);
		background: var(--card);
		color: var(--ink);
		box-shadow:
			0 10px 28px rgba(0, 0, 0, 0.1),
			0 2px 6px rgba(0, 0, 0, 0.05);
		opacity: 0;
		transform: translateY(-4px);
		pointer-events: none;
		transition:
			opacity 0.16s ease,
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.hero-valve-actions.visible,
	.hero-valve-actions:focus-within {
		opacity: 1;
		transform: translateY(0);
		pointer-events: auto;
	}
	.hero-detail-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.hero-detail-btns {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}
	.hero-valve-name {
		color: var(--ink);
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: -0.015em;
		white-space: nowrap;
	}
	.hero-valve-desc {
		margin: 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--ink-soft);
		max-width: 34ch;
		text-align: left;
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

	/* ---- Exclusive active section headers (only the focused chapter's header appears) ---- */
	.section {
		gap: 24px;
	}
	.section-head {
		display: flex;
		flex-direction: column;
		gap: 4px;
		opacity: 0;
		transform: translateY(10px);
		pointer-events: none;
		transition:
			opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.section-head.is-active {
		opacity: 1;
		transform: translateY(0);
		pointer-events: auto;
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
			transform: none;
			transition: opacity 0.12s ease;
		}
	}

	.grid {
		display: grid;
		column-gap: 22px;
		row-gap: 44px;
		align-items: start;
	}
	.grid-4 {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		column-gap: 24px;
	}
	.grid-3 {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.grid-2 {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.grid-shapes {
		max-width: 680px;
		margin-inline: auto;
		width: 100%;
		column-gap: 40px;
	}
	.grid-fill {
		align-items: stretch;
	}

	/* ---- Unified cardless Liquid Glass buttons showcase ---- */
	.buttons-stack {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 28px;
		width: 100%;
		overflow: visible;
	}
	.fb-row {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		overflow: visible;
	}
	.fb-row.is-open {
		z-index: 12;
	}
	.fb-stage {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 14px;
		padding: 18px 16px 10px;
		overflow: visible;
	}
	.row-caption {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.row-label-btn {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink-soft);
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 500;
		line-height: 1.2;
		cursor: pointer;
		transition:
			color 0.16s ease,
			background-color 0.16s ease;
	}
	.row-label-btn:hover,
	.row-label-btn:focus-visible,
	.fb-row.is-open .row-label-btn {
		color: var(--ink);
		background: var(--hover);
	}
	.row-label-btn:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.row-label-chevron {
		flex-shrink: 0;
		opacity: 0.5;
		transition:
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.16s ease;
	}
	.fb-row.is-open .row-label-chevron {
		opacity: 0.85;
		transform: rotate(180deg);
	}
	.row-hud-wrap {
		position: absolute;
		top: 100%;
		left: 50%;
		z-index: 16;
		padding-top: 6px;
		width: max-content;
		max-width: min(320px, calc(100vw - 28px));
		opacity: 0;
		transform: translate(-50%, -4px);
		pointer-events: none;
		transition:
			opacity 0.16s ease,
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.row-hud-wrap.visible,
	.row-hud-wrap:focus-within {
		opacity: 1;
		transform: translate(-50%, 0);
		pointer-events: auto;
	}
	.row-hud {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 9px 10px 10px 12px;
		border-radius: 13px;
		border: 1px solid var(--hairline);
		background: var(--card);
		color: var(--ink);
		box-shadow:
			0 10px 28px rgba(0, 0, 0, 0.1),
			0 2px 6px rgba(0, 0, 0, 0.05);
		text-align: left;
	}
	.row-detail-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.row-name {
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 600;
		color: var(--ink);
		white-space: nowrap;
	}
	.row-detail-desc {
		margin: 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--ink-soft);
		max-width: 36ch;
	}
	.row-actions {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.row-actions :global(.icon-action) {
		width: 26px;
		height: 26px;
	}

	.reveal-content {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* ---- Footer ---- */
	.footer {
		padding: 18px 4px 0;
		border-top: 1px solid var(--hairline);
		margin-top: 32px;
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

	@media (max-width: 1220px) {
		.chapter-rail {
			right: 8px;
		}
	}
	@media (max-width: 960px) {
		.grid-4 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.chapter-rail {
			display: none;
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
	@media (max-width: 760px), (pointer: coarse) {
		/* Native vertical touch scrolling over homepage showcase canvases without scroll trapping. */
		.chapter :global(canvas) {
			touch-action: pan-y !important;
		}
	}

	@media (max-width: 760px) {
		.page {
			padding: 0 14px;
		}
		.nav-dock {
			position: relative;
			top: 0;
			left: 0;
			transform: none;
			width: 100%;
			padding-top: 14px;
		}
		.chapter {
			min-height: auto;
			padding: 36px 0 44px;
		}
		.hero {
			padding: 16px 0 44px;
		}
		.hero-valve {
			margin-top: 0;
			margin-bottom: -4px;
		}
		.hero-valve-hud {
			top: 4px;
			right: 12px;
		}
		.hero-label-btn,
		.row-label-btn {
			min-height: 36px;
			padding: 6px 12px;
			font-size: 13px;
		}
		.hero-valve-actions :global(.icon-action),
		.row-actions :global(.icon-action) {
			width: 32px;
			height: 32px;
		}
		.row-hud-wrap {
			position: static;
			width: 100%;
			max-width: 100%;
			padding-top: 6px;
			transform: none;
			display: none;
			opacity: 1;
			pointer-events: auto;
		}
		.row-hud-wrap.visible,
		.row-hud-wrap:focus-within {
			display: block;
			transform: none;
		}
		.row-detail-desc {
			max-width: none;
			font-size: 12.5px;
		}
		.section-head {
			opacity: 1;
			transform: none;
			pointer-events: auto;
		}
		.grid {
			row-gap: 32px;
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
