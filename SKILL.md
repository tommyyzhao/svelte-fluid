---
name: svelte-fluid
description: Use when building WebGL fluid simulations, interactive fluid backgrounds, splash cursors, liquid-glass or metaball buttons, fluid text masks, image distortion, reveal masks, or flow scenes with svelte-fluid in Svelte 5, SvelteKit, or vanilla TypeScript.
---

# svelte-fluid — Agent Skill

> WebGL Navier–Stokes fluid simulation as a Svelte 5 component library.
> Multi-instance, resize-stable, deterministic seeding. MIT, zero runtime dependencies.

Package: `svelte-fluid` · Peer: `svelte ^5.0.0` · Site: https://svelte-fluid.dev · Repo: https://github.com/tommyyzhao/svelte-fluid

## Install & entrypoints

```sh
npm install svelte-fluid   # or: bun add svelte-fluid | pnpm add svelte-fluid
```

- `svelte-fluid` — all 15 Svelte 5 components, 15 presets, `FluidEngine`, `MetaballEngine`, `isWebGLAvailable`, and all public TypeScript types.
- `svelte-fluid/engine` — standalone framework-agnostic TypeScript entry (`FluidEngine`, `MetaballEngine`, types). Never imports `.svelte` files.
- `svelte-fluid/experimental` — cellular `LiquidEngine` and `createSteppedFluidEngine`.
- Local agent docs also ship inside the package at `node_modules/svelte-fluid/llms.txt` and `node_modules/svelte-fluid/SKILL.md`.

## Mental model (engine architecture)

- **Solver:** GPU Eulerian incompressible Navier–Stokes (Stam 1999/2003; Harris GPU Gems Ch. 38, 2004): advection → (viscosity) → divergence → Jacobi pressure → gradient subtract, dye advection, vorticity confinement (`curl`), optional shading/bloom/sunrays/glass/tone mapping.
- **WebGL context budget:** First 8 eligible `<Fluid>` canvases own dedicated contexts; later WebGL2 canvases share one host context + program cache with `FluidButton`, `MetaballButton`, and all 7 interface primitives. WebGL1 and `requireHardwareAcceleration` always own their context. Set `lazy` (`true` or `'once'`) on dense pages.
- **Resize & DPR:** Live dye, velocity, programs, and context survive layout resize. Native DPR by default; pass `maxPixelRatio={2}` to cap physical pixels, and `maxFps={60}` to cap presented FPS (Maximum PRESENTED frames per second; simulation still advances every animation frame).
- **SSR & resilience:** All WebGL work runs in `onMount` (SSR-safe). Without WebGL, `<Fluid>` renders `fallback` snippet → `poster` image → `backColor` + visually-hidden message; interface primitives fall back to plain styled native controls. `autoPause` defaults to `true`. `autoPerformance` is opt-in with `autoPerformanceTargetFrameMs` (default `1000/60`).
- **setConfig 4 buckets:** Hot scalars apply next frame; keyword toggles (`shading`, `bloom`, `sunrays`, `toneMapping`, `reveal`, `distortion`, `distortionField`) recompile display shader; resolution props rebuild only their owning FBOs; `seed`, `initialSplatCount*`, `presetSplats`, `advectionScheme`, and `requireHardwareAcceleration` are construct-only.
- **Coordinates & colour ranges:** Normalized `x` left→right, `y` **bottom→top**. `backColor`, `contrastColor`, `obstructionColor` are **0–255 RGB** objects `{ r, g, b }`. Splats, flow dye, reveal colours, and `autoSplatColor` are **0–1 linear/HDR** (`> 1` drives bloom). Never pass CSS strings or arrays for `RGB`.
- **Transparent shaped vessels:** Pair `transparent` + `containerShape` + `clipBackColor` to keep `backColor` strictly inside the container mask with a transparent exterior.

## Components (15)

