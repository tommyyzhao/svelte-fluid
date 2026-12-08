<!--
  Cardless fluid showcase stage for the homepage.

  - Zero card background, border, or permanent title chrome: fluid shapes sit
    directly over `<FluidBackground>` (either via transparent-exterior cutout
    with optional `excludePath` so background fluid flows around/through holes,
    or as a clean frameless viewport for full-bleed scenes).
  - Hovering, focusing, or short-clicking (< 6px drag) reveals a restrained
    floating pill with the preset name, Playground link, and Code trigger.
  - Clicking Code opens a CK3/Gwern-style floating popover that can be pinned
    or dragged into a persistent multi-window via `CodePopupLayer`.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import IconAction from './IconAction.svelte';
	import { codePopups } from './codePopups.svelte.js';

	let {
		id,
		title,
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

	let stageEl = $state<HTMLDivElement | undefined>(undefined);
	let hudEl = $state<HTMLElement | undefined>(undefined);
	let mounted = $state(false);
	let hovered = $state(false);
	let tapped = $state(false);

	let downX = 0;
	let downY = 0;
	let downActive = false;

	const hudVisible = $derived(hovered || tapped || codeOpen);

	function onPointerDown(e: PointerEvent) {
		const target = e.target as HTMLElement | null;
		if (target?.closest('.stage-hud')) return;
		downX = e.clientX;
		downY = e.clientY;
		downActive = true;
	}

	function onPointerUp(e: PointerEvent) {
		if (!downActive) return;
		downActive = false;
		const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
		// Distinguish an intentional click/tap from a fluid-stirring drag.
		if (dist < 6) {
			tapped = !tapped;
		}
	}

	function handleOpenCode() {
		if (!snippet) return;
		const rect = (hudEl ?? stageEl)?.getBoundingClientRect();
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
			if (!tapped) return;
			const target = e.target as Node | null;
			if (target && stageEl?.contains(target)) return;
			tapped = false;
		};
		window.addEventListener('pointerdown', onOutside, true);

		if (!deferMount || !stageEl || typeof IntersectionObserver === 'undefined') {
			mounted = true;
			return () => window.removeEventListener('pointerdown', onOutside, true);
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
		};
	});
</script>

<figure
	class="stage"
	class:is-free={shape === 'free'}
	class:is-viewport={shape === 'viewport'}
	class:fluid-exclude-rect={shape === 'viewport' && !excludePath}
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => {
		hovered = false;
		downActive = false;
	}}
	onpointerdown={onPointerDown}
	onpointerup={onPointerUp}
>
	<div
		bind:this={stageEl}
		class="stage-canvas"
		style:height={aspectRatio ? undefined : `${height}px`}
		style:aspect-ratio={aspectRatio}
		data-fluid-exclude-path={excludePath}
		data-fluid-exclude-viewbox={excludePath ? excludeViewBox : undefined}
	>
		{#if !deferMount || mounted}
			{@render children()}
		{/if}
	</div>

	<figcaption bind:this={hudEl} class="stage-hud" class:visible={hudVisible}>
		<span class="stage-name">{title}</span>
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
	</figcaption>
</figure>

<style>
	.stage {
		position: relative;
		margin: 0;
		min-width: 0;
		background: transparent;
	}
	.stage.is-viewport {
		border-radius: 14px;
		overflow: hidden;
	}
	.stage.is-free {
		overflow: visible;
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

	/* Restrained floating HUD: hidden at rest, revealed on hover, click, focus, or open code window. */
	.stage-hud {
		--paper: rgba(20, 22, 28, 0.88);
		--hover: rgba(42, 46, 56, 0.96);
		--ink: #f2f4f8;
		--ink-soft: rgba(242, 244, 248, 0.84);
		--hairline: rgba(255, 255, 255, 0.16);
		--rule: rgba(255, 255, 255, 0.32);
		position: absolute;
		left: 50%;
		bottom: 12px;
		z-index: 4;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		max-width: calc(100% - 20px);
		padding: 4px 5px 4px 12px;
		border-radius: 999px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(14, 16, 22, 0.86);
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.24);
		opacity: 0;
		transform: translate(-50%, 6px);
		pointer-events: none;
		transition:
			opacity 0.18s ease,
			transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.stage-hud.visible,
	.stage-hud:focus-within {
		opacity: 1;
		transform: translate(-50%, 0);
		pointer-events: auto;
	}
	.stage-name {
		color: var(--ink);
		font-size: 12.5px;
		font-weight: 500;
		letter-spacing: -0.01em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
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
		.stage-hud {
			transform: translate(-50%, 0);
			transition: opacity 0.12s ease;
		}
	}

	@media (max-width: 600px) {
		.stage:not(.is-free) .stage-canvas {
			height: 215px !important;
		}
	}
</style>
