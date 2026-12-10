# svelte-fluid — API Reference, FlowConfig & Structured Types

Canonical HTML: https://svelte-fluid.dev/docs/api · Index: https://svelte-fluid.dev/llms.txt · Skill: https://svelte-fluid.dev/SKILL.md

## Strict TypeScript and JavaScript integrations

Use `<script lang="ts">` with imported public types, or JSDoc in plain `<script>` under strict checkJs. Unannotated `let fluid;`, DOM refs and empty arrays become implicit any; object discriminants widen to string and viewBox arrays lose tuple length. Annotate at declaration, not by casting at the component call.

```svelte
<script lang="ts">
  import { Fluid, type FluidHandle, type FlowConfig, type ContainerShape, type FluidConfig } from 'svelte-fluid';
  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);
  let panel = $state<HTMLDivElement | undefined>(undefined);
  const panels: HTMLElement[] = [];
  const obstructions: NonNullable<FluidConfig['obstructions']> = [];
  const flow: FlowConfig = { mode: 'live' };
  const shape: ContainerShape = { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.4 };
</script>

<div bind:this={panel} style="height: 320px">
  <Fluid bind:this={fluid} {flow} {obstructions} containerShape={shape} />
</div>
<button onclick={() => fluid?.handle.randomSplats(3)}>Add colour</button>
```

JavaScript equivalents (inside a plain `<script>`):

```js
/** @type {{ handle: import('svelte-fluid').FluidHandle } | undefined} */
let fluid = $state(undefined);
/** @type {HTMLDivElement | undefined} */
let panel = $state(undefined);
/** @type {HTMLElement[]} */
const panels = [];
/** @type {NonNullable<import('svelte-fluid').FluidConfig['obstructions']>} */
const obstructions = [];
/** @type {import('svelte-fluid').FlowConfig} */
const flow = { mode: 'live' };
/** @type {import('svelte-fluid').ContainerShape} */
const shape = { type: 'svgPath', text: 'A', font: 'bold 96px sans-serif' };
```

Prefer built-in `lazy` / `autoPause` to custom visibility observers. If measuring DOM yourself, guard undefined refs and do browser-only work in onMount; return observer/listener cleanup. For reactive typed arrays use `$state<Obstruction[]>([])` or `$state<NonNullable<FluidConfig['obstructions']>>([])`. `Obstruction` and the other named public types used in the examples are exported from both `svelte-fluid` and `svelte-fluid/engine`.

## Imperative API (FluidHandle via bind:this)

`bind:this` binds the component exports object `{ handle: FluidHandle }`, NOT a FluidHandle itself and NOT a legacy Svelte class instance. All six fluid components export `handle`. Guard the component ref while unbound, before mount and during teardown. Calls before the inner engine exists silently no-op; use `onReady` for startup injections (fires again after lazy reconstruction).

```svelte
<script lang="ts">
  import { Fluid, type FluidHandle } from 'svelte-fluid';
  let fluid = $state<{ handle: FluidHandle } | undefined>(undefined);
</script>

<div style="height: 320px">
  <Fluid bind:this={fluid} onReady={() => fluid?.handle.splat(0.5, 0.5, 100, 0, { r: 0.2, g: 0.5, b: 1 })} />
</div>
<button onclick={() => fluid?.handle.pause()}>Pause</button>
<button onclick={() => fluid?.handle.resume()}>Resume</button>
```

FluidHandle methods: `splat(x: number, y: number, dx: number, dy: number, color: RGB): void`, `randomSplats(count: number): void`, `pause(): void`, `resume(): void`, readonly `isPaused: boolean`, `getPerformanceState(): PerformanceState`. No handle setter or `bind:handle`. `getPerformanceState()` is pull-based; `isPaused` is not a Svelte reactive store. dx/dy are raw velocity, not multiplied by splatForce.

Input limits: non-finite `splat()` arguments are ignored (one-time warning); `randomSplats(n)` backlog caps at 64 (16 consumed per frame), non-finite/negative `n` ignored; `initialSplatCount*` clamp 0–64, `autoSplatCount` 0–16; non-finite top-level numeric config values are ignored (previous value kept).

## Structured values (nested config types)

Coordinates are normalized x left→right, y bottom→top; DOM y must be flipped once. `backColor`, `contrastColor`, `obstructionColor` use RGB 0–255; splats, flow dye, reveal colours and autoSplatColor use 0–1 linear/HDR. `autoSplatColor` receives an engine 10× multiplier. RGB is an object, not a CSS colour string or array.

