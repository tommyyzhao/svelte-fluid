<!--
  Minimalist circular icon action for card captions and toolbars.
  Native <button> / <a> with zero WebGL or SVG backdrop-filter overhead.
-->
<script lang="ts">
	type Icon = 'playground' | 'code' | 'docs' | 'reset';

	let {
		icon,
		label,
		active = false,
		href,
		onclick,
		expanded
	}: {
		icon: Icon;
		label: string;
		active?: boolean;
		href?: string;
		onclick?: () => void;
		/** Set for disclosure toggles (code drawers). */
		expanded?: boolean;
	} = $props();
</script>

{#snippet glyph()}
	<svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
		{#if icon === 'playground'}
			<!-- Sliders: open in the tweakable playground. -->
			<path d="M2.75 4.5h4.5M10.75 4.5h2.5M2.75 11.5h2.5M8.75 11.5h4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
			<circle cx="9" cy="4.5" r="1.6" stroke="currentColor" stroke-width="1.4" />
			<circle cx="7" cy="11.5" r="1.6" stroke="currentColor" stroke-width="1.4" />
		{:else if icon === 'code'}
			<path d="M5.5 4.25 2 8l3.5 3.75M10.5 4.25 14 8l-3.5 3.75" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" />
			{#if active}
				<path d="M9.1 3.25 6.9 12.75" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
			{/if}
		{:else if icon === 'docs'}
			<path d="M8 4.1C6.6 3.1 4.6 2.8 2.75 3.2v9c1.85-.4 3.85-.1 5.25.9 1.4-1 3.4-1.3 5.25-.9v-9C11.4 2.8 9.4 3.1 8 4.1Zm0 0v9" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" />
		{:else}
			<path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.75V5h2.25" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" />
		{/if}
	</svg>
{/snippet}

{#if href}
	<a
		class="icon-action"
		class:is-active={active}
		{href}
		{onclick}
		aria-label={label}
		title={label}
	>
		{@render glyph()}
	</a>
{:else}
	<button
		type="button"
		class="icon-action"
		class:is-active={active}
		{onclick}
		aria-label={label}
		aria-expanded={expanded}
		title={label}
	>
		{@render glyph()}
	</button>
{/if}

<style>
	.icon-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border-radius: 999px;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		background: var(--paper, #f4ede0);
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
		text-decoration: none;
		cursor: pointer;
		flex-shrink: 0;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease,
			transform 0.15s ease;
	}
	.icon-action:hover {
		background: var(--hover, rgba(26, 24, 20, 0.045));
		border-color: var(--rule, rgba(26, 24, 20, 0.18));
		color: var(--ink, #1a1814);
	}
	.icon-action:active {
		transform: scale(0.95);
	}
	.icon-action.is-active {
		background: var(--ink, #1a1814);
		border-color: var(--ink, #1a1814);
		color: var(--paper, #f4ede0);
	}
	.icon-action:focus-visible {
		outline: 2px solid var(--accent, #8c2a1d);
		outline-offset: 2px;
	}
	.icon {
		width: 14px;
		height: 14px;
		display: block;
		flex-shrink: 0;
	}
</style>
