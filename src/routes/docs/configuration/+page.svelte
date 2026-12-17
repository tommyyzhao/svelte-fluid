<script lang="ts">
	import { base } from '$app/paths';
	import SeoHead from '../../components/SeoHead.svelte';
	import { breadcrumbGraph, techArticleNode } from '../../components/seo.js';
</script>

<SeoHead
	title="Configuration — svelte-fluid"
	description="Complete prop reference for the FluidConfig interface in svelte-fluid: simulation, shading, bloom, sunrays, glass optics, reveal, distortion, and flow fields."
	markdownHref="/docs/configuration.md"
	jsonLd={[
		techArticleNode({
			headline: 'Configuration — svelte-fluid',
			description: 'Complete prop reference for the FluidConfig interface in svelte-fluid.',
			path: '/docs/configuration'
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Configuration', path: '/docs/configuration' }
		])
	]}
/>

<h1>Configuration</h1>
<p class="subtitle">
	Every <code>FluidConfig</code> field is optional. Presets accept only a few of these; see <a href="{base}/docs/presets">Presets</a>.
</p>

<!-- ================================================================ -->
<h2>Simulation</h2>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>simResolution</code></td>
			<td><code>number</code></td>
			<td><code>128</code></td>
			<td>Velocity grid resolution.</td>
		</tr>
		<tr>
			<td><code>dyeResolution</code></td>
			<td><code>number</code></td>
			<td><code>1024</code></td>
			<td>Dye grid resolution. Clamped to 512 if linear filtering is unsupported.</td>
		</tr>
		<tr>
			<td><code>densityDissipation</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>Dye fade rate.</td>
		</tr>
		<tr>
			<td><code>initialDensityDissipation</code></td>
			<td><code>number</code></td>
			<td>same as <code>densityDissipation</code></td>
			<td>Starting dissipation value, ramped to <code>densityDissipation</code> over the duration. No ramp by default.</td>
		</tr>
		<tr>
			<td><code>initialDensityDissipationDuration</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Simulation-time seconds over which to ramp from initial to steady dissipation. 0 disables the ramp.</td>
		</tr>
		<tr>
			<td><code>initialDensityDissipationCurve</code></td>
			<td><code>'linear' | 'easeOut' | 'exp' | 'step'</code></td>
			<td><code>'linear'</code></td>
			<td>Easing curve for the initial dissipation ramp. <code>'exp'</code> produces a smooth asymptotic cooling tail into exact steady-state lock; <code>'easeOut'</code> decelerates quadratically.</td>
		</tr>
		<tr>
			<td><code>interactionDensityDissipation</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Optional whisper density dissipation applied only while a pointer is pressed and splatting (<code>pointerMode</code> <code>'splat'</code> or <code>'hybrid'</code>), returning immediately to <code>densityDissipation</code> on release so locked canvases resist whiteout.</td>
		</tr>
		<tr>
			<td><code>densityLockTarget</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Optional peak-dye brightness target (linear RGB). When positive, automatically locks decay to <code>0</code> once the opening cools to or below this threshold.</td>
		</tr>
		<tr>
			<td><code>dyeAdvection</code></td>
			<td><code>'semilagrangian' | 'maccormack' | 'marbled'</code></td>
			<td><code>'semilagrangian'</code></td>
			<td>Ordinary dye advection scheme. <code>'maccormack'</code> applies Selle-limited 2nd-order advection so locked tapestries stay sharp under prolonged stirring. <code>'marbled'</code> adds one dye texture to remember the colors at zero decay and gently restore them in motion. Painted strokes gradually fade back into the pattern. Both modes require linear filtering and otherwise use semi-Lagrangian advection.</td>
		</tr>
		<tr>
			<td><code>dyeMixMode</code></td>
			<td><code>'additive' | 'paint'</code></td>
			<td><code>'additive'</code></td>
			<td>How pointer and imperative dye splats blend with existing dye. <code>'additive'</code> accumulates glowing RGB light; <code>'paint'</code> replaces pigment (like acrylic pour / Ebru marbling) so repeated strokes on <code>densityDissipation: 0</code> never blow out to white and dark colors can paint over bright clouds.</td>
		</tr>
		<tr>
			<td><code>colorRamp</code></td>
			<td><code>ReadonlyArray&lt;RGB&gt; | null</code></td>
			<td><code>null</code></td>
			<td>Optional 2–8 stop linear/HDR RGB display ramp mapping dye luminance from cool shadow to hottest peak (immune to grey mudding).</td>
		</tr>
		<tr>
			<td><code>colorRampRange</code></td>
			<td><code>[number, number]</code></td>
			<td><code>[0, 1]</code></td>
			<td>Input dye-luminance range mapped onto <code>colorRamp</code>.</td>
		</tr>
		<tr>
			<td><code>pointerMode</code></td>
			<td><code>'splat' | 'stir' | 'hybrid'</code></td>
			<td><code>'splat'</code></td>
			<td><code>'splat'</code> injects velocity + dye; <code>'stir'</code> injects velocity only; <code>'hybrid'</code> stirs velocity-only on hover and paints crisp splats on press+drag.</td>
		</tr>
		<tr>
			<td><code>stirRadius</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Optional brush radius override used when <code>pointerMode === 'stir'</code>. Falls back to <code>splatRadius</code>.</td>
		</tr>
		<tr>
			<td><code>stirForce</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Optional stick-in-water coupling force override used when stirring (<code>pointerMode === 'stir'</code> or hover in <code>'hybrid'</code>). Falls back to <code>splatForce</code>.</td>
		</tr>
		<tr>
			<td><code>ambientDrift</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Gentle, bounded divergence-free curl drift (texels/s²). <code>0</code> settles cleanly on idle (0% idle GPU); <code>&gt; 0</code> keeps locked tapestries slowly breathing.</td>
		</tr>
		<tr>
			<td><code>initialFill</code></td>
			<td><code>InitialFillConfig | null</code></td>
			<td><code>null</code></td>
			<td>Single-pass procedural opening fill (<code>'palette'</code> RGB marbling or <code>'energy'</code> scalar field) with aligned initial curl swirl.</td>
		</tr>
			<tr>
				<td><code>velocityDissipation</code></td>
				<td><code>number</code></td>
				<td><code>0.2</code></td>
				<td>Velocity fade rate.</td>
			</tr>
			<tr>
				<td><code>advectionScheme</code></td>
				<td><code>'semilagrangian' | 'maccormack'</code></td>
				<td><code>'semilagrangian'</code></td>
				<td>
					Velocity advection scheme. <code>'maccormack'</code> can keep flow/structured
					scenes crisper, but can look angular or cubey on diffuse decorative dye. Dye and
					nonthermal scalars stay semi-Lagrangian; opt-in thermal scalars and emission/absorption
					concentration RGB receive a bounded, boundary-aware correction (thickness stays first-order). Devices without linear filtering fall back to
					<code>'semilagrangian'</code>. Construct-only.
				</td>
			</tr>
			<tr>
				<td><code>maxTimeStep</code></td>
				<td><code>number</code></td>
				<td><code>1 / 60</code></td>
				<td>Maximum simulated seconds per solver substep. Lower values help fast, narrow flows stay stable.</td>
			</tr>
			<tr>
				<td><code>substeps</code></td>
				<td><code>number</code></td>
				<td><code>1</code></td>
				<td>Minimum solver substeps per animation frame, independent of presentation cadence. Higher values improve stability at extra GPU cost.</td>
			</tr>
			<tr>
				<td><code>viscosity</code></td>
				<td><code>number</code></td>
				<td><code>0</code></td>
				<td>Dimensionless implicit velocity-diffusion coefficient, not calibrated SI kinematic viscosity. Check iteration, timestep and grid convergence for your intended scene.</td>
			</tr>
			<tr>
				<td><code>viscosityIterations</code></td>
				<td><code>number</code></td>
				<td><code>8</code></td>
				<td>Jacobi iterations for the viscosity solve.</td>
			</tr>
			<tr>
				<td><code>wallFriction</code></td>
				<td><code>number</code></td>
				<td><code>0</code></td>
				<td>Velocity damping near interior obstruction masks. Approximates wall shear/no-slip drag.</td>
			</tr>
			<tr>
				<td><code>wallFrictionWidth</code></td>
				<td><code>number</code></td>
				<td><code>1</code></td>
				<td>Width of the obstruction-adjacent wall-friction band in simulation cells.</td>
			</tr>
			<tr>
				<td><code>pressure</code></td>
			<td><code>number</code></td>
			<td><code>0.8</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>pressureIterations</code></td>
			<td><code>number</code></td>
			<td><code>20</code></td>
			<td>Per frame.</td>
		</tr>
		<tr>
			<td><code>autoPerformance</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Opt-in frame-time governor. Under sustained load it lowers quality only: pressure iterations first, then substeps. It never auto-restores quality, and deterministic <code>advance()</code> runs ignore it.</td>
		</tr>
		<tr>
			<td><code>autoPerformanceTargetFrameMs</code></td>
			<td><code>number</code></td>
			<td><code>1000 / 60</code></td>
			<td>Average live-frame budget used by <code>autoPerformance</code>. Use approximately <code>33.33</code>, <code>16.67</code>, or <code>8.33</code> for 30, 60, or 120 Hz targets. Hot-updatable.</td>
		</tr>
		<tr>
			<td><code>autoPerformanceMinPressureIterations</code></td>
			<td><code>number</code></td>
			<td><code>8</code></td>
			<td>Lower bound for <code>autoPerformance</code> pressure-iteration shedding.</td>
		</tr>
		<tr>
			<td><code>autoPerformanceMinSubsteps</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>Lower bound for <code>autoPerformance</code> substep shedding.</td>
		</tr>
		<tr>
			<td><code>curl</code></td>
			<td><code>number</code></td>
			<td><code>30</code></td>
			<td>Vorticity confinement strength.</td>
		</tr>
		<tr>
			<td><code>vorticityAdaptive</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>
				Adaptive vorticity confinement blend. <code>0</code> disables adaptive gating (legacy
				magnitude); <code>1</code> enables full local adaptive scaling by vorticity magnitude.
				Confinement is separately attenuated next to solid boundaries (a bugfix), so output
				near obstructions is attenuated regardless of this value.
			</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Splats</h2>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>splatRadius</code></td>
			<td><code>number</code></td>
			<td><code>0.15</code></td>
			<td>Splat radius in NDC units.</td>
		</tr>
		<tr>
			<td><code>splatForce</code></td>
			<td><code>number</code></td>
			<td><code>2200</code></td>
			<td>Stick-in-water pointer velocity coupling force (<code>2000</code> = 1.0× cursor speed target before pressure projection; tapers as <code>√(force/2000)</code> below 2000 and scales linearly above).</td>
		</tr>
		<tr>
			<td><code>splatOnHover</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Create splats on mouse or pen move without requiring a press (never for touch). No effect when <code>pointerInput</code> is false.</td>
		</tr>
		<tr>
			<td><code>splatOnClick</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code> (<code>true</code> on <code>FluidBackground</code>)</td>
			<td>Emit a gentle splat burst immediately on pointer down (click/tap) even without dragging. Holding and dragging continues the stroke normally.</td>
		</tr>
		<tr>
			<td><code>hoverDwellDelay</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code> (<code>3</code> on <code>FluidBackground</code>)</td>
			<td>Seconds a non-touch cursor must rest still at one spot (when <code>splatOnHover</code> is false) before hover autosplatting activates at the cursor. <code>null</code> or <code>&lt;= 0</code> disables dwell hover.</td>
		</tr>
		<tr>
			<td><code>hoverDwellDuration</code></td>
			<td><code>number</code></td>
			<td><code>3</code></td>
			<td>Seconds dwell-activated hover splatting continues after the user starts moving the cursor before returning to click/drag-only mode.</td>
		</tr>
		<tr>
			<td><code>pointerInput</code></td>
			<td><code>boolean</code></td>
			<td><code>true</code></td>
			<td>Enable mouse, touch and pen input (Pointer Events). Drags that leave the canvas keep splatting until release; pen pressure scales force 0.5x-1.5x. While true on a canvas target the canvas gets <code>touch-action: none</code>; when false it does not block touch scrolling.</td>
		</tr>
		<tr>
			<td><code>pointerTarget</code></td>
			<td><code>'canvas' | 'window'</code></td>
			<td><code>'canvas'</code></td>
			<td>Where to attach pointer listeners. <code>'window'</code> drives the sim from pointer activity anywhere on the page and never blocks touch scrolling.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Visuals</h2>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>shading</code></td>
			<td><code>boolean</code></td>
			<td><code>true</code></td>
			<td>Diffuse relief from independently deposited thickness, not pigment brightness.
				Equal splats, including black pigment, have equal geometry. This passive thin
				layer is not a calibrated free-surface solve; recompiles the display program.</td>
		</tr>
		<tr>
			<td><code>specular</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Opt-in 0–1. Glossy studio-light highlight on the same surface (Blinn-Phong
				with Schlick Fresnel). Independent of <code>shading</code>. Turning it on or off
				recompiles the display program; other values are hot.</td>
		</tr>
		<tr>
			<td><code>refraction</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Opt-in 0–1. Refracts the image under the dye: the distortion image, or the
				fluid seen through <code>glass</code>. No effect on plain fluid, reveal, or page
				content behind a transparent canvas. No extra textures; values above 0 are hot.</td>
		</tr>
		<tr>
			<td><code>colorful</code></td>
			<td><code>boolean</code></td>
			<td><code>true</code></td>
			<td>Rotate pointer/touch splat colors over time. Does not change hand-authored <code>presetSplats</code>.</td>
		</tr>
		<tr>
			<td><code>colorUpdateSpeed</code></td>
			<td><code>number</code></td>
			<td><code>10</code></td>
			<td>Pointer/touch color rotation rate (1/seconds). Only matters when <code>colorful</code> is true.</td>
		</tr>
		<tr>
			<td><code>maxFps</code></td>
			<td><code>number | null</code></td>
			<td><code>0</code></td>
			<td>Opt-in maximum presented frames per second (for example <code>60</code> on 120 Hz displays presents half as many frames, which also halves presented motion cadence there). Simulation, input, and automatic splats still run every animation frame; only bloom, sunrays, display, glass, and presentation are capped. <code>0</code>/<code>null</code> presents every frame. Paused invalidations, resize/resume, explicit renders and the final settle frame bypass the cap. Negative/nonfinite values are ignored; <code>undefined</code> preserves the resolved hot value. Hot-updatable; no texture allocation or shader compilation.</td>
		</tr>
		<tr>
			<td><code>paused</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Pause simulation stepping. RAF stays live; dirty invalidations render immediately, stable images submit no rendering.</td>
		</tr>
		<tr>
			<td><code>backColor</code></td>
			<td><code>RGB</code></td>
			<td><code>{'{ r: 0, g: 0, b: 0 }'}</code></td>
			<td>0–255 RGB.</td>
		</tr>
		<tr>
			<td><code>initialBackColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>Opening backdrop in 0–255 RGB. Opaque dye uses this color for overexposed highlights even after the backdrop fades and cooling ends. The simulated dye stays unchanged.</td>
		</tr>
		<tr>
			<td><code>transparent</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Transparent canvas exterior (premultiplied alpha).</td>
		</tr>
		<tr>
			<td><code>clipBackColor</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>When <code>transparent</code> is true alongside a <code>containerShape</code> or <code>obstructions</code>, paint <code>backColor</code> strictly inside the fluid region while leaving the exterior, holes, and obstructed zones transparent.</td>
		</tr>
		<tr>
			<td><code>minContrast</code></td>
			<td><code>number</code></td>
			<td><code>0</code> (off)</td>
			<td>WCAG contrast floor (1-21) the display pass enforces against <code>contrastColor</code>: failing pixels are lightened or darkened with hue kept; pixels already passing against the reference are untouched. Glass reflections are excluded. <code>FluidText</code> defaults to 4.5 with an outline halo, not a fill correction; 3 is an opt-in for large text. Toggling on/off recompiles the display shader; changing the value is hot.</td>
		</tr>
		<tr>
			<td><code>contrastColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>Reference colour (0-255) for <code>minContrast</code>: the page behind transparent canvases, the text colour over opaque ones. No default: without it the correction is off (a guessed page colour would paint the canvas grey).</td>
		</tr>
		<tr><td><code>contrastMode</code></td><td><code>'floor' | 'outline'</code></td><td><code>'floor'</code></td><td>Outline draws a 1.5 CSS px halo around svgPath masks, preserving interior dye (SDF on WebGL2, coverage mask on WebGL1). FluidText uses outline. Other shapes use floor.</td></tr>

	</tbody>
