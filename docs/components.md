# svelte-fluid — Components

Canonical HTML: https://svelte-fluid.dev/docs/components · Index: https://svelte-fluid.dev/llms.txt · Skill: https://svelte-fluid.dev/SKILL.md

Fifteen components: six fluid simulation components (`Fluid`, `FluidBackground`, `FluidReveal`, `FluidDistortion`, `FluidStick`, `FluidText`), two liquid-glass / capillary button components (`FluidButton`, `MetaballButton`), and seven interface primitives (`InkPaper`, `LiquidButton` [deprecated], `LiquidSegmented`, `LiquidDropZone`, `LiquidCaustics`, `LiquidToggle`, `EnamelText`).

- **Fluid** — Core component. Renders the WebGL fluid sim on a canvas; accepts all FluidConfig props.
- **FluidBackground** — Fixed full-viewport fluid behind page content, with DOM exclusion zones.
- **FluidReveal** — Uses the fluid as an opacity mask to reveal slotted content underneath.
- **FluidDistortion** — Fluid-driven image warping of a supplied src image; `distortionField` picks pressure (default), acceleration or velocity.
- **FluidStick** — Physics-level dye sticking to text/shape masks (e.g. a word).
- **FluidText** — Fluid confined inside text letterforms — wraps Fluid with an svgPath text-mode container and auto aspect-ratio via measureText().
- **FluidButton** — Native <button> or <a href> with a live fluid core behind refracting glass, on the shared WebGL2 host. Ten variants (glass, primary, secondary, frosted, paper, obsidian, prismatic, milk, neon, subtle), five shapes. Glass axes: glassAlpha (tint for legibility), frostiness (blur px), glassChromatic (chromatic aberration); fluid={false} keeps the glass with no WebGL for dense UIs. Prefer icon buttons (shape="circle", size="icon", aria-label) over text-only buttons.
- **LiquidContainer** — Generalized non-clickable Liquid Glass fluid-filled container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host. Same Snell-refracting bezel optics, variants, and zero-GPU hover-wake fluid interior as FluidButton, while keeping slotted links and controls natively interactive.
- **MetaballButton** — Native <button> or <a href> backed by a Rayleigh-Lamb capillary metaball droplet on the shared WebGL2 host (and standalone MetaballEngine). Four looks (glass, mercury, gel, fluid), four physical materials (mercury, water, jelly, honey), attract/repel cursor modes with Plateau-Rayleigh neck pinch-off recoil, magnetic momentum-driven pinched droplets with gradual mass loss and optional gravity, clamped label inertia, reduced-motion still state, and plain-button fallback without WebGL2.
- **MetaballContainer** — Generalized non-clickable Rayleigh-Lamb capillary metaball container (`as="div" | "nav" | "section" | "aside" | "header" | "footer" | "article"`) on the shared WebGL2 host — ideal for Liquid Glass navbars, floating docks, toolbars, and cards. Defaults to look="glass", shape="pill", deformContent={false}, pinchOff={false}, splatter={false}, backdropFrost={true}, pull={0.55}, bleed={28}.
- **InkPaper** — Interface primitive. A div whose background is paper taking watercolour strokes; children render above (`data-ink-resist` keeps a box dry, `data-ink-wick` blooms pigment on focus/hover). Props: paper, pigments, brush, seed.
- **LiquidButton** — Deprecated: use FluidButton for new code. Interface primitive. Native <button> with a lit liquid surface that ripples on press. Props: tone, plus every button attribute.
- **LiquidSegmented** — Interface primitive. Native radio group (fieldset/legend) whose selected option sits on a liquid lens. Props: options, bind:value, name, legend, tone, disabled, onchange, plus fieldset attributes.
- **LiquidDropZone** — Interface primitive. Native file picker (label + hidden input) and drop target with a meniscus along its edge. Props: accept, multiple, label, onfiles, announce, tone, disabled, name.
- **LiquidCaustics** — Interface primitive. Wrapper that lays caustic light over live content where the user acts; text stays crisp and 4.5:1. Props: tone, intensity.
- **LiquidToggle** — Interface primitive. Native checkbox role="switch" with a sliding height-field liquid lens. Props: bind:checked, onchange, tone, disabled; label as children.
- **EnamelText** — Interface primitive. Display text (a native <span>, place it inside your own <h2>) shaded as glazed enamel whose relief gives under a press; text stays selectable. Props: text, tone, color.

## FluidBackground containment and layering

Wrap page content, rather than placing a self-closing background behind an opaque page. The canvas is fixed at z-index 0; its content wrapper is relative at z-index 1. Keep the content surface transparent wherever fluid should remain visible; opaque full-page children hide it. Never give the canvas a negative z-index behind the body, and avoid a transformed ancestor that traps fixed positioning.

`exclude` queries ONLY descendants in the children content, not siblings or the whole document. Use a CSS selector, not manually measured obstructions, for DOM exclusion. The mask updates on scroll, resize and content mutation. For a non-rectangular hole, put `data-fluid-exclude-path` (SVG path data) and `data-fluid-exclude-viewbox` ("x y w h", default "0 0 100 100") on a content descendant: the path is fitted into its bounding box (centred, uniform scale) and only that outline blocks fluid. It needs no `exclude` match, ignores `excludeRadius`/`excludePad`, and is skipped inside an element `exclude` already matches. `<TeslaValve>` with the default transparent `wallColor` publishes its channel outline this way, so do NOT also list its wrapper in `exclude`. Exclusions paint backColor (or transparency), not DOM erasure. Background defaults contain no initial/automatic splats: pointer motion drives it unless you supply those controls.

