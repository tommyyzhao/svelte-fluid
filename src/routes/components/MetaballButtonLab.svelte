<!--
  Cardless MetaballButton showcase row for the unified Liquid Glass buttons
  chapter. Quiet minimal label always visible below the stage; hovering
  (desktop) or tapping the label reveals description + Playground/Docs/Code.
-->
<script lang="ts">
	import { onMount } from 'svelte';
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

	let rowEl = $state<HTMLDivElement | undefined>(undefined);
	let hovered = $state(false);
	let expanded = $state(false);
	let hudEl = $state<HTMLDivElement | undefined>(undefined);
	const codeOpen = $derived(codePopups.isOpen('MetaballButton'));
	const detailVisible = $derived(hovered || expanded || codeOpen);

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';

	const description =
		'Cursor-merging liquid-glass, mercury, and gel metaballs with surface tension, gravity, and fluid cores.';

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

	onMount(() => {
		const onOutside = (e: PointerEvent) => {
			if (!expanded) return;
			const target = e.target as Node | null;
			if (target && rowEl?.contains(target)) return;
			expanded = false;
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && expanded) expanded = false;
		};
		window.addEventListener('pointerdown', onOutside, true);
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('pointerdown', onOutside, true);
			window.removeEventListener('keydown', onKey);
		};
	});
</script>

<div
	bind:this={rowEl}
	class="mb-row"
	class:is-open={detailVisible}
	role="presentation"
	onpointerenter={(e) => {
		if (e.pointerType !== 'touch') hovered = true;
	}}
	onpointerleave={(e) => {
		if (e.pointerType !== 'touch') hovered = false;
	}}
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

	<div class="row-caption">
		<button
			type="button"
			class="row-label-btn"
			aria-expanded={detailVisible}
			aria-label="MetaballButton details"
			onclick={() => (expanded = !expanded)}
		>
			<span class="row-label-text">&lt;MetaballButton&gt;</span>
			<svg class="row-label-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
				<path d="M3 4.75L6 7.75L9 4.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</button>

		<div bind:this={hudEl} class="row-detail-wrap" class:visible={detailVisible}>
			<div class="row-detail">
				<div class="row-detail-head">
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
				<p class="row-detail-desc">{description}</p>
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
	.mb-row.is-open {
		z-index: 12;
	}
	.mb-stage {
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
		color: var(--ink-soft, rgba(17, 19, 24, 0.62));
		font-family: var(--mono, ui-monospace, monospace);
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
	.mb-row.is-open .row-label-btn {
		color: var(--ink, #111318);
		background: var(--hover, rgba(17, 19, 24, 0.045));
	}
	.row-label-btn:focus-visible {
		outline: 2px solid var(--accent, #175cd3);
		outline-offset: 2px;
	}
	.row-label-chevron {
		flex-shrink: 0;
		opacity: 0.5;
		transition:
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.16s ease;
	}
	.mb-row.is-open .row-label-chevron {
		opacity: 0.85;
		transform: rotate(180deg);
	}
	.row-detail-wrap {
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
	.row-detail-wrap.visible,
	.row-detail-wrap:focus-within {
		opacity: 1;
		transform: translate(-50%, 0);
		pointer-events: auto;
	}
	.row-detail {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 9px 10px 10px 12px;
		border-radius: 13px;
		border: 1px solid var(--hairline, rgba(17, 19, 24, 0.1));
		background: var(--card, #ffffff);
		color: var(--ink, #111318);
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
		font-family: var(--mono, ui-monospace, monospace);
		font-size: 12px;
		font-weight: 600;
		color: var(--ink, #111318);
		white-space: nowrap;
	}
	.row-detail-desc {
		margin: 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--ink-soft, rgba(17, 19, 24, 0.68));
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

	@media (prefers-reduced-motion: reduce) {
		.row-detail-wrap {
			transform: translate(-50%, 0);
			transition: opacity 0.12s ease;
		}
		.row-label-chevron {
			transition: none;
		}
	}

	@media (max-width: 760px) {
		.row-label-btn {
			min-height: 36px;
			padding: 6px 12px;
			font-size: 12.5px;
		}
		.row-detail-wrap {
			position: static;
			width: 100%;
			max-width: 100%;
			padding-top: 6px;
			transform: none;
			display: none;
			opacity: 1;
			pointer-events: auto;
		}
		.row-detail-wrap.visible,
		.row-detail-wrap:focus-within {
			display: block;
			transform: none;
		}
		.row-detail {
			padding: 11px 12px 12px 14px;
		}
		.row-detail-desc {
			max-width: none;
			font-size: 12.5px;
		}
		.row-actions :global(.icon-action) {
			width: 32px;
			height: 32px;
		}
	}
</style>
