/*
 * Agent-facing docs generators (demo site + bundled package skill/llms files).
 *
 * Three-tier progressive-disclosure AEO architecture:
 *   Tier 1: /llms.txt              — concise llmstxt.org map + task routing (~5–6 KB)
 *   Tier 2: /SKILL.md              — compact Agent Skill with YAML frontmatter (<= 18 KB)
 *   Tier 3: /docs/*.md & recipes   — per-topic Markdown mirrors (AST + registry driven)
 *           /llms-full.txt         — exhaustive single-file dump for RAG chunkers
 *
 * Pure string builders → unit-testable and used by prerendered +server routes
 * and scripts/sync-agent-files.ts.
 */

import { PRESETS } from '$lib/presets/registry.js';
import { presetUsageSnippet, presetScaffoldSnippet } from './components/presetSnippet.js';
import ts from 'typescript';
import engineTypesSource from '$lib/engine/engine-types.ts?raw';
import typesSource from '$lib/engine/types.ts?raw';

/** Default deploy origin. Swappable per host. */
export const DEFAULT_SITE = 'https://svelte-fluid.dev';

/** Public presets listed across docs, README, and agent discovery (unlisted previews excluded). */
export const PUBLIC_PRESETS = PRESETS.filter((p) => p.id !== 'Afterglow');

// Site/build-only metadata. Public types stay the single source; nothing ships in dist.
const sourceFiles = [
	ts.createSourceFile('engine-types.ts', engineTypesSource, ts.ScriptTarget.Latest, true),
	ts.createSourceFile('types.ts', typesSource, ts.ScriptTarget.Latest, true)
];
const interfaces = new Map(
	sourceFiles.flatMap((sf) =>
		sf.statements.filter(ts.isInterfaceDeclaration).map((node) => [node.name.text, { node, sf }] as const)
	)
);

function propTable(typeName: string, names?: string[]): string[] {
	const entry = interfaces.get(typeName);
	if (!entry) throw new Error(`Unknown props type: ${typeName}`);
	const { node: declaration, sf } = entry;
	return [
		'| Prop | Type | Meaning / defaults |',
		'| --- | --- | --- |',
		...declaration.members
			.filter(ts.isPropertySignature)
			.filter((member) => !names || names.includes(member.name.getText(sf)))
			.map((member) => {
				const name = member.name.getText(sf);
				const type = member.type?.getText(sf).replace(/\s+/g, ' ').replace(/\|/g, '\\|') ?? 'unknown';
				const comment = ts
					.getJSDocCommentsAndTags(member)
					.map((doc) => doc.getText(sf))
					.join(' ')
					.replace(/\/\*\*|\*\//g, '')
					.replace(/^\s*\* ?/gm, '')
					.replace(/\{@link ([^}]+)\}/g, '`$1`')
					.replace(/See ADR[^.]*\./g, '')
					.replace(/\s+/g, ' ')
					.replace(/\|/g, '\\|')
					.trim();
				return `| \`${name}\`${member.questionToken ? '' : ' **required**'} | \`${type}\` | ${comment} |`;
			}),
		''
	];
}

function typeAliasLine(name: string): string {
	for (const sf of sourceFiles) {
		const node = sf.statements.find(
			(n): n is ts.TypeAliasDeclaration => ts.isTypeAliasDeclaration(n) && n.name.text === name
		);
		if (node) {
			const definition = node.type.getText(sf).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
			return `- \`${name}\`: \`${definition}\``;
		}
	}
	throw new Error(`Unknown value type: ${name}`);
}

const FALLBACK_PROPS = ['fallback', 'poster', 'posterAlt', 'fallbackText', 'onReady', 'onError'];
const SIZING_PROPS = ['width', 'height', 'class', 'style', 'maxPixelRatio', 'lazy', 'autoPause', 'preferSharedContext'];
const FLUID_COMPONENTS = ['Fluid', 'FluidBackground', 'FluidReveal', 'FluidDistortion', 'FluidStick', 'FluidText'];

export const COMPONENTS: Array<{ name: string; summary: string }> = [
	{ name: 'Fluid', summary: 'Core component. Renders the WebGL fluid sim on a canvas; accepts all FluidConfig props.' },
	{ name: 'FluidBackground', summary: 'Fixed full-viewport fluid behind page content, with DOM exclusion zones.' },
	{ name: 'FluidReveal', summary: 'Uses the fluid as an opacity mask to reveal slotted content underneath.' },
	{
		name: 'FluidDistortion',
		summary:
			'Fluid-driven image warping of a supplied src image; `distortionField` picks pressure (default), acceleration or velocity.'
	},
	{ name: 'FluidStick', summary: 'Physics-level dye sticking to text/shape masks (e.g. a word).' },
	{
		name: 'FluidText',
		summary:
			'Fluid confined inside text letterforms — wraps Fluid with an svgPath text-mode container and auto aspect-ratio via measureText().'
	},
	{
		name: 'FluidButton',
		summary:
			'Native <button> or <a href> with a live fluid core behind refracting glass, on the shared WebGL2 host. Ten variants (glass, primary, secondary, frosted, paper, obsidian, prismatic, milk, neon, subtle), five shapes. Glass axes: glassAlpha (tint for legibility), frostiness (blur px), glassChromatic (chromatic aberration); fluid={false} keeps the glass with no WebGL for dense UIs. Prefer icon buttons (shape="circle", size="icon", aria-label) over text-only buttons.'
	},
	{
		name: 'LiquidContainer',
		summary:
			'Generalized non-clickable Liquid Glass fluid-filled container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host. Same Snell-refracting bezel optics, variants, and zero-GPU hover-wake fluid interior as FluidButton, while keeping slotted links and controls natively interactive.'
	},
	{
		name: 'MetaballButton',
		summary:
			'Native <button> or <a href> backed by a Rayleigh-Lamb capillary metaball droplet on the shared WebGL2 host (and standalone MetaballEngine). Four looks (glass, mercury, gel, fluid), four physical materials (mercury, water, jelly, honey), attract/repel cursor modes with Plateau-Rayleigh neck pinch-off recoil, magnetic momentum-driven pinched droplets with gradual mass loss and optional gravity, clamped label inertia, reduced-motion still state, and plain-button fallback without WebGL2.'
	},
	{
		name: 'MetaballContainer',
		summary:
			'Generalized non-clickable Rayleigh-Lamb capillary metaball container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host — ideal for Liquid Glass navbars, floating docks, toolbars, and cards. Defaults to look="glass", shape="pill", deformContent={false}, pinchOff={false}, splatter={false}, backdropFrost={true}, pull={0.55}, bleed={28}.'
	},
	{
		name: 'InkPaper',
		summary:
			'Interface primitive. A div whose background is paper taking watercolour strokes; children render above (`data-ink-resist` keeps a box dry, `data-ink-wick` blooms pigment on focus/hover). Props: paper, pigments, brush, seed.'
	},
	{
		name: 'LiquidButton',
		summary:
			'Deprecated: use FluidButton for new code. Interface primitive. Native <button> with a lit liquid surface that ripples on press. Props: tone, plus every button attribute.'
	},
	{
		name: 'LiquidSegmented',
		summary:
			'Interface primitive. Native radio group (fieldset/legend) whose selected option sits on a liquid lens. Props: options, bind:value, name, legend, tone, disabled, onchange, plus fieldset attributes.'
	},
	{
		name: 'LiquidDropZone',
		summary:
			'Interface primitive. Native file picker (label + hidden input) and drop target with a meniscus along its edge. Props: accept, multiple, label, onfiles, announce, tone, disabled, name.'
	},
	{
		name: 'LiquidCaustics',
		summary:
			'Interface primitive. Wrapper that lays caustic light over live content where the user acts; text stays crisp and 4.5:1. Props: tone, intensity.'
	},
	{
		name: 'LiquidToggle',
		summary:
			'Interface primitive. Native checkbox role="switch" with a sliding height-field liquid lens. Props: bind:checked, onchange, tone, disabled; label as children.'
	},
	{
		name: 'EnamelText',
		summary:
			'Interface primitive. Display text (a native <span>, place it inside your own <h2>) shaded as glazed enamel whose relief gives under a press; text stays selectable. Props: text, tone, color.'
	}
];

