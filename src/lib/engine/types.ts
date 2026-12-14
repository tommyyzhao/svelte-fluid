/*
 * svelte-fluid — Svelte component prop types (re-exports engine types)
 */

import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes, HTMLCanvasAttributes } from 'svelte/elements';
import type { WebGLUnavailableReason } from './gl-support.js';
import type {
	ContainerShape,
	FluidConfig,
	FluidHandle,
	MetaballCursorMode,
	MetaballLook,
	MetaballMaterial,
	MetaballShape,
	RGB,
	StickyMask,
	Vec2
} from './engine-types.js';

export type * from './engine-types.js';

// ---------------------------------------------------------------------------
// Component props (moved from the .svelte module scripts; re-exported there).
// ---------------------------------------------------------------------------

/** Public props for the `<Fluid />` component. */
export interface FluidProps
	extends Omit<HTMLCanvasAttributes, 'width' | 'height'>,
		FluidConfig {
	/** Optional fixed width in CSS pixels. Omit to fill the parent container. */
	width?: number;
	/** Optional fixed height in CSS pixels. Omit to fill the parent container. */
	height?: number;
	/** Class applied to the wrapper container. */
	class?: string;
	/** Inline style applied to the wrapper container. */
	style?: string;
	/**
	 * Maximum physical pixels per CSS pixel. Default `null`: the device's
	 * native DPR, so edges stay crisp on DPR 3 displays. Pass `2` to cap
	 * physical pixels (and canvas-sized GPU work) on DPR 3+ screens. CSS-based
	 * quality tiers are unchanged either way. Construct-only: read once at
	 * mount; later changes are ignored.
	 */
	maxPixelRatio?: number | null;
	/**
	 * Defer engine creation until the container enters the viewport.
	 * - `false` (default): instantiate immediately on mount.
	 * - `'once'`: wait for first viewport intersection (`rootMargin: 240px`),
	 *   instantiate once, then rely on `autoPause` off-screen — fast initial load
	 *   with zero scroll-driven context teardown or shader recompilation.
	 * - `true`: tear down and release the WebGL context whenever scrolled out of
	 *   view and rebuild on re-entry.
	 *
	 * Construct-only: read once at mount; later changes are ignored.
	 */
	lazy?: boolean | 'once';
	/**
	 * Prefer the shared WebGL2 host immediately rather than claiming one of the
	 * page's dedicated per-canvas context slots. Recommended for small UI
	 * widgets (`FluidButton`, `FluidText`) so full-size simulations keep
	 * zero-copy dedicated contexts while widgets reuse cached shaders.
	 * Construct-only: read once at mount; later changes are ignored.
	 */
	preferSharedContext?: boolean;
	/**
	 * Automatically pause the animation loop when the canvas is not
	 * visible — either scrolled out of the viewport or on a hidden
	 * browser tab. Resumes when visibility is restored. Default `true`.
	 *
	 * This is lighter than `lazy`: the WebGL context stays alive (no
	 * recompile pause on resume) but the RAF loop stops, freeing CPU
	 * and GPU cycles. When both `lazy` and `autoPause` are set, `lazy`
	 * takes precedence for scroll visibility (full teardown), while
	 * `autoPause` still handles tab-level visibility (Page Visibility API).
	 * Construct-only: read once at mount; later changes are ignored.
	 */
	autoPause?: boolean;
	/**
	 * Custom UI rendered when WebGL is permanently unavailable (no WebGL,
	 * or no half-float texture support). Receives the typed failure
	 * `reason`. Takes precedence over {@link poster}. Transient failures
	 * (e.g. hitting the browser's live-context limit) do NOT trigger it —
	 * those stay blank and retry on the next reconcile — EXCEPT in `reveal`
	 * mode, where any failure (including transient) surfaces the fallback,
	 * because the transparent reveal canvas would otherwise expose the
	 * covered content. A frame that throws at runtime evicts the
	 * engine and surfaces this fallback with reason `render-failed` (and one
	 * `onError` call); it is not retried.
	 */
	fallback?: Snippet<[{ reason: WebGLUnavailableReason }]>;
	/**
	 * Static image shown (object-fit: cover) when WebGL is permanently
	 * unavailable and no {@link fallback} snippet is provided. A graceful
	 * still of what the animation would have rendered.
	 */
	poster?: string;
	/**
	 * Alt text for the {@link poster} image. Defaults to `''` (decorative) —
	 * the poster is a graceful still of a decorative visual, so it is not
	 * announced unless you describe it. Set this when the poster conveys
	 * meaning a screen-reader user needs.
	 */
	posterAlt?: string;
	/**
	 * Visually-hidden message for the default fallback, discoverable (not
	 * announced) by assistive tech when WebGL is permanently unavailable. It
	 * is rendered for the `backColor`-fill fallback AND alongside a
	 * {@link poster} (since the dead canvas is `aria-hidden`), but NOT for a
	 * custom {@link fallback} snippet (which owns its own semantics). Set `''`
	 * to suppress for a purely decorative instance. Default: "This animation
	 * requires WebGL, which isn't available in your browser."
	 */
	fallbackText?: string;
	/**
	 * Called after the engine is constructed and its first frame is
	 * scheduled. Fires again whenever a `lazy` instance rebuilds its engine.
	 * A throwing callback is caught and logged.
	 */
	onReady?: () => void;
	/**
	 * Called when engine construction fails — a {@link WebGLUnavailableError}
	 * (check `.reason`) or any other initialization error such as a shader
	 * compile failure. Also fires for transient failures that the component
	 * retries. A throwing callback is caught and logged.
	 */
	onError?: (error: Error) => void;
}

/**
 * Props for `<FluidBackground />`: a full-viewport fluid canvas behind page
 * content that flows around DOM elements matched by `exclude`. Accepts every
 * {@link FluidConfig} field; unset fields use background-friendly defaults.
 */
