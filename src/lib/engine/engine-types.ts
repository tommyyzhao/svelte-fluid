/*
 * svelte-fluid — framework-agnostic engine types
 */

/** Display tone map selector. See {@link FluidConfig.toneMapping}. */
export type ToneMapping = 'neutral' | 'agx' | 'none';

/** Pointer interaction mode. See {@link FluidConfig.pointerMode}. */
export type PointerMode = 'splat' | 'stir' | 'hybrid';

/** Easing curve for the initial density-dissipation ramp. See {@link FluidConfig.initialDensityDissipationCurve}. */
export type DissipationCurve = 'linear' | 'easeOut' | 'exp' | 'step';

/** Spatial distribution for opening random splats. See {@link FluidConfig.initialSplatDistribution}. */
export type InitialSplatDistribution = 'random' | 'stratified';

/** Ordinary dye advection scheme. See {@link FluidConfig.dyeAdvection}. */
export type DyeAdvection = 'semilagrangian' | 'maccormack' | 'marbled';

/** How pointer and imperative dye splats combine with existing dye. See {@link FluidConfig.dyeMixMode}. */
export type DyeMixMode = 'additive' | 'paint';

/** Seeding mode for {@link InitialFillConfig}. */
export type InitialFillMode = 'palette' | 'energy';

/**
 * Single-pass procedural opening fill that saturates the fluid canvas at t = 0
 * without Poisson clumping or dark corners. Pair with an initial dissipation
 * ramp and `densityDissipation: 0` (plus `toneMapping: 'agx'` or `colorRamp`)
 * for a homogeneous incandescent "Big Bang" opening that cools gently into a
 * rich, locked tapestry.
 */
export interface InitialFillConfig {
	/**
	 * - `'palette'` (default): multi-octave RGB marbling seeded from `colors`
	 *   and lifted toward `hotColor`, cooling across the filmic shoulder into
	 *   rich layered hues.
	 * - `'energy'`: scalar energy field (R = G = B) designed for `colorRamp`
	 *   display mapping, guaranteeing zero grey mudding under arbitrary stirring.
	 */
	mode?: InitialFillMode;
	/** Peak incandescent color blended into the opening fill (0–1 linear RGB). Default white `{ r: 1, g: 1, b: 1 }`. */
	hotColor?: RGB;
	/**
	 * Harmonic tapestry palette (0–1 linear RGB, up to 6 stops) that emerges as
	 * the opening cools. Omitted uses a luminous cosmic-silk default palette.
	 */
	colors?: ReadonlyArray<RGB>;
	/**
	 * Opening HDR amplitude headroom. Values ~2.2–3.5 saturate the filmic or
	 * ramp hot plateau at t = 0 for a smooth homogeneous glow before cooling.
	 * Default 2.6.
	 */
	intensity?: number;
	/** Spatial frequency of the latent tapestry folds in canvas-height cycles. Default 2.2. */
	scale?: number;
	/** Latent fold separation amplitude (0–1) revealed as the field cools. Default 0.45. */
	contrast?: number;
	/** Initial divergence-free curl swirl speed (texels/s) aligned with the folds. Default 18. */
	swirl?: number;
}

/** Sizing and tiling mode for {@link FluidConfig.revealCoverImageUrl}. */
export type RevealCoverFit = 'cover' | 'contain' | 'tile';

/**
 * RGB triple. The unit range depends on the field that takes it:
 *
 * - **0–255** (CSS-style): {@link FluidConfig.backColor},
 *   {@link FluidConfig.contrastColor}, {@link FluidConfig.obstructionColor}.
 * - **0–1** (linear): splat colours ({@link PresetSplat.color},
 *   {@link FluidHandle.splat}, `autoSplatColor`) and the reveal colours
 *   (`revealCoverColor`, `revealAccentColor`, `revealFringeColor`). Values
 *   above 1 are valid HDR and read as bloom highlights.
 * - CSS colour strings (not `RGB`): `InkPaper` and `EnamelText` colour props.
 *
 * Each field documents its own range.
 */
export interface RGB {
	r: number;
	g: number;
	b: number;
}

/**
 * Two-component vector; units depend on the field. Positions use normalized UV;
 * source velocity uses simulation texels/s, acceleration uses texels/s².
 * Positive y is upward.
 */
export interface Vec2 {
	x: number;
	y: number;
}

/** Where flow-scene velocity comes from: simulated (`live`), a supplied grid (`prescribed`), or both (`hybrid`). */
export type FlowMode = 'live' | 'prescribed' | 'hybrid';
/** An edge either blocks fluid (`wall`) or lets it leave and enter freely (`open`). */
export type FlowBoundaryKind = 'wall' | 'open';
/** Shape of a {@link FlowSource}. */
export type FlowSourceKind = 'point' | 'line' | 'rect';
/** Strength profile across a line or rect source. */
export type FlowProfile = 'uniform' | 'parabolic';
/** Name of a scalar field carried by the flow. `temperature` and `ink` are conventional; any string is accepted. */
export type FlowScalarName = 'temperature' | 'ink' | string;
/** Scalar advection variant. See {@link FlowScalarField.advection}. */
export type FlowAdvection = 'standard' | 'low-dissipation';
/** Field a {@link FlowVisualization} colours by. */
export type FlowVisualizationField = 'dye' | 'speed' | 'pressure' | 'temperature' | 'scalar';
/** Colour ramp used by {@link FlowVisualization.transfer}. */
export type FlowTransfer = 'fire' | 'water' | 'ink' | 'viridis' | 'cfd';

/** Per-edge boundary kind for a flow scene. Omitted edges keep the default. */
export interface FlowBoundary {
	left?: FlowBoundaryKind;
	right?: FlowBoundaryKind;
	top?: FlowBoundaryKind;
	bottom?: FlowBoundaryKind;
}

/** Periodic velocity gain for a {@link FlowSource}, clocked by solver time (pauses with the solver). */
export interface FlowPulse {
	/** Solver seconds per pulse. Finite, > 0. */
	period: number;
	/** Gain between pulses, 0-1. Default 0. Peak gain is always 1. */
	floor?: number;
	/** Raised-cosine exponent; larger = narrower pulse. Finite, >= 1. Default 12. */
	sharpness?: number;
}

/** Cycles a {@link FlowSource}'s dye through `colors` (linear RGB interpolation, wrapping), clocked by solver time. */
export interface FlowDyeCycle {
	/** At least two finite, non-negative colours. */
	colors: ReadonlyArray<RGB>;
	/** Solver seconds per full cycle. Finite, > 0. */
	period: number;
}

interface FlowSourceBase {
	/** Relax supplied dye/scalars toward a fixed composition; velocity stays additive. Default false. */
	inflow?: boolean;
	/** Raw velocity injected every frame, in the same units as {@link PresetSplat.dx}. */
	velocity?: Vec2;
	/** RGB dye injected every frame. Components use the same 0-1/HDR range as {@link PresetSplat.color}. */
	dye?: RGB;
	/** Scales `velocity` by gain(t) = floor + (1 - floor) * max(0, cos(2 * pi * t / period)) ^ sharpness. Dye and scalars stay constant. */
	pulse?: FlowPulse;
	/** Overrides `dye` when set. */
	dyeCycle?: FlowDyeCycle;
	/** Named scalar values injected every frame, e.g. `{ temperature: 1 }` or `{ ink: 0.8 }`. */
	scalars?: Partial<Record<FlowScalarName, number>>;
	/**
	 * Source strength in "full-strength frames per second". Default 60 means
	 * the configured velocity/dye/scalar values are applied once per 60 Hz frame.
	 */
	rate?: number;
	/** Gaussian splat radius in the same public units as `splatRadius`. Defaults to the component's `splatRadius`. */
	radius?: number;
	/** Optional profile across line/rect sources. Default `uniform`. */
	profile?: FlowProfile;
}

export type FlowSource =
	| (FlowSourceBase & { kind: 'point'; x: number; y: number })
	| (FlowSourceBase & {
			kind: 'line';
			from: Vec2;
			to: Vec2;
			thickness?: number;
	  })
	| (FlowSourceBase & {
			kind: 'rect';
			x: number;
			y: number;
			width: number;
			height: number;
	  });

