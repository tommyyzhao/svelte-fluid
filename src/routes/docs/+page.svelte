<script lang="ts">
	import { base } from '$app/paths';
	import SeoHead from '../components/SeoHead.svelte';
	import { breadcrumbGraph, faqNode, techArticleNode } from '../components/seo.js';

	const FAQ_ITEMS = [
		{
			question: 'Is svelte-fluid SSR-safe in SvelteKit?',
			answer:
				'Yes. All WebGL context creation and animation loops are deferred to onMount, so server-side rendering and static prerendering produce clean HTML without accessing browser globals.'
		},
		{
			question: 'What happens if WebGL is unavailable or disabled?',
			answer:
				'Fluid components never throw on missing WebGL. They render a fallback snippet if supplied, else a poster image, else the solid backColor with a visually-hidden message. FluidButton, MetaballButton, and the seven interface primitives fall back to plain styled native HTML controls.'
		},
		{
			question: 'How many fluid canvases can I put on one page?',
			answer:
				'The first eight eligible WebGL2 Fluid canvases own dedicated contexts; additional WebGL2 canvases share a single host context and shader cache alongside FluidButton, MetaballButton, and all interface primitives. Add lazy={true} or lazy="once" on long pages to bound live GPU memory.'
		},
		{
			question: 'Can I use the fluid engine without Svelte?',
			answer:
				'Yes. Import FluidEngine or MetaballEngine from svelte-fluid/engine — a standalone TypeScript entrypoint with zero runtime dependencies that never loads .svelte files.'
		},
		{
			question: 'When should I use svelte-fluid instead of Three.js or a custom WebGL shader?',
			answer:
				'Use svelte-fluid when you want a self-contained, zero-dependency 2D Navier-Stokes fluid solver, container SDF masking, liquid-glass refraction, image distortion, or fluid UI primitives out of the box with Svelte 5 reactivity. Use Three.js or a custom renderer when you need full 3D scene graphs, meshes, or custom lighting pipelines.'
		}
	];

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const VISIBLE_STARTER = `<div style="width: 100%; height: 400px">
  <Fluid
    seed={42}
    initialSplatCount={20}
    autoSplatRate={0.25}
    autoSplatCount={2}
    densityDissipation={0.35}
    velocityDissipation={0.08}
    curl={45}
    splatRadius={0.35}
    bloomIntensity={1.2}
    sunraysWeight={0.6}
    backColor={{ r: 6, g: 10, b: 26 }}
  />
</div>`;
</script>

<SeoHead
	title="Getting Started — svelte-fluid"
	description="Install and use svelte-fluid in Svelte 5 and SvelteKit: interactive WebGL fluid backgrounds, liquid-glass buttons, shaped containers, presets, and FAQ."
	markdownHref="/llms.txt"
	jsonLd={[
		techArticleNode({
			headline: 'Getting Started with svelte-fluid',
			description: 'Install and use svelte-fluid in Svelte 5 and SvelteKit.',
			path: '/docs'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' }
		]),
		faqNode(FAQ_ITEMS)
	]}
/>

<h1>Getting Started</h1>

<h2>Install</h2>

<pre><code>npm install svelte-fluid</code></pre>

<pre><code>bun add svelte-fluid
pnpm add svelte-fluid
yarn add svelte-fluid</code></pre>

<p>Requires <strong>Svelte 5</strong>. No runtime dependencies.</p>

<h2>Your first fluid</h2>