### RGB

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `r` **required** | `number` |  |
| `g` **required** | `number` |  |
| `b` **required** | `number` |  |

### Vec2

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `x` **required** | `number` |  |
| `y` **required** | `number` |  |

### PresetSplat

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `x` **required** | `number` |  |
| `y` **required** | `number` |  |
| `dx` **required** | `number` |  |
| `dy` **required** | `number` |  |
| `color` **required** | `RGB` |  |

### FlowConfig

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `walls` | `'free-slip' \| 'no-slip'` | Viscous wall stencil. Default free-slip; no-slip needs nonzero viscosity. |
| `mode` | `FlowMode` |  |
| `boundary` | `FlowBoundary` |  |
| `sources` | `ReadonlyArray<FlowSource>` |  |
| `outlets` | `ReadonlyArray<FlowOutlet>` |  |
| `scalarFields` | `ReadonlyArray<FlowScalarField>` |  |
| `forces` | `ReadonlyArray<FlowForce>` |  |
| `prescribed` | `PrescribedFlowField` |  |
| `visualization` | `FlowVisualization` |  |
| `tracers` | `{ /** Injection segments in UV; particles are emitted uniformly along each segment. */ sources: ReadonlyArray<{ from: Vec2; to: Vec2; species: 0 \| 1 \| 2 }>; /** Ring capacity (particles). Default 262144. Presence/capacity rebuild tracer fields. */ capacity?: number; /** Emission rate, particles per second of simulation time, shared across sources. Default 2048. */ rate?: number; /** Splat Gaussian sigma in dye texels (minimum 0.25, maximum 4/3). Default 0.75. */ sigma?: number; }` | Passive streak visualization only, not concentration. Requires visualization.absorption. |

### FlowBoundary

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `left` | `FlowBoundaryKind` |  |
| `right` | `FlowBoundaryKind` |  |
| `top` | `FlowBoundaryKind` |  |
| `bottom` | `FlowBoundaryKind` |  |

### FlowOutlet

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `edge` **required** | `'left' \| 'right' \| 'top' \| 'bottom'` |  |
| `from` | `number` | Normalized interval along the outlet edge. Defaults to 0. |
| `to` | `number` | Normalized interval along the outlet edge. Defaults to 1. |
| `width` | `number` | Edge-zone width in UV units. Default 0.035. |
| `clearDye` | `number` | Multiplier applied to dye in the outlet zone. Default 0. |
| `clearVelocity` | `boolean` | Whether to damp velocity in the outlet zone. Default false. |
| `velocity` | `'damp' \| 'relax'` | How `clearVelocity` treats velocity in the outlet zone. 'damp' (default): multiply by a fixed factor (legacy; removes flux). 'relax': relax the normal component toward its per-section fluid mean and damp the tangential component, preserving flux through the outlet. |
| `relaxRate` | `number` | Relaxation rate for `velocity: 'relax'`, per second. Default 10. |
| `clearScalars` | `boolean` | Whether to damp scalar fields in the outlet zone. Default true. |

### FlowScalarField

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `name` **required** | `FlowScalarName` |  |
| `diffusivity` | `number` | Dimensionless thermal diffusion, using the viscosity resolution convention. Omitted = off; explicit 0 preallocates the optional solve for allocation-free hot updates. |
| `diffusionIterations` | `number` | Positive integer Jacobi iterations for conduction. Default 40. Check convergence for your grid/dt. |
| `wall` | `'insulated' \| 'isothermal'` | Thermal wall condition, including closed canvas edges. Default insulated; open edges have zero diffusive flux. |
| `radiativeCooling` | `number` | Net optically thin radiative heat loss at inlet temperature, per second. Default 0. |
| `temperatureRatio` | `number` | Inlet/ambient absolute temperature ratio (at least 1.01 for float precision). Default 6. |
| `dissipation` | `number` | Scalar dissipation. Defaults to `densityDissipation` semantics. |
| `advection` | `FlowAdvection` | `low-dissipation` reduces explicit scalar dissipation; it is not MacCormack/BFECC advection. Default `standard`. |
| `color` | `RGB` | Display color used by scalar visualization transfer functions. |
| `range` | `[number, number]` | Input range mapped into visualization. Default `[0, 1]`. |