export interface FlowOutlet {
	edge: 'left' | 'right' | 'top' | 'bottom';
	/** Normalized interval along the outlet edge. Defaults to 0. */
	from?: number;
	/** Normalized interval along the outlet edge. Defaults to 1. */
	to?: number;
	/** Edge-zone width in UV units. Default 0.035. */
	width?: number;
	/** Multiplier applied to dye in the outlet zone. Default 0. */
	clearDye?: number;
	/** Whether to damp velocity in the outlet zone. Default false. */
	clearVelocity?: boolean;
	/**
	 * How `clearVelocity` treats velocity in the outlet zone.
	 * 'damp' (default): multiply by a fixed factor (legacy; removes flux).
	 * 'relax': relax the normal component toward its per-section fluid mean and damp the
	 * tangential component, preserving flux through the outlet.
	 */
	velocity?: 'damp' | 'relax';
	/** Relaxation rate for `velocity: 'relax'`, per second. Default 10. */
	relaxRate?: number;
	/** Whether to damp scalar fields in the outlet zone. Default true. */
	clearScalars?: boolean;
}

export interface FlowScalarField {
	name: FlowScalarName;
	/** Dimensionless thermal diffusion, using the viscosity resolution convention. Omitted = off; explicit 0 preallocates the optional solve for allocation-free hot updates. */
	diffusivity?: number;
	/** Positive integer Jacobi iterations for conduction. Default 40. Check convergence for your grid/dt. */
	diffusionIterations?: number;
	/** Thermal wall condition, including closed canvas edges. Default insulated; open edges have zero diffusive flux. */
	wall?: 'insulated' | 'isothermal';
	/** Net optically thin radiative heat loss at inlet temperature, per second. Default 0. */
	radiativeCooling?: number;
	/** Inlet/ambient absolute temperature ratio (at least 1.01 for float precision). Default 6. */
	temperatureRatio?: number;
	/** Scalar dissipation. Defaults to `densityDissipation` semantics. */
	dissipation?: number;
	/** `low-dissipation` reduces explicit scalar dissipation; it is not MacCormack/BFECC advection. Default `standard`. */
	advection?: FlowAdvection;
	/** Display color used by scalar visualization transfer functions. */
	color?: RGB;
	/** Input range mapped into visualization. Default `[0, 1]`. */
	range?: [number, number];
}

export type FlowForce =
	| {
			kind: 'disturbance';
			/** Peak acceleration in velocity units per second (same units as pressureGradient.vector). */
			acceleration: number;
			/** UV rectangle where the forcing acts; cos² taper to zero at its edges. Default whole domain. */
			region?: { x: number; y: number; width: number; height: number };
			/** Correlation time in seconds of simulation time. */
			correlationTime: number;
			/** Spatial scale in canvas-height units. */
			scale: number;
			/** Integer seed 0–65535. Default 704. */
			seed?: number;
	  }
	| { kind: 'gravity'; vector: Vec2 }
	| { kind: 'pressureGradient'; vector: Vec2 }
	| {
			kind: 'buoyancy';
			scalar: FlowScalarName;
			direction?: Vec2;
			strength: number;
			ambient?: number;
	  };

export interface FlowGridField {
	width: number;
	height: number;
	/** Row-major values. Velocity grids use x/y pairs; scalar grids use one value per cell. */
	data: ArrayLike<number>;
	/** Decode scale for normalized texture uploads. Default 1. */
	scale?: number;
	/**
	 * Optional immutable-data revision. Increment or replace it when reusing the
	 * same `data` object with changed values so `setConfig()` knows to re-upload.
	 */
	version?: number | string;
}

export type PrescribedFlowField = {
	kind: 'grid';
	velocity?: FlowGridField;
	scalars?: Partial<Record<FlowScalarName, FlowGridField>>;
};

export interface FlowVisualization {
	/** Linear-light salt emission from temperature; replaces dye display/field overlay and feeds bloom. Opt-in. */
	emission?: { scalar: FlowScalarName; intensity: number; excitation: number };
	/**
	 * Beer–Lambert transmission: dye RGB becomes three species concentrations.
	 * `absorbance[s]` is species s's RGB optical depth per unit concentration.
	 * `backlight` is linear RGB radiance (default white). All values finite, nonnegative.
	 * Encodes linear transmission to sRGB once; ignores bloom, sunrays, shading,
	 * specular and tone mapping. Mutually exclusive with emission; reveal/distortion
	 * take precedence. Turning it on or off recompiles the display shader and
	 * reallocates concentration targets; coefficient values are hot-updatable.
	 * MacCormack also corrects concentration RGB.
	 */
	absorption?: { absorbance: [RGB, RGB, RGB]; backlight?: RGB };
	colorBy?: FlowVisualizationField;
	scalar?: FlowScalarName;
	/** Add a small display-only glow from either speed or the selected scalar. */
	glowBy?: 'speed' | 'scalar' | 'none';
	/** Color transfer function. `cfd` maps low→high as blue→cyan→green→yellow→red for velocity/pressure plots. */
	transfer?: FlowTransfer;
	/** Optional raw field range mapped to the selected transfer function before `scale` is applied. */
	range?: [number, number];
	scale?: number;
}

/**
 * Flow-scene controls for {@link FluidConfig.flow}: persistent sources, outlets,
 * scalar fields, forces, a prescribed velocity grid and field-aware
 * visualization. Every part is optional; `mode` picks where velocity comes from.
 * Changing `flow` at runtime recompiles the display shader and rebuilds any
 * prescribed-grid or scalar storage it needs.
 */
export interface FlowConfig {
	/** Viscous wall stencil. Default free-slip; no-slip needs nonzero viscosity. */
	walls?: 'free-slip' | 'no-slip';
	mode?: FlowMode;
	boundary?: FlowBoundary;
	sources?: ReadonlyArray<FlowSource>;
	outlets?: ReadonlyArray<FlowOutlet>;
	scalarFields?: ReadonlyArray<FlowScalarField>;
	forces?: ReadonlyArray<FlowForce>;
	prescribed?: PrescribedFlowField;
	visualization?: FlowVisualization;
	/** Passive streak visualization only, not concentration. Requires visualization.absorption. */
	tracers?: {
		/** Injection segments in UV; particles are emitted uniformly along each segment. */
		sources: ReadonlyArray<{ from: Vec2; to: Vec2; species: 0 | 1 | 2 }>;
		/** Ring capacity (particles). Default 262144. Presence/capacity rebuild tracer fields. */
		capacity?: number;
		/** Emission rate, particles per second of simulation time, shared across sources. Default 2048. */
		rate?: number;
		/** Splat Gaussian sigma in dye texels (minimum 0.25, maximum 4/3). Default 0.75. */
		sigma?: number;
	};
}

/**
 * Declarative initial splat. Consumed once at engine construction
 * (after the random initial splats), then forgotten. Used by preset
 * wrappers to paint a deterministic opening scene.
 *
 * Coordinates are normalized: x ∈ [0,1] (left → right),
 * y ∈ [0,1] (**bottom → top**, y-inverted from DOM space).
 *
 * `dx` / `dy` are raw velocity values written directly to the splat
 * shader uniform (in simulation texels per second). Unlike pointer-driven splats,
 * preset velocities are **not** multiplied by `splatForce` — pick the
 * absolute magnitude you want.
 *
 * `color` components are in **0–1** linear range; values above 1 are
 * valid and useful for HDR-style bloom highlights.
 */
export interface PresetSplat {
	x: number;
	y: number;
	dx: number;
	dy: number;
	color: RGB;
}

/**
 * Describes the shape of a fluid container. The simulation keeps fluid
 * within the shape — velocity has zero normal component at the wall and
 * dye cannot escape — rather than merely clipping the rendered output.
 *
 * Coordinates follow the same convention as splat positions:
 * `cx`/`cy` ∈ [0, 1] (left→right, bottom→top). `radius` is normalised
 * by canvas height: `radius: 0.45` gives a physical radius of 45% of
 * the canvas height, which fits comfortably inside landscape canvases.
 *
 * **`circle`** — fluid contained inside a circle. Everything outside is zeroed.
 *
 * **`frame`** — fluid flows everywhere *except* inside a rectangular cutout.
 * `halfW`/`halfH` are in UV space (0–1), so `halfW: 0.2` means the inner
 * rectangle extends 20% of canvas width on each side of `cx`.
 * Think of it as a picture frame: fluid fills the border region.
 * `innerCornerRadius` rounds the inner cutout corners.
 * `outerHalfW`/`outerHalfH`/`outerCornerRadius` define the outer boundary
 * (defaults to full canvas when omitted). Both boundaries are fluid-conforming.
 *
 * **`roundedRect`** — like `frame` but with rounded corners, and the fluid
 * stays *inside* the rounded rectangle rather than outside it.
 * `halfW`/`halfH` define the rectangle extents in UV space (same as `frame`),
 * and `cornerRadius` (also in UV space) controls how rounded the corners are.
 *
 * **`annulus`** — fluid contained within a circular ring between `innerRadius`
 * and `outerRadius`. Both radii are normalised by canvas height (same as
 * `circle`). Everything inside the inner circle and outside the outer circle
 * is zeroed. Aspect correction is applied, matching the `circle` type.
 *
 * **`svgPath`** — fluid contained within the filled region of an SVG path
 * string or Canvas 2D text. The shape is rasterized to a mask texture at
 * `maskResolution` (default 512). Two rasterization modes:
 *
 * - **Path mode** (`d`): uses `Path2D(d)` with `viewBox` mapping
 *   (default `[0, 0, 100, 100]`). Use `fillRule: 'evenodd'` for font
 *   outlines with counters.
 * - **Text mode** (`text`): uses `ctx.fillText()` with `font` (default
 *   `'bold 72px sans-serif'`). The text is centered in the mask texture.
 *   Great for fluid-filled letters without needing SVG path data.
 *
 * At least one of `d` or `text` must be provided. If both are given,
 * `d` takes precedence.
 */
