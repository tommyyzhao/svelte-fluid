<script lang="ts">
	import { slide } from 'svelte/transition';
	import { base } from '$app/paths';
	import { MetaballButton } from '$lib/index.js';
	import type {
		MetaballCursorMode,
		MetaballLook,
		MetaballMaterial,
		MetaballShape,
		MetaballTone
	} from '$lib/index.js';
	import {
		METABALL_MATERIALS,
		METABALL_MATERIAL_LIST,
		METABALL_SHAPE_LIST
	} from '$lib/engine/metaball/physics.js';
	import CopyButton from './CopyButton.svelte';
	import IconAction from './IconAction.svelte';

	let {
		themeTone = 'light',
		onCustomize
	}: {
		themeTone?: MetaballTone;
		onCustomize?: (state: {
			material: MetaballMaterial;
			cursorMode: MetaballCursorMode;
			shape: MetaballShape;
			accent: string;
		}) => void;
	} = $props();

	const LOOKS: Array<{ id: MetaballLook; label: string; buttonText: string; caption: string }> = [
		{ id: 'glass', label: 'Glass', buttonText: 'Liquid Glass', caption: 'Snell bezel & dispersion' },
		{ id: 'mercury', label: 'Mercury', buttonText: 'Chrome', caption: 'Imprinted liquid mirror' },
		{ id: 'gel', label: 'Gel', buttonText: 'Tinted Gel', caption: 'Beer–Lambert caustic' },
		{ id: 'fluid', label: 'Fluid', buttonText: 'Fluid Core', caption: 'Live Navier–Stokes core' }
	];

	const ACCENTS = [
		{ label: 'Cerulean', hex: '#2484f5' },
		{ label: 'Amber', hex: '#e56822' },
		{ label: 'Emerald', hex: '#14a678' },
		{ label: 'Violet', hex: '#7b46f2' },
		{ label: 'Rose', hex: '#e03e74' }
	];

	let material = $state<MetaballMaterial>('water');
	let cursorMode = $state<MetaballCursorMode>('attract');
	let shape = $state<MetaballShape>('circle');
	let accent = $state('#2484f5');
	let showCode = $state(false);

	const S_OPEN = '<' + 'script>';
	const S_CLOSE = '</' + 'script>';

	const snippet = $derived.by(() => {
		const shared: string[] = [];
		if (material !== 'water') shared.push(`material="${material}"`);
		if (cursorMode !== 'attract') shared.push(`cursorMode="${cursorMode}"`);
		if (shape !== 'pill') shared.push(`shape="${shape}"`);
		const baseAttrs = shared.length ? ' ' + shared.join(' ') : '';
		const dropAttrs = `${baseAttrs} gravity`;
		const glassAttrs = `${baseAttrs} pinchOff={false}`;
		const label = shape === 'circle' ? '+' : null;
		return `${S_OPEN}\n\timport { MetaballButton } from 'svelte-fluid';\n${S_CLOSE}\n\n<MetaballButton look="glass"${glassAttrs}>${label ?? 'Liquid Glass'}</MetaballButton>\n<MetaballButton look="mercury"${dropAttrs}>${label ?? 'Chrome'}</MetaballButton>\n<MetaballButton look="gel" accent="${accent}"${dropAttrs}>${label ?? 'Tinted Gel'}</MetaballButton>\n<MetaballButton look="fluid"${dropAttrs}>${label ?? 'Fluid Core'}</MetaballButton>`;
	});
</script>

