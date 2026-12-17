<script lang="ts">
	import { page } from '$app/stores';
	import { base } from '$app/paths';
	import { tick } from 'svelte';
	import {
		DARK_THEME_ID,
		DEFAULT_THEME_ID,
		THEME_STORAGE_KEY,
		resolveStoredThemeId,
		themeById,
		themeStyle,
		toggleThemeId,
		type DemoThemeId
	} from '../components/themes.js';

	let { children } = $props();

	let menuOpen = $state(false);
	let contentEl: HTMLElement | undefined = $state();
	let themeId = $state<DemoThemeId>(DEFAULT_THEME_ID);
	const theme = $derived(themeById(themeId));
	const isDark = $derived(themeId === DARK_THEME_ID);

	const nav = [
		{ label: 'Getting Started', href: `${base}/docs` },
		{ label: 'Components', href: `${base}/docs/components` },
		{ label: 'Configuration', href: `${base}/docs/configuration` },
		{ label: 'Container Shapes', href: `${base}/docs/shapes` },
		{ label: 'Presets', href: `${base}/docs/presets` },
		{ label: 'API Reference', href: `${base}/docs/api` },
		{ label: 'Recipe: Splash cursor', href: `${base}/docs/recipes/splash-cursor` },
		{ label: 'Recipe: Fluid background', href: `${base}/docs/recipes/fluid-background` },
		{ label: 'Recipe: Liquid glass buttons', href: `${base}/docs/recipes/liquid-glass-buttons` },
		{ label: 'Recipe: Distortion & reveal', href: `${base}/docs/recipes/image-distortion-reveal` },
		{ label: 'For Agents', href: `${base}/for-agents` }
	];

	$effect(() => {
		if (typeof window === 'undefined') return;
		const saved = resolveStoredThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
		if (saved !== themeId) themeId = saved;
	});

	function handleToggleTheme(e: MouseEvent) {
		e.stopPropagation();
		const next = toggleThemeId(themeId);
		themeId = next;
		try {
			window.localStorage.setItem(THEME_STORAGE_KEY, next);
		} catch {}
	}

	$effect(() => {
		if (typeof document === 'undefined') return;
		document.documentElement.style.background = theme.paper;
		document.body.style.background = theme.paper;
		document.body.style.color = theme.ink;
		return () => {
			document.documentElement.style.background = '';
			document.body.style.background = '';
			document.body.style.color = '';
		};
	});

	function isActive(href: string, path: string): boolean {
		if (href === `${base}/docs`) return path === `${base}/docs` || path === `${base}/docs/`;
		return path.startsWith(href);
	}

	const COPY_SVG =
		'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="5.5" width="7.75" height="8.25" rx="1.75" stroke="currentColor" stroke-width="1.35"/><path d="M10.5 5.5V3.75A1.5 1.5 0 0 0 9 2.25H4.25A1.5 1.5 0 0 0 2.75 3.75v6A1.5 1.5 0 0 0 4.25 11.25H5.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
	const CHECK_SVG =
		'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.25 8.5 6.5 11.75 12.75 4.75" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';

	function enhanceDocsDom() {
		if (!contentEl) return;
		for (const table of contentEl.querySelectorAll<HTMLTableElement>('table')) {
			const headers = Array.from(table.querySelectorAll('thead th'), (header) => header.textContent?.trim() ?? '');
			if (headers.length === 0) continue;
			table.dataset.mobileLabels = 'true';
			for (const row of table.querySelectorAll('tbody tr')) {
				Array.from(row.children).forEach((cell, index) => {
					if (cell instanceof HTMLElement) cell.dataset.label = headers[index] ?? '';
				});
			}
		}

		// Enhance plain <pre><code> blocks with a clean top-right SVG copy button.
		for (const pre of contentEl.querySelectorAll<HTMLPreElement>('pre')) {
			if (pre.closest('.preset-ref-code') || pre.querySelector('.docs-copy-btn')) continue;
			const code = pre.querySelector('code');
			if (!code) continue;
			pre.classList.add('has-copy-btn');
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'docs-copy-btn';
			btn.setAttribute('aria-label', 'Copy code');
			btn.title = 'Copy code';
			btn.innerHTML = COPY_SVG;
			let timer: ReturnType<typeof setTimeout> | undefined;
			btn.addEventListener('click', async () => {
				try {
					await navigator.clipboard.writeText(code.textContent ?? '');
					btn.innerHTML = CHECK_SVG;
					btn.classList.add('copied');
					btn.setAttribute('aria-label', 'Copied');
					clearTimeout(timer);
					timer = setTimeout(() => {
						btn.innerHTML = COPY_SVG;
						btn.classList.remove('copied');
						btn.setAttribute('aria-label', 'Copy code');
					}, 1600);
				} catch {}
			});
			pre.appendChild(btn);
		}
	}

	$effect(() => {
		$page.url.pathname;
		void tick().then(enhanceDocsDom);
	});
