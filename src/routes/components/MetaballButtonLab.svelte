<!--
  Cardless MetaballButton showcase row for the unified Liquid Glass buttons
  chapter. Zero duplicate heading, zero bordered card chrome, unified SVG plus
  icons, and code trigger wired to the pinnable `CodePopupLayer`.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { MetaballButton } from '$lib/index.js';
	import type { MetaballTone } from '$lib/index.js';
	import IconAction from './IconAction.svelte';
	import { codePopups } from './codePopups.svelte.js';

	let {
		themeTone = 'light'
	}: {
		themeTone?: MetaballTone;
	} = $props();

	let hovered = $state(false);
	let hudEl = $state<HTMLDivElement | undefined>(undefined);
	const codeOpen = $derived(codePopups.isOpen('MetaballButton'));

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

	function openCode() {
		codePopups.open({
			id: 'MetaballButton',
			title: 'MetaballButton',
			snippet,
			playgroundHref: `${base}/playground?mode=buttons`,
			anchorRect: hudEl?.getBoundingClientRect()
		});
	}
</script>

<div
	class="mb-row"
	role="presentation"
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => (hovered = false)}
>
	<div class="mb-stage">
		<MetaballButton look="glass" material="water" shape="pill" tone={themeTone} pinchOff={false} size="md">
			Liquid Glass
		</MetaballButton>
		<MetaballButton look="mercury" material="mercury" shape="pill" tone={themeTone} gravity size="md">
			Chrome
		</MetaballButton>
		<MetaballButton look="fluid" material="jelly" shape="squircle" tone={themeTone} gravity size="md">
			Fluid Core
		</MetaballButton>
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
			<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
				<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
			</svg>
		</MetaballButton>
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
			<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
				<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
			</svg>
		</MetaballButton>
		<MetaballButton
			look="mercury"
			material="water"
			cursorMode="repel"
			shape="circle"
			tone={themeTone}
			size="md"
			aria-label="Repel chrome"
		>
			<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
				<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
			</svg>
		</MetaballButton>
	</div>

	<div bind:this={hudEl} class="row-hud-wrap" class:visible={hovered || codeOpen}>
		<div class="row-hud">
			<span class="row-name">&lt;MetaballButton&gt;</span>
			<div class="row-actions">
				<IconAction
					icon="playground"
					label="Open MetaballButton in playground"
					href="{base}/playground?mode=buttons"
				/>
				<IconAction icon="docs" label="MetaballButton docs" href="{base}/docs/components#metaballbutton" />
				<span data-code-trigger>
					<IconAction
						icon="code"
						label={codeOpen ? 'Close MetaballButton code' : 'View MetaballButton code'}
						active={codeOpen}
						expanded={codeOpen}
						onclick={openCode}
					/>
				</span>
			</div>
		</div>
	</div>
</div>

<style>
	.mb-row {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		overflow: visible;
	}
	.mb-stage {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 14px;
		padding: 18px 16px;
		overflow: visible;
	}
	.row-hud-wrap {
		padding-top: 4px;
		opacity: 0;
		transform: translateY(-4px);
		pointer-events: none;
		transition:
			opacity 0.16s ease,
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.row-hud-wrap.visible,
	.row-hud-wrap:focus-within {
		opacity: 1;
		transform: translateY(0);
		pointer-events: auto;
	}
	.row-hud {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 4px 5px 4px 12px;
		border-radius: 999px;
		border: 1px solid var(--hairline, rgba(17, 19, 24, 0.1));
		background: var(--card, #ffffff);
		color: var(--ink, #111318);
		box-shadow:
			0 6px 20px rgba(0, 0, 0, 0.08),
			0 1px 3px rgba(0, 0, 0, 0.05);
	}
	.row-name {
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 12px;
		font-weight: 500;
		color: var(--ink, #111318);
		white-space: nowrap;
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

	@media (prefers-reduced-motion: reduce) {
		.row-hud-wrap {
			transform: none;
			transition: opacity 0.12s ease;
		}
	}
</style>