export type ContainerShape =
	| { type: 'circle'; cx: number; cy: number; radius: number }
	| {
			type: 'frame';
			cx: number;
			cy: number;
			halfW: number;
			halfH: number;
			innerCornerRadius?: number;
			outerHalfW?: number;
			outerHalfH?: number;
			outerCornerRadius?: number;
	  }
	| {
			type: 'roundedRect';
			cx: number;
			cy: number;
			halfW: number;
			halfH: number;
			cornerRadius: number;
	  }
	| {
			type: 'annulus';
			cx: number;
			cy: number;
			innerRadius: number;
			outerRadius: number;
	  }
	| {
			type: 'svgPath';
			d?: string;
			text?: string;
			font?: string;
			viewBox?: [number, number, number, number];
			fillRule?: 'nonzero' | 'evenodd';
			maskResolution?: number;
	  };

/**
 * An interior obstacle the fluid flows around. Reuses the same svgPath/text
 * descriptor as {@link ContainerShape}'s `svgPath` variant, so the filled
 * region of `d` (or rasterized `text`) marks where fluid is *blocked* rather
 * than where it is *contained*.
 *
 * `offset` and `scale` place and size the obstruction in UV space (0–1,
 * bottom-to-top): `offset` shifts it after the base fit transform, `scale`
 * multiplies the fit scale (1 = fit as-is, 2 = double size, 0.5 = half).
 *
 * All obstructions in {@link FluidConfig.obstructions} are rasterized into a
 * single combined mask (their filled regions union together). This is
 * orthogonal to `containerShape`: the allowed fluid region is
 * `container × (1 − obstruction)`.
 */
export interface Obstruction {
	/** SVG path data string (path mode). Takes precedence over `text`. */
	d?: string;
	/** Text to rasterize as the obstruction (text mode). */
	text?: string;
	/** CSS font string for text mode. Default `'bold 72px sans-serif'`. */
	font?: string;
	/** viewBox for path mode. Default `[0, 0, 100, 100]`. */
	viewBox?: [number, number, number, number];
	/** Fill rule for path mode. Default `'nonzero'`. */
	fillRule?: 'nonzero' | 'evenodd';
	/** UV-space translation applied after the base fit transform. Default `{ x: 0, y: 0 }`. */
	offset?: { x: number; y: number };
	/** Multiplier on the base fit scale. Default 1. */
	scale?: number;
	/**
	 * How the `viewBox` maps onto the (non-square) canvas. Default `'contain'`.
	 * - `'contain'`: uniform-fit + center — shape-accurate, but letterboxes
	 *   into the canvas's narrower axis, leaving open margins. Best for
	 *   discrete obstacles placed via `offset`/`scale`.
	 * - `'fill'`: stretch each axis independently to fill the whole canvas at
	 *   any aspect (no margins). Best for canvas-spanning geometry like a maze
	 *   or a nozzle channel, where the fluid must be confined edge-to-edge and
	 *   injection coordinates must line up regardless of the card's shape.
	 *   Path mode only; text mode always centers.
	 */
	fit?: 'contain' | 'fill';
}

/**
 * Describes a sticky mask shape. The mask is rasterized to a texture and
 * used to modulate physics shaders so dye "sticks" to the masked region.
 *
 * Two rasterization modes:
 * - **Text mode** (`text`): uses `ctx.fillText()` with `font`.
 * - **Path mode** (`d`): uses `Path2D(d)` with `viewBox` mapping.
 *
 * At least one of `d` or `text` must be provided. If both are given,
 * `d` takes precedence (same as `ContainerShape.svgPath`).
 */
export interface StickyMask {
	/** SVG path data string. */
	d?: string;
	/** Text to rasterize as the mask. `d` takes precedence if both are supplied. */
	text?: string;
	/** CSS font string for text mode. Default `'bold 72px sans-serif'`. */
	font?: string;
	/** viewBox for path mode. Default `[0, 0, 100, 100]`. */
	viewBox?: [number, number, number, number];
	/** Fill rule for path mode. Default `'nonzero'`. */
	fillRule?: 'nonzero' | 'evenodd';
	/** Rasterization resolution (longest dimension). Default 512. */
	maskResolution?: number;
	/** Blur radius in mask pixels. Softens edges for smoother physics. Default 0. */
	blur?: number;
	/**
	 * How much of the mask texture the text fills (text mode only).
	 * 0.9 = text fills 90% of the texture (default). Use smaller values
	 * when combining with a container shape (e.g. 0.5 to fit inside a
	 * circle with radius 0.45). Ignored in path mode. Default 0.9.
	 */
	padding?: number;
}

/**
 * Public, camelCase fluid configuration. Every field is optional;
 * the engine fills in defaults at construction time.
 */