- `<Fluid>` — Core component. Renders the WebGL fluid sim on a canvas; accepts all FluidConfig props.
- `<FluidBackground>` — Fixed full-viewport fluid behind page content, with DOM exclusion zones.
- `<FluidReveal>` — Uses the fluid as an opacity mask to reveal slotted content underneath.
- `<FluidDistortion>` — Fluid-driven image warping of a supplied src image; `distortionField` picks pressure (default), acceleration or velocity.
- `<FluidStick>` — Physics-level dye sticking to text/shape masks (e.g. a word).
- `<FluidText>` — Fluid confined inside text letterforms — wraps Fluid with an svgPath text-mode container and auto aspect-ratio via measureText().
- `<FluidButton>` — Native <button> or <a href> with a live fluid core behind refracting glass, on the shared WebGL2 host. Ten variants (glass, primary, secondary, frosted, paper, obsidian, prismatic, milk, neon, subtle), five shapes. Glass axes: glassAlpha (tint for legibility), frostiness (blur px), glassChromatic (chromatic aberration); fluid={false} keeps the glass with no WebGL for dense UIs. Prefer icon buttons (shape="circle", size="icon", aria-label) over text-only buttons.
- `<LiquidContainer>` — Generalized non-clickable Liquid Glass fluid-filled container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host. Same Snell-refracting bezel optics, variants, and zero-GPU hover-wake fluid interior as FluidButton, while keeping slotted links and controls natively interactive.
- `<MetaballButton>` — Native <button> or <a href> backed by a Rayleigh-Lamb capillary metaball droplet on the shared WebGL2 host (and standalone MetaballEngine). Four looks (glass, mercury, gel, fluid), four physical materials (mercury, water, jelly, honey), attract/repel cursor modes with Plateau-Rayleigh neck pinch-off recoil, magnetic momentum-driven pinched droplets with gradual mass loss and optional gravity, clamped label inertia, reduced-motion still state, and plain-button fallback without WebGL2.
- `<MetaballContainer>` — Generalized non-clickable Rayleigh-Lamb capillary metaball container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host — ideal for Liquid Glass navbars, floating docks, toolbars, and cards. Defaults to look="glass", shape="pill", deformContent={false}, pinchOff={false}, splatter={false}, backdropFrost={true}, pull={0.55}, bleed={28}.
- `<InkPaper>` — Interface primitive. A div whose background is paper taking watercolour strokes; children render above (`data-ink-resist` keeps a box dry, `data-ink-wick` blooms pigment on focus/hover). Props: paper, pigments, brush, seed.
- `<LiquidButton>` — Deprecated: use FluidButton for new code. Interface primitive. Native <button> with a lit liquid surface that ripples on press. Props: tone, plus every button attribute.
- `<LiquidSegmented>` — Interface primitive. Native radio group (fieldset/legend) whose selected option sits on a liquid lens. Props: options, bind:value, name, legend, tone, disabled, onchange, plus fieldset attributes.
- `<LiquidDropZone>` — Interface primitive. Native file picker (label + hidden input) and drop target with a meniscus along its edge. Props: accept, multiple, label, onfiles, announce, tone, disabled, name.
- `<LiquidCaustics>` — Interface primitive. Wrapper that lays caustic light over live content where the user acts; text stays crisp and 4.5:1. Props: tone, intensity.
- `<LiquidToggle>` — Interface primitive. Native checkbox role="switch" with a sliding height-field liquid lens. Props: bind:checked, onchange, tone, disabled; label as children.
- `<EnamelText>` — Interface primitive. Display text (a native <span>, place it inside your own <h2>) shaded as glazed enamel whose relief gives under a press; text stays selectable. Props: text, tone, color.

## Golden Svelte 5 recipes

### 1. Minimal fluid canvas

```svelte
<script lang="ts">
  import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
  <Fluid seed={42} initialSplatCount={16} curl={35} />
</div>
```

### 2. Interactive background with DOM exclusions

