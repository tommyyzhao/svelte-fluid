<!--
  Shared minimalist top navigation bar across home, docs, and for-agents.
  Features a live <FluidText> wordmark logo, hairline frosted chrome, explicit
  pointer-events: auto so clicks always work above FluidBackground, and light/dark toggle.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { FluidText, type FluidHandle } from '$lib/index.js';
	import { DARK_THEME_ID, hexToRgb255, toggleThemeId, type DemoTheme, type DemoThemeId } from './themes.js';

	let {
		theme,
		themeId,
		active,
		onSelectTheme
	}: {
		theme?: DemoTheme;
		themeId?: DemoThemeId;
		active?: 'home' | 'playground' | 'docs' | 'presets' | 'api' | 'for-agents';
		onSelectTheme?: (id: DemoThemeId) => void;
	} = $props();

	const isDark = $derived(themeId === DARK_THEME_ID || theme?.group === 'Dark');
	const contrastRgb = $derived(theme ? hexToRgb255(theme.card) : { r: 235, g: 227, b: 210 });

	let brandEl = $state<HTMLAnchorElement | undefined>(undefined);
	let brandFluid = $state<{ handle: FluidHandle } | undefined>(undefined);
	let lastPt: { x: number; y: number } | null = null;
	let hueIdx = 0;
	const BRAND_COLORS = [
		{ r: 0.85, g: 0.28, b: 0.16 },
		{ r: 0.08, g: 0.72, b: 0.62 },
		{ r: 0.76, g: 0.22, b: 0.78 },
		{ r: 0.92, g: 0.56, b: 0.14 }
	];

	function onBrandMove(e: PointerEvent) {
		if (!brandEl || !brandFluid) return;
		const r = brandEl.getBoundingClientRect();
		if (r.width <= 0 || r.height <= 0) return;
		const nx = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
		const ny = Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / r.height));
		if (lastPt) {
			const dx = e.clientX - lastPt.x;
			const dy = e.clientY - lastPt.y;
			if (Math.hypot(dx, dy) > 1.5) {
				const c = BRAND_COLORS[hueIdx++ % BRAND_COLORS.length];
				brandFluid.handle.splat(nx, 1 - ny, dx * 14, -dy * 14, c);
			}
		}
		lastPt = { x: e.clientX, y: e.clientY };
	}
</script>

<nav class="nav" aria-label="Primary">
	<a
		bind:this={brandEl}
		class="brand"
		href="{base}/"
		aria-label="svelte-fluid home"
		onpointermove={onBrandMove}
		onpointerleave={() => (lastPt = null)}
	>
		<span class="brand-fluid" aria-hidden="true">
			<FluidText
				bind:this={brandFluid}
				text="svelte-fluid"
				font="800 96px Geist, Inter, -apple-system, BlinkMacSystemFont, sans-serif"
				height={30}
				maskResolution={512}
				simResolution={32}
				dyeResolution={128}
				pressureIterations={6}
				maxPixelRatio={1.5}
				maxFps={30}
				curl={24}
				densityDissipation={0.22}
				velocityDissipation={0.12}
				splatRadius={0.36}
				splatForce={4200}
				shading
				colorful
				bloom={false}
				sunrays={false}
				initialSplatCount={8}
				autoSplatRate={0.35}
				autoSplatCount={1}
				autoSplatSwirl={220}
				pointerInput={false}
				splatOnHover={false}
				minContrast={4.5}
				contrastColor={contrastRgb}
				seed={909}
				fallbackText=""
			/>
		</span>
		<span class="sr-only">svelte-fluid</span>
	</a>

	<div class="nav-links">
		<a href="{base}/playground" class:active={active === 'playground'}>Playground</a>
		<a href="{base}/docs" class:active={active === 'docs'}>Docs</a>
		<a href="{base}/docs/presets" class:active={active === 'presets'}>Presets</a>
		<a href="{base}/docs/api" class:active={active === 'api'}>API</a>
		<a href="{base}/for-agents" class:active={active === 'for-agents'}>For Agents</a>
		<a href="https://github.com/tommyyzhao/svelte-fluid" target="_blank" rel="noopener">GitHub</a>
	</div>

	{#if theme && themeId && onSelectTheme}
		<button
			type="button"
			class="theme-toggle"
			aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
			aria-pressed={isDark}
			title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
			onclick={() => onSelectTheme(toggleThemeId(themeId))}
		>
			{#if isDark}
				<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.4" />
					<path
						d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.47 3.47l1.13 1.13M11.4 11.4l1.13 1.13M12.53 3.47 11.4 4.6M4.6 11.4l-1.13 1.13"
						stroke="currentColor"
						stroke-width="1.35"
						stroke-linecap="round"
					/>
				</svg>
			{:else}
				<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<path
						d="M13.1 10.1A5.6 5.6 0 0 1 5.9 2.9a5.6 5.6 0 1 0 7.2 7.2Z"
						stroke="currentColor"
						stroke-width="1.4"
						stroke-linejoin="round"
					/>
				</svg>
			{/if}
		</button>
	{/if}
</nav>

<style>
	.nav {
		position: relative;
		z-index: 20;
		pointer-events: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		padding: 7px 10px 7px 16px;
		background: var(--card, #ebe3d2);
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		border-radius: 999px;
		box-shadow:
			0 1px 3px rgba(26, 24, 20, 0.05),
			inset 0 1px 0 rgba(255, 255, 255, 0.5);
		width: 100%;
		box-sizing: border-box;
		align-self: stretch;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		text-decoration: none;
		flex-shrink: 0;
		padding: 2px 4px;
		border-radius: 8px;
		cursor: pointer;
	}
	.brand-fluid {
		display: inline-flex;
		align-items: center;
		pointer-events: none;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
	.nav-links {
		display: flex;
		align-items: center;
		gap: 2px;
		flex-wrap: wrap;
	}
	.nav-links a {
		color: var(--ink-soft, rgba(26, 24, 20, 0.65));
		text-decoration: none;
		font-size: 13px;
		font-weight: 500;
		padding: 5px 11px;
		border-radius: 999px;
		transition: color 0.15s ease, background 0.15s ease;
	}
	.nav-links a:hover,
	.nav-links a.active {
		color: var(--ink, #1a1814);
		background: var(--hover, rgba(26, 24, 20, 0.06));
	}
	.theme-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		border-radius: 999px;
		background: var(--paper, #f4ede0);
		color: var(--ink-soft, rgba(26, 24, 20, 0.65));
		cursor: pointer;
		flex-shrink: 0;
		transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
	}
	.theme-toggle:hover {
		color: var(--ink, #1a1814);
		border-color: var(--rule, rgba(26, 24, 20, 0.18));
	}
	.theme-toggle:focus-visible {
		outline: 2px solid var(--accent, #8c2a1d);
		outline-offset: 2px;
	}

	@media (max-width: 760px) {
		.nav {
			width: 100%;
			border-radius: 16px;
			padding: 10px 14px;
			gap: 10px 14px;
			flex-wrap: wrap;
		}
		.nav-links a {
			padding: 4px 8px;
			font-size: 12.5px;
		}
	}
</style>
