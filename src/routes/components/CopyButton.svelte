<!--
  Clean SVG icon copy button backed by subtle liquid-glass FluidButton.
  Swaps a crisp clipboard icon for a checkmark on copy with accessible live status.
-->
<script lang="ts">
	import { FluidButton } from '$lib/index.js';
	import type { FluidButtonShape, FluidButtonVariant } from '$lib/index.js';

	let {
		text,
		label = 'Copy code',
		variant = 'subtle',
		shape = 'square',
		class: className = ''
	}: {
		text: string;
		label?: string;
		variant?: FluidButtonVariant;
		shape?: FluidButtonShape;
		class?: string;
	} = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function handleCopy() {
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
			clearTimeout(timer);
			timer = setTimeout(() => (copied = false), 1600);
		} catch {}
	}
</script>

<FluidButton
	fluid={false}
	{variant}
	{shape}
	size="icon"
	motion="hover"
	active={copied}
	class={`copy-icon-btn ${copied ? 'is-copied' : ''} ${className}`.trim()}
	onclick={handleCopy}
	aria-label={copied ? 'Copied' : label}
	title={copied ? 'Copied' : label}
>
	{#if copied}
		<svg class="icon check" viewBox="0 0 16 16" fill="none" aria-hidden="true">
			<path
				d="M3.25 8.5 6.5 11.75 12.75 4.75"
				stroke="currentColor"
				stroke-width="1.65"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	{:else}
		<svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
			<rect
				x="5.5"
				y="5.5"
				width="7.75"
				height="8.25"
				rx="1.75"
				stroke="currentColor"
				stroke-width="1.35"
			/>
			<path
				d="M10.5 5.5V3.75A1.5 1.5 0 0 0 9 2.25H4.25A1.5 1.5 0 0 0 2.75 3.75v6A1.5 1.5 0 0 0 4.25 11.25H5.5"
				stroke="currentColor"
				stroke-width="1.35"
				stroke-linecap="round"
			/>
		</svg>
	{/if}
</FluidButton>

<style>
	.icon {
		width: 14px;
		height: 14px;
		display: block;
		flex-shrink: 0;
	}
	:global(.copy-icon-btn.is-copied) {
		color: var(--accent, #8c2a1d) !important;
	}
</style>
