<!--
  "For Agents" hub — links the three-tier machine-readable agent docs
  (/llms.txt, /SKILL.md, per-route /docs/*.md mirrors, /llms-full.txt) and
  local package/skill install paths.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import SiteNav from '../components/SiteNav.svelte';
	import CopyButton from '../components/CopyButton.svelte';
	import SeoHead from '../components/SeoHead.svelte';
	import { breadcrumbGraph, techArticleNode } from '../components/seo.js';
	import {
		DEFAULT_THEME_ID,
		THEME_STORAGE_KEY,
		resolveStoredThemeId,
		themeById,
		themeStyle,
		type DemoThemeId
	} from '../components/themes.js';

	let themeId = $state<DemoThemeId>(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));

	$effect(() => {
		if (typeof window === 'undefined') return;
		const saved = resolveStoredThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
		if (saved !== themeId) {
			themeId = saved;
		}
	});

	function selectTheme(next: DemoThemeId) {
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

	const skillInstallCmd = 'npx skills add tommyyzhao/svelte-fluid';
	const curlCmd = 'curl -s https://svelte-fluid.dev/SKILL.md';

	const resources = [
		{
			href: `${base}/llms.txt`,
			name: 'llms.txt',
			desc: 'Index (llmstxt.org): task-to-component routing table, Markdown mirror links, all 15 components and 14 presets.'
		},
		{
			href: `${base}/SKILL.md`,
			name: 'SKILL.md',
			desc: 'Compact Agent Skill (<= 18 KB with YAML frontmatter): engine mental model, Svelte 5 recipes, gotchas and topic links. Also ships inside node_modules/svelte-fluid/SKILL.md.'
		},
		{
			href: `${base}/llms-full.txt`,
			name: 'llms-full.txt',
			desc: 'Single-file exhaustive reference for RAG indexers: every prop table, structured type, flow physics note and forkable preset recipe.'
		}
	];

	const mirrors = [
		{ href: `${base}/docs/components.md`, name: '/docs/components.md', desc: 'All 15 components, own props and accessibility limits' },
		{ href: `${base}/docs/configuration.md`, name: '/docs/configuration.md', desc: 'Complete FluidConfig prop table (90+ props)' },
		{ href: `${base}/docs/shapes.md`, name: '/docs/shapes.md', desc: 'ContainerShape, Obstruction and StickyMask' },
		{ href: `${base}/docs/presets.md`, name: '/docs/presets.md', desc: 'All 14 presets with forkable <Fluid> recipes' },
		{ href: `${base}/docs/api.md`, name: '/docs/api.md', desc: 'FluidHandle, FluidEngine, FlowConfig and structured types' },
		{ href: `${base}/docs/recipes/splash-cursor.md`, name: '/docs/recipes/splash-cursor.md', desc: 'Splash cursor overlay recipe' },
		{ href: `${base}/docs/recipes/fluid-background.md`, name: '/docs/recipes/fluid-background.md', desc: 'Interactive page background with DOM exclusions' },
		{ href: `${base}/docs/recipes/liquid-glass-buttons.md`, name: '/docs/recipes/liquid-glass-buttons.md', desc: 'FluidButton and MetaballButton patterns' },
		{ href: `${base}/docs/recipes/image-distortion-reveal.md`, name: '/docs/recipes/image-distortion-reveal.md', desc: 'FluidDistortion fields and FluidReveal covers' }
	];
</script>

<SeoHead
	title="For Agents — svelte-fluid"
	description="Machine-readable docs for AI coding agents: llms.txt, compact SKILL.md, per-route Markdown mirrors, bundled package skill, and llms-full.txt."
	markdownHref="/llms.txt"
	jsonLd={[
		techArticleNode({
			headline: 'For Agents — svelte-fluid',
			description:
				'Machine-readable docs for AI coding agents: llms.txt, compact SKILL.md, per-route Markdown mirrors, and llms-full.txt.',
			path: '/for-agents'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'For Agents', path: '/for-agents' }
		])
	]}
/>

<div class="agent-shell" style={themeStyle(theme)}>
	<div class="nav-wrap">
		<SiteNav {theme} {themeId} active="for-agents" onSelectTheme={selectTheme} />
	</div>

	<main class="agent-page">
		<h1>For Agents</h1>
		<p class="subtitle">
			Plain-text documentation for AI coding agents. Every HTML docs page also advertises its Markdown twin via
			<code>&lt;link rel="alternate" type="text/markdown"&gt;</code>.
		</p>

		<div class="agent-resources">
			{#each resources as r (r.name)}
				<a class="agent-resource" href={r.href}>
					<span class="agent-resource-name">{r.name} →</span>
					<span class="agent-resource-desc">{r.desc}</span>
				</a>
			{/each}
		</div>

		<h2>Install Agent Skill</h2>
		<p>
			Installs <code>skills/svelte-fluid/SKILL.md</code> into your coding agent. When <code>svelte-fluid</code> is
			already installed, agents can also read <code>node_modules/svelte-fluid/SKILL.md</code> and
			<code>node_modules/svelte-fluid/llms.txt</code> directly with no network fetch.
		</p>
		<div class="curl-box">
			<pre><code>{skillInstallCmd}</code></pre>
			<CopyButton text={skillInstallCmd} label="Copy skills install command" />
		</div>

		<h2>Fetch over HTTP</h2>
		<div class="curl-box">
			<pre><code>{curlCmd}</code></pre>
			<CopyButton text={curlCmd} label="Copy curl command" />
		</div>

		<h2>Per-topic Markdown mirrors</h2>
		<p>Fetch a single topic instead of loading the entire reference into context.</p>
		<ul class="mirror-list">
			{#each mirrors as m (m.name)}
				<li>
					<a href={m.href}><code>{m.name}</code></a>
					<span>— {m.desc}</span>
				</li>
			{/each}
		</ul>
	</main>
</div>

<style>
	.agent-shell {
		--paper: #f7f8fa;
		--card: #ffffff;
		--surface: rgba(255, 255, 255, 0.88);
		--code-bg: rgba(17, 19, 24, 0.04);
		--ink: #111318;
		--ink-soft: rgba(17, 19, 24, 0.64);
		--hairline: rgba(17, 19, 24, 0.1);
		--rule: rgba(17, 19, 24, 0.18);
		--hover: rgba(17, 19, 24, 0.05);
		--accent: #175cd3;
		--mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		min-height: 100vh;
		padding: 20px 24px 80px;
		background: var(--paper);
		color: var(--ink);
		font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}
	.nav-wrap {
		max-width: 1160px;
		margin: 0 auto 36px;
		display: flex;
		justify-content: center;
	}
	.agent-page {
		max-width: 740px;
		margin: 0 auto;
		line-height: 1.65;
	}
	h1 {
		margin: 0 0 6px;
		font-size: 2rem;
		font-weight: 600;
		letter-spacing: -0.03em;
	}
	h2 {
		margin: 2.2rem 0 0.6rem;
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	p {
		color: var(--ink-soft);
		font-size: 0.94rem;
	}
	.subtitle {
		margin: 0 0 1.4rem;
		font-size: 1rem;
		color: var(--ink-soft);
	}
	.agent-resources {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin: 1.5rem 0;
	}
	.agent-resource {
		display: block;
		padding: 1rem 1.2rem;
		border: 1px solid var(--hairline);
		border-radius: 12px;
		background: var(--card);
		text-decoration: none;
		color: inherit;
		transition: border-color 0.15s ease;
	}
	.agent-resource:hover {
		border-color: var(--accent);
	}
	.agent-resource-name {
		display: block;
		font-family: var(--mono);
		font-weight: 600;
		color: var(--accent);
		margin-bottom: 0.25rem;
	}
	.agent-resource-desc {
		display: block;
		font-size: 0.88rem;
		color: var(--ink-soft);
		line-height: 1.5;
	}
	code {
		font-family: var(--mono);
		font-size: 0.85em;
		color: var(--ink);
	}
	.curl-box {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 10px 8px 16px;
		border: 1px solid var(--hairline);
		border-radius: 12px;
		background: var(--card);
	}
	.curl-box pre {
		margin: 0;
		padding: 4px 0;
		overflow-x: auto;
	}
	.mirror-list {
		list-style: none;
		padding: 0;
		margin: 0.8rem 0 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.mirror-list li {
		font-size: 0.9rem;
		color: var(--ink-soft);
	}
	.mirror-list a {
		color: var(--accent);
		text-decoration: none;
	}
	.mirror-list a:hover {
		text-decoration: underline;
	}
</style>