</table>

<!-- ================================================================ -->
<h3>Tone mapping</h3>
<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>toneMapping</code></td>
			<td><code>'neutral' | 'agx' | 'none'</code></td>
			<td><code>'none'</code></td>
			<td>How bright dye and bloom are brought into display range. <code>'none'</code>
				(default) clips each channel, so every preset keeps its
				authored look and saturated HDR dye (fire, lava) stays vivid. Opt-in
				<code>'neutral'</code> (Khronos PBR Neutral shoulder) leaves in-range colours
				unchanged and rolls highlights off smoothly instead of clipping to white.
				Opt-in <code>'agx'</code> is a softer, filmic curve that desaturates highlights
				more. Hot-updatable: recompiles only the display program, no framebuffer
				allocation.</td>
		</tr>
	</tbody>
</table>
<p>Authored colours (splat and preset dye, <code>backColor</code>, <code>obstructionColor</code>)
	are display-referred sRGB. Bloom is encoded and added to the dye. With
	<code>'neutral'</code> or <code>'agx'</code> the combined colour is decoded to linear
	light, tone-mapped and encoded to sRGB once. Every mode is then composited over
	<code>backColor</code> and blue-noise dithered to reduce 8-bit banding.</p>

<h2>Bloom</h2>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>bloom</code></td>
			<td><code>boolean</code></td>
			<td><code>true</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>bloomIterations</code></td>
			<td><code>number</code></td>
			<td><code>8</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>bloomResolution</code></td>
			<td><code>number</code></td>
			<td><code>256</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>bloomIntensity</code></td>
			<td><code>number</code></td>
			<td><code>0.8</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>bloomThreshold</code></td>
			<td><code>number</code></td>
			<td><code>0.6</code></td>
			<td>Threshold on the brightest channel.</td>
		</tr>
		<tr>
			<td><code>bloomSoftKnee</code></td>
			<td><code>number</code></td>
			<td><code>0.7</code></td>
			<td></td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Sunrays</h2>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>sunrays</code></td>
			<td><code>boolean</code></td>
			<td><code>true</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>sunraysResolution</code></td>
			<td><code>number</code></td>
			<td><code>196</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>sunraysWeight</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td></td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Initial Splats</h2>