export interface FluidBackgroundProps
	extends FluidConfig,
		Pick<FluidProps, 'fallback' | 'poster' | 'posterAlt' | 'fallbackText' | 'onReady' | 'onError'> {
	/** Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. */
	maxPixelRatio?: number | null;
	/**
	 * CSS selector for elements within the content slot to exclude
	 * from the fluid. Matched elements become "holes" — the fluid
	 * pools around them. Queried on scroll, resize, and DOM mutation.
	 * Example: `".card, .sidebar"`
	 *
	 * An element can instead publish a non-rectangular outline with
	 * `data-fluid-exclude-path` (SVG path data) and `data-fluid-exclude-viewbox`
	 * (`"x y w h"`, default `"0 0 100 100"`). The path is fitted into the
	 * element's bounding box (centred, uniform scale) and only that silhouette
	 * is excluded, so fluid can flow through its gaps. Elements with the
	 * attribute are used whether or not they match `exclude`. Publishers nested
	 * inside an element matched by `exclude` are ignored (the rectangle already
	 * covers them). `excludePad` and `excludeRadius` do not apply to outlines.
	 */
	exclude?: string;
	/** Border radius of exclusion zones in CSS px. Default 16. */
	excludeRadius?: number;
	/** Padding around exclusion zones in CSS px. Default 0. */
	excludePad?: number;
	/** Class applied to the outer wrapper div. */
	class?: string;
	/** Inline style applied to the outer wrapper div. */
	style?: string;
	/** Page content rendered above the fluid canvas. */
	children?: Snippet;
}

/**
 * Props for `<FluidDistortion />`: the pointer warps an image like liquid
 * glass. Accepts every {@link FluidConfig} field. Where a wrapper prop maps
 * 1:1 onto a config field, the config name is preferred and the old name stays
 * as a deprecated alias; if both are given the config name wins.
 */
export interface FluidDistortionProps
	extends FluidConfig,
		Pick<FluidProps, 'fallback' | 'poster' | 'posterAlt' | 'fallbackText' | 'onReady' | 'onError'> {
	/** Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. */
	maxPixelRatio?: number | null;
	/**
	 * URL of the image to distort. Required.
	 * The image is loaded asynchronously and uploaded as a WebGL texture.
	 */
	src: string;
	/**
	 * How strongly the chosen field warps the image UV coordinates.
	 * 0 = no distortion, 1 = very strong. Default 0.4.
	 * @deprecated Use `distortionPower`; it wins when both are set. Will be removed in 2.0.
	 */
	strength?: number;
	/**
	 * How much distortion dye each pointer interaction injects.
	 * Higher values create more dramatic warping per gesture.
	 * Default 24.
	 */
	intensity?: number;
	/**
	 * How the image fits the canvas.
	 * - `'cover'`: image fills the canvas, cropping if needed (default)
	 * - `'contain'`: full image visible, may have empty borders
	 * @deprecated Use `distortionFit`; it wins when both are set. Will be removed in 2.0.
	 */
	fit?: 'cover' | 'contain';
	/**
	 * Scale factor for the image. Values > 1 zoom out (more image
	 * visible, less edge smearing during distortion). Values < 1
	 * zoom in. Default 1.0.
	 * @deprecated Use `distortionScale`; it wins when both are set. Will be removed in 2.0.
	 */
	scale?: number;
	/**
	 * Enable automatic Lissajous curve animation before user interaction.
	 * Creates a gentle, continuous distortion effect. Stops on the first
	 * pointer/touch event. Default false.
	 * @deprecated Use `autoAnimate`; it wins when both are set. Will be removed in 2.0.
	 */
	autoDistort?: boolean;
	/**
	 * Speed multiplier for the auto-distort animation. Higher values
	 * make the Lissajous curve trace faster. Default 1.0.
	 * @deprecated Use `autoAnimateSpeed`; it wins when both are set. Will be removed in 2.0.
	 */
	autoDistortSpeed?: number;
	/**
	 * Enable automatic Lissajous curve animation before user interaction.
	 * Creates a gentle, continuous distortion effect. Stops on the first
	 * pointer/touch event. Default false.
	 */
	autoAnimate?: boolean;
	/**
	 * Speed multiplier for the auto animation. Higher values make the
	 * Lissajous curve trace faster. Default 1.0.
	 */
	autoAnimateSpeed?: number;
	/**
	 * Number of random high-velocity splats injected at startup.
	 * Creates a chaotic distortion that settles into the undistorted
	 * image over ~1 second. Set to 0 to start undistorted.
	 * Default 20.
	 *
	 * Kept under this name on purpose: the inherited `initialSplatCount` still
	 * means the engine's random opening splats (default 0 here), which is a
	 * different thing.
	 */
	initialSplats?: number;
	/**
	 * Extra canvas pixels beyond each visible edge. The canvas
	 * extends invisibly by this amount so the fluid velocity field
	 * doesn't bounce at the content boundaries. The image is mapped
	 * to the visible sub-region only — no extra cropping.
	 * Default 60.
	 */
	bleed?: number;
	/** Optional fixed width in CSS pixels. Omit to fill the parent container. */
	width?: number;
	/** Optional fixed height in CSS pixels. Omit to fill the parent container. */
	height?: number;
	/**
	 * Defer engine creation until the container enters the viewport.
	 * Recommended on pages with many instances. Default false.
	 */
	lazy?: boolean | 'once';
	/**
	 * Automatically pause when not visible. Default true.
	 */
	autoPause?: boolean;
	/** Class applied to the outer wrapper div. */
	class?: string;
	/** Inline style applied to the outer wrapper div. */
	style?: string;
	/**
	 * Content rendered behind the distorted image. Visible where the
	 * image has transparent regions or at edges when using `contain` fit.
	 *
	 * **Note:** The canvas sits on top of the content. Interactive elements
	 * (links, buttons) inside children will not receive pointer events
	 * because the canvas layer intercepts them.
	 */
	children?: Snippet;
}

/**
 * Props for `<FluidReveal />`: the pointer scratches away a cover layer to
 * reveal the children beneath. Accepts every {@link FluidConfig} field. Where a
 * wrapper prop maps 1:1 onto a config field, the config name is preferred and
 * the old name stays as a deprecated alias; if both are given the config name
 * wins. In this mode `densityDissipation` is a per-frame multiplier.
 */
