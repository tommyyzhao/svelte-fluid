<script lang="ts">
	import { base } from '$app/paths';
	import PresetReference from '../../components/PresetReference.svelte';
	import SeoHead from '../../components/SeoHead.svelte';
	import { breadcrumbGraph, techArticleNode } from '../../components/seo.js';
	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';
	const LB = '{';
	const RB = '}';
</script>

<SeoHead
	title="Presets — svelte-fluid"
	description="The fifteen svelte-fluid presets: zero-config Fluid wrappers for dye, shaped containers, and flow scenes, with their full forkable configs."
	markdownHref="/docs/presets.md"
	jsonLd={[
		techArticleNode({
			headline: 'Presets — svelte-fluid',
			description: 'Fifteen zero-config svelte-fluid preset components and their full Fluid configs.',
			path: '/docs/presets'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Presets', path: '/docs/presets' }
		])
	]}
/>

<h1>Presets</h1>
<p>
	Each preset is a <code>&lt;Fluid&gt;</code> wrapper that pins physics, visuals and opening splats.
	No props required.
</p>

<pre><code>{SCRIPT_OPEN}
  import {LB} LavaLamp, Plasma, Aurora {RB} from 'svelte-fluid';
{SCRIPT_CLOSE}

&lt;LavaLamp /&gt;</code></pre>

<p>
	All presets accept <code>width</code>, <code>height</code>, <code>class</code>,
	<code>style</code>, <code>seed</code>, <code>lazy</code>, <code>maxPixelRatio</code>,
	<code>maxFps</code>, <code>splatOnHover</code>, <code>aria-label</code>, <code>backColor</code> and
	<code>transparent</code> (shaped vessels automatically clip <code>backColor</code> to the interior when transparent).
	Presets enable <code>splatOnHover</code> by default; pass <code>splatOnHover={LB}false{RB}</code>
	to disable pointer-driven splats. Flow-scene presets also expose <code>pointerInput</code>.
</p>

<p>
	Select <strong>Show code</strong> on any preset for the full <code>&lt;Fluid&gt;</code> config.
</p>

<hr />

<h2 id="fuzzyliquid">FuzzyLiquid</h2>

<p>
	Macro-still pastel clouds with crisp, fractal lace micro-ruffles along color boundaries
	(zero viscosity, high vorticity confinement <code>curl: 30</code>, MacCormack advection, and AgX roll-off)
	that cool gently and lock at zero decay.
</p>

<p><strong>Container shape:</strong> none (full canvas).</p>

<PresetReference id="FuzzyLiquid" />

<hr />

<h2 id="lavalamp">LavaLamp</h2>

<p><strong>Container shape:</strong> <code>roundedRect</code> (cx: 0.5, cy: 0.5, halfW: 0.495, halfH: 0.495, cornerRadius: 0.08) with glass enabled.</p>

<PresetReference id="LavaLamp" />

<hr />

<h2 id="plasma">Plasma</h2>

<p>
	A stylized fluid effect, not a plasma-physics simulation.
</p>

<p><strong>Container shape:</strong> none (full canvas).</p>

<PresetReference id="Plasma" />

<hr />

<h2 id="inkinwater">InkInWater</h2>

<p><strong>Container shape:</strong> none (full canvas).</p>

<PresetReference id="InkInWater" />

<hr />

<h2 id="frozenswirl">FrozenSwirl</h2>

<p><strong>Container shape:</strong> <code>circle</code> (cx: 0.5, cy: 0.5, radius: 0.49).</p>

<PresetReference id="FrozenSwirl" />

<hr />

<h2 id="aurora">Aurora</h2>

<p><strong>Container shape:</strong> none (full canvas).</p>

<PresetReference id="Aurora" />

<hr />

<h2 id="toroidal">Toroidal</h2>

<p>The component re-injects its opening splats every 2 seconds; that timer is not part of the config below.</p>

<p><strong>Container shape:</strong> <code>annulus</code> (cx: 0.5, cy: 0.5, innerRadius: 0.14, outerRadius: 0.49).</p>

<PresetReference id="Toroidal" />

<hr />

<h2 id="circularfluid">CircularFluid</h2>

<p><strong>Container shape:</strong> <code>circle</code> (cx: 0.5, cy: 0.5, radius: 0.49).</p>

<PresetReference id="CircularFluid" />

<hr />

<h2 id="framefluid">FrameFluid</h2>

<p>Accepts optional <code>innerCornerRadius</code> and <code>outerCornerRadius</code> props.</p>

<p><strong>Container shape:</strong> <code>frame</code> (cx: 0.5, cy: 0.5, halfW: 0.25, halfH: 0.25).</p>

<PresetReference id="FrameFluid" />

<hr />

<h2 id="annularfluid">AnnularFluid</h2>