<p>Construct-only: changing these at runtime has no effect.
	<code>initialSplatCount</code>, <code>initialSplatCountMin</code>, and <code>initialSplatCountMax</code> are clamped to 0–64.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>initialSplatCountMin</code></td>
			<td><code>number</code></td>
			<td><code>5</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>initialSplatCountMax</code></td>
			<td><code>number</code></td>
			<td><code>25</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>initialSplatCount</code></td>
			<td><code>number | undefined</code></td>
			<td>—</td>
			<td>Overrides min/max.</td>
		</tr>
		<tr>
			<td><code>initialSplatRadius</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Optional radius override (same units as <code>splatRadius</code>) used only for opening splats at construction and <code>handle.reseed()</code>, enabling giant opening plumes with fine pointer strokes.</td>
		</tr>
		<tr>
			<td><code>initialSplatDensity</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Aspect-balanced opening splat density (splats per unit square, clamped 4–64). Overrides <code>initialSplatCount*</code> when positive for uniform coverage across cards and ultrawides.</td>
		</tr>
		<tr>
			<td><code>initialSplatIntensity</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>A positive value scales the opening dye brightness and gives each generated opening splat a minimum speed of 200. Construct-only.</td>
		</tr>
		<tr>
			<td><code>initialSplatDistribution</code></td>
			<td><code>'random' | 'stratified'</code></td>
			<td><code>'random'</code></td>
			<td>Opening splat placement. In <code>'random'</code> mode, dense bursts with explicit radius, density and intensity ≥ 5 sample hues independently across the full color wheel and direct later splats toward underexposed areas. <code>'stratified'</code> uses a 2D golden-ratio R2 low-discrepancy sequence with light jitter for homogeneous edge-to-edge opening coverage.</td>
		</tr>
		<tr>
			<td><code>seed</code></td>
			<td><code>number</code></td>
			<td>random per mount</td>
			<td>32-bit unsigned integer seed for the deterministic PRNG. Reused across resizes for consistent patterns.</td>
		</tr>
		<tr>
			<td><code>presetSplats</code></td>
			<td><code>PresetSplat[]</code></td>
			<td>—</td>
			<td>Hand-crafted splats applied after the random initial splats. Combine with <code>initialSplatCount: 0</code> to suppress random splats.</td>
		</tr>
		<tr>
			<td><code>requireHardwareAcceleration</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Reject a software/SwiftShader rendering path (<code>failIfMajorPerformanceCaveat</code>). When <code>true</code> and only a software renderer exists, the component shows its <a href="{base}/docs/components#fluid">WebGL fallback</a> instead of animating on a slow CPU path. Construct-only.</td>
		</tr>
		<tr>
			<td><code>maxPixelRatio</code></td>
			<td><code>number | null</code></td>
			<td><code>null</code></td>
			<td>Component prop, not a <code>FluidConfig</code> field (<code>FluidEngine</code> ignores it). Drawing-buffer DPR cap. The default, <code>null</code>, uses the native device pixel ratio; pass a number such as <code>2</code> to cap physical pixels on DPR 3+ screens. Texture allocation caps use physical pixels, while small-canvas quality tiers use CSS pixels, so DPR alone does not disable or enable effects. Construct-only.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Automatic Splats</h2>