export interface FluidConfig {
	/** Velocity grid resolution. Default 128. */
	simResolution?: number;
	/** Dye grid resolution. Default 1024 (clamped to 512 if linear filtering is unsupported). */
	dyeResolution?: number;
	/**
	 * How fast dye fades. Default 1. The meaning depends on the mode. By default
	 * it is a rate: 0 keeps dye forever, larger fades faster. In `reveal` and
	 * `sticky` modes it is a per-frame multiplier instead: 1 keeps dye, 0.98
	 * fades 2% per frame, lower fades faster.
	 */
	densityDissipation?: number;
	/**
	 * Initial value for density dissipation, used during the first
	 * `initialDensityDissipationDuration` seconds. Linearly interpolates
	 * to `densityDissipation` over the duration, then holds steady.
	 *
	 * Useful when you want a vivid persistent scene
	 * (`densityDissipation: 0`) but the opening splats are bright enough
	 * to overwhelm the canvas — set a temporary higher dissipation that
	 * "burns in" the initial dye before locking to zero.
	 *
	 * Default: same as `densityDissipation` (no ramp).
	 */
	initialDensityDissipation?: number;
	/**
	 * Duration in seconds (simulation time) over which to ramp from
	 * `initialDensityDissipation` to `densityDissipation`. Default: 0
	 * (no ramp — `initialDensityDissipation` is ignored).
	 */
	initialDensityDissipationDuration?: number;
	/**
	 * Easing curve for the initial dissipation ramp.
	 * - `'linear'` (default): uniform linear interpolation from `initialDensityDissipation` to `densityDissipation`.
	 * - `'easeOut'`: quadratic ease-out into the steady-state value.
	 * - `'exp'`: smooth exponential decay tail (starts gently, drops rapidly across the first third, then whispers asymptoticaly to exact steady-state lock).
	 * - `'step'`: holds `initialDensityDissipation` for the full duration, then snaps to `densityDissipation`.
	 * Hot-updatable.
	 */
	initialDensityDissipationCurve?: DissipationCurve;
	/**
	 * Optional whisper density dissipation applied ONLY while a pointer is
	 * actively pressed and injecting splats (`pointerMode` `'splat'` or `'hybrid'`),
	 * immediately returning to `densityDissipation` on release. Prevents additive
	 * whiteout on locked (`densityDissipation: 0`) canvases while keeping new
	 * strokes permanently locked once released. Ignored when `handle.lockDecay()`
	 * is manually engaged. Default `null` (disabled). Hot-updatable.
	 */
	interactionDensityDissipation?: number | null;
	/**
	 * Optional peak-dye lock threshold (0–HDR linear RGB). When positive and
	 * `densityDissipation` is 0 (or lower than the initial dissipation), the
	 * engine monitors peak dye intensity via the GPU reduction pyramid and
	 * automatically locks decay to `0` as soon as the field cools to or below
	 * this target — guaranteeing a consistent locked tapestry across viewport
	 * sizes and initial intensities. Pass `null` (default) to disable. Hot-updatable.
	 */
	densityLockTarget?: number | null;
	/**
	 * Advection scheme for ordinary RGB dye. Default `'semilagrangian'`.
	 * `'maccormack'` enables Selle-limited 2nd-order MacCormack advection on
	 * ordinary dye, dramatically reducing numerical diffusion so locked-in
	 * (`densityDissipation: 0`) tapestries stay crisp through minutes of
	 * stirring. Capability-gated back to `'semilagrangian'` when linear
	 * filtering is unavailable. 'marbled' adds one dye-sized texture and
	 * gradually restores the first zero-decay colors during advection.
	 * New strokes fade back toward that pattern. Hot-updatable.
	 */
	dyeAdvection?: DyeAdvection;
	/**
	 * How dye splats combine with existing dye on the canvas.
	 * - `'additive'` (default): classic glowing fluid accumulation (`base + weight * color`).
	 * - `'paint'`: pigment-replacement blending (`mix(base, pigment, weight * alpha)`) like
	 *   acrylic pour / Ebru marbling — eliminates additive whiteout on `densityDissipation: 0`
	 *   canvases and lets darker pigments paint cleanly over bright clouds.
	 * Hot-updatable.
	 */
	dyeMixMode?: DyeMixMode;
	/**
	 * Optional 1D color ramp (2–8 RGB stops in 0–1 / HDR linear space, ordered
	 * from cool/low energy to hottest peak) applied in the display shader before
	 * shading, specular, tone mapping, and contrast checks. Maps dye luminance
	 * (from `colorRampRange`) smoothly along the ramp — making stirring
	 * mathematically immune to turning muddy grey. Toggling null ↔ non-null
	 * recompiles the display shader; updating stop colors is a hot uniform.
	 * Default `null`.
	 */
	colorRamp?: ReadonlyArray<RGB> | null;
	/**
	 * Input dye-luminance `[min, max]` range mapped across `colorRamp`.
	 * Default `[0, 1]`. Hot-updatable.
	 */
	colorRampRange?: [number, number];
	/**
	 * How pointer interaction affects the fluid.
	 * - `'splat'` (default): injects both velocity and dye/thickness on hover (if `splatOnHover`) and drag.
	 * - `'stir'`: injects velocity only — accelerates and swirls existing fluid
	 *   without introducing any new dye splats or thickness dose.
	 * - `'hybrid'`: hover stirs velocity-only (zero new dye, zero decay); press + drag
	 *   injects crisp splats (pair with `interactionDensityDissipation` to prevent whiteout).
	 * Hot-updatable.
	 */
	pointerMode?: PointerMode;
	/**
	 * Optional Gaussian radius override (NDC units, same scale as `splatRadius`)
	 * used when `pointerMode === 'stir'`. `null` (default) reuses `splatRadius`.
	 * Hot-updatable.
	 */
	stirRadius?: number | null;
	/**
	 * Optional impulse force override used when `pointerMode === 'stir'`.
	 * `null` (default) reuses `splatForce`. Hot-updatable.
	 */
	stirForce?: number | null;
	/**
	 * Gentle, bounded divergence-free curl drift (texels/s²).
	 * - `0` (default): settle-on-idle (fluid coasts to rest when untouched,
	 *   allowing the GPU settle detector to sleep at 0% idle GPU).
	 * - `> 0`: continuously breathes and swirls the fluid while softly capping
	 *   runaway velocity from vigorous cursor strokes.
	 * Hot-updatable.
	 */
	ambientDrift?: number;
	/**
	 * Single-pass procedural opening fill applied at construction and on
	 * `handle.reseed()`. Combines cleanly with `initialSplatCount: 0` for a
	 * homogeneous "Big Bang" start that cools into a rich tapestry. Default `null`.
	 */
	initialFill?: InitialFillConfig | null;
	/** How fast velocity fades. Default 0.2. */
	velocityDissipation?: number;
	/**
	 * Velocity advection scheme. Default `semilagrangian`.
	 *
	 * `maccormack` uses second-order velocity advection for crisper flow and
	 * structured scenes, but it can look angular/cubey on diffuse decorative dye.
	 * Ordinary dye/scalars remain semi-Lagrangian; opt-in thermal fields and emission/
	 * absorption concentration RGB receive a bounded, boundary-aware correction (thickness stays first-order). Devices without linear
	 * filtering are capability-gated back to `semilagrangian`.
	 *
	 * Construct-only: `setConfig()` ignores runtime changes.
	 */
	advectionScheme?: 'semilagrangian' | 'maccormack';
	/**
	 * Maximum simulated seconds per solver substep. Default 1/60.
	 * Pair with `substeps` for steadier high-speed or narrow-channel flows.
	 */
	maxTimeStep?: number;
	/**
	 * Minimum solver substeps per animation frame. Default 1.
	 * Higher values improve stability at the cost of extra GPU passes.
	 */
	substeps?: number;
	/**
	 * Dimensionless velocity diffusion. Default 0 (off).
	 * Implemented as an implicit Jacobi solve so small values remain stable.
	 */
	viscosity?: number;
	/** Jacobi iterations for the viscosity solve. Default 8. */
	viscosityIterations?: number;
	/**
	 * Tangential damping near interior obstruction masks. Default 0 (off).
	 * Approximates no-slip wall shear while preserving the existing mask model.
	 */
	wallFriction?: number;
	/** Width of the obstruction-adjacent wall-friction band in simulation cells. Default 1. */
	wallFrictionWidth?: number;
	/** Pressure solver weight. Default 0.8. */
	pressure?: number;
	/** Pressure solver iterations. Default 20. */
	pressureIterations?: number;
	/**
	 * Opt-in frame-time governor. When sustained live RAF frames exceed the
	 * internal budget, the engine sheds only hot-updatable quality settings: pressure
	 * iterations first, then solver substeps. It never auto-restores quality;
	 * call `setConfig()` with explicit values to raise them again. Ignored by
	 * deterministic `advance()` harness runs. Default false.
	 */
	autoPerformance?: boolean;
	/**
	 * Average live-frame duration, in milliseconds, that autoPerformance aims
	 * to stay at or below. Set approximately 33.33 for 30 Hz, 16.67 for 60 Hz,
	 * or 8.33 for 120 Hz. Default 1000/60. Hot-updatable.
	 */
	autoPerformanceTargetFrameMs?: number;
	/**
	 * Lower bound for autoPerformance pressure-iteration shedding.
	 * Default 8. Hot-updatable.
	 */
	autoPerformanceMinPressureIterations?: number;
	/**
	 * Lower bound for autoPerformance substep shedding.
	 * Default 1. Hot-updatable.
	 */
	autoPerformanceMinSubsteps?: number;
	/** Vorticity confinement strength. Default 30. */
	curl?: number;
	/**
	 * Adaptive confinement blend. `0` disables adaptive gating (legacy confinement
	 * magnitude); `1` fully gates the magnitude by local normalized vorticity.
	 * Note: confinement is independently attenuated next to solid boundaries (a fix
	 * so it no longer injects momentum into walls / fights projection), so output
	 * near obstructions differs from prior versions regardless of this value.
	 * Default 0. Hot-updatable.
	 */
	vorticityAdaptive?: number;
	/** Splat radius (NDC units). Default 0.15. */
	splatRadius?: number;
	/**
	 * Pointer stick-in-water coupling force (`2000` = 1.0x cursor speed target
	 * before Helmholtz pressure projection). Below `2000`, both target speed and
	 * coupling rate taper smoothly as `sqrt(force / 2000)` to 0; above `2000`,
	 * target speed scales linearly as `force / 2000`. Default 2200.
	 */
	splatForce?: number;
	/** Diffuse from independent deposited thickness; appearance intentionally differs from 0.8.0. Default true. */
	shading?: boolean;
	/**
	 * Dielectric surface highlight intensity, 0–1. Default 0 (opt-in).
	 * Uses the deposited-thickness unit normal, normalized Blinn-Phong and Schlick Fresnel.
	 * Independent of `shading`. Crossing zero recompiles only the display shader;
	 * positive intensity changes are hot uniforms, with no framebuffer allocation.
	 */
	specular?: number;
	/**
	 * Screen-space dye-layer refraction strength, 0–1. Default 0 (opt-in).
	 * Refracts the existing image in distortion mode or scene under glass;
	 * no effect on plain fluid/reveal or on DOM content behind the canvas.
	 * Crossing zero recompiles only the distortion display variant; positive
	 * changes are hot uniforms. Never allocates a scene texture of its own.
	 */
	refraction?: number;
	/**
	 * Rotate pointer/touch splat colors over time. Does not affect
	 * hand-authored `presetSplats` colors. Automatic splats use their
	 * own fresh generated colors unless `autoSplatColor` is set.
	 * Default true.
	 */
	colorful?: boolean;
	/** Color rotation rate (1/seconds). Default 10. */
	colorUpdateSpeed?: number;
	/**
	 * Maximum PRESENTED frames per second; simulation still advances every animation frame.
	 * Default 0 (present every frame; opt-in). Set 60 to halve presentation work on high-refresh displays. Hot-updatable.
	 * Negative/nonfinite values are ignored; undefined preserves the resolved value.
	 */
	maxFps?: number | null;
	/** Pause simulation stepping; RAF stays live and renders only after invalidation. Default false. */
	paused?: boolean;
	/**
	 * Background color in **0–255 RGB** (CSS-style). Normalized internally
	 * by `normalizeColor` before reaching the shader. Default
	 * `{ r: 0, g: 0, b: 0 }` (pure black).
	 *
	 * Example: `{ r: 222, g: 218, b: 215 }` is a warm silver.
	 *
	 * This differs from {@link PresetSplat.color} and {@link FluidHandle.splat},
	 * which use 0–1 linear colour. See {@link RGB} for the full table.
	 */
	backColor?: RGB;
	/**
	 * Optional opening background colour (0–255 RGB, same scale as `backColor`)
	 * used both for the pre-mount/SSR `<canvas>` CSS background (eliminating any
	 * dark-to-white flicker on load or re-ignite) and for the WebGL backdrop
	 * during the opening window before smoothly fading to `backColor` over
	 * {@link initialBackColorDuration} seconds. On opaque canvases this also
	 * tints overexposed dye highlights for as long as they remain bright.
	 * Default `null` (disabled).
	 */
	initialBackColor?: RGB | null;
	/**
	 * Duration in simulation seconds over which `initialBackColor` holds at the
	 * opening colour (~35% plateau) and then smoothstep-fades to `backColor`.
	 * Default `0` (skips the backdrop fade without disabling highlight tint, or falls back
	 * to `initialDensityDissipationDuration` when `initialBackColor` is set and
	 * `initialBackColorDuration` is omitted).
	 */
	initialBackColorDuration?: number;
	/** Render with transparent background (checkerboard fallback). Default false. */
	transparent?: boolean;
	/**
	 * When `transparent` is true alongside a `containerShape` or `obstructions`,
	 * paint `backColor` strictly inside the fluid region (`cmask`) while keeping
	 * the exterior, inner holes, and obstructed zones 100% transparent. Useful
	 * for floating dark-backed vessels (circles, rings, glyphs, nozzles) directly
	 * over a light page or `<FluidBackground>`. Default false.
	 */
	clipBackColor?: boolean;
	/**
	 * Minimum WCAG contrast ratio (1–21) against
	 * `contrastColor`. Pixels that miss it are lifted toward white (against a
	 * dark reference) or darkened keeping hue (against a light one) until they
	 * pass; passing pixels are untouched. Values ≤ 1 / `undefined` disable it,
	 * which is the `<Fluid>` default, so the 0.8.0 look is unchanged.
	 * `<FluidText>` defaults it to 4.5 (AA for all text sizes) using an outline halo. With a transparent
	 * canvas the reference is the page behind it, so set `contrastColor` to the
	 * real page colour (`<FluidText>` measures it for you); without one it does nothing. Enabling or disabling it recompiles
	 * the display shader; changing the value is a hot uniform.
	 */
	minContrast?: number;
	/**
	 * Reference colour for {@link FluidConfig.minContrast}, in **0–255 RGB**.
	 * No default: without it the correction is off (the engine cannot guess the
	 * page behind a transparent canvas, and a wrong guess paints the canvas grey).
	 * Set it to the page colour for a transparent canvas, or the text colour when
	 * text is drawn over an opaque fluid canvas (`<FluidBackground>` does this).
	 * Exception: an `outline` halo on an opaque canvas uses `backColor`.
	 */
	contrastColor?: RGB | null;
	/** Outline an svgPath mask (thin halo; interiors untouched, WebGL1 included) instead of correcting fill. FluidText defaults to outline. Changing it recompiles the display shader. */
	contrastMode?: 'floor' | 'outline';
	/**
	 * Display tone map for bright dye and bloom.
	 * - `'none'` (default): per-channel clip, exactly the 0.8.0 look.
	 * - `'neutral'`: Khronos PBR Neutral shoulder applied once in linear light.
	 *   Colours below it are unchanged; highlights roll off smoothly instead of
	 *   clipping to white.
	 * - `'agx'`: AgX filmic curve. Softer contrast and stronger highlight
	 *   desaturation, closer to a photographic look.
	 *
	 * Hot-updatable: changing it recompiles only the display program.
	 */
	toneMapping?: ToneMapping;
	/** Enable bloom effect. Default true. */
	bloom?: boolean;
	/** Bloom blur iterations. Default 8. */
	bloomIterations?: number;
	/** Bloom resolution. Default 256. */
	bloomResolution?: number;
	/** Bloom intensity. Default 0.8. */
	bloomIntensity?: number;
	/** Bloom luminance threshold. Default 0.6. */
	bloomThreshold?: number;
	/** Bloom soft-knee. Default 0.7. */
	bloomSoftKnee?: number;
	/** Enable sunrays effect. Default true. */
	sunrays?: boolean;
	/** Sunrays resolution. Default 196. */
	sunraysResolution?: number;
	/** Sunrays weight. Default 1. */
	sunraysWeight?: number;
	/** Minimum number of initial random splats. Default 5. */
	initialSplatCountMin?: number;
	/** Maximum number of initial random splats. Default 25. */
	initialSplatCountMax?: number;
	/** Exact initial splat count (overrides min/max if set). */
	initialSplatCount?: number;
	/**
	 * Optional radius override (same units as `splatRadius`) applied ONLY to
	 * opening splats (both random opening splats and `presetSplats`) at
	 * construction and `handle.reseed()`. Enables large opening plumes paired
	 * with crisp pointer strokes (`splatRadius: 0.09–0.24`) without runtime
	 * timers. Construct-only. Default `null` (reuses `splatRadius`).
	 */
	initialSplatRadius?: number | null;
	/**
	 * Optional aspect-balanced opening splat density (splats per square canvas,
	 * scaled cleanly for landscape and portrait aspect ratios and clamped to
	 * `[4, 64]`). When positive, overrides `initialSplatCount*` so small cards
	 * and ultrawide viewports achieve uniform opening coverage. Construct-only.
	 * Default `null` (disabled).
	 */
	initialSplatDensity?: number | null;
	/**
	 * Optional HDR intensity multiplier applied ONLY to opening splats at
	 * construction and `handle.reseed()` (default `null` = `1`). Values above `1`
	 * (e.g. `5–8`) overdrive the opening burst into a homogeneous pure-white
	 * clipped state (`min(r, g, b) > 1` everywhere) while preserving large
	 * per-channel chromatic ratios so cooling reveals vivid colored silk ribbons
	 * straight out of white instead of fading through gray. An explicit positive
	 * intensity also gives each random opening splat a minimum speed of 200.
	 * Construct-only.
	 */
	initialSplatIntensity?: number | null;
	/**
	 * Spatial distribution for opening splats.
	 * - `'random'` (default): seeded random placement. Dense white-hot openings
	 *   steer later splats into gaps. Each hue samples the full color wheel independently.
	 * - `'stratified'`: 2D golden-ratio R2 low-discrepancy placement with light
	 *   jitter for homogeneous edge-to-edge opening coverage with zero dark corners.
	 * Construct-only.
	 */
	initialSplatDistribution?: InitialSplatDistribution;
	/**
	 * Enable mouse / touch / pen input (Pointer Events). Default true.
	 * A canvas-target instance sets `touch-action: none` on its canvas only
	 * while this is true; otherwise touch scrolling is not blocked. Pen
	 * pressure scales splat force 0.5x-1.5x.
	 */
	pointerInput?: boolean;
	/**
	 * Where to attach pointer event listeners.
	 * - `'canvas'` (default): listens on the canvas element only.
	 * - `'window'`: listens on `window`, so pointer activity anywhere
	 *   on the page drives the simulation. Useful for background fluid
	 *   where the canvas is behind other content.
	 *
	 * When `'window'`, touch scrolling is never blocked. When `'canvas'`,
	 * drags that leave the canvas keep splatting until release.
	 * Hot-updatable.
	 */
	pointerTarget?: 'canvas' | 'window';
	/**
	 * When true, moving a mouse or pen over the canvas creates splats without
	 * requiring a press (never for touch). The splat velocity follows the cursor movement.
	 * Has no effect when `pointerInput` is false. Default false.
	 */
	splatOnHover?: boolean;
	/**
	 * When true, pressing down (clicking or tapping) emits an immediate gentle
	 * splat at the press point even without dragging. Holding and dragging
	 * continues the stroke normally. Default `false` on `<Fluid>` (`true` on
	 * `<FluidBackground>`). Hot-updatable.
	 */
	splatOnClick?: boolean;
	/**
	 * Dwell-to-hover activation delay in seconds (non-touch mouse/pen only).
	 * When positive and `splatOnHover` is `false`, holding the cursor still at
	 * one spot for `hoverDwellDelay` seconds activates hover autosplatting at
	 * the cursor; once the user starts moving again, hover splats continue for
	 * {@link FluidConfig.hoverDwellDuration} seconds before turning back off.
	 * `null` or `<= 0` disables dwell hover (default `null` on `<Fluid>`, `3` on
	 * `<FluidBackground>`). Hot-updatable.
	 */
	hoverDwellDelay?: number | null;
	/**
	 * How long (in seconds) dwell-activated hover splatting continues after the
	 * cursor begins moving before automatically returning to click/drag-only mode.
	 * Default `3`. Hot-updatable.
	 */
	hoverDwellDuration?: number;
	/**
	 * 32-bit unsigned integer seed for the deterministic PRNG. Construct-only.
	 * If omitted, the Svelte components pick a random seed once per mount and
	 * reuse it across resizes, so the same opening splats reappear. A bare
	 * `FluidEngine` given no seed also picks a random one; pass a fixed value
	 * for reproducible scenes.
	 */
	seed?: number;
	/**
	 * Reject a software/SwiftShader rendering path by passing
	 * `failIfMajorPerformanceCaveat` to the WebGL context. When `true` and only
	 * a software renderer is available, context creation fails and the component
	 * shows its WebGL fallback instead of animating on a slow CPU path.
	 *
	 * Off by default — many legitimate integrated GPUs would otherwise be
	 * misclassified. Construct-only (consumed once at context creation;
	 * `setConfig` ignores it).
	 */
	requireHardwareAcceleration?: boolean;
	/**
	 * Hand-crafted initial splats applied immediately after the random
	 * initial splats. Construct-only — `setConfig` ignores this field.
	 * Intended for preset wrapper components that paint a deterministic
	 * opening scene; combine with `initialSplatCount: 0` to suppress the
	 * random splats entirely. See {@link PresetSplat}.
	 */
	presetSplats?: ReadonlyArray<PresetSplat>;
	/**
	 * Automatic splat generation. Splats per second; 0 = disabled.
	 * Default 0. Hot-updatable.
	 */
	autoSplatRate?: number;
	/** Number of splats emitted each automatic burst. Default 1. Hot-updatable. */
	autoSplatCount?: number;
	/**
	 * Fixed color for automatic splats. Null = fresh random color for
	 * each splat via generateColor(). Components are in 0–1 linear range;
	 * the engine applies a 10× HDR multiplier before injecting.
	 * Default null. Hot-updatable.
	 */
	autoSplatColor?: RGB | null;
	/** X velocity for automatic splats (raw, NOT scaled by splatForce). Ignored when `autoSplatSwirl` is nonzero. Default 0. Hot-updatable. */
	autoSplatVelocityX?: number;
	/** Y velocity for automatic splats (raw, NOT scaled by splatForce). Negative = downward in DOM. Ignored when `autoSplatSwirl` is nonzero. Default 0. Hot-updatable. */
	autoSplatVelocityY?: number;
	/**
	 * Vertical center of the automatic splat spawn band, in 0–1
	 * (bottom-to-top): 0 = bottom edge, 0.5 = center, 1 = top edge.
	 * Default 0.5. Actual y positions also use `autoSplatBandHeight`.
	 * Hot-updatable.
	 */
	autoSplatCenterY?: number;
	/**
	 * Horizontal center of the automatic splat spawn band, in 0–1
	 * (left-to-right): 0 = left edge, 0.5 = center, 1 = right edge.
	 * Default 0.5. Actual x positions also use `autoSplatBandWidth`
	 * unless `autoSplatEvenX` is true. Hot-updatable.
	 */
	autoSplatCenterX?: number;
	/**
	 * When true, each burst uses equal x positions across the horizontal
	 * axis instead of random x positions. The `autoSplatCount` splats
	 * are spaced at `(i + 0.5) / count` for i in 0..count-1.
	 * Default false. Hot-updatable.
	 */
	autoSplatEvenX?: boolean;
	/**
	 * When non-zero, automatic splats receive orbital velocity around the
	 * container center (or canvas center if no container shape). Positive =
	 * counter-clockwise, negative = clockwise. This replaces
	 * `autoSplatVelocityX` / `autoSplatVelocityY`. The magnitude controls speed.
	 * Default 0. Hot-updatable.
	 */
	autoSplatSwirl?: number;
	/**
	 * Height of the automatic splat spawn band. The y-coordinate is
	 * `autoSplatCenterY + (random - 0.5) * autoSplatBandHeight`, clamped
	 * to [0, 1]. Default 0.1 (±5% of canvas height). Set to 0 for a
	 * single horizontal line or 2.0 for full-canvas coverage
	 * (useful with container shapes where the mask discards out-of-bounds
	 * splats naturally). Hot-updatable.
	 */
	autoSplatBandHeight?: number;
	/**
	 * Width of the automatic splat spawn band. The x-coordinate is
	 * `autoSplatCenterX + (random - 0.5) * autoSplatBandWidth`, clamped
	 * to [0, 1]. Default 1.0 (full canvas width). Set near 0 for a
	 * left/right inlet plume. Ignored when `autoSplatEvenX` is true.
	 * Hot-updatable.
	 */
	autoSplatBandWidth?: number;
	/**
	 * Confine the fluid to a geometric shape. The simulation physically
	 * enforces the boundary — velocity is zeroed outside after every physics
	 * pass, and dye is masked after advection. `null` (default) = full
	 * rectangle with no masking.
	 *
	 * Changing this field at runtime rebuilds the mask texture and recompiles
	 * the display shader. Both are cheap (~one GPU blit + ~1 ms compile).
	 *
	 * See {@link ContainerShape} for coordinate conventions.
	 */
	containerShape?: ContainerShape | null;
	/**
	 * Enable glass vessel effect on the container shape. Adds a
	 * post-processing pass that simulates refraction and specular
	 * highlights at the container boundary. SVG paths with a WebGL2 mask
	 * distance field get an interior glass cover with fixed skylight reflections;
	 * other shapes keep the vessel/rim model. Display-only.
	 * Requires a `containerShape` — ignored when it is null.
	 * Default false.
	 */
	glass?: boolean;
	/**
	 * Glass wall thickness in UV units. For non-circle shapes, controls
	 * how wide the refraction band is at the boundary. For circles,
	 * boosts refraction, specular, and glow toward the rim of the
	 * hemisphere dome. For SVG covers, bevel width is relative to mask height;
	 * optical slab thickness is half that width. Default 0.04. Hot-updatable.
	 */
	glassThickness?: number;
	/**
	 * Refraction strength, 0–1. 0 = no distortion, 1 = heavy bending.
	 * Mapped internally to IOR 1.0–2.0. Default 0.4. Hot-updatable.
	 */
	glassRefraction?: number;
	/**
	 * Specular reflectivity (Fresnel F0), 0–1. Controls the intensity
	 * of specular highlights on the glass surface. 0 = matte,
	 * 1 = mirror. Default 0.12. Hot-updatable.
	 */
	glassReflectivity?: number;
	/**
	 * Chromatic aberration strength, 0–1. Splits refraction into
	 * separate R/G/B channels for a prismatic rainbow fringe.
	 * 0 = monochrome refraction, 1 = strong color separation.
	 * Default 0.15. Hot-updatable.
	 */
	glassChromatic?: number;
	/**
	 * Enable reveal mode. The fluid acts as an opacity mask: where dye
	 * exists the canvas becomes transparent, revealing content behind it.
	 * Where there is no dye, the canvas shows an opaque white cover.
	 * The display shader outputs inverted dye color `(1 - C)` which
	 * produces iridescent fringes at reveal edges.
	 * Default false. Toggling it recompiles the display shader.
	 */
	reveal?: boolean;
	/**
	 * Multiplier on dye intensity before the power curve. Higher values
	 * make areas reveal more easily (less dye needed). Default 0.1.
	 * Hot-updatable.
	 */
	revealSensitivity?: number;
	/**
	 * Power exponent for the reveal alpha curve. Higher values create a
	 * crisper edge (more binary reveal), lower values create a softer
	 * gradient with wider fringes. Default 0.5. Hot-updatable.
	 */
	revealCurve?: number;
	/**
	 * Solid color of the reveal cover layer (visible before scratching).
	 * When `revealCoverImageUrl` is set, this color also acts as the cover
	 * fallback while the image loads, on load failure, behind transparent pixels,
	 * and in letterbox margins of `'contain'` mode so underlying content is never
	 * exposed prematurely.
	 * RGB components in 0–1 linear range. Default `{ r: 1, g: 1, b: 1 }`
	 * (white). Hot-updatable.
	 */
	revealCoverColor?: RGB;
	/**
	 * URL of an image or texture for the top reveal cover layer. Loaded
	 * asynchronously and uploaded as a WebGL texture. Scratching fades the cover
	 * texture cleanly to transparent without a tinted halo unless
	 * `revealFringeColor` or `revealAccentColor` is also explicitly set.
	 * Pass `null` to revert to the solid `revealCoverColor` layer.
	 * Default `null`.
	 */
	revealCoverImageUrl?: string | null;
	/**
	 * How `revealCoverImageUrl` fits the canvas:
	 * - `'cover'` (default): fills the canvas, cropping excess.
	 * - `'contain'`: fits the entire image; `revealCoverColor` fills margins.
	 * - `'tile'`: repeats the image seamlessly across the canvas while preserving
	 *   its aspect ratio (works on both WebGL1 and WebGL2 for any image dimensions).
	 * Unknown values throw a `RangeError`. Hot-updatable.
	 */
	revealCoverFit?: RevealCoverFit;
	/**
	 * Texture size multiplier for `revealCoverImageUrl`. Values `> 1` enlarge
	 * the cover image (zoom in / larger tiles); values `< 1` shrink it
	 * (zoom out / denser tiles in `'tile'` mode). Default `1.0`. Hot-updatable.
	 */
	revealCoverScale?: number;
	/**
	 * Accent color shown in the inner fringe zone between the cover and the
	 * fully revealed content. RGB components in 0–1 linear range. Default
	 * `{ r: 0.05, g: 0.16, b: 0.32 }` (deep navy) for solid covers; omitted by
	 * default when `revealCoverImageUrl` is set (pass an RGB to opt in, or
	 * `null` to clear). Hot-updatable.
	 */
	revealAccentColor?: RGB | null;
	/**
	 * Fringe color at the outer edge of the reveal boundary, between
	 * the cover and the accent color. Creates a two-tone fringe:
	 * cover → fringeColor → accentColor → transparent. RGB components
	 * in 0–1 linear range. Default `{ r: 0.6, g: 0.7, b: 0.85 }`
	 * (soft blue) for solid covers; omitted by default when
	 * `revealCoverImageUrl` is set (pass an RGB to opt in, or `null` to clear).
	 * Hot-updatable.
	 */
	revealFringeColor?: RGB | null;
	/**
	 * Enable distortion mode. The chosen fluid field (pressure by default;
	 * see `distortionField`) warps an underlying image instead of rendering dye
	 * colors. Cursor movement creates splats that ripple and distort the image
	 * like liquid glass. Mutually exclusive with `reveal`. Default false.
	 * Toggling it recompiles the display shader.
	 */
	distortion?: boolean;
	/**
	 * How strongly the chosen field warps the image UV coordinates.
	 * 0 = no distortion, 1 = very strong. Default 0.4. Hot-updatable.
	 * Each `distortionField` is scaled so the same value looks comparably strong.
	 */
	distortionPower?: number;
	/**
	 * Which field pushes the image around.
	 * - `'pressure'` (default): the image bulges where fluid crowds together and
	 *   sinks into the centre of swirls.
	 * - `'acceleration'`: the image moves only where the flow speeds up, slows
	 *   down or turns, so steady flow leaves it still.
	 * - `'velocity'`: the image slides along the flow (the look before 1.4).
	 *
	 * Changing it recompiles the display shader; `'acceleration'` also keeps one
	 * extra simulation-sized texture while distortion is on. Unknown values throw
	 * a `RangeError`. Only used when `distortion` is true.
	 */
	distortionField?: 'pressure' | 'acceleration' | 'velocity';
	/**
	 * URL of the image to distort. The engine loads the image asynchronously
	 * and uploads it as a WebGL texture. Changing the URL at runtime triggers
	 * a new load + texture re-upload. Required when `distortion` is true.
	 */
	distortionImageUrl?: string;
	/**
	 * How the distortion image fits the canvas.
	 * - `'cover'`: image fills the canvas, cropping if needed (default)
	 * - `'contain'`: image fits within the canvas, may have empty borders
	 */
	distortionFit?: 'cover' | 'contain';
	/**
	 * Scale factor for the distortion image. Values > 1 zoom out (more
	 * image visible, less edge smearing during distortion). Values < 1
	 * zoom in. Default 1.0. Hot-updatable.
	 */
	distortionScale?: number;
	/**
	 * Horizontal bleed fraction (0–0.5). The canvas extends invisibly
	 * beyond the visible area by this fraction on each side, so the
	 * fluid velocity field doesn't bounce at the content edges.
	 * The image is mapped to the visible sub-region only.
	 * Typically computed by `FluidDistortion` from a pixel `bleed` prop.
	 * Default 0. Hot-updatable.
	 */
	distortionBleedX?: number;
	/**
	 * Vertical bleed fraction (0–0.5). See `distortionBleedX`.
	 * Default 0. Hot-updatable.
	 */
	distortionBleedY?: number;
	/**
	 * Open boundary conditions. When `true`, fluid flows freely
	 * instead of bouncing back at boundaries. Affects both the canvas
	 * edges (divergence solver skips no-penetration enforcement) and
	 * container shapes (shape becomes a visual crop rather than a
	 * physical wall — dye and velocity are not zeroed outside the shape).
	 *
	 * Default `false` (closed — fluid bounces at all boundaries).
	 * {@link FluidReveal} defaults to `true` for natural scratch behavior.
	 * Hot-updatable.
	 */
	openBoundary?: boolean;
	/**
	 * Enable sticky mode. Dye clings to the `stickyMask` region by
	 * modulating advection dissipation (dye persists on the mask),
	 * pressure (fluid flows around the mask), and splat strength
	 * (more dye deposited on the mask). Composable with container
	 * shapes, bloom, sunrays, glass. Mutually exclusive with reveal
	 * and distortion. Default false. Triggers mask texture rebuild.
	 */
	sticky?: boolean;
	/**
	 * The mask shape that dye sticks to. Rasterized to a texture via
	 * OffscreenCanvas. Supports text, SVG paths, or both. Changing
	 * this at runtime triggers a texture rebuild. Required when
	 * `sticky` is true.
	 */
	stickyMask?: StickyMask;
	/**
	 * How strongly dye dissipation is reduced on the mask.
	 * 0 = no effect, 1 = dye never fades on mask (dissipation → 0).
	 * Default 0.9. Hot-updatable.
	 */
	stickyStrength?: number;
	/**
	 * Artificial pressure injected on the mask to push fluid around
	 * the shape. Creates a high-pressure zone that repels incoming
	 * velocity. 0 = no pressure effect. Default 0.15. Hot-updatable.
	 */
	stickyPressure?: number;
	/**
	 * Splat intensity multiplier on the mask region. 0 = no extra
	 * amplification, higher = more dye deposited on mask.
	 * Default 0.3. Hot-updatable.
	 */
	stickyAmplify?: number;
	/**
	 * Interior obstacles the fluid flows around. Each {@link Obstruction}
	 * marks a *blocked* region (the inverse of `containerShape`, which marks
	 * a *contained* region). They union into a single combined mask, so the
	 * allowed fluid region is `container × (1 − obstruction)`.
	 *
	 * Orthogonal to `containerShape` — works with any container (or none,
	 * e.g. a full-rect maze). Changing this at runtime rebuilds the combined
	 * obstruction mask texture. Default `undefined` (no obstructions).
	 *
	 */
	obstructions?: ReadonlyArray<Obstruction>;
	/**
	 * Fill color painted over obstruction footprints in the display pass,
	 * in **0–255 RGB** (CSS-style, same convention as `backColor`). Makes
	 * solid bodies read as visible objects instead of `backColor`-colored
	 * silhouettes — e.g. a cylinder in a vortex-street scene. Uses the
	 * anti-aliased obstruction mask, so edges stay smooth. `null` (default)
	 * keeps the legacy silhouette behavior. Appearing or clearing recompiles the
	 * display shader; changing the colour is a hot uniform.
	 */
	obstructionColor?: RGB | null;
	/**
	 * Additive v1 flow-scene controls for physically-plausible presets:
	 * persistent sources, edge-drain outlets, scalar fields, forces, prescribed fields,
	 * and field-aware visualization. `undefined` preserves legacy behavior.
	 */
	flow?: FlowConfig | null;
}