export interface FluidRevealProps
	extends FluidConfig,
		Pick<FluidProps, 'fallback' | 'poster' | 'posterAlt' | 'fallbackText' | 'onReady' | 'onError'> {
	/** Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. */
	maxPixelRatio?: number | null;
	/**
	 * How easily areas reveal. Multiplier on dye intensity before
	 * the power curve. Higher = less dye needed. Default 0.1.
	 * @deprecated Use `revealSensitivity`; it wins when both are set. Will be removed in 2.0.
	 */
	sensitivity?: number;
	/**
	 * Power exponent for the reveal alpha curve. Higher values create
	 * a crisper edge (more binary), lower values create a softer
	 * gradient with wider fringes. Default 0.5.
	 * @deprecated Use `revealCurve`; it wins when both are set. Will be removed in 2.0.
	 */
	curve?: number;
	/**
	 * Solid color of the reveal cover layer (visible before scratching).
	 * RGB components in 0–1 linear range. Default white `{ r: 1, g: 1, b: 1 }`.
	 * @deprecated Use `revealCoverColor`; it wins when both are set. Will be removed in 2.0.
	 */
	coverColor?: RGB;
	/**
	 * Accent color of the reveal fringe (visible at scratch edges).
	 * RGB components in 0–1 linear range. Default deep navy `{ r: 0.05, g: 0.16, b: 0.32 }`.
	 * @deprecated Use `revealAccentColor`; it wins when both are set. Will be removed in 2.0.
	 */
	accentColor?: RGB;
	/**
	 * Fringe color at the outer edge of the reveal boundary, between
	 * cover and accent. Creates a two-tone fringe. RGB components in
	 * 0–1 linear range. Default soft blue `{ r: 0.6, g: 0.7, b: 0.85 }`.
	 * @deprecated Use `revealFringeColor`; it wins when both are set. Will be removed in 2.0.
	 */
	fringeColor?: RGB;
	/**
	 * Whether revealed areas gradually fade back to covered.
	 * `true` → multiplicative dissipation 0.995 (slow fade-back).
	 * `false` → multiplicative dissipation 1.0 (permanent reveal).
	 * Overridden by `fadeSpeed` if both are provided.
	 * Default `true`.
	 */
	fadeBack?: boolean;
	/**
	 * Explicit density dissipation value (multiplicative).
	 * 1.0 = permanent reveal, 0.99 = slow fade-back, 0.9 = fast fade.
	 * Takes precedence over `fadeBack` when provided.
	 * @deprecated Use `densityDissipation`, which means exactly the same in this
	 * component (multiplicative, 1 = permanent). `fadeSpeed` still wins over it
	 * for compatibility. Will be removed in 2.0.
	 */
	fadeSpeed?: number;
	/**
	 * Enable automatic Lissajous curve animation before user interaction.
	 * The animation injects dye along a smooth path, gradually revealing
	 * content. Stops on the first pointer/touch event. Default `false`.
	 * @deprecated Use `autoAnimate`; it wins when both are set. Will be removed in 2.0.
	 */
	autoReveal?: boolean;
	/**
	 * Speed multiplier for the auto-reveal animation. Higher values
	 * make the Lissajous curve trace faster. Default `1.0`.
	 * @deprecated Use `autoAnimateSpeed`; it wins when both are set. Will be removed in 2.0.
	 */
	autoRevealSpeed?: number;
	/**
	 * Enable automatic Lissajous curve animation before user interaction.
	 * The animation injects dye along a smooth path, gradually revealing
	 * content. Stops on the first pointer/touch event. Default `false`.
	 */
	autoAnimate?: boolean;
	/**
	 * Speed multiplier for the auto animation. Higher values make the
	 * Lissajous curve trace faster. Default `1.0`.
	 */
	autoAnimateSpeed?: number;
	/** Optional fixed width in CSS pixels. Omit to fill the parent container. */
	width?: number;
	/** Optional fixed height in CSS pixels. Omit to fill the parent container. */
	height?: number;
	/**
	 * Defer engine creation until the container enters the viewport.
	 * Recommended on pages with many instances. Default `false`.
	 */
	lazy?: boolean | 'once';
	/**
	 * Automatically pause when not visible. Default `true`.
	 */
	autoPause?: boolean;
	/** Class applied to the outer wrapper div. */
	class?: string;
	/** Inline style applied to the outer wrapper div. */
	style?: string;
	/**
	 * Content rendered behind the fluid mask, revealed by interaction.
	 *
	 * **Note:** The canvas sits on top of the content for alpha compositing.
	 * Interactive elements (links, buttons) inside children will not receive
	 * pointer events because the canvas layer intercepts them. Use FluidReveal
	 * for visual/decorative content. `pointerInput={false}` disables only the
	 * inner Fluid input, not this wrapper's pointer handler or canvas interception.
	 */
	children?: Snippet;
}

/**
 * Props for `<FluidStick />`: dye clings to a text or SVG-path mask while the
 * fluid flows freely around it. Accepts every {@link FluidConfig} field. Where
 * a wrapper prop maps 1:1 onto a config field, the config name is preferred and
 * the old name stays as a deprecated alias; if both are given the config name
 * wins. In this mode `densityDissipation` is a per-frame multiplier.
 */
