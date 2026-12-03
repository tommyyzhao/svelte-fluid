<script lang="ts">
	import { base } from '$app/paths';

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

<svelte:head>
	<title>Getting Started — svelte-fluid</title>
	<meta name="description" content="Get started with svelte-fluid — WebGL fluid simulation as a Svelte 5 component." />
</svelte:head>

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