</script>

<div class="docs-shell" style={themeStyle(theme)}>
	<button class="mobile-menu-btn" onclick={() => (menuOpen = !menuOpen)} aria-label="Toggle menu">
		{#if menuOpen}✕{:else}☰{/if}
	</button>

	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<aside class="sidebar" class:open={menuOpen} onclick={() => (menuOpen = false)}>
		<div class="sidebar-header">
			<a href="{base}/" class="sidebar-brand">
				<img src="{base}/navier-logo.jpg" alt="" width="26" height="26" style="border-radius: 5px" />
				<span class="sidebar-logo">svelte-fluid</span>
			</a>
		</div>

		<nav class="sidebar-nav" aria-label="Documentation">
			{#each nav as item}
				<a
					href={item.href}
					class="nav-link"
					class:active={isActive(item.href, $page.url.pathname)}
					aria-current={isActive(item.href, $page.url.pathname) ? 'page' : undefined}
				>
					{item.label}
				</a>
			{/each}
		</nav>

		<div class="sidebar-footer">
			<button
				type="button"
				class="sidebar-theme-toggle"
				aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
				aria-pressed={isDark}
				onclick={handleToggleTheme}
			>
				{#if isDark}
					<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.4" />
						<path
							d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.47 3.47l1.13 1.13M11.4 11.4l1.13 1.13M12.53 3.47 11.4 4.6M4.6 11.4l-1.13 1.13"
							stroke="currentColor"
							stroke-width="1.35"
							stroke-linecap="round"
						/>
					</svg>
					<span>Light mode</span>
				{:else}
					<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<path
							d="M13.1 10.1A5.6 5.6 0 0 1 5.9 2.9a5.6 5.6 0 1 0 7.2 7.2Z"
							stroke="currentColor"
							stroke-width="1.4"
							stroke-linejoin="round"
						/>
					</svg>
					<span>Dark mode</span>
				{/if}
			</button>
			<a href="{base}/playground" class="back-link">Playground →</a>
			<a href="{base}/" class="back-link">← Back to home</a>
			<a href="https://github.com/tommyyzhao/svelte-fluid" rel="noreferrer" target="_blank" class="back-link">
				GitHub ↗
			</a>
		</div>
	</aside>

	<main class="docs-content" bind:this={contentEl}>
		{@render children?.()}
	</main>
</div>

<style>
	.docs-shell {
		--paper: #f7f8fa;
		--card: #ffffff;
		--surface: rgba(255, 255, 255, 0.88);
		--code-bg: rgba(17, 19, 24, 0.04);
		--ink: #111318;
		--ink-soft: rgba(17, 19, 24, 0.64);
		--hairline: rgba(17, 19, 24, 0.1);
		--rule: rgba(17, 19, 24, 0.18);
		--hover: rgba(17, 19, 24, 0.05);
		--accent: #175cd3;
		--mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		display: flex;
		min-height: 100vh;
		background: var(--paper);
		color: var(--ink);
		font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}

	/* ---- Sidebar ---- */
	.sidebar {
		position: fixed;
		top: 0;
		left: 0;
		width: 244px;
		height: 100vh;
		display: flex;
		flex-direction: column;
		padding: 22px 0;
		background: var(--card);
		border-right: 1px solid var(--hairline);
		overflow-y: auto;
		z-index: 50;
	}

	.sidebar-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 18px 18px;
		border-bottom: 1px solid var(--hairline);
		margin-bottom: 12px;
	}

	.sidebar-brand {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		text-decoration: none;
		color: var(--ink);
	}
	.sidebar-brand img {
		border-radius: 4px;
		display: block;
	}

	.sidebar-logo {
		font-size: 0.92rem;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.sidebar-nav {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 0 10px;
	}

	.nav-link {
		display: block;
		padding: 7px 11px;
		font-size: 0.84rem;
		color: var(--ink-soft);
		text-decoration: none;
		border-radius: 8px;
		transition: color 0.14s ease, background 0.14s ease;
	}

	.nav-link:hover {
		color: var(--ink);
		background: var(--hover);
	}

	.nav-link.active {
		color: var(--ink);
		background: var(--paper);
		box-shadow: inset 0 0 0 1px var(--hairline);
		font-weight: 600;
	}

	.sidebar-footer {
		padding: 14px 16px 0;
		border-top: 1px solid var(--hairline);
		margin-top: 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.sidebar-theme-toggle {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 6px 11px;
		border-radius: 999px;
		border: 1px solid var(--hairline);
		background: var(--paper);
		color: var(--ink-soft);
		font: inherit;
		font-size: 12px;
		font-weight: 500;
		cursor: pointer;
		margin-bottom: 4px;
		align-self: flex-start;
		transition: color 0.14s ease, border-color 0.14s ease;
	}
	.sidebar-theme-toggle:hover {
		color: var(--ink);
		border-color: var(--rule);
	}

	.back-link {
		font-size: 0.78rem;
		color: var(--ink-soft);
		text-decoration: none;
		transition: color 0.14s;
	}
	.back-link:hover {
		color: var(--ink);
	}

	/* ---- Content ---- */
	.docs-content {
		margin-left: 244px;
		flex: 1;
		min-width: 0;
		padding: 48px 56px 88px;
		max-width: calc(760px + 244px + 112px);
	}

	/* ---- Mobile ---- */
	.mobile-menu-btn {
		display: none;
		position: fixed;
		top: 14px;
		left: 14px;
		z-index: 60;
		width: 36px;
		height: 36px;
		font-size: 1.1rem;
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 10px;
		color: var(--ink);
		cursor: pointer;
	}

	@media (max-width: 768px) {
		.mobile-menu-btn {
			display: flex;
			align-items: center;
			justify-content: center;
		}
		.sidebar {
			transform: translateX(-100%);
			transition: transform 200ms ease;
		}
		.sidebar.open {
			transform: translateX(0);
		}
		.docs-content {
			margin-left: 0;
			padding: 60px 20px 64px;
		}
	}

	/* ---- Prose styling (unified with Paper Glass & themes) ---- */
	.docs-content :global(h1) {
		font-size: 2rem;
		font-weight: 600;
		letter-spacing: -0.03em;
		margin: 0 0 8px;
		color: var(--ink);
	}

	.docs-content :global(.subtitle) {
		font-size: 1rem;
		color: var(--ink-soft);
		margin: 0 0 36px;
		line-height: 1.6;
	}

	.docs-content :global(h2) {
		font-size: 1.32rem;
		font-weight: 600;
		margin: 44px 0 14px;
		color: var(--ink);
		letter-spacing: -0.02em;
	}

	.docs-content :global(h3) {
		font-size: 1.04rem;
		font-weight: 600;
		margin: 28px 0 10px;
		color: var(--ink);
	}

	.docs-content :global(p) {
		font-size: 0.92rem;
		line-height: 1.7;
		color: var(--ink-soft);
		margin: 0 0 16px;
	}

	.docs-content :global(strong) {
		color: var(--ink);
	}

	.docs-content :global(a) {
		color: var(--accent);
		text-decoration: none;
		text-underline-offset: 2px;
	}
	.docs-content :global(a:hover) {
		text-decoration: underline;
	}

	.docs-content :global(code) {
		font-family: var(--mono);
		font-size: 0.83em;
		background: var(--code-bg);
		padding: 2px 6px;
		border-radius: 5px;
		color: var(--ink);
	}

	.docs-content :global(pre) {
		position: relative;
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 12px;
		padding: 14px 44px 14px 18px;
		overflow-x: auto;
		margin: 0 0 20px;
		line-height: 1.6;
		tab-size: 2;
		-moz-tab-size: 2;
	}

	.docs-content :global(pre code) {
		background: none;
		padding: 0;
		font-size: 0.8rem;
		color: var(--ink);
	}

	.docs-content :global(.docs-copy-btn) {
		position: absolute;
		top: 9px;
		right: 9px;
		width: 28px;
		height: 28px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border-radius: 8px;
		border: 1px solid var(--hairline);
		background: var(--paper);
		color: var(--ink-soft);
		cursor: pointer;
		transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
	}
	.docs-content :global(.docs-copy-btn:hover) {
		color: var(--ink);
		border-color: var(--rule);
	}
	.docs-content :global(.docs-copy-btn.copied) {
		color: var(--accent);
		border-color: var(--accent);
	}

	.docs-content :global(table) {
		width: 100%;
		max-width: 100%;
		border-collapse: collapse;
		margin: 0 0 24px;
		font-size: 0.84rem;
	}

	.docs-content :global(th) {
		text-align: left;
		padding: 8px 12px;
		font-weight: 600;
		color: var(--ink);
		border-bottom: 1px solid var(--rule);
		white-space: nowrap;
	}

	.docs-content :global(td) {
		padding: 8px 12px;
		color: var(--ink-soft);
		border-bottom: 1px solid var(--hairline);
		vertical-align: top;
	}

	.docs-content :global(td code) {
		font-size: 0.78rem;
		white-space: nowrap;
	}
	/* Long string unions ('a' | 'b' | …) in the description column wrap between members. */
	.docs-content :global(td:last-child code) {
		white-space: normal;
	}

	.docs-content :global(ul),
	.docs-content :global(ol) {
		padding-left: 24px;
		margin: 0 0 16px;
	}

	.docs-content :global(li) {
		font-size: 0.92rem;
		line-height: 1.7;
		color: var(--ink-soft);
		margin-bottom: 6px;
	}

	.docs-content :global(hr) {
		border: none;
		border-top: 1px solid var(--hairline);
		margin: 40px 0;
	}

	.docs-content :global(.callout) {
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 12px;
		padding: 14px 18px;
		margin: 0 0 20px;
		font-size: 0.86rem;
		color: var(--ink-soft);
		line-height: 1.65;
	}

	.docs-content :global(.callout strong) {
		color: var(--ink);
	}

	@media (max-width: 640px) {
		.docs-content :global(table:not([data-mobile-labels='true'])) {
			display: block;
			overflow-x: auto;
			overscroll-behavior-x: contain;
			-webkit-overflow-scrolling: touch;
		}
		.docs-content :global(table[data-mobile-labels='true']) {
			display: block;
			margin: 0 0 24px;
			border-collapse: separate;
			border-spacing: 0;
		}
		.docs-content :global(table[data-mobile-labels='true'] thead) {
			display: none;
		}
		.docs-content :global(table[data-mobile-labels='true'] tbody) {
			display: block;
		}
		.docs-content :global(table[data-mobile-labels='true'] tr) {
			display: block;
			padding: 10px 12px;
			margin: 0 0 12px;
			background: var(--card);
			border: 1px solid var(--hairline);
			border-radius: 10px;
		}
		.docs-content :global(table[data-mobile-labels='true'] td) {
			display: grid;
			grid-template-columns: minmax(5.5rem, 34%) minmax(0, 1fr);
			gap: 12px;
			padding: 6px 0;
			border: 0;
		}
		.docs-content :global(table[data-mobile-labels='true'] td::before) {
			content: attr(data-label);
			color: var(--ink-soft);
			font-size: 0.72rem;
			font-weight: 600;
		}
		.docs-content :global(table[data-mobile-labels='true'] td:first-child) {
			grid-template-columns: 1fr;
			gap: 4px;
			padding-bottom: 8px;
			margin-bottom: 2px;
			border-bottom: 1px solid var(--hairline);
		}
		.docs-content :global(table[data-mobile-labels='true'] td code) {
			white-space: normal;
			overflow-wrap: anywhere;
		}
		.docs-content :global(table[data-mobile-labels='true'] td:first-child code) {
			width: max-content;
			max-width: 100%;
			white-space: nowrap;
			overflow-wrap: normal;
		}
	}
</style>