export interface FluidStickProps
	extends FluidConfig,
		Pick<FluidProps, 'fallback' | 'poster' | 'posterAlt' | 'fallbackText' | 'onReady' | 'onError'> {
	/** Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. */
	maxPixelRatio?: number | null;
	/** Text to render as the sticky mask. `d` takes precedence if both are set. */
	text?: string;
	/** CSS font string for text mode. Default `'bold 72px sans-serif'`. */
	font?: string;
	/** SVG path data for the sticky mask. */
	d?: string;
	/** viewBox for path mode. Default `[0, 0, 100, 100]`. */
	maskViewBox?: [number, number, number, number];
	/** Fill rule for path mode. Default `'nonzero'`. */
	maskFillRule?: 'nonzero' | 'evenodd';
	/** Mask rasterization resolution. Default 512. */
	maskResolution?: number;
	/** Blur radius on the mask (mask pixels). Default 4. */
	maskBlur?: number;
	/**
	 * How much of the mask texture the text fills (text mode only).
	 * 0.9 = text fills 90% of the texture (default). Use smaller
	 * values when combining with a container shape (e.g. 0.5 to fit
	 * text inside a circle). Default 0.9.
	 */
	maskPadding?: number;
	/**
	 * How strongly dye dissipation is reduced on the mask.
	 * 0 = no effect, 1 = dye never fades on mask. Default 0.95.
	 * @deprecated Use `stickyStrength`; it wins when both are set. Will be removed in 2.0.
	 */
	strength?: number;
	/**
	 * Artificial pressure on the mask to push fluid around it.
	 * 0 = no effect. Default 0.15.
	 * @deprecated Use `stickyPressure`; it wins when both are set. Will be removed in 2.0.
	 */
	stickyPressureAmount?: number;
	/**
	 * Splat intensity multiplier on the mask. Default 2.0.
	 * @deprecated Use `stickyAmplify`; it wins when both are set. Will be removed in 2.0.
	 */
	amplify?: number;
	/**
	 * Enable automatic Lissajous curve animation. Splats trace
	 * a path to deposit dye on the mask before user interaction.
	 * Default `true`.
	 */
	autoAnimate?: boolean;
	/** Speed multiplier for auto-animation. Default 2.0. */
	autoAnimateSpeed?: number;
	/**
	 * How many seconds auto-animation runs before stopping.
	 * Once stopped, off-mask dye fades away, revealing the sticky shape.
	 * 0 = run indefinitely (until user interacts). Default 5.0.
	 */
	autoAnimateDuration?: number;
	/** Optional fixed width in CSS pixels. */
	width?: number;
	/** Optional fixed height in CSS pixels. */
	height?: number;
	/** Defer engine creation until visible (`'once'` mounts once and auto-pauses). Default false. */
	lazy?: boolean | 'once';
	/** Auto-pause when not visible. Default true. */
	autoPause?: boolean;
	/** Prefer the shared WebGL2 host rather than consuming a dedicated context slot. Default false. */
	preferSharedContext?: boolean;
	/** Class applied to the outer wrapper. */
	class?: string;
	/** Inline style applied to the outer wrapper. */
	style?: string;
}

/**
 * Props for `<FluidText />`: fluid confined inside text letterforms on a
 * transparent canvas. Accepts every {@link FluidConfig} field. `minContrast`
 * defaults to 4.5 so the letters stay legible on the page.
 */
export interface FluidTextProps
	extends FluidConfig,
		Pick<FluidProps, 'fallback' | 'poster' | 'posterAlt' | 'fallbackText' | 'onReady' | 'onError'> {
	/** Maximum physical pixels per CSS pixel. Default null (native DPR); pass 2 to cap. */
	maxPixelRatio?: number | null;
	/** The text to render as fluid-filled letterforms. */
	text: string;
	/**
	 * CSS font string for the mask rasterization.
	 * Default `'bold 100px "Helvetica Neue", Arial, sans-serif'`.
	 */
	font?: string;
	/** Mask rasterization resolution. Default 512. */
	maskResolution?: number;
	/** Optional fixed height in CSS pixels. */
	height?: number;
	/** Defer engine creation until visible (`'once'` mounts once and auto-pauses). Default false. */
	lazy?: boolean | 'once';
	/** Auto-pause when not visible. Default true. */
	autoPause?: boolean;
	/** Prefer the shared WebGL2 host rather than consuming a dedicated context slot. Default true. */
	preferSharedContext?: boolean;
	/** Class applied to the outer wrapper. */
	class?: string;
	/** Inline style applied to the outer wrapper. */
	style?: string;
}

/* ---------------------------------------------------------------------------
 * InkPaper: pigment on paper.
 * ------------------------------------------------------------------------- */

/** Brush for {@link InkPaperProps.brush}. Omitted fields keep their current value. */
export interface InkBrush {
	/** Brush radius in CSS px at full pressure. Default 23; clamped to 2–120. */
	size?: number;
	/** Water per dab relative to the default load. Default 1; clamped to 0.1–3. */
	water?: number;
	/**
	 * Index into `pigments` for every stroke, or `null` (default) to pick up the
	 * next pigment after each pause.
	 */
	pigment?: number | null;
}

export interface InkPaperProps extends Omit<import('svelte/elements').HTMLAttributes<HTMLDivElement>, 'children'> {
	/**
	 * Paper colour, any CSS colour (normalised to opaque sRGB over white). Also
	 * the fallback background. Default `#f4ecdc`.
	 */
	paper?: string;
	/** Up to four pigment colours (`#rgb`/`#rrggbb`), mixed subtractively. */
	pigments?: string[];
	/** Brush settings; omitted fields keep their defaults. See {@link InkBrush}. */
	brush?: InkBrush;
	/** Seeds the paper grain and the opening wash. Default 1. */
	seed?: number;
	/**
	 * Content above the paper. Descendants marked `data-ink-resist` stay dry
	 * (pigment meets their border-radius outline); focusing or hovering a
	 * `data-ink-wick` descendant blooms pigment around it (an integer
	 * value picks the pigment).
	 */
	children?: Snippet;
}

/* ------------------------------------------------------------------------ */
/*              FluidButton (liquid-glass fluid-filled button)              */
/* ------------------------------------------------------------------------ */

/** Curated liquid-glass material & optical filter presets for `<FluidButton>`. */
export type FluidButtonVariant =
	| 'glass'
	| 'primary'
	| 'secondary'
	| 'frosted'
	| 'paper'
	| 'obsidian'
	| 'prismatic'
	| 'milk'
	| 'neon'
	| 'subtle';

/** Button contour; drives both CSS border-radius and WebGL glass containerShape. */
export type FluidButtonShape = 'pill' | 'squircle' | 'rounded' | 'square' | 'circle';

/** Sizing scale for `<FluidButton>`. */
export type FluidButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

/** Internal fluid animation energy level. */
export type FluidButtonMotion = 'hover' | 'ambient' | 'energetic' | 'still';

/** Built-in fluid dye palette presets for `<FluidButton>`. */
export type FluidButtonPalette =
	| 'auto'
	| 'amber'
	| 'copper'
	| 'ocean'
	| 'aurora'
	| 'sunset'
	| 'monochrome'
	| 'prismatic';

/** Composable optical CSS filter overrides applied to the liquid-glass core. */
export interface FluidButtonFilter {
	/** Internal fluid Gaussian blur in px (e.g. 6 for frosted liquid glass). */
	blur?: number;
	/** Fluid color saturation multiplier (e.g. 0.3 for washed-out secondary buttons). */
	saturate?: number;
	/** Fluid brightness multiplier (1 = neutral). */
	brightness?: number;
	/** Fluid contrast multiplier (1 = neutral). */
	contrast?: number;
	/** Fluid layer opacity 0–1. */
	opacity?: number;
	/** CSS backdrop-filter blur in px behind the translucent glass shell. */
	backdropBlur?: number;
	/** Hue rotation in degrees. */
	hueRotate?: number;
}