Wrap page content inside `<FluidBackground>`. Its canvas is `position: fixed; z-index: 0` and its slot wrapper has `pointer-events: none; z-index: 1`. Keep content surfaces transparent where fluid should show, restore `pointer-events: auto` on interactive controls, and remember `exclude` queries ONLY descendants inside the slot. Opaque full-page children hide it. Use `data-fluid-exclude-path` + `data-fluid-exclude-viewbox` for non-rectangular cutouts.

```svelte
<script lang="ts">
  import { FluidBackground } from 'svelte-fluid';
</script>

<FluidBackground exclude="[data-fluid-exclude]" style="color: white" minContrast={4.5}>
  <main style="min-height: 100vh; padding: 2rem; background: transparent">
    <h1>Moving colour, still content</h1>
    <a data-fluid-exclude href="/" style="pointer-events: auto">Home</a>
  </main>
</FluidBackground>
```

### 3. Liquid-glass buttons, metaball buttons, and interface primitives

Prefer `<FluidButton>` (or `<MetaballButton>`) over deprecated `<LiquidButton>`. Use `fluid={false}` on dense toolbars so only hero buttons run Navier–Stokes. Raise `glassAlpha` (0.3–0.5) for legible text on glass.

```svelte
<script lang="ts">
  import { FluidButton, MetaballButton, LiquidToggle, EnamelText } from 'svelte-fluid';
  let on = $state(false);
</script>

<FluidButton variant="primary" onclick={() => (on = !on)}>Save</FluidButton>
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg></FluidButton>
<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Droplet</MetaballButton>
<LiquidToggle bind:checked={on}>Notifications</LiquidToggle>
<h2><EnamelText text="Harbour" /></h2>
```

### 4. Image distortion and reveal

Give `<FluidDistortion>` an explicit size (or definite CSS parent height). `src` is required; `posterAlt` is the accessible name (there is no `alt` prop). `distortionField` defaults to `pressure` (`acceleration` or `velocity` optional). `distortion` is a boolean flag, not a strength — use `distortionPower` and `intensity`.

```svelte
<script lang="ts">
  import { FluidDistortion, FluidReveal } from 'svelte-fluid';
</script>

<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />
<FluidReveal revealSensitivity={1.5} autoAnimate>
  <img src="/hero.jpg" alt="Revealed artwork" style="width: 100%; height: 100%; object-fit: cover" />
</FluidReveal>
```

### 5. Imperative FluidHandle via `bind:this` (strict TypeScript)

`bind:this` binds `{ handle: FluidHandle }`, NOT a raw `FluidHandle`. Guard while unbound; use `onReady` for startup splats.

```svelte
<script lang="ts">
  import { Fluid, type FluidHandle } from 'svelte-fluid';
  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);
</script>

<div style="height: 320px">
  <Fluid bind:this={fluid} onReady={() => fluid?.handle.splat(0.5, 0.5, 100, 0, { r: 0.2, g: 0.5, b: 1 })} />
</div>
<button onclick={() => fluid?.handle.randomSplats(5)}>Splat</button>
```

### 6. Standalone engine without Svelte

```ts
import { FluidEngine } from 'svelte-fluid/engine';
const engine = new FluidEngine({ canvas, config: { curl: 25, seed: 42 } });
engine.splat(0.5, 0.5, 120, 0, { r: 0.3, g: 0.7, b: 1 });
engine.dispose();
```

## Presets (15 zero-config wrappers)

Presets accept ONLY narrow common props: `width?: number`, `height?: number` (CSS px), `class?`, `style?`, `seed?`, `lazy?`, `maxPixelRatio?`, `maxFps?`, `splatOnHover?`, `aria-label?`, `backColor?: RGB`, `transparent?: boolean` (shaped vessels clip `backColor` to the interior when `transparent` is set). Flow scenes also accept `pointerInput?`; `TeslaValve` adds `wallColor?`; `FrameFluid` adds `innerCornerRadius?` and `outerCornerRadius?`. Fork a raw `<Fluid>` recipe from `/docs/presets.md` for anything else.

