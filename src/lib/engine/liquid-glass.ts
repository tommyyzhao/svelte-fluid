/*
 * svelte-fluid — First-principles Liquid Glass optical core (GL-free, zero deps).
 *
 * Shared optical physics for both the native WebGL glass shader and live-DOM
 * SVG backdrop refraction lenses:
 * - Superellipse / squircle & rounded-box signed distance fields (`exponent = 2`
 *   for circular/pill corners, `exponent = 4` for Apple continuous squircles).
 * - Exact Snell's-law refraction profile over a convex squircle bezel (IOR 1.5),
 *   so the interior remains optically clear while the curved rim bends background
 *   content smoothly inward without diagonal corner creases.
 * - Reference-counted, cached hidden SVG `<filter>` builder (`feDisplacementMap`
 *   directly on SourceGraphic with 3-channel RGB chromatic dispersion, masked to
 *   the curved bezel so the clear center stays pixel-exact with zero byte-rounding
 *   drift, and optional post-refraction frost blur).
 */

export interface LiquidGlassShape {
	width: number;
	height: number;
	radius: number;
	/** Corner superellipse exponent: 2 = circular/pill, 4 = continuous squircle. */
	exponent?: number;
}

export interface LiquidGlassOptics {
	/** Width of the curved bezel band as a fraction of min(width, height), 0–0.5. */
	bezelDepth: number;
	/** Maximum bezel band width in CSS px. */
	maxBezelPx?: number;
	/** Refraction pull strength at the rim as a multiple of bezel width (0 = flat). */
	strength: number;
	/**
	 * Chromatic dispersion (0–1): blue bends further than red across the bezel,
	 * as in real glass (higher index at shorter wavelengths).
	 */
	dispersion: number;
	/** Optional soft backdrop Gaussian blur in CSS px (0 = crystal clear glass). */
	blur?: number;
}

export interface LiquidGlassEdge {
	/** Signed distance from shape boundary in CSS px (negative inside). */
	distance: number;
	/** Outward normal X component in first quadrant (0..1). */
	nx: number;
	/** Outward normal Y component in first quadrant (0..1). */
	ny: number;
}

export interface LiquidGlassPull {
	edge: number;
	x: number;
	y: number;
	/** Normalized Snell bezel pull magnitude in [0, 1]. */
	amount: number;
}

