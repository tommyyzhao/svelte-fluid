<script lang="ts">
	import { base } from '$app/paths';
	import { FluidButton, MetaballButton } from '$lib/index.js';
	import SeoHead from '../../../components/SeoHead.svelte';
	import { breadcrumbGraph, howToNode } from '../../../components/seo.js';

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';

	const FLUID_BUTTON_SNIPPET = `${SCRIPT_OPEN}
  import { FluidButton } from 'svelte-fluid';
  let count = $state(0);
${SCRIPT_CLOSE}

<!-- Hero button with live Navier-Stokes fluid behind refracting glass -->
<FluidButton variant="primary" motion="ambient" onclick={() => count++}>
  Clicks: {count}
</FluidButton>

<!-- Dense toolbar icon button: glass optics with zero WebGL simulation cost -->
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play" onclick={() => count++}>
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
</FluidButton>`;

	const METABALL_SNIPPET = `${SCRIPT_OPEN}
  import { MetaballButton } from 'svelte-fluid';
${SCRIPT_CLOSE}

<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>
  Liquid Glass
</MetaballButton>

<MetaballButton look="mercury" material="mercury" cursorMode="attract" pinchOff>
  Chrome
</MetaballButton>

<MetaballButton look="gel" material="jelly" accent="#2484f5">
  Tinted Gel
</MetaballButton>`;
</script>

<SeoHead
	title="Liquid Glass & Metaball Buttons for Svelte 5 — svelte-fluid"
	description="Build Snell-refracting liquid-glass buttons (FluidButton) and Rayleigh-Lamb capillary metaball buttons (MetaballButton) in Svelte 5 on a shared WebGL2 context."
	markdownHref="/docs/recipes/liquid-glass-buttons.md"
	jsonLd={[
		howToNode({
			name: 'Build liquid-glass and metaball buttons in Svelte 5',
			description:
				'Use FluidButton and MetaballButton for refracting liquid-glass and capillary droplet controls with native button/link semantics and automatic WebGL fallback.',
			path: '/docs/recipes/liquid-glass-buttons',
			steps: [
				{
					name: 'Use FluidButton for glass-bezel buttons and links',
					text: 'Render <FluidButton variant="primary"> for hero actions or <FluidButton fluid={false} shape="circle" size="icon" aria-label="..."> for dense toolbars.'
				},
				{
					name: 'Use MetaballButton for deforming droplet controls',
					text: 'Choose look ("glass", "mercury", "gel", or "fluid") and material ("water", "mercury", "jelly", or "honey") with attract/repel cursor interaction.'
				}
			]
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Liquid glass & metaball buttons', path: '/docs/recipes/liquid-glass-buttons' }
		])
	]}
/>

<h1>Liquid glass &amp; metaball buttons</h1>
<p class="subtitle">
	Native <code>&lt;button&gt;</code> and <code>&lt;a href&gt;</code> controls on the shared WebGL2 host
	context, with automatic plain-control fallback and <code>prefers-reduced-motion</code> support.
</p>

<div class="live-row">
	<FluidButton variant="primary" motion="ambient">FluidButton</FluidButton>
	<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Metaball Glass</MetaballButton>
	<MetaballButton look="mercury" material="mercury" cursorMode="attract" pinchOff>Chrome</MetaballButton>
</div>

<h2 id="fluid-button">Liquid-glass FluidButton</h2>

<p>
	<code>&lt;FluidButton&gt;</code> renders a real button (or anchor when <code>href</code> is set) with
	Snell's-law bezel refraction, chromatic dispersion, and an optional Navier–Stokes fluid core. Use
	<code>fluid=&#123;false&#125;</code> on repeated utility actions to keep GPU cost near zero.
</p>

<pre><code>{FLUID_BUTTON_SNIPPET}</code></pre>

<h2 id="metaball-button">Capillary MetaballButton</h2>

<p>
	<code>&lt;MetaballButton&gt;</code> simulates a deforming droplet with Rayleigh–Lamb capillary modes
	and Plateau–Rayleigh neck pinch-off recoil across four looks (<code>glass</code>, <code>mercury</code>,
	<code>gel</code>, <code>fluid</code>) and four physical materials (<code>water</code>,
	<code>mercury</code>, <code>jelly</code>, <code>honey</code>).
</p>

<pre><code>{METABALL_SNIPPET}</code></pre>

<h2 id="notes">Notes</h2>

<ul>
	<li>
		<strong>Shared WebGL2 host.</strong> Every <code>FluidButton</code> and <code>MetaballButton</code>
		shares one WebGL2 context, so pages with many buttons never hit the browser context limit.
	</li>
	<li>
		<strong>Legibility on bright backdrops.</strong> Raise <code>glassAlpha</code> (0.3–0.5) and
		<code>frostiness</code> (px) when button labels sit over high-contrast imagery.
	</li>
	<li>
		<strong>Prefer over LiquidButton.</strong> <code>LiquidButton</code> is deprecated in favour of
		<code>FluidButton</code>. See all props in <a href="{base}/docs/components#fluidbutton">Components</a>.
	</li>
</ul>

<style>
	.live-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px;
		margin: 18px 0 28px;
	}
</style>
