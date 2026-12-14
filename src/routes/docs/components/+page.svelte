<script lang="ts">
	import { base } from '$app/paths';
	import { FluidButton, LiquidContainer, MetaballButton, MetaballContainer, LiquidToggle, LiquidButton, LiquidCaustics, LiquidDropZone, LiquidSegmented, InkPaper, EnamelText } from '$lib/index.js';
	import SeoHead from '../../components/SeoHead.svelte';
	import { breadcrumbGraph, techArticleNode } from '../../components/seo.js';

	let segmented = $state('week');
	let toggleOn = $state(false);
	let dropped = $state('none yet');

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const FLUID_BTN_EXAMPLE = `${SCRIPT_OPEN}
  import { FluidButton } from 'svelte-fluid';
${SCRIPT_CLOSE}

<FluidButton variant="primary" motion="ambient">Get started</FluidButton>
<FluidButton variant="secondary">Washed-out secondary</FluidButton>
<FluidButton variant="frosted" shape="squircle">Frosted glass</FluidButton>

<!-- Icon glass blob: no WebGL, the icon shows what it does -->
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
</FluidButton>

<!-- Text on glass: raise glassAlpha for legibility, frostiness for a softer backdrop -->
<FluidButton glassAlpha={0.4} frostiness={4}>Continue</FluidButton>`;
	const METABALL_BTN_EXAMPLE = `${SCRIPT_OPEN}
  import { MetaballButton } from 'svelte-fluid';
${SCRIPT_CLOSE}

<MetaballButton look="glass" material="water">Liquid Glass</MetaballButton>
<MetaballButton look="mercury" material="mercury">Chrome</MetaballButton>
<MetaballButton look="gel" material="jelly" accent="#2484f5">Tinted Gel</MetaballButton>
<MetaballButton look="fluid" material="water" cursorMode="attract" pinchOff>Fluid Core</MetaballButton>`;

	const LIQUID_CONTAINER_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidContainer } from 'svelte-fluid';
${SCRIPT_CLOSE}

<LiquidContainer as="section" variant="glass" shape="rounded" style="padding: 16px 20px;">
  <h3>Refracting Glass Panel</h3>
  <p>Non-clickable container with live Navier–Stokes wakes behind Snell-refracting glass.</p>
</LiquidContainer>`;

	const METABALL_CONTAINER_EXAMPLE = `${SCRIPT_OPEN}
  import { MetaballContainer } from 'svelte-fluid';
${SCRIPT_CLOSE}

<MetaballContainer as="nav" look="glass" shape="pill" pull={0.5} aria-label="Primary">
  <a href="/">Home</a>
  <a href="/docs">Docs</a>
</MetaballContainer>`;
	const INK_EXAMPLE = `${SCRIPT_OPEN}
  import { InkPaper } from 'svelte-fluid';
${SCRIPT_CLOSE}

<InkPaper paper="#f4ecdc" pigments={['#2549a8', '#e7b112']} brush={{ size: 28 }} style="height: 260px; padding: 1.5rem">
  <h3 data-ink-resist>Field notes</h3>
  <button data-ink-resist data-ink-wick="0">Keep dry</button>
</InkPaper>`;
	const BTN_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidButton } from 'svelte-fluid';
${SCRIPT_CLOSE}

<LiquidButton tone="auto" onclick={save}>Save changes</LiquidButton>`;
	const SEG_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidSegmented } from 'svelte-fluid';
  let range = $state('week');
${SCRIPT_CLOSE}

<LiquidSegmented
  name="range"
  legend="Time range"
  options={[
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' }
  ]}
  bind:value={range}
/>`;
	const DROP_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidDropZone } from 'svelte-fluid';
${SCRIPT_CLOSE}

<LiquidDropZone
  accept="image/*"
  multiple
  label="Choose images or drop them here"
  onfiles={(files) => upload(files)}
  announce={(files) => files.length + ' images ready'}
/>`;
	const CAU_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidCaustics } from 'svelte-fluid';
${SCRIPT_CLOSE}

<LiquidCaustics tone="dark" intensity={0.75} style="padding: 1.5rem; background: #14181f; color: #e8ecf4">
  <h3>Tide tables</h3>
  <p>Move the pointer or tab into the block.</p>
</LiquidCaustics>`;
	const TOGGLE_EXAMPLE = `${SCRIPT_OPEN}
  import { LiquidToggle } from 'svelte-fluid';
  let notifications = $state(false);
${SCRIPT_CLOSE}

<LiquidToggle bind:checked={notifications} onchange={(on) => save(on)}>Notifications</LiquidToggle>`;
	const ENAMEL_EXAMPLE = `${SCRIPT_OPEN}
  import { EnamelText } from 'svelte-fluid';
${SCRIPT_CLOSE}

<h2 style="font-size: 4rem; color: #d9462b">
  <EnamelText text="Harbour" />
</h2>`;
	const BACKGROUND_COMPOSITION_EXAMPLE = `${SCRIPT_OPEN}
  import { FluidBackground } from 'svelte-fluid';
${SCRIPT_CLOSE}

<FluidBackground class="fluid-screen" exclude=".site-nav, .panel" splatOnHover>
  <nav class="site-nav">...</nav>
  <main class="hero-copy">...</main>
  <section class="panel">...</section>
</FluidBackground>

<style>
  :global(.fluid-screen) {
    min-height: 100vh;
    isolation: isolate;
  }

  .site-nav,
  .panel {
    position: relative;
    z-index: 2;
    pointer-events: auto;
  }

  .hero-copy {
    position: relative;
    z-index: 1;
  }
