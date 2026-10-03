/*
 * Agent-facing docs generators (demo site).
 *
 * Build the real plain-text files served at /llms.txt, /llms-full.txt, and
 * /SKILL.md. The preset sections are generated from the registry + snippet
 * module (ADR-0040), so they never drift from what the components render.
 *
 * Pure string builders → unit-testable and used by prerendered +server routes.
 * Pass `site` (absolute origin incl. base path) so links resolve on whatever
 * host the static build is deployed to.
 */

import { PRESETS } from '$lib/presets/registry.js';
import { presetUsageSnippet, presetConfigSnippet } from '$lib/presets/snippet.js';

/** Default deploy origin (incl. GitHub Pages base path). Swappable per host. */
export const DEFAULT_SITE = 'https://svelte-fluid.dev';

const COMPONENTS: Array<{ name: string; summary: string }> = [
	{ name: 'Fluid', summary: 'Core component. Renders the WebGL fluid sim on a canvas; accepts all FluidConfig props.' },
	{ name: 'FluidBackground', summary: 'Fixed full-viewport fluid behind page content, with DOM exclusion zones.' },
	{ name: 'FluidReveal', summary: 'Uses the fluid as an opacity mask to reveal slotted content underneath.' },
	{ name: 'FluidDistortion', summary: 'Velocity-driven image warping of a supplied src image.' },
	{ name: 'FluidStick', summary: 'Physics-level dye sticking to text/shape masks (e.g. a word).' },
	{ name: 'FluidText', summary: 'Fluid confined inside text letterforms — wraps Fluid with an svgPath text-mode container and auto aspect-ratio via measureText().' },
	{ name: 'InkPaper', summary: 'Interface primitive. A div whose background is paper taking watercolour from pointer/touch/pen strokes; children render above (`data-ink-resist` keeps a box dry, `data-ink-wick` blooms pigment on focus/hover). Props: paper, pigments, brush, seed.' },
	{ name: 'LiquidButton', summary: 'Interface primitive. Native <button> with a lit liquid surface that ripples on press. Props: tone, plus every button attribute.' },
	{ name: 'LiquidSegmented', summary: 'Interface primitive. Native radio group (fieldset/legend) whose selected option sits on a liquid lens. Props: options, bind:value, name, legend, tone, disabled.' },
	{ name: 'LiquidDropZone', summary: 'Interface primitive. Native file picker (label + hidden input) and drop target with a meniscus along its edge. Props: accept, multiple, label, onfiles, announce, tone, disabled, name.' },
	{ name: 'LiquidCaustics', summary: 'Interface primitive. Wrapper that lays caustic light over live content where the user acts; text stays crisp and 4.5:1. Props: tone, intensity.' },
	{ name: 'LiquidToggle', summary: 'Interface primitive. Native checkbox role="switch" with a sliding height-field liquid lens. Props: bind:checked, onchange, tone, disabled; label as children.' },
	{ name: 'EnamelText', summary: 'Interface primitive. Display text (a native <span>, place it inside your own <h2>) shaded as glazed enamel whose relief gives under a press; text stays selectable. Props: text, tone, color.' }
];

function presetLine(p: (typeof PRESETS)[number]): string {
	return `- ${p.id} (${p.category}): ${p.blurb}`;
}

/** Concise index per the llms.txt convention (llmstxt.org). */
export function buildLlmsTxt(site = DEFAULT_SITE): string {
	const docs = [
		['Getting Started', '/docs', 'install and first component'],
		['Components', '/docs/components', 'all thirteen components, props, examples, keyboard and reduced-motion behaviour'],
		['Configuration', '/docs/configuration', 'full FluidConfig prop reference (70+ props)'],
		['Container shapes', '/docs/shapes', 'ContainerShape variants and fields'],
		['Presets', '/docs/presets', 'all 14 presets with configs and playground links'],
		['Imperative API', '/docs/api', 'FluidHandle, RGB, PresetSplat'],
		['Splash cursor recipe', '/docs/recipes/splash-cursor', 'full-viewport pointer-following fluid cursor; copy-paste snippet or `npx shadcn-svelte@latest add ' + site + '/r/splash-cursor.json`']
	];
	return [
		'# svelte-fluid',
		'',
		'> WebGL Navier–Stokes fluid simulation as a Svelte 5 component library. Multi-instance, resize-stable, deterministic seeding. MIT licensed, zero runtime dependencies.',
		'',
		'svelte-fluid renders interactive fluid on a canvas through a thin Svelte 5 wrapper around a framework-agnostic WebGL engine (a port of Jos Stam & Mark Harris\'s GPU Gems Ch. 38 (Harris 2004)). Six fluid components, seven interface primitives (InkPaper, LiquidButton, LiquidSegmented, LiquidDropZone, LiquidCaustics, LiquidToggle, EnamelText) and fourteen zero-config presets. Requires Svelte 5.',
		'',
		'## Docs',
		'',
		...docs.map(([t, u, d]) => `- [${t}](${site}${u}): ${d}`),
		'',
		'## Agent resources',
		'',
		`- [SKILL.md](${site}/SKILL.md): full agent skill — engine mental model, components, config, presets, API`,
		`- [llms-full.txt](${site}/llms-full.txt): the entire reference inlined in one file`,
		'',
		'## Presets',
		'',
		...PRESETS.map(presetLine),
		''
	].join('\n');
}