/**
 * Interactive liquid-glass fluid button. Renders a native `<button>` (or `<a>`
 * when `href` is supplied) backed by a live glass-refracted Navier-Stokes fluid
 * surface on the shared WebGL2 host. Falls back cleanly without WebGL.
 */
export interface FluidButtonProps
	extends Omit<import('svelte/elements').HTMLAttributes<HTMLElement>, 'children'> {
	/** Material / optical filter preset. Default `'glass'`. */
	variant?: FluidButtonVariant;
	/** Contour geometry. Default `'pill'`. */
	shape?: FluidButtonShape;
	/** Padding and typography scale. Default `'md'`. */
	size?: FluidButtonSize;
	/** Fluid motion behavior. Default `'hover'` (calm at rest, wakes on pointer). */
	motion?: FluidButtonMotion;
	/**
	 * Run the WebGL fluid inside the lens. Default `true`. `false` keeps the
	 * liquid-glass bezel lens, rim, sheen, resting liquid wash and CSS click ring
	 * but never creates a fluid engine: for dense UIs (toolbars, card actions)
	 * where dozens of live surfaces would cost frame time. Read at mount.
	 */
	fluid?: boolean;
	/**
	 * Glass alpha: opacity (0–1) of the glass tint laid over everything seen
	 * through the lens (backdrop and fluid), under the label. Raise it when text
	 * sits on the button; keep it low for icon / visual "glass blob" buttons.
	 * Default: the variant's own tint.
	 */
	glassAlpha?: number;
	/**
	 * Frostiness in CSS px of blur: one axis that drives the backdrop blur, the
	 * lens's post-refraction frost and the fluid blur together. `0` is clear
	 * glass. Explicit `filter.backdropBlur` / `filter.blur` still win.
	 * Default: the variant's own frost.
	 */
	frostiness?: number;
	/** Dye color scheme, or `'auto'` to follow the variant. Default `'auto'`. */
	palette?: FluidButtonPalette;
	/** Custom 0–1 RGB splat colors overriding `palette`. */
	colors?: RGB[];
	/** Base fluid canvas background color (0–255 RGB) overriding the variant. */
	backColor?: RGB;
	/** Composable optical filter overrides (blur, saturate, brightness, contrast, opacity, backdropBlur, hueRotate). */
	filter?: FluidButtonFilter;
	/** Highlighted / selected toggle state (e.g. active tab, chip, or toggle button). */
	active?: boolean;
	/** Subtle pointer-tracking specular sheen and tactile press. Default `true`. */
	magnetic?: boolean;
	/** WebGL glass refraction strength (0–1). Overrides variant default. */
	glassRefraction?: number;
	/** WebGL glass rim reflectivity (0–1). Overrides variant default. */
	glassReflectivity?: number;
	/** WebGL chromatic edge dispersion (0–1). Overrides variant default. */
	glassChromatic?: number;
	/** WebGL glass edge thickness (0–0.2). Overrides variant default. */
	glassThickness?: number;
	/** Vorticity confinement curl. Overrides variant default. */
	curl?: number;
	/** Velocity viscosity (0–0.2). Overrides variant default. */
	viscosity?: number;
	/** Pointer wake & click burst impulse multiplier. Default `1`. */
	splatStrength?: number;
	/** Enable glow bloom on bright fluid regions. Overrides variant default. */
	bloom?: boolean;
	/** Defer WebGL initialization until visible (`'once'` mounts once and auto-pauses). Default `'once'`. */
	lazy?: boolean | 'once';
	/** Deterministic PRNG seed for initial fluid state. */
	seed?: number;
	/** Maximum physical DPR for the button canvas. Default `1.5`. */
	maxPixelRatio?: number | null;
	/** When set, renders a native `<a>` link instead of `<button>`. */
	href?: string;
	/** Link target (only used when `href` is set). */
	target?: string;
	/** Link rel (only used when `href` is set). */
	rel?: string;
	/** Native button type (only used when `href` is omitted). Default `'button'`. */
	type?: 'button' | 'submit' | 'reset';
	/** Disabled state for `<button>`. */
	disabled?: boolean;
	/** Button or link label/icon content. */
	children?: Snippet;
}

/* ------------------------------------------------------------------------ */
/*              Liquid controls (height-field surface)          */
/* ------------------------------------------------------------------------ */

/** `'auto'` follows the page colour behind the control. */
export type LiquidTone = 'light' | 'dark' | 'auto';

/**
 * A real `<button>`; every native attribute is forwarded. `type` defaults to `'button'`.
 * @deprecated Prefer {@link FluidButtonProps} (`<FluidButton>`) for liquid-glass fluid buttons.
 */
export interface LiquidButtonProps extends HTMLButtonAttributes {
	/** Palette. Default `'auto'`. */
	tone?: LiquidTone;
	/** Label content, drawn by the DOM above the liquid. */
	children?: Snippet;
}

/** One choice in a {@link LiquidSegmentedProps} group. */
export interface LiquidSegmentedOption {
	/** Value written to `bind:value` and passed to `onchange` when selected. Unique within the group. */
	value: string;
	/** Visible text of the segment, also its accessible name. */
	label: string;
}

/**
 * `<fieldset>` of native radios; the selected option carries a liquid lens.
 * Other attributes go to the `<fieldset>`.
 */
export interface LiquidSegmentedProps
	extends Omit<import('svelte/elements').HTMLFieldsetAttributes, 'children' | 'onchange' | 'name' | 'class' | 'disabled'> {
	options: LiquidSegmentedOption[];
	/** Selected value (`bind:value`). */
	value?: string;
	/** Radio group name; unique on the page. */
	name: string;
	/** Visible group label (`<legend>`). */
	legend: string;
	/** Palette. Default `'auto'`. */
	tone?: LiquidTone;
	disabled?: boolean;
	/** Class applied to the `<fieldset>`. */
	class?: string;
	/** Called with the new value after a user selection. Exceptions are caught and logged. */
	onchange?: (value: string) => void;
}