### FlowGridField

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `width` **required** | `number` |  |
| `height` **required** | `number` |  |
| `data` **required** | `ArrayLike<number>` | Row-major values. Velocity grids use x/y pairs; scalar grids use one value per cell. |
| `scale` | `number` | Decode scale for normalized texture uploads. Default 1. |
| `version` | `number \| string` | Optional immutable-data revision. Increment or replace it when reusing the same `data` object with changed values so `setConfig()` knows to re-upload. |

### FlowPulse

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `period` **required** | `number` | Solver seconds per pulse. Finite, > 0. |
| `floor` | `number` | Gain between pulses, 0-1. Default 0. Peak gain is always 1. |
| `sharpness` | `number` | Raised-cosine exponent; larger = narrower pulse. Finite, >= 1. Default 12. |

### FlowDyeCycle

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `colors` **required** | `ReadonlyArray<RGB>` | At least two finite, non-negative colours. |
| `period` **required** | `number` | Solver seconds per full cycle. Finite, > 0. |

### FlowVisualization

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `emission` | `{ scalar: FlowScalarName; intensity: number; excitation: number }` | Linear-light salt emission from temperature; replaces dye display/field overlay and feeds bloom. Opt-in. |
| `absorption` | `{ absorbance: [RGB, RGB, RGB]; backlight?: RGB }` | Beer–Lambert transmission: dye RGB becomes three species concentrations. `absorbance[s]` is species s's RGB optical depth per unit concentration. `backlight` is linear RGB radiance (default white). All values finite, nonnegative. Encodes linear transmission to sRGB once; ignores bloom, sunrays, shading, specular and tone mapping. Mutually exclusive with emission; reveal/distortion take precedence. Turning it on or off recompiles the display shader and reallocates concentration targets; coefficient values are hot-updatable. MacCormack also corrects concentration RGB. |
| `colorBy` | `FlowVisualizationField` |  |
| `scalar` | `FlowScalarName` |  |
| `glowBy` | `'speed' \| 'scalar' \| 'none'` | Add a small display-only glow from either speed or the selected scalar. |
| `transfer` | `FlowTransfer` | Color transfer function. `cfd` maps low→high as blue→cyan→green→yellow→red for velocity/pressure plots. |
| `range` | `[number, number]` | Optional raw field range mapped to the selected transfer function before `scale` is applied. |
| `scale` | `number` |  |

### Obstruction

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `d` | `string` | SVG path data string (path mode). Takes precedence over `text`. |
| `text` | `string` | Text to rasterize as the obstruction (text mode). |
| `font` | `string` | CSS font string for text mode. Default `'bold 72px sans-serif'`. |
| `viewBox` | `[number, number, number, number]` | viewBox for path mode. Default `[0, 0, 100, 100]`. |
| `fillRule` | `'nonzero' \| 'evenodd'` | Fill rule for path mode. Default `'nonzero'`. |
| `offset` | `{ x: number; y: number }` | UV-space translation applied after the base fit transform. Default `{ x: 0, y: 0 }`. |
| `scale` | `number` | Multiplier on the base fit scale. Default 1. |
| `fit` | `'contain' \| 'fill'` | How the `viewBox` maps onto the (non-square) canvas. Default `'contain'`. - `'contain'`: uniform-fit + center — shape-accurate, but letterboxes into the canvas's narrower axis, leaving open margins. Best for discrete obstacles placed via `offset`/`scale`. - `'fill'`: stretch each axis independently to fill the whole canvas at any aspect (no margins). Best for canvas-spanning geometry like a maze or a nozzle channel, where the fluid must be confined edge-to-edge and injection coordinates must line up regardless of the card's shape. Path mode only; text mode always centers. |

### StickyMask

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `d` | `string` | SVG path data string. |
| `text` | `string` | Text to rasterize as the mask. `d` takes precedence if both are supplied. |
| `font` | `string` | CSS font string for text mode. Default `'bold 72px sans-serif'`. |
| `viewBox` | `[number, number, number, number]` | viewBox for path mode. Default `[0, 0, 100, 100]`. |
| `fillRule` | `'nonzero' \| 'evenodd'` | Fill rule for path mode. Default `'nonzero'`. |
| `maskResolution` | `number` | Rasterization resolution (longest dimension). Default 512. |
| `blur` | `number` | Blur radius in mask pixels. Softens edges for smoother physics. Default 0. |
| `padding` | `number` | How much of the mask texture the text fills (text mode only). 0.9 = text fills 90% of the texture (default). Use smaller values when combining with a container shape (e.g. 0.5 to fit inside a circle with radius 0.45). Ignored in path mode. Default 0.9. |

