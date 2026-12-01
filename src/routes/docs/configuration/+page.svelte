<script lang="ts">
	import { base } from '$app/paths';
</script>

<svelte:head>
	<title>Configuration — svelte-fluid</title>
	<meta name="description" content="Complete prop reference for the FluidConfig interface in svelte-fluid." />
</svelte:head>

<h1>Configuration</h1>
<p class="subtitle">
	Full prop reference for <code>FluidConfig</code>. Every field is optional — the engine fills in
	defaults at construction time. Pass these as props to <code>&lt;Fluid&gt;</code>. Presets expose only their documented common and scene-specific props; their physics recipes are fixed.
</p>

<!-- ================================================================ -->
<h2>Simulation</h2>
<p>Core physics parameters that control grid resolution, dissipation, and solver behavior.</p>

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
			<td>How fast dye fades.</td>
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
			<td>Seconds over which to ramp from initial to steady dissipation. 0 disables the ramp.</td>
		</tr>
			<tr>
				<td><code>velocityDissipation</code></td>
				<td><code>number</code></td>
				<td><code>0.2</code></td>
				<td>How fast velocity fades.</td>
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
			<td>Pressure solver weight.</td>
		</tr>
		<tr>
			<td><code>pressureIterations</code></td>
			<td><code>number</code></td>
			<td><code>20</code></td>
			<td>Pressure solver iterations per frame.</td>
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
<p>Control how pointer-driven splats are created.</p>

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
			<td><code>0.25</code></td>
			<td>Splat radius in NDC units.</td>
		</tr>
		<tr>
			<td><code>splatForce</code></td>
			<td><code>number</code></td>
			<td><code>6000</code></td>
			<td>Splat impulse force multiplier.</td>
		</tr>
		<tr>
			<td><code>splatOnHover</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Create splats on mouse or pen move without requiring a press (never for touch). No effect when <code>pointerInput</code> is false.</td>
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
<p>Shading, pointer color cycling, pause, and background.</p>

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
			<td>Background color in 0-255 RGB (CSS-style). Normalized internally before reaching the shader.</td>
		</tr>
		<tr>
			<td><code>transparent</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Render with a transparent background.</td>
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
<p>Post-processing glow effect.</p>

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
			<td>Enable bloom effect.</td>
		</tr>
		<tr>
			<td><code>bloomIterations</code></td>
			<td><code>number</code></td>
			<td><code>8</code></td>
			<td>Bloom blur iterations.</td>
		</tr>
		<tr>
			<td><code>bloomResolution</code></td>
			<td><code>number</code></td>
			<td><code>256</code></td>
			<td>Bloom framebuffer resolution.</td>
		</tr>
		<tr>
			<td><code>bloomIntensity</code></td>
			<td><code>number</code></td>
			<td><code>0.8</code></td>
			<td>Bloom intensity multiplier.</td>
		</tr>
		<tr>
			<td><code>bloomThreshold</code></td>
			<td><code>number</code></td>
			<td><code>0.6</code></td>
			<td>Brightness (max channel) threshold for bloom.</td>
		</tr>
		<tr>
			<td><code>bloomSoftKnee</code></td>
			<td><code>number</code></td>
			<td><code>0.7</code></td>
			<td>Bloom soft-knee curve.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Sunrays</h2>
<p>Volumetric light ray effect.</p>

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
			<td>Enable sunrays effect.</td>
		</tr>
		<tr>
			<td><code>sunraysResolution</code></td>
			<td><code>number</code></td>
			<td><code>196</code></td>
			<td>Sunrays framebuffer resolution.</td>
		</tr>
		<tr>
			<td><code>sunraysWeight</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>Sunrays intensity weight.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Initial Splats</h2>
<p>Splats created once at engine construction. These are construct-only — changing them at runtime has no effect.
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
			<td>Minimum number of initial random splats.</td>
		</tr>
		<tr>
			<td><code>initialSplatCountMax</code></td>
			<td><code>number</code></td>
			<td><code>25</code></td>
			<td>Maximum number of initial random splats.</td>
		</tr>
		<tr>
			<td><code>initialSplatCount</code></td>
			<td><code>number | undefined</code></td>
			<td>—</td>
			<td>Exact initial splat count. Overrides min/max when set.</td>
		</tr>
		<tr>
			<td><code>seed</code></td>
			<td><code>number</code></td>
			<td>auto-generated</td>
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
			<td>Component drawing-buffer DPR cap. The default, <code>null</code>, uses the native device pixel ratio; pass a number such as <code>2</code> to cap physical pixels on DPR 3+ screens. Texture allocation caps use physical pixels, while small-canvas quality tiers use CSS pixels, so DPR alone does not disable or enable effects. Construct-only.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Automatic Splats</h2>