function componentPropReference(): string[] {
	return [
		'## Component prop reference',
		'',
		'Component props are not arbitrary HTML attributes. All six fluid components accept the FluidConfig table below; wrappers add only the props listed here. Use wrapper aliases instead of their equivalent low-level config fields; do not supply both. FluidButton, MetaballButton, and the seven interface primitives accept NO FluidConfig props.',
		'',
		'### Shared fallback props — all six fluid components',
		'',
		...propTable('FluidProps', FALLBACK_PROPS),
		'### Fluid sizing and lifecycle props',
		'',
		...propTable('FluidProps', SIZING_PROPS),
		'Numeric dimensions are CSS pixels: use `width={640}` / `height={360}`, not string values. For percentages, viewport units or responsive sizes, omit numeric dimensions and size the parent with CSS. FluidText has only numeric `height`, not `width`; FluidBackground has neither (its canvas is fixed to the viewport).',
		'',
		...FLUID_COMPONENTS.flatMap((name) => [
			`### ${name}Props`,
			'',
			...(name === 'Fluid'
				? [
						'Fluid accepts all FluidConfig, fallback, sizing and lifecycle rows above, plus HTML canvas attributes such as `aria-label`, `aria-labelledby`, `aria-hidden`, `role`, `id` and event handlers. `class` / `style` apply to the wrapper, other HTML attributes to the canvas. Decorative canvas is aria-hidden by default.',
						''
					]
				: [
						'Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):',
						'',
						...propTable(`${name}Props`)
					])
		]),
		'### Wrapper behaviour and accessibility',
		'',
		'- FluidBackground, FluidReveal, FluidDistortion, FluidStick and FluidText do NOT accept `aria-label`, `aria-hidden`, `role`, `id` or arbitrary DOM events. Put additional semantics/events on a real outer DOM element, never spread HTML attributes into these wrappers.',
		'- FluidBackground is decorative by default. Keep meaningful page content inside it; do not aria-hide the whole wrapper including that content. `posterAlt` describes the unavailable-WebGL poster, not the live background.',
		'- FluidDistortion uses `posterAlt` as the live image accessible name AND fallback image alt; its fallback poster defaults to `src`. `src` is required; use a served URL, e.g. a file in SvelteKit `static/`. Give it an explicit size, e.g. `<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />`, or a CSS-sized parent with a definite height. There is no `alt` prop. Use `distortionPower` for warp amount, `intensity` for injected dye, and `distortionField` (`pressure` default: bulges where fluid crowds together and sinks into swirl centres; `acceleration`: moves only where the flow speeds up, slows or turns; `velocity`: slides along the flow) for what pushes the image. Default pressure changed the look in 1.4; pass `distortionField="velocity"` for the old one. `distortion` is a boolean mode flag, NOT a numeric strength.',
		'- FluidReveal already enables reveal mode. Use `revealSensitivity`, `revealCurve`, `revealCoverColor`, `revealCoverImageUrl`, `revealCoverFit` (`\'cover\'` default, `\'contain\'`, or WebGL1-safe seamless `\'tile\'`), `revealCoverScale` (`> 1` larger / zoomed in, `< 1` smaller / denser tiles), `revealAccentColor`, `revealFringeColor`; no `mode` or `revealMode` selector. With `revealCoverImageUrl` set, the cutout uses clean feathered transparency by default (no tinted halo unless `revealFringeColor`/`revealAccentColor` is explicitly supplied; pass `null` to clear), `revealCoverColor` fills while loading/on error/in `\'contain\'` margins, and WebGL-unavailable `poster` defaults to `revealCoverImageUrl`. Unset solid-mode cover/accent/fringe inherit engine defaults (white / deep navy / soft blue). Fade precedence: `fadeSpeed`, then `densityDissipation`, then `fadeBack` (true = 0.995, false = 1).',
		'- FluidReveal and FluidDistortion put the canvas ABOVE children; children are decorative visual content, not clickable controls. FluidReveal has its own pointer-move handler even with `pointerInput={false}`; that prop disables the inner Fluid input, not the wrapper handler. Reduced motion hides the reveal cover entirely. Reveal is not a security/privacy boundary: children remain in the DOM.',
		'- `autoAnimate` (FluidReveal, FluidDistortion, FluidStick) enables a built-in path animation; speed uses `autoAnimateSpeed`. They stop on first pointer-down/touch interaction. Do not build a second RAF loop for this. Distortion `initialSplats={0}` starts undistorted; `initialSplatCount` is a different inner-engine control.',
		'- FluidStick takes `text` or SVG path `d` (d wins), never image `src`. Its `text` supplies the live accessible name. `stickyStrength`, `stickyPressure`, `stickyAmplify` map to sticky physics. `autoAnimate` stops on pointer activity or after `autoAnimateDuration` seconds (0 = until interaction).',
		'- FluidText requires `text`; it supplies role="img" and its accessible name, computes aspect ratio, builds its text container and defaults to a 4.5:1 outline halo. It is not native selectable heading text: keep document headings in the DOM. Supply `contrastColor` for gradients or changing page colours.',
		'',
		...COMPONENTS.filter((c) => !FLUID_COMPONENTS.includes(c.name)).flatMap((c) => [
			`### ${c.name}Props`,
			'',
			...propTable(`${c.name}Props`),
			c.name === 'LiquidSegmented'
				? 'Also accepts native `HTMLFieldsetAttributes` (`class`, `style`, `id`, etc.). `legend` names the group; `name` must be unique; `value` is bindable and `onchange(value)` fires on selection.'
				: c.name === 'FluidButton' || c.name === 'MetaballButton'
					? 'Renders a native `<button>` or `<a href>` when `href` is supplied, forwarding standard button/anchor attributes. Shares the single WebGL2 host context and falls back to a plain native control without WebGL2.'
					: c.name === 'LiquidContainer' || c.name === 'MetaballContainer'
						? 'Renders the semantic container element named by `as` (`div`, `nav`, `section`, `aside`, `header`, `footer`, `article`), forwarding standard HTML attributes while keeping interior controls natively interactive. Shares the single WebGL2 host context and falls back to a styled native container without WebGL2.'
						: 'Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.',
			''
		])
	];
}

function fluidConfigReference(): string[] {
	return [
		'## FluidConfig — complete shared config prop table',
		'',
		'All fields optional. Engine defaults below can be tuned by wrapper/preset defaults and canvas-size/capability policy. Numeric values need braces, booleans use shorthand or `{false}`, enums use their exact string literals. Props update reactively, except fields documented construct-only. `lazy`, `autoPause`, `maxPixelRatio` also latch at mount. `paused` is a reactive simulation-step flag; `handle.pause()` stops the animation loop.',
		'',
		...propTable('FluidConfig'),
		'`glass: true` requires containerShape. With an available WebGL2 mask distance field, svgPath gets an interior-only glass cover: flat center, beveled edges, Snell refraction/chromatic dispersion, fixed upper-left skylight reflection even above dark fluid. glassThickness is bevel width relative to mask height. Refracted samples cannot cross the path boundary. Display-only; fluid fields unchanged. Analytic shapes retain their vessel/rim models; WebGL1/no-SDF retains the coverage-mask rim.',
		'',
		'`clipBackColor: true` (opt-in, Bucket A hot scalar) pairs with `transparent: true` and `containerShape` to composite `backColor` strictly inside the container mask while keeping the exterior transparent, so shaped vessels float directly over page backdrops or `<FluidBackground>` without a rectangular box.',
		''
	];
}

