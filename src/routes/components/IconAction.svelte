<!--
  Glass-blob icon action for dense demo chrome (card captions, toolbars).
  Liquid Design: show, don't tell. The icon carries the meaning and the
  accessible name lives in aria-label/title. `fluid={false}` keeps the bezel
  lens, rim and sheen without a WebGL engine, so dozens cost no frame time.
-->
<script lang="ts">
	import { FluidButton } from '$lib/index.js';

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

<FluidButton
	fluid={false}
	variant="glass"
	shape="circle"
	size="icon"
	motion="hover"
	{active}
	{href}
	{onclick}
	aria-label={label}
	aria-expanded={expanded}
	title={label}
>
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
</FluidButton>

<style>
	.icon {
		width: 15px;
		height: 15px;
		display: block;
		flex-shrink: 0;
	}
</style>