/* ------------------------------------------------------------------------ */
/*           Liquid drop zone and caustics (height-field surface)*/
/* ------------------------------------------------------------------------ */

/**
 * A `<label>` around a visually hidden native `<input type="file">`: keyboard,
 * touch and pen use the browser's picker. Other attributes go to the `<label>`.
 */
export interface LiquidDropZoneProps extends Omit<import('svelte/elements').HTMLLabelAttributes, 'children'> {
	/** Native `accept` list; dropped files are filtered by it too. */
	accept?: string;
	/** Allow more than one file. Default `false` (a drop keeps the first match). */
	multiple?: boolean;
	/** Visible text; `children` replaces it. Default `'Choose a file or drop it here'`. */
	label?: string;
	children?: Snippet;
	/** Picked or dropped files (never empty). Exceptions are caught and logged. */
	onfiles?: (files: File[]) => void;
	/** Polite live-region text for a result. Default: `'1 file selected'` / `'N files selected'`. */
	announce?: (files: File[]) => string;
	/** Palette. Default `'auto'`. */
	tone?: LiquidTone;
	disabled?: boolean;
	/** Native input `name`, for form submission. */
	name?: string;
}

/** Native checkbox switch with a sliding height-field liquid lens. */
export interface LiquidToggleProps extends Omit<import('svelte/elements').HTMLInputAttributes, 'type' | 'role' | 'aria-checked' | 'onchange' | 'children'> {
	/** On/off (`bind:checked`). Default `false`. */
	checked?: boolean;
	/** Liquid palette and native fallback. Default `'auto'`. */
	tone?: LiquidTone;
	disabled?: boolean;
	/** Called with the new state after a user toggle. Exceptions are caught and logged. */
	onchange?: (checked: boolean) => void;
	/** Visible label, part of the switch's accessible name. */
	children?: Snippet;
}

/** Caustic light (dark tone) or a soft caustic shading net (light tone) over live content. */
export interface LiquidCausticsProps extends Omit<import('svelte/elements').HTMLAttributes<HTMLDivElement>, 'children'> {
	/** Palette. Default `'auto'` (from the page colour behind the block). */
	tone?: LiquidTone;
	/**
	 * Strength 0–1. Default 0.75. Always clamped so body text (the block's
	 * `color`) keeps ≥ 4.5:1 against its measured background.
	 */
	intensity?: number;
	children?: Snippet;
}

// ---- Preset component props (re-exported by each preset .svelte module) ----

/**
 * Props every preset forwards to its inner `<Fluid />`: sizing, styling, seed,
 * `lazy`, hover splats, accessible label and background colour. Everything
 * else is pinned by the preset. `seed` here is a plain forwarded value; the
 * component picks a random one when omitted.
 */
export type PresetBaseProps = Pick<
	FluidProps,
	| 'width'
	| 'height'
	| 'maxPixelRatio'
	| 'maxFps'
	| 'class'
	| 'style'
	| 'seed'
	| 'lazy'
	| 'splatOnHover'
	| 'aria-label'
	| 'backColor'
	| 'transparent'
>;

/** {@link PresetBaseProps} plus `pointerInput`, for presets whose scene is interactive by default (default `true`). */
export type InteractivePresetProps = PresetBaseProps & Pick<FluidProps, 'pointerInput'>;

/** Props consumed by `<FrameFluid />`. Corner radii merge over the pinned frame geometry. */
export type FrameFluidProps = PresetBaseProps & { innerCornerRadius?: number; outerCornerRadius?: number };

/** Props consumed by `<GasFlare />`. Sizing/seed/styling are forwarded; flare geometry and plume behavior are pinned. */
export type GasFlareProps = InteractivePresetProps;

/** Props consumed by `<LavaLamp />`. Sizing/seed/styling are forwarded; all other physics props are hard-coded. */
export type LavaLampProps = PresetBaseProps;

/** Props consumed by `<InkInWater />`. */
export type InkInWaterProps = PresetBaseProps;

/** Props consumed by `<Venturi />`. Sizing/seed/styling are forwarded; all physics props are pinned. */
export type VenturiProps = InteractivePresetProps;

/** Props consumed by `<Toroidal />`. Sizing/seed/styling are forwarded; all other physics props are hard-coded. */
export type ToroidalProps = PresetBaseProps;

/** Props consumed by `<Plasma />`. Sizing/seed/styling are forwarded, and `backColor` may be overridden so the preset adapts to its host page; all other physics props are hard-coded. */
export type PlasmaProps = PresetBaseProps;

/** Visual opening/palette mode for `<Afterglow />`. */
export type AfterglowVariant = 'splats' | 'marbling' | 'thermal';

/**
 * Props consumed by `<Afterglow />`: a homogeneous multi-splat "Big Bang"
 * opening that cools asymptotically into a locked, MacCormack-crisp tapestry.
 * Hover stirs velocity-only; click-drag paints fine ribbons with whisper
 * anti-whiteout cooling that re-locks on release.
 */
export type AfterglowProps = InteractivePresetProps & {
	/**
	 * - `'splats'` (default): stratified giant colliding multi-splats that cool smoothly into a locked tapestry.
	 * - `'marbling'`: procedural cosmic-silk RGB marbling (`initialFill`) with AgX tone mapping.
	 * - `'thermal'`: procedural energy field mapped through a hot-white → gold → crimson → indigo ramp.
	 */
	variant?: AfterglowVariant;
	/** Override pointer interaction mode (`'hybrid'` default, `'stir'`, or `'splat'`). */
	pointerMode?: import('./engine-types.js').PointerMode;
	/** Whisper density dissipation active only while click-dragging splats (`0.06` default; `null` disables). */
	interactionDensityDissipation?: number | null;
	/** Gentle bounded ambient curl drift after lock-in (`0` = settle-on-idle default). */
	ambientDrift?: number;
	/** Opening backdrop colour (0–255 RGB) held briefly before fading to `backColor` to avoid a dark-to-white load flash. */
	initialBackColor?: RGB | null;
	/** Seconds to hold and smooth-fade `initialBackColor` into `backColor`. */
	initialBackColorDuration?: number;
};

/** Props consumed by `<FuzzyLiquid />`. */
export type FuzzyLiquidProps = InteractivePresetProps;