### FluidButtonFilter

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `blur` | `number` | Internal fluid Gaussian blur in px (e.g. 6 for frosted liquid glass). |
| `saturate` | `number` | Fluid color saturation multiplier (e.g. 0.3 for washed-out secondary buttons). |
| `brightness` | `number` | Fluid brightness multiplier (1 = neutral). |
| `contrast` | `number` | Fluid contrast multiplier (1 = neutral). |
| `opacity` | `number` | Fluid layer opacity 0–1. |
| `backdropBlur` | `number` | CSS backdrop-filter blur in px behind the translucent glass shell. |
| `hueRotate` | `number` | Hue rotation in degrees. |

### InkBrush

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `size` | `number` | Brush radius in CSS px at full pressure. Default 23; clamped to 2–120. |
| `water` | `number` | Water per dab relative to the default load. Default 1; clamped to 0.1–3. |
| `pigment` | `number \| null` | Index into `pigments` for every stroke, or `null` (default) to pick up the next pigment after each pause. |

### LiquidSegmentedOption

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `value` **required** | `string` | Value written to `bind:value` and passed to `onchange` when selected. Unique within the group. |
| `label` **required** | `string` | Visible text of the segment, also its accessible name. |

### MetaballRect

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `x` **required** | `number` |  |
| `y` **required** | `number` |  |
| `width` **required** | `number` |  |
| `height` **required** | `number` |  |

### MetaballLabelTransform

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `tx` **required** | `number` | Horizontal translation in CSS px (clamped). |
| `ty` **required** | `number` | Vertical translation in CSS px (clamped, DOM y-down). |
| `sx` **required** | `number` | Subtle horizontal squash/stretch scale factor near 1. |
| `sy` **required** | `number` | Subtle vertical squash/stretch scale factor near 1. |

### MetaballConfig

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `material` | `MetaballMaterial` | Physical capillary material preset. Default `'water'`. |
| `look` | `MetaballLook` | Optical surface appearance. Default `'glass'`. |
| `cursorMode` | `MetaballCursorMode` | Whether the pointer pulls a liquid tether (`'attract'`) or indents the rim (`'repel'`). Default `'attract'`. |
| `shape` | `MetaballShape` | Rest droplet shape. Default `'pill'`. |
| `tone` | `MetaballTone` | Page tone for rim speculars and contact shadow. Default `'light'`. |
| `pinchOff` | `boolean` | Enable Plateau-Rayleigh neck pinch-off and recoil when pulling past breakup. Default `true`. |
| `splatter` | `boolean` | Enable material-aware rim splatter when the cursor slashes across the button faster than `pinchSpeedThreshold` (requires `pinchOff: true`). Water and mercury shed fine micro-droplets; jelly wobbles elastically; honey resists atomization. Default `true`. |
| `pinchSpeedThreshold` | `number` | Pointer speed boundary (CSS px/s) separating slow, deliberate meniscus draws (which grow a full pinched bead + neck satellites) from high-speed slashes (which skip big-bead pinch-off and shed rim splatter instead). Default `520`. |
| `gravity` | `boolean \| number \| Vec2` | Gravitational acceleration on pinched-off droplets competing with cursor magnetic attraction. `false` / `0` disables gravity (default); `true` applies smooth downward gravity (~0.19g at 96 CSS PPI for legible arcing falls); a finite number scales downward gravity; `{ x, y }` supplies a custom DOM-coordinate acceleration vector in CSS px/s² (`y > 0` is down). |
| `escapeBounds` | `boolean` | Render pinched-off droplets in a lightweight floating viewport canvas so they stay visible across component boundaries, `overflow: hidden` ancestors, and full-screen gravity arcs. Default `true`. |
| `accent` | `RGB` | Optional RGB tint (0–1 linear) for `'gel'` body absorption and `'glass'`/`'fluid'` rim sheen. |
| `rect` | `MetaballRect` | Button rest bounding box inside the bleed canvas (DOM CSS px). |
| `radius` | `number` | Explicit corner radius in CSS px; omit to derive from `shape` and `rect`. |
| `stiffness` | `number` | Frequency multiplier on the material's natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. |
| `damping` | `number` | Multiplier on viscous mode damping (0.25–3.0). Default `1`. |
| `pull` | `number` | Multiplier on pointer attraction/repulsion strength (0–2.0). Default `1`. |
| `bleed` | `number` | Canvas bleed margin around the button in CSS px. Default `56`. |
| `focus` | `boolean` | Render a focus ring that follows the deforming SDF contour. Default `false`. |
| `reducedMotion` | `boolean` | Settled still state: no capillary ripples, tether stretch, or label inertia. Default `false`. |

