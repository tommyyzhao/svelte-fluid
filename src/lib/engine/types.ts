/*
 * svelte-fluid — Svelte component prop types (re-exports engine types)
 * Derivative work of WebGL-Fluid-Simulation by Pavel Dobryakov (c) 2017, MIT.
 * https://github.com/PavelDoGreat/WebGL-Fluid-Simulation
 */

import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes, HTMLCanvasAttributes } from 'svelte/elements';
import type { WebGLUnavailableReason } from './gl-support.js';
import type { ContainerShape, FluidConfig, FluidHandle, RGB, StickyMask } from './engine-types.js';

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
	 * Defer engine creation until the container enters the viewport,
	 * and tear it down when it leaves. Frees the WebGL context for
	 * other instances on dense pages, at the cost of a shader-recompile
	 * pause when scrolled back into view. Default `false` (immediate
	 * instantiation) so the library default matches naive usage.
	 *
	 * Recommended `true` for any page with more than ~6 simultaneous
	 * `<Fluid />` instances. Browsers cap WebGL contexts at 8–16 per
	 * tab, so dense layouts hit the ceiling otherwise.
	 *
	 * The IntersectionObserver uses `rootMargin: 50px` so the engine
	 * comes alive shortly before it would be visible, hiding the
	 * recompile pause behind the user's scroll momentum while
	 * minimizing simultaneous context creation.
	 *
	 * Construct-only: read once at mount; later changes are ignored.
	 */
	lazy?: boolean;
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
	 */
	exclude?: string;
	/** Border radius of exclusion zones in CSS px. Default 16. */
	excludeRadius?: number;
	/** Padding around exclusion zones in CSS px. Default 4. */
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
	lazy?: boolean;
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
	lazy?: boolean;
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
	/** Defer engine creation until visible. Default false. */
	lazy?: boolean;
	/** Auto-pause when not visible. Default true. */
	autoPause?: boolean;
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
	/** Defer engine creation until visible. Default false. */
	lazy?: boolean;
	/** Auto-pause when not visible. Default true. */
	autoPause?: boolean;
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
/*              Liquid controls (height-field surface)          */
/* ------------------------------------------------------------------------ */

/** `'auto'` follows the page colour behind the control. */
export type LiquidTone = 'light' | 'dark' | 'auto';

/** A real `<button>`; every native attribute is forwarded. `type` defaults to `'button'`. */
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
	'width' | 'height' | 'maxPixelRatio' | 'maxFps' | 'class' | 'style' | 'seed' | 'lazy' | 'splatOnHover' | 'aria-label' | 'backColor'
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

/** Props consumed by `<Aurora />`. */
export type AuroraProps = PresetBaseProps;

/** Props consumed by `<TeslaValve />`. Sizing/seed/styling are forwarded; valve geometry and flow settings are pinned. */
export type TeslaValveProps = InteractivePresetProps;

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