function structuredTypeReference(): string[] {
	const names = [
		'RGB',
		'Vec2',
		'PresetSplat',
		'FlowConfig',
		'FlowBoundary',
		'FlowOutlet',
		'FlowScalarField',
		'FlowGridField',
		'FlowPulse',
		'FlowDyeCycle',
		'FlowVisualization',
		'Obstruction',
		'StickyMask',
		'FluidButtonFilter',
		'InkBrush',
		'LiquidSegmentedOption',
		'MetaballRect',
		'MetaballLabelTransform',
		'MetaballConfig'
	];
	const aliases = [
		'ToneMapping',
		'PointerMode',
		'DissipationCurve',
		'InitialSplatDistribution',
		'DyeAdvection',
		'RevealCoverFit',
		'LiquidTone',
		'FluidButtonVariant',
		'FluidButtonShape',
		'FluidButtonSize',
		'FluidButtonMotion',
		'FluidButtonPalette',
		'MetaballMaterial',
		'MetaballLook',
		'MetaballCursorMode',
		'MetaballShape',
		'MetaballTone',
		'MetaballButtonSize',
		'FlowMode',
		'FlowBoundaryKind',
		'FlowSourceKind',
		'FlowProfile',
		'FlowScalarName',
		'FlowAdvection',
		'FlowVisualizationField',
		'FlowTransfer',
		'ContainerShape',
		'FlowSource',
		'FlowForce',
		'PrescribedFlowField',
		'PresetBaseProps',
		'InteractivePresetProps'
	];
	return [
		'## Structured values (nested config types)',
		'',
		'Coordinates are normalized x left→right, y bottom→top; DOM y must be flipped once. `backColor`, `contrastColor`, `obstructionColor` use RGB 0–255; splats, flow dye, reveal colours and autoSplatColor use 0–1 linear/HDR. `autoSplatColor` receives an engine 10× multiplier. RGB is an object, not a CSS colour string or array.',
		'',
		...names.flatMap((name) => [`### ${name}`, '', ...propTable(name)]),
		'### Discriminated shapes, sources and forces',
		'',
		'`ContextProbeAttributes` (from `gl-support`) is the parameter type of `isWebGLAvailable()`. Optional fields use `?`. Required discriminants and fields must match a single variant. `ContainerShape.svgPath` needs `d` or `text`; `StickyMask` and `Obstruction` also use path/text, not an image URL. `fit` exists on Obstruction, NOT ContainerShape or StickyMask. `viewBox` is a four-number tuple, not a string.',
		'',
		...aliases.flatMap((name) => [typeAliasLine(name), '']),
		'FlowSourceBase fields (shared by point/line/rect):',
		'',
		...propTable('FlowSourceBase'),
		'### Opt-in flux-preserving outlets',
		'',
		'`FlowOutlet.velocity` is damp (default) or relax, effective only with clearVelocity true. Default damp is the legacy fixed-factor drain and removes flux: Preset defaults are unchanged. Relax moves normal velocity toward its mask-weighted fluid-section mean (columns for left/right, rows for top/bottom), tangential velocity toward zero; only fluid cells inside the outlet interval contribute, solids remain untouched. Weight exp(-dt * relaxRate * gate²), same smoothstep edge gate. relaxRate is finite and positive, per simulation second, default 10; invalid modes/rates throw RangeError before GPU changes. Dye/scalar clearing is unchanged. This preserves outlet-pass flux, not whole-solver conservation through obstructions. Turning relax on or off allocates or frees reduction targets; rate, extent and edge changes are hot updates with no allocation. Prescribed-only velocity ignores outlets.',
		'',
		'### Opt-in flow disturbance',
		'',
		'`FlowForce.kind: disturbance` is calibrated rig noise, not turbulence synthesis. `acceleration` is a finite nonnegative peak forcing coefficient in velocity units per second (texels/s², same as pressureGradient.vector), not a promised velocity RMS or strict noise-sample bound. `correlationTime` is positive finite seconds of accumulated simulation time, never wall time; `scale` is positive finite canvas-height units. Optional `region: { x, y, width, height }` is a positive UV rectangle inside [0, 1], default whole domain, with a separable cos² taper to zero at every edge. Optional integer seed 0–65535 defaults to 704. Invalid values throw RangeError before GPU changes.',
		'',
		'To calibrate, measure inlet velocity RMS/U at a probe just downstream of the region and subtract the zero-noise baseline variance in quadrature. Roughly 1% U is a starting point, not a default. The same seed and dt sequence reproduce the same field on a given GPU and driver. Changing acceleration, correlationTime or scale is a hot update with no allocation; zero acceleration skips the pass. Omitting the force leaves existing scenes unchanged.',
		'',
		'### Opt-in passive flow tracers',
		'',
		'`flow.tracers: { sources, capacity?, rate?, sigma? }` requires `flow.visualization.absorption`: visualization only, not concentration. Sources are 1–3 nondegenerate UV segments `{ from: Vec2, to: Vec2, species: 0 | 1 | 2 }`, bottom-up coordinates finite in [0, 1]; species selects the corresponding absorbance. Capacity defaults 262144 particles, integer multiple of 512 in 512–1048576. Rate defaults 2048 particles per simulation second shared across sources; finite and positive. Sigma defaults 0.75 dye texels, finite in 0.25–4/3. Invalid input throws RangeError before GPU changes.',
		'',
		'Turning tracers on or off, or changing capacity, allocates or frees the tracer fields; rate, sigma and sources are hot updates with no allocation or program link. Fractional emission survives rate changes. Resize preserves particle UVs and replaces only the optical-depth target; context restore deterministically reseeds. Tracers add optical depth before absorption/glass; velocity and grid dye remain unchanged. When the ring is full, the oldest particles are recycled; wall sticking and sampling gaps remain. WebGL2 RGBA32F state and tested RGBA16F additive blending are required; capability failure disables tracers with a one-time warning and retains grid-dye absorption. Omission leaves defaults unchanged.',
		'',
		'### Opt-in thermal salt emission',
		'',
		'`inflow: true` relaxes supplied dye/scalars toward target with 1-exp(-rate*dt*footprint); unsupplied scalar channels survive, velocity stays additive, dye alpha stays deposited thickness. Velocity is simulation texels/second; source rate is per second. Omitted options retain legacy paths.',
		'',
		'`FlowScalarField.diffusivity` uses the viscosity resolution convention: diffusivity/viscosity = 1/Pr. Omitted = off; explicit diffusivity 0 preallocates the optional solve for allocation-free hot updates. Implicit conduction uses `diffusionIterations` (positive integer, default 40). Check iteration doubling, timestep and grid convergence. `wall` defaults insulated (zero heat flux); isothermal removes heat at ambient-zero walls. Open canvas edges have zero diffusive flux. Thermal advection excludes solid donors and traces; opt-in advectionScheme maccormack adds a donor-limited second-order thermal correction. Ordinary dye/nonthermal channels retain legacy transport; emission-enabled salt RGB shares thermal transport while thickness stays first-order. Thermal/salt storage uses full float with WebGL2 float render targets and float-linear filtering; otherwise half-float roundoff can dominate weak cooling.',
		'',
		'`temperatureRatio` is inlet/ambient absolute temperature (default 6, minimum 1.01 for float precision); theta=0 ambient, theta=1 inlet. `radiativeCooling` defaults 0; positive values declare net optically thin heat loss per second at inlet temperature, solved by a bounded implicit root solve. Coefficients must be finite and nonnegative; invalid new fields throw RangeError before GPU changes.',
		'',
		'`flow.walls: no-slip` enables eliminated-ghost viscous wall shear (requires viscosity > 0); default free-slip is unchanged. `visualization.emission: { scalar, intensity, excitation }` replaces dye display/field overlay with linear salt*intensity*exp(-excitation*(1/normalizedAbsoluteTemperature-1)); bloom reads emission, cold salt stays in dye. Linear bloom add, one tone map, one sRGB encode; use toneMapping agx for incandescent highlights. Reveal/distortion remain authoritative. Source, colour and coefficient changes allocate no textures or framebuffers and compile no shaders; turning emission on or off, or changing dimensions, owns the resources.',
		'',
		'Approximation limits: reduced thermal-emission model; RGB salts share one excitation law; constant-density solver omits thermal expansion/combustion chemistry; not calibrated CFD.',
		'',
		'### Opt-in Beer–Lambert transmitted dye',
		'',
		'`visualization.absorption: { absorbance: [RGB, RGB, RGB], backlight?: RGB }` interprets dye RGB as three species concentrations. absorbance[s] is species s optical depth per concentration in display RGB; backlight is linear radiance (default white { r: 1, g: 1, b: 1 }). Output = sRGB(backlight * exp(-sum(concentration * absorbance))), encoded exactly once. Overlap darkens subtractively; no fluorescence, bloom, sunrays, shading, specular or tone curve. Three bands approximate spectra, not measured dye spectra.',
		'',
		'Absorbance/backlight components must be finite and nonnegative; malformed vectors or simultaneous emission throw RangeError before GPU changes. Reveal/distortion retain precedence. Turning absorption on or off recompiles the display shader and reallocates concentration targets; coefficient and backlight changes are hot updates. MacCormack concentration RGB shares bounded boundary-aware transport and full-float capability policy; thickness stays first-order. No scalar/emission target is needed. For backlit geometry use opaque white backColor and CSS mix-blend-mode: multiply over a white/grey SVG backdrop. Ordinary dye/default presets remain unchanged.',
		''
	];
}

