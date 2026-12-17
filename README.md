[![npm](https://img.shields.io/npm/v/svelte-fluid)](https://www.npmjs.com/package/svelte-fluid)
[![npm downloads](https://img.shields.io/npm/dm/svelte-fluid)](https://www.npmjs.com/package/svelte-fluid)
[![install size](https://packagephobia.com/badge?p=svelte-fluid)](https://packagephobia.com/result?p=svelte-fluid)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/tommyyzhao/svelte-fluid/blob/main/LICENSE)

# <img src="static/navier-logo.jpg" width="44" alt="" align="center"> svelte-fluid

WebGL Navier–Stokes fluid simulation for Svelte 5: interactive backgrounds, splash cursors, liquid-glass and metaball buttons, text and shape masks, reveals, image distortion, and flow scenes. Zero runtime dependencies.

<p align="center">
  <img src="https://raw.githubusercontent.com/tommyyzhao/svelte-fluid/main/static/hero.webp" alt="svelte-fluid showcase: full-bleed TeslaValve fluid simulation on a warm paper-glass canvas with FluidText wordmark and Liquid Glass FluidButton controls" width="720" />
</p>

<p align="center">
  <strong><a href="https://svelte-fluid.dev/">Live demo</a></strong> · <strong><a href="https://svelte-fluid.dev/docs">Docs</a></strong> · <strong><a href="https://svelte-fluid.dev/playground">Playground</a></strong> · <strong><a href="https://svelte-fluid.dev/for-agents">For Agents</a></strong> · <strong><a href="https://www.npmjs.com/package/svelte-fluid">npm</a></strong>
</p>

> **Using an AI coding agent?** Read `node_modules/svelte-fluid/SKILL.md` (bundled in the package), install the skill with `npx skills add tommyyzhao/svelte-fluid`, or fetch [`https://svelte-fluid.dev/llms.txt`](https://svelte-fluid.dev/llms.txt) / [`https://svelte-fluid.dev/SKILL.md`](https://svelte-fluid.dev/SKILL.md).

### Why svelte-fluid?

- **Component API** — `<Fluid />` with 90+ typed props, reactive updates and cleanup on unmount
- **Multiple instances** per page — engines past the first eight share one WebGL2 context
- **State-preserving resize** — live dye and velocity survive layout changes without shader recompilation
- **15 presets**
- **5 container shapes** — circle, frame, roundedRect, annulus, and arbitrary SVG paths / text via mask texture
- **Liquid Glass optics** — Snell's-law bezel refraction, chromatic dispersion, and specular highlights on any container shape and in `<FluidButton />`
- **Lazy loading + auto-pause** — defer engine creation until viewport entry (`lazy={true}` or `lazy="once"`)
- **Interface primitives** — `FluidButton` and `MetaballButton` (Rayleigh–Lamb capillary droplet with glass, mercury, gel, and live-fluid looks + Plateau–Rayleigh neck pinch-off) plus `InkPaper`, `LiquidButton`, `LiquidSegmented`, `LiquidDropZone`, `LiquidCaustics`, `LiquidToggle` and `EnamelText`: native controls with a shared-WebGL2 surface and plain-control fallback
- **Imperative API** — `splat()` and `randomSplats()` via `bind:this`
- **Flow scenes** — inflows, outlets, thermal scalars and obstructions; see [configuration](https://svelte-fluid.dev/docs/configuration)

## Install

```sh
npm install svelte-fluid
# or
pnpm add svelte-fluid
# or
bun add svelte-fluid
```

> Requires Svelte ≥ 5.

## Quick start

```svelte
<script lang="ts">
  import { Fluid } from 'svelte-fluid';
</script>

<div style="width:100%; height:100vh">
  <Fluid />
</div>
```

The canvas fills its parent and follows its size.

For visible motion from the first frame:

```svelte
<div style="width:100%; height:100vh">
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
</div>
```

### Fixed dimensions

```svelte
<Fluid width={400} height={300} />
```

### Custom physics

```svelte
<Fluid
  curl={20}
  splatRadius={0.5}
  bloom={false}
  shading
  densityDissipation={0.4}
  initialSplatCount={12}
  seed={42}
/>
```

### Imperative API via `bind:this`

```svelte
<script lang="ts">
  import { Fluid, type FluidHandle } from 'svelte-fluid';

  let ref = $state<{ handle: FluidHandle } | undefined>();
</script>

<button onclick={() => ref?.handle.randomSplats(10)}>Splat!</button>
<Fluid bind:this={ref} />
```

## Splash cursor

A full-viewport, transparent, pointer-following fluid cursor:

```svelte
<script lang="ts">
  import { Fluid } from 'svelte-fluid';
</script>

<div class="splash-cursor" aria-hidden="true">
  <Fluid transparent pointerTarget="window" splatOnHover bloom={false} sunrays={false}
    densityDissipation={2} velocityDissipation={2} pressure={0.1} curl={3} splatRadius={0.25} />
</div>

<style>
  .splash-cursor { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }
</style>
```

Or `npx shadcn-svelte@latest add https://svelte-fluid.dev/r/splash-cursor.json`
(the registry version renders nothing when `prefers-reduced-motion: reduce` is set).
See the [recipe](https://svelte-fluid.dev/docs/recipes/splash-cursor).

## Browser compatibility

- Runs on any browser with **WebGL2**, or **WebGL1** with half-float textures.
  Without WebGL at all, or without a renderable half-float format, the engine
  does not start and `<Fluid />` shows its fallback.
- Use `lazy={true}` on pages with many instances.
- **Linear filtering fallback:** when linear filtering for float textures is
  unavailable, the engine turns off shading, bloom, sunrays and glass, and clamps
  `dyeResolution` to 512 or less.

Automated WebGL2 browser tests run on Chromium; Firefox and WebKit are supported
through standard WebGL2/WebGL1 feature detection and graceful fallbacks.

## Components

Fifteen components: six fluid components (`Fluid`, `FluidBackground`, `FluidReveal`, `FluidDistortion`,
`FluidStick`, `FluidText`; see [Props](#props)), two liquid-glass / capillary button components
(`<FluidButton />` and `<MetaballButton />`), and seven interface primitives.
The buttons and primitives are real native elements (button, link, radio group, file input,
switch, `div`, heading text) with a decorative WebGL2 surface. They share one WebGL2 context
per page, so they do not hit the browser's context cap. Without WebGL2 each
falls back to a plain, fully styled native control. All honour
`prefers-reduced-motion` and keep native keyboard, touch and pen behaviour.
Full props, live examples and contrast notes: [docs/components](https://svelte-fluid.dev/docs/components).

| Component | Job | Minimal example |
| --- | --- | --- |
| `FluidButton` | Native button or link with live fluid + Liquid Glass bezel refraction | `<FluidButton variant="primary" onclick={save}>Save</FluidButton>` |
| `MetaballButton` | Native button or link backed by a Rayleigh–Lamb capillary metaball droplet | `<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Droplet</MetaballButton>` |
| `InkPaper` | Paper that takes watercolour from strokes | `<InkPaper style="height: 240px"><h3>Notes</h3></InkPaper>` |
| `LiquidButton` | Deprecated legacy button with a lit height-field surface (prefer `FluidButton`) | `<LiquidButton onclick={save}>Save</LiquidButton>` |
| `LiquidSegmented` | Single-choice radio group on a liquid lens; `onchange(value)` fires on selection | `<LiquidSegmented name="r" legend="Range" options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} bind:value />` |
| `LiquidDropZone` | File picker and drop target | `<LiquidDropZone accept="image/*" onfiles={(files) => upload(files)} />` |
| `LiquidCaustics` | Caustic light over live content | `<LiquidCaustics tone="dark"><p>Content</p></LiquidCaustics>` |
| `LiquidToggle` | Native checkbox switch with a sliding liquid lens | `<LiquidToggle bind:checked={on}>Notifications</LiquidToggle>` |
| `EnamelText` | Display heading in glazed enamel that gives under a press | `<h2><EnamelText text="Harbour" /></h2>` |

```svelte
<script>
  import { FluidButton, MetaballButton, LiquidToggle, EnamelText } from 'svelte-fluid';
  let on = $state(false);
</script>

<FluidButton variant="primary" onclick={() => console.log('saved')}>Save</FluidButton>
<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Droplet</MetaballButton>
<LiquidToggle bind:checked={on}>Notifications</LiquidToggle>
<h2><EnamelText text="Harbour" /></h2>
```

## Props

All props are optional. This table is a curated subset of the full
`FluidConfig` reference; see [`/docs/configuration`](https://svelte-fluid.dev/docs/configuration)
for every field. Wrapper props such as `distortionPower`, `distortionField`,
`revealSensitivity`, `revealCoverImageUrl` and `stickyStrength` are documented on
[`/docs/components`](https://svelte-fluid.dev/docs/components).
Older wrapper prop names still work as `@deprecated` aliases and are removed in 2.0.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `width` | `number` | — | CSS px. Omit to fill parent. |
| `height` | `number` | — | CSS px. Omit to fill parent. |
| `maxPixelRatio` | `number \| null` | `null` | native DPR; pass a number (e.g. `2`) to cap physical DPR |
| `seed` | `number` | random | 32-bit uint; deterministic initial splats |
| `simResolution` | `number` | `128` | velocity grid; rebuilds render targets |
| `dyeResolution` | `number` | `1024` | dye grid; rebuilds render targets |
| `densityDissipation` | `number` | `1` | hot; **steady-state** value |
| `initialDensityDissipation` | `number` | (= `densityDissipation`) | hot; ramp start (see [burn-in pattern](#burn-in-density-dissipation)) |
| `initialDensityDissipationDuration` | `number` | `0` | seconds; duration of the linear ramp |
| `velocityDissipation` | `number` | `0.2` | hot |
| `pressure` | `number` | `0.8` | hot |
| `pressureIterations` | `number` | `20` | hot |
| `autoPerformance` | `boolean` | `false` | hot; sustained-load quality governor |
| `autoPerformanceTargetFrameMs` | `number` | `1000 / 60` | hot; live-frame budget for the governor |
| `curl` | `number` | `30` | vorticity confinement; hot |
| `splatRadius` | `number` | `0.25` | hot |
| `splatForce` | `number` | `6000` | hot |
| `shading` | `boolean` | `true` | recompiles shader; diffuse from independent deposited thickness, not RGB |
| `specular` | `number` | `0` | opt-in 0–1 Fresnel highlight; recompile only when crossing 0 |
| `refraction` | `number` | `0` | opt-in 0–1; refracts the distortion image or glass scene; recompile only when crossing 0 |
| `colorful` | `boolean` | `true` | hot; rotate pointer/touch splat colors over time |
| `colorUpdateSpeed` | `number` | `10` | hot; pointer/touch color rotation rate |
| `maxFps` | `number \| null` | `0` | hot, opt-in; maximum presented frames/sec (e.g. `60` on 120 Hz displays); simulation still runs every RAF; `0`/`null` presents every frame |
| `paused` | `boolean` | `false` | hot |
| `backColor` | `{r,g,b}` | `{0,0,0}` | 0–255 RGB; hot |
| `transparent` | `boolean` | `false` | hot |
| `clipBackColor` | `boolean` | `false` | hot; with `transparent` + `containerShape`, keeps `backColor` strictly inside the container mask while the exterior stays transparent |
| `minContrast` | `number` | `0` | WCAG contrast floor vs `contrastColor`; hot (on/off recompiles shader) |
| `contrastColor` | `{r,g,b} \| null` | `null` | 0–255 reference colour; no reference, no correction; hot |
| `bloom` | `boolean` | `true` | recompiles shader |
| `bloomIterations` | `number` | `8` | rebuilds render targets |
| `bloomResolution` | `number` | `256` | rebuilds render targets |
| `bloomIntensity` | `number` | `0.8` | hot |
| `bloomThreshold` | `number` | `0.6` | hot |
| `bloomSoftKnee` | `number` | `0.7` | hot |
| `sunrays` | `boolean` | `true` | recompiles shader |
| `sunraysResolution` | `number` | `196` | rebuilds render targets |
| `sunraysWeight` | `number` | `1` | hot |
| `initialSplatCount` | `number` | — | exact count for the first frame |
| `initialSplatCountMin` | `number` | `5` | min of random range |
| `initialSplatCountMax` | `number` | `25` | max of random range |
| `autoSplatRate` | `number` | `0` | automatic burst rate in splats/sec; 0 = disabled |
| `autoSplatCount` | `number` | `1` | number of splats emitted each burst |
| `autoSplatColor` | `{r,g,b}` | `null` | fixed color for automatic splats; null = fresh random color per splat |
| `autoSplatVelocityX` | `number` | `0` | x velocity for automatic splats; ignored when `autoSplatSwirl` is nonzero |
| `autoSplatVelocityY` | `number` | `0` | y velocity for automatic splats; negative moves downward in DOM space |
| `autoSplatCenterY` | `number` | `0.5` | vertical center of the spawn band: 0 = bottom, 0.5 = center, 1 = top |
| `autoSplatEvenX` | `boolean` | `false` | within each burst, use equal x positions instead of random x positions |
| `autoSplatSwirl` | `number` | `0` | orbital velocity around the container/canvas center; positive = CCW |
| `autoSplatBandHeight` | `number` | `0.1` | height of the spawn band; 0 = single line, 0.1 = ±5%, 2.0 = full canvas |
| `pointerInput` | `boolean` | `true` | hot; toggles Pointer Events listeners; canvas gets `touch-action: none` only while input is on and target is `canvas` |
| `splatOnHover` | `boolean` | `false` | hot; splat on mouse/pen move without press (never touch) |
| `containerShape` | `ContainerShape` | `null` | confine fluid to a shape; see [Container shapes](#container-shapes) |
| `glass` | `boolean` | `false` | glass post-processing; requires `containerShape`; see [Glass effect](#glass-effect) |
| `glassThickness` | `number` | `0.04` | glass wall width in UV units (rim model only) |
| `glassRefraction` | `number` | `0.4` | refraction strength 0–1; mapped to IOR 1.0–2.0 |
| `glassReflectivity` | `number` | `0.12` | specular intensity (Fresnel F0) 0–1 |
| `glassChromatic` | `number` | `0.15` | chromatic aberration strength 0–1 |
| `presetSplats` | `PresetSplat[]` | — | construct-only; declarative initial scene (see [Presets](#presets)) |
| `lazy` | `boolean \| 'once'` | `false` | construct-only; defer engine creation until viewport entry (`true` tears down offscreen; `'once'` stays mounted and auto-pauses) |
| `preferSharedContext` | `boolean` | `false` | construct-only; opt directly into the shared WebGL2 host context instead of claiming a dedicated slot |
| `autoPause` | `boolean` | `true` | pause when not visible (IntersectionObserver + visibilitychange) |

The component also forwards any standard `<canvas>` attributes
(`class`, `style`, `aria-label`, …) onto the underlying canvas via
`...rest`.

## Presets

Fourteen preset components:

| Component | Look |
| --- | --- |
| `<LavaLamp />` | Warm buoyant blobs rising in a glass vessel |
| `<Plasma />` | A visual fluid preset of full-spectrum jets churning at the center |
| `<InkInWater />` | Ink droplets sinking through dark water |
| `<FrozenSwirl />` | A single icy whirlpool that spins out and freezes in place |
| `<Aurora />` | Green and magenta ribbons, like northern lights |
| `<Toroidal />` | Full-spectrum flow circulating in a ring |
| `<CircularFluid />` | Fluid swirling inside a circular container |
| `<FrameFluid />` | Fluid circulating around a rectangular cutout |
| `<AnnularFluid />` | A ring-vortex orbiting between two concentric circles |
| `<SvgPathFluid />` | Fluid confined to an ampersand glyph (text container shape) |
| `<GasFlare />` | A hot buoyant jet rising from a flare-stack nozzle |
| `<Venturi />` | Flow accelerating through a pinched throat |
| `<Karman />` | Flow past a cylinder, evoking a von Kármán vortex street |
| `<TeslaValve />` | A pulsed hot jet through a Tesla-valve channel |

```svelte
<script lang="ts">
  import { LavaLamp, Plasma, Toroidal } from 'svelte-fluid';
</script>

<div style="height: 100vh">
  <LavaLamp />
</div>

<div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:16px">
  <Plasma />
  <Toroidal />
</div>
```

Each preset forwards a small common set of props: `width`, `height`,
`class`, `style`, `seed`, `lazy`, `maxPixelRatio`, `maxFps`, `splatOnHover`, `aria-label`,
`backColor`, and `transparent` (shaped vessels automatically clip `backColor` to the interior
when transparent). Flow-scene presets also expose `pointerInput`, and some shape
presets expose small shape-specific knobs such as corner radii. The main
physics recipe is intentionally fixed. They all re-expose the imperative
`handle` so you can still call `splat()` / `randomSplats()` from outside via
`bind:this`.

### Building your own preset

A preset is a tiny wrapper around `<Fluid />` that pins config and
optionally passes a `presetSplats` array. The engine consumes
`presetSplats` once at construction (right after the random initial
splats), so the opening scene is fully deterministic and reproducible
across resizes.

```svelte
<script lang="ts">
  import { Fluid, type PresetSplat, type FluidHandle } from 'svelte-fluid';

  const SPLATS: PresetSplat[] = [
    { x: 0.5, y: 0.1, dx: 0, dy: 800, color: { r: 1.6, g: 0.4, b: 0.1 } }
  ];

  let inner = $state<{ handle: FluidHandle } | undefined>();
  export const handle: FluidHandle = {
    splat: (x, y, dx, dy, c) => inner?.handle.splat(x, y, dx, dy, c),
    randomSplats: (n) => inner?.handle.randomSplats(n),
    pause: () => inner?.handle.pause(),
    resume: () => inner?.handle.resume(),
    get isPaused() { return inner?.handle.isPaused ?? true; },
    getPerformanceState: () => {
      if (!inner) throw new Error('Preset is not mounted');
      return inner.handle.getPerformanceState();
    }
  };
</script>

<Fluid
  bind:this={inner}
  curl={50}
  densityDissipation={0}
  initialSplatCount={0}
  presetSplats={SPLATS}
/>
```

Note: `presetSplats` is **construct-only** — like `seed`, changes after
mount are ignored (construct-only). To paint a new scene, remount the wrapper
with a Svelte `{#key sceneId}` block and a new seed, or call
`handle.splat()` imperatively. Changing the seed prop alone does not rebuild.

Splat coordinates are normalized: `x ∈ [0,1]` left-to-right and
`y ∈ [0,1]` **bottom-to-top**. Color components are in 0–1 range; values
above 1 are valid and read as HDR highlights through the bloom pass.

## Burn-in density dissipation

If you want a `densityDissipation: 0` "vivid persistent" look but the
opening splats are bright enough to overwhelm the canvas, use a
temporary high dissipation that decays to zero:

```svelte
<Fluid
  densityDissipation={0}
  initialDensityDissipation={1.5}
  initialDensityDissipationDuration={2}
  presetSplats={SPLATS}
/>
```

The engine linearly interpolates from `initialDensityDissipation` →
`densityDissipation` over `initialDensityDissipationDuration` seconds,
then holds at the steady-state value forever. This lets the overlapping
additive splats "burn in" — overbright pixels fade for the first couple
of seconds — before dissipation locks at zero so the remaining dye
persists indefinitely. The `LavaLamp` and `Plasma` presets
use this pattern.

The clock starts when the engine begins ticking (post-mount, post
first ResizeObserver fire), so the burn-in survives `setConfig`
updates.

## Container shapes

Confine the fluid to a geometric region with `containerShape`. The
simulation physically enforces the boundary — velocity is zeroed outside
and dye is masked after advection.

```svelte
<!-- Circle -->
<Fluid containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 }} />

<!-- Frame (fluid fills the border region around a rectangular cutout) -->
<Fluid containerShape={{ type: 'frame', cx: 0.5, cy: 0.5, halfW: 0.25, halfH: 0.25 }} />

<!-- Rounded rectangle -->
<Fluid containerShape={{ type: 'roundedRect', cx: 0.5, cy: 0.5, halfW: 0.35, halfH: 0.25, cornerRadius: 0.05 }} />

<!-- Annulus (ring between two circles) -->
<Fluid containerShape={{ type: 'annulus', cx: 0.5, cy: 0.5, innerRadius: 0.15, outerRadius: 0.4 }} />

<!-- SVG path -->
<Fluid containerShape={{ type: 'svgPath', d: 'M50 5 L61 40 L98 40 L68 62 L79 97 L50 75 L21 97 L32 62 L2 40 L39 40 Z' }} />

<!-- Text (fluid-filled letters) -->
<Fluid containerShape={{ type: 'svgPath', text: 'HELLO', font: 'bold 72px sans-serif' }} />
```

Coordinates are normalized: `cx`/`cy` in [0, 1] (left-to-right,
bottom-to-top). `radius` is normalized by canvas height. The `svgPath`
type rasterizes to a mask texture via `OffscreenCanvas` and supports
both SVG path data (`d`) and Canvas 2D text (`text`).

## Glass effect

Add a glass post-processing layer to any container shape with `glass`.
Circles get a hemisphere dome with Snell's law refraction; all other
shapes get rim refraction at the boundary.

```svelte
<!-- Glass orb with chromatic aberration -->
<Fluid
  containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.4 }}
  glass
  glassRefraction={0.6}
  glassChromatic={0.3}
/>

<!-- Subtle glass frame -->
<Fluid
  containerShape={{ type: 'frame', cx: 0.5, cy: 0.5, halfW: 0.3, halfH: 0.2 }}
  glass
  glassThickness={0.06}
  glassReflectivity={0.08}
/>
```

The specular highlight tracks the mouse cursor automatically. All
highlights are driven by the fluid brightness — no fluid, no highlights.

## FluidBackground composition

`FluidBackground` is a page or screen wrapper, not a local card widget.
Its fluid canvas is fixed to the viewport, and its slotted content sits
above the canvas with `pointer-events: none` so window-level pointer
input keeps feeding the simulation.

Keep elements inside the slot when they should carve holes in the fluid
via `exclude`. Add `pointer-events: auto` back to interactive children
such as nav bars, cards, and forms:

```svelte
<script lang="ts">
  import { FluidBackground } from 'svelte-fluid';
</script>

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
</style>
```

For a local bounded canvas, use `<Fluid />` with a parent size or fixed
`width` / `height` instead.

## Resize behavior

On resize, the engine keeps its WebGL context, programs, dye, and velocity in
place. Aspect changes resample the persistent fields; same-aspect changes only
resize canvas-sized presentation resources. Rendering uses the native device
pixel ratio by default; pass `maxPixelRatio={2}` to cap physical pixels on DPR 3+
screens.

## Multiple instances

Each engine owns its simulation state, render targets, masks, uniforms, and input state.
All live engines share one animation-frame scheduler.
The first eight WebGL2 engines each get their own WebGL context; later ones draw
through one shared WebGL2 context. WebGL1 and `requireHardwareAcceleration`
engines always get their own context. Browsers still cap simultaneous contexts,
including third-party WebGL.
The Svelte component owns DOM lifecycle, sizing, visibility, and accessible
fallback; it delegates rendering to the engine rather than issuing GL commands.

For dense pages, pass `lazy={true}` on each instance. The component defers
engine creation until the container approaches the viewport (50px observer
margin) and tears it down when it leaves that region, bounding live resources:

```svelte
<LavaLamp lazy />
<Plasma lazy />
```

Lazy re-entry can require shader recompilation; the 50px margin is a
lookahead, not a guarantee that startup completes before the canvas is visible.

## Programmatic engine

Not using the Svelte component? Import `FluidEngine` from `svelte-fluid/engine` — a standalone pure-TypeScript entry that never loads `.svelte` files (also re-exported from `svelte-fluid` for Svelte apps):

```ts
import { FluidEngine } from 'svelte-fluid/engine';

const canvas = document.querySelector('canvas')!;
canvas.width = canvas.clientWidth * devicePixelRatio;
canvas.height = canvas.clientHeight * devicePixelRatio;

const engine = new FluidEngine({
  canvas,
  config: { curl: 20, bloom: false, seed: 42 }
});

// later…
engine.splat(0.5, 0.5, 100, 0, { r: 1, g: 0.5, b: 0 });
engine.randomSplats(8);
engine.setConfig({ curl: 5 });
engine.dispose();
```

The public API is GL-type-neutral: no exported signature mentions a
`WebGL*` DOM type or an internal engine type. `isWebGLAvailable()` takes
`{ failIfMajorPerformanceCaveat?: boolean }`.

## Development

This project uses **bun**.

```sh
bun install
bun run dev      # demo playground at http://localhost:5173
bun run check    # svelte-check
bun run package  # produces dist/ with svelte-package
bun run build    # builds the SvelteKit demo site
```

## Contributing

See [CONTRIBUTING.md](https://github.com/tommyyzhao/svelte-fluid/blob/main/CONTRIBUTING.md) for local setup, architecture
rules, and common workflows. Please open an issue before starting large
changes.

## References

The core Eulerian Navier–Stokes solver follows the real-time GPU stable-fluids literature:

- Jos Stam. *Stable Fluids*. In Proceedings of SIGGRAPH. 1999.
- Jos Stam. *Real-Time Fluid Dynamics for Games*. Proceedings of the Game Developer Conference. 2003.
- Mark Harris. [*Fast Fluid Dynamics Simulation on the GPU*](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu). In *GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics* (Chapter 38). 2004.

The reveal and distortion effects were inspired by
[Ksenia Kondrashova's](https://codepen.io/ksenia-k) creative WebGL demos.