export type PerformanceTier = 'none' | 'pressure' | 'substeps';
export type PerformanceAction = 'none' | 'shed-pressure' | 'shed-substeps';

/** Snapshot of the frame-time governor. See {@link FluidConfig.autoPerformance}. */
export interface PerformanceState {
	/** Whether `autoPerformance` is on. When off, `tier`, `emaMs`, `msSinceLastChange` and `lastAction` read as idle. */
	readonly enabled: boolean;
	/** Quality already shed: `none`, `pressure` (fewer pressure iterations) or `substeps` (fewer solver substeps too). */
	readonly tier: PerformanceTier;
	/** Smoothed live-frame duration in milliseconds. */
	readonly emaMs: number;
	/** Milliseconds since the governor last changed quality. */
	readonly msSinceLastChange: number;
	/** Frame duration in milliseconds the governor aims to stay at or below. */
	readonly targetFrameMs: number;
	/** Pressure iterations currently in use. */
	readonly pressureIterations: number;
	/** Solver substeps currently in use. */
	readonly substeps: number;
	/** Floor the governor will not shed pressure iterations below. */
	readonly minPressureIterations: number;
	/** Floor the governor will not shed substeps below. */
	readonly minSubsteps: number;
	/** The most recent shedding step, or `none`. */
	readonly lastAction: PerformanceAction;
}