### Discriminated shapes, sources and forces

`ContextProbeAttributes` (from `gl-support`) is the parameter type of `isWebGLAvailable()`. Optional fields use `?`. Required discriminants and fields must match a single variant. `ContainerShape.svgPath` needs `d` or `text`; `StickyMask` and `Obstruction` also use path/text, not an image URL. `fit` exists on Obstruction, NOT ContainerShape or StickyMask. `viewBox` is a four-number tuple, not a string.

- `ToneMapping`: `'neutral' | 'agx' | 'none'`

- `PointerMode`: `'splat' | 'stir' | 'hybrid'`

- `DissipationCurve`: `'linear' | 'easeOut' | 'exp' | 'step'`

- `InitialSplatDistribution`: `'random' | 'stratified'`

- `DyeAdvection`: `'semilagrangian' | 'maccormack'`

- `RevealCoverFit`: `'cover' | 'contain' | 'tile'`

- `LiquidTone`: `'light' | 'dark' | 'auto'`

- `FluidButtonVariant`: `| 'glass' | 'primary' | 'secondary' | 'frosted' | 'paper' | 'obsidian' | 'prismatic' | 'milk' | 'neon' | 'subtle'`

- `FluidButtonShape`: `'pill' | 'squircle' | 'rounded' | 'square' | 'circle'`

- `FluidButtonSize`: `'xs' | 'sm' | 'md' | 'lg' | 'icon'`

- `FluidButtonMotion`: `'hover' | 'ambient' | 'energetic' | 'still'`

- `FluidButtonPalette`: `| 'auto' | 'amber' | 'copper' | 'ocean' | 'aurora' | 'sunset' | 'monochrome' | 'prismatic'`

- `MetaballMaterial`: `'mercury' | 'water' | 'jelly' | 'honey'`

- `MetaballLook`: `'glass' | 'mercury' | 'gel' | 'fluid'`

- `MetaballCursorMode`: `'attract' | 'repel'`

- `MetaballShape`: `'pill' | 'circle' | 'squircle' | 'rounded'`

- `MetaballTone`: `'light' | 'dark'`

- `MetaballButtonSize`: `'sm' | 'md' | 'lg'`

- `FlowMode`: `'live' | 'prescribed' | 'hybrid'`

- `FlowBoundaryKind`: `'wall' | 'open'`

- `FlowSourceKind`: `'point' | 'line' | 'rect'`

- `FlowProfile`: `'uniform' | 'parabolic'`

- `FlowScalarName`: `'temperature' | 'ink' | string`

- `FlowAdvection`: `'standard' | 'low-dissipation'`

- `FlowVisualizationField`: `'dye' | 'speed' | 'pressure' | 'temperature' | 'scalar'`

- `FlowTransfer`: `'fire' | 'water' | 'ink' | 'viridis' | 'cfd'`

- `ContainerShape`: `| { type: 'circle'; cx: number; cy: number; radius: number } | { type: 'frame'; cx: number; cy: number; halfW: number; halfH: number; innerCornerRadius?: number; outerHalfW?: number; outerHalfH?: number; outerCornerRadius?: number; } | { type: 'roundedRect'; cx: number; cy: number; halfW: number; halfH: number; cornerRadius: number; } | { type: 'annulus'; cx: number; cy: number; innerRadius: number; outerRadius: number; } | { type: 'svgPath'; d?: string; text?: string; font?: string; viewBox?: [number, number, number, number]; fillRule?: 'nonzero' | 'evenodd'; maskResolution?: number; }`

- `FlowSource`: `| (FlowSourceBase & { kind: 'point'; x: number; y: number }) | (FlowSourceBase & { kind: 'line'; from: Vec2; to: Vec2; thickness?: number; }) | (FlowSourceBase & { kind: 'rect'; x: number; y: number; width: number; height: number; })`

