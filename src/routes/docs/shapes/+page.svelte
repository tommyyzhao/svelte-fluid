<script lang="ts">
	import SeoHead from '../../components/SeoHead.svelte';
	import { breadcrumbGraph, techArticleNode } from '../../components/seo.js';
	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const LB = '{';
	const RB = '}';
</script>

<SeoHead
	title="Container Shapes — svelte-fluid"
	description="svelte-fluid container shapes: circle, frame, rounded rect, annulus, SVG path, plus interior obstructions and glass refraction."
	markdownHref="/docs/shapes.md"
	jsonLd={[
		techArticleNode({
			headline: 'Container Shapes — svelte-fluid',
			description: 'svelte-fluid container shapes: circle, frame, rounded rect, annulus, SVG path, and interior obstructions.',
			path: '/docs/shapes'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Container Shapes', path: '/docs/shapes' }
		])
	]}
/>

<h1>Container Shapes</h1>
<p>
	<code>containerShape</code> is a physical wall: the engine removes velocity outside the shape
	after every physics pass and masks dye after it moves.
</p>

<p>
	Coordinates use a 0-1 range: <code>cx</code>/<code>cy</code> run left-to-right and
	bottom-to-top. Radius values are based on canvas height, so <code>radius: 0.45</code>
	gives a physical radius of 45% of the canvas height.
</p>

<ul>
	<li><a href="#circle"><code>circle</code></a></li>
	<li><a href="#frame"><code>frame</code></a>: fluid around a rectangular cutout</li>
	<li><a href="#roundedrect"><code>roundedRect</code></a></li>
	<li><a href="#annulus"><code>annulus</code></a>: fluid inside a ring</li>
	<li><a href="#svgpath"><code>svgPath</code></a>: fluid inside an SVG path or text</li>
</ul>

<p>
	<a href="#obstructions"><code>obstructions</code></a> are the inverse: interior obstacles the fluid
	flows around, independent of <code>containerShape</code>.
</p>

<hr />

<h2 id="circle">circle</h2>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>type</code></td>
			<td><code>'circle'</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>cx</code></td>
			<td><code>number</code></td>
			<td>Horizontal center (0 = left, 1 = right)</td>
		</tr>
		<tr>
			<td><code>cy</code></td>
			<td><code>number</code></td>
			<td>Vertical center (0 = bottom, 1 = top)</td>
		</tr>
		<tr>
			<td><code>radius</code></td>
			<td><code>number</code></td>
			<td>Circle radius, normalized by canvas height</td>
		</tr>
	</tbody>
</table>

<pre><code>&lt;Fluid containerShape={LB}{LB} type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 {RB}{RB} /&gt;</code></pre>

<p>Aspect-corrected, so it stays round at any canvas aspect ratio.</p>

<hr />

<h2 id="frame">frame</h2>

<p>Fluid fills the region between an outer rectangle and an empty inner cutout.</p>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>type</code></td>
			<td><code>'frame'</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>cx</code></td>
			<td><code>number</code></td>
			<td>Horizontal center of the inner cutout</td>
		</tr>
		<tr>
			<td><code>cy</code></td>
			<td><code>number</code></td>
			<td>Vertical center of the inner cutout</td>
		</tr>
		<tr>
			<td><code>halfW</code></td>
			<td><code>number</code></td>
			<td>Half-width of the inner rectangle in 0-1 canvas space</td>
		</tr>
		<tr>
			<td><code>halfH</code></td>
			<td><code>number</code></td>
			<td>Half-height of the inner rectangle in 0-1 canvas space</td>
		</tr>
		<tr>
			<td><code>innerCornerRadius</code></td>
			<td><code>number?</code></td>
			<td>Corner radius for the inner cutout. Default 0 (sharp corners).</td>
		</tr>
		<tr>
			<td><code>outerHalfW</code></td>
			<td><code>number?</code></td>
			<td>Half-width of the outer boundary. Default 0.5 (full canvas).</td>
		</tr>
		<tr>
			<td><code>outerHalfH</code></td>
			<td><code>number?</code></td>
			<td>Half-height of the outer boundary. Default 0.5 (full canvas).</td>
		</tr>
		<tr>
			<td><code>outerCornerRadius</code></td>
			<td><code>number?</code></td>
			<td>Corner radius for the outer boundary. Default 0 (sharp corners).</td>
		</tr>
	</tbody>
</table>

<pre><code>&lt;Fluid containerShape={LB}{LB}
  type: 'frame',
  cx: 0.5, cy: 0.5,
  halfW: 0.25, halfH: 0.25,
  innerCornerRadius: 0.03
{RB}{RB} /&gt;</code></pre>

<p>
	<code>halfW: 0.25</code> means the cutout extends 25% of canvas width on each side of
	<code>cx</code>. Rounded corners are aspect-corrected so they look circular, like CSS
	<code>border-radius</code>.
</p>

<hr />

