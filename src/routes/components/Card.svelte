<!--
  Demo-site showcase card: fluid canvas + minimalist caption bar with
  liquid-glass FluidButton actions and cleanly formatted expandable code blocks
  (proper flex header row + SVG CopyButton icon + tab-size: 2).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import type { Snippet } from 'svelte';
	import { FluidButton } from '$lib/index.js';
	import CopyButton from './CopyButton.svelte';

	let {
		title,
		blurb,
		snippet,
		fullSnippet,
		height = 280,
		deferMount = true,
		onCustomize,
		children
	}: {
		title: string;
		blurb?: string;
		snippet?: string;
		/** Optional full recreate-from-scratch code shown alongside the quick snippet. */
		fullSnippet?: string;
		/** Canvas height in px. */
		height?: number;
		/**
		 * Mount the fluid simulation once when the card nears the viewport, then keep it
		 * mounted so `<Fluid autoPause>` pauses off-screen at 0% GPU without WebGL context
		 * teardown/recompilation churn on scroll.
		 */
		deferMount?: boolean;
		onCustomize?: () => void;
		children: Snippet;
	} = $props();

	let showCode = $state(false);
	let stageEl = $state<HTMLDivElement | undefined>(undefined);
	let mounted = $state(false);

	onMount(() => {
		if (!deferMount || !stageEl || typeof IntersectionObserver === 'undefined') {
			mounted = true;
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					mounted = true;
					io.disconnect();
				}
			},
			{ rootMargin: '260px 0px' }
		);
		io.observe(stageEl);
		return () => io.disconnect();
	});
</script>

<figure class="card">
	<div bind:this={stageEl} class="card-fluid" style:height={`${height}px`}>
		{#if !deferMount || mounted}
			{@render children()}
		{/if}
	</div>
	<figcaption>
		<div class="caption-row">
			<div class="caption-text">
				<span class="card-name">{title}</span>
				{#if blurb}
					<span class="card-blurb">{blurb}</span>
				{/if}
			</div>
			{#if onCustomize || snippet}
				<div class="card-actions">
					{#if onCustomize}
						<FluidButton
							variant="secondary"
							shape="pill"
							size="xs"
							motion="hover"
							onclick={onCustomize}
							aria-label="Open {title} in playground"
							title="Open in playground"
						>
							Playground
						</FluidButton>
					{/if}
					{#if snippet}
						<FluidButton
							variant={showCode ? 'paper' : 'subtle'}
							shape="pill"
							size="xs"
							motion="hover"
							active={showCode}
							onclick={() => (showCode = !showCode)}
							aria-expanded={showCode}
							aria-label={showCode ? 'Hide code' : 'View code'}
						>
							{showCode ? 'Hide code' : 'Code'}
						</FluidButton>
					{/if}
				</div>
			{/if}
		</div>

		{#if snippet && showCode}
			<div class="snippet-block" transition:slide={{ duration: 180 }}>
				<div class="snippet-bar">
					<span class="snippet-label">{fullSnippet ? 'Use the preset' : 'Svelte'}</span>
					<CopyButton text={snippet} label="Copy {title} snippet" />
				</div>
				<pre><code>{snippet}</code></pre>
			</div>

			{#if fullSnippet}
				<div class="snippet-block" transition:slide={{ duration: 180 }}>
					<div class="snippet-bar">
						<span class="snippet-label">From scratch with &lt;Fluid&gt;</span>
						<CopyButton text={fullSnippet} label="Copy full {title} recipe" />
					</div>
					<pre><code>{fullSnippet}</code></pre>
				</div>
			{/if}
		{/if}
	</figcaption>
</figure>

<style>
	.card {
		position: relative;
		margin: 0;
		background: var(--card, #ebe3d2);
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		border-radius: 14px;
		overflow: hidden;
		min-width: 0;
		box-shadow: 0 1px 3px rgba(26, 24, 20, 0.04);
		transition: border-color 0.2s ease, box-shadow 0.2s ease;
	}
	.card:hover {
		border-color: var(--rule, rgba(26, 24, 20, 0.18));
		box-shadow: 0 6px 20px rgba(26, 24, 20, 0.06);
	}
	.card-fluid {
		position: relative;
		width: 100%;
		display: block;
		background: var(--card, #ebe3d2);
	}
	figcaption {
		border-top: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		font-size: 13px;
	}
	.caption-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px 14px;
		padding: 12px 14px 12px 16px;
		flex-wrap: wrap;
	}
	.caption-text {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 4px 10px;
		flex: 1 1 14ch;
		min-width: 0;
	}
	.card-name {
		color: var(--ink, #1a1814);
		font-weight: 600;
		font-size: 13.5px;
		letter-spacing: -0.015em;
		white-space: nowrap;
	}
	.card-blurb {
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
		font-size: 12.5px;
		line-height: 1.4;
		min-width: 0;
	}
	.card-actions {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-shrink: 0;
		margin-left: auto;
	}
	.snippet-block {
		border-top: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		background: var(--code-bg, rgba(26, 24, 20, 0.04));
	}
	.snippet-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 6px 10px 6px 16px;
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.08));
		background: var(--card, #ebe3d2);
	}
	.snippet-label {
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 10.5px;
		font-weight: 500;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
	}
	pre {
		margin: 0;
		padding: 12px 16px;
		max-width: 100%;
		max-height: 320px;
		box-sizing: border-box;
		overflow: auto;
		tab-size: 2;
		-moz-tab-size: 2;
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 11.5px;
		line-height: 1.55;
		color: var(--ink, #1a1814);
	}
	pre code {
		display: block;
		width: max-content;
		min-width: 100%;
	}

	@media (max-width: 600px) {
		.card-fluid {
			height: 210px !important;
		}
		pre {
			max-height: 260px;
			font-size: 11px;
		}
	}
</style>