/** Props consumed by `<Aurora />`. */
export type AuroraProps = PresetBaseProps;

/** Props consumed by `<TeslaValve />`. Sizing/seed/styling are forwarded; valve geometry and flow settings are pinned. */
export type TeslaValveProps = InteractivePresetProps & {
	/**
	 * CSS colour for the solid wall region outside the black SVG channel. Default `'transparent'`.
	 * With exactly `'transparent'` the valve publishes its channel outline (not its wall islands)
	 * to an enclosing `<FluidBackground>`, so background fluid flows through the wall area and
	 * collides with the channel silhouette. Any other colour publishes nothing.
	 */
	wallColor?: string;
};

/** Props consumed by `<CircularFluid />`. */
export type CircularFluidProps = PresetBaseProps;

/** Props consumed by `<FrozenSwirl />`. */
export type FrozenSwirlProps = PresetBaseProps;

/** Props consumed by `<SvgPathFluid />`. */
export type SvgPathFluidProps = PresetBaseProps;

/** Props consumed by `<AnnularFluid />`. */
export type AnnularFluidProps = PresetBaseProps;

/** Props consumed by `<Karman />`. Sizing/seed/styling are forwarded; all physics is pinned. */
export type KarmanProps = InteractivePresetProps;

/* ------------------------------------------------------------------------ */
/*                 Enamel text (compliant enamel)                */
/* ------------------------------------------------------------------------ */

/**
 * A native `<span>` whose text is shaded as soft, molded enamel; a press
 * dents it and it relaxes. Put it inside your heading: the heading supplies
 * the role. Other attributes go to the `<span>`.
 */
export interface EnamelTextProps extends Omit<import('svelte/elements').HTMLAttributes<HTMLSpanElement>, 'children' | 'color'> {
	/** Display text: short, plain (one line or a few wrapped lines). */
	text: string;
	/** Studio lighting. Default `'auto'` (follows the page colour). */
	tone?: LiquidTone;
	/** Enamel body colour, any CSS colour. Default: the inherited text colour. */
	color?: string;
}

/* ------------------------------------------------------------------------ */
/*             MetaballButton (Rayleigh-Lamb liquid droplet)                */
/* ------------------------------------------------------------------------ */

/** Size scale for `<MetaballButton>`. */
export type MetaballButtonSize = 'sm' | 'md' | 'lg';

/**
 * Props for `<MetaballButton />`: a native `<button>` (or `<a href>` when
 * `href` is supplied) backed by a Rayleigh-Lamb capillary metaball droplet on
 * the shared WebGL2 host. Without WebGL2 it renders as a plain styled native
 * button.
 */
export interface MetaballButtonProps extends Omit<HTMLButtonAttributes, 'children' | 'style' | 'class'> {
	/** Physical capillary material preset. Default `'water'`. */
	material?: MetaballMaterial;
	/** Optical surface appearance. Default `'glass'`. */
	look?: MetaballLook;
	/** Cursor interaction with the droplet rim. Default `'attract'`. */
	cursorMode?: MetaballCursorMode;
	/** Rest contour geometry. Default `'pill'`. */
	shape?: MetaballShape;
	/** Size preset (`'sm' | 'md' | 'lg'`). Default `'md'`. */
	size?: MetaballButtonSize;
	/** Page lighting tone (`'auto'` measures the page behind the button). Default `'auto'`. */
	tone?: LiquidTone;
	/** Enable Plateau-Rayleigh neck pinch-off and capillary recoil when pulling past breakup. Default `true`. */
	pinchOff?: boolean;
	/**
	 * Enable material-aware rim splatter when the cursor slashes across the button
	 * faster than `pinchSpeedThreshold` (requires `pinchOff: true`). Water and
	 * mercury shed fine micro-droplets; jelly wobbles elastically; honey resists
	 * atomization. Default `true`.
	 */
	splatter?: boolean;
	/**
	 * Pointer speed boundary (CSS px/s) separating slow, deliberate meniscus draws
	 * (which grow a full pinched bead + neck satellites) from high-speed slashes
	 * (which skip big-bead pinch-off and shed rim splatter instead). Default `520`.
	 */
	pinchSpeedThreshold?: number;
	/**
	 * Gravitational acceleration on pinched-off droplets competing with cursor
	 * magnetic attraction. `false` / `0` disables gravity (default); `true` applies
	 * smooth downward gravity (~0.19g at 96 CSS PPI for legible arcing falls);
	 * a finite number scales downward gravity; `{ x, y }` supplies a custom
	 * DOM acceleration vector in CSS px/s² (`y > 0` is down).
	 */
	gravity?: boolean | number | Vec2;
	/**
	 * Render pinched-off droplets in a lightweight floating viewport canvas so they
	 * remain visible across component boundaries and `overflow: hidden` ancestors.
	 * Default `true`.
	 */
	escapeBounds?: boolean;
	/** Optional tint color (RGB 0–1 linear or `#rrggbb` hex string). */
	accent?: RGB | string;
	/** Frequency multiplier on natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. */
	stiffness?: number;
	/** Multiplier on viscous mode damping (0.25–3.0). Default `1`. */
	damping?: number;
	/** Multiplier on cursor pull/repel coupling (0–2.0). Default `1`. */
	pull?: number;
	/** Canvas overflow bleed in CSS px around the button for tethers and ripples. Default `56`. */
	bleed?: number;
	/** Render as an `<a>` element instead of a `<button>`. */
	href?: string;
	/** Anchor `target` attribute (only used with `href`). */
	target?: string;
	/** Anchor `rel` attribute (only used with `href`). */
	rel?: string;
	/** Called whenever a Plateau-Rayleigh neck pinch-off snaps. */
	onpinchoff?: (info: { angle: number; count: number }) => void;
	/** Extra CSS classes on the outer button/link element. */
	class?: string;
	/** Inline CSS style on the outer button/link element. */
	style?: string;
	/** Button label / icon content. */
	children?: Snippet;
}

/** Semantic HTML element tag supported by {@link LiquidContainerProps} and {@link MetaballContainerProps}. */
export type ContainerTag = 'div' | 'nav' | 'section' | 'aside' | 'header' | 'footer' | 'article';