/**
 * Imperative API exposed to parents via `bind:this`. Mirror of the
 * engine's public methods that make sense to call from outside.
 */
export interface FluidHandle {
	/**
	 * Inject a splat at the given normalized coordinates with optional
	 * velocity and color. Identical semantics to {@link PresetSplat}.
	 *
	 * @param x  X position in normalized coords (0 = left, 1 = right)
	 * @param y  Y position in normalized coords (0 = bottom, 1 = top)
	 * @param dx X velocity (raw value, **not** scaled by `splatForce`)
	 * @param dy Y velocity (raw value, **not** scaled by `splatForce`)
	 * @param color RGB triple in 0–1 linear range; HDR (>1) is valid
	 *
	 * Calls with any non-finite argument are ignored (one console warning).
	 */
	splat(x: number, y: number, dx: number, dy: number, color: RGB): void;
	/**
	 * Inject a velocity-only impulse without adding any dye or thickness dose.
	 * Ideal for stirring a locked-in tapestry programmatically (e.g. scroll or
	 * gesture currents).
	 *
	 * @param x Normalized X coordinate (0 = left, 1 = right)
	 * @param y Normalized Y coordinate (0 = bottom, 1 = top)
	 * @param dx Raw X velocity (not scaled by `splatForce`)
	 * @param dy Raw Y velocity (not scaled by `splatForce`)
	 * @param radius Optional Gaussian radius in `splatRadius` units (defaults to `stirRadius ?? splatRadius`)
	 */
	stir(x: number, y: number, dx: number, dy: number, radius?: number): void;
	/**
	 * Immediately lock dye dissipation to `0`, freezing further color decay
	 * while keeping velocity and stirring live. Idempotent.
	 */
	lockDecay(): void;
	/**
	 * Release a manual or target-triggered decay lock so dye resumes its
	 * configured `densityDissipation`. Idempotent.
	 */
	unlockDecay(): void;
	/**
	 * True while effective dye dissipation on the current frame is locked at
	 * zero (`0` in additive mode, `1` in multiplicative reveal/sticky mode).
	 */
	readonly isDecayLocked: boolean;
	/** Effective density dissipation applied on the current frame. */
	readonly effectiveDensityDissipation: number;
	/**
	 * Clear live fields and replay the configured opening scene (`initialFill`,
	 * `initialSplatCount`, `presetSplats`, and initial dissipation ramp) without
	 * tearing down WebGL resources.
	 */
	reseed(): void;
	/**
	 * Queue N additional random splats. The backlog holds at most 64 and at
	 * most 16 run per frame; non-finite or negative counts are ignored.
	 */
	randomSplats(count: number): void;
	/**
	 * Stop the animation loop. The WebGL context stays alive but no frames
	 * are requested. Call {@link resume} to restart. Idempotent.
	 */
	pause(): void;
	/**
	 * Restart the animation loop after a {@link pause}. Idempotent —
	 * calling resume on an already-running engine is a no-op.
	 */
	resume(): void;
	/**
	 * Whether the animation loop is currently paused. On the components this is
	 * stricter than the raw `FluidEngine.isPaused`: an engine that stopped
	 * itself because the fluid settled counts as idle, not paused, since it
	 * wakes on input. It also reads `true` while no engine exists yet (before
	 * mount, while a `lazy` instance is offscreen, or after a failure).
	 */
	readonly isPaused: boolean;
	/**
	 * Current frame-time governor state. Pull-based by design: no events are
	 * emitted, so applications can read this when rendering diagnostics.
	 */
	getPerformanceState(): PerformanceState;
}

