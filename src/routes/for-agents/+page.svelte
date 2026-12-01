<!--
  "For Agents" hub — links the machine-readable agent docs that are
  prerendered from the registry (/llms.txt, /llms-full.txt, /SKILL.md).
-->
<script lang="ts">
	import { base } from '$app/paths';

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

<main class="agent-page">
	<nav class="agent-nav" aria-label="Breadcrumb">
		<a href="{base}/">← Demo</a>
		<a href="{base}/docs">Docs</a>
		<a href="https://github.com/tommyyzhao/svelte-fluid" rel="noreferrer" target="_blank">GitHub</a>
	</nav>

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
	<pre><code>curl -s https://svelte-fluid.dev/SKILL.md</code></pre>
</main>

<style>
	.agent-page {
		max-width: 760px;
		margin: 0 auto;
		padding: 40px 24px 80px;
		color: #e8e8e8;
		line-height: 1.65;
	}
	.agent-nav {
		display: flex;
		gap: 1.25rem;
		margin-bottom: 2rem;
		font-size: 0.875rem;
	}
	.agent-nav a {
		color: #9aa4b8;
		text-decoration: none;
	}
	.agent-nav a:hover {
		color: #e8e8e8;
	}
	h1 {
		margin: 0 0 0.4rem;
		font-size: 2rem;
		letter-spacing: -0.02em;
	}
	h2 {
		margin: 2rem 0 0.6rem;
		font-size: 1.2rem;
	}
	.subtitle {
		margin: 0 0 1.5rem;
		color: #9aa4b8;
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
		border: 1px solid #262c3d;
		border-radius: 0.5rem;
		background: #121621;
		text-decoration: none;
		color: inherit;
		transition: border-color 0.15s, background 0.15s;
	}
	.agent-resource:hover {
		border-color: #5b8af5;
		background: #171d2c;
	}
	.agent-resource-name {
		display: block;
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-weight: 600;
		color: #8cb4ff;
		margin-bottom: 0.25rem;
	}
	.agent-resource-desc {
		display: block;
		font-size: 0.9rem;
		color: #b4bdce;
		line-height: 1.5;
	}
	code {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.875em;
	}
	pre {
		padding: 0.9rem 1.1rem;
		border: 1px solid #262c3d;
		border-radius: 0.5rem;
		background: #121621;
		overflow-x: auto;
	}
</style>
