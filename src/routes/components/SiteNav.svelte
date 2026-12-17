<!--
  Shared minimalist top navigation bar across home, docs, and for-agents.
  Uses `<MetaballContainer as="nav" look="glass">` for a non-clickable Liquid
  Glass pill shell backed by Rayleigh-Lamb capillary optics, with a live
  turbulent `<FluidText>` wordmark logo and light/dark theme toggle.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { FluidText, MetaballContainer, type FluidHandle } from '$lib/index.js';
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
	const contrastRgb = $derived(theme ? hexToRgb255(theme.card) : { r: 255, g: 255, b: 255 });

	let narrow = $state(false);
	onMount(() => {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
		const mq = window.matchMedia('(max-width: 760px)');
		narrow = mq.matches;
		const onChange = (e: MediaQueryListEvent) => (narrow = e.matches);
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	});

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

<MetaballContainer
	as="nav"
	class="nav"
	look="glass"
	material="water"
	shape={narrow ? 'rounded' : 'pill'}
	radius={narrow ? 16 : undefined}
	tone={isDark ? 'dark' : 'light'}
	pinchOff={false}
	splatter={false}
	pull={0.5}
	bleed={24}
	aria-label="Primary"
>
	<a
		bind:this={brandEl}
		class="brand"
		href="{base}/"
		aria-label="svelte-fluid home"
		onpointermove={onBrandMove}
		onpointerleave={() => (lastPt = null)}
	>
		<img src="{base}/navier-logo.jpg" alt="" width="32" height="32" style="border-radius: 7px" />
		<span class="brand-fluid" aria-hidden="true">
			<FluidText
				bind:this={brandFluid}
				text="svelte-fluid"
				font="800 96px Geist, Inter, -apple-system, BlinkMacSystemFont, sans-serif"
				height={30}
				maskResolution={512}
				simResolution={48}
				dyeResolution={192}
				pressureIterations={8}
				maxPixelRatio={1.5}
				maxFps={45}
				curl={52}
				vorticityAdaptive={0.2}
				densityDissipation={0.28}
				velocityDissipation={0.08}
				splatRadius={0.26}
				splatForce={4200}
				shading
				colorful
				bloom={false}
				sunrays={false}
				initialSplatCount={14}
				autoSplatRate={1.1}
				autoSplatCount={3}
				autoSplatSwirl={460}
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
</MetaballContainer>

<style>
	:global(.nav.mc-root) {
		position: relative;
		z-index: 20;
		pointer-events: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		padding: 7px 10px 7px 16px;
		width: 100%;
		box-sizing: border-box;
		align-self: stretch;
	}
	.brand {
		display: inline-flex;
		gap: 6px;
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
		color: var(--ink, #111318);
		background: var(--hover, rgba(17, 19, 24, 0.06));
	}
	.theme-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border: 1px solid var(--hairline, rgba(17, 19, 24, 0.1));
		border-radius: 999px;
		background: var(--paper, #f7f8fa);
		color: var(--ink-soft, rgba(17, 19, 24, 0.65));
		cursor: pointer;
		flex-shrink: 0;
		transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
	}
	.theme-toggle:hover {
		color: var(--ink, #111318);
		border-color: var(--rule, rgba(17, 19, 24, 0.18));
	}
	.theme-toggle:focus-visible {
		outline: 2px solid var(--accent, #175cd3);
		outline-offset: 2px;
	}

	@media (max-width: 760px) {
		:global(.nav.mc-root) {
			width: 100%;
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