<p>
	Timed bursts of dye and velocity, independent of pointer input.
</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>autoSplatRate</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Bursts per second. 0 = off.</td>
		</tr>
		<tr>
			<td><code>autoSplatCount</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>Splats per burst. Clamped to 0–16.</td>
		</tr>
		<tr>
			<td><code>autoSplatColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>0–1 linear. <code>null</code> = random color per splat.</td>
		</tr>
		<tr>
			<td><code>autoSplatVelocityX</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Raw, not scaled by <code>splatForce</code>. Ignored when <code>autoSplatSwirl</code> is nonzero.</td>
		</tr>
		<tr>
			<td><code>autoSplatVelocityY</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Raw. Negative = downward. Ignored when <code>autoSplatSwirl</code> is nonzero.</td>
		</tr>
		<tr>
			<td><code>autoSplatCenterX</code></td>
			<td><code>number</code></td>
			<td><code>0.5</code></td>
			<td>Horizontal center of the spawn band: <code>0</code> = left, <code>0.5</code> = center, <code>1</code> = right.</td>
		</tr>
		<tr>
			<td><code>autoSplatCenterY</code></td>
			<td><code>number</code></td>
			<td><code>0.5</code></td>
			<td>Vertical center of the spawn band: <code>0</code> = bottom, <code>0.5</code> = center, <code>1</code> = top.</td>
		</tr>
		<tr>
			<td><code>autoSplatEvenX</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Within each burst, use equal x positions such as 25%, 50%, 75% instead of random x positions.</td>
		</tr>
		<tr>
			<td><code>autoSplatSwirl</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Orbital velocity around the container center (canvas center for <code>svgPath</code> or no container). Positive = counter-clockwise.</td>
		</tr>
		<tr>
			<td><code>autoSplatBandHeight</code></td>
			<td><code>number</code></td>
			<td><code>0.1</code></td>
			<td>Height of the spawn band. <code>0</code> = one horizontal line, <code>0.1</code> = ±5%, <code>2.0</code> = full canvas.</td>
		</tr>
		<tr>
			<td><code>autoSplatBandWidth</code></td>
			<td><code>number</code></td>
			<td><code>1.0</code></td>
			<td>Width of the spawn band. <code>0</code> = one vertical line, <code>1.0</code> = full canvas width. Ignored when <code>autoSplatEvenX</code> is true.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Container</h2>