function strictTypingAndHandleSection(): string[] {
	return [
		'## Strict TypeScript and JavaScript integrations',
		'',
		'Use `<script lang="ts">` with imported public types, or JSDoc in plain `<script>` under strict checkJs. Unannotated `let fluid;`, DOM refs and empty arrays become implicit any; object discriminants widen to string and viewBox arrays lose tuple length. Annotate at declaration, not by casting at the component call.',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { Fluid, type FluidHandle, type FlowConfig, type ContainerShape, type FluidConfig } from 'svelte-fluid';",
		'  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);',
		'  let panel = $state<HTMLDivElement | undefined>(undefined);',
		'  const panels: HTMLElement[] = [];',
		"  const obstructions: NonNullable<FluidConfig['obstructions']> = [];",
		"  const flow: FlowConfig = { mode: 'live' };",
		"  const shape: ContainerShape = { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.4 };",
		'</script>',
		'',
		'<div bind:this={panel} style="height: 320px">',
		'  <Fluid bind:this={fluid} {flow} {obstructions} containerShape={shape} />',
		'</div>',
		'<button onclick={() => fluid?.handle.randomSplats(3)}>Add colour</button>',
		'```',
		'',
		'JavaScript equivalents (inside a plain `<script>`):',
		'',
		'```js',
		"/** @type {{ handle: import('svelte-fluid').FluidHandle } | undefined} */",
		'let fluid = $state(undefined);',
		'/** @type {HTMLDivElement | undefined} */',
		'let panel = $state(undefined);',
		'/** @type {HTMLElement[]} */',
		'const panels = [];',
		"/** @type {NonNullable<import('svelte-fluid').FluidConfig['obstructions']>} */",
		'const obstructions = [];',
		"/** @type {import('svelte-fluid').FlowConfig} */",
		"const flow = { mode: 'live' };",
		"/** @type {import('svelte-fluid').ContainerShape} */",
		"const shape = { type: 'svgPath', text: 'A', font: 'bold 96px sans-serif' };",
		'```',
		'',
		'Prefer built-in `lazy` / `autoPause` to custom visibility observers. If measuring DOM yourself, guard undefined refs and do browser-only work in onMount; return observer/listener cleanup. For reactive typed arrays use `$state<Obstruction[]>([])` or `$state<NonNullable<FluidConfig[\'obstructions\']>>([])`. `Obstruction` and the other named public types used in the examples are exported from both `svelte-fluid` and `svelte-fluid/engine`.',
		'',
		'## Imperative API (FluidHandle via bind:this)',
		'',
		'`bind:this` binds the component exports object `{ handle: FluidHandle }`, NOT a FluidHandle itself and NOT a legacy Svelte class instance. All six fluid components export `handle`. Guard the component ref while unbound, before mount and during teardown. Calls before the inner engine exists silently no-op; use `onReady` for startup injections (fires again after lazy reconstruction).',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { Fluid, type FluidHandle } from 'svelte-fluid';",
		'  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);',
		'</script>',
		'',
		'<div style="height: 320px">',
		'  <Fluid bind:this={fluid} onReady={() => fluid?.handle.splat(0.5, 0.5, 100, 0, { r: 0.2, g: 0.5, b: 1 })} />',
		'</div>',
		'<button onclick={() => fluid?.handle.pause()}>Pause</button>',
		'<button onclick={() => fluid?.handle.resume()}>Resume</button>',
		'```',
		'',
		'FluidHandle methods: `splat(x: number, y: number, dx: number, dy: number, color: RGB): void`, `randomSplats(count: number): void`, `pause(): void`, `resume(): void`, readonly `isPaused: boolean`, `getPerformanceState(): PerformanceState`. No handle setter or `bind:handle`. `getPerformanceState()` is pull-based; `isPaused` is not a Svelte reactive store. dx/dy are raw velocity, not multiplied by splatForce.',
		'',
		'Input limits: non-finite `splat()` arguments are ignored (one-time warning); `randomSplats(n)` backlog caps at 64 (16 consumed per frame), non-finite/negative `n` ignored; `initialSplatCount*` clamp 0–64, `autoSplatCount` 0–16; non-finite top-level numeric config values are ignored (previous value kept).',
		''
	];
}

function presetSummaryLine(p: (typeof PUBLIC_PRESETS)[number]): string {
	return `- ${p.id} (${p.category}): ${p.blurb}`;
}