<h2 id="roundedrect">roundedRect</h2>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>type</code></td>
			<td><code>'roundedRect'</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>cx</code></td>
			<td><code>number</code></td>
			<td>Horizontal center</td>
		</tr>
		<tr>
			<td><code>cy</code></td>
			<td><code>number</code></td>
			<td>Vertical center</td>
		</tr>
		<tr>
			<td><code>halfW</code></td>
			<td><code>number</code></td>
			<td>Half-width in 0-1 canvas space</td>
		</tr>
		<tr>
			<td><code>halfH</code></td>
			<td><code>number</code></td>
			<td>Half-height in 0-1 canvas space</td>
		</tr>
		<tr>
			<td><code>cornerRadius</code></td>
			<td><code>number</code></td>
			<td>Corner rounding radius in 0-1 canvas space</td>
		</tr>
	</tbody>
</table>

<pre><code>&lt;Fluid containerShape={LB}{LB}
  type: 'roundedRect',
  cx: 0.5, cy: 0.5,
  halfW: 0.35, halfH: 0.4,
  cornerRadius: 0.06
{RB}{RB} /&gt;</code></pre>

<p>
	Corner radius is aspect-corrected so corners look circular.
</p>

<hr />

<h2 id="annulus">annulus</h2>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>type</code></td>
			<td><code>'annulus'</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>cx</code></td>
			<td><code>number</code></td>
			<td>Horizontal center</td>
		</tr>
		<tr>
			<td><code>cy</code></td>
			<td><code>number</code></td>
			<td>Vertical center</td>
		</tr>
		<tr>
			<td><code>innerRadius</code></td>
			<td><code>number</code></td>
			<td>Radius of the inner circle (hole), normalized by canvas height</td>
		</tr>
		<tr>
			<td><code>outerRadius</code></td>
			<td><code>number</code></td>
			<td>Radius of the outer circle, normalized by canvas height</td>
		</tr>
	</tbody>
</table>

<pre><code>&lt;Fluid containerShape={LB}{LB}
  type: 'annulus',
  cx: 0.5, cy: 0.5,
  innerRadius: 0.15, outerRadius: 0.45
{RB}{RB} /&gt;</code></pre>

<p>
	Aspect-corrected like <code>circle</code>. Pair with <code>autoSplatSwirl</code> to sustain
	orbital motion.
</p>

<hr />

<h2 id="svgpath">svgPath</h2>

<p>The filled region of an SVG path or Canvas 2D text, rasterized to a mask texture.</p>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>type</code></td>
			<td><code>'svgPath'</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>d</code></td>
			<td><code>string?</code></td>
			<td>SVG path data string (path mode). Uses <code>Path2D(d)</code> with <code>viewBox</code> mapping.</td>
		</tr>
		<tr>
			<td><code>text</code></td>
			<td><code>string?</code></td>
			<td>Text to rasterize (text mode). Uses <code>ctx.fillText()</code>. Centered in the mask.</td>
		</tr>
		<tr>
			<td><code>font</code></td>
			<td><code>string?</code></td>
			<td>CSS font string for text mode. Default <code>'bold 72px sans-serif'</code>.</td>
		</tr>
		<tr>
			<td><code>viewBox</code></td>
			<td><code>[number, number, number, number]?</code></td>
			<td>viewBox for path mode. Default <code>[0, 0, 100, 100]</code>.</td>
		</tr>
		<tr>
			<td><code>fillRule</code></td>
			<td><code>'nonzero' | 'evenodd'?</code></td>
			<td>Fill rule for path mode. Use <code>'evenodd'</code> for font outlines with counters. Default <code>'nonzero'</code>.</td>
		</tr>
		<tr>
			<td><code>maskResolution</code></td>
			<td><code>number?</code></td>
			<td>Rasterization resolution (longest dimension in pixels). Default 512.</td>
		</tr>
	</tbody>
</table>

<p>At least one of <code>d</code> or <code>text</code> must be provided. If both are given, <code>d</code> takes precedence.</p>

<h3>Text mode</h3>

<pre><code>&lt;Fluid containerShape={LB}{LB}
  type: 'svgPath',
  text: '&amp;',
  font: 'bold 200px Georgia, serif',
  fillRule: 'evenodd'
{RB}{RB} /&gt;</code></pre>

<h3>Path mode</h3>

<pre><code>&lt;Fluid containerShape={LB}{LB}
  type: 'svgPath',
  d: 'M50 10 L90 90 L10 90 Z',
  viewBox: [0, 0, 100, 100]
{RB}{RB} /&gt;</code></pre>

<hr />

<h2 id="obstructions">Interior Obstructions</h2>

<p>
	Each <code>Obstruction</code> uses the same path/text descriptor as the
	<a href="#svgpath"><code>svgPath</code></a> container; its filled region is blocked.
</p>