<p>The boundary is a physical wall, not a visual clip.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>containerShape</code></td>
			<td><code>ContainerShape | null</code></td>
			<td><code>null</code></td>
			<td><code>circle</code>, <code>frame</code>, <code>roundedRect</code>, <code>annulus</code> or <code>svgPath</code>; see <a href="{base}/docs/shapes">Container Shapes</a>. <code>null</code> = full rectangle.</td>
		</tr>
		<tr>
			<td><code>openBoundary</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Fluid leaves through the edges instead of bouncing; the shape becomes a visual crop, not a wall.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Glass</h2>
<p>Display-only glass over the container. Requires a <code>containerShape</code>.</p>
<p>On WebGL2 with a mask distance field, <code>svgPath</code> gets a channel-shaped glass cover: a flat center, beveled interior edges, chromatic refraction, and fixed upper-left skylight reflections visible even over dark fluid. Refraction stays inside the path; exterior walls remain uncovered. <code>glassThickness</code> sets bevel width as a fraction of mask height. Analytic shapes retain their existing vessel/rim models; WebGL1 or devices without a mask distance field retain the narrow coverage-mask rim.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>glass</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Ignored when <code>containerShape</code> is null.</td>
		</tr>
		<tr>
			<td><code>glassThickness</code></td>
			<td><code>number</code></td>
			<td><code>0.04</code></td>
			<td>Boundary refraction-band width for non-circle shapes, rim optics for circles, and bevel width relative to mask height for SVG covers. Does not define simulated fluid depth or physical vessel wall thickness.</td>
		</tr>
		<tr>
			<td><code>glassRefraction</code></td>
			<td><code>number</code></td>
			<td><code>0.4</code></td>
			<td>0–1, mapped to IOR 1.0–2.0.</td>
		</tr>
		<tr>
			<td><code>glassReflectivity</code></td>
			<td><code>number</code></td>
			<td><code>0.12</code></td>
			<td>Specular reflectivity (Fresnel F0), 0-1. 0 = matte, 1 = mirror.</td>
		</tr>
		<tr>
			<td><code>glassChromatic</code></td>
			<td><code>number</code></td>
			<td><code>0.15</code></td>
			<td>Chromatic aberration, 0–1.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Reveal</h2>