<p><code>&lt;Fluid&gt;</code> fills its parent, so give the parent a size.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} Fluid {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;div style="width: 100%; height: 400px"&gt;
  &lt;Fluid /&gt;
&lt;/div&gt;</code></pre>

<p>A starter config that keeps moving without input:</p>

<pre><code>{VISIBLE_STARTER}</code></pre>

<h2>Use a preset</h2>

<p>Presets are <code>&lt;Fluid&gt;</code> wrappers with a fixed config. No props required:</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} LavaLamp, Plasma, Aurora {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;!-- Warm blobs in a glass vessel --&gt;
&lt;LavaLamp /&gt;

&lt;!-- Rapid color jets with vivid bloom --&gt;
&lt;Plasma /&gt;

&lt;!-- Northern-lights ribbons --&gt;
&lt;Aurora /&gt;</code></pre>

<p>See all 14 presets on the <a href="{base}/docs/presets">Presets</a> page.</p>

<h2>Customize</h2>

<pre><code>&lt;Fluid
  curl={'{'}30{'}'}
  splatRadius={'{'}0.3{'}'}
  splatForce={'{'}8000{'}'}
  densityDissipation={'{'}0.5{'}'}
  velocityDissipation={'{'}0.3{'}'}
  bloom
  shading
  colorful
/&gt;</code></pre>

<p>All 90+ props: <a href="{base}/docs/configuration">Configuration</a>.</p>

<h2>Container shapes</h2>

<p>The boundary is a physical wall, not a visual clip.</p>

<pre><code>&lt;Fluid containerShape={'{'}{'{'} type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 {'}'}{'}'}  /&gt;

&lt;Fluid containerShape={'{'}{'{'} type: 'roundedRect', cx: 0.5, cy: 0.5,
  halfW: 0.35, halfH: 0.4, cornerRadius: 0.06 {'}'}{'}'}  /&gt;</code></pre>

<p>Types: <code>circle</code>, <code>frame</code>, <code>roundedRect</code>, <code>annulus</code>, <code>svgPath</code>. See <a href="{base}/docs/shapes">Container Shapes</a>.</p>

<h2>Components</h2>

<table>
	<thead>
		<tr>
			<th>Component</th>
			<th>What it does</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code><a href="{base}/docs/components#fluid">&lt;Fluid&gt;</a></code></td>
			<td>The simulation canvas. Takes every FluidConfig prop.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluidbutton">&lt;FluidButton&gt;</a></code></td>
			<td>Native button or link with a live fluid core behind liquid glass.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#metaballbutton">&lt;MetaballButton&gt;</a></code></td>
			<td>Native button or link backed by a Rayleigh–Lamb capillary metaball droplet.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluidbackground">&lt;FluidBackground&gt;</a></code></td>
			<td>Full-viewport fluid behind page content with DOM exclusion zones.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluidreveal">&lt;FluidReveal&gt;</a></code></td>
			<td>Fluid as an opacity mask over your content.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluiddistortion">&lt;FluidDistortion&gt;</a></code></td>
			<td>Fluid warps an image.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluidstick">&lt;FluidStick&gt;</a></code></td>
			<td>Dye clings to text or an SVG path.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#fluidtext">&lt;FluidText&gt;</a></code></td>
			<td>Fluid confined inside text letterforms.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#inkpaper">&lt;InkPaper&gt;</a></code></td>
			<td>Paper that takes watercolour strokes.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#liquidbutton">&lt;LiquidButton&gt;</a></code></td>
			<td>Deprecated; use <code>FluidButton</code>. Native button with a liquid surface.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#liquidsegmented">&lt;LiquidSegmented&gt;</a></code></td>
			<td>Native radio group; the selected option sits on a liquid lens.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#liquiddropzone">&lt;LiquidDropZone&gt;</a></code></td>
			<td>Native file picker and drop target with a meniscus along its edge.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#liquidcaustics">&lt;LiquidCaustics&gt;</a></code></td>
			<td>Caustic light over live content.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#liquidtoggle">&lt;LiquidToggle&gt;</a></code></td>
			<td>Native checkbox switch with a sliding liquid lens.</td>
		</tr>
		<tr>
			<td><code><a href="{base}/docs/components#enameltext">&lt;EnamelText&gt;</a></code></td>
			<td>Display text in glazed enamel that dents under a press.</td>
		</tr>
	</tbody>
</table>

<p>Programmatic control: <a href="{base}/docs/api">API Reference</a>.</p>

<h2>Recipes</h2>

<ul>
	<li><a href="{base}/docs/recipes/splash-cursor">Splash cursor</a> — full-viewport pointer-following fluid trail (copy-paste or shadcn-svelte)</li>
	<li><a href="{base}/docs/recipes/fluid-background">Fluid background</a> — page wrapper with DOM exclusions, SVG cutouts, and contrast floor</li>
	<li><a href="{base}/docs/recipes/liquid-glass-buttons">Liquid glass &amp; metaball buttons</a> — <code>FluidButton</code>, <code>MetaballButton</code>, and dense-toolbar WebGL budgets</li>
	<li><a href="{base}/docs/recipes/image-distortion-reveal">Image distortion &amp; fluid reveal</a> — pressure/acceleration/velocity warps and wipe covers</li>
</ul>

<h2>FAQ &amp; trade-offs</h2>

{#each FAQ_ITEMS as item (item.question)}
	<h3>{item.question}</h3>
	<p>{item.answer}</p>
{/each}
