<!--
  "For Agents" hub — links the machine-readable agent docs prerendered from
  the registry (/llms.txt, /llms-full.txt, /SKILL.md). Styled with the unified
  Paper Glass palette and shared SiteNav.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import SiteNav from '../components/SiteNav.svelte';
	import CopyButton from '../components/CopyButton.svelte';
	import {
		DEFAULT_THEME_ID,
		THEME_STORAGE_KEY,
		THEMES,
		themeById,
		themeStyle
	} from '../components/themes.js';

	let themeId = $state(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));

	$effect(() => {
		if (typeof window === 'undefined') return;
		const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
		if (saved && THEMES.some((t) => t.id === saved) && saved !== themeId) {
			themeId = saved;
		}
	});

	function selectTheme(next: string) {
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

	const curlCmd = 'curl -s https://svelte-fluid.dev/SKILL.md';

	const resources = [
		{
			href: `${base}/llms.txt`,
			name: 'llms.txt',
			desc: 'Concise index (llmstxt.org convention): summary, doc links, and the full preset list.'
		},
		{
			href: `${base}/SKILL.md`,
			name: 'SKILL.md',
			desc: 'The agent skill file: engine mental model, components, config groups, imperative API, presets, and gotchas — enough to use the library correctly in one read.'
		},
		{
			href: `${base}/llms-full.txt`,
			name: 'llms-full.txt',
			desc: 'Everything in SKILL.md plus the full forkable <Fluid> recipe for all 14 presets, inlined.'
		}
	];
</script>

<svelte:head>
	<title>For Agents — svelte-fluid</title>
	<meta
		name="description"
		content="Machine-readable docs for AI coding agents: llms.txt, llms-full.txt, and a SKILL.md that teaches the svelte-fluid API and engine model."
	/>
</svelte:head>

<div class="agent-shell" style={themeStyle(theme)}>
	<div class="nav-wrap">
		<SiteNav {theme} {themeId} active="for-agents" onSelectTheme={selectTheme} />
	</div>

	<main class="agent-page">
		<h1>For Agents</h1>
		<p class="subtitle">Machine-readable docs for AI coding agents.</p>

		<p>
			These plain-text files teach an agent how svelte-fluid works — the engine mental model, the
			component and config surface, the imperative API, and every preset — so it can write correct
			code in one read. They are generated from the same preset registry the components render, so
			they never drift from the library.
		</p>

		<div class="agent-resources">
			{#each resources as r (r.name)}
				<a class="agent-resource" href={r.href}>
					<span class="agent-resource-name">{r.name} →</span>
					<span class="agent-resource-desc">{r.desc}</span>
				</a>
			{/each}
		</div>

		<h2>Point your agent at it</h2>
		<p>
			Drop the <code>llms.txt</code> URL (or the raw <code>SKILL.md</code>) into your agent's context,
			or fetch it directly:
		</p>
		<div class="curl-box">
			<pre><code>{curlCmd}</code></pre>
			<CopyButton text={curlCmd} label="Copy curl command" />
		</div>
	</main>
</div>

<style>
	.agent-shell {
		--paper: #f4ede0;
		--card: #ebe3d2;
		--surface: rgba(235, 227, 210, 0.72);
		--code-bg: rgba(26, 24, 20, 0.045);
		--ink: #1a1814;
		--ink-soft: rgba(26, 24, 20, 0.64);
		--hairline: rgba(26, 24, 20, 0.11);
		--rule: rgba(26, 24, 20, 0.18);
		--hover: rgba(26, 24, 20, 0.05);
		--accent: #8c2a1d;
		--mono: 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace;
		min-height: 100vh;
		padding: 20px 24px 80px;
		background: var(--paper);
		color: var(--ink);
		font-family: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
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
		transition: border-color 0.15s ease, transform 0.15s ease;
	}
	.agent-resource:hover {
		border-color: var(--accent);
		transform: translateY(-1px);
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
</style>
