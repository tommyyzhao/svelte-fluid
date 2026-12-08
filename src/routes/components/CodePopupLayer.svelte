<!--
  CK3 / Gwern-style floating code popup layer.
  - Transient popovers dismiss on outside click or Escape.
  - Pinning (or dragging the titlebar) detaches a popup into a persistent,
    draggable, stackable window that stays open across scroll and alongside
    other pinned windows.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { scale } from 'svelte/transition';
	import CopyButton from './CopyButton.svelte';
	import { codePopups, type CodePopupWindow } from './codePopups.svelte.js';

	let dragState = $state<{
		id: string;
		pointerId: number;
		offsetX: number;
		offsetY: number;
	} | null>(null);

	function startDrag(win: CodePopupWindow, e: PointerEvent) {
		// Ignore clicks on interactive controls inside the titlebar.
		const target = e.target as HTMLElement | null;
		if (target?.closest('button, a')) return;
		if (e.button !== 0) return;

		e.preventDefault();
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		codePopups.pin(win.id);
		dragState = {
			id: win.id,
			pointerId: e.pointerId,
			offsetX: e.clientX - win.x,
			offsetY: e.clientY - win.y
		};
	}

	function onDragMove(e: PointerEvent) {
		if (!dragState || e.pointerId !== dragState.pointerId) return;
		codePopups.move(dragState.id, e.clientX - dragState.offsetX, e.clientY - dragState.offsetY);
	}

	function endDrag(e: PointerEvent) {
		if (!dragState || e.pointerId !== dragState.pointerId) return;
		dragState = null;
	}

	onMount(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && codePopups.windows.length > 0) {
				codePopups.closeTopmost();
			}
		};
		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as HTMLElement | null;
			if (!target) return;
			if (target.closest('.code-win') || target.closest('[data-code-trigger]')) return;
			codePopups.closeTransient();
		};
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('pointerdown', onPointerDown, true);
		return () => {
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('pointerdown', onPointerDown, true);
		};
	});
</script>

