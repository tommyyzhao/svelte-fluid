<!--
  Registry-driven reference block for a single preset on /docs/presets.
  Clean native actions and flex header bars with SVG CopyButton icons.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { slide } from 'svelte/transition';
	import { PRESET_BY_ID } from '$lib/presets/registry.js';
	import { presetUsageSnippet, presetScaffoldSnippet } from './presetSnippet.js';
	import CopyButton from './CopyButton.svelte';

	let { id }: { id: string } = $props();

	const def = $derived(PRESET_BY_ID[id]);
	const usage = $derived(presetUsageSnippet(id));
	const scaffold = $derived(presetScaffoldSnippet(id));

	let showCode = $state(false);

	type Row = { key: string; value: string };

	function cell(key: string, value: unknown): string {
		if (value === null || value === undefined) return '—';
		if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string')
			return String(value);
		if (key === 'backColor' || key === 'obstructionColor') {
			const c = value as { r: number; g: number; b: number };
			return `{ r: ${c.r}, g: ${c.g}, b: ${c.b} }`;
		}
		if (key === 'containerShape') return (value as { type: string }).type;
		if (key === 'flow') return 'FlowConfig — see code';
		if (Array.isArray(value)) {
			const noun = key === 'presetSplats' ? 'splat' : key === 'obstructions' ? 'obstruction' : 'item';
			return `${value.length} ${noun}${value.length === 1 ? '' : 's'}`;
		}
		return 'see code';
	}

	const rows = $derived<Row[]>(
		Object.entries(def.config)
			.filter(([, v]) => v !== undefined)
			.map(([key, value]) => ({ key, value: cell(key, value) }))
	);
</script>

<div class="preset-ref">
	<div class="preset-ref-actions">
		<a class="ref-btn" href="{base}/?preset={id}#playground">
			Open in Playground →
		</a>
		<button
			type="button"
			class="ref-btn"
			class:is-active={showCode}
			aria-expanded={showCode}
			onclick={() => (showCode = !showCode)}
		>
			{showCode ? 'Hide code' : 'Show code'}
		</button>
	</div>

	{#if showCode}
		<div class="preset-ref-code" transition:slide={{ duration: 160 }}>
			<div class="code-card">
				<div class="code-head">
					<span>Use the preset</span>
					<CopyButton text={usage} label="Copy {id} usage" />
				</div>
				<pre><code>{usage}</code></pre>
			</div>

			<div class="code-card">
				<div class="code-head">
					<span>From scratch with &lt;Fluid&gt;</span>
					<CopyButton text={scaffold} label="Copy full {id} recipe" />
				</div>
				<pre><code>{scaffold}</code></pre>
			</div>
		</div>
	{/if}

	<table class="preset-ref-table">
		<thead>
			<tr><th>Prop</th><th>Value</th></tr>
		</thead>
		<tbody>
			{#each rows as row (row.key)}
				<tr><td><code>{row.key}</code></td><td>{row.value}</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.preset-ref {
		margin: 1rem 0 2rem;
	}
	.preset-ref-actions {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}
	.ref-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 32px;
		padding: 0 13px;
		border-radius: 999px;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		background: var(--card, #ebe3d2);
		color: var(--ink, #1a1814);
		font: 500 12.5px/1 inherit;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}
	.ref-btn:hover {
		background: var(--hover, rgba(26, 24, 20, 0.045));
		border-color: var(--rule, rgba(26, 24, 20, 0.18));
	}
	.ref-btn.is-active {
		background: var(--ink, #1a1814);
		border-color: var(--ink, #1a1814);
		color: var(--paper, #f4ede0);
	}
	.ref-btn:focus-visible {
		outline: 2px solid var(--accent, #8c2a1d);
		outline-offset: 2px;
	}
	.preset-ref-code {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-bottom: 16px;
	}
	.code-card {
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		border-radius: 12px;
		overflow: hidden;
		background: var(--code-bg, rgba(26, 24, 20, 0.04));
	}
	.code-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 6px 10px 6px 14px;
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		background: var(--card, #ebe3d2);
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 10.5px;
		font-weight: 500;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
	}
	.code-card pre {
		margin: 0 !important;
		border: 0 !important;
		border-radius: 0 !important;
		padding: 12px 14px !important;
		background: transparent !important;
	}
	.preset-ref-table {
		width: 100%;
	}
</style>
