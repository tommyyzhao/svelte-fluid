<!--
  Cardless fluid showcase stage for the homepage.

  - Zero card background or border around the fluid: shapes sit directly over
    `<FluidBackground>` (either via transparent-exterior cutout with optional
    `excludePath`, or as a clean frameless viewport).
  - Always displays a quiet, borderless minimal preset label beneath the stage
    so every preset is immediately identifiable on both desktop and mobile.
  - Hovering (desktop mouse/pen) or tapping/clicking the label reveals a rich
    detail panel with the preset's description, Playground link, and Code
    button (which opens the pinnable `CodePopupLayer`).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import IconAction from './IconAction.svelte';
	import { codePopups } from './codePopups.svelte.js';

	let {
		id,
		title,
		description,
		snippet,
		fullSnippet,
		height = 280,
		aspectRatio,
		shape = 'viewport',
		excludePath,
		excludeViewBox,
		deferMount = true,
		playgroundHref,
		onCustomize,
		children
	}: {
		/** Stable id for the floating code popup window (defaults to title). */
		id?: string;
		title: string;
		/** Detailed description shown on hover (desktop) or click/tap (mobile & desktop). */
		description?: string;
		snippet?: string;
		/** Optional full recreate-from-scratch code shown in the second tab of the code window. */
		fullSnippet?: string;
		/** Stage height in px (ignored when `aspectRatio` is provided). */
		height?: number;
		/** Optional CSS aspect-ratio (e.g. `'1 / 1'` for round/square vessels). */
		aspectRatio?: string;
		/**
		 * - `'free'`: shaped transparent-exterior vessel (no rectangular border or exclude box).
		 * - `'viewport'`: frameless rounded rectangular viewport excluded from `<FluidBackground>`.
		 */
		shape?: 'free' | 'viewport';
		/** Optional SVG path published via `data-fluid-exclude-path` so `<FluidBackground>` flows around/through the shape. */
		excludePath?: string;
		/** Matching viewBox string for `excludePath` (e.g. `'0 0 100 100'`). */
		excludeViewBox?: string;
		/** Mount simulation once when nearing viewport, then stay mounted (`<Fluid autoPause>` idles offscreen). */
		deferMount?: boolean;
		/** Direct link to open this configuration on `/playground`. */
		playgroundHref?: string;
		onCustomize?: () => void;
		children: Snippet;
	} = $props();

	const popupId = $derived(id ?? title);
	const codeOpen = $derived(codePopups.isOpen(popupId));

	let figureEl = $state<HTMLElement | undefined>(undefined);
	let stageEl = $state<HTMLDivElement | undefined>(undefined);
	let detailEl = $state<HTMLElement | undefined>(undefined);
	let mounted = $state(false);
	let hovered = $state(false);
	let expanded = $state(false);

	let downX = 0;
	let downY = 0;
	let downActive = false;

	const detailVisible = $derived(hovered || expanded || codeOpen);

	function onPointerEnter(e: PointerEvent) {
		// Touch browsers synthesize pointerenter on tap; only mouse/pen hover should auto-open.
		if (e.pointerType === 'touch') return;
		hovered = true;
	}

	function onPointerLeave(e: PointerEvent) {
		if (e.pointerType === 'touch') return;
		hovered = false;
		downActive = false;
	}

	function onStagePointerDown(e: PointerEvent) {
		const target = e.target as HTMLElement | null;
		if (target?.closest('.stage-caption')) return;
		downX = e.clientX;
		downY = e.clientY;
		downActive = true;
	}

	function onStagePointerUp(e: PointerEvent) {
		if (!downActive) return;
		downActive = false;
		const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
		// Distinguish an intentional short tap/click on the stage from a fluid-stirring drag.
		if (dist < 6) {
			expanded = !expanded;
		}
	}

	function toggleExpanded() {
		expanded = !expanded;
	}

	function handleOpenCode() {
		if (!snippet) return;
		const rect = (detailEl ?? stageEl)?.getBoundingClientRect();
		codePopups.open({
			id: popupId,
			title,
			snippet,
			fullSnippet,
			playgroundHref,
			anchorRect: rect
		});
	}

	onMount(() => {
		const onOutside = (e: PointerEvent) => {
			if (!expanded) return;
			const target = e.target as Node | null;
			if (target && figureEl?.contains(target)) return;
			expanded = false;
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && expanded) {
				expanded = false;
			}
		};
		window.addEventListener('pointerdown', onOutside, true);
		window.addEventListener('keydown', onKey);

		if (!deferMount || !stageEl || typeof IntersectionObserver === 'undefined') {
			mounted = true;
			return () => {
				window.removeEventListener('pointerdown', onOutside, true);
				window.removeEventListener('keydown', onKey);
			};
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
		return () => {
			io.disconnect();
			window.removeEventListener('pointerdown', onOutside, true);
			window.removeEventListener('keydown', onKey);
		};
	});
</script>

<figure
	bind:this={figureEl}
	class="stage"
	class:is-free={shape === 'free'}
	class:is-viewport={shape === 'viewport'}
	class:is-open={detailVisible}
	onpointerenter={onPointerEnter}
	onpointerleave={onPointerLeave}
	onpointerdown={onStagePointerDown}
	onpointerup={onStagePointerUp}