- **FuzzyLiquid** (classic) — Macro-still pastel clouds with crisp, fractal lace micro-ruffles (zero viscosity, high curl, MacCormack + AgX) that cool gently and lock.
- **LavaLamp** (classic) — Warm buoyant blobs rising in a glass vessel.
- **Plasma** (classic) — A visual fluid preset of full-spectrum jets churning at the center.
- **InkInWater** (classic) — Ink droplets sinking through dark water.
- **FrozenSwirl** (classic) — A single icy whirlpool that spins out and freezes in place.
- **Aurora** (classic) — Green and magenta ribbons, like northern lights.
- **CircularFluid** (container) — Fluid swirling inside a circular container.
- **FrameFluid** (container) — Fluid circulating around a rectangular cutout.
- **AnnularFluid** (container) — A ring-vortex orbiting between two concentric circles.
- **SvgPathFluid** (container) — Fluid confined to an ampersand glyph (text container shape).
- **Toroidal** (container) — Full-spectrum flow circulating in a ring.
- **GasFlare** (flow) — A hot buoyant flame whose origin tracks your cursor.
- **Venturi** (flow) — Flow accelerating through a pinched throat.
- **Karman** (flow) — Flow past a cylinder, evoking a von Kármán vortex street.
- **TeslaValve** (flow) — A pulsed hot jet through a Tesla-valve channel.

```svelte
<script>
	import { LavaLamp } from 'svelte-fluid';
</script>

<LavaLamp />
```

## Critical gotchas

- **Wrapper attribute limits:** `FluidBackground`, `FluidReveal`, `FluidDistortion`, `FluidStick`, and `FluidText` do NOT accept `aria-label`, `aria-hidden`, `role`, `id`, or DOM events. Put extra attributes on an outer DOM element.
- **Numeric dimensions:** `width` and `height` are CSS pixel numbers (`width={640}`), never CSS strings. Omit them to fill a CSS-sized parent.
- **Reveal / distortion stacking:** Canvas sits ABOVE slotted children; children are visual content, not interactive controls.
- **Construct-only fields:** `seed`, `presetSplats`, `initialSplatCount*`, `advectionScheme`, and `requireHardwareAcceleration` ignore post-mount updates — remount with `{#key id}` to rebuild.
- **No GL types in public API:** `isWebGLAvailable({ failIfMajorPerformanceCaveat? })` and all exported signatures are GL-type-neutral.
- **Reduced motion:** All components honour `prefers-reduced-motion: reduce`; custom animation triggers should too.

## Deep Markdown references (fetch only the topic you need)

- [Components & own props](https://svelte-fluid.dev/docs/components.md) — every wrapper prop table and accessibility rule
- [Configuration (FluidConfig)](https://svelte-fluid.dev/docs/configuration.md) — all 90+ engine props, glass cover and `clipBackColor`
- [Container shapes & obstructions](https://svelte-fluid.dev/docs/shapes.md) — `ContainerShape`, `Obstruction`, `StickyMask`
- [Presets & forkable recipes](https://svelte-fluid.dev/docs/presets.md) — full `<Fluid>` code for all 15 presets
- [API, FlowConfig & physics](https://svelte-fluid.dev/docs/api.md) — `FluidHandle`, strict TS/JS, outlets, disturbance, tracers, thermal emission, Beer–Lambert absorption
- [Splash cursor recipe](https://svelte-fluid.dev/docs/recipes/splash-cursor.md)
- [Fluid background recipe](https://svelte-fluid.dev/docs/recipes/fluid-background.md)
- [Liquid glass & metaball buttons recipe](https://svelte-fluid.dev/docs/recipes/liquid-glass-buttons.md)
- [Image distortion & reveal recipe](https://svelte-fluid.dev/docs/recipes/image-distortion-reveal.md)
- [Complete single-file dump](https://svelte-fluid.dev/llms-full.txt) — every table and recipe concatenated