<p>Dye becomes an opacity mask. Colors are 0–1 linear.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>reveal</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>revealSensitivity</code></td>
			<td><code>number</code></td>
			<td><code>0.1</code></td>
			<td>Multiplier on dye intensity before the power curve. Higher = easier reveal.</td>
		</tr>
		<tr>
			<td><code>revealCurve</code></td>
			<td><code>number</code></td>
			<td><code>0.5</code></td>
			<td>Power exponent for reveal alpha. Higher = crisper edge, lower = softer gradient.</td>
		</tr>
		<tr>
			<td><code>revealCoverColor</code></td>
			<td><code>RGB</code></td>
			<td><code>{'{ r: 1, g: 1, b: 1 }'}</code></td>
			<td>Solid cover colour (0–1 linear). Also fills while <code>revealCoverImageUrl</code> loads, on error, and in <code>'contain'</code> margins.</td>
		</tr>
		<tr>
			<td><code>revealCoverImageUrl</code></td>
			<td><code>string | null</code></td>
			<td><code>null</code></td>
			<td>URL of an image or texture for the top cover layer. Clean feathered alpha by default; pass <code>null</code> to revert to solid cover.</td>
		</tr>
		<tr>
			<td><code>revealCoverFit</code></td>
			<td><code>'cover' | 'contain' | 'tile'</code></td>
			<td><code>'cover'</code></td>
			<td>Sizing/tiling mode for <code>revealCoverImageUrl</code>. <code>'tile'</code> wraps seamlessly on WebGL1 and WebGL2.</td>
		</tr>
		<tr>
			<td><code>revealCoverScale</code></td>
			<td><code>number</code></td>
			<td><code>1.0</code></td>
			<td>Texture size multiplier (<code>&gt; 1</code> zooms in / larger tiles, <code>&lt; 1</code> shrinks / denser tiles).</td>
		</tr>
		<tr>
			<td><code>revealAccentColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>{'{ r: 0.05, g: 0.16, b: 0.32 }'}</code></td>
			<td>Inner fringe, between cover and revealed content. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td>
		</tr>
		<tr>
			<td><code>revealFringeColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>{'{ r: 0.6, g: 0.7, b: 0.85 }'}</code></td>
			<td>Outer fringe. Order: cover → fringe → accent → transparent. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Distortion</h2>
<p>Fluid warps an image. Mutually exclusive with <code>reveal</code>.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>distortion</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td></td>
		</tr>
		<tr>
			<td><code>distortionPower</code></td>
			<td><code>number</code></td>
			<td><code>0.4</code></td>
			<td>How strongly the chosen field warps UV coordinates, 0-1. Each <code>distortionField</code> is scaled so the same value looks comparably strong.</td>
		</tr>
		<tr>
			<td><code>distortionField</code></td>
			<td><code>'pressure' | 'acceleration' | 'velocity'</code></td>
			<td><code>'pressure'</code></td>
			<td>What pushes the image around. <code>'pressure'</code>: it bulges where fluid crowds together and sinks into the centre of swirls. <code>'acceleration'</code>: it moves only where the flow speeds up, slows or turns, so steady flow leaves it still. <code>'velocity'</code>: it slides along the flow (the look before 1.4). Changing it recompiles the display shader; <code>'acceleration'</code> also keeps one extra velocity-sized texture. Unknown values throw a <code>RangeError</code>.</td>
		</tr>
		<tr>
			<td><code>distortionImageUrl</code></td>
			<td><code>string</code></td>
			<td>—</td>
			<td>Required when <code>distortion</code> is true. Loaded asynchronously.</td>
		</tr>
		<tr>
			<td><code>distortionFit</code></td>
			<td><code>'cover' | 'contain'</code></td>
			<td><code>'cover'</code></td>
			<td><code>'cover'</code> fills and crops; <code>'contain'</code> fits within.</td>
		</tr>
		<tr>
			<td><code>distortionScale</code></td>
			<td><code>number</code></td>
			<td><code>1.0</code></td>
			<td>&gt; 1 zooms out, &lt; 1 zooms in.</td>
		</tr>
		<tr>
			<td><code>distortionBleedX</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Fraction 0–0.5 the canvas extends past the visible area, to prevent edge bounce.</td>
		</tr>
		<tr>
			<td><code>distortionBleedY</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>See <code>distortionBleedX</code>.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Sticky</h2>