<p><strong>Container shape:</strong> <code>annulus</code> (cx: 0.5, cy: 0.5, innerRadius: 0.14, outerRadius: 0.49).</p>

<PresetReference id="AnnularFluid" />

<hr />

<h2 id="svgpathfluid">SvgPathFluid</h2>

<p><strong>Container shape:</strong> <code>svgPath</code> (text: "&amp;", font: "bold 200px Georgia, serif", fillRule: "evenodd").</p>

<PresetReference id="SvgPathFluid" />

<hr />

<h2 id="gasflare">GasFlare</h2>

<p>A free-standing hot buoyant plume rises under temperature-scalar buoyancy, coloured by an AgX fire transfer ramp. Moving the cursor smoothly repositions the flame origin across the canvas (with hover splats off by default) and glides back to centre on pointer leave.</p>

<p><strong>Physics limits:</strong> this is a low-speed buoyant plume simulation with carried heat, thermal diffusion, radiative cooling, and buoyancy. It does not model combustion chemistry, gas compression, soot, or heat release.</p>

<PresetReference id="GasFlare" />

<hr />

<h2 id="venturi">Venturi</h2>

<p>A left-to-right push drives fluid through a channel that narrows at a central throat. Colour shows flow speed on a blue→cyan→green→yellow→red ramp.</p>

<p><strong>Obstructions:</strong> two concave islands (top + bottom) pinching a horizontal channel from a wide inlet to a ~5.3:1 contraction at the throat. Open left/right boundaries let the inlet feed throughflow while the solid obstruction mask forms the throat; laminar (<code>curl</code> 0) so the streamlines stay ordered.</p>

<p><strong>Physics limits:</strong> the throat speed-up is a low-speed fluid effect and belongs in the live solver. Pressure and density changes from compressible gas flow are not modeled.</p>

<PresetReference id="Venturi" />

<hr />

<h2 id="karman">Karman</h2>

<p>A pressure-gradient body force drives the flow left to right; six dye-only point sources feed streaklines through the wake. The cylinder is painted with <code>obstructionColor</code>.</p>

<p><strong>Obstruction:</strong> a single cylinder (circle authored as two SVG arcs, radius 10 in a [0,0,100,100] viewBox, <code>fit: 'fill'</code>) placed left of center and slightly below the centerline; the offset breaks symmetry so the wake sheds instead of forming a stable standing pair. All canvas edges are open with dye sponge drains; only the downstream outlet damps velocity.</p>

<p><strong>Physics limits:</strong> this is <em>evocative of</em> a vortex street, not a validated shedding simulation. The cylinder is a rasterized mask, vortices form as the wake rolls up behind the disc, and the shedding rate is not calibrated to real-world measurements.</p>

<PresetReference id="Karman" />

<hr />

<h2 id="teslavalve">TeslaValve</h2>

<p>Copper, potassium and sodium salts cycle through the inlet every six solver seconds while the inlet push pulses; the salts glow as thermal emission, and the isothermal walls remove heat, not salt. The channel interior is black; the walls are transparent by default.</p>

<p><strong>Pulse and cycle:</strong> the engine drives both from solver time with <code>FlowSource.pulse</code> and <code>FlowSource.dyeCycle</code> (see the <a href="{base}/docs/api">API reference</a>), so the preset is a plain config with no wrapper timers.</p>

<p><strong>Frame:</strong> the walls (<code>wallColor</code>) and the 3:1 letterbox are wrapper markup around the canvas, so <code>class</code>, <code>style</code>, <code>width</code> and <code>height</code> apply to that frame, which fills its parent. The from-scratch snippet reproduces the frame. With the default transparent walls, an enclosing <code>&lt;FluidBackground&gt;</code> flows through the wall area and stops at the channel outline; any other <code>wallColor</code> turns that off.</p>

<p><strong>Geometry:</strong> one even-odd SVG container mask defines the conduit, side buckets and internal slots.</p>

<p><strong>Physics limits:</strong> this is a live low-speed throughflow visualization, not a hard-stop check valve. It gives plausible routing, separation, and recirculation cues, but it does not calculate a reverse/forward pressure-drop ratio or real valve rectification.</p>

<PresetReference id="TeslaValve" />

<hr />

<h2>Overriding Preset Props</h2>

<p>
	Only the props listed at the top of this page are forwarded. To change anything else:
</p>

<ul>
	<li>Use <code>&lt;Fluid&gt;</code> with the preset's <strong>Show code</strong> recipe.</li>
	<li>Fork the preset source file; it is short and self-contained.</li>
</ul>

<p>
	Extra props: <code>FrameFluid</code> takes <code>innerCornerRadius</code> and
	<code>outerCornerRadius</code>; <code>TeslaValve</code> takes <code>wallColor</code>.
</p>