/** Tier 1: Concise index per the llms.txt convention (llmstxt.org). */
export function buildLlmsTxt(site = DEFAULT_SITE): string {
	const docs = [
		['Getting Started & FAQ', '/docs', '/llms.txt', 'install, first component, choosing a component, FAQ and trade-offs'],
		['Components', '/docs/components', '/docs/components.md', 'all 15 components, own props, examples, keyboard and reduced-motion behaviour'],
		['Configuration', '/docs/configuration', '/docs/configuration.md', 'complete FluidConfig prop reference (90+ props) and 4-bucket update rules'],
		['Container shapes', '/docs/shapes', '/docs/shapes.md', 'ContainerShape variants, interior obstructions and SVG/text masks'],
		['Presets', '/docs/presets', '/docs/presets.md', 'all 15 presets with narrow prop list and forkable <Fluid> recipes'],
		['Imperative API & Flow', '/docs/api', '/docs/api.md', 'FluidHandle, FluidEngine, MetaballEngine, FlowConfig and structured types']
	];
	const recipes = [
		['Splash cursor', '/docs/recipes/splash-cursor', '/docs/recipes/splash-cursor.md', 'full-viewport pointer-following fluid cursor (copy-paste or shadcn-svelte registry)'],
		['Fluid background', '/docs/recipes/fluid-background', '/docs/recipes/fluid-background.md', 'page wrapper with DOM exclusions, SVG cutouts and WCAG contrast floor'],
		['Liquid glass & metaball buttons', '/docs/recipes/liquid-glass-buttons', '/docs/recipes/liquid-glass-buttons.md', 'FluidButton and MetaballButton variants, icon buttons and WebGL budgets'],
		['Image distortion & fluid reveal', '/docs/recipes/image-distortion-reveal', '/docs/recipes/image-distortion-reveal.md', 'FluidDistortion fields (pressure/acceleration/velocity) and FluidReveal covers']
	];
	return [
		'# svelte-fluid',
		'',
		'> WebGL Navier–Stokes fluid simulation as a Svelte 5 component library. Multi-instance, resize-stable, deterministic seeding. MIT licensed, zero runtime dependencies.',
		'',
		'svelte-fluid renders interactive fluid on a canvas through a thin Svelte 5 wrapper around a framework-agnostic WebGL Navier–Stokes engine (Stam 1999/2003; Harris, GPU Gems Ch. 38, 2004). Fifteen components (six fluid components, FluidButton, MetaballButton, and seven interface primitives on a shared WebGL2 host) and fifteen zero-config presets. Requires Svelte 5. For vanilla JS/TS without Svelte, import `FluidEngine` or `MetaballEngine` from `svelte-fluid/engine`. For buttons, use `FluidButton` or `MetaballButton`, not the deprecated `LiquidButton`.',
		'',
		'## Pick the right component',
		'',
		'| Task | Import | Deep reference |',
		'| --- | --- | --- |',
		`| Interactive page background with DOM exclusions | \`FluidBackground\` | [fluid-background.md](${site}/docs/recipes/fluid-background.md) |`,
		`| Pointer-following splash cursor overlay | \`Fluid\` (transparent + window) | [splash-cursor.md](${site}/docs/recipes/splash-cursor.md) |`,
		`| Liquid-glass button or link | \`FluidButton\` | [liquid-glass-buttons.md](${site}/docs/recipes/liquid-glass-buttons.md) |`,
		`| Capillary metaball droplet button | \`MetaballButton\` | [liquid-glass-buttons.md](${site}/docs/recipes/liquid-glass-buttons.md) |`,
		`| Fluid image warp on hover | \`FluidDistortion\` | [image-distortion-reveal.md](${site}/docs/recipes/image-distortion-reveal.md) |`,
		`| Wipe-to-reveal cover over content | \`FluidReveal\` | [image-distortion-reveal.md](${site}/docs/recipes/image-distortion-reveal.md) |`,
		`| Fluid inside text letterforms | \`FluidText\` | [components.md](${site}/docs/components.md) |`,
		`| Dye sticking to a word or SVG path | \`FluidStick\` | [components.md](${site}/docs/components.md) |`,
		`| Zero-config artistic / flow scene | Any of the 15 presets | [presets.md](${site}/docs/presets.md) |`,
		`| Non-Svelte / vanilla JS or TS app | \`FluidEngine\` from \`svelte-fluid/engine\` | [api.md](${site}/docs/api.md) |`,
		'',
		'## Agent resources',
		'',
		`- [SKILL.md](${site}/SKILL.md): compact Agent Skill (<= 18 KB, YAML frontmatter, mental model, golden recipes, gotchas) — also bundled at \`node_modules/svelte-fluid/SKILL.md\` and installable via \`npx skills add tommyyzhao/svelte-fluid\``,
		`- [llms-full.txt](${site}/llms-full.txt): exhaustive single-file reference (all props, structured types, flow physics and all 15 preset recipes)`,
		'',
		'## Docs (HTML and Markdown mirrors)',
		'',
		...docs.map(([t, u, md, d]) => `- [${t}](${site}${u}) ([Markdown](${site}${md})): ${d}`),
		'',
		'## Recipes',
		'',
		...recipes.map(([t, u, md, d]) => `- [${t}](${site}${u}) ([Markdown](${site}${md})): ${d}`),
		'',
		'## Components (15)',
		'',
		...COMPONENTS.map((c) => `- ${c.name}: ${c.summary}`),
		'',
		'## Presets (14)',
		'',
		...PUBLIC_PRESETS.map(presetSummaryLine),
		''
	].join('\n');
}

