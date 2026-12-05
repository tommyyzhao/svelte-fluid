<script lang="ts">
	import { slide } from 'svelte/transition';
	import { base } from '$app/paths';
	import { MetaballButton } from '$lib/index.js';
	import type { MetaballTone } from '$lib/index.js';
	import CopyButton from './CopyButton.svelte';
	import IconAction from './IconAction.svelte';

	let {
		themeTone = 'light'
	}: {
		themeTone?: MetaballTone;
	} = $props();

	let showCode = $state(false);

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';

	const snippet = `${S_OPEN}
	import { MetaballButton } from 'svelte-fluid';
${S_CLOSE}

<MetaballButton look="glass" material="water" pinchOff={false}>Liquid Glass</MetaballButton>
<MetaballButton look="mercury" material="mercury" gravity>Chrome</MetaballButton>
<MetaballButton look="fluid" material="jelly" shape="squircle" gravity>Fluid Core</MetaballButton>
<MetaballButton look="gel" material="water" shape="circle" accent="#2484f5" gravity aria-label="Water">+</MetaballButton>
<MetaballButton look="gel" material="honey" shape="circle" accent="#e56822" gravity aria-label="Honey">+</MetaballButton>
<MetaballButton look="mercury" material="water" cursorMode="repel" shape="circle" aria-label="Repel">+</MetaballButton>`;
</script>

<div class="mb-lab">
	<div class="mb-lab-top">
		<h3>Liquid glass buttons that are actually Liquid</h3>
	</div>

	<div class="mb-stage">
		<div class="mb-item">
			<MetaballButton look="glass" material="water" shape="pill" tone={themeTone} pinchOff={false} size="md">
				Liquid Glass
			</MetaballButton>
		</div>

		<div class="mb-item">
			<MetaballButton look="mercury" material="mercury" shape="pill" tone={themeTone} gravity size="md">
				Chrome
			</MetaballButton>
		</div>

		<div class="mb-item">
			<MetaballButton look="fluid" material="jelly" shape="squircle" tone={themeTone} gravity size="md">
				Fluid Core
			</MetaballButton>
		</div>

		<div class="mb-item">
			<MetaballButton
				look="gel"
				material="water"
				shape="circle"
				accent="#2484f5"
				tone={themeTone}
				gravity
				size="md"
				aria-label="Water gel"
			>
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<path d="M8 2.8v10.4M2.8 8h10.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
				</svg>
			</MetaballButton>
		</div>

		<div class="mb-item">
			<MetaballButton
				look="gel"
				material="honey"
				shape="circle"
				accent="#e56822"
				tone={themeTone}
				gravity
				size="md"
				aria-label="Honey gel"
			>
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<path d="M8 2.8v10.4M2.8 8h10.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
				</svg>
			</MetaballButton>
		</div>

		<div class="mb-item">
			<MetaballButton
				look="mercury"
				material="water"
				cursorMode="repel"
				shape="circle"
				tone={themeTone}
				size="md"
				aria-label="Repel chrome"
			>
				<span class="mb-plus">+</span>
			</MetaballButton>
		</div>
	</div>

	<div class="mb-foot">
		<code class="mb-foot-tag">&lt;MetaballButton&gt;</code>
		<div class="mb-foot-actions">
			<IconAction
				icon="playground"
				label="Open MetaballButton in playground"
				href="{base}/playground?mode=buttons"
			/>
			<IconAction icon="docs" label="MetaballButton docs" href="{base}/docs/components#metaballbutton" />
			<IconAction
				icon="code"
				label={showCode ? 'Hide MetaballButton code' : 'View MetaballButton code'}
				active={showCode}
				expanded={showCode}
				onclick={() => (showCode = !showCode)}
			/>
		</div>
	</div>

	{#if showCode}
		<div class="mb-code" transition:slide={{ duration: 180 }}>
			<div class="mb-code-bar">
				<span>Svelte</span>
				<CopyButton text={snippet} label="Copy MetaballButton snippet" />
			</div>
			<pre><code>{snippet}</code></pre>
		</div>
	{/if}
</div>

<style>
	.mb-lab {
		margin-top: 1.15rem;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.14));
		border-radius: 14px;
		background: var(--card, rgba(248, 244, 236, 0.85));
		overflow: visible;
	}

	.mb-lab-top {
		padding: 0.9rem 1.2rem;
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
		border-radius: 13px 13px 0 0;
	}

	.mb-lab-top h3 {
		margin: 0;
		font-size: 0.98rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}

	.mb-stage {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 28px 34px;
		padding: 46px 28px;
		overflow: visible;
		background-color: var(--paper, #f4ede0);
		background-image:
			radial-gradient(ellipse 52% 85% at 18% 30%, color-mix(in srgb, var(--accent, #8c2a1d) 14%, transparent), transparent 72%),
			radial-gradient(ellipse 48% 80% at 82% 72%, rgba(28, 128, 168, 0.13), transparent 70%),
			linear-gradient(var(--hairline, rgba(26, 24, 20, 0.11)) 1px, transparent 1px),
			linear-gradient(90deg, var(--hairline, rgba(26, 24, 20, 0.11)) 1px, transparent 1px);
		background-size: 100% 100%, 100% 100%, 24px 24px, 24px 24px;
	}

	.mb-item {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		overflow: visible;
	}

	.mb-item:hover,
	.mb-item:focus-within {
		z-index: 4;
	}

	.mb-plus {
		font-size: 1.55rem;
		font-weight: 500;
		line-height: 1;
	}

	.mb-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 12px 16px;
		border-top: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		font-size: 12.5px;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
		border-radius: 0 0 13px 13px;
	}

	.mb-foot-tag {
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 12px;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
	}

	.mb-foot-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.mb-code {
		border-top: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
		background: var(--code-bg, rgba(26, 24, 20, 0.04));
		border-radius: 0 0 13px 13px;
		overflow: hidden;
	}

	.mb-code-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 6px 10px 6px 16px;
		background: var(--card, #ebe3d2);
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 10.5px;
		font-weight: 500;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
	}

	.mb-code pre {
		margin: 0;
		padding: 12px 16px;
		overflow-x: auto;
		tab-size: 2;
		-moz-tab-size: 2;
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 11.5px;
		line-height: 1.55;
		color: var(--ink, #1a1814);
	}
</style>