<table>
	<thead>
		<tr>
			<th>Field</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>d</code></td>
			<td><code>string?</code></td>
			<td>SVG path data string (path mode). Takes precedence over <code>text</code>.</td>
		</tr>
		<tr>
			<td><code>text</code></td>
			<td><code>string?</code></td>
			<td>Text to rasterize as the obstruction (text mode). Centered in the mask.</td>
		</tr>
		<tr>
			<td><code>font</code></td>
			<td><code>string?</code></td>
			<td>CSS font string for text mode. Default <code>'bold 72px sans-serif'</code>.</td>
		</tr>
		<tr>
			<td><code>viewBox</code></td>
			<td><code>[number, number, number, number]?</code></td>
			<td>viewBox for path mode. Default <code>[0, 0, 100, 100]</code>.</td>
		</tr>
		<tr>
			<td><code>fillRule</code></td>
			<td><code>'nonzero' | 'evenodd'?</code></td>
			<td>Fill rule for path mode. Default <code>'nonzero'</code>.</td>
		</tr>
		<tr>
			<td><code>offset</code></td>
			<td><code>{LB} x: number; y: number {RB}?</code></td>
			<td>0-1 canvas-space translation applied after the base fit transform (bottom-to-top). Default <code>{LB} x: 0, y: 0 {RB}</code>.</td>
		</tr>
		<tr>
			<td><code>scale</code></td>
			<td><code>number?</code></td>
			<td>Multiplier on the base fit scale (1 = fit as-is, 2 = double, 0.5 = half). Default 1.</td>
		</tr>
		<tr>
			<td><code>fit</code></td>
			<td><code>'contain' | 'fill'?</code></td>
			<td>
				How the <code>viewBox</code> maps onto a non-square canvas. <code>'contain'</code>
				(default) keeps proportions and centers, leaving margins; use it for discrete obstacles.
				<code>'fill'</code> stretches each axis edge to edge; use it for canvas-spanning
				geometry such as a maze or nozzle channel. Path mode only.
			</td>
		</tr>
	</tbody>
</table>

<pre><code>&lt;Fluid obstructions={LB}[{LB} d: 'M40 0 L60 0 L60 100 L40 100 Z' {RB}]{RB} /&gt;</code></pre>

<p>
	Several at once, placed with <code>offset</code> and <code>scale</code>:
</p>

<pre><code>&lt;Fluid obstructions={LB}[
  {LB} text: 'A', offset: {LB} x: -0.2, y: 0 {RB}, scale: 0.6 {RB},
  {LB} text: 'B', offset: {LB} x: 0.2, y: 0 {RB}, scale: 0.6 {RB}
]{RB} /&gt;</code></pre>

<h3>Union behavior</h3>

<p>
	All obstructions rasterize into <strong>one combined mask</strong>. Cost is constant regardless of
	count: one extra texture sample per fragment.
</p>

<h3>Orthogonality to containerShape</h3>

<p>
	They compose with any container or none. The allowed region is
	<code>container × (1 − obstruction)</code>: blocked wins.
</p>

<pre><code>&lt;Fluid
  containerShape={LB}{LB} type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 {RB}{RB}
  obstructions={LB}[{LB} text: 'X', scale: 0.5 {RB}]{RB}
/&gt;</code></pre>

<h3>Minimum feature size</h3>

<p>
	Like container shapes, obstructions are applied as a mask after each simulation pass. The
	boundary is roughly one texel wide at the simulation resolution. The smallest reliably-resolved
	obstacle is about <code>2 / simResolution</code> in 0-1 canvas units (~0.016 at the default
	<code>simResolution: 128</code>). Walls thinner than that may leak — raise
	<code>simResolution</code> for finer mazes. The wall stops flow crossing it but applies no drag
	along it, so the solver produces flow-around and speed-up through gaps.
</p>

<p>
	Obstructions are mutually exclusive with <code>distortion</code> (they share a display texture unit).
</p>

<hr />

<h2>Open Boundaries</h2>

<p>
	By default the canvas edges and container walls are closed: fluid bounces off them.
</p>

<pre><code>&lt;Fluid
  containerShape={LB}{LB} type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 {RB}{RB}
  openBoundary
/&gt;</code></pre>

<p>
	With <code>openBoundary</code>, the pressure solve no longer blocks flow at the canvas edges, and
	the container shape becomes a visual crop: dye and velocity are not zeroed outside it.
	<code>FluidReveal</code> defaults to <code>openBoundary: true</code>.
</p>

<p>
	<a href="#obstructions"><code>obstructions</code></a> behave differently from container shapes
	here: an obstruction stays a <strong>physical wall regardless of <code>openBoundary</code></strong>.
	Combine the two for throughflow scenes (a nozzle, a venturi, flow past a body), where fluid vents
	off the canvas edge instead of recirculating.
</p>

<hr />

<h2>Mask Texture Approach</h2>

<p>
	The <code>circle</code>, <code>frame</code>, <code>roundedRect</code>, and <code>annulus</code> types use
	distance formulas in the shader: cheap, with smooth edges.
</p>

<p>
	<code>svgPath</code> is rasterized on an <code>OffscreenCanvas</code> at
	<code>maskResolution</code> (default 512 px) into an alpha mask texture sampled by the physics shaders.
</p>

<p>
	Random splats are rejection-sampled against a CPU copy of the mask, so they only spawn inside
	the shape. Raise <code>maskResolution</code> for detailed paths; lower it for simple shapes.
</p>