{#if codePopups.windows.length > 0}
	<div class="code-win-layer" aria-live="polite">
		{#each codePopups.windows as win (win.id)}
			{@const activeCode = win.tab === 'scaffold' && win.fullSnippet ? win.fullSnippet : win.snippet}
			<div
				class="code-win"
				class:is-pinned={win.pinned}
				class:is-dragging={dragState?.id === win.id}
				style:left={`${win.x}px`}
				style:top={`${win.y}px`}
				style:z-index={win.z}
				role="dialog"
				tabindex="-1"
				aria-label={`${win.title} code`}
				onpointerdown={() => codePopups.focus(win.id)}
				transition:scale={{ duration: 140, start: 0.96, opacity: 0 }}
			>
				<div
					class="code-win-head"
					role="presentation"
					onpointerdown={(e) => startDrag(win, e)}
					onpointermove={onDragMove}
					onpointerup={endDrag}
					onpointercancel={endDrag}
				>
					<div class="code-win-title-group">
						<span class="code-win-grip" aria-hidden="true"></span>
						<span class="code-win-title">{win.title}</span>
					</div>
					<div class="code-win-controls">
						{#if win.playgroundHref}
							<a
								class="win-btn"
								href={win.playgroundHref}
								aria-label={`Open ${win.title} in playground`}
								title="Open in playground"
							>
								<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
									<path d="M2.75 4.5h4.5M10.75 4.5h2.5M2.75 11.5h2.5M8.75 11.5h4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
									<circle cx="9" cy="4.5" r="1.5" stroke="currentColor" stroke-width="1.4" />
									<circle cx="7" cy="11.5" r="1.5" stroke="currentColor" stroke-width="1.4" />
								</svg>
							</a>
						{/if}
						<button
							type="button"
							class="win-btn"
							class:is-active={win.pinned}
							aria-pressed={win.pinned}
							aria-label={win.pinned ? `Unpin ${win.title} window` : `Pin ${win.title} window`}
							title={win.pinned ? 'Unpin window' : 'Pin window (drag to move)'}
							onclick={() => codePopups.togglePin(win.id)}
						>
							<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
								<path
									d="M9.75 2.75 13.25 6.25l-1.5 1.5-1.15-.35-2.1 2.1.4 2.15-1.1 1.1-2.55-2.55-2.5 2.5-.5-.5 2.5-2.5-2.55-2.55 1.1-1.1 2.15.4 2.1-2.1-.35-1.15 1.5-1.5Z"
									stroke="currentColor"
									stroke-width="1.25"
									stroke-linejoin="round"
									fill={win.pinned ? 'currentColor' : 'none'}
								/>
							</svg>
						</button>
						{#if win.pinned}
							<button
								type="button"
								class="win-btn"
								aria-label={win.minimized ? `Expand ${win.title} window` : `Collapse ${win.title} window`}
								title={win.minimized ? 'Expand' : 'Collapse'}
								onclick={() => codePopups.toggleMinimize(win.id)}
							>
								<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
									{#if win.minimized}
										<path d="M4 6.5 8 10.25 12 6.5" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" />
									{:else}
										<path d="M4 8h8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
									{/if}
								</svg>
							</button>
						{/if}
						<button
							type="button"
							class="win-btn"
							aria-label={`Close ${win.title} code`}
							title="Close (Esc)"
							onclick={() => codePopups.close(win.id)}
						>
							<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
								<path d="M4.25 4.25 11.75 11.75M11.75 4.25 4.25 11.75" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
							</svg>
						</button>
					</div>
				</div>

				{#if !win.minimized}
					<div class="code-win-bar">
						{#if win.fullSnippet}
							<div class="code-win-tabs" role="tablist" aria-label={`${win.title} code view`}>
								<button
									type="button"
									role="tab"
									class="tab-btn"
									class:is-active={win.tab === 'preset'}
									aria-selected={win.tab === 'preset'}
									onclick={() => codePopups.setTab(win.id, 'preset')}
								>
									Preset
								</button>
								<button
									type="button"
									role="tab"
									class="tab-btn"
									class:is-active={win.tab === 'scaffold'}
									aria-selected={win.tab === 'scaffold'}
									onclick={() => codePopups.setTab(win.id, 'scaffold')}
								>
									From &lt;Fluid&gt;
								</button>
							</div>
						{:else}
							<span class="code-win-lang">Svelte</span>
						{/if}
						<CopyButton text={activeCode} label={`Copy ${win.title} code`} />
					</div>
					<div class="code-win-body">
						<pre><code>{activeCode}</code></pre>
					</div>
				{/if}
			</div>
		{/each}
	</div>
{/if}

<style>
	.code-win-layer {
		position: fixed;
		inset: 0;
		z-index: 60;
		pointer-events: none;
	}
	.code-win {
		position: fixed;
		width: min(460px, calc(100vw - 28px));
		border-radius: 12px;
		border: 1px solid var(--rule, rgba(17, 19, 24, 0.18));
		background: var(--card, #ffffff);
		color: var(--ink, #111318);
		box-shadow:
			0 16px 40px rgba(0, 0, 0, 0.14),
			0 2px 6px rgba(0, 0, 0, 0.06);
		overflow: hidden;
		pointer-events: auto;
		display: flex;
		flex-direction: column;
	}
	.code-win.is-pinned {
		border-color: var(--accent, #175cd3);
		box-shadow:
			0 20px 48px rgba(0, 0, 0, 0.18),
			0 0 0 1px color-mix(in srgb, var(--accent, #175cd3) 24%, transparent);
	}
	.code-win.is-dragging {
		user-select: none;
	}
	.code-win-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 8px 8px 8px 12px;
		background: var(--card, #ffffff);
		border-bottom: 1px solid var(--hairline, rgba(17, 19, 24, 0.1));
		cursor: grab;
		touch-action: none;
	}
	.code-win.is-dragging .code-win-head {
		cursor: grabbing;
	}
	.code-win-title-group {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}
	.code-win-grip {
		width: 10px;
		height: 10px;
		flex-shrink: 0;
		background-image: radial-gradient(circle, var(--ink-soft, rgba(17, 19, 24, 0.5)) 1px, transparent 1.2px);
		background-size: 4px 4px;
		opacity: 0.65;
	}
	.code-win-title {
		font-size: 13px;
		font-weight: 600;
		letter-spacing: -0.015em;
		color: var(--ink, #111318);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.code-win-controls {
		display: flex;
		align-items: center;
		gap: 3px;
		flex-shrink: 0;
	}
	.win-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 7px;
		background: transparent;
		color: var(--ink-soft, rgba(17, 19, 24, 0.62));
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.14s ease,
			color 0.14s ease,
			border-color 0.14s ease;
	}
	.win-btn:hover {
		background: var(--hover, rgba(17, 19, 24, 0.045));
		color: var(--ink, #111318);
	}
	.win-btn.is-active {
		color: var(--accent, #175cd3);
		background: color-mix(in srgb, var(--accent, #175cd3) 10%, transparent);
		border-color: color-mix(in srgb, var(--accent, #175cd3) 26%, transparent);
	}
	.win-btn:focus-visible {
		outline: 2px solid var(--accent, #175cd3);
		outline-offset: 1px;
	}
	.win-btn svg {
		width: 13.5px;
		height: 13.5px;
		display: block;
	}

	.code-win-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 5px 8px 5px 10px;
		background: var(--paper, #f7f8fa);
		border-bottom: 1px solid var(--hairline, rgba(17, 19, 24, 0.1));
	}
	.code-win-tabs {
		display: inline-flex;
		align-items: center;
		gap: 2px;
	}
	.tab-btn {
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ink-soft, rgba(17, 19, 24, 0.62));
		font-family: inherit;
		font-size: 12px;
		font-weight: 500;
		padding: 4px 9px;
		cursor: pointer;
		transition:
			background-color 0.14s ease,
			color 0.14s ease;
	}
	.tab-btn:hover {
		color: var(--ink, #111318);
		background: var(--hover, rgba(17, 19, 24, 0.045));
	}
	.tab-btn.is-active {
		color: var(--ink, #111318);
		background: var(--card, #ffffff);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
	}
	.tab-btn:focus-visible {
		outline: 2px solid var(--accent, #175cd3);
		outline-offset: 1px;
	}
	.code-win-lang {
		font-size: 12px;
		font-weight: 500;
		color: var(--ink-soft, rgba(17, 19, 24, 0.62));
		padding-left: 4px;
	}

	.code-win-body {
		background: var(--code-bg, rgba(17, 19, 24, 0.035));
	}
	.code-win-body pre {
		margin: 0;
		padding: 12px 14px;
		max-height: min(320px, 48vh);
		overflow: auto;
		tab-size: 2;
		-moz-tab-size: 2;
		font-family: var(--mono, ui-monospace, 'SF Mono', Menlo, Consolas, monospace);
		font-size: 11.5px;
		line-height: 1.55;
		color: var(--ink, #111318);
	}
	.code-win-body code {
		display: block;
		width: max-content;
		min-width: 100%;
	}
</style>