/** Tier 2: Compact Agent Skill (/SKILL.md, <= 18 KB, YAML frontmatter for skills.sh & coding agents). */
export function buildSkillMd(site = DEFAULT_SITE): string {
	return [
		'---',
		'name: svelte-fluid',
		'description: Use when building WebGL fluid simulations, interactive fluid backgrounds, splash cursors, liquid-glass or metaball buttons, fluid text masks, image distortion, reveal masks, or flow scenes with svelte-fluid in Svelte 5, SvelteKit, or vanilla TypeScript.',
		'---',
		'',
		'# svelte-fluid — Agent Skill',
		'',
		'> WebGL Navier–Stokes fluid simulation as a Svelte 5 component library.',
		'> Multi-instance, resize-stable, deterministic seeding. MIT, zero runtime dependencies.',
		'',
		`Package: \`svelte-fluid\` · Peer: \`svelte ^5.0.0\` · Site: ${site} · Repo: https://github.com/tommyyzhao/svelte-fluid`,
		'',
		'## Install & entrypoints',
		'',
		'```sh',
		'npm install svelte-fluid   # or: bun add svelte-fluid | pnpm add svelte-fluid',
		'```',
		'',
		'- `svelte-fluid` — all 15 Svelte 5 components, 15 presets, `FluidEngine`, `MetaballEngine`, `isWebGLAvailable`, and all public TypeScript types.',
		'- `svelte-fluid/engine` — standalone framework-agnostic TypeScript entry (`FluidEngine`, `MetaballEngine`, types). Never imports `.svelte` files.',
		'- `svelte-fluid/experimental` — cellular `LiquidEngine` and `createSteppedFluidEngine`.',
		'- Local agent docs also ship inside the package at `node_modules/svelte-fluid/llms.txt` and `node_modules/svelte-fluid/SKILL.md`.',
		'',
		'## Mental model (engine architecture)',
		'',
		'- **Solver:** GPU Eulerian incompressible Navier–Stokes (Stam 1999/2003; Harris GPU Gems Ch. 38, 2004): advection → (viscosity) → divergence → Jacobi pressure → gradient subtract, dye advection, vorticity confinement (`curl`), optional shading/bloom/sunrays/glass/tone mapping.',
		'- **WebGL context budget:** First 8 eligible `<Fluid>` canvases own dedicated contexts; later WebGL2 canvases share one host context + program cache with `FluidButton`, `MetaballButton`, and all 7 interface primitives. WebGL1 and `requireHardwareAcceleration` always own their context. Set `lazy` (`true` or `\'once\'`) on dense pages.',
		'- **Resize & DPR:** Live dye, velocity, programs, and context survive layout resize. Native DPR by default; pass `maxPixelRatio={2}` to cap physical pixels, and `maxFps={60}` to cap presented FPS (Maximum PRESENTED frames per second; simulation still advances every animation frame).',
		'- **SSR & resilience:** All WebGL work runs in `onMount` (SSR-safe). Without WebGL, `<Fluid>` renders `fallback` snippet → `poster` image → `backColor` + visually-hidden message; interface primitives fall back to plain styled native controls. `autoPause` defaults to `true`. `autoPerformance` is opt-in with `autoPerformanceTargetFrameMs` (default `1000/60`).',
		'- **setConfig 4 buckets:** Hot scalars apply next frame; keyword toggles (`shading`, `bloom`, `sunrays`, `toneMapping`, `reveal`, `distortion`, `distortionField`) recompile display shader; resolution props rebuild only their owning FBOs; `seed`, `initialSplatCount*`, `presetSplats`, `advectionScheme`, and `requireHardwareAcceleration` are construct-only.',
		'- **Coordinates & colour ranges:** Normalized `x` left→right, `y` **bottom→top**. `backColor`, `contrastColor`, `obstructionColor` are **0–255 RGB** objects `{ r, g, b }`. Splats, flow dye, reveal colours, and `autoSplatColor` are **0–1 linear/HDR** (`> 1` drives bloom). Never pass CSS strings or arrays for `RGB`.',
		'- **Transparent shaped vessels:** Pair `transparent` + `containerShape` + `clipBackColor` to keep `backColor` strictly inside the container mask with a transparent exterior.',
		'',
		'## Components (15)',
		'',
		...COMPONENTS.map((c) => `- \`<${c.name}>\` — ${c.summary}`),
		'',
		'## Golden Svelte 5 recipes',
		'',
		'### 1. Minimal fluid canvas',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { Fluid } from 'svelte-fluid';",
		'</script>',
		'',
		'<div style="width: 100%; height: 420px">',
		'  <Fluid seed={42} initialSplatCount={16} curl={35} />',
		'</div>',
		'```',
		'',
		'### 2. Interactive background with DOM exclusions',
		'',
		'Wrap page content inside `<FluidBackground>`. Its canvas is `position: fixed; z-index: 0` and its slot wrapper has `pointer-events: none; z-index: 1`. Keep content surfaces transparent where fluid should show, restore `pointer-events: auto` on interactive controls, and remember `exclude` queries ONLY descendants inside the slot. Opaque full-page children hide it. Use `data-fluid-exclude-path` + `data-fluid-exclude-viewbox` for non-rectangular cutouts.',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { FluidBackground } from 'svelte-fluid';",
		'</script>',
		'',
		'<FluidBackground exclude="[data-fluid-exclude]" style="color: white" minContrast={4.5}>',
		'  <main style="min-height: 100vh; padding: 2rem; background: transparent">',
		'    <h1>Moving colour, still content</h1>',
		'    <a data-fluid-exclude href="/" style="pointer-events: auto">Home</a>',
		'  </main>',
		'</FluidBackground>',
		'```',
		'',
		'### 3. Liquid-glass buttons, metaball buttons, and interface primitives',
		'',
		'Prefer `<FluidButton>` (or `<MetaballButton>`) over deprecated `<LiquidButton>`. Use `fluid={false}` on dense toolbars so only hero buttons run Navier–Stokes. Raise `glassAlpha` (0.3–0.5) for legible text on glass.',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { FluidButton, MetaballButton, LiquidToggle, EnamelText } from 'svelte-fluid';",
		'  let on = $state(false);',
		'</script>',
		'',
		'<FluidButton variant="primary" onclick={() => (on = !on)}>Save</FluidButton>',
		'<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg></FluidButton>',
		'<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Droplet</MetaballButton>',
		'<LiquidToggle bind:checked={on}>Notifications</LiquidToggle>',
		'<h2><EnamelText text="Harbour" /></h2>',
		'```',
		'',
		'### 4. Image distortion and reveal',
		'',
		'Give `<FluidDistortion>` an explicit size (or definite CSS parent height). `src` is required; `posterAlt` is the accessible name (there is no `alt` prop). `distortionField` defaults to `pressure` (`acceleration` or `velocity` optional). `distortion` is a boolean flag, not a strength — use `distortionPower` and `intensity`.',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { FluidDistortion, FluidReveal } from 'svelte-fluid';",
		'</script>',
		'',
		'<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />',
		'<FluidReveal revealSensitivity={1.5} autoAnimate>',
		'  <img src="/hero.jpg" alt="Revealed artwork" style="width: 100%; height: 100%; object-fit: cover" />',
		'</FluidReveal>',
		'```',
		'',
		'### 5. Imperative FluidHandle via `bind:this` (strict TypeScript)',
		'',
		'`bind:this` binds `{ handle: FluidHandle }`, NOT a raw `FluidHandle`. Guard while unbound; use `onReady` for startup splats.',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { Fluid, type FluidHandle } from 'svelte-fluid';",
		'  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);',
		'</script>',
		'',
		'<div style="height: 320px">',
		'  <Fluid bind:this={fluid} onReady={() => fluid?.handle.splat(0.5, 0.5, 100, 0, { r: 0.2, g: 0.5, b: 1 })} />',
		'</div>',
		'<button onclick={() => fluid?.handle.randomSplats(5)}>Splat</button>',
		'```',
		'',
		'### 6. Standalone engine without Svelte',
		'',
		'```ts',
		"import { FluidEngine } from 'svelte-fluid/engine';",
		'const engine = new FluidEngine({ canvas, config: { curl: 25, seed: 42 } });',
		'engine.splat(0.5, 0.5, 120, 0, { r: 0.3, g: 0.7, b: 1 });',
		'engine.dispose();',
		'```',
		'',
		'## Presets (15 zero-config wrappers)',
		'',
		'Presets accept ONLY narrow common props: `width?: number`, `height?: number` (CSS px), `class?`, `style?`, `seed?`, `lazy?`, `maxPixelRatio?`, `maxFps?`, `splatOnHover?`, `aria-label?`, `backColor?: RGB`, `transparent?: boolean` (shaped vessels clip `backColor` to the interior when `transparent` is set). Flow scenes also accept `pointerInput?`; `TeslaValve` adds `wallColor?`; `FrameFluid` adds `innerCornerRadius?` and `outerCornerRadius?`. Fork a raw `<Fluid>` recipe from `/docs/presets.md` for anything else.',
		'',
		...PUBLIC_PRESETS.map((p) => `- **${p.id}** (${p.category}) — ${p.blurb}`),
		'',
		'```svelte',
		presetUsageSnippet('LavaLamp'),
		'```',
		'',
		'## Critical gotchas',
		'',
		'- **Wrapper attribute limits:** `FluidBackground`, `FluidReveal`, `FluidDistortion`, `FluidStick`, and `FluidText` do NOT accept `aria-label`, `aria-hidden`, `role`, `id`, or DOM events. Put extra attributes on an outer DOM element.',
		'- **Numeric dimensions:** `width` and `height` are CSS pixel numbers (`width={640}`), never CSS strings. Omit them to fill a CSS-sized parent.',
		'- **Reveal / distortion stacking:** Canvas sits ABOVE slotted children; children are visual content, not interactive controls.',
		'- **Construct-only fields:** `seed`, `presetSplats`, `initialSplatCount*`, `advectionScheme`, and `requireHardwareAcceleration` ignore post-mount updates — remount with `{#key id}` to rebuild.',
		'- **No GL types in public API:** `isWebGLAvailable({ failIfMajorPerformanceCaveat? })` and all exported signatures are GL-type-neutral.',
		'- **Reduced motion:** All components honour `prefers-reduced-motion: reduce`; custom animation triggers should too.',
		'',
		'## Deep Markdown references (fetch only the topic you need)',
		'',
		`- [Components & own props](${site}/docs/components.md) — every wrapper prop table and accessibility rule`,
		`- [Configuration (FluidConfig)](${site}/docs/configuration.md) — all 90+ engine props, glass cover and \`clipBackColor\``,
		`- [Container shapes & obstructions](${site}/docs/shapes.md) — \`ContainerShape\`, \`Obstruction\`, \`StickyMask\``,
		`- [Presets & forkable recipes](${site}/docs/presets.md) — full \`<Fluid>\` code for all 15 presets`,
		`- [API, FlowConfig & physics](${site}/docs/api.md) — \`FluidHandle\`, strict TS/JS, outlets, disturbance, tracers, thermal emission, Beer–Lambert absorption`,
		`- [Splash cursor recipe](${site}/docs/recipes/splash-cursor.md)`,
		`- [Fluid background recipe](${site}/docs/recipes/fluid-background.md)`,
		`- [Liquid glass & metaball buttons recipe](${site}/docs/recipes/liquid-glass-buttons.md)`,
		`- [Image distortion & reveal recipe](${site}/docs/recipes/image-distortion-reveal.md)`,
		`- [Complete single-file dump](${site}/llms-full.txt) — every table and recipe concatenated`,
		''
	].join('\n');
}