/* ------------------------------------------------------------------------ */
/*             Metaball droplet engine (Rayleigh-Lamb modes)                */
/* ------------------------------------------------------------------------ */

/** Physical material preset governing capillary frequency, viscous decay, and snap-off recoil. */
export type MetaballMaterial = 'mercury' | 'water' | 'jelly' | 'honey';

/** Optical surface shading preset for the deforming metaball silhouette. */
export type MetaballLook = 'glass' | 'mercury' | 'gel' | 'fluid';

/** Cursor interaction mode with the droplet boundary. */
export type MetaballCursorMode = 'attract' | 'repel';

/** Rest contour geometry of the metaball droplet. */
export type MetaballShape = 'pill' | 'circle' | 'squircle' | 'rounded';

/** Resolved page lighting tone for rim contrast and drop-shadow calibration. */
export type MetaballTone = 'light' | 'dark';

/** DOM CSS px rectangle relative to the canvas's top-left corner. */
export interface MetaballRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Clamped inertia transform applied to the button's DOM label. */
export interface MetaballLabelTransform {
	/** Horizontal translation in CSS px (clamped). */
	tx: number;
	/** Vertical translation in CSS px (clamped, DOM y-down). */
	ty: number;
	/** Subtle horizontal squash/stretch scale factor near 1. */
	sx: number;
	/** Subtle vertical squash/stretch scale factor near 1. */
	sy: number;
}