<p>
	Automatic splat generation for ambient motion without pointer input.
	Think of it as a timer that injects small bursts of dye and velocity.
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
			<td>Automatic burst rate in splats per second. 0 = disabled.</td>
		</tr>
		<tr>
			<td><code>autoSplatCount</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>Number of splats emitted each automatic burst. Clamped to 0–16.</td>
		</tr>
		<tr>
			<td><code>autoSplatColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>Fixed color for automatic splats (0-1 linear range). <code>null</code> = fresh random color per splat.</td>
		</tr>
		<tr>
			<td><code>autoSplatVelocityX</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>X velocity for automatic splats (raw, not scaled by <code>splatForce</code>). Ignored when <code>autoSplatSwirl</code> is nonzero.</td>
		</tr>
		<tr>
			<td><code>autoSplatVelocityY</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Y velocity for automatic splats (raw). Negative = downward in DOM. Ignored when <code>autoSplatSwirl</code> is nonzero.</td>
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
			<td>Orbital velocity around the container/canvas center. Positive = counter-clockwise; negative = clockwise.</td>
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
<p>Confine the simulation to a geometric shape. The boundary is physically enforced, not just a visual clip.</p>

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
			<td>Shape constraint for the fluid. Supports <code>circle</code>, <code>frame</code>, <code>roundedRect</code>, <code>annulus</code>, and <code>svgPath</code>. <code>null</code> = full rectangle.</td>
		</tr>
		<tr>
			<td><code>openBoundary</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>When true, fluid flows freely at boundaries instead of bouncing back. Shape becomes a visual crop, not a physical wall.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Glass</h2>
<p>Simulates a glass vessel effect with refraction and specular highlights. Requires a <code>containerShape</code>.</p>
<p>On WebGL2 with a mask distance field, <code>svgPath</code> gets a channel-shaped glass cover: a flat center, beveled interior edges, chromatic refraction, and fixed upper-left skylight reflections visible even over dark fluid. Refraction stays inside the path; exterior walls remain uncovered. <code>glassThickness</code> sets bevel width as a fraction of mask height. This is display-only; it does not change fluid fields. Analytic shapes retain their existing vessel/rim models; WebGL1 or devices without a mask distance field retain the narrow coverage-mask rim.</p>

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
			<td>Enable glass vessel post-processing. Ignored when <code>containerShape</code> is null.</td>
		</tr>
		<tr>
			<td><code>glassThickness</code></td>
			<td><code>number</code></td>
			<td><code>0.04</code></td>
			<td>Display-only glass control: boundary refraction-band width for non-circle shapes, rim optics for circles, and bevel width relative to mask height for SVG covers. Does not define simulated fluid depth or physical vessel wall thickness.</td>
		</tr>
		<tr>
			<td><code>glassRefraction</code></td>
			<td><code>number</code></td>
			<td><code>0.4</code></td>
			<td>Refraction strength, 0-1. Mapped internally to IOR 1.0-2.0.</td>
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
			<td>Chromatic aberration strength, 0-1. Splits refraction into R/G/B for prismatic fringes.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Reveal</h2>
<p>Dye acts as an opacity mask — scratch to reveal content behind. Colors are in 0-1 linear range.</p>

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
			<td>Enable reveal mode. Dye becomes a transparency mask with iridescent fringes.</td>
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
			<td>Cover layer color (0-1 linear). Visible before scratching.</td>
		</tr>
		<tr>
			<td><code>revealAccentColor</code></td>
			<td><code>RGB</code></td>
			<td><code>{'{ r: 0.05, g: 0.16, b: 0.32 }'}</code></td>
			<td>Fringe accent color (0-1 linear). Shown between cover and revealed content.</td>
		</tr>
		<tr>
			<td><code>revealFringeColor</code></td>
			<td><code>RGB</code></td>
			<td><code>{'{ r: 0.6, g: 0.7, b: 0.85 }'}</code></td>
			<td>Outer fringe color (0-1 linear). Creates a two-tone fringe: cover → fringe → accent → transparent.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Distortion</h2>
<p>Fluid field warps an underlying image like liquid glass. Mutually exclusive with <code>reveal</code>.</p>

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
			<td>Enable distortion mode. Cursor movement ripples and warps the image; see <code>distortionField</code> for how.</td>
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
			<td>URL of the image to distort. Required when <code>distortion</code> is true. Loaded asynchronously.</td>
		</tr>
		<tr>
			<td><code>distortionFit</code></td>
			<td><code>'cover' | 'contain'</code></td>
			<td><code>'cover'</code></td>
			<td>How the image fits the canvas. <code>'cover'</code> fills and crops, <code>'contain'</code> fits within.</td>
		</tr>
		<tr>
			<td><code>distortionScale</code></td>
			<td><code>number</code></td>
			<td><code>1.0</code></td>
			<td>Image scale factor. Values &gt; 1 zoom out, &lt; 1 zoom in.</td>
		</tr>
		<tr>
			<td><code>distortionBleedX</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Horizontal bleed fraction (0-0.5). Canvas extends invisibly beyond visible area to prevent edge bounce.</td>
		</tr>
		<tr>
			<td><code>distortionBleedY</code></td>
			<td><code>number</code></td>
			<td><code>0</code></td>
			<td>Vertical bleed fraction (0-0.5). See <code>distortionBleedX</code>.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Sticky</h2>