/** Tier 3: /docs/components.md */
export function buildComponentsMd(site = DEFAULT_SITE): string {
	return [
		'# svelte-fluid — Components',
		'',
		`Canonical HTML: ${site}/docs/components · Index: ${site}/llms.txt · Skill: ${site}/SKILL.md`,
		'',
		'Fifteen components: six fluid simulation components (`Fluid`, `FluidBackground`, `FluidReveal`, `FluidDistortion`, `FluidStick`, `FluidText`), two liquid-glass / capillary button components (`FluidButton`, `MetaballButton`), and seven interface primitives (`InkPaper`, `LiquidButton` [deprecated], `LiquidSegmented`, `LiquidDropZone`, `LiquidCaustics`, `LiquidToggle`, `EnamelText`).',
		'',
		...COMPONENTS.map((c) => `- **${c.name}** — ${c.summary}`),
		'',
		'## FluidBackground containment and layering',
		'',
		'Wrap page content, rather than placing a self-closing background behind an opaque page. The canvas is fixed at z-index 0; its content wrapper is relative at z-index 1. Keep the content surface transparent wherever fluid should remain visible; opaque full-page children hide it. Never give the canvas a negative z-index behind the body, and avoid a transformed ancestor that traps fixed positioning.',
		'',
		'`exclude` queries ONLY descendants in the children content, not siblings or the whole document. Use a CSS selector, not manually measured obstructions, for DOM exclusion. The mask updates on scroll, resize and content mutation. For a non-rectangular hole, put `data-fluid-exclude-path` (SVG path data) and `data-fluid-exclude-viewbox` ("x y w h", default "0 0 100 100") on a content descendant: the path is fitted into its bounding box (centred, uniform scale) and only that outline blocks fluid. It needs no `exclude` match, ignores `excludeRadius`/`excludePad`, and is skipped inside an element `exclude` already matches. `<TeslaValve>` with the default transparent `wallColor` publishes its channel outline this way, so do NOT also list its wrapper in `exclude`. Exclusions paint backColor (or transparency), not DOM erasure. Background defaults contain no initial/automatic splats: pointer motion drives it unless you supply those controls.',
		'',
		'The content wrapper has `pointer-events: none` so open space feeds the canvas. Restore `pointer-events: auto` on links/buttons/forms or a containing panel; preserve focus rings. The default pointerTarget is window, default splatOnHover false, splatOnClick true, hoverDwellDelay 3s, hoverDwellDuration 3s (click/drag splats immediately; holding cursor still for 3s activates hover autosplatting and continues for 3s once moving). FluidBackground constructs its own containerShape from exclude; use Fluid for a manually shaped canvas.',
		'',
		...componentPropReference()
	].join('\n');
}

/** Tier 3: /docs/configuration.md */
export function buildConfigurationMd(site = DEFAULT_SITE): string {
	return [
		'# svelte-fluid — Configuration (FluidConfig)',
		'',
		`Canonical HTML: ${site}/docs/configuration · Index: ${site}/llms.txt · Skill: ${site}/SKILL.md`,
		'',
		...fluidConfigReference()
	].join('\n');
}

/** Tier 3: /docs/shapes.md */
export function buildShapesMd(site = DEFAULT_SITE): string {
	return [
		'# svelte-fluid — Container Shapes & Obstructions',
		'',
		`Canonical HTML: ${site}/docs/shapes · Index: ${site}/llms.txt · Skill: ${site}/SKILL.md`,
		'',
		'`containerShape` is a physical wall: velocity is zeroed outside and dye is masked after advection. `obstructions` are interior solid obstacles the fluid flows around. Coordinates are normalized `x` left→right, `y` bottom→top; radii are normalized by canvas height.',
		'',
		'## Types',
		'',
		typeAliasLine('ContainerShape'),
		'',
		'### Obstruction',
		'',
		...propTable('Obstruction'),
		'### StickyMask',
		'',
		...propTable('StickyMask'),
		'## Rules',
		'',
		'- `ContainerShape.svgPath` requires `d` or `text`; `StickyMask` and `Obstruction` also use SVG path `d` or `text`, never an image URL.',
		'- `fit` exists on `Obstruction`, NOT `ContainerShape` or `StickyMask`.',
		'- `viewBox` is a 4-number tuple `[x, y, width, height]`, not a string.',
		'- Pair `transparent` + `clipBackColor` with any `containerShape` to keep `backColor` inside the vessel while leaving the exterior transparent.',
		'- Pair `glass` with `containerShape` for Snell-law dome refraction (`circle`), bevel refraction (`svgPath` on WebGL2 SDF), or rim refraction (all other shapes).',
		'',
		'## Examples',
		'',
		'```svelte',
		'<script lang="ts">',
		"  import { Fluid } from 'svelte-fluid';",
		'</script>',
		'',
		"<Fluid containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 }} glass />",
		"<Fluid containerShape={{ type: 'annulus', cx: 0.5, cy: 0.5, innerRadius: 0.15, outerRadius: 0.45 }} transparent clipBackColor />",
		"<Fluid containerShape={{ type: 'svgPath', text: 'FLUID', font: 'bold 120px sans-serif' }} />",
		'```',
		''
	].join('\n');
}

/** Tier 3: /docs/presets.md */
export function buildPresetsMd(site = DEFAULT_SITE): string {
	return [
		'# svelte-fluid — Presets (15 zero-config wrappers)',
		'',
		`Canonical HTML: ${site}/docs/presets · Index: ${site}/llms.txt · Skill: ${site}/SKILL.md`,
		'',
		'Each preset pins a fixed `<Fluid>` config and accepts ONLY narrow common props: `width?: number`, `height?: number` (CSS pixels), `class?: string`, `style?: string`, `seed?: number`, `lazy?: boolean | \'once\'`, `maxPixelRatio?: number | null`, `maxFps?: number | null`, `splatOnHover?: boolean`, `aria-label?: string`, `backColor?: RGB`, `transparent?: boolean`. Shaped vessels (`Toroidal`, `FrozenSwirl`, `CircularFluid`, `AnnularFluid`, `FrameFluid`, `SvgPathFluid`, `LavaLamp`, `Venturi`) automatically set `clipBackColor` when `transparent` is true. Flow scenes (`GasFlare`, `Venturi`, `TeslaValve`, `Karman`) also accept `pointerInput?: boolean`; `TeslaValve` adds `wallColor?: string` (default `\'transparent\'`); `FrameFluid` adds `innerCornerRadius?: number` and `outerCornerRadius?: number`.',
		'',
		'## Every preset config (forkable <Fluid> recipe)',
		'',
		...PUBLIC_PRESETS.flatMap((p) => [
			`### ${p.id} — ${p.name}`,
			'',
			p.blurb,
			'',
			'```svelte',
			presetScaffoldSnippet(p.id),
			'```',
			''
		])
	].join('\n');
}

/** Tier 3: /docs/api.md */
export function buildApiMd(site = DEFAULT_SITE): string {
	return [
		'# svelte-fluid — API Reference, FlowConfig & Structured Types',
		'',
		`Canonical HTML: ${site}/docs/api · Index: ${site}/llms.txt · Skill: ${site}/SKILL.md`,
		'',
		...strictTypingAndHandleSection(),
		...structuredTypeReference()
	].join('\n');
}

export type RecipeSlug =
	| 'splash-cursor'
	| 'fluid-background'
	| 'liquid-glass-buttons'
	| 'image-distortion-reveal';