<p>Dye clings to a mask region. Combines with container shapes, bloom, sunrays and glass; mutually exclusive with reveal and distortion.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>sticky</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Toggling rebuilds the mask texture.</td>
		</tr>
		<tr>
			<td><code>stickyMask</code></td>
			<td><code>StickyMask</code></td>
			<td>—</td>
			<td>Text and/or SVG path. Required when <code>sticky</code> is true.</td>
		</tr>
		<tr>
			<td><code>stickyStrength</code></td>
			<td><code>number</code></td>
			<td><code>0.9</code></td>
			<td>0–1. 1 = dye never fades on the mask.</td>
		</tr>
		<tr>
			<td><code>stickyPressure</code></td>
			<td><code>number</code></td>
			<td><code>0.15</code></td>
			<td>Pushes fluid around the shape.</td>
		</tr>
		<tr>
			<td><code>stickyAmplify</code></td>
			<td><code>number</code></td>
			<td><code>0.3</code></td>
			<td>Splat intensity multiplier on the mask.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Obstructions</h2>
<p>Interior obstacles, independent of <code>containerShape</code>. Descriptor: <a href="{base}/docs/shapes#obstructions">Container Shapes</a>.</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>obstructions</code></td>
			<td><code>ReadonlyArray&lt;Obstruction&gt;</code></td>
			<td><code>undefined</code></td>
			<td>Union into one combined mask; allowed region is <code>container × (1 − obstruction)</code>. Changing it rebuilds the obstruction mask texture and recompiles the display shader. Mutually exclusive with <code>distortion</code>.</td>
		</tr>
		<tr>
			<td><code>obstructionColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>Fill painted over obstruction footprints, 0–255 RGB. <code>null</code> leaves them background-coloured. Setting or clearing it recompiles the display shader; changing the value is hot.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Flow scene</h2>
<p>
	<code>flow</code> describes persistent inlets, edge-drain outlets, scalar fields, body forces,
	prescribed fields and field visualization. Splats keep working alongside it.
</p>

<table>
	<thead>
		<tr>
			<th>Prop</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>flow</code></td>
			<td><code>FlowConfig | null</code></td>
			<td><code>undefined</code></td>
			<td><code>mode</code> may be <code>'live'</code>, <code>'prescribed'</code>, or <code>'hybrid'</code>. Supports <code>sources</code>, edge-drain <code>outlets</code>, <code>scalarFields</code>, <code>forces</code>, <code>prescribed</code>, and <code>visualization</code>. <code>flow.boundary</code> overrides individual edges; <code>openBoundary</code> is the fallback. <code>reveal</code> and <code>distortion</code> remain authoritative display modes.</td>
		</tr>
	</tbody>
</table>

<p>
	Use <code>sources</code> for steady inlet lines/points/rects, <code>outlets</code> for edge sponge/drain zones,
		<code>scalarFields</code> for temperature/ink-like quantities, and <code>forces</code> for gravity,
		pressure-gradient body forces, scalar-coupled buoyancy, or opt-in seeded <code>disturbance</code> rig noise. <code>prescribed.kind: 'grid'</code> allows custom uploaded
	flow fields. In <code>mode: 'prescribed'</code>, velocity remains prescribed and ignores
	source velocity and forces; use <code>'hybrid'</code> to add live velocity before projection.
	Uploaded grid fields should be immutable or carry a bumped <code>version</code> when reused.
</p>

<h3>Flux-preserving velocity outlets (opt-in)</h3>
<p>
	With <code>clearVelocity: true</code>, an outlet defaults to <code>velocity: 'damp'</code>:
	the legacy fixed-factor drain removes normal flux (39.5% section-flux spread in the controlled
	open channel). Choose <code>velocity: 'relax'</code> to relax normal velocity toward its
	mask-weighted fluid-section mean and tangential velocity toward zero. <code>relaxRate</code>
	is finite and positive, per simulation second (default 10). Both options are inactive when
	<code>clearVelocity</code> is false; dye/scalar clearing and preset defaults are unchanged.
	Turning relax on or off allocates or frees its reduction targets; changing the rate, extent or edge
	is a hot update. See <a href="{base}/docs/api">FlowOutlet API</a> for interval/solid-mask
	semantics and conservation limits.
</p>

<h3>Disturbance force (opt-in)</h3>
<p>
	<code>flow.forces</code> accepts <code>kind: 'disturbance'</code> with nonnegative finite
	<code>acceleration</code> in velocity units per second (texels/s², like <code>pressureGradient.vector</code>),
	positive finite <code>correlationTime</code> in simulation seconds and <code>scale</code> in canvas-height units.
	Optional <code>region</code> is a positive UV rectangle inside [0, 1] (default whole domain),
	cos²-tapered at its edges; optional integer <code>seed</code> is 0–65535 (default 704).
	Changing <code>acceleration</code>, <code>correlationTime</code> or <code>scale</code> is a hot update.
	Zero acceleration skips the pass. This is rig noise, not turbulence: calibrate <code>acceleration</code>
	against measured inlet velocity fluctuation (roughly 1% of mean inlet speed as a starting point).
	See <a href="{base}/docs/api">FlowForce API</a>.
</p>