>
	<div
		bind:this={stageEl}
		class="stage-canvas"
		class:fluid-exclude-rect={shape === 'viewport' && !excludePath}
		style:height={aspectRatio ? undefined : `${height}px`}
		style:aspect-ratio={aspectRatio}
		data-fluid-exclude-path={excludePath}
		data-fluid-exclude-viewbox={excludePath ? excludeViewBox : undefined}
	>
		{#if !deferMount || mounted}
			{@render children()}
		{/if}
	</div>

	<figcaption class="stage-caption">
		<button
			type="button"
			class="stage-label-btn"
			aria-expanded={detailVisible}
			aria-label={`${title} details`}
			onclick={toggleExpanded}
		>
			<span class="stage-label-text">{title}</span>
			<svg class="stage-label-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
				<path d="M3 4.75L6 7.75L9 4.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</button>

		<div bind:this={detailEl} class="stage-detail-wrap" class:visible={detailVisible}>
			<div class="stage-detail">
				<div class="stage-detail-head">
					<span class="stage-detail-name">{title}</span>
					{#if playgroundHref || onCustomize || snippet}
						<div class="stage-actions">
							{#if playgroundHref}
								<IconAction icon="playground" label="Open {title} in playground" href={playgroundHref} />
							{:else if onCustomize}
								<IconAction icon="playground" label="Open {title} in playground" onclick={onCustomize} />
							{/if}
							{#if snippet}
								<span data-code-trigger>
									<IconAction
										icon="code"
										label={codeOpen ? `Close ${title} code` : `View ${title} code`}
										active={codeOpen}
										expanded={codeOpen}
										onclick={handleOpenCode}
									/>
								</span>
							{/if}
						</div>
					{/if}
				</div>
				{#if description}
					<p class="stage-detail-desc">{description}</p>
				{/if}
			</div>
		</div>
	</figcaption>
</figure>

<style>
	.stage {
		position: relative;
		margin: 0;
		min-width: 0;
		background: transparent;
		overflow: visible;
	}
	.stage.is-open {
		z-index: 12;
	}
	.stage-canvas {
		position: relative;
		width: 100%;
		display: block;
		background: transparent;
	}
	.stage.is-viewport .stage-canvas {
		border-radius: 14px;
		overflow: hidden;
	}

	/* Quiet, always-visible minimal label centered cleanly beneath each stage */
	.stage-caption {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 8px;
	}
	.stage-label-btn {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--ink-soft, rgba(17, 19, 24, 0.62));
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
	.stage-label-btn:hover,
	.stage-label-btn:focus-visible,
	.stage.is-open .stage-label-btn {
		color: var(--ink, #111318);
		background: var(--hover, rgba(17, 19, 24, 0.045));
	}
	.stage-label-btn:focus-visible {
		outline: 2px solid var(--accent, #175cd3);
		outline-offset: 2px;
	}
	.stage-label-text {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 24ch;
	}
	.stage-label-chevron {
		flex-shrink: 0;
		opacity: 0.5;
		transition:
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.16s ease;
	}
	.stage.is-open .stage-label-chevron {
		opacity: 0.85;
		transform: rotate(180deg);
	}

	/*
	 * Floating detail popover anchored beneath the minimal label on desktop.
	 * Top padding forms a seamless hover bridge so moving onto the card never dismisses it.
	 */
	.stage-detail-wrap {
		position: absolute;
		top: 100%;
		left: 50%;
		z-index: 16;
		padding-top: 6px;
		width: max-content;
		max-width: min(292px, calc(100vw - 28px));
		opacity: 0;
		transform: translate(-50%, -4px);
		pointer-events: none;
		transition:
			opacity 0.16s ease,
			transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.stage-detail-wrap.visible,
	.stage-detail-wrap:focus-within {
		opacity: 1;
		transform: translate(-50%, 0);
		pointer-events: auto;
	}
	.stage-detail {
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
	.stage-detail-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.stage-detail-name {
		color: var(--ink, #111318);
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: -0.015em;
		white-space: nowrap;
	}
	.stage-detail-desc {
		margin: 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--ink-soft, rgba(17, 19, 24, 0.68));
		max-width: 34ch;
	}
	.stage-actions {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}
	.stage-actions :global(.icon-action) {
		width: 26px;
		height: 26px;
	}

	@media (prefers-reduced-motion: reduce) {
		.stage-detail-wrap {
			transform: translate(-50%, 0);
			transition: opacity 0.12s ease;
		}
		.stage-label-chevron {
			transition: none;
		}
	}

	/* Native mobile disclosure: comfortable touch target & inline detail card so nothing overlaps or clips */
	@media (max-width: 760px) {
		.stage-caption {
			margin-top: 6px;
		}
		.stage-label-btn {
			min-height: 36px;
			padding: 6px 12px;
			font-size: 13px;
		}
		.stage-detail-wrap {
			position: static;
			width: 100%;
			max-width: 100%;
			padding-top: 6px;
			transform: none;
			display: none;
			opacity: 1;
			pointer-events: auto;
		}
		.stage-detail-wrap.visible,
		.stage-detail-wrap:focus-within {
			display: block;
			transform: none;
		}
		.stage-detail {
			padding: 11px 12px 12px 14px;
		}
		.stage-detail-desc {
			max-width: none;
			font-size: 12.5px;
		}
		.stage-actions :global(.icon-action) {
			width: 32px;
			height: 32px;
		}
	}

	@media (max-width: 600px) {
		.stage:not(.is-free) .stage-canvas {
			height: 215px !important;
		}
	}
</style>