/** Full single-file reference (llms-full.txt). */
export function buildLlmsFullTxt(site = DEFAULT_SITE): string {
	return [
		buildSkillMd(site),
		'',
		'---',
		'',
		'## Every preset config (forkable <Fluid> recipe)',
		'',
		...PRESETS.flatMap((p) => [
			`### ${p.id} — ${p.name}`,
			'',
			p.blurb,
			'',
			'```svelte',
			presetConfigSnippet(p.id),
			'```',
			''
		])
	].join('\n');
}

/** The agent skill file (/SKILL.md): mental model + API + presets. */
export function buildSkillMd(site = DEFAULT_SITE): string {
	const lines: string[] = [];
	const push = (...l: string[]) => lines.push(...l);

	push(
		'# svelte-fluid — Agent Skill',
		'',
		'> WebGL Navier–Stokes fluid simulation as a Svelte 5 component library.',
		'> Multi-instance, resize-stable, deterministic seeding. MIT, zero runtime deps.',
		'',
		`Package: \`svelte-fluid\` · Requires Svelte 5 · Homepage: ${site}`,
		'',
		'## Install',
		'',
		'```sh',
		'npm install svelte-fluid   # or: bun add svelte-fluid',
		'```',
		'',
		'## Mental model (engine background)',
		'',
		'- A thin Svelte 5 component (`<Fluid>`) hands a `<canvas>` to a framework-agnostic `FluidEngine` (WebGL2/WebGL1). The engine never imports Svelte.',
		'- Each component instance owns its own GL context, FBOs, programs — many instances coexist on a page. Browsers cap WebGL contexts (~8–16/tab), so use `lazy` on dense pages.',
		'- The interface primitives (`InkPaper`, `Liquid*`, `LiquidToggle`, `EnamelText`) are not `<Fluid>` wrappers: they render native elements with a decorative WebGL2 surface and share ONE WebGL2 context per page, so they do not count against the context cap. Without WebGL2 they fall back to plain native controls. They take no FluidConfig props.',
		'- The sim is a real incompressible fluid solver: advection → (viscosity) → divergence → pressure (Jacobi) → gradient subtract, then dye advection, vorticity confinement (`curl`), bloom/sunrays/shading display.',
		'- Determinism and resize: pass `seed` for reproducible initial splats. Resize preserves the live context, programs, dye, and velocity; rendering uses native DPR by default (`maxPixelRatio={2}` caps it).',
		'- Lifecycle: all WebGL access is deferred to `onMount` (SSR-safe). `autoPause` (default true) stops the RAF loop when offscreen/hidden; `lazy` defers engine creation until in view.',
		'- Resilience: if WebGL is permanently unavailable, `<Fluid>` never crashes — it renders a `fallback` snippet, else a `poster` image, else fills `backColor` + a visually-hidden message. `isWebGLAvailable({ failIfMajorPerformanceCaveat? })` is exported; `requireHardwareAcceleration` treats a software-only renderer as unavailable.',
		'- The public API is GL-type-neutral (1.0): `FBO`, `DoubleFBO`, `ExtInfo` and `ResolvedConfig` are not exported and no public signature mentions a `WebGL*` DOM type.',
		'- Runtime prop changes go through `setConfig`, which classifies each field: hot scalars (next frame), keyword recompiles (shading/bloom/sunrays/reveal/distortion), FBO rebuilds (resolutions), or construct-only (seed, initial splat counts).',
		'- `autoPerformance` is opt-in. Under sustained live-frame load above `autoPerformanceTargetFrameMs` (default 1000/60), it lowers effective Bucket-A quality only (`pressureIterations`, then `substeps`) and never auto-restores; deterministic `advance()` runs ignore it.',
		"- `advectionScheme: 'maccormack'` is construct-only, velocity-only, and best for flow/structured scenes; diffuse decorative dye can look angular. Default is `'semilagrangian'`, and no-linear-filtering devices fall back to it.",
		'',
		'## Components',
		'',
		...COMPONENTS.map((c) => `- \`<${c.name}>\` — ${c.summary}`),
		'',
		'Minimal usage:',
		'',
		'```svelte',
		'<script>',
		"  import { Fluid } from 'svelte-fluid';",
		'</script>',
		'',
		'<div style="width: 100%; height: 420px">',
		'  <Fluid />',
		'</div>',
		'```',
		'',
		'`<Fluid>` fills its parent; no props are required. Give the parent a size.',
		'',
		'Interface primitives (each is one native element; tone defaults to `\'auto\'`):',
		'',
		'```svelte',
		'<script>',
		"  import { InkPaper, LiquidButton, LiquidSegmented, LiquidDropZone, LiquidCaustics, LiquidToggle, EnamelText } from 'svelte-fluid';",
		"  let range = $state('week');",
		'  let on = $state(false);',
		'</script>',
		'',
		'<InkPaper style="height: 240px; padding: 1.5rem"><h3>Notes</h3></InkPaper>',
		'<LiquidButton onclick={save}>Save</LiquidButton>',
		`<LiquidSegmented name="range" legend="Time range" options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} bind:value={range} />`,
		'<LiquidDropZone accept="image/*" onfiles={(files) => upload(files)} />',
		'<LiquidCaustics tone="dark"><p>Content</p></LiquidCaustics>',
		'<LiquidToggle bind:checked={on}>Notifications</LiquidToggle>',
		'<h2><EnamelText text="Harbour" /></h2>',
		'```',
		'',
		'All seven honour `prefers-reduced-motion` (stills) and keep native keyboard, touch and pen behaviour. Details: ' + `${site}/docs/components`,
		'',
		'## Key config groups',
		'',
		'- Physics: `curl`, `densityDissipation`, `velocityDissipation`, `advectionScheme`, `pressure`, `pressureIterations`, `viscosity`, `splatRadius`, `splatForce`, `maxTimeStep`, `substeps`, `autoPerformance`, `autoPerformanceTargetFrameMs`.',
		'- Auto splats: `autoSplatRate`, `autoSplatCount`, `autoSplatVelocityX/Y`, `autoSplatCenterX/Y`, `autoSplatBandWidth/Height`, `autoSplatSwirl`.',
		'- Visuals: `shading`, opt-in `specular`/`refraction` (0–1), `colorful`, `bloom` (+`bloomIntensity`/`bloomThreshold`), `sunrays` (+`sunraysWeight`), `backColor` ({r,g,b} 0–255), `transparent`; component-level `maxPixelRatio` defaults to `null` (native DPR) and accepts a number cap such as `2`.',
		'- Shapes: `containerShape` — `circle`, `roundedRect`, `frame`, `annulus` (analytical SDF) or `svgPath` (text/path rasterized to a mask). `glass` adds refraction.',
		'- Flow scenes: `flow` (FlowConfig) for solver-native sources/outlets/forces/scalar fields + `obstructions` the fluid flows around (`obstructionColor` paints them).',
		'- Presetting: `presetSplats` (construct-only initial splats), `seed`.',
		'',
		'See the full prop reference: ' + `${site}/docs/configuration`,
		'',
		'## Imperative API (FluidHandle via bind:this)',
		'',
		'```svelte',
		'<script>',
		'  let fluid;',
		'</script>',
		'<Fluid bind:this={fluid} />',
		'<!-- fluid.handle.splat(x, y, dx, dy, color) | randomSplats(n) | pause() | resume() | isPaused | getPerformanceState() -->',
		'```',
		'',
		'Input limits: non-finite `splat()` arguments are ignored (one-time warning); `randomSplats(n)` backlog caps at 64 (16 consumed per frame), non-finite/negative `n` ignored; `initialSplatCount*` clamp 0–64, `autoSplatCount` 0–16; non-finite top-level numeric config values are ignored (previous value kept).',
		'',
		'## Presets (zero-config wrappers)',
		'',
		'Import and drop in — each pins a tuned `<Fluid>` config. Forwarded props: `width`, `height`, `class`, `style`, `seed`, `lazy`, `maxPixelRatio`, `splatOnHover`, `aria-label`, `backColor` (flow presets also `pointerInput`).',
		'',
		...PRESETS.map((p) => `- **${p.id}** (${p.category}) — ${p.blurb}`),
		'',
		'```svelte',
		presetUsageSnippet('LavaLamp'),
		'```',
		'',
		'Full forkable recipes for every preset: ' + `${site}/llms-full.txt`,
		'',
		'## Gotchas',
		'',
		'- SSR: components are SSR-safe (engine starts in `onMount`); nothing renders fluid on the server.',
		'- Dense pages: set `lazy` to stay under the WebGL context cap.',
		'- Accessibility: respect `prefers-reduced-motion` in your own auto-animation triggers; pass `aria-label`. WebGL-unavailable fallback exposes a visually-hidden message by default; override with `fallback`/`poster`/`fallbackText`.',
		'- Colors: `backColor` is 0–255 RGB; splat/dye colors in `presetSplats` are 0–1 (HDR, can exceed 1).',
		''
	);
	return lines.join('\n');
}
