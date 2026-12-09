<script lang="ts">
	import { base } from '$app/paths';
	import SeoHead from '../../../components/SeoHead.svelte';
	import { breadcrumbGraph, howToNode } from '../../../components/seo.js';

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const STYLE_OPEN = '<' + 'style>';
	const STYLE_CLOSE = '</' + 'style>';

	const PAGE_WRAPPER = `${SCRIPT_OPEN}
  import { FluidBackground } from 'svelte-fluid';
${SCRIPT_CLOSE}

<FluidBackground
  class="page-fluid"
  exclude=".nav, .panel"
  excludeRadius={12}
  splatOnHover
  minContrast={4.5}
  contrastColor={{ r: 247, g: 248, b: 250 }}
  backColor={{ r: 247, g: 248, b: 250 }}
  maxPixelRatio={1.5}
>
  <nav class="nav">Navigation</nav>
  <main class="content">
    <h1>Interactive fluid background</h1>
    <section class="panel">Fluid flows around this card.</section>
  </main>
</FluidBackground>

${STYLE_OPEN}
  :global(.page-fluid) { min-height: 100vh; isolation: isolate; }
  .nav, .panel { position: relative; z-index: 2; pointer-events: auto; }
${STYLE_CLOSE}`;

	const SVG_CUTOUT = `${SCRIPT_OPEN}
  import { FluidBackground } from 'svelte-fluid';
${SCRIPT_CLOSE}

<FluidBackground splatOnHover>
  <div
    data-fluid-exclude-path="M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4 Z"
    data-fluid-exclude-viewbox="0 0 100 100"
    style="width: 220px; height: 220px; margin: 4rem auto"
  ></div>
</FluidBackground>`;
</script>

<SeoHead
	title="Interactive Fluid Background for Svelte 5 — svelte-fluid"
	description="Wrap a Svelte 5 or SvelteKit page in a full-viewport WebGL fluid background with DOM exclusion zones, SVG cutouts, and WCAG contrast enforcement."
	markdownHref="/docs/recipes/fluid-background.md"
	jsonLd={[
		howToNode({
			name: 'Add an interactive WebGL fluid background with DOM exclusions in Svelte 5',
			description:
				'Wrap page content in FluidBackground so fluid flows across open space while excluding nav bars, cards, and non-rectangular SVG shapes.',
			path: '/docs/recipes/fluid-background',
			steps: [
				{
					name: 'Wrap page content in FluidBackground',
					text: 'Place your nav and main content inside <FluidBackground exclude=".nav, .panel" splatOnHover>.'
				},
				{
					name: 'Restore pointer events on interactive children',
					text: 'Add pointer-events: auto on links, buttons, nav bars, and interactive panels; keep open page backgrounds transparent.'
				},
				{
					name: 'Optional non-rectangular cutouts',
					text: 'Add data-fluid-exclude-path and data-fluid-exclude-viewbox to any descendant to carve circular, ring, or arbitrary SVG obstacles.'
				}
			]
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Fluid background', path: '/docs/recipes/fluid-background' }
		])
	]}
/>

<h1>Interactive fluid background</h1>
<p class="subtitle">
	Full-viewport WebGL fluid behind page content, with live DOM exclusion zones and automatic WCAG contrast clamping.
</p>

<h2 id="wrapper">Page wrapper with rectangular exclusions</h2>

<p>
	<code>&lt;FluidBackground&gt;</code> fixes its canvas at <code>z-index: 0</code> and renders slotted
	children in a <code>pointer-events: none</code> layer above it so open space feeds pointer motion to
	the solver. Keep open containers transparent and restore <code>pointer-events: auto</code> on controls.
</p>

<pre><code>{PAGE_WRAPPER}</code></pre>

<h2 id="cutouts">Non-rectangular SVG cutouts</h2>

<p>
	To carve a circle, annulus, or custom SVG silhouette out of the background fluid without matching
	<code>exclude</code>, place <code>data-fluid-exclude-path</code> and
	<code>data-fluid-exclude-viewbox</code> on any descendant inside <code>&lt;FluidBackground&gt;</code>.
</p>

<pre><code>{SVG_CUTOUT}</code></pre>

<h2 id="notes">Notes</h2>

<ul>
	<li>
		<strong>Scope of <code>exclude</code>.</strong> The selector queries only descendants inside
		<code>&lt;FluidBackground&gt;</code>, not sibling elements or the whole document.
	</li>
	<li>
		<strong>Contrast floor.</strong> Set <code>minContrast=&#123;4.5&#125;</code> and
		<code>contrastColor</code> to prevent dye from washing out body text on light or dark themes.
	</li>
	<li>
		<strong>DPR budget.</strong> A full-viewport fluid background rarely needs native 3× DPR; passing
		<code>maxPixelRatio=&#123;1.5&#125;</code> cuts fragment fill work on high-DPI screens.
	</li>
	<li>
		<strong>Reference.</strong> Full prop table in
		<a href="{base}/docs/components#fluidbackground">Components</a> and
		<a href="{base}/docs/configuration">Configuration</a>.
	</li>
</ul>
