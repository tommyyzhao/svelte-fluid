<script lang="ts">
	import { base } from '$app/paths';
	import { FluidButton } from '$lib/index.js';
	import SplashCursor from '../../../../../registry/splash-cursor/SplashCursor.svelte';
	import SeoHead from '../../../components/SeoHead.svelte';
	import { breadcrumbGraph, howToNode } from '../../../components/seo.js';

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const STYLE_OPEN = '<' + 'style>';
	const STYLE_CLOSE = '</' + 'style>';

	let demo = $state(false);

	const SNIPPET = `${SCRIPT_OPEN}
  import { Fluid } from 'svelte-fluid';
${SCRIPT_CLOSE}

<div class="splash-cursor" aria-hidden="true">
  <Fluid transparent pointerTarget="window" splatOnHover bloom={false} sunrays={false}
    densityDissipation={2} velocityDissipation={2} pressure={0.1} curl={3} splatRadius={0.25} />
</div>

${STYLE_OPEN}
  .splash-cursor { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }
${STYLE_CLOSE}`;

	// Vite's TS dependency scanner mistakes literal snippet imports for real imports.
	const USAGE = `${SCRIPT_OPEN}
  ${'import'} SplashCursor from '$lib/components/splash-cursor/SplashCursor.svelte';
${SCRIPT_CLOSE}

<SplashCursor />`;
</script>

<SeoHead
	title="Splash cursor for Svelte 5 — svelte-fluid"
	description="A full-viewport, transparent, pointer-following fluid splash cursor for Svelte 5 and SvelteKit on WebGL. Copy-paste snippet or shadcn-svelte install."
	markdownHref="/docs/recipes/splash-cursor.md"
	jsonLd={[
		howToNode({
			name: 'Add a WebGL fluid splash cursor in Svelte 5',
			description: 'Add a full-viewport, transparent, pointer-following fluid splash cursor to Svelte 5 or SvelteKit using svelte-fluid.',
			path: '/docs/recipes/splash-cursor',
			steps: [
				{ name: 'Install svelte-fluid or add via shadcn-svelte', text: 'Run npx shadcn-svelte@latest add https://svelte-fluid.dev/r/splash-cursor.json or npm install svelte-fluid.' },
				{ name: 'Mount SplashCursor once in your root layout', text: 'Render <SplashCursor /> or a fixed pointer-events:none wrapper around <Fluid transparent pointerTarget="window" splatOnHover />.' }
			]
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Splash cursor', path: '/docs/recipes/splash-cursor' }
		])
	]}
/>

{#if demo}<SplashCursor />{/if}

<h1>Splash cursor for Svelte</h1>
<p class="subtitle">A full-viewport fluid trail that follows the pointer.</p>

<div class="demo-row">
	<FluidButton
		variant={demo ? 'primary' : 'secondary'}
		shape="pill"
		size="sm"
		motion="hover"
		active={demo}
		aria-pressed={demo}
		onclick={() => (demo = !demo)}
	>
		{demo ? 'Turn demo off' : 'Turn demo on'}
	</FluidButton>
	<span>Renders nothing under <code>prefers-reduced-motion</code>.</span>
</div>

<h2 id="install">Install with shadcn-svelte</h2>

<pre><code>npx shadcn-svelte@latest add https://svelte-fluid.dev/r/splash-cursor.json</code></pre>

<p>
	Adds <code>SplashCursor.svelte</code> to your components folder and installs <code>svelte-fluid</code>. Render it once, for example in the root <code>+layout.svelte</code>:
</p>

<pre><code>{USAGE}</code></pre>

<p>
	Any <code>&lt;Fluid&gt;</code> prop passes through:
	<code>&lt;SplashCursor splatRadius=&#123;0.12&#125; densityDissipation=&#123;1&#125; /&gt;</code>.
</p>

<h2 id="snippet">Copy-paste snippet</h2>

<p>Requires <code>svelte-fluid</code> and Svelte 5.</p>

<pre><code>{SNIPPET}</code></pre>

<h2 id="notes">Notes</h2>

<ul>
	<li>
		<strong>Pointer events.</strong> The wrapper is <code>pointer-events: none</code>, so all input reaches your page. <code>pointerTarget="window"</code> makes the engine listen on <code>window</code>.
	</li>
	<li>
		<strong>z-index.</strong> <code>9999</code> draws the splash over everything, including modals. Lower it
		(for example <code>z-index: 0</code> on a page with an opaque background layer) to draw it behind
		content.
	</li>
	<li>
		<strong>Transparency.</strong> <code>transparent</code> composites the dye with premultiplied alpha over your page. Lower <code>densityDissipation</code> for longer trails.
	</li>
	<li>
		<strong>Cost.</strong> One viewport-sized canvas; <code>bloom</code> and <code>sunrays</code> are off. It renders at native DPR; pass <code>maxPixelRatio=&#123;2&#125;</code> to cap it.
	</li>
</ul>

<h2 id="fallback">Fallback behavior</h2>

<ul>
	<li>
		No WebGL, or no half-float texture support: <code>&lt;Fluid&gt;</code> renders its inert fallback, which
		is transparent here, so the page is unchanged and nothing intercepts input. Use
		<code>isWebGLAvailable()</code> to branch on support yourself.
	</li>
	<li>
		<code>prefers-reduced-motion: reduce</code>: the shadcn wrapper renders nothing. In the raw snippet,
		wrap the block in your own <code>matchMedia</code> check.
	</li>
	<li>
		The effect is decorative: the wrapper is <code>aria-hidden</code> and never takes focus.
	</li>
	<li>SSR-safe: the engine starts in <code>onMount</code>; the server renders only the empty wrapper.</li>
</ul>

<p>
	See also <a href="{base}/docs/components#fluidbackground"><code>FluidBackground</code></a> and <a href="{base}/docs/configuration">Configuration</a>.
</p>

<style>
	.demo-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin: 0 0 18px;
		font-size: 0.92rem;
		color: var(--ink-soft);
	}
</style>