<p>Dye clings to a mask region by modulating physics. Composable with container shapes, bloom, sunrays, and glass. Mutually exclusive with reveal and distortion.</p>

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
			<td>Enable sticky mode. Triggers mask texture rebuild.</td>
		</tr>
		<tr>
			<td><code>stickyMask</code></td>
			<td><code>StickyMask</code></td>
			<td>—</td>
			<td>Mask shape that dye sticks to. Supports text, SVG paths, or both. Required when <code>sticky</code> is true.</td>
		</tr>
		<tr>
			<td><code>stickyStrength</code></td>
			<td><code>number</code></td>
			<td><code>0.9</code></td>
			<td>How strongly dissipation is reduced on the mask, 0-1. 1 = dye never fades on mask.</td>
		</tr>
		<tr>
			<td><code>stickyPressure</code></td>
			<td><code>number</code></td>
			<td><code>0.15</code></td>
			<td>Artificial pressure on the mask to push fluid around the shape.</td>
		</tr>
		<tr>
			<td><code>stickyAmplify</code></td>
			<td><code>number</code></td>
			<td><code>0.3</code></td>
			<td>Splat intensity multiplier on the mask region. Higher = more dye deposited.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Obstructions</h2>
<p>Interior obstacles the fluid flows around — the inverse of <code>containerShape</code>, and orthogonal to it. See the <a href="{base}/docs/shapes#obstructions">Container Shapes</a> page for the <code>Obstruction</code> descriptor and behavior.</p>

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
			<td>Interior obstacles the fluid flows around. Union into one combined mask; allowed region is <code>container × (1 − obstruction)</code>. Changing it rebuilds the obstruction mask texture and recompiles the display shader. Mutually exclusive with <code>distortion</code>.</td>
		</tr>
		<tr>
			<td><code>obstructionColor</code></td>
			<td><code>RGB | null</code></td>
			<td><code>null</code></td>
			<td>Fill color painted over obstruction footprints in the display pass, in 0–255 RGB (same convention as <code>backColor</code>). Makes solid bodies read as visible objects instead of background-colored silhouettes (e.g. the Karman cylinder). Anti-aliased edges from the rasterized mask. <code>null</code> keeps the silhouette. Presence toggles a display keyword; the value itself is a per-frame uniform.</td>
		</tr>
	</tbody>
</table>

<!-- ================================================================ -->
<h2>Flow scene</h2>
<p>
	<code>flow</code> is the higher-level API for believable fixed or semi-fixed scenes. It keeps
	the splat API available, but lets presets describe persistent inlets, edge-drain outlets, scalar fields,
	body forces, prescribed fields, and field-aware visualization directly.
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
			<td>Additive flow-scene controls. <code>mode</code> may be <code>'live'</code>, <code>'prescribed'</code>, or <code>'hybrid'</code>. Supports <code>sources</code>, edge-drain <code>outlets</code>, <code>scalarFields</code>, <code>forces</code>, <code>prescribed</code>, and <code>visualization</code>. <code>flow.boundary</code> overrides individual edges; <code>openBoundary</code> is the fallback. <code>reveal</code> and <code>distortion</code> remain authoritative display modes.</td>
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
	When props change at runtime, <code>setConfig()</code> classifies each field into one of four update categories
	that determine how the change takes effect:
</p>

<h3>Hot-updatable</h3>
<p>
	Written directly to the internal config object and picked up on the next simulation frame.
	Zero overhead. Most numeric props live here: <code>densityDissipation</code>,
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
	Triggers a display shader recompile (~1 ms). Applies to feature toggles that change which
	GLSL code paths are active: <code>shading</code>, <code>bloom</code>, <code>sunrays</code>,
	<code>reveal</code>, <code>distortion</code>, <code>distortionField</code>, <code>toneMapping</code>,
	<code>minContrast</code>/<code>contrastMode</code>, <code>obstructionColor</code> presence,
	<code>specular</code> or <code>refraction</code> crossing 0, and field visualization inside
	<code>flow</code>. Positive <code>specular</code>/<code>refraction</code> changes are hot scalars.
</p>

<h3>Rebuilds render targets</h3>
<p>
	Reallocates render targets. Applies to resolution fields: <code>simResolution</code>,
	<code>dyeResolution</code>, <code>bloomResolution</code>, <code>bloomIterations</code>,
	and <code>sunraysResolution</code>. Also triggered by <code>containerShape</code> changes
	(mask texture rebuild), <code>obstructions</code> changes (obstruction mask rebuild +
	display keyword recompile), scalar-field allocation inside <code>flow</code>, and
	<code>glass</code> toggle (scene render target allocated or released).
</p>

<h3>Construct-only</h3>
<p>
	Ignored by <code>setConfig()</code> after construction. These values are consumed once when the
	engine is created: <code>seed</code>, <code>initialSplatCountMin</code>,
	<code>initialSplatCountMax</code>, <code>initialSplatCount</code>, <code>presetSplats</code>,
	<code>requireHardwareAcceleration</code>, <code>maxPixelRatio</code>, and <code>advectionScheme</code>.
</p>
