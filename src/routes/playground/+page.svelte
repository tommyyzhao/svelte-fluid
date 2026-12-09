<script lang="ts">
	import Playground from '../components/Playground.svelte';
	import SiteNav from '../components/SiteNav.svelte';
	import SeoHead from '../components/SeoHead.svelte';
	import { SITE_URL, breadcrumbGraph } from '../components/seo.js';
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
	} from '../components/themes.js';

	let themeId = $state<DemoThemeId>(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));
	const themeTone = $derived<'light' | 'dark'>(theme.group === 'Light' ? 'light' : 'dark');
	const paperColor = $derived(hexToRgb255(theme.paper));
	const cardColor = $derived(hexToRgb255(theme.card));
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
</script>

<SeoHead
	title="Playground — svelte-fluid"
	description="Interactive WebGL fluid simulation playground for Svelte 5: tune Navier-Stokes physics, flow scenes, reveal, sticky text, distortion, and metaball buttons."
	markdownHref="/SKILL.md"
	jsonLd={[
		{
			'@type': 'WebApplication',
			name: 'svelte-fluid Playground',
			url: `${SITE_URL}/playground`,
			applicationCategory: 'DeveloperApplication',
			operatingSystem: 'Any',
			browserRequirements: 'WebGL2 or WebGL1 with half-float textures'
		},
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Playground', path: '/playground' }
		])
	]}
/>

<div class="pg-shell" style={themeStyle(theme)}>
	<main class="pg-page">
		<SiteNav {theme} {themeId} active="playground" onSelectTheme={handleSelectTheme} />

		<Playground
			standalone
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
	</main>
</div>

<style>
	.pg-shell {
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
		min-height: 100vh;
		background: var(--paper);
		color: var(--ink);
		font-family: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
	}
	.pg-page {
		position: relative;
		min-height: 100vh;
		padding: 18px 24px 64px;
		max-width: 1160px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.footer {
		margin-top: auto;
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

	@media (max-width: 680px) {
		.pg-page {
			padding: 16px 14px 48px;
			gap: 24px;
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