</style>`;
</script>

<SeoHead
	title="Components — svelte-fluid"
	description="All fifteen svelte-fluid components — Fluid, FluidButton, MetaballButton, FluidBackground, FluidReveal, FluidDistortion, FluidStick, FluidText plus InkPaper, LiquidButton, LiquidSegmented, LiquidDropZone, LiquidCaustics, LiquidToggle and EnamelText."
	markdownHref="/docs/components.md"
	jsonLd={[
		techArticleNode({
			headline: 'Components — svelte-fluid',
			description: 'All fifteen Svelte 5 fluid components, liquid-glass and metaball buttons, and interface primitives.',
			path: '/docs/components'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Components', path: '/docs/components' }
		])
	]}
/>

<h1>Components</h1>
<p class="subtitle">Fifteen components. Six wrap the fluid engine; two are liquid-glass and capillary buttons; seven are interface primitives on a shared WebGL2 context.</p>

<ul class="component-index">
	<li>Fluid: <a href="#fluid">Fluid</a>, <a href="#fluidbackground">FluidBackground</a>, <a href="#fluidreveal">FluidReveal</a>, <a href="#fluiddistortion">FluidDistortion</a>, <a href="#fluidstick">FluidStick</a>, <a href="#fluidtext">FluidText</a></li>
	<li>Liquid Glass &amp; Metaball buttons &amp; containers: <a href="#fluidbutton">FluidButton</a>, <a href="#liquidcontainer">LiquidContainer</a>, <a href="#metaballbutton">MetaballButton</a>, <a href="#metaballcontainer">MetaballContainer</a></li>
	<li>Interface primitives: <a href="#inkpaper">InkPaper</a>, <a href="#liquidbutton">LiquidButton</a>, <a href="#liquidsegmented">LiquidSegmented</a>, <a href="#liquiddropzone">LiquidDropZone</a>, <a href="#liquidcaustics">LiquidCaustics</a>, <a href="#liquidtoggle">LiquidToggle</a>, <a href="#enameltext">EnamelText</a></li>
</ul>

<!-- ============================================================ -->
<h2 id="fluid">&lt;Fluid&gt;</h2>

<p><strong>Input:</strong> mouse, touch and pen drags (<code>pointerInput</code>); hover splats only with <code>splatOnHover</code>, never for touch; pen pressure scales force. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} Fluid {'}'} from 'svelte-fluid';
  import type {'{'} FluidHandle {'}'} from 'svelte-fluid';

  let fluidRef = $state&lt;{'{'} handle: FluidHandle {'}'} | undefined&gt;();
{SCRIPT_CLOSE}

&lt;button onclick={'{'}() =&gt; fluidRef?.handle.randomSplats(8){'}'}&gt;Splat&lt;/button&gt;

&lt;div style="height: 400px"&gt;
  &lt;Fluid bind:this={'{'}fluidRef{'}'} curl={'{'}30{'}'} bloom shading colorful /&gt;
&lt;/div&gt;</code></pre>

<p>Accepts all <a href="{base}/docs/configuration">FluidConfig</a> props plus:</p>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>width</code></td><td><code>number</code></td><td>—</td><td>Fixed width in CSS px. Omit to fill parent.</td></tr>
		<tr><td><code>height</code></td><td><code>number</code></td><td>—</td><td>Fixed height in CSS px. Omit to fill parent.</td></tr>
		<tr><td><code>maxPixelRatio</code></td><td><code>number | null</code></td><td><code>null</code></td><td>Cap physical pixels per CSS pixel. The default, <code>null</code>, uses native device DPR; pass e.g. <code>2</code> to cap on DPR 3+ displays. CSS quality tiers are unchanged.</td></tr>
		<tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on wrapper div.</td></tr>
		<tr><td><code>style</code></td><td><code>string</code></td><td>—</td><td>Inline style on wrapper div.</td></tr>
		<tr><td><code>lazy</code></td><td><code>boolean | 'once'</code></td><td><code>false</code></td><td>Defer engine until the element enters the viewport. <code>true</code> tears down when scrolled away; <code>'once'</code> constructs on first entry and keeps the simulation alive (auto-paused offscreen).</td></tr>
		<tr><td><code>autoPause</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Pause the RAF loop when not visible or tab is hidden.</td></tr>
		<tr><td><code>preferSharedContext</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Use the shared WebGL2 context instead of a dedicated context slot.</td></tr>
		<tr><td><code>fallback</code></td><td><code>Snippet&lt;[{'{'} reason {'}'}]&gt;</code></td><td>—</td><td>Custom UI rendered when WebGL is permanently unavailable. Receives the typed failure <code>reason</code>. Takes precedence over <code>poster</code>.</td></tr>
		<tr><td><code>poster</code></td><td><code>string</code></td><td>—</td><td>Static image (object-fit: cover) shown when WebGL is unavailable and no <code>fallback</code> is given.</td></tr>
		<tr><td><code>posterAlt</code></td><td><code>string</code></td><td><code>''</code></td><td>Alt text for <code>poster</code>; empty means decorative.</td></tr>
		<tr><td><code>fallbackText</code></td><td><code>string</code></td><td><em>see below</em></td><td>Visually-hidden message for the default fallback, discoverable by assistive tech (rendered alongside a <code>poster</code> too). Set <code>''</code> to suppress for purely decorative instances.</td></tr>
		<tr><td><code>onReady</code></td><td><code>() =&gt; void</code></td><td>—</td><td>Called after the engine is constructed and its first frame is scheduled; fires again when a <code>lazy</code> instance rebuilds. Throwing callbacks are caught and logged.</td></tr>
		<tr><td><code>onError</code></td><td><code>(error: Error) =&gt; void</code></td><td>—</td><td>Called when engine construction fails — a <code>WebGLUnavailableError</code> (check <code>.reason</code>) or another init error. Throwing callbacks are caught and logged.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>WebGL fallback:</strong> when WebGL is <em>permanently</em> unavailable (no WebGL, or no half-float texture support), <code>&lt;Fluid&gt;</code> renders your <code>fallback</code> snippet, else a <code>poster</code> image, else a <code>backColor</code> fill with a visually-hidden <code>fallbackText</code> (default: <em>"This animation requires WebGL, which isn't available in your browser."</em>). Transient failures, such as the browser's live-context cap on a dense <code>lazy</code> page, stay blank and retry on the next scroll. <code>transparent</code> stays see-through; <code>reveal</code> uses the cover color and shows the fallback on <em>any</em> failure, so hidden content is never exposed. For <code>distortion</code>, pass <code>poster=&#123;yourImageUrl&#125;</code>. <a href="{base}/docs/configuration"><code>requireHardwareAcceleration</code></a> also treats a software-only renderer as unavailable. <code>isWebGLAvailable()</code> is exported. A frame that throws at runtime is terminal: the engine is evicted, <code>onError</code> fires once, and the fallback appears with reason <code>'render-failed'</code>; it is never retried.
</div>

<div class="callout">
	<strong>Reduced motion:</strong> under <code>prefers-reduced-motion: reduce</code> every component settles the opening scene for a fixed 60 steps at 1/60 s, renders one finished frame, and stays still with no animation loop and no pointer response. <code>FluidReveal</code> drops its cover so content shows in full; auto-animation (<code>autoAnimate</code>) is skipped. The preference is followed live in both directions.
</div>

<p><code>bind:this</code> gives an object whose <code>handle</code> is a <a href="{base}/docs/api"><code>FluidHandle</code></a>.</p>

<!-- ============================================================ -->
<h2 id="fluidbackground">&lt;FluidBackground&gt;</h2>

<p>Wrap your page content in it. The canvas is fixed to the viewport, behind the content.</p>

<p><strong>Input:</strong> pointer events are read from <code>window</code>; the canvas never intercepts clicks or touch scrolling. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} FluidBackground {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;FluidBackground exclude=".card, .sidebar" splatOnHover colorful shading bloom&gt;
  &lt;!-- your page content --&gt;
&lt;/FluidBackground&gt;</code></pre>

<p>Elements inside the slot that match <code>exclude</code> become holes the fluid flows around, updated on scroll, resize and DOM mutation.</p>

<p>For a hole that is not a rectangle, put <code>data-fluid-exclude-path</code> (SVG path data) and <code>data-fluid-exclude-viewbox</code> (<code>"x y w h"</code>, default <code>"0 0 100 100"</code>) on an element in the slot. The path is fitted into the element's bounding box, centred at uniform scale, and only that outline blocks the fluid. It needs no <code>exclude</code> match, ignores <code>excludeRadius</code> and <code>excludePad</code>, and is skipped inside an element <code>exclude</code> already matches. <code>&lt;TeslaValve&gt;</code> with transparent walls publishes its channel outline this way.</p>

<div class="callout">
	<strong>Composition:</strong> slot content defaults to <code>pointer-events: none</code> so window-level pointer input keeps feeding the fluid. Restore <code>pointer-events: auto</code> on interactive descendants. Only elements inside the slot can match <code>exclude</code>.
</div>

<pre><code>{BACKGROUND_COMPOSITION_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>exclude</code></td><td><code>string</code></td><td>—</td><td>CSS selector, matched inside the slot only.</td></tr>
		<tr><td><code>excludeRadius</code></td><td><code>number</code></td><td><code>16</code></td><td>Border radius of exclusion zones in CSS px.</td></tr>
		<tr><td><code>excludePad</code></td><td><code>number</code></td><td><code>0</code></td><td>Padding around exclusion zones in CSS px.</td></tr>
		<tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on wrapper div.</td></tr>
		<tr><td><code>style</code></td><td><code>string</code></td><td>—</td><td>Inline style on wrapper div.</td></tr>
		<tr><td><code>minContrast</code></td><td><code>number</code></td><td><code>0</code> (off)</td><td>WCAG ratio the fluid must keep against <code>contrastColor</code>. Use <code>4.5</code> for body text.</td></tr>
		<tr><td><code>contrastColor</code></td><td><code>RGB</code></td><td>content's computed text colour</td><td>Text colour (0–255) to guarantee contrast against. Set it when text colours vary or change at runtime.</td></tr>
		<tr><td><code>splatOnHover</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Set <code>true</code> for immediate splatting on any hover. By default, <code>FluidBackground</code> splats on click/drag (<code>splatOnClick: true</code>) and activates hover autosplatting after resting still for <code>hoverDwellDelay</code> (<code>3</code> s), continuing for <code>hoverDwellDuration</code> (<code>3</code> s) once moving.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Contrast:</strong> with <code>minContrast={'{'}4.5{'}'}</code> every fluid pixel is lightened or darkened (hue kept) until it meets AA against the text colour; pixels that already pass are untouched. Glass presets are excluded because reflections composite after this pass. The text colour is read once on mount; pass <code>contrastColor</code> for theme switches or per-section colours.
</div>

<p>Defaults to <code>pointerTarget='window'</code>, <code>splatOnHover=true</code>, <code>splatRadius=0.075</code>, <code>splatForce=2000</code>, <code>velocityDissipation=0.45</code>, and <code>pressureIterations=10</code> (calibrated for a 64-grid full-viewport canvas). Also accepts <code>maxPixelRatio</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a href="{base}/docs/configuration">FluidConfig</a> props.</p>

<!-- ============================================================ -->
<h2 id="fluidreveal">&lt;FluidReveal&gt;</h2>

<p><strong>Input:</strong> touch is forced harder than mouse; the first pointer or touch interaction stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} FluidReveal {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;FluidReveal
  revealCoverImageUrl="/reveal-damask.svg"
  revealCoverFit="tile"
  revealCoverScale={'{'}0.65{'}'}
  revealSensitivity={'{'}0.24{'}'}
&gt;
  &lt;div&gt;Your hidden content here&lt;/div&gt;
&lt;/FluidReveal&gt;</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>revealSensitivity</code></td><td><code>number</code></td><td><code>0.1</code></td><td>Higher = less dye needed to reveal.</td></tr>
		<tr><td><code>revealCurve</code></td><td><code>number</code></td><td><code>0.5</code></td><td>Power exponent for reveal alpha. Higher = crisper edge.</td></tr>
		<tr><td><code>revealCoverImageUrl</code></td><td><code>string | null</code></td><td><code>null</code></td><td>URL of an image or texture for the top cover layer. Scratching fades cleanly to transparent unless a fringe/accent colour is explicitly set. Also used as default WebGL-unavailable poster.</td></tr>
		<tr><td><code>revealCoverFit</code></td><td><code>'cover' | 'contain' | 'tile'</code></td><td><code>'cover'</code></td><td>How the cover texture fits the canvas (<code>'tile'</code> repeats seamlessly at its natural aspect ratio).</td></tr>
		<tr><td><code>revealCoverScale</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Texture size multiplier (<code>&gt; 1</code> zooms in / larger tiles, <code>&lt; 1</code> shrinks / denser tiles).</td></tr>
		<tr><td><code>revealCoverColor</code></td><td><code>RGB</code></td><td><code>{'{'} r: 1, g: 1, b: 1 {'}'}</code></td><td>Solid cover colour (0–1 linear). Also fills while <code>revealCoverImageUrl</code> loads, on error, and in <code>'contain'</code> margins.</td></tr>
		<tr><td><code>revealAccentColor</code></td><td><code>RGB | null</code></td><td><code>{'{'} r: 0.05, g: 0.16, b: 0.32 {'}'}</code></td><td>Inner fringe at reveal edges, 0–1 linear. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td></tr>
		<tr><td><code>revealFringeColor</code></td><td><code>RGB | null</code></td><td><code>{'{'} r: 0.6, g: 0.7, b: 0.85 {'}'}</code></td><td>Outer fringe between cover and accent, 0–1 linear. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td></tr>
		<tr><td><code>fadeBack</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Revealed areas fade back to covered.</td></tr>
		<tr><td><code>densityDissipation</code></td><td><code>number</code></td><td>—</td><td>Per-frame multiplier here: 1.0 = permanent, 0.99 = slow fade. Overrides <code>fadeBack</code>.</td></tr>
		<tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Reveal along a looping path until the first interaction.</td></tr>
		<tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Speed multiplier.</td></tr>
	</tbody>
</table>

<p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a href="{base}/docs/configuration">FluidConfig</a> props.</p>

<p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p>

<div class="callout">
	<strong>Note:</strong> the canvas sits on top of the children, so links and buttons inside the slot get no pointer events.
</div>

<div class="callout">
	<strong>Contrast:</strong> fully revealed pixels (cover alpha under 0.1) keep at least 80% of your text's own contrast (measured, 5th percentile). The cover and fringe are <em>not</em> AA-guaranteed: do not put essential text only reachable through a half-revealed cover. Reduced-motion users get the content with no cover. Pick <code>revealCoverColor</code> and text colour as a pair with at least 4.5:1.
</div>

<!-- ============================================================ -->
<h2 id="fluiddistortion">&lt;FluidDistortion&gt;</h2>

<p><strong>Input:</strong> the first pointer or touch interaction stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} FluidDistortion {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;FluidDistortion src="/hero.jpg" width={'{'}640{'}'} height={'{'}360{'}'} distortionPower={'{'}0.4{'}'} intensity={'{'}24{'}'} /&gt;</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>src</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong></td></tr>
		<tr><td><code>distortionPower</code></td><td><code>number</code></td><td><code>0.4</code></td><td>0–1. Each <code>distortionField</code> is scaled to look comparably strong.</td></tr>
		<tr><td><code>distortionField</code></td><td><code>'pressure' | 'acceleration' | 'velocity'</code></td><td><code>'pressure'</code></td><td>What warps the image: pressure (bulges where fluid crowds, sinks into swirl centres), acceleration (moves only where the flow speeds up, slows or turns) or velocity (slides along the flow, the pre-1.4 look).</td></tr>
		<tr><td><code>intensity</code></td><td><code>number</code></td><td><code>24</code></td><td>How much dye each interaction injects.</td></tr>
		<tr><td><code>distortionFit</code></td><td><code>'cover' | 'contain'</code></td><td><code>'cover'</code></td><td></td></tr>
		<tr><td><code>distortionScale</code></td><td><code>number</code></td><td><code>1.0</code></td><td>&gt;1 zooms out, &lt;1 zooms in.</td></tr>
		<tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Distort along a looping path until the first interaction.</td></tr>
		<tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Speed multiplier.</td></tr>
		<tr><td><code>initialSplats</code></td><td><code>number</code></td><td><code>20</code></td><td>Random splats at startup; 0 starts undistorted.</td></tr>
		<tr><td><code>bleed</code></td><td><code>number</code></td><td><code>60</code></td><td>Extra canvas px beyond each visible edge, so velocity does not bounce at the boundary.</td></tr>
	</tbody>
</table>

<p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a href="{base}/docs/configuration">FluidConfig</a> props.</p>

<p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p>

<!-- ============================================================ -->
<h2 id="fluidstick">&lt;FluidStick&gt;</h2>

<p>Dye fades slower on the mask, and a small pressure push moves fluid around it.</p>

<p><strong>Input:</strong> hover splats are on by default; the first pointer activity stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} FluidStick {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;!-- Text mode --&gt;
&lt;FluidStick text="FLUID" font="900 120px sans-serif" /&gt;

&lt;!-- SVG path mode --&gt;
&lt;FluidStick d="M55 5 L25 45 L45 45 L20 95 L75 50 L55 50 L80 5 Z" /&gt;</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>text</code></td><td><code>string</code></td><td>—</td><td>Mask text.</td></tr>
		<tr><td><code>font</code></td><td><code>string</code></td><td><code>'bold 72px sans-serif'</code></td><td></td></tr>
		<tr><td><code>d</code></td><td><code>string</code></td><td>—</td><td>SVG path data. Takes precedence over <code>text</code> if both are set.</td></tr>
		<tr><td><code>maskViewBox</code></td><td><code>[n, n, n, n]</code></td><td><code>[0,0,100,100]</code></td><td>viewBox for path mode.</td></tr>
		<tr><td><code>maskFillRule</code></td><td><code>'nonzero' | 'evenodd'</code></td><td><code>'nonzero'</code></td><td>Fill rule for path mode.</td></tr>
		<tr><td><code>maskResolution</code></td><td><code>number</code></td><td><code>512</code></td><td>Mask rasterization resolution.</td></tr>
		<tr><td><code>maskBlur</code></td><td><code>number</code></td><td><code>4</code></td><td>Blur radius in mask pixels.</td></tr>
		<tr><td><code>maskPadding</code></td><td><code>number</code></td><td><code>0.9</code></td><td>Fraction of the mask the text fills (text mode only).</td></tr>
		<tr><td><code>stickyStrength</code></td><td><code>number</code></td><td><code>0.95</code></td><td>How strongly dissipation is reduced on the mask. 1 = dye never fades.</td></tr>
		<tr><td><code>stickyPressure</code></td><td><code>number</code></td><td><code>0.15</code></td><td>Pressure on the mask that pushes fluid around it.</td></tr>
		<tr><td><code>stickyAmplify</code></td><td><code>number</code></td><td><code>2.0</code></td><td>Splat intensity multiplier on the mask.</td></tr>
		<tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Deposit dye along a looping path until the first interaction.</td></tr>
		<tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>2.0</code></td><td>Speed multiplier.</td></tr>
		<tr><td><code>autoAnimateDuration</code></td><td><code>number</code></td><td><code>5.0</code></td><td>Seconds before <code>autoAnimate</code> stops. 0 = until interaction.</td></tr>
	</tbody>
</table>

<p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a href="{base}/docs/configuration">FluidConfig</a> props.</p>

<p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p>

<!-- ============================================================ -->
<h2 id="fluidtext">&lt;FluidText&gt;</h2>

<p>Wraps <code>&lt;Fluid&gt;</code> with an <code>svgPath</code> text container. The aspect ratio follows the text, so the glyph height stays the same at any length.</p>

<p><strong>Input:</strong> same as <code>&lt;Fluid&gt;</code>. The wrapper is <code>role="img"</code> labelled by the text. No keyboard role; the canvas is <code>aria-hidden</code>.</p>

<pre><code>{SCRIPT_OPEN}
  import {'{'} FluidText {'}'} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;FluidText
  text="SVELTE"
  height={'{'}100{'}'}
  seed={'{'}42{'}'}
  splatOnHover
  shading
  colorful
/&gt;</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>text</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong></td></tr>
		<tr><td><code>font</code></td><td><code>string</code></td><td><code>'bold 100px "Helvetica Neue", Arial, sans-serif'</code></td><td></td></tr>
		<tr><td><code>maskResolution</code></td><td><code>number</code></td><td><code>512</code></td><td>Mask rasterization resolution.</td></tr>
		<tr><td><code>height</code></td><td><code>number</code></td><td>—</td><td>Fixed height in CSS px.</td></tr>
		<tr><td><code>minContrast</code></td><td><code>number</code></td><td><code>4.5</code></td><td>WCAG AA ratio the glyph outline keeps against the page at every text size. Explicit <code>3</code> is valid for large text; use <code>1</code> to disable.</td></tr>
		<tr><td><code>contrastColor</code></td><td><code>RGB</code></td><td>nearest opaque ancestor background</td><td>Page colour (0–255) to guarantee contrast against. Measured once on mount; set it for gradients, images or theme switches.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Contrast:</strong> the canvas is transparent, so a thin ~1.5 CSS px outline keeps at least 4.5:1 against the page by default; interior dye is unchanged. WebGL1 builds the outline from the coverage mask. Page colour is measured once on mount; image or gradient backgrounds need an explicit <code>contrastColor</code>.
</div>

<p>Also accepts <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a href="{base}/docs/configuration">FluidConfig</a> props. Defaults to <code>transparent=true</code>.</p>

<h2 id="interface-primitives">Interface primitives</h2>

<p>Each is a native element (button, radio group, file input, switch, <code>span</code> or <code>div</code>) with a decorative WebGL2 surface. They share one WebGL2 context per page, so a dense page does not hit the browser's context cap. Without WebGL2 each renders a plain native control that behaves identically. They are not <code>&lt;Fluid&gt;</code> wrappers and take no <code>FluidConfig</code> props.</p>

<!-- ============================================================ -->
<h2 id="inkpaper">&lt;InkPaper&gt;</h2>

<div class="example">
	<InkPaper paper="#f4ecdc" pigments={['#2549a8', '#e7b112']} brush={{ size: 28 }} style="height: 240px; padding: 1.5rem; border-radius: 12px; color: #1d1a14">
		<h3 data-ink-resist style="margin: 0 0 0.5rem; color: inherit; width: fit-content">Field notes</h3>
		<p data-ink-resist style="margin: 0 0 1rem; max-width: 28rem; width: fit-content; color: inherit">Pigment mixes subtractively and dries into the grain.</p>
		<button data-ink-resist data-ink-wick="0" style="padding: 0.5rem 1rem; border: 1px solid #1d1a14; border-radius: 8px; background: #fffaf0; color: #1d1a14; font: inherit; cursor: pointer">Keep this dry</button>
	</InkPaper>
</div>

<pre><code>{INK_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>paper</code></td><td><code>string</code></td><td><code>#f4ecdc</code></td><td>Paper colour, any CSS colour (normalised to opaque sRGB). Also the fallback background.</td></tr>
		<tr><td><code>pigments</code></td><td><code>string[]</code></td><td>4 built-in colours</td><td>Up to four <code>#rgb</code>/<code>#rrggbb</code> pigments, mixed subtractively. Invalid entries are dropped.</td></tr>
		<tr><td><code>brush</code></td><td><code>InkBrush</code></td><td><code>&#123; size: 23, water: 1, pigment: null &#125;</code></td><td><code>size</code> in CSS px (2–120), <code>water</code> relative load (0.1–3), <code>pigment</code> index or <code>null</code> to rotate after each pause. Omitted fields keep their value.</td></tr>
		<tr><td><code>seed</code></td><td><code>number</code></td><td><code>1</code></td><td>Seeds the grain and opening wash.</td></tr>
		<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Content above the paper. Descendants with <code>data-ink-resist</code> stay dry; focusing or hovering a <code>data-ink-wick</code> descendant blooms pigment (an integer value picks the pigment).</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLDivElement&gt;</code></td><td>—</td><td>All other <code>div</code> attributes are forwarded.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> pen pressure scales the brush. Vertical touch drags still scroll the page. The paper takes no keyboard input; focusing a <code>data-ink-wick</code> control blooms pigment around it.<br>
	<strong>Reduced motion:</strong> no painting and no animation; the paper settles to one finished still.<br>
	<strong>Contrast:</strong> pigment never covers a <code>data-ink-resist</code> box. Keep body text at 4.5:1 against the paper and the darkest pigment mix.<br>
	<strong>No WebGL2:</strong> the <code>div</code> is a flat <code>paper</code> colour and every child works.
</div>

<!-- ============================================================ -->
<h2 id="fluidbutton">&lt;FluidButton&gt;</h2>

<p>A native <code>&lt;button&gt;</code> (or <code>&lt;a href&gt;</code>) with a live fluid core behind refracting glass, on the shared WebGL2 context.</p>

<div class="example example-row">
	<FluidButton variant="primary" motion="ambient">Primary</FluidButton>
	<FluidButton variant="secondary">Washed-out</FluidButton>
	<FluidButton variant="frosted" shape="squircle" motion="ambient">Frosted</FluidButton>
	<FluidButton variant="prismatic" palette="copper" motion="ambient">Prismatic</FluidButton>
	<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play" title="Play">
		<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
	</FluidButton>
	<FluidButton glassAlpha={0.4} frostiness={4}>Continue</FluidButton>
</div>

<pre><code>{FLUID_BTN_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>variant</code></td><td><code>FluidButtonVariant</code></td><td><code>'glass'</code></td><td><code>'glass' | 'primary' | 'secondary' | 'frosted' | 'paper' | 'obsidian' | 'prismatic' | 'milk' | 'neon' | 'subtle'</code></td></tr>
		<tr><td><code>shape</code></td><td><code>FluidButtonShape</code></td><td><code>'pill'</code></td><td><code>'pill' | 'squircle' | 'rounded' | 'square' | 'circle'</code></td></tr>
		<tr><td><code>size</code></td><td><code>FluidButtonSize</code></td><td><code>'md'</code></td><td><code>'xs' | 'sm' | 'md' | 'lg' | 'icon'</code></td></tr>
		<tr><td><code>motion</code></td><td><code>FluidButtonMotion</code></td><td><code>'hover'</code></td><td><code>'hover'</code> (calm at rest, wakes on pointer), <code>'ambient'</code>, <code>'energetic'</code>, or <code>'still'</code>.</td></tr>
		<tr><td><code>palette</code></td><td><code>FluidButtonPalette</code></td><td><code>'auto'</code></td><td><code>'auto' | 'amber' | 'copper' | 'ocean' | 'aurora' | 'sunset' | 'monochrome' | 'prismatic'</code></td></tr>
		<tr><td><code>filter</code></td><td><code>FluidButtonFilter</code></td><td>variant default</td><td>Composable overrides: <code>blur</code>, <code>saturate</code>, <code>brightness</code>, <code>contrast</code>, <code>opacity</code>, <code>backdropBlur</code>, <code>hueRotate</code>. Explicit fields win over <code>frostiness</code>.</td></tr>
		<tr><td><code>glassAlpha</code></td><td><code>number</code></td><td>variant tint</td><td>0–1 opacity of the tint over everything seen through the lens, under the label. ≈0.3–0.5 for text labels; ≈0.1 for icon buttons.</td></tr>
		<tr><td><code>frostiness</code></td><td><code>number</code></td><td>variant frost</td><td>CSS px. Drives the backdrop blur, the lens frost and the fluid blur together. <code>0</code> is clear; the <code>glass</code> variant uses 0.7.</td></tr>
		<tr><td><code>glassChromatic</code></td><td><code>number</code></td><td>variant default</td><td>Chromatic aberration (0 = off). Scaled to the button so <code>xs</code> and <code>lg</code> fringe alike.</td></tr>
		<tr><td><code>glassRefraction</code></td><td><code>number</code></td><td>variant default</td><td>Bezel refraction strength; swells on hover and press.</td></tr>
		<tr><td><code>fluid</code></td><td><code>boolean</code></td><td><code>true</code></td><td><code>false</code> keeps the glass lens, rim and sheen but creates no WebGL engine. Use it when a page has many buttons. Read at mount.</td></tr>
		<tr><td><code>href</code></td><td><code>string</code></td><td>—</td><td>Renders an <code>&lt;a&gt;</code> instead of a <code>&lt;button&gt;</code>.</td></tr>
		<tr><td><code>active</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Selected / pressed state.</td></tr>
	</tbody>
</table>

<h3 id="liquid-design">Usage</h3>
<ul>
	<li><strong>Prefer icon buttons.</strong> Use <code>shape="circle"</code> or <code>"squircle"</code> with <code>size="icon"</code>, a low <code>glassAlpha</code> and an <code>aria-label</code>/<code>title</code>. Keep text-only buttons for actions no icon conveys unambiguously.</li>
	<li><strong>Text needs alpha.</strong> Raise <code>glassAlpha</code> (or use <code>subtle</code>/<code>paper</code>/<code>frosted</code>) under a text label; <code>frostiness</code> softens a busy backdrop.</li>
	<li><strong>Limit live fluid.</strong> Keep it for a few main actions; pass <code>fluid={'{false}'}</code> to repeated ones.</li>
</ul>

<!-- ============================================================ -->
<h2 id="metaballbutton">&lt;MetaballButton&gt;</h2>

<p>A native <code>&lt;button&gt;</code> (or <code>&lt;a href&gt;</code>) shaped by a Rayleigh–Lamb capillary droplet on the shared WebGL2 context. Clicking an edge launches directional travelling waves across modes <em>m</em> = 2–5; dragging away stretches a smooth-min liquid tether that snaps via Plateau–Rayleigh pinch-off and recoils back into the droplet. Zero FBOs and 0% idle GPU for <code>glass</code>, <code>mercury</code>, and <code>gel</code>; <code>fluid</code> masks a live Navier–Stokes core cleanly inside the deforming silhouette.</p>

<div class="example example-row" style="padding: 2.2rem 1.5rem; gap: 1.5rem; flex-wrap: wrap;">
	<MetaballButton look="glass" material="water">Liquid Glass</MetaballButton>
	<MetaballButton look="mercury" material="mercury">Chrome</MetaballButton>
	<MetaballButton look="gel" material="jelly" accent="#2484f5">Tinted Gel</MetaballButton>
	<MetaballButton look="fluid" material="water">Fluid Core</MetaballButton>
</div>

<pre><code>{METABALL_BTN_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>look</code></td><td><code>MetaballLook</code></td><td><code>'glass'</code></td><td><code>'glass' | 'mercury' | 'gel' | 'fluid'</code> optical surface shader.</td></tr>
		<tr><td><code>material</code></td><td><code>MetaballMaterial</code></td><td><code>'water'</code></td><td><code>'mercury' | 'water' | 'jelly' | 'honey'</code> physical capillary stiffness, viscous decay, and snap recoil preset.</td></tr>
		<tr><td><code>cursorMode</code></td><td><code>MetaballCursorMode</code></td><td><code>'attract'</code></td><td><code>'attract'</code> pulls a smooth-min liquid tether toward the pointer; <code>'repel'</code> indents the boundary away from it.</td></tr>
		<tr><td><code>pinchOff</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Enables deliberate Plateau–Rayleigh neck pinch-off (with neck satellites and temporary mass-loss recoil) when pulling past breakup.</td></tr>
		<tr><td><code>splatter</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Enables material-aware rim splatter on high-speed cursor slashes above <code>pinchSpeedThreshold</code> (water &amp; mercury shed fine spray; jelly wobbles; honey resists atomizing).</td></tr>
		<tr><td><code>pinchSpeedThreshold</code></td><td><code>number</code></td><td><code>520</code></td><td>Speed boundary (CSS px/s) separating slow, deliberate meniscus draws from fast rim-splatter slashes.</td></tr>
		<tr><td><code>gravity</code></td><td><code>boolean | number | Vec2</code></td><td><code>false</code></td><td>Gravitational acceleration on pinched-off droplets competing with magnetic cursor attraction (<code>true</code> = smooth ~0.19g downward default, number scales downward, or <code>&#123; x, y &#125;</code> in CSS px/s²).</td></tr>
		<tr><td><code>escapeBounds</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Renders pinched-off aerodynamic teardrops in a lightweight floating viewport canvas so they stay visible across component boundaries and <code>overflow: hidden</code> containers.</td></tr>
		<tr><td><code>shape</code></td><td><code>MetaballShape</code></td><td><code>'pill'</code></td><td><code>'pill' | 'circle' | 'squircle' | 'rounded'</code> rest contour.</td></tr>
		<tr><td><code>size</code></td><td><code>MetaballButtonSize</code></td><td><code>'md'</code></td><td><code>'sm' | 'md' | 'lg'</code>.</td></tr>
		<tr><td><code>tone</code></td><td><code>LiquidTone</code></td><td><code>'auto'</code></td><td><code>'auto' | 'light' | 'dark'</code>; <code>'auto'</code> measures the page colour behind the button.</td></tr>
		<tr><td><code>accent</code></td><td><code>RGB | string</code></td><td>look default</td><td>Optional linear RGB (0–1) or <code>#rrggbb</code> hex tint for <code>gel</code> absorption and <code>glass</code>/<code>fluid</code> sheen.</td></tr>
		<tr><td><code>stiffness</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on the material's Rayleigh–Lamb natural frequency (0.3–2.5).</td></tr>
		<tr><td><code>damping</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on viscous mode damping (0.25–3.0).</td></tr>
		<tr><td><code>pull</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on pointer attraction/repulsion strength (0–2.0).</td></tr>
		<tr><td><code>bleed</code></td><td><code>number</code></td><td><code>56</code></td><td>Overflow canvas margin in CSS px around the button for tethers and ripples.</td></tr>
		<tr><td><code>href</code></td><td><code>string</code></td><td>—</td><td>Renders an <code>&lt;a&gt;</code> instead of a <code>&lt;button&gt;</code> (<code>target</code> and <code>rel</code> supported).</td></tr>
		<tr><td><code>onpinchoff</code></td><td><code>(info) =&gt; void</code></td><td>—</td><td>Fires with <code>&#123; angle, count &#125;</code> whenever a Plateau–Rayleigh neck pinch-off snaps.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input &amp; keyboard:</strong> native <code>&lt;button&gt;</code> / <code>&lt;a&gt;</code> with a stable layout box; Enter/Space sends a center capillary pulse and the focus ring follows the deforming SDF contour.<br>
	<strong>Reduced motion:</strong> disables capillary waves, tether stretching, and label inertia; draws a settled still droplet.<br>
	<strong>No WebGL2:</strong> renders a clean, styled native button with identical semantics.
</div>

<!-- ============================================================ -->
<h2 id="liquidcontainer">&lt;LiquidContainer&gt;</h2>

<p>Generalized, non-clickable container counterpart to <a href="#fluidbutton"><code>&lt;FluidButton&gt;</code></a>. Wraps any semantic element (<code>as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"</code>) in Snell-refracting Liquid Glass with an optional shared-host Navier–Stokes fluid interior, while keeping interior links and controls natively interactive.</p>

<div class="demo-row">
	<LiquidContainer as="div" variant="glass" shape="rounded" style="padding: 14px 18px; display: inline-flex; align-items: center; gap: 12px;">
		<strong>LiquidContainer</strong>
		<span>Glass panel with hover wakes</span>
	</LiquidContainer>
	<LiquidContainer as="div" variant="frosted" shape="pill" motion="ambient" style="padding: 10px 18px; display: inline-flex; align-items: center; gap: 10px;">
		<span>Frosted Pill Dock</span>
	</LiquidContainer>
</div>

<pre><code>{LIQUID_CONTAINER_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>as</code></td><td><code>ContainerTag</code></td><td><code>'div'</code></td><td>Semantic element: <code>'div' | 'nav' | 'section' | 'aside' | 'header' | 'footer' | 'article'</code>.</td></tr>
		<tr><td><code>variant</code></td><td><code>FluidButtonVariant</code></td><td><code>'glass'</code></td><td>Visual optics preset (same variants as <code>FluidButton</code>).</td></tr>
		<tr><td><code>shape</code></td><td><code>FluidButtonShape</code></td><td><code>'rounded'</code></td><td><code>'pill' | 'squircle' | 'rounded' | 'square' | 'circle'</code>.</td></tr>
		<tr><td><code>radius</code></td><td><code>number</code></td><td>shape default</td><td>Explicit corner radius in CSS px.</td></tr>
		<tr><td><code>motion</code></td><td><code>FluidButtonMotion</code></td><td><code>'hover'</code></td><td><code>'hover'</code> (zero-GPU at rest), <code>'ambient'</code>, <code>'energetic'</code>, or <code>'still'</code>.</td></tr>
		<tr><td><code>fluid</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Run live Navier–Stokes fluid inside the lens; <code>false</code> keeps pure CSS/SVG glass optics at 0 WebGL cost.</td></tr>
		<tr><td><code>interactive</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Enable pointer-tracking rim sheen and fluid wakes across the container.</td></tr>
		<tr><td><code>glassAlpha</code> / <code>frostiness</code></td><td><code>number</code></td><td>variant default</td><td>Glass tint opacity (0–1) and unified frost blur in CSS px.</td></tr>
	</tbody>
</table>

<!-- ============================================================ -->
<h2 id="metaballcontainer">&lt;MetaballContainer&gt;</h2>

<p>Generalized, non-clickable container counterpart to <a href="#metaballbutton"><code>&lt;MetaballButton&gt;</code></a> — ideal for Liquid Glass navbars, floating docks, toolbars, and cards. Renders a semantic HTML element backed by a shared-host Rayleigh–Lamb capillary metaball surface with steady content (<code>deformContent: false</code>) and non-pinching liquid glass (<code>pinchOff: false</code>) by default.</p>

<div class="demo-row">
	<MetaballContainer as="div" look="glass" shape="pill" style="padding: 10px 20px; display: inline-flex; align-items: center; gap: 14px;">
		<strong>MetaballContainer</strong>
		<span>Liquid Glass pill bar</span>
	</MetaballContainer>
</div>

<pre><code>{METABALL_CONTAINER_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>as</code></td><td><code>ContainerTag</code></td><td><code>'div'</code></td><td>Semantic element: <code>'div' | 'nav' | 'section' | 'aside' | 'header' | 'footer' | 'article'</code>.</td></tr>
		<tr><td><code>look</code></td><td><code>MetaballLook</code></td><td><code>'glass'</code></td><td><code>'glass' | 'mercury' | 'gel' | 'fluid'</code> optical surface shader.</td></tr>
		<tr><td><code>material</code></td><td><code>MetaballMaterial</code></td><td><code>'water'</code></td><td><code>'mercury' | 'water' | 'jelly' | 'honey'</code> capillary stiffness &amp; damping preset.</td></tr>
		<tr><td><code>shape</code> / <code>radius</code></td><td><code>MetaballShape</code> / <code>number</code></td><td><code>'pill'</code></td><td>Rest contour (<code>'pill' | 'circle' | 'squircle' | 'rounded'</code>) plus optional explicit CSS px corner radius.</td></tr>
		<tr><td><code>interactive</code></td><td><code>boolean</code></td><td><code>true</code></td><td>React to cursor proximity along the rim with subtle capillary meniscus &amp; Fresnel lighting.</td></tr>
		<tr><td><code>deformContent</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Apply capillary shift/squash to slotted children; off by default so links and inputs stay rock-steady.</td></tr>
		<tr><td><code>backdropFrost</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Applies frosted backdrop blur strictly inside the glass contour when <code>look === 'glass'</code>.</td></tr>
		<tr><td><code>pinchOff</code> / <code>splatter</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Opt-in Plateau–Rayleigh droplet pinch-off and rim splatter.</td></tr>
		<tr><td><code>pull</code> / <code>bleed</code></td><td><code>number</code></td><td><code>0.55</code> / <code>28</code></td><td>Cursor meniscus pull multiplier and overflow canvas bleed (CSS px).</td></tr>
	</tbody>
</table>

<!-- ============================================================ -->
<h2 id="liquidbutton">&lt;LiquidButton&gt;</h2>

<p><em>Deprecated:</em> use <a href="#fluidbutton"><code>&lt;FluidButton&gt;</code></a> for new code.</p>

<div class="example">
	<LiquidButton>Save changes</LiquidButton>
</div>

<pre><code>{BTN_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr>
		<tr><td><code>type</code></td><td><code>'button' | 'submit' | 'reset'</code></td><td><code>'button'</code></td><td></td></tr>
		<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Label, drawn in the DOM above the liquid.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLButtonAttributes</code></td><td>—</td><td>Every native attribute and handler (<code>onclick</code>, <code>disabled</code>, <code>aria-*</code>) is forwarded to the <code>&lt;button&gt;</code>.</td></tr>
		<tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on the root element.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> a native <code>&lt;button&gt;</code>; every activation sends one ripple (pen pressure scales it). Focus ring on <code>:focus-visible</code>. Minimum height 2.75rem.<br>
	<strong>Reduced motion:</strong> presses add no ripple; the surface is drawn once as a still.<br>
	<strong>Contrast:</strong> the label rides above the liquid; light added under it is clamped so the label keeps at least 4.5:1 in both tones.<br>
	<strong>No WebGL2 / forced colours:</strong> a gradient-filled native button; system colours under <code>forced-colors</code>.
</div>

<!-- ============================================================ -->
<h2 id="liquidsegmented">&lt;LiquidSegmented&gt;</h2>

<div class="example">
	<LiquidSegmented name="docs-range" legend="Time range" options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} bind:value={segmented} />
	<p class="example-out">Selected: <code>{segmented}</code></p>
</div>

<pre><code>{SEG_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>options</code></td><td><code>&#123; value: string; label: string &#125;[]</code></td><td>—</td><td><strong>Required.</strong></td></tr>
		<tr><td><code>value</code></td><td><code>string</code></td><td>—</td><td>Selected value; <code>bind:value</code>.</td></tr>
		<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong> Radio group name; unique on the page.</td></tr>
		<tr><td><code>legend</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong> Visible group label (<code>&lt;legend&gt;</code>).</td></tr>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr>
		<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr>
		<tr><td><code>onchange</code></td><td><code>(value: string) =&gt; void</code></td><td>—</td><td>Called with the new value after a user selection. Exceptions are caught and logged.</td></tr>
		<tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on the <code>&lt;fieldset&gt;</code>.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLFieldsetAttributes</code></td><td>—</td><td>Native fieldset attributes are forwarded to the <code>&lt;fieldset&gt;</code>.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> a <code>&lt;fieldset&gt;</code> of native radios: arrow keys move and select, and it submits in forms.<br>
	<strong>Reduced motion:</strong> the lens snaps to the selection with no slosh.<br>
	<strong>Contrast:</strong> labels keep at least 4.5:1 against the surface in both tones.<br>
	<strong>No WebGL2 / forced colours:</strong> a plain segmented control; system colours under <code>forced-colors</code>.
</div>

<!-- ============================================================ -->
<h2 id="liquiddropzone">&lt;LiquidDropZone&gt;</h2>

<div class="example">
	<LiquidDropZone accept="image/*" multiple label="Choose images or drop them here" onfiles={(files) => (dropped = files.map((f) => f.name).join(', '))} announce={(files) => files.length + (files.length === 1 ? ' image ready' : ' images ready')} />
	<p class="example-out">Last pick: {dropped}</p>
</div>

<pre><code>{DROP_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>accept</code></td><td><code>string</code></td><td>—</td><td>Native <code>accept</code> list; dropped files are filtered by it too.</td></tr>
		<tr><td><code>multiple</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Allow several files; otherwise a drop keeps the first match.</td></tr>
		<tr><td><code>label</code></td><td><code>string</code></td><td><code>'Choose a file or drop it here'</code></td><td>Visible text; <code>children</code> replaces it.</td></tr>
		<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Custom content instead of <code>label</code>.</td></tr>
		<tr><td><code>onfiles</code></td><td><code>(files: File[]) =&gt; void</code></td><td>—</td><td>Picked or dropped files (never empty). Exceptions are caught and logged.</td></tr>
		<tr><td><code>announce</code></td><td><code>(files: File[]) =&gt; string</code></td><td>count message</td><td>Polite live-region text for a result.</td></tr>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr>
		<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr>
		<tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>Native input <code>name</code>, for form submission.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLLabelAttributes</code></td><td>—</td><td>Other attributes go to the <code>&lt;label&gt;</code>.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> a <code>&lt;label&gt;</code> around a visually hidden but focusable <code>&lt;input type="file"&gt;</code>. Results are announced in a polite live region.<br>
	<strong>Reduced motion:</strong> the meniscus snaps to its target and drops send no ripple.<br>
	<strong>Contrast:</strong> the label keeps at least 4.5:1 in both tones.<br>
	<strong>No WebGL2 / forced colours:</strong> a plain native control; system colours under <code>forced-colors</code>.
</div>

<!-- ============================================================ -->
<h2 id="liquidcaustics">&lt;LiquidCaustics&gt;</h2>

<div class="example">
	<LiquidCaustics tone="dark" intensity={0.75} style="padding: 1.5rem; border-radius: 12px; background: #14181f; color: #e8ecf4">
		<h3 style="margin: 0 0 0.5rem; color: inherit">Tide tables</h3>
		<p style="margin: 0 0 0.5rem; max-width: 28rem; color: inherit">The text stays selectable and crisp.</p>
		<a href="#liquidcaustics" style="color: #a4bce6">A focusable link</a>
	</LiquidCaustics>
</div>

<pre><code>{CAU_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr>
		<tr><td><code>intensity</code></td><td><code>number</code></td><td><code>0.75</code></td><td>Strength 0–1. Always clamped so body text keeps at least 4.5:1 against its measured background.</td></tr>
		<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>The live content. It is never resampled.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLDivElement&gt;</code></td><td>—</td><td>All other <code>div</code> attributes are forwarded.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> pointer moves and focus send a ripple. At rest nothing is drawn or scheduled. The overlay ignores pointer events.<br>
	<strong>Reduced motion:</strong> no ripples and nothing drawn; the content alone.<br>
	<strong>Contrast:</strong> dark tone adds light, light tone adds soft shade. Every visible native text run (including links and labels) limits the peak against its solid ancestor backgrounds, preserving passing 4.5:1 text. Authored failing text stays unchanged, with no AA claim; the whole overlay is disabled. Gradients/images, filters, blending, opacity, shadows, styled first-letter/first-line paint, generated/embedded/shadow content, animated styling, <code>display: contents</code>, out-of-flow/shifted descendants, negative margins, grid and list-item layouts also show plain content. An opaque root ancestor background is required; browser Canvas colours are not guessed. The static-solid contract is bounded to 128 text runs, 512 elements, 1024 nodes and 64 ancestors; overflow disables the overlay. Class/style, content, font, pointer/focus and resize changes remeasure; arbitrary CSSOM edits and external overlapping layers are not supported.<br>
	<strong>No WebGL2 / forced colours:</strong> the content alone.
</div>

<!-- ============================================================ -->
<h2 id="liquidtoggle">&lt;LiquidToggle&gt;</h2>

<p>Supply a visible <code>children</code> label or an <code>aria-label</code>; there is no default accessible name.</p>

<div class="example">
	<LiquidToggle bind:checked={toggleOn}>Notifications</LiquidToggle>
	<p class="example-out">State: <code>{toggleOn ? 'on' : 'off'}</code></p>
</div>

<pre><code>{TOGGLE_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>checked</code></td><td><code>boolean</code></td><td><code>false</code></td><td>On/off; <code>bind:checked</code>.</td></tr>
		<tr><td><code>onchange</code></td><td><code>(checked: boolean) =&gt; void</code></td><td>—</td><td>Called with the new state after a user toggle. Exceptions are caught and logged.</td></tr>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette, also for the native fallback.</td></tr>
		<tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr>
		<tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Visible label; part of the accessible name.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLInputAttributes</code></td><td>—</td><td>Native input attributes including <code>name</code>, <code>value</code> and <code>form</code> are forwarded. <code>type</code>, <code>role</code> and <code>aria-checked</code> are fixed.</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> a native <code>&lt;input type="checkbox" role="switch"&gt;</code> inside its label; it submits and resets with its form. The hit area is the 96&times;48 CSS px track.<br>
	<strong>Reduced motion:</strong> the lens snaps to the checked endpoint.<br>
	<strong>Contrast:</strong> the Off/On label boxes meet the 4.5:1 contrast budget; the DOM label uses the inherited page colour. The focus ring uses the active tone palette (3:1 on its reference page).<br>
	<strong>No WebGL2:</strong> CSS shows the selected endpoint. <strong>Forced colours:</strong> a plain native checkbox and label, no canvas.
</div>

<!-- ============================================================ -->
<h2 id="enameltext">&lt;EnamelText&gt;</h2>

<p>For one short headline, not body copy. Place it inside your own heading element, which supplies the role and size.</p>

<div class="example">
	<h2 class="enamel-demo"><EnamelText text="Harbour" /></h2>
</div>

<pre><code>{ENAMEL_EXAMPLE}</code></pre>

<table>
	<thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
	<tbody>
		<tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>Display text: short and plain, one line or a few wrapped lines.</td></tr>
		<tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Studio lighting. <code>'auto'</code> follows the page colour behind the text.</td></tr>
		<tr><td><code>color</code></td><td><code>string</code></td><td>inherited text colour</td><td>Enamel body colour, any CSS colour.</td></tr>
		<tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLSpanElement&gt;</code></td><td>—</td><td>All other <code>span</code> attributes are forwarded (<code>class</code>, <code>style</code>, ...).</td></tr>
	</tbody>
</table>

<div class="callout">
	<strong>Input:</strong> pen pressure scales the dent. Not focusable; no tab stop. The text is a real <code>&lt;span&gt;</code>, so it stays selectable and findable; presses are observed, never captured or prevented.<br>
	<strong>Reduced motion:</strong> the static relief is drawn and presses are ignored.<br>
	<strong>Contrast:</strong> glyph pixels are clamped to at least 3:1 against the page for large text (24 px, or bold 18.66 px, and up) and at least 4.5:1 otherwise.<br>
	<strong>No WebGL2 / EXT_color_buffer_float:</strong> plain text in the inherited colour; the DOM text only turns transparent once the first enamel frame is on screen.
</div>

<style>
	.example .enamel-demo {
		margin: 0;
		font-size: clamp(3rem, 12vw, 5.5rem);
		line-height: 1.1;
		color: #d9462b;
	}
	.example {
		margin: 1rem 0;
		padding: 1.25rem;
		border: 1px solid var(--hairline, rgba(26, 24, 20, 0.11));
		border-radius: 12px;
		background: var(--card, #ebe3d2);
	}
	.example-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}
	.example-out {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
	}
	.component-index {
		line-height: 1.8;
	}
</style>