<div class="mb-lab">
	<div class="mb-lab-top">
		<div class="mb-lab-title">
			<h3>Liquid glass buttons that are actually Liquid</h3>
			<p>
				Rayleigh–Lamb capillary droplets on the shared WebGL2 host. Click an edge to ripple or drag across the
				meniscus.
			</p>
		</div>
	</div>

	<div class="mb-stage">
		{#each LOOKS as item (item.id)}
			<div class="mb-cell">
				<div class="mb-cell-head">
					<span class="mb-cell-name">{item.label}</span>
					<span class="mb-cell-cap">{item.caption}</span>
				</div>
				<div class="mb-cell-pad">
					<MetaballButton
						look={item.id}
						{material}
						{cursorMode}
						{shape}
						tone={themeTone}
						pinchOff={item.id === 'glass' ? false : true}
						gravity={item.id === 'glass' ? false : true}
						accent={item.id === 'gel' || item.id === 'glass' ? accent : undefined}
						size="md"
						aria-label={shape === 'circle' ? item.buttonText : undefined}
					>
						{#if shape === 'circle'}
							{#if item.id === 'mercury'}
								<span style="font-size: 1.55rem; font-weight: 500; line-height: 1">+</span>
							{:else}
								<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
									<path
										d="M8 2.8v10.4M2.8 8h10.4"
										stroke="currentColor"
										stroke-width="1.8"
										stroke-linecap="round"
									/>
								</svg>
							{/if}
						{:else}
							{item.buttonText}
						{/if}
					</MetaballButton>
				</div>
			</div>
		{/each}
	</div>

	<div class="mb-controls">
		<div class="mb-control-row">
			<div class="mb-group">
				<span class="mb-label">Cursor</span>
				<div class="mb-seg" role="group" aria-label="Cursor interaction mode">
					<button type="button" class:active={cursorMode === 'attract'} onclick={() => (cursorMode = 'attract')}>
						Attract
					</button>
					<button type="button" class:active={cursorMode === 'repel'} onclick={() => (cursorMode = 'repel')}>
						Repel
					</button>
				</div>
			</div>

			<div class="mb-group">
				<span class="mb-label">Shape</span>
				<div class="mb-seg" role="group" aria-label="Button shape">
					{#each METABALL_SHAPE_LIST as s (s)}
						<button type="button" class:active={shape === s} onclick={() => (shape = s)}>
							{s[0].toUpperCase() + s.slice(1)}
						</button>
					{/each}
				</div>
			</div>

			<div class="mb-group">
				<span class="mb-label">Material</span>
				<div class="mb-seg" role="group" aria-label="Material preset">
					{#each METABALL_MATERIAL_LIST as m (m)}
						<button type="button" class:active={material === m} onclick={() => (material = m)}>
							{METABALL_MATERIALS[m].label}
						</button>
					{/each}
				</div>
			</div>

			<div class="mb-group">
				<span class="mb-label">Tint</span>
				<div class="mb-swatches" role="group" aria-label="Accent tint">
					{#each ACCENTS as swatch (swatch.hex)}
						<button
							type="button"
							class="mb-swatch"
							class:active={accent === swatch.hex}
							style:background={swatch.hex}
							aria-label={swatch.label}
							title={swatch.label}
							onclick={() => (accent = swatch.hex)}
						></button>
					{/each}
				</div>
			</div>
		</div>
	</div>

	<div class="mb-foot">
		<span>Shared WebGL2 host · 0 FBOs for glass/mercury/gel · 0% idle GPU when settled.</span>
		<div class="mb-foot-actions">
			{#if onCustomize}
				<IconAction
					icon="playground"
					label="Open Metaball Button Lab in playground"
					onclick={() => onCustomize?.({ material, cursorMode, shape, accent })}
				/>
			{/if}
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
		border-radius: 16px;
		background: var(--card, rgba(248, 244, 236, 0.85));
		overflow: visible;
	}

	.mb-lab-top {
		padding: 0.95rem 1.2rem 0.8rem;
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
		border-radius: 15px 15px 0 0;
	}

	.mb-lab-title h3 {
		margin: 0 0 0.2rem;
		font-size: 0.98rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}

	.mb-lab-title p {
		margin: 0;
		font-size: 0.83rem;
		color: var(--ink-soft, rgba(26, 24, 20, 0.7));
	}

	.mb-stage {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
		gap: 1px;
		background: var(--hairline, rgba(26, 24, 20, 0.1));
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
	}

	.mb-cell {
		position: relative;
		display: flex;
		flex-direction: column;
		background-color: var(--card, #f3ede2);
		background-image:
			linear-gradient(color-mix(in srgb, var(--ink, #1a1814) 6%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in srgb, var(--ink, #1a1814) 6%, transparent) 1px, transparent 1px);
		background-size: 24px 24px;
	}

	.mb-cell:hover,
	.mb-cell:focus-within {
		z-index: 4;
	}

	.mb-cell-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.65rem 0.9rem 0;
	}

	.mb-cell-name {
		font-size: 0.78rem;
		font-weight: 650;
		letter-spacing: 0.01em;
	}

	.mb-cell-cap {
		font-size: 0.72rem;
		opacity: 0.65;
	}

	.mb-cell-pad {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 152px;
		padding: 2.5rem 2rem;
		overflow: visible;
	}

	.mb-controls {
		padding: 0.85rem 1.2rem;
		border-bottom: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
	}

	.mb-control-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.35rem;
		align-items: center;
	}

	.mb-group {
		display: flex;
		flex-direction: column;
		gap: 0.32rem;
	}

	.mb-label {
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--ink-soft, rgba(26, 24, 20, 0.62));
	}

	.mb-seg {
		display: inline-flex;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.16));
		border-radius: 9px;
		overflow: hidden;
		background: color-mix(in srgb, var(--paper, #f6f1e7) 55%, transparent);
	}

	.mb-seg button {
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 550;
		padding: 0.32rem 0.66rem;
		cursor: pointer;
	}

	.mb-seg button + button {
		border-left: 1px solid var(--hairline, rgba(26, 24, 20, 0.12));
	}

	.mb-seg button.active {
		background: var(--ink, #1a1814);
		color: var(--paper, #f6f1e7);
	}

	.mb-swatches {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.18rem 0;
	}

	.mb-swatch {
		width: 20px;
		height: 20px;
		border-radius: 999px;
		border: 2px solid transparent;
		cursor: pointer;
		padding: 0;
		box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.4);
	}

	.mb-swatch.active {
		border-color: var(--ink, #1a1814);
		transform: scale(1.12);
	}

	.mb-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.68rem 1.15rem;
		font-size: 0.8rem;
		color: var(--ink-soft, rgba(26, 24, 20, 0.72));
		border-radius: 0 0 15px 15px;
	}

	.mb-foot-actions {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.mb-code {
		border-top: 1px solid var(--hairline, rgba(26, 24, 20, 0.1));
		background: color-mix(in srgb, var(--ink, #1a1814) 4%, transparent);
		border-radius: 0 0 15px 15px;
	}

	.mb-code-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.5rem 1rem 0;
		font-size: 0.75rem;
		color: var(--ink-soft, rgba(26, 24, 20, 0.65));
	}

	.mb-code pre {
		margin: 0;
		padding: 0.65rem 1rem 0.95rem;
		overflow-x: auto;
		font-size: 0.78rem;
	}
</style>