<h3>Passive tracers (opt-in)</h3>
<p>
	<code>flow.tracers</code> requires <code>flow.visualization.absorption</code>; visualization only,
	not concentration. Supply 1–3 UV source segments with species 0, 1 or 2. Defaults:
	<code>capacity: 262144</code> particles, <code>rate: 2048</code> particles per simulation second
	shared across sources, <code>sigma: 0.75</code> dye texels (minimum 0.25, maximum 4/3).
	Changing <code>capacity</code> or turning tracers on or off allocates or frees the tracer fields;
	changing <code>rate</code>, <code>sigma</code> or <code>sources</code> is a hot update. Velocity and grid dye are unchanged.
	Without WebGL2 RGBA32F and RGBA16F additive blending, tracers are disabled with one warning,
	and grid absorption still applies. See <a href="{base}/docs/api">FlowConfig tracers API</a> for validation and limits.
</p>

<h3>Transmitted dye (opt-in)</h3>
<p>
	<code>flow.visualization.absorption</code> takes <code>absorbance: [RGB, RGB, RGB]</code>
	and optional <code>backlight: RGB</code> (linear white by default). Dye RGB then stores
	three species concentrations, not colours. Each absorbance vector gives that species'
	RGB optical depth per unit concentration. Linear transmission is
	<code>backlight × exp(−Σ concentration × absorbance)</code>, encoded to sRGB once.
	Overlapping dyes darken subtractively. All coefficients must be finite and nonnegative;
	invalid values or simultaneous <code>emission</code> throw <code>RangeError</code>.
</p>
<p>
	Absorption ignores bloom, sunrays, shading, specular and tone mapping; reveal/distortion
	still take precedence. Turning absorption on or off recompiles the display shader and reallocates
	the concentration targets; changing coefficients or backlight is a hot update. RGB concentration uses
	the bounded MacCormack path when selected, with float storage where supported; alpha remains
	first-order thickness. Use opaque white for a backlit image; <code>mix-blend-mode: multiply</code>
	over a white geometry backdrop preserves walls. Three-band coefficients approximate spectra.
	See <a href="{base}/docs/api">FlowVisualization API</a>.
</p>

<!-- ================================================================ -->
<h2 id="hot-update-buckets">Hot-update buckets</h2>
<p>
	Non-finite top-level numeric config values (<code>NaN</code>, <code>±Infinity</code>) are ignored and the
	previous value is kept.
</p>
<p>
	Runtime prop changes go through <code>setConfig()</code>, which sorts each field into one of four categories:
</p>

<h3>Hot-updatable</h3>
<p>
	Picked up on the next frame at no cost: <code>densityDissipation</code>,
		<code>velocityDissipation</code>, <code>maxTimeStep</code>, <code>substeps</code>,
		<code>viscosity</code>, <code>viscosityIterations</code>, <code>wallFriction</code>,
		<code>wallFrictionWidth</code>, <code>pressure</code>, <code>curl</code>,
		<code>vorticityAdaptive</code>, <code>autoPerformance</code>, <code>autoPerformanceTargetFrameMs</code>,
		<code>autoPerformanceMinPressureIterations</code>, <code>autoPerformanceMinSubsteps</code>,
	<code>splatRadius</code>, <code>splatForce</code>, <code>colorUpdateSpeed</code>,
	<code>bloomIntensity</code>, <code>sunraysWeight</code>, all <code>autoSplat*</code> props,
	all <code>glass*</code> scalars, all <code>reveal*</code> scalars, all <code>distortion*</code>
	scalars, <code>stickyStrength</code>, <code>stickyPressure</code>, <code>stickyAmplify</code>,
	<code>pointerTarget</code>, <code>openBoundary</code>, and most <code>flow</code> source/force
	scalars.
</p>

<h3>Recompiles the display shader</h3>
<p>
	Recompiles the display shader (~1 ms): <code>shading</code>, <code>bloom</code>, <code>sunrays</code>,
	<code>reveal</code>, <code>distortion</code>, <code>distortionField</code>, <code>toneMapping</code>,
	<code>minContrast</code>/<code>contrastMode</code>, <code>obstructionColor</code> presence,
	<code>specular</code> or <code>refraction</code> crossing 0, and field visualization inside
	<code>flow</code>. Positive <code>specular</code>/<code>refraction</code> changes are hot scalars.
</p>

<h3>Rebuilds render targets</h3>
<p>
	Reallocates render targets: <code>simResolution</code>,
	<code>dyeResolution</code>, <code>bloomResolution</code>, <code>bloomIterations</code>,
	and <code>sunraysResolution</code>. Also triggered by <code>containerShape</code> changes
	(mask texture rebuild), <code>obstructions</code> changes (obstruction mask rebuild +
	display keyword recompile), scalar-field allocation inside <code>flow</code>, and
	<code>glass</code> toggle (scene render target allocated or released).
</p>

<h3>Construct-only</h3>
<p>
	Ignored by <code>setConfig()</code> after construction: <code>seed</code>, <code>initialSplatCountMin</code>,
	<code>initialSplatCountMax</code>, <code>initialSplatCount</code>, <code>initialSplatRadius</code>,
	<code>initialSplatDensity</code>, <code>initialSplatDistribution</code>, <code>presetSplats</code>,
	<code>requireHardwareAcceleration</code>, <code>maxPixelRatio</code>, and <code>advectionScheme</code>.
</p>