/** Tier 3: /docs/recipes/<slug>.md */
export function buildRecipeMd(slug: RecipeSlug, site = DEFAULT_SITE): string {
	switch (slug) {
		case 'splash-cursor':
			return [
				'# Recipe: Splash cursor for Svelte 5',
				'',
				`Canonical HTML: ${site}/docs/recipes/splash-cursor · Index: ${site}/llms.txt`,
				'',
				'A full-viewport, transparent, pointer-following fluid trail overlay for Svelte 5 and SvelteKit.',
				'',
				'## Install via shadcn-svelte registry',
				'',
				'```sh',
				`npx shadcn-svelte@latest add ${site}/r/splash-cursor.json`,
				'```',
				'',
				'## Copy-paste Svelte 5 component',
				'',
				'```svelte',
				'<script lang="ts">',
				"  import { Fluid } from 'svelte-fluid';",
				'</script>',
				'',
				'<div class="splash-cursor" aria-hidden="true">',
				'  <Fluid',
				'    transparent',
				'    pointerTarget="window"',
				'    splatOnHover',
				'    bloom={false}',
				'    sunrays={false}',
				'    densityDissipation={2}',
				'    velocityDissipation={2}',
				'    pressure={0.1}',
				'    curl={3}',
				'    splatRadius={0.25}',
				'  />',
				'</div>',
				'',
				'<style>',
				'  .splash-cursor { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }',
				'</style>',
				'```',
				'',
				'## Notes',
				'',
				'- `pointer-events: none` lets clicks pass through while `pointerTarget="window"` feeds pointer motion to the solver.',
				'- `bloom={false}` and `sunrays={false}` keep frame cost minimal; pass `maxPixelRatio={2}` to cap DPR on 3× displays.',
				'- Lower `z-index` (e.g. `0`) if modals or headers should sit above the trail.',
				''
			].join('\n');

		case 'fluid-background':
			return [
				'# Recipe: Interactive Fluid Background with DOM Exclusions',
				'',
				`Canonical HTML: ${site}/docs/recipes/fluid-background · Index: ${site}/llms.txt`,
				'',
				'Wrap page content in `<FluidBackground>` so fluid flows across open viewport space, routes around cards/nav bars, and keeps text legible.',
				'',
				'```svelte',
				'<script lang="ts">',
				"  import { FluidBackground } from 'svelte-fluid';",
				'</script>',
				'',
				'<FluidBackground',
				'  class="page-fluid"',
				'  exclude=".nav, .panel"',
				'  excludeRadius={12}',
				'  splatOnHover',
				'  minContrast={4.5}',
				'  contrastColor={{ r: 247, g: 248, b: 250 }}',
				'  backColor={{ r: 247, g: 248, b: 250 }}',
				'  maxPixelRatio={1.5}',
				'>',
				'  <nav class="nav">Navigation</nav>',
				'  <main class="content">',
				'    <h1>Interactive Fluid Background</h1>',
				'    <section class="panel">Excluded rectangular card</section>',
				'    <div data-fluid-exclude-path="M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4 Z" data-fluid-exclude-viewbox="0 0 100 100">',
				'      Circular SVG cutout',
				'    </div>',
				'  </main>',
				'</FluidBackground>',
				'',
				'<style>',
				'  :global(.page-fluid) { min-height: 100vh; isolation: isolate; }',
				'  .nav, .panel { position: relative; z-index: 2; pointer-events: auto; }',
				'</style>',
				'```',
				'',
				'## Key rules',
				'',
				'- `exclude` queries ONLY descendants inside `<FluidBackground>`.',
				'- Keep open page backgrounds transparent; opaque full-page children hide the canvas.',
				'- Restore `pointer-events: auto` on interactive links, buttons, and forms.',
				'- Use `data-fluid-exclude-path` + `data-fluid-exclude-viewbox` for circles, rings, or arbitrary SVG cutouts (no `exclude` selector needed).',
				''
			].join('\n');

		case 'liquid-glass-buttons':
			return [
				'# Recipe: Liquid Glass & Metaball Buttons in Svelte 5',
				'',
				`Canonical HTML: ${site}/docs/recipes/liquid-glass-buttons · Index: ${site}/llms.txt`,
				'',
				'Both `<FluidButton>` and `<MetaballButton>` render native `<button>` or `<a href>` elements on the shared WebGL2 host context and fall back cleanly to styled native controls when WebGL2 is unavailable or `prefers-reduced-motion` is set.',
				'',
				'```svelte',
				'<script lang="ts">',
				"  import { FluidButton, MetaballButton } from 'svelte-fluid';",
				'</script>',
				'',
				'<!-- Hero action with live Navier-Stokes core behind Snell-refracting glass -->',
				'<FluidButton variant="primary" motion="ambient" onclick={() => {}}>Get started</FluidButton>',
				'',
				'<!-- Dense toolbar icon button: glass optics with zero WebGL cost -->',
				'<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play">',
				'  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>',
				'</FluidButton>',
				'',
				'<!-- Capillary metaball buttons (glass, mercury, gel, fluid) -->',
				'<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Liquid Glass</MetaballButton>',
				'<MetaballButton look="mercury" material="mercury" cursorMode="attract" pinchOff>Chrome</MetaballButton>',
				'```',
				'',
				'## Key rules',
				'',
				'- Prefer `<FluidButton>` / `<MetaballButton>` over deprecated `<LiquidButton>`.',
				'- Set `fluid={false}` on repeated utility buttons so only hero actions allocate a Navier–Stokes simulation.',
				'- Raise `glassAlpha` (0.3–0.5) and `frostiness` (px) when text sits over bright/busy backdrops.',
				'- Supply `href` to render an accessible `<a>` link with identical optics.',
				''
			].join('\n');

		case 'image-distortion-reveal':
			return [
				'# Recipe: Fluid Image Distortion & Wipe-to-Reveal',
				'',
				`Canonical HTML: ${site}/docs/recipes/image-distortion-reveal · Index: ${site}/llms.txt`,
				'',
				'Use `<FluidDistortion>` to warp a served image with live fluid pressure, acceleration, or velocity fields, and `<FluidReveal>` to wipe away a solid or tiled cover over slotted content.',
				'',
				'```svelte',
				'<script lang="ts">',
				"  import { FluidDistortion, FluidReveal } from 'svelte-fluid';",
				'</script>',
				'',
				'<!-- Image distortion (explicit dimensions; posterAlt sets accessible name) -->',
				'<FluidDistortion',
				'  src="/hero.jpg"',
				'  posterAlt="Warped hero photograph"',
				'  width={640}',
				'  height={360}',
				'  distortionField="pressure"',
				'  distortionPower={0.4}',
				'  intensity={24}',
				'/>',
				'',
				'<!-- Fluid reveal with tiled cover image -->',
				'<FluidReveal',
				'  revealCoverImageUrl="/reveal-damask.svg"',
				'  revealCoverFit="tile"',
				'  revealSensitivity={1.5}',
				'  fadeSpeed={0.992}',
				'  autoAnimate',
				'>',
				'  <img src="/hero.jpg" alt="Artwork beneath cover" style="width: 100%; height: 100%; object-fit: cover" />',
				'</FluidReveal>',
				'```',
				'',
				'## Key rules',
				'',
				'- `FluidDistortion` has no `alt` prop — use `posterAlt`. `distortion` is a boolean engine flag; warp strength is `distortionPower`.',
				'- `distortionField`: `pressure` (default, bulges/sinks), `acceleration` (turns/speedups only), or `velocity` (advective slide).',
				'- Both components place the canvas ABOVE children; do not place interactive buttons inside `<FluidReveal>`.',
				'- `FluidReveal` hides its cover automatically under `prefers-reduced-motion: reduce`.',
				''
			].join('\n');
	}
}

/** Exhaustive single-file reference (/llms-full.txt) for RAG indexers & full-context agents. */
export function buildLlmsFullTxt(site = DEFAULT_SITE): string {
	return [
		buildSkillMd(site),
		'---',
		'',
		buildComponentsMd(site),
		'---',
		'',
		buildConfigurationMd(site),
		'---',
		'',
		buildShapesMd(site),
		'---',
		'',
		buildApiMd(site),
		'---',
		'',
		buildPresetsMd(site),
		'---',
		'',
		buildRecipeMd('splash-cursor', site),
		'---',
		'',
		buildRecipeMd('fluid-background', site),
		'---',
		'',
		buildRecipeMd('liquid-glass-buttons', site),
		'---',
		'',
		buildRecipeMd('image-distortion-reveal', site)
	].join('\n');
}