- `FlowForce`: `| { kind: 'disturbance'; acceleration: number; region?: { x: number; y: number; width: number; height: number }; correlationTime: number; scale: number; seed?: number; } | { kind: 'gravity'; vector: Vec2 } | { kind: 'pressureGradient'; vector: Vec2 } | { kind: 'buoyancy'; scalar: FlowScalarName; direction?: Vec2; strength: number; ambient?: number; }`

- `PrescribedFlowField`: `{ kind: 'grid'; velocity?: FlowGridField; scalars?: Partial<Record<FlowScalarName, FlowGridField>>; }`

- `PresetBaseProps`: `Pick< FluidProps, | 'width' | 'height' | 'maxPixelRatio' | 'maxFps' | 'class' | 'style' | 'seed' | 'lazy' | 'splatOnHover' | 'aria-label' | 'backColor' | 'transparent' >`

- `InteractivePresetProps`: `PresetBaseProps & Pick<FluidProps, 'pointerInput'>`

FlowSourceBase fields (shared by point/line/rect):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `inflow` | `boolean` | Relax supplied dye/scalars toward a fixed composition; velocity stays additive. Default false. |
| `velocity` | `Vec2` | Raw velocity injected every frame, in the same units as `PresetSplat.dx`. |
| `dye` | `RGB` | RGB dye injected every frame. Components use the same 0-1/HDR range as `PresetSplat.color`. |
| `pulse` | `FlowPulse` | Scales `velocity` by gain(t) = floor + (1 - floor) * max(0, cos(2 * pi * t / period)) ^ sharpness. Dye and scalars stay constant. |
| `dyeCycle` | `FlowDyeCycle` | Overrides `dye` when set. |
| `scalars` | `Partial<Record<FlowScalarName, number>>` | Named scalar values injected every frame, e.g. `{ temperature: 1 }` or `{ ink: 0.8 }`. |
| `rate` | `number` | Source strength in "full-strength frames per second". Default 60 means the configured velocity/dye/scalar values are applied once per 60 Hz frame. |
| `radius` | `number` | Gaussian splat radius in the same public units as `splatRadius`. Defaults to the component's `splatRadius`. |
| `profile` | `FlowProfile` | Optional profile across line/rect sources. Default `uniform`. |

### Opt-in flux-preserving outlets

`FlowOutlet.velocity` is damp (default) or relax, effective only with clearVelocity true. Default damp is the legacy fixed-factor drain and removes flux: Preset defaults are unchanged. Relax moves normal velocity toward its mask-weighted fluid-section mean (columns for left/right, rows for top/bottom), tangential velocity toward zero; only fluid cells inside the outlet interval contribute, solids remain untouched. Weight exp(-dt * relaxRate * gate²), same smoothstep edge gate. relaxRate is finite and positive, per simulation second, default 10; invalid modes/rates throw RangeError before GPU changes. Dye/scalar clearing is unchanged. This preserves outlet-pass flux, not whole-solver conservation through obstructions. Turning relax on or off allocates or frees reduction targets; rate, extent and edge changes are hot updates with no allocation. Prescribed-only velocity ignores outlets.

### Opt-in flow disturbance

`FlowForce.kind: disturbance` is calibrated rig noise, not turbulence synthesis. `acceleration` is a finite nonnegative peak forcing coefficient in velocity units per second (texels/s², same as pressureGradient.vector), not a promised velocity RMS or strict noise-sample bound. `correlationTime` is positive finite seconds of accumulated simulation time, never wall time; `scale` is positive finite canvas-height units. Optional `region: { x, y, width, height }` is a positive UV rectangle inside [0, 1], default whole domain, with a separable cos² taper to zero at every edge. Optional integer seed 0–65535 defaults to 704. Invalid values throw RangeError before GPU changes.

To calibrate, measure inlet velocity RMS/U at a probe just downstream of the region and subtract the zero-noise baseline variance in quadrature. Roughly 1% U is a starting point, not a default. The same seed and dt sequence reproduce the same field on a given GPU and driver. Changing acceleration, correlationTime or scale is a hot update with no allocation; zero acceleration skips the pass. Omitting the force leaves existing scenes unchanged.

### Opt-in passive flow tracers