export interface BackdropGlassHandle {
	/** SVG filter id (use as `url(#${id})` inside CSS `backdrop-filter`). */
	readonly id: string;
	/** Release this consumer's reference; cleans up the SVG filter when refcount hits 0. */
	release(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const GLASS_IOR = 1.5;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * Normalized Snell's-law refraction curve over a convex squircle bezel (IOR 1.5):
 * 1.0 at the outer rim (`t = 0`), falling smoothly to 0.0 where the bezel meets
 * the flat interior (`t = 1`).
 */
const BEZEL_LUT = (() => {
	const samples = new Float32Array(256);
	let peak = 0;
	for (let i = 0; i < samples.length; i++) {
		const t = Math.max(0.004, i / (samples.length - 1));
		const inv = 1 - t;
		const h = Math.pow(Math.max(1 - inv * inv * inv * inv, 1e-8), 0.25);
		const incident = Math.atan((inv * inv * inv) / (h * h * h));
		const refracted = Math.asin(Math.min(0.9999, Math.sin(incident) / GLASS_IOR));
		const disp = Math.tan(incident - refracted) * (0.6 + h);
		samples[i] = disp;
		if (disp > peak) peak = disp;
	}
	if (peak > 0) {
		for (let i = 0; i < samples.length; i++) samples[i] /= peak;
	}
	samples[samples.length - 1] = 0;
	return samples;
})();

/** Sample the Snell's-law convex bezel bend curve for normalized inward depth `t` in [0, 1]. */
export function bezelPull(t: number): number {
	const clamped = clamp(t, 0, 1);
	const idx = clamped * (BEZEL_LUT.length - 1);
	const lo = Math.floor(idx);
	const hi = Math.min(lo + 1, BEZEL_LUT.length - 1);
	const a = BEZEL_LUT[lo];
	return a + (BEZEL_LUT[hi] - a) * (idx - lo);
}

/**
 * Signed distance and first-quadrant outward normal for a rounded box or squircle
 * centered at the origin.
 */
export function evaluateShapeEdge(
	x: number,
	y: number,
	halfW: number,
	halfH: number,
	radius: number,
	exponent: number,
	out: LiquidGlassEdge
): void {
	const qx = Math.abs(x) - halfW + radius;
	const qy = Math.abs(y) - halfH + radius;
	if (qx > 0 && qy > 0) {
		if (exponent <= 2.001 || radius <= 0) {
			const len = Math.hypot(qx, qy);
			out.distance = len - radius;
			out.nx = len > 1e-6 ? qx / len : 0;
			out.ny = len > 1e-6 ? qy / len : 0;
		} else {
			const most = Math.max(qx, qy);
			const ax = qx / most;
			const ay = qy / most;
			const level = most * Math.pow(Math.pow(ax, exponent) + Math.pow(ay, exponent), 1 / exponent);
			const gx = Math.pow(ax, exponent - 1);
			const gy = Math.pow(ay, exponent - 1);
			const glen = Math.hypot(gx, gy);
			const slope = glen / Math.pow(level / most, exponent - 1);
			const depth = radius - level;
			const eased = depth > 0 ? slope + ((1 - slope) * depth) / radius : slope;
			out.distance = -Math.min(radius, depth / Math.max(eased, 1e-6));
			out.nx = glen > 1e-6 ? gx / glen : 0;
			out.ny = glen > 1e-6 ? gy / glen : 0;
		}
	} else if (qx > qy) {
		out.distance = qx - radius;
		out.nx = 1;
		out.ny = 0;
	} else {
		out.distance = qy - radius;
		out.nx = 0;
		out.ny = 1;
	}
}

/**
 * Evaluate the smooth bezel refraction pull vector at `(x, y)` relative to shape center.
 * Uses a corner-turning field with radius `max(radius, depth)` so square and squircle
 * corners turn the refraction vector smoothly with zero diagonal creases.
 */
export function evaluateBezelPull(
	x: number,
	y: number,
	shape: LiquidGlassShape,
	optics: LiquidGlassOptics,
	out: LiquidGlassPull
): void {
	const halfW = shape.width * 0.5;
	const halfH = shape.height * 0.5;
	const minHalf = Math.min(halfW, halfH);
	const radius = clamp(shape.radius, 0, minHalf);
	const exponent = shape.exponent ?? 2;
	const rawDepth = optics.bezelDepth * Math.min(shape.width, shape.height);
	const depth = optics.maxBezelPx != null ? Math.min(rawDepth, optics.maxBezelPx) : rawDepth;

	const edge: LiquidGlassEdge = { distance: 0, nx: 0, ny: 0 };
	evaluateShapeEdge(x, y, halfW, halfH, radius, exponent, edge);
	out.edge = edge.distance;
	out.x = 0;
	out.y = 0;
	out.amount = 0;

	if (edge.distance >= 0 || depth <= 0 || -edge.distance >= depth) return;

	// Smooth corner-turning direction field (corners at least as round as the bezel width)
	const turn = clamp(Math.max(radius, depth), 0, minHalf);
	const qx = Math.abs(x) - halfW + turn;
	const qy = Math.abs(y) - halfH + turn;
	if (qx > 0 && qy > 0) {
		if (exponent <= 2.001) {
			const len = Math.hypot(qx, qy);
			out.x = len > 1e-6 ? (Math.sign(x) * qx) / len : 0;
			out.y = len > 1e-6 ? (Math.sign(y) * qy) / len : 0;
		} else {
			const most = Math.max(qx, qy);
			const tx = Math.pow(qx / most, exponent - 1);
			const ty = Math.pow(qy / most, exponent - 1);
			const len = Math.hypot(tx, ty);
			out.x = len > 1e-6 ? (Math.sign(x) * tx) / len : 0;
			out.y = len > 1e-6 ? (Math.sign(y) * ty) / len : 0;
		}
	} else if (qx > qy) {
		out.x = Math.sign(x);
	} else {
		out.y = Math.sign(y);
	}

	out.amount = bezelPull(-edge.distance / depth);
}

/**
 * Generate an RGBA displacement map (`R` = horizontal pull, `G` = vertical pull,
 * `128` = neutral) AND a bezel coverage mask (`alpha` = 255 in the curved bezel,
 * fading cleanly to 0 in the flat center so the clear interior is composited
 * pixel-exact from untouched `SourceGraphic`).
 */
export function buildBezelDisplacementData(
	shape: LiquidGlassShape,
	optics: LiquidGlassOptics,
	density = 1
): { width: number; height: number; scale: number; data: Uint8ClampedArray; mask: Uint8ClampedArray } {
	const cols = Math.max(2, Math.round(shape.width * density));
	const rows = Math.max(2, Math.round(shape.height * density));
	const data = new Uint8ClampedArray(cols * rows * 4);
	const mask = new Uint8ClampedArray(cols * rows * 4);
	const halfW = shape.width * 0.5;
	const halfH = shape.height * 0.5;
	const minDim = Math.min(shape.width, shape.height);
	const rawDepth = optics.bezelDepth * minDim;
	const depth = optics.maxBezelPx != null ? Math.min(rawDepth, optics.maxBezelPx) : rawDepth;
	// Cap pull scale generously for unmistakable optical glass bending while avoiding wraparound
	const scale = Math.max(0.5, Math.min(depth * optics.strength, minDim * 0.62));

	const pull: LiquidGlassPull = { edge: 0, x: 0, y: 0, amount: 0 };
	for (let r = 0; r < rows; r++) {
		const y = ((r + 0.5) / rows) * shape.height - halfH;
		for (let c = 0; c < cols; c++) {
			const x = ((c + 0.5) / cols) * shape.width - halfW;
			evaluateBezelPull(x, y, shape, optics, pull);
			const idx = (r * cols + c) * 4;
			// Smooth feather over the outermost 1px rim
			const cover = pull.edge < 0 ? clamp(-pull.edge, 0, 1) : 0;
			const mag = pull.amount * cover;
			// Center at 128; negative pull samples inward toward glass center
			data[idx] = Math.round(clamp(128 - pull.x * mag * 127, 0, 255));
			data[idx + 1] = Math.round(clamp(128 - pull.y * mag * 127, 0, 255));
			data[idx + 2] = 128;
			data[idx + 3] = 255;

			// Bezel blend alpha: 1 across the bent rim, smoothly 0 in the flat center
			const blendAlpha = pull.edge < 0 ? clamp(pull.amount * 14, 0, 1) * cover : 0;
			mask[idx] = 255;
			mask[idx + 1] = 255;
			mask[idx + 2] = 255;
			mask[idx + 3] = Math.round(blendAlpha * 255);
		}
	}

	return { width: cols, height: rows, scale, data, mask };
}

/**
 * Detect whether the current browser supports `backdrop-filter: url(#svgFilter)`
 * for live DOM refraction (Chromium engines support it natively; Safari/Firefox
 * fall back cleanly to blur/saturate + WebGL glass optics).
 */
let cachedSvgBackdropSupport: boolean | null = null;
export function supportsBackdropSvgFilter(): boolean {
	if (cachedSvgBackdropSupport !== null) return cachedSvgBackdropSupport;
	if (typeof navigator === 'undefined' || typeof CSS === 'undefined') {
		cachedSvgBackdropSupport = false;
		return false;
	}
	const ua = navigator.userAgent;
	const isChromium = /Chrom(?:e|ium)|Edg\/|OPR\//.test(ua) && !/Firefox/.test(ua);
	const cssSupports =
		typeof CSS.supports === 'function' && CSS.supports('backdrop-filter', 'url(#test)');
	cachedSvgBackdropSupport = isChromium && cssSupports;
	return cachedSvgBackdropSupport;
}

interface FilterCacheEntry {
	id: string;
	element: SVGFilterElement;
	refs: number;
}

let sharedDefs: SVGDefsElement | null = null;
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;
let filterSeq = 0;
const filterCache = new Map<string, FilterCacheEntry>();

/**
 * Baked displacement/mask PNGs keyed by geometry + bezel depth only. `strength`,
 * `dispersion` and `blur` are plain filter attributes, so hover/press optics
 * changes (which mint a new filter key) reuse the bake instead of re-running the
 * per-pixel loop and two PNG encodes on the main thread. Bounded FIFO: entries
 * are a few KB of data URL each.
 */
interface BakedLens {
	mapUrl: string;
	maskUrl: string;
	/** Pull scale per unit `strength` before the min-dimension cap. */
	depthPx: number;
	minDim: number;
}
const BAKE_CACHE_LIMIT = 48;
const bakeCache = new Map<string, BakedLens>();

function svgEl<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
	const el = document.createElementNS(SVG_NS, tag);
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
	return el;
}

function getDefs(): SVGDefsElement | null {
	if (typeof document === 'undefined') return null;
	if (sharedDefs?.isConnected) return sharedDefs;
	const root = svgEl('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
	root.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;pointer-events:none';
	const defs = svgEl('defs', {});
	root.appendChild(defs);
	document.body.appendChild(root);
	sharedDefs = defs;
	return defs;
}

function quantize(v: number, step: number): number {
	return Math.max(step, Math.round(v / step) * step);
}

function encodePng(width: number, height: number, bytes: Uint8ClampedArray): string | null {
	if (!scratchCanvas) {
		scratchCanvas = document.createElement('canvas');
		scratchCtx = scratchCanvas.getContext('2d');
	}
	if (!scratchCtx) return null;
	if (scratchCanvas.width !== width) scratchCanvas.width = width;
	if (scratchCanvas.height !== height) scratchCanvas.height = height;
	const imgData = scratchCtx.createImageData(width, height);
	imgData.data.set(bytes);
	scratchCtx.putImageData(imgData, 0, 0);
	return scratchCanvas.toDataURL('image/png');
}

/**
 * Acquire a reference-counted live DOM SVG backdrop refraction filter for a glass
 * element. Multiple buttons with the same quantized dimensions and optics share one
 * SVG filter and one baked PNG displacement map (0 ms/frame steady-state cost).
 */
export function acquireBackdropGlassFilter(
	shape: LiquidGlassShape,
	optics: LiquidGlassOptics
): BackdropGlassHandle | null {
	if (!supportsBackdropSvgFilter() || typeof document === 'undefined') return null;
	if (shape.width < 12 || shape.height < 12 || optics.strength <= 0.01) return null;

	const qw = quantize(shape.width, 4);
	const qh = quantize(shape.height, 4);
	const qr = Math.round(clamp(shape.radius, 0, Math.min(qw, qh) * 0.5));
	const qExp = Number((shape.exponent ?? 2).toFixed(1));
	const qDepth = Number(optics.bezelDepth.toFixed(2));
	const qStr = Number(optics.strength.toFixed(2));
	const qDisp = Number(optics.dispersion.toFixed(2));
	const qBlur = Number((optics.blur ?? 0).toFixed(1));

	const key = `${qw}x${qh}:r${qr}:e${qExp}:d${qDepth}:s${qStr}:c${qDisp}:b${qBlur}`;
	const existing = filterCache.get(key);
	if (existing) {
		existing.refs++;
		let released = false;
		return {
			id: existing.id,
			release() {
				if (released) return;
				released = true;
				releaseEntry(key, existing);
			}
		};
	}

	const defs = getDefs();
	if (!defs) return null;

	const maxBezelPx = optics.maxBezelPx ?? 30;
	const bakeKey = `${qw}x${qh}:r${qr}:e${qExp}:d${qDepth}:m${maxBezelPx}`;
	let lens = bakeCache.get(bakeKey);
	if (!lens) {
		const baked = buildBezelDisplacementData(
			{ width: qw, height: qh, radius: qr, exponent: qExp },
			{ bezelDepth: qDepth, maxBezelPx, strength: 1, dispersion: 0 },
			1
		);
		const mapUrl = encodePng(baked.width, baked.height, baked.data);
		const maskUrl = encodePng(baked.width, baked.height, baked.mask);
		if (!mapUrl || !maskUrl) return null;
		const minDim = Math.min(qw, qh);
		lens = { mapUrl, maskUrl, depthPx: Math.min(qDepth * minDim, maxBezelPx), minDim };
		if (bakeCache.size >= BAKE_CACHE_LIMIT) bakeCache.delete(bakeCache.keys().next().value!);
		bakeCache.set(bakeKey, lens);
	}
	const { mapUrl, maskUrl } = lens;
	// Same formula as buildBezelDisplacementData's `scale`, with the real strength.
	const baked = { scale: Math.max(0.5, Math.min(lens.depthPx * qStr, lens.minDim * 0.62)) };

	const id = `sf-lg-${++filterSeq}`;
	const filter = svgEl('filter', {
		id,
		x: '0%',
		y: '0%',
		width: '100%',
		height: '100%',
		'color-interpolation-filters': 'sRGB'
	});

	filter.appendChild(
		svgEl('feImage', {
			href: mapUrl,
			x: '0%',
			y: '0%',
			width: '100%',
			height: '100%',
			preserveAspectRatio: 'none',
			result: 'dispMap'
		})
	);
	filter.appendChild(
		svgEl('feImage', {
			href: maskUrl,
			x: '0%',
			y: '0%',
			width: '100%',
			height: '100%',
			preserveAspectRatio: 'none',
			result: 'bezelMask'
		})
	);

	// Always displace directly from infinite SourceGraphic BEFORE any blur so
	// rectangular filter-region bounds can never be pulled inward as red/cyan seams.
	let refractedResult = 'refract';
	if (qDisp > 0.04) {
		// Blue refracts most, red least (normal dispersion of real glass).
		const spread = qDisp * 0.34;
		const scaleR = baked.scale * (1 - spread);
		const scaleG = baked.scale;
		const scaleB = baked.scale * (1 + spread);

		filter.appendChild(
			svgEl('feDisplacementMap', {
				in: 'SourceGraphic',
				in2: 'dispMap',
				scale: scaleR.toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: 'dispR'
			})
		);
		filter.appendChild(
			svgEl('feColorMatrix', {
				in: 'dispR',
				type: 'matrix',
				values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.3333 0',
				result: 'onlyR'
			})
		);

		filter.appendChild(
			svgEl('feDisplacementMap', {
				in: 'SourceGraphic',
				in2: 'dispMap',
				scale: scaleG.toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: 'dispG'
			})
		);
		filter.appendChild(
			svgEl('feColorMatrix', {
				in: 'dispG',
				type: 'matrix',
				values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0.3334 0',
				result: 'onlyG'
			})
		);

		filter.appendChild(
			svgEl('feDisplacementMap', {
				in: 'SourceGraphic',
				in2: 'dispMap',
				scale: scaleB.toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: 'dispB'
			})
		);
		filter.appendChild(
			svgEl('feColorMatrix', {
				in: 'dispB',
				type: 'matrix',
				values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 0.3333 0',
				result: 'onlyB'
			})
		);

		filter.appendChild(
			svgEl('feComposite', {
				in: 'onlyR',
				in2: 'onlyG',
				operator: 'arithmetic',
				k1: 0,
				k2: 1,
				k3: 1,
				k4: 0,
				result: 'rg'
			})
		);
		filter.appendChild(
			svgEl('feComposite', {
				in: 'rg',
				in2: 'onlyB',
				operator: 'arithmetic',
				k1: 0,
				k2: 1,
				k3: 1,
				k4: 0,
				result: 'rgbThird'
			})
		);
		filter.appendChild(
			svgEl('feColorMatrix', {
				in: 'rgbThird',
				type: 'matrix',
				values: '3 0 0 0 0  0 3 0 0 0  0 0 3 0 0  0 0 0 1 0',
				result: 'refract'
			})
		);
	} else {
		filter.appendChild(
			svgEl('feDisplacementMap', {
				in: 'SourceGraphic',
				in2: 'dispMap',
				scale: baked.scale.toFixed(2),
				xChannelSelector: 'R',
				yChannelSelector: 'G',
				result: 'refract'
			})
		);
	}

	// Composite refracted bezel ONLY over the curved rim; keep clear center 100%
	// pixel-exact from untouched SourceGraphic (eliminates 128/255 rounding drift).
	filter.appendChild(
		svgEl('feComposite', {
			in: refractedResult,
			in2: 'bezelMask',
			operator: 'in',
			result: 'bentBezel'
		})
	);
	filter.appendChild(
		svgEl('feComposite', {
			in: 'bentBezel',
			in2: 'SourceGraphic',
			operator: 'over',
			result: 'lens'
		})
	);

	// Optional post-refraction Gaussian frost (used by frosted/milk variants only)
	if (qBlur > 0.25) {
		filter.appendChild(
			svgEl('feGaussianBlur', {
				in: 'lens',
				stdDeviation: qBlur.toFixed(2),
				edgeMode: 'duplicate',
				result: 'frostedLens'
			})
		);
	}

	defs.appendChild(filter);
	const entry: FilterCacheEntry = { id, element: filter, refs: 1 };
	filterCache.set(key, entry);

	let released = false;
	return {
		id,
		release() {
			if (released) return;
			released = true;
			releaseEntry(key, entry);
		}
	};
}

function releaseEntry(key: string, entry: FilterCacheEntry): void {
	entry.refs--;
	if (entry.refs > 0) return;
	if (filterCache.get(key) === entry) filterCache.delete(key);
	entry.element.remove();
}
