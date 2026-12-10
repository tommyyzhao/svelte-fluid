import{a as ce,f as se}from"../chunks/CHZSxb4J.js";import{p as le,f as pe,t as ue,a as he,g as me,c as o,s as e,u as fe,r as t,n as d}from"../chunks/CQcXs6Ru.js";import{s as z}from"../chunks/DYqNFeEo.js";import{b as A}from"../chunks/g9kBWqyp.js";import{S as be,t as ge,b as ve}from"../chunks/D40dM2Ym.js";var ye=se(`<!> <h1>API Reference</h1> <h2>Getting the Handle</h2> <p><code>bind:this</code> gives an object whose <code>handle</code> property is the <code>FluidHandle</code>.</p> <pre><code></code></pre> <p>Presets expose the same <code>handle</code>:</p> <pre><code></code></pre> <hr/> <h2>FluidHandle Methods</h2> <h3>splat(x, y, dx, dy, color)</h3> <table><thead><tr><th>Parameter</th><th>Type</th><th>Description</th></tr></thead><tbody><tr><td><code>x</code></td><td><code>number</code></td><td>X position in normalized coords (0 = left, 1 = right)</td></tr><tr><td><code>y</code></td><td><code>number</code></td><td>Y position in normalized coords (0 = bottom, 1 = top)</td></tr><tr><td><code>dx</code></td><td><code>number</code></td><td>X velocity (raw value, <strong>not</strong> scaled by <code>splatForce</code>)</td></tr><tr><td><code>dy</code></td><td><code>number</code></td><td>Y velocity (raw value, <strong>not</strong> scaled by <code>splatForce</code>)</td></tr><tr><td><code>color</code></td><td><code>RGB</code></td><td>Color in 0-1 linear range. Values above 1 are valid HDR and appear as bloom highlights.</td></tr></tbody></table> <pre><code></code></pre> <p>Non-finite arguments (<code>NaN</code>, <code>±Infinity</code>) in position, force, or color are
	ignored, with a one-time console warning.</p> <p>Velocity is in simulation texels per second and is <strong>not</strong> multiplied by <code>splatForce</code>. Typical values range from 100 (gentle) to 1000 (forceful).</p> <h3>stir(x, y, dx, dy, radius?)</h3> <p>Injects a velocity-only impulse without adding any dye or thickness dose — ideal for stirring a
	locked-in tapestry programmatically. <code>radius</code> defaults to <code>stirRadius ?? splatRadius</code>.</p> <pre><code>fluidRef.handle.stir(0.5, 0.5, 420, -180, 0.22);</code></pre> <h3>lockDecay() / unlockDecay() / isDecayLocked / effectiveDensityDissipation</h3> <p><code>lockDecay()</code> freezes dye dissipation at zero immediately while leaving velocity and
	stirring live. <code>unlockDecay()</code> releases a manual or <code>densityLockTarget</code> lock. <code>isDecayLocked</code> is a readonly boolean reflecting whether the solver's effective dye
	dissipation is currently zero, and <code>effectiveDensityDissipation</code> exposes the live
	dissipation rate (including any active cooling ramp or interaction dissipation).</p> <pre><code></code></pre> <h3>reseed()</h3> <p>Clears live fields and replays the opening scene (<code>initialFill</code>, <code>initialSplatCount</code>, <code>presetSplats</code>, and the initial dissipation ramp) without tearing down WebGL resources.</p> <pre><code>fluidRef.handle.reseed();</code></pre> <h3>randomSplats(count)</h3> <p>The queued backlog is capped at 64 and the engine consumes at most 16 per frame, so repeated calls
	saturate instead of growing without bound. Non-finite or negative counts are ignored.</p> <table><thead><tr><th>Parameter</th><th>Type</th><th>Description</th></tr></thead><tbody><tr><td><code>count</code></td><td><code>number</code></td><td></td></tr></tbody></table> <pre><code>// Add 10 random splats
fluidRef.handle.randomSplats(10);</code></pre> <h3>pause()</h3> <p>Stops the animation loop; the WebGL context stays alive. Idempotent.</p> <pre><code>fluidRef.handle.pause();</code></pre> <h3>resume()</h3> <p>Idempotent.</p> <pre><code>fluidRef.handle.resume();</code></pre> <h3>isPaused</h3> <p>Readonly. Not a reactive store.</p> <pre><code></code></pre> <h3>getPerformanceState()</h3> <p>The <code>autoPerformance</code> governor state. Pull-based: no events are emitted.</p> <pre><code></code></pre> <hr/> <h2>Types</h2> <h3>RGB</h3> <p>The range depends on where it is used:</p> <table><thead><tr><th>Context</th><th>Range</th><th>Notes</th></tr></thead><tbody><tr><td><code>backColor</code> prop</td><td>0-255</td><td>CSS-style. Normalized internally before reaching the shader.</td></tr><tr><td><code>FluidHandle.splat()</code> color</td><td>0-1</td><td>Linear. Values above 1 are valid HDR and create bloom highlights.</td></tr><tr><td><code>PresetSplat.color</code></td><td>0-1</td><td>Linear. Same convention as <code>splat()</code>.</td></tr><tr><td><code>revealCoverColor</code>, <code>revealAccentColor</code>, <code>revealFringeColor</code></td><td>0-1</td><td>Linear.</td></tr></tbody></table> <pre><code></code></pre> <h3>PerformanceState</h3> <p>Snapshot returned by <code>FluidHandle.getPerformanceState()</code>.</p> <pre><code></code></pre> <h3>PresetSplat</h3> <p>Applied once at construction.</p> <table><thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead><tbody><tr><td><code>x</code></td><td><code>number</code></td><td>X position, 0-1 (left to right)</td></tr><tr><td><code>y</code></td><td><code>number</code></td><td>Y position, 0-1 (bottom to top)</td></tr><tr><td><code>dx</code></td><td><code>number</code></td><td>X velocity (raw, not scaled by <code>splatForce</code>)</td></tr><tr><td><code>dy</code></td><td><code>number</code></td><td>Y velocity (raw, not scaled by <code>splatForce</code>)</td></tr><tr><td><code>color</code></td><td><code>RGB</code></td><td>0–1 linear; values above 1 are valid HDR</td></tr></tbody></table> <pre><code></code></pre> <h3>Obstruction</h3> <p>An item of the <code>obstructions</code> prop. See <a>Container Shapes</a>.</p> <table><thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead><tbody><tr><td><code>d</code></td><td><code>string?</code></td><td>SVG path data (path mode). Takes precedence over <code>text</code>.</td></tr><tr><td><code>text</code></td><td><code>string?</code></td><td>Text to rasterize (text mode). Centered in the mask.</td></tr><tr><td><code>font</code></td><td><code>string?</code></td><td>CSS font for text mode. Default <code>'bold 72px sans-serif'</code>.</td></tr><tr><td><code>viewBox</code></td><td><code>[number, number, number, number]?</code></td><td>viewBox for path mode. Default <code>[0, 0, 100, 100]</code>.</td></tr><tr><td><code>fillRule</code></td><td><code>'nonzero' | 'evenodd'?</code></td><td>Fill rule for path mode. Default <code>'nonzero'</code>.</td></tr><tr><td><code>offset</code></td><td><code></code></td><td>0-1 canvas-space translation after the fit transform. Default <code></code>.</td></tr><tr><td><code>scale</code></td><td><code>number?</code></td><td>Multiplier on the fit scale. Default 1.</td></tr><tr><td><code>fit</code></td><td><code>'contain' | 'fill'?</code></td><td>viewBox→canvas mapping. <code>'contain'</code> (default) uniform-fits + centers (letterboxes); <code>'fill'</code> stretches to fill at any aspect (for maze/nozzle channels). Path mode only.</td></tr></tbody></table> <pre><code></code></pre> <h3>FlowConfig</h3> <p>Omitting <code>flow</code> leaves splat behavior unchanged. <code>FluidReveal</code> and <code>FluidDistortion</code> ignore flow visualization because their display shaders are
	authoritative. When set, <code>flow.boundary</code> overrides individual canvas edges;
	legacy <code>openBoundary</code> is only the fallback for unspecified edges.</p> <pre><code></code></pre> <p>Use <code>FlowSource</code> for persistent point/line/rect emitters, <code>FlowOutlet</code> for edge sponge/drain zones, <code>FlowScalarField</code> for temperature or ink-like
		quantities, <code>FlowForce</code> for gravity, pressure-gradient body force, buoyancy, or opt-in disturbance, and <code>PrescribedFlowField</code> for custom uploaded flow grids. In <code>mode: 'prescribed'</code>, source velocity and
	forces are ignored so the velocity remains exactly prescribed; use <code>'hybrid'</code> when you want to add live velocity before projection.
	Outlets drain fields near an edge; use <code>flow.boundary</code> to decide which
	edges are actual pressure-open boundaries.</p> <h3>FlowOutlet</h3> <pre><code></code></pre> <p><code>from</code>/<code>to</code> delimit the edge interval (defaults 0/1); <code>width</code> is UV edge-zone width (default 0.035). Dye clearing uses <code>clearDye</code> (default 0); <code>clearScalars</code> defaults true. <code>clearVelocity</code> defaults false. When true, <code>velocity: 'damp'</code> (the default) retains the legacy fixed-factor velocity drain: it removes flux.
	Preset defaults are unchanged.</p> <p>Opt into <code>velocity: 'relax'</code> to calm the edge without removing normal section flux:
	relax normal velocity toward its mask-weighted fluid mean per column (left/right) or row
	(top/bottom), tangential velocity toward zero. Only fluid cells inside the outlet interval
	contribute to that mean; solids remain untouched. Weight is <code>exp(−dt × relaxRate × gate²)</code> with the same smoothstep edge gate as damp mode. <code>relaxRate</code> is finite and positive, per simulation second (default 10).
	Invalid modes/rates throw <code>RangeError</code>. Neither option affects velocity unless <code>clearVelocity</code> is true; dye/scalar clearing is unchanged. This preserves flux
	in the outlet pass, not a guarantee of whole-solver conservation through obstructions.</p> <p>Turning relax on or off allocates or frees its reduction targets. Changing the rate, extent
	or edge is a hot update with no allocation.
	Prescribed-only mode keeps its prescribed velocity, ignoring velocity outlets.</p> <pre><code></code></pre> <p><code>low-dissipation</code> reduces explicit scalar fading; it is not a MacCormack/BFECC
	advection correction. For uploaded grids, replace immutable data objects or bump <code>version</code> when values change so WebGL textures are re-uploaded.
	For velocity and pressure plots, <code>FlowVisualization.range</code> maps raw field
	values onto the selected transfer function; <code>transfer: 'cfd'</code> provides a
	blue→cyan→green→yellow→red engineering-style magnitude ramp.</p> <h3>Disturbance (opt-in)</h3> <p><code>kind: 'disturbance'</code> adds smooth seeded value-noise acceleration before projection. <code>acceleration</code> is the peak forcing coefficient in simulation velocity units per second
	(texels/s², the same units as <code>pressureGradient.vector</code>), not a promised velocity RMS
	or strict noise-sample bound. <code>correlationTime</code> is positive seconds of accumulated simulation
	time, never wall time; <code>scale</code> is positive canvas-height units.
	The optional <code>region</code> is a positive UV rectangle inside [0, 1], with y increasing
	bottom-to-top and a separable cos² taper to zero at every edge; omission uses the whole domain. <code>seed</code> is an integer 0–65535, default 704. All numeric fields must be finite;
	invalid values throw <code>RangeError</code> before GPU changes.</p> <p>This is rig noise, not turbulence synthesis. To set <code>acceleration</code>, measure the RMS of
	the inlet velocity fluctuation as a fraction of mean inlet speed U, at a probe just downstream of the
	region, with the disturbance disabled subtracted in quadrature. Roughly 1% U is a starting point.
	The same seed and dt sequence reproduce the same field on a given GPU and driver.
	Changing <code>acceleration</code>, <code>correlationTime</code> or <code>scale</code> is a hot update with no
	allocation. Zero acceleration skips the pass; omitting the force leaves existing scenes unchanged.</p> <h3>Fixed-composition inflow and thermal emission (opt-in)</h3> <p>Set <code>FlowSource.inflow: true</code> to relax supplied dye/scalar channels toward
	their configured targets with weight <code>1 − exp(−rate × dt × footprint)</code>,
	instead of accumulating them indefinitely. Unsupplied scalar channels survive;
	velocity remains additive. Dye alpha remains deposited thickness, never temperature.
	Source <code>rate</code> is per second; <code>velocity</code> is simulation texels per second.</p> <p><code>diffusivity</code> defaults to 0 and uses the same model-relative, resolution-scaled
	coefficient convention as <code>viscosity</code>, not calibrated SI units. For a model-relative
	Prandtl ratio <code>Pr &gt; 0</code>, set <code>diffusivity = viscosity / Pr</code>. Velocity
	and thermal solves apply this convention on their respective grids.
	Conduction uses implicit Jacobi iterations (default 40); check iteration
	doubling and timestep/grid refinement for your scene. <code>wall: 'isothermal'</code> removes heat at ambient-zero walls; default <code>'insulated'</code> has zero wall heat flux.
	Open canvas edges have zero diffusive flux. Thermal advection excludes solid donors/traces;
	other scalar channels retain legacy transport. With <code>advectionScheme: 'maccormack'</code>,
	thermal channels and emission/absorption concentration RGB receive a donor-limited, boundary-aware second-order correction;
	ordinary dye/nonthermal scalars remain unchanged. Salt thickness stays first-order; sticky/reveal/distortion retain legacy transport.
	Thermal/salt storage uses full float when WebGL2 float render targets
	and float-linear filtering are available; otherwise half-float roundoff can dominate weak cooling.
	Explicit <code>diffusivity: 0</code> preallocates the optional solve for allocation-free coefficient updates; omit it to allocate nothing. <code>walls: 'no-slip'</code> enables
	viscous wall shear and requires nonzero viscosity; default <code>'free-slip'</code> is unchanged.</p> <p>Temperature is normalized excess above ambient: 0 ambient, 1 inlet. <code>temperatureRatio</code> is inlet/ambient absolute temperature (default 6, minimum 1.01 to keep radiation numerically resolved). <code>radiativeCooling</code> defaults to 0; positive values enable net optically thin
	radiation, a declared per-second heat loss solved implicitly, not dye fading.
	All new coefficients must be finite and nonnegative; <code>diffusionIterations</code> must be a positive integer. Invalid new fields throw <code>RangeError</code> before GPU changes.</p> <p><code>emission</code> replaces dye display and field overlays with linear radiance <code>salt × intensity × exp(−excitation × (1 / normalizedAbsoluteTemperature − 1))</code>.
	Bloom reads emitted light, not cold salt; one tone map and one sRGB encode follow.
	Use <code>toneMapping: 'agx'</code> for incandescent highlights. Reveal/distortion remain authoritative.
	Sources, colours and coefficients hot-update without reallocating targets or recompiling shaders;
	presence/dimension changes own their optional resources. RGB salts share one excitation law;
	this constant-density reduced thermal-emission model is not calibrated combustion CFD.</p> <h3>Pulsed sources and dye cycles (opt-in)</h3> <p><code>FlowSource.pulse</code> scales the source <code>velocity</code> by <code>floor + (1 − floor) · max(0, cos(2π t / period))<sup>sharpness</sup></code>; peak gain is
	always 1, <code>floor</code> defaults to 0 and <code>sharpness</code> to 12. <code>FlowSource.dyeCycle</code> replaces <code>dye</code> with a linear, wrapping cycle through <code>colors</code> (at least two) every <code>period</code> seconds. Both are clocked by solver
	time <code>t</code>, so they pause with the solver and repeat exactly under <code>deterministicMode</code>. Dye and scalars stay constant under a pulse. Invalid values throw a <code>RangeError</code> at configuration time. They are hot values: changing them needs no rebuild.</p> <pre><code></code></pre> <hr/> <h2>Beer–Lambert transmitted dye (opt-in)</h2> <p><code>visualization.absorption</code> interprets dye RGB as three independent species
	concentrations. <code>absorbance: [RGB, RGB, RGB]</code> supplies each species' RGB optical
	depth per concentration; <code>backlight</code> is linear RGB radiance, default <code></code>. Display is <code>sRGB(backlight × exp(−Σ concentration × absorbance))</code> with exactly one encoding,
	no tone curve, bloom, sunrays, thickness shading or specular. Blue/green overlap can
	be dark green from absorption alone. All values must be finite and nonnegative;
	invalid vectors and simultaneous emission throw <code>RangeError</code> before GPU work.
	Reveal/distortion retain precedence. RGB concentration shares the bounded thermal
	transport/full-float capability policy; no scalar field or emission target is required.</p> <p>Turning absorption on or off recompiles the display shader and reallocates the concentration
	targets. Changing absorbance or backlight values is a hot update with no allocation or shader compile.
	For a white backlit channel use opaque rendering and white <code>backColor</code>, then
	CSS <code>mix-blend-mode: multiply</code> over a white/grey SVG backdrop. Coefficients
	approximate three colour bands, not measured spectra; fluorescence is not modelled.</p> <h3>Passive streak tracers (opt-in)</h3> <p><code>flow.tracers</code> requires <code>flow.visualization.absorption</code>. This is <strong>visualization only, not concentration</strong>: grid dye keeps running, velocity is
	unaffected, and tracer optical depth adds to absorption before glass. Supply 1–3 nondegenerate
	segments in bottom-up UV [0, 1]; <code>species: 0 | 1 | 2</code> selects the matching absorbance vector. <code>capacity</code> defaults to 262144, an integer multiple of 512 in 512–1048576. <code>rate</code> defaults to 2048 particles per simulation second shared across sources. <code>sigma</code> defaults to 0.75 dye texels, finite in 0.25–4/3; rate must be finite and positive.
	Invalid options throw <code>RangeError</code> before GPU transitions.</p> <p>Turning tracers on or off, or changing <code>capacity</code>, allocates or frees the tracer
	fields. Changing <code>rate</code>, <code>sigma</code> or <code>sources</code> is a hot update
	with no allocation. Fractional emission carries over when <code>rate</code> changes. Resizing keeps
	particle positions. Context restore reseeds the particles deterministically. When the ring is full,
	the oldest particles are recycled; wall sticking and sampling gaps remain. WebGL2 RGBA32F and
	RGBA16F additive blending are required; without them, tracers are disabled with a one-time warning
	and grid-dye absorption still applies.</p> <h3>Other public types</h3> <p>Also exported from the root:</p> <ul><li><code>ContextProbeAttributes</code> — the parameter type of <code>isWebGLAvailable()</code>.</li> <li><code>Obstruction</code>, <code>FlowSourceKind</code>, <code>FlowProfile</code>, <code>FlowScalarName</code>, <code>FlowAdvection</code>, <code>FlowVisualizationField</code>, <code>FlowTransfer</code> — parts of <code>FlowConfig</code> and <code>containerShape</code> / <code>obstructions</code>.</li> <li><code>FlowPulse</code>, <code>FlowDyeCycle</code> — the periodic velocity gain and dye colour cycle of a <code>FlowSource</code>.</li> <li><code>PresetBaseProps</code>, <code>InteractivePresetProps</code> — the props shared by the preset wrappers.</li></ul> <hr/> <h2>Deprecated helpers</h2> <p><code>mulberry32</code>, <code>randomSeed</code>, <code>generateColor</code>, <code>HSVtoRGB</code>, <code>normalizeColor</code>, <code>Rng</code> and <code>GetContextOptions</code> are internal helpers
	still exported from the root as <code>@deprecated</code> aliases. They still work and are removed in 2.0.
	Do not build new code on them.</p> <h2>GL-type-neutral API</h2> <p>No root-exported declaration mentions a <code>WebGL*</code> DOM type. Internal GL helper
	types (render-target, extension and resolved-config types) are not exported. <code>isWebGLAvailable()</code> accepts a <code>ContextProbeAttributes</code> object, <code></code>.</p> <h2>FluidEngine (Advanced)</h2> <p>Outside Svelte, import <code>FluidEngine</code> from <code>svelte-fluid/engine</code>, which never
	pulls in <code>.svelte</code> files. It is also exported from the package root.</p> <pre><code></code></pre> <p>Construct it with a <code>canvas</code> and a <code>FluidConfig</code>. It has the same <code>splat()</code>, <code>randomSplats()</code>, <code>pause()</code>, <code>resume()</code>, <code>isPaused</code>, and <code>getPerformanceState()</code> API as <code>FluidHandle</code>, plus:</p> <ul><li><code>setConfig(config)</code> — update configuration at runtime (respects the <a>4-bucket system</a>)</li> <li><code>dispose()</code> — free all GPU resources (textures, framebuffers, programs). The WebGL context is left intact for potential reuse.</li></ul> <h2>Experimental entry</h2> <p><code>svelte-fluid/experimental</code> exposes unstable engine surfaces: a free-surface liquid engine and a caller-clocked air engine. <strong>No semver promise:</strong> any minor release may change or remove them.</p> <ul><li><code>LiquidEngine</code> — a free-surface PIC/FLIP liquid on its own WebGL2 canvas, with terrain, three pigment species, exact sensor counts and drains (needs <code>EXT_color_buffer_float</code> and <code>EXT_float_blend</code>). Its scene, tick and sensor types are exported alongside.
		Terrain uses <code>Cell.Air</code> (0) and <code>Cell.Solid</code> (1). Values 2 to 6 are also solid and free for caller tags. The older <code>AIR</code>, <code>STONE</code>, <code>LOAM</code>, <code>INK</code>, <code>GATE</code>, <code>VINE</code> and <code>ROOT</code> constants are <code>@deprecated</code>.
		Types: <code>CellRect</code>, <code>CellVec</code>, <code>SpeciesCounts</code>, <code>LiquidSpecies</code>, <code>LiquidWind</code>, <code>LiquidRenderOptions</code>, <code>LiquidFill</code>, <code>LiquidRegion</code>, <code>LiquidEmit</code>. The older <code>Rect</code>, <code>Vec</code>, <code>Counts</code>, <code>Species</code>, <code>Wind</code> and <code>RenderOptions</code> names are <code>@deprecated</code>.</li> <li><code>createSteppedFluidEngine(options)</code> — a <code>FluidEngine</code> driven by your clock: <code>advance(steps, dt)</code>, <code>renderOnce()</code>, in-place <code>resize(w, h)</code>, and nonblocking air velocity readback with <code>queueVelocitySnapshot(tick, w, h)</code> / <code>pollVelocitySnapshot()</code>. Pass a snapshot to <code></code> so air deflects falling liquid. It has no <code>pause()</code>, <code>resume()</code> or <code>isPaused</code>: drive it with <code>advance</code> and <code>renderOnce</code>.</li></ul> <p>Coordinates differ between the two. <code>VelocitySnapshot</code> is normalized units per second, y up, bottom row first. <code>LiquidTick.wind</code> is cells per second, y down, top row first. To convert, use <code>vx = width · ux</code>, <code>vy = −height · uy</code>, and reverse the row order.</p> <pre><code></code></pre>`,1);function Se(I,V){le(V,!0);var k=ye(),P=pe(k);{let ie=fe(()=>[ge({headline:"API Reference — svelte-fluid",description:"FluidHandle, FlowConfig, FluidEngine, MetaballEngine, and public TypeScript types.",path:"/docs/api"}),ve([{name:"Home",path:"/"},{name:"Docs",path:"/docs"},{name:"API Reference",path:"/docs/api"}])]);be(P,{title:"API Reference — svelte-fluid",description:"svelte-fluid FluidHandle, TypeScript types, FlowConfig, standalone FluidEngine, MetaballEngine, and experimental entry reference.",markdownHref:"/docs/api.md",get jsonLd(){return me(ie)}})}var r=e(P,8),E=o(r);E.textContent=`<script lang="ts">
  import { Fluid } from 'svelte-fluid';
  import type { FluidHandle } from 'svelte-fluid';

  let fluidRef: { handle: FluidHandle };
<\/script>

<Fluid bind:this={fluidRef} />

<button onclick={() => fluidRef.handle.randomSplats(5)}>
  Add splats
</button>`,t(r);var n=e(r,4),q=o(n);q.textContent=`<script lang="ts">
  import { LavaLamp } from 'svelte-fluid';
  import type { FluidHandle } from 'svelte-fluid';

  let lampRef: { handle: FluidHandle };
<\/script>

<LavaLamp bind:this={lampRef} />`,t(n);var a=e(n,10),O=o(a);O.textContent=`// Inject a bright red splat at the center moving rightward
fluidRef.handle.splat(0.5, 0.5, 500, 0, { r: 1.5, g: 0.1, b: 0.1 });`,t(a);var i=e(a,16),H=o(i);H.textContent=`fluidRef.handle.lockDecay();
if (fluidRef.handle.isDecayLocked) {
  fluidRef.handle.unlockDecay();
}`,t(i);var c=e(i,32),W=o(c);W.textContent=`if (fluidRef.handle.isPaused) {
  fluidRef.handle.resume();
}`,t(c);var s=e(c,6),N=o(s);N.textContent=`const perf = fluidRef.handle.getPerformanceState();

if (perf.enabled && perf.tier !== 'none') {
  console.info(\`Fluid quality shed: \${perf.tier}\`);
}`,t(s);var l=e(s,12),M=o(l);M.textContent=`interface RGB {
  r: number;
  g: number;
  b: number;
}`,t(l);var p=e(l,6),U=o(p);U.textContent=`type PerformanceTier = 'none' | 'pressure' | 'substeps';
type PerformanceAction = 'none' | 'shed-pressure' | 'shed-substeps';

interface PerformanceState {
  readonly enabled: boolean;
  readonly tier: PerformanceTier;
  readonly emaMs: number;
  readonly msSinceLastChange: number;
  readonly targetFrameMs: number;
  readonly pressureIterations: number;
  readonly substeps: number;
  readonly minPressureIterations: number;
  readonly minSubsteps: number;
  readonly lastAction: PerformanceAction;
}`,t(p);var u=e(p,8),j=o(u);j.textContent=`interface PresetSplat {
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: RGB;
}`,t(u);var h=e(u,4),X=e(o(h),3);d(),t(h);var m=e(h,2),G=e(o(m)),_=e(o(G),5),f=e(o(_)),Y=o(f);Y.textContent="{ x: number; y: number }?",t(f);var T=e(f),$=e(o(T));$.textContent="{ x: 0, y: 0 }",d(),t(T),t(_),d(2),t(G),t(m);var b=e(m,2),K=o(b);K.textContent=`interface Obstruction {
  d?: string;
  text?: string;
  font?: string;
  viewBox?: [number, number, number, number];
  fillRule?: 'nonzero' | 'evenodd';
  offset?: { x: number; y: number };
  scale?: number;
  fit?: 'contain' | 'fill';
}`,t(b);var g=e(b,6),J=o(g);J.textContent=`interface FlowConfig {
  walls?: 'free-slip' | 'no-slip';
  mode?: 'live' | 'prescribed' | 'hybrid';
  boundary?: { left?: 'wall'|'open'; right?: 'wall'|'open'; top?: 'wall'|'open'; bottom?: 'wall'|'open' };
  sources?: FlowSource[];
  outlets?: FlowOutlet[];
  scalarFields?: FlowScalarField[];
  forces?: FlowForce[];
  prescribed?: PrescribedFlowField;
  visualization?: FlowVisualization;
  tracers?: {
    sources: ReadonlyArray<{ from: Vec2; to: Vec2; species: 0 | 1 | 2 }>;
    capacity?: number;
    rate?: number;
    sigma?: number;
  };
}`,t(g);var v=e(g,6),Z=o(v);Z.textContent=`interface FlowOutlet {
  edge: 'left' | 'right' | 'top' | 'bottom';
  from?: number;
  to?: number;
  width?: number;
  clearDye?: number;
  clearVelocity?: boolean;
  velocity?: 'damp' | 'relax';
  relaxRate?: number;
  clearScalars?: boolean;
}`,t(v);var y=e(v,8),Q=o(y);Q.textContent=`interface FlowScalarField {
  name: string;
  diffusivity?: number;
  diffusionIterations?: number;
  wall?: 'insulated' | 'isothermal';
  radiativeCooling?: number;
  temperatureRatio?: number;
  dissipation?: number;
  advection?: 'standard' | 'low-dissipation';
  color?: RGB;
	range?: [number, number];
}

type Vec2 = { x: number; y: number };

type FlowForce =
  | { kind: 'gravity'; vector: Vec2 }
  | { kind: 'pressureGradient'; vector: Vec2 }
  | { kind: 'buoyancy'; scalar: string; direction?: Vec2; strength: number; ambient?: number }
  | {
      kind: 'disturbance';
      acceleration: number;
      region?: { x: number; y: number; width: number; height: number };
      correlationTime: number;
      scale: number;
      seed?: number;
    };

interface FlowVisualization {
  emission?: { scalar: string; intensity: number; excitation: number };
  absorption?: { absorbance: [RGB, RGB, RGB]; backlight?: RGB };
  colorBy?: 'dye' | 'speed' | 'pressure' | 'temperature' | 'scalar';
  scalar?: string;
  glowBy?: 'speed' | 'scalar' | 'none';
  transfer?: 'fire' | 'water' | 'ink' | 'viridis' | 'cfd';
  range?: [number, number];
  scale?: number;
}

interface FlowGridField {
  width: number;
  height: number;
  data: ArrayLike<number>;
  scale?: number;
  version?: number | string;
}`,t(y);var w=e(y,24),ee=o(w);ee.textContent=`interface FlowPulse { period: number; floor?: number; sharpness?: number }
interface FlowDyeCycle { colors: ReadonlyArray<RGB>; period: number }`,t(w);var x=e(w,6),oe=e(o(x),6);oe.textContent="{ r: 1, g: 1, b: 1 }",d(5),t(x);var F=e(x,24),te=e(o(F),7);te.textContent="{ failIfMajorPerformanceCaveat?: boolean }",d(),t(F);var R=e(F,6),de=o(R);de.textContent="import { FluidEngine } from 'svelte-fluid/engine';",t(R);var C=e(R,4),D=o(C),re=e(o(D),2);d(),t(D),d(2),t(C);var S=e(C,6),L=e(o(S),2),ne=e(o(L),14);ne.textContent="LiquidEngine.step({ wind })",d(11),t(L),t(S);var B=e(S,4),ae=o(B);ae.textContent="import { LiquidEngine, createSteppedFluidEngine } from 'svelte-fluid/experimental';",t(B),ue(()=>{z(X,"href",`${A??""}/docs/shapes#obstructions`),z(re,"href",`${A??""}/docs/configuration#hot-update-buckets`)}),ce(I,k),he()}export{Se as component};