/**
 * Props for `<LiquidContainer />`: a generalized, non-clickable Liquid Glass
 * fluid-filled container (`<div>`, `<nav>`, `<section>`, `<aside>`, etc.)
 * combining Snell's-law convex bezel refraction with an optional shared-host
 * Navier-Stokes fluid interior. All interactive descendants inside the slot
 * remain natively clickable and focusable.
 */
export interface LiquidContainerProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'style' | 'class'> {
	/** Semantic wrapper element tag. Default `'div'`. */
	as?: ContainerTag;
	/** Visual surface & optics preset. Default `'glass'`. */
	variant?: FluidButtonVariant;
	/** Container silhouette & WebGL bezel geometry. Default `'rounded'`. */
	shape?: FluidButtonShape;
	/** Explicit corner radius in CSS px overriding the shape default. */
	radius?: number;
	/** Fluid motion behavior. Default `'hover'` (zero-GPU resting path, wakes on pointer). */
	motion?: FluidButtonMotion;
	/** Run live WebGL fluid inside the glass lens. Default `true`. */
	fluid?: boolean;
	/** React to pointer movement with rim sheen and fluid wakes. Default `true`. */
	interactive?: boolean;
	/** Opacity (0–1) of the glass tint over the lens and fluid. */
	glassAlpha?: number;
	/** Frostiness in CSS px of blur driving backdrop frost and fluid blur together. */
	frostiness?: number;
	/** Dye color scheme, or `'auto'` to follow the variant. Default `'auto'`. */
	palette?: FluidButtonPalette;
	/** Custom 0–1 RGB splat colors overriding `palette`. */
	colors?: RGB[];
	/** Base fluid canvas background color (0–255 RGB) overriding the variant. */
	backColor?: RGB;
	/** Composable optical filter overrides. */
	filter?: FluidButtonFilter;
	/** WebGL glass refraction strength (0–1). */
	glassRefraction?: number;
	/** WebGL glass rim reflectivity (0–1). */
	glassReflectivity?: number;
	/** WebGL chromatic edge dispersion (0–1). */
	glassChromatic?: number;
	/** WebGL glass edge thickness (0–0.2). */
	glassThickness?: number;
	/** Vorticity confinement curl. */
	curl?: number;
	/** Velocity viscosity (0–0.2). */
	viscosity?: number;
	/** Pointer wake impulse multiplier. Default `0.75`. */
	splatStrength?: number;
	/** Enable glow bloom on bright fluid regions. */
	bloom?: boolean;
	/** Defer WebGL initialization until visible (`'once'` mounts once and auto-pauses). Default `'once'`. */
	lazy?: boolean | 'once';
	/** Deterministic PRNG seed for initial fluid state. */
	seed?: number;
	/** Maximum physical DPR for the container canvas. Default `1.5`. */
	maxPixelRatio?: number | null;
	/** Additional CSS class on the outer container element. */
	class?: string;
	/** Additional inline CSS styles on the outer container element. */
	style?: string;
	/** Container slot content. */
	children?: Snippet;
}

/**
 * Props for `<MetaballContainer />`: a generalized, non-clickable Rayleigh-Lamb
 * capillary metaball container (`<div>`, `<nav>`, `<section>`, `<aside>`, etc.)
 * on the shared WebGL2 host — ideal for Liquid Glass navbars, floating docks,
 * toolbars, and cards. Unlike `<MetaballButton />`, it is not a clickable button,
 * keeps interior links and controls steady by default (`deformContent: false`),
 * and defaults to non-pinching liquid glass (`pinchOff: false`).
 */
export interface MetaballContainerProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'style' | 'class'> {
	/** Semantic wrapper element tag. Default `'div'`. */
	as?: ContainerTag;
	/** Physical capillary material preset. Default `'water'`. */
	material?: MetaballMaterial;
	/** Optical surface appearance. Default `'glass'`. */
	look?: MetaballLook;
	/** Cursor interaction with the container rim. Default `'attract'`. */
	cursorMode?: MetaballCursorMode;
	/** Rest contour geometry. Default `'pill'`. */
	shape?: MetaballShape;
	/** Explicit corner radius in CSS px overriding the shape default. */
	radius?: number;
	/** Page lighting tone (`'auto'` measures the page behind the container). Default `'auto'`. */
	tone?: LiquidTone;
	/** React to cursor proximity/motion along the container rim. Default `true`. */
	interactive?: boolean;
	/** Apply subtle capillary translation/squash to slotted content. Default `false` (keeps nav links and controls steady). */
	deformContent?: boolean;
	/** Apply frosted backdrop blur inside the glass container contour when `look === 'glass'`. Default `true`. */
	backdropFrost?: boolean;
	/** Enable Plateau-Rayleigh neck pinch-off when pulling past breakup. Default `false`. */
	pinchOff?: boolean;
	/** Enable rim splatter on high-speed slashes (requires `pinchOff: true`). Default `false`. */
	splatter?: boolean;
	/** Pointer speed boundary (CSS px/s) separating deliberate draws from high-speed slashes. Default `520`. */
	pinchSpeedThreshold?: number;
	/** Gravitational acceleration on pinched-off droplets. Default `false`. */
	gravity?: boolean | number | Vec2;
	/** Render pinched-off droplets in a floating viewport portal canvas. Default `true`. */
	escapeBounds?: boolean;
	/** Optional tint color (RGB 0–1 linear or `#rrggbb` hex string). */
	accent?: RGB | string;
	/** Frequency multiplier on natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. */
	stiffness?: number;
	/** Multiplier on viscous mode damping (0.25–3.0). Default `1`. */
	damping?: number;
	/** Multiplier on cursor pull/repel coupling (0–2.0). Default `0.55`. */
	pull?: number;
	/** Canvas overflow bleed in CSS px around the container for capillary meniscus/ripples. Default `28`. */
	bleed?: number;
	/** Maximum physical DPR for the container canvas. Default `1.5`. */
	maxPixelRatio?: number | null;
	/** Called whenever a Plateau-Rayleigh neck pinch-off snaps. */
	onpinchoff?: (info: { angle: number; count: number }) => void;
	/** Additional CSS class on the outer container element. */
	class?: string;
	/** Additional inline CSS styles on the outer container element. */
	style?: string;
	/** Container slot content. */
	children?: Snippet;
}