/** Configuration for {@link MetaballEngine}. Every field is hot-updatable. */
export interface MetaballConfig {
	/** Physical capillary material preset. Default `'water'`. */
	material?: MetaballMaterial;
	/** Optical surface appearance. Default `'glass'`. */
	look?: MetaballLook;
	/** Whether the pointer pulls a liquid tether (`'attract'`) or indents the rim (`'repel'`). Default `'attract'`. */
	cursorMode?: MetaballCursorMode;
	/** Rest droplet shape. Default `'pill'`. */
	shape?: MetaballShape;
	/** Page tone for rim speculars and contact shadow. Default `'light'`. */
	tone?: MetaballTone;
	/** Enable Plateau-Rayleigh neck pinch-off and recoil when pulling past breakup. Default `true`. */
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
	 * DOM-coordinate acceleration vector in CSS px/s² (`y > 0` is down).
	 */
	gravity?: boolean | number | Vec2;
	/**
	 * Render pinched-off droplets in a lightweight floating viewport canvas so they
	 * stay visible across component boundaries, `overflow: hidden` ancestors, and
	 * full-screen gravity arcs. Default `true`.
	 */
	escapeBounds?: boolean;
	/** Optional RGB tint (0–1 linear) for `'gel'` body absorption and `'glass'`/`'fluid'` rim sheen. */
	accent?: RGB;
	/** Button rest bounding box inside the bleed canvas (DOM CSS px). */
	rect?: MetaballRect;
	/** Explicit corner radius in CSS px; omit to derive from `shape` and `rect`. */
	radius?: number;
	/** Frequency multiplier on the material's natural Rayleigh-Lamb stiffness (0.3–2.5). Default `1`. */
	stiffness?: number;
	/** Multiplier on viscous mode damping (0.25–3.0). Default `1`. */
	damping?: number;
	/** Multiplier on pointer attraction/repulsion strength (0–2.0). Default `1`. */
	pull?: number;
	/** Canvas bleed margin around the button in CSS px. Default `56`. */
	bleed?: number;
	/** Render a focus ring that follows the deforming SDF contour. Default `false`. */
	focus?: boolean;
	/** Settled still state: no capillary ripples, tether stretch, or label inertia. Default `false`. */
	reducedMotion?: boolean;
}

/** Constructor options for {@link MetaballEngine}. */
export interface MetaballEngineOptions {
	canvas: HTMLCanvasElement;
	config?: MetaballConfig;
	/** Called when the clamped DOM label transform changes. */
	onLabelTransform?: (transform: MetaballLabelTransform) => void;
	/** Called whenever a Plateau-Rayleigh neck pinch-off snaps. */
	onPinchOff?: (info: { angle: number; count: number }) => void;
	/** The shared frame scheduler evicted this instance; it will not render again. */
	onFrameError?: (error: unknown) => void;
	onContextLost?: () => void;
	onContextRestored?: () => void;
}