`flow.tracers: { sources, capacity?, rate?, sigma? }` requires `flow.visualization.absorption`: visualization only, not concentration. Sources are 1–3 nondegenerate UV segments `{ from: Vec2, to: Vec2, species: 0 | 1 | 2 }`, bottom-up coordinates finite in [0, 1]; species selects the corresponding absorbance. Capacity defaults 262144 particles, integer multiple of 512 in 512–1048576. Rate defaults 2048 particles per simulation second shared across sources; finite and positive. Sigma defaults 0.75 dye texels, finite in 0.25–4/3. Invalid input throws RangeError before GPU changes.

Turning tracers on or off, or changing capacity, allocates or frees the tracer fields; rate, sigma and sources are hot updates with no allocation or program link. Fractional emission survives rate changes. Resize preserves particle UVs and replaces only the optical-depth target; context restore deterministically reseeds. Tracers add optical depth before absorption/glass; velocity and grid dye remain unchanged. When the ring is full, the oldest particles are recycled; wall sticking and sampling gaps remain. WebGL2 RGBA32F state and tested RGBA16F additive blending are required; capability failure disables tracers with a one-time warning and retains grid-dye absorption. Omission leaves defaults unchanged.

### Opt-in thermal salt emission

`inflow: true` relaxes supplied dye/scalars toward target with 1-exp(-rate*dt*footprint); unsupplied scalar channels survive, velocity stays additive, dye alpha stays deposited thickness. Velocity is simulation texels/second; source rate is per second. Omitted options retain legacy paths.

`FlowScalarField.diffusivity` uses the viscosity resolution convention: diffusivity/viscosity = 1/Pr. Omitted = off; explicit diffusivity 0 preallocates the optional solve for allocation-free hot updates. Implicit conduction uses `diffusionIterations` (positive integer, default 40). Check iteration doubling, timestep and grid convergence. `wall` defaults insulated (zero heat flux); isothermal removes heat at ambient-zero walls. Open canvas edges have zero diffusive flux. Thermal advection excludes solid donors and traces; opt-in advectionScheme maccormack adds a donor-limited second-order thermal correction. Ordinary dye/nonthermal channels retain legacy transport; emission-enabled salt RGB shares thermal transport while thickness stays first-order. Thermal/salt storage uses full float with WebGL2 float render targets and float-linear filtering; otherwise half-float roundoff can dominate weak cooling.

`temperatureRatio` is inlet/ambient absolute temperature (default 6, minimum 1.01 for float precision); theta=0 ambient, theta=1 inlet. `radiativeCooling` defaults 0; positive values declare net optically thin heat loss per second at inlet temperature, solved by a bounded implicit root solve. Coefficients must be finite and nonnegative; invalid new fields throw RangeError before GPU changes.

`flow.walls: no-slip` enables eliminated-ghost viscous wall shear (requires viscosity > 0); default free-slip is unchanged. `visualization.emission: { scalar, intensity, excitation }` replaces dye display/field overlay with linear salt*intensity*exp(-excitation*(1/normalizedAbsoluteTemperature-1)); bloom reads emission, cold salt stays in dye. Linear bloom add, one tone map, one sRGB encode; use toneMapping agx for incandescent highlights. Reveal/distortion remain authoritative. Source, colour and coefficient changes allocate no textures or framebuffers and compile no shaders; turning emission on or off, or changing dimensions, owns the resources.

Approximation limits: reduced thermal-emission model; RGB salts share one excitation law; constant-density solver omits thermal expansion/combustion chemistry; not calibrated CFD.

### Opt-in Beer–Lambert transmitted dye

`visualization.absorption: { absorbance: [RGB, RGB, RGB], backlight?: RGB }` interprets dye RGB as three species concentrations. absorbance[s] is species s optical depth per concentration in display RGB; backlight is linear radiance (default white { r: 1, g: 1, b: 1 }). Output = sRGB(backlight * exp(-sum(concentration * absorbance))), encoded exactly once. Overlap darkens subtractively; no fluorescence, bloom, sunrays, shading, specular or tone curve. Three bands approximate spectra, not measured dye spectra.

Absorbance/backlight components must be finite and nonnegative; malformed vectors or simultaneous emission throw RangeError before GPU changes. Reveal/distortion retain precedence. Turning absorption on or off recompiles the display shader and reallocates concentration targets; coefficient and backlight changes are hot updates. MacCormack concentration RGB shares bounded boundary-aware transport and full-float capability policy; thickness stays first-order. No scalar/emission target is needed. For backlit geometry use opaque white backColor and CSS mix-blend-mode: multiply over a white/grey SVG backdrop. Ordinary dye/default presets remain unchanged.
