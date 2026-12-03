<!--
  Minimalist native SVG icon copy button.
  Swaps a crisp clipboard icon for a checkmark on copy with zero WebGL/filter overhead.
-->
<script lang="ts">
	let {
		text,
		label = 'Copy code',
		class: className = ''
	}: {
		text: string;
		label?: string;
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

<button
	type="button"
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
</button>

<style>
	.copy-icon-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border-radius: 7px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
		cursor: pointer;
		flex-shrink: 0;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease,
			transform 0.15s ease;
	}
	.copy-icon-btn:hover {
		background: var(--hover, rgba(26, 24, 20, 0.045));
		border-color: var(--hairline, rgba(26, 24, 20, 0.11));
		color: var(--ink, #1a1814);
	}
	.copy-icon-btn:active {
		transform: scale(0.95);
	}
	.copy-icon-btn.is-copied {
		color: var(--accent, #8c2a1d);
	}
	.copy-icon-btn:focus-visible {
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