The content wrapper has `pointer-events: none` so open space feeds the canvas. Restore `pointer-events: auto` on links/buttons/forms or a containing panel; preserve focus rings. The default pointerTarget is window, default splatOnHover false, splatOnClick true, hoverDwellDelay 3s, hoverDwellDuration 3s (click/drag splats immediately; holding cursor still for 3s activates hover autosplatting and continues for 3s once moving). FluidBackground constructs its own containerShape from exclude; use Fluid for a manually shaped canvas.

## Component prop reference

Component props are not arbitrary HTML attributes. All six fluid components accept the FluidConfig table below; wrappers add only the props listed here. Use wrapper aliases instead of their equivalent low-level config fields; do not supply both. FluidButton, MetaballButton, and the seven interface primitives accept NO FluidConfig props.

### Shared fallback props — all six fluid components

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `fallback` | `Snippet<[{ reason: WebGLUnavailableReason }]>` | Custom UI rendered when WebGL is permanently unavailable (no WebGL, or no half-float texture support). Receives the typed failure `reason`. Takes precedence over `poster`. Transient failures (e.g. hitting the browser's live-context limit) do NOT trigger it — those stay blank and retry on the next reconcile — EXCEPT in `reveal` mode, where any failure (including transient) surfaces the fallback, because the transparent reveal canvas would otherwise expose the covered content. A frame that throws at runtime evicts the engine and surfaces this fallback with reason `render-failed` (and one `onError` call); it is not retried. |
| `poster` | `string` | Static image shown (object-fit: cover) when WebGL is permanently unavailable and no `fallback` snippet is provided. A graceful still of what the animation would have rendered. |
| `posterAlt` | `string` | Alt text for the `poster` image. Defaults to `''` (decorative) — the poster is a graceful still of a decorative visual, so it is not announced unless you describe it. Set this when the poster conveys meaning a screen-reader user needs. |
| `fallbackText` | `string` | Visually-hidden message for the default fallback, discoverable (not announced) by assistive tech when WebGL is permanently unavailable. It is rendered for the `backColor`-fill fallback AND alongside a `poster` (since the dead canvas is `aria-hidden`), but NOT for a custom `fallback` snippet (which owns its own semantics). Set `''` to suppress for a purely decorative instance. Default: "This animation requires WebGL, which isn't available in your browser." |
| `onReady` | `() => void` | Called after the engine is constructed and its first frame is scheduled. Fires again whenever a `lazy` instance rebuilds its engine. A throwing callback is caught and logged. |
| `onError` | `(error: Error) => void` | Called when engine construction fails — a `WebGLUnavailableError` (check `.reason`) or any other initialization error such as a shader compile failure. Also fires for transient failures that the component retries. A throwing callback is caught and logged. |

### Fluid sizing and lifecycle props

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `width` | `number` | Optional fixed width in CSS pixels. Omit to fill the parent container. |
| `height` | `number` | Optional fixed height in CSS pixels. Omit to fill the parent container. |
| `class` | `string` | Class applied to the wrapper container. |
| `style` | `string` | Inline style applied to the wrapper container. |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default `null`: the device's native DPR, so edges stay crisp on DPR 3 displays. Pass `2` to cap physical pixels (and canvas-sized GPU work) on DPR 3+ screens. CSS-based quality tiers are unchanged either way. Construct-only: read once at mount; later changes are ignored. |
| `lazy` | `boolean \| 'once'` | Defer engine creation until the container enters the viewport. - `false` (default): instantiate immediately on mount. - `'once'`: wait for first viewport intersection (`rootMargin: 240px`), instantiate once, then rely on `autoPause` off-screen — fast initial load with zero scroll-driven context teardown or shader recompilation. - `true`: tear down and release the WebGL context whenever scrolled out of view and rebuild on re-entry. Construct-only: read once at mount; later changes are ignored. |
| `preferSharedContext` | `boolean` | Prefer the shared WebGL2 host immediately rather than claiming one of the page's dedicated per-canvas context slots. Recommended for small UI widgets (`FluidButton`, `FluidText`) so full-size simulations keep zero-copy dedicated contexts while widgets reuse cached shaders. Construct-only: read once at mount; later changes are ignored. |
| `autoPause` | `boolean` | Automatically pause the animation loop when the canvas is not visible — either scrolled out of the viewport or on a hidden browser tab. Resumes when visibility is restored. Default `true`. This is lighter than `lazy`: the WebGL context stays alive (no recompile pause on resume) but the RAF loop stops, freeing CPU and GPU cycles. When both `lazy` and `autoPause` are set, `lazy` takes precedence for scroll visibility (full teardown), while `autoPause` still handles tab-level visibility (Page Visibility API). Construct-only: read once at mount; later changes are ignored. |

Numeric dimensions are CSS pixels: use `width={640}` / `height={360}`, not string values. For percentages, viewport units or responsive sizes, omit numeric dimensions and size the parent with CSS. FluidText has only numeric `height`, not `width`; FluidBackground has neither (its canvas is fixed to the viewport).

### FluidProps

Fluid accepts all FluidConfig, fallback, sizing and lifecycle rows above, plus HTML canvas attributes such as `aria-label`, `aria-labelledby`, `aria-hidden`, `role`, `id` and event handlers. `class` / `style` apply to the wrapper, other HTML attributes to the canvas. Decorative canvas is aria-hidden by default.

### FluidBackgroundProps

Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. |
| `exclude` | `string` | CSS selector for elements within the content slot to exclude from the fluid. Matched elements become "holes" — the fluid pools around them. Queried on scroll, resize, and DOM mutation. Example: `".card, .sidebar"` An element can instead publish a non-rectangular outline with `data-fluid-exclude-path` (SVG path data) and `data-fluid-exclude-viewbox` (`"x y w h"`, default `"0 0 100 100"`). The path is fitted into the element's bounding box (centred, uniform scale) and only that silhouette is excluded, so fluid can flow through its gaps. Elements with the attribute are used whether or not they match `exclude`. Publishers nested inside an element matched by `exclude` are ignored (the rectangle already covers them). `excludePad` and `excludeRadius` do not apply to outlines. |
| `excludeRadius` | `number` | Border radius of exclusion zones in CSS px. Default 16. |
| `excludePad` | `number` | Padding around exclusion zones in CSS px. Default 0. |
| `class` | `string` | Class applied to the outer wrapper div. |
| `style` | `string` | Inline style applied to the outer wrapper div. |
| `children` | `Snippet` | Page content rendered above the fluid canvas. |

### FluidRevealProps

Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. |
| `sensitivity` | `number` | How easily areas reveal. Multiplier on dye intensity before the power curve. Higher = less dye needed. Default 0.1. @deprecated Use `revealSensitivity`; it wins when both are set. Will be removed in 2.0. |
| `curve` | `number` | Power exponent for the reveal alpha curve. Higher values create a crisper edge (more binary), lower values create a softer gradient with wider fringes. Default 0.5. @deprecated Use `revealCurve`; it wins when both are set. Will be removed in 2.0. |
| `coverColor` | `RGB` | Solid color of the reveal cover layer (visible before scratching). RGB components in 0–1 linear range. Default white `{ r: 1, g: 1, b: 1 }`. @deprecated Use `revealCoverColor`; it wins when both are set. Will be removed in 2.0. |
| `accentColor` | `RGB` | Accent color of the reveal fringe (visible at scratch edges). RGB components in 0–1 linear range. Default deep navy `{ r: 0.05, g: 0.16, b: 0.32 }`. @deprecated Use `revealAccentColor`; it wins when both are set. Will be removed in 2.0. |
| `fringeColor` | `RGB` | Fringe color at the outer edge of the reveal boundary, between cover and accent. Creates a two-tone fringe. RGB components in 0–1 linear range. Default soft blue `{ r: 0.6, g: 0.7, b: 0.85 }`. @deprecated Use `revealFringeColor`; it wins when both are set. Will be removed in 2.0. |
| `fadeBack` | `boolean` | Whether revealed areas gradually fade back to covered. `true` → multiplicative dissipation 0.995 (slow fade-back). `false` → multiplicative dissipation 1.0 (permanent reveal). Overridden by `fadeSpeed` if both are provided. Default `true`. |
| `fadeSpeed` | `number` | Explicit density dissipation value (multiplicative). 1.0 = permanent reveal, 0.99 = slow fade-back, 0.9 = fast fade. Takes precedence over `fadeBack` when provided. @deprecated Use `densityDissipation`, which means exactly the same in this component (multiplicative, 1 = permanent). `fadeSpeed` still wins over it for compatibility. Will be removed in 2.0. |
| `autoReveal` | `boolean` | Enable automatic Lissajous curve animation before user interaction. The animation injects dye along a smooth path, gradually revealing content. Stops on the first pointer/touch event. Default `false`. @deprecated Use `autoAnimate`; it wins when both are set. Will be removed in 2.0. |
| `autoRevealSpeed` | `number` | Speed multiplier for the auto-reveal animation. Higher values make the Lissajous curve trace faster. Default `1.0`. @deprecated Use `autoAnimateSpeed`; it wins when both are set. Will be removed in 2.0. |
| `autoAnimate` | `boolean` | Enable automatic Lissajous curve animation before user interaction. The animation injects dye along a smooth path, gradually revealing content. Stops on the first pointer/touch event. Default `false`. |
| `autoAnimateSpeed` | `number` | Speed multiplier for the auto animation. Higher values make the Lissajous curve trace faster. Default `1.0`. |
| `width` | `number` | Optional fixed width in CSS pixels. Omit to fill the parent container. |
| `height` | `number` | Optional fixed height in CSS pixels. Omit to fill the parent container. |
| `lazy` | `boolean \| 'once'` | Defer engine creation until the container enters the viewport. Recommended on pages with many instances. Default `false`. |
| `autoPause` | `boolean` | Automatically pause when not visible. Default `true`. |
| `class` | `string` | Class applied to the outer wrapper div. |
| `style` | `string` | Inline style applied to the outer wrapper div. |
| `children` | `Snippet` | Content rendered behind the fluid mask, revealed by interaction. **Note:** The canvas sits on top of the content for alpha compositing. Interactive elements (links, buttons) inside children will not receive pointer events because the canvas layer intercepts them. Use FluidReveal for visual/decorative content. `pointerInput={false}` disables only the inner Fluid input, not this wrapper's pointer handler or canvas interception. |

### FluidDistortionProps

Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. |
| `src` **required** | `string` | URL of the image to distort. Required. The image is loaded asynchronously and uploaded as a WebGL texture. |
| `strength` | `number` | How strongly the chosen field warps the image UV coordinates. 0 = no distortion, 1 = very strong. Default 0.4. @deprecated Use `distortionPower`; it wins when both are set. Will be removed in 2.0. |
| `intensity` | `number` | How much distortion dye each pointer interaction injects. Higher values create more dramatic warping per gesture. Default 24. |
| `fit` | `'cover' \| 'contain'` | How the image fits the canvas. - `'cover'`: image fills the canvas, cropping if needed (default) - `'contain'`: full image visible, may have empty borders @deprecated Use `distortionFit`; it wins when both are set. Will be removed in 2.0. |
| `scale` | `number` | Scale factor for the image. Values > 1 zoom out (more image visible, less edge smearing during distortion). Values < 1 zoom in. Default 1.0. @deprecated Use `distortionScale`; it wins when both are set. Will be removed in 2.0. |
| `autoDistort` | `boolean` | Enable automatic Lissajous curve animation before user interaction. Creates a gentle, continuous distortion effect. Stops on the first pointer/touch event. Default false. @deprecated Use `autoAnimate`; it wins when both are set. Will be removed in 2.0. |
| `autoDistortSpeed` | `number` | Speed multiplier for the auto-distort animation. Higher values make the Lissajous curve trace faster. Default 1.0. @deprecated Use `autoAnimateSpeed`; it wins when both are set. Will be removed in 2.0. |
| `autoAnimate` | `boolean` | Enable automatic Lissajous curve animation before user interaction. Creates a gentle, continuous distortion effect. Stops on the first pointer/touch event. Default false. |
| `autoAnimateSpeed` | `number` | Speed multiplier for the auto animation. Higher values make the Lissajous curve trace faster. Default 1.0. |
| `initialSplats` | `number` | Number of random high-velocity splats injected at startup. Creates a chaotic distortion that settles into the undistorted image over ~1 second. Set to 0 to start undistorted. Default 20. Kept under this name on purpose: the inherited `initialSplatCount` still means the engine's random opening splats (default 0 here), which is a different thing. |
| `bleed` | `number` | Extra canvas pixels beyond each visible edge. The canvas extends invisibly by this amount so the fluid velocity field doesn't bounce at the content boundaries. The image is mapped to the visible sub-region only — no extra cropping. Default 60. |
| `width` | `number` | Optional fixed width in CSS pixels. Omit to fill the parent container. |
| `height` | `number` | Optional fixed height in CSS pixels. Omit to fill the parent container. |
| `lazy` | `boolean \| 'once'` | Defer engine creation until the container enters the viewport. Recommended on pages with many instances. Default false. |
| `autoPause` | `boolean` | Automatically pause when not visible. Default true. |
| `class` | `string` | Class applied to the outer wrapper div. |
| `style` | `string` | Inline style applied to the outer wrapper div. |
| `children` | `Snippet` | Content rendered behind the distorted image. Visible where the image has transparent regions or at edges when using `contain` fit. **Note:** The canvas sits on top of the content. Interactive elements (links, buttons) inside children will not receive pointer events because the canvas layer intercepts them. |

### FluidStickProps

Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. |
| `text` | `string` | Text to render as the sticky mask. `d` takes precedence if both are set. |
| `font` | `string` | CSS font string for text mode. Default `'bold 72px sans-serif'`. |
| `d` | `string` | SVG path data for the sticky mask. |
| `maskViewBox` | `[number, number, number, number]` | viewBox for path mode. Default `[0, 0, 100, 100]`. |
| `maskFillRule` | `'nonzero' \| 'evenodd'` | Fill rule for path mode. Default `'nonzero'`. |
| `maskResolution` | `number` | Mask rasterization resolution. Default 512. |
| `maskBlur` | `number` | Blur radius on the mask (mask pixels). Default 4. |
| `maskPadding` | `number` | How much of the mask texture the text fills (text mode only). 0.9 = text fills 90% of the texture (default). Use smaller values when combining with a container shape (e.g. 0.5 to fit text inside a circle). Default 0.9. |
| `strength` | `number` | How strongly dye dissipation is reduced on the mask. 0 = no effect, 1 = dye never fades on mask. Default 0.95. @deprecated Use `stickyStrength`; it wins when both are set. Will be removed in 2.0. |
| `stickyPressureAmount` | `number` | Artificial pressure on the mask to push fluid around it. 0 = no effect. Default 0.15. @deprecated Use `stickyPressure`; it wins when both are set. Will be removed in 2.0. |
| `amplify` | `number` | Splat intensity multiplier on the mask. Default 2.0. @deprecated Use `stickyAmplify`; it wins when both are set. Will be removed in 2.0. |
| `autoAnimate` | `boolean` | Enable automatic Lissajous curve animation. Splats trace a path to deposit dye on the mask before user interaction. Default `true`. |
| `autoAnimateSpeed` | `number` | Speed multiplier for auto-animation. Default 2.0. |
| `autoAnimateDuration` | `number` | How many seconds auto-animation runs before stopping. Once stopped, off-mask dye fades away, revealing the sticky shape. 0 = run indefinitely (until user interacts). Default 5.0. |
| `width` | `number` | Optional fixed width in CSS pixels. |
| `height` | `number` | Optional fixed height in CSS pixels. |
| `lazy` | `boolean \| 'once'` | Defer engine creation until visible (`'once'` mounts once and auto-pauses). Default false. |
| `autoPause` | `boolean` | Auto-pause when not visible. Default true. |
| `preferSharedContext` | `boolean` | Prefer the shared WebGL2 host rather than consuming a dedicated context slot. Default false. |
| `class` | `string` | Class applied to the outer wrapper. |
| `style` | `string` | Inline style applied to the outer wrapper. |

### FluidTextProps

Accepts all FluidConfig and shared fallback rows, plus ONLY these own props (no HTML attribute forwarding):

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `maxPixelRatio` | `number \| null` | Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. |
| `text` **required** | `string` | The text to render as fluid-filled letterforms. |
| `font` | `string` | CSS font string for the mask rasterization. Default `'bold 100px "Helvetica Neue", Arial, sans-serif'`. |
| `maskResolution` | `number` | Mask rasterization resolution. Default 512. |
| `height` | `number` | Optional fixed height in CSS pixels. |
| `lazy` | `boolean \| 'once'` | Defer engine creation until visible (`'once'` mounts once and auto-pauses). Default false. |
| `autoPause` | `boolean` | Auto-pause when not visible. Default true. |
| `preferSharedContext` | `boolean` | Prefer the shared WebGL2 host rather than consuming a dedicated context slot. Default true. |
| `class` | `string` | Class applied to the outer wrapper. |
| `style` | `string` | Inline style applied to the outer wrapper. |

### Wrapper behaviour and accessibility

- FluidBackground, FluidReveal, FluidDistortion, FluidStick and FluidText do NOT accept `aria-label`, `aria-hidden`, `role`, `id` or arbitrary DOM events. Put additional semantics/events on a real outer DOM element, never spread HTML attributes into these wrappers.
- FluidBackground is decorative by default. Keep meaningful page content inside it; do not aria-hide the whole wrapper including that content. `posterAlt` describes the unavailable-WebGL poster, not the live background.
- FluidDistortion uses `posterAlt` as the live image accessible name AND fallback image alt; its fallback poster defaults to `src`. `src` is required; use a served URL, e.g. a file in SvelteKit `static/`. Give it an explicit size, e.g. `<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />`, or a CSS-sized parent with a definite height. There is no `alt` prop. Use `distortionPower` for warp amount, `intensity` for injected dye, and `distortionField` (`pressure` default: bulges where fluid crowds together and sinks into swirl centres; `acceleration`: moves only where the flow speeds up, slows or turns; `velocity`: slides along the flow) for what pushes the image. Default pressure changed the look in 1.4; pass `distortionField="velocity"` for the old one. `distortion` is a boolean mode flag, NOT a numeric strength.
- FluidReveal already enables reveal mode. Use `revealSensitivity`, `revealCurve`, `revealCoverColor`, `revealCoverImageUrl`, `revealCoverFit` (`'cover'` default, `'contain'`, or WebGL1-safe seamless `'tile'`), `revealCoverScale` (`> 1` larger / zoomed in, `< 1` smaller / denser tiles), `revealAccentColor`, `revealFringeColor`; no `mode` or `revealMode` selector. With `revealCoverImageUrl` set, the cutout uses clean feathered transparency by default (no tinted halo unless `revealFringeColor`/`revealAccentColor` is explicitly supplied; pass `null` to clear), `revealCoverColor` fills while loading/on error/in `'contain'` margins, and WebGL-unavailable `poster` defaults to `revealCoverImageUrl`. Unset solid-mode cover/accent/fringe inherit engine defaults (white / deep navy / soft blue). Fade precedence: `fadeSpeed`, then `densityDissipation`, then `fadeBack` (true = 0.995, false = 1).
- FluidReveal and FluidDistortion put the canvas ABOVE children; children are decorative visual content, not clickable controls. FluidReveal has its own pointer-move handler even with `pointerInput={false}`; that prop disables the inner Fluid input, not the wrapper handler. Reduced motion hides the reveal cover entirely. Reveal is not a security/privacy boundary: children remain in the DOM.
- `autoAnimate` (FluidReveal, FluidDistortion, FluidStick) enables a built-in path animation; speed uses `autoAnimateSpeed`. They stop on first pointer-down/touch interaction. Do not build a second RAF loop for this. Distortion `initialSplats={0}` starts undistorted; `initialSplatCount` is a different inner-engine control.
- FluidStick takes `text` or SVG path `d` (d wins), never image `src`. Its `text` supplies the live accessible name. `stickyStrength`, `stickyPressure`, `stickyAmplify` map to sticky physics. `autoAnimate` stops on pointer activity or after `autoAnimateDuration` seconds (0 = until interaction).
- FluidText requires `text`; it supplies role="img" and its accessible name, computes aspect ratio, builds its text container and defaults to a 4.5:1 outline halo. It is not native selectable heading text: keep document headings in the DOM. Supply `contrastColor` for gradients or changing page colours.

### FluidButtonProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `variant` | `FluidButtonVariant` | Material / optical filter preset. Default `'glass'`. |
| `shape` | `FluidButtonShape` | Contour geometry. Default `'pill'`. |
| `size` | `FluidButtonSize` | Padding and typography scale. Default `'md'`. |
| `motion` | `FluidButtonMotion` | Fluid motion behavior. Default `'hover'` (calm at rest, wakes on pointer). |
| `fluid` | `boolean` | Run the WebGL fluid inside the lens. Default `true`. `false` keeps the liquid-glass bezel lens, rim, sheen, resting liquid wash and CSS click ring but never creates a fluid engine: for dense UIs (toolbars, card actions) where dozens of live surfaces would cost frame time. Read at mount. |
| `glassAlpha` | `number` | Glass alpha: opacity (0–1) of the glass tint laid over everything seen through the lens (backdrop and fluid), under the label. Raise it when text sits on the button; keep it low for icon / visual "glass blob" buttons. Default: the variant's own tint. |
| `frostiness` | `number` | Frostiness in CSS px of blur: one axis that drives the backdrop blur, the lens's post-refraction frost and the fluid blur together. `0` is clear glass. Explicit `filter.backdropBlur` / `filter.blur` still win. Default: the variant's own frost. |
| `palette` | `FluidButtonPalette` | Dye color scheme, or `'auto'` to follow the variant. Default `'auto'`. |
| `colors` | `RGB[]` | Custom 0–1 RGB splat colors overriding `palette`. |
| `backColor` | `RGB` | Base fluid canvas background color (0–255 RGB) overriding the variant. |
| `filter` | `FluidButtonFilter` | Composable optical filter overrides (blur, saturate, brightness, contrast, opacity, backdropBlur, hueRotate). |
| `active` | `boolean` | Highlighted / selected toggle state (e.g. active tab, chip, or toggle button). |
| `magnetic` | `boolean` | Subtle pointer-tracking specular sheen and tactile press. Default `true`. |
| `glassRefraction` | `number` | WebGL glass refraction strength (0–1). Overrides variant default. |
| `glassReflectivity` | `number` | WebGL glass rim reflectivity (0–1). Overrides variant default. |
| `glassChromatic` | `number` | WebGL chromatic edge dispersion (0–1). Overrides variant default. |
| `glassThickness` | `number` | WebGL glass edge thickness (0–0.2). Overrides variant default. |
| `curl` | `number` | Vorticity confinement curl. Overrides variant default. |
| `viscosity` | `number` | Velocity viscosity (0–0.2). Overrides variant default. |
| `splatStrength` | `number` | Pointer wake & click burst impulse multiplier. Default `1`. |
| `bloom` | `boolean` | Enable glow bloom on bright fluid regions. Overrides variant default. |
| `lazy` | `boolean \| 'once'` | Defer WebGL initialization until visible (`'once'` mounts once and auto-pauses). Default `'once'`. |
| `seed` | `number` | Deterministic PRNG seed for initial fluid state. |
| `maxPixelRatio` | `number \| null` | Maximum physical DPR for the button canvas. Default `1.5`. |
| `href` | `string` | When set, renders a native `<a>` link instead of `<button>`. |
| `target` | `string` | Link target (only used when `href` is set). |
| `rel` | `string` | Link rel (only used when `href` is set). |
| `type` | `'button' \| 'submit' \| 'reset'` | Native button type (only used when `href` is omitted). Default `'button'`. |
| `disabled` | `boolean` | Disabled state for `<button>`. |
| `children` | `Snippet` | Button or link label/icon content. |

Renders a native `<button>` or `<a href>` when `href` is supplied, forwarding standard button/anchor attributes. Shares the single WebGL2 host context and falls back to a plain native control without WebGL2.

### LiquidContainerProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `as` | `ContainerTag` | Semantic wrapper element tag. Default `'div'`. |
| `variant` | `FluidButtonVariant` | Visual surface & optics preset. Default `'glass'`. |
| `shape` | `FluidButtonShape` | Container silhouette & WebGL bezel geometry. Default `'rounded'`. |
| `radius` | `number` | Explicit corner radius in CSS px overriding the shape default. |
| `motion` | `FluidButtonMotion` | Fluid motion behavior. Default `'hover'` (zero-GPU resting path, wakes on pointer). |
| `fluid` | `boolean` | Run live WebGL fluid inside the glass lens. Default `true`. |
| `interactive` | `boolean` | React to pointer movement with rim sheen and fluid wakes. Default `true`. |
| `glassAlpha` | `number` | Opacity (0–1) of the glass tint over the lens and fluid. |
| `frostiness` | `number` | Frostiness in CSS px of blur driving backdrop frost and fluid blur together. |
| `palette` | `FluidButtonPalette` | Dye color scheme, or `'auto'` to follow the variant. Default `'auto'`. |
| `colors` | `RGB[]` | Custom 0–1 RGB splat colors overriding `palette`. |
| `backColor` | `RGB` | Base fluid canvas background color (0–255 RGB) overriding the variant. |
| `filter` | `FluidButtonFilter` | Composable optical filter overrides. |
| `glassRefraction` | `number` | WebGL glass refraction strength (0–1). |
| `glassReflectivity` | `number` | WebGL glass rim reflectivity (0–1). |
| `glassChromatic` | `number` | WebGL chromatic edge dispersion (0–1). |
| `glassThickness` | `number` | WebGL glass edge thickness (0–0.2). |
| `curl` | `number` | Vorticity confinement curl. |
| `viscosity` | `number` | Velocity viscosity (0–0.2). |
| `splatStrength` | `number` | Pointer wake impulse multiplier. Default `0.75`. |
| `bloom` | `boolean` | Enable glow bloom on bright fluid regions. |
| `lazy` | `boolean \| 'once'` | Defer WebGL initialization until visible (`'once'` mounts once and auto-pauses). Default `'once'`. |
| `seed` | `number` | Deterministic PRNG seed for initial fluid state. |
| `maxPixelRatio` | `number \| null` | Maximum physical DPR for the container canvas. Default `1.5`. |
| `class` | `string` | Additional CSS class on the outer container element. |
| `style` | `string` | Additional inline CSS styles on the outer container element. |
| `children` | `Snippet` | Container slot content. |

Renders the semantic container element named by `as` (`div`, `nav`, `section`, `aside`, `header`, `footer`, `article`), forwarding standard HTML attributes while keeping interior controls natively interactive. Shares the single WebGL2 host context and falls back to a styled native container without WebGL2.

### MetaballButtonProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `material` | `MetaballMaterial` | Physical capillary material preset. Default `'water'`. |
| `look` | `MetaballLook` | Optical surface appearance. Default `'glass'`. |
| `cursorMode` | `MetaballCursorMode` | Cursor interaction with the droplet rim. Default `'attract'`. |
| `shape` | `MetaballShape` | Rest contour geometry. Default `'pill'`. |
| `size` | `MetaballButtonSize` | Size preset (`'sm' \| 'md' \| 'lg'`). Default `'md'`. |
| `tone` | `LiquidTone` | Page lighting tone (`'auto'` measures the page behind the button). Default `'auto'`. |
| `pinchOff` | `boolean` | Enable Plateau-Rayleigh neck pinch-off and capillary recoil when pulling past breakup. Default `true`. |
| `splatter` | `boolean` | Enable material-aware rim splatter when the cursor slashes across the button faster than `pinchSpeedThreshold` (requires `pinchOff: true`). Water and mercury shed fine micro-droplets; jelly wobbles elastically; honey resists atomization. Default `true`. |
| `pinchSpeedThreshold` | `number` | Pointer speed boundary (CSS px/s) separating slow, deliberate meniscus draws (which grow a full pinched bead + neck satellites) from high-speed slashes (which skip big-bead pinch-off and shed rim splatter instead). Default `520`. |
| `gravity` | `boolean \| number \| Vec2` | Gravitational acceleration on pinched-off droplets competing with cursor magnetic attraction. `false` / `0` disables gravity (default); `true` applies smooth downward gravity (~0.19g at 96 CSS PPI for legible arcing falls); a finite number scales downward gravity; `{ x, y }` supplies a custom DOM acceleration vector in CSS px/s² (`y > 0` is down). |
| `escapeBounds` | `boolean` | Render pinched-off droplets in a lightweight floating viewport canvas so they remain visible across component boundaries and `overflow: hidden` ancestors. Default `true`. |
| `accent` | `RGB \| string` | Optional tint color (RGB 0–1 linear or `#rrggbb` hex string). |
| `stiffness` | `number` | Frequency multiplier on natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. |
| `damping` | `number` | Multiplier on viscous mode damping (0.25–3.0). Default `1`. |
| `pull` | `number` | Multiplier on cursor pull/repel coupling (0–2.0). Default `1`. |
| `bleed` | `number` | Canvas overflow bleed in CSS px around the button for tethers and ripples. Default `56`. |
| `href` | `string` | Render as an `<a>` element instead of a `<button>`. |
| `target` | `string` | Anchor `target` attribute (only used with `href`). |
| `rel` | `string` | Anchor `rel` attribute (only used with `href`). |
| `onpinchoff` | `(info: { angle: number; count: number }) => void` | Called whenever a Plateau-Rayleigh neck pinch-off snaps. |
| `class` | `string` | Extra CSS classes on the outer button/link element. |
| `style` | `string` | Inline CSS style on the outer button/link element. |
| `children` | `Snippet` | Button label / icon content. |

Renders a native `<button>` or `<a href>` when `href` is supplied, forwarding standard button/anchor attributes. Shares the single WebGL2 host context and falls back to a plain native control without WebGL2.

### MetaballContainerProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `as` | `ContainerTag` | Semantic wrapper element tag. Default `'div'`. |
| `material` | `MetaballMaterial` | Physical capillary material preset. Default `'water'`. |
| `look` | `MetaballLook` | Optical surface appearance. Default `'glass'`. |
| `cursorMode` | `MetaballCursorMode` | Cursor interaction with the container rim. Default `'attract'`. |
| `shape` | `MetaballShape` | Rest contour geometry. Default `'pill'`. |
| `radius` | `number` | Explicit corner radius in CSS px overriding the shape default. |
| `tone` | `LiquidTone` | Page lighting tone (`'auto'` measures the page behind the container). Default `'auto'`. |
| `interactive` | `boolean` | React to cursor proximity/motion along the container rim. Default `true`. |
| `deformContent` | `boolean` | Apply subtle capillary translation/squash to slotted content. Default `false` (keeps nav links and controls steady). |
| `backdropFrost` | `boolean` | Apply frosted backdrop blur inside the glass container contour when `look === 'glass'`. Default `true`. |
| `pinchOff` | `boolean` | Enable Plateau-Rayleigh neck pinch-off when pulling past breakup. Default `false`. |
| `splatter` | `boolean` | Enable rim splatter on high-speed slashes (requires `pinchOff: true`). Default `false`. |
| `pinchSpeedThreshold` | `number` | Pointer speed boundary (CSS px/s) separating deliberate draws from high-speed slashes. Default `520`. |
| `gravity` | `boolean \| number \| Vec2` | Gravitational acceleration on pinched-off droplets. Default `false`. |
| `escapeBounds` | `boolean` | Render pinched-off droplets in a floating viewport portal canvas. Default `true`. |
| `accent` | `RGB \| string` | Optional tint color (RGB 0–1 linear or `#rrggbb` hex string). |
| `stiffness` | `number` | Frequency multiplier on natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. |
| `damping` | `number` | Multiplier on viscous mode damping (0.25–3.0). Default `1`. |
| `pull` | `number` | Multiplier on cursor pull/repel coupling (0–2.0). Default `0.55`. |
| `bleed` | `number` | Canvas overflow bleed in CSS px around the container for capillary meniscus/ripples. Default `28`. |
| `maxPixelRatio` | `number \| null` | Maximum physical DPR for the container canvas. Default `1.5`. |
| `onpinchoff` | `(info: { angle: number; count: number }) => void` | Called whenever a Plateau-Rayleigh neck pinch-off snaps. |
| `class` | `string` | Additional CSS class on the outer container element. |
| `style` | `string` | Additional inline CSS styles on the outer container element. |
| `children` | `Snippet` | Container slot content. |

Renders the semantic container element named by `as` (`div`, `nav`, `section`, `aside`, `header`, `footer`, `article`), forwarding standard HTML attributes while keeping interior controls natively interactive. Shares the single WebGL2 host context and falls back to a styled native container without WebGL2.

### InkPaperProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `paper` | `string` | Paper colour, any CSS colour (normalised to opaque sRGB over white). Also the fallback background. Default `#f4ecdc`. |
| `pigments` | `string[]` | Up to four pigment colours (`#rgb`/`#rrggbb`), mixed subtractively. |
| `brush` | `InkBrush` | Brush settings; omitted fields keep their defaults. See `InkBrush`. |
| `seed` | `number` | Seeds the paper grain and the opening wash. Default 1. |
| `children` | `Snippet` | Content above the paper. Descendants marked `data-ink-resist` stay dry (pigment meets their border-radius outline); focusing or hovering a `data-ink-wick` descendant blooms pigment around it (an integer value picks the pigment). |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.

### LiquidButtonProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `tone` | `LiquidTone` | Palette. Default `'auto'`. |
| `children` | `Snippet` | Label content, drawn by the DOM above the liquid. |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.

### LiquidSegmentedProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `options` **required** | `LiquidSegmentedOption[]` |  |
| `value` | `string` | Selected value (`bind:value`). |
| `name` **required** | `string` | Radio group name; unique on the page. |
| `legend` **required** | `string` | Visible group label (`<legend>`). |
| `tone` | `LiquidTone` | Palette. Default `'auto'`. |
| `disabled` | `boolean` |  |
| `class` | `string` | Class applied to the `<fieldset>`. |
| `onchange` | `(value: string) => void` | Called with the new value after a user selection. Exceptions are caught and logged. |

Also accepts native `HTMLFieldsetAttributes` (`class`, `style`, `id`, etc.). `legend` names the group; `name` must be unique; `value` is bindable and `onchange(value)` fires on selection.

### LiquidDropZoneProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `accept` | `string` | Native `accept` list; dropped files are filtered by it too. |
| `multiple` | `boolean` | Allow more than one file. Default `false` (a drop keeps the first match). |
| `label` | `string` | Visible text; `children` replaces it. Default `'Choose a file or drop it here'`. |
| `children` | `Snippet` |  |
| `onfiles` | `(files: File[]) => void` | Picked or dropped files (never empty). Exceptions are caught and logged. |
| `announce` | `(files: File[]) => string` | Polite live-region text for a result. Default: `'1 file selected'` / `'N files selected'`. |
| `tone` | `LiquidTone` | Palette. Default `'auto'`. |
| `disabled` | `boolean` |  |
| `name` | `string` | Native input `name`, for form submission. |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.

### LiquidCausticsProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `tone` | `LiquidTone` | Palette. Default `'auto'` (from the page colour behind the block). |
| `intensity` | `number` | Strength 0–1. Default 0.75. Always clamped so body text (the block's `color`) keeps ≥ 4.5:1 against its measured background. |
| `children` | `Snippet` |  |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.

### LiquidToggleProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `checked` | `boolean` | On/off (`bind:checked`). Default `false`. |
| `tone` | `LiquidTone` | Liquid palette and native fallback. Default `'auto'`. |
| `disabled` | `boolean` |  |
| `onchange` | `(checked: boolean) => void` | Called with the new state after a user toggle. Exceptions are caught and logged. |
| `children` | `Snippet` | Visible label, part of the switch's accessible name. |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.

### EnamelTextProps

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `text` **required** | `string` | Display text: short, plain (one line or a few wrapped lines). |
| `tone` | `LiquidTone` | Studio lighting. Default `'auto'` (follows the page colour). |
| `color` | `string` | Enamel body colour, any CSS colour. Default: the inherited text colour. |

Also accepts native attributes from its declared element type: InkPaper/LiquidCaustics = div; LiquidButton = button; LiquidDropZone = label (not the file input); LiquidToggle = input; EnamelText = span. Prefer visible native labels; decorative canvases are hidden from assistive tech.
