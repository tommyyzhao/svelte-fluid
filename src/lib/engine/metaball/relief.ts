/*
 * svelte-fluid — Imprinted liquid-metal label relief rasterizer.
 *
 * Pure 2D-canvas helper (zero WebGL, zero Svelte). Packs three height layers
 * into one RGBA8 canvas uploaded as `uTextTex` for `look: 'mercury'`:
 *   R = smooth beveled stamp depth (for curved metallic normal perturbation)
 *   G = crisp inner glyph mask (for micro-cavity AO & brushed floor)
 *   B = wide capillary shoulder (so B - R forms a raised liquid-metal lip)
 */

export interface TextReliefSpec {
	text: string;
	font: string;
	letterSpacing?: string;
	widthCss: number;
	heightCss: number;
}

/** Rasterize label text into an RGB relief canvas, or return null if text is blank / 2D canvas unavailable. */
export function buildTextReliefCanvas(spec: TextReliefSpec): HTMLCanvasElement | null {
	const text = spec.text.trim();
	if (!text || !(spec.widthCss > 4) || !(spec.heightCss > 4)) return null;
	if (typeof document === 'undefined') return null;

	const scale = 2;
	const w = Math.max(16, Math.min(1024, Math.round(spec.widthCss * scale)));
	const h = Math.max(16, Math.min(512, Math.round(spec.heightCss * scale)));

	const renderPass = (blurPx: number): Uint8ClampedArray | null => {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		const ctx = c.getContext('2d', { willReadFrequently: true });
		if (!ctx) return null;
		ctx.clearRect(0, 0, w, h);
		ctx.save();
		ctx.scale(scale, scale);
		ctx.font = spec.font;
		if (spec.letterSpacing && 'letterSpacing' in ctx) {
			(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spec.letterSpacing;
		}
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = '#ffffff';
		if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`;
		ctx.fillText(text, spec.widthCss * 0.5, spec.heightCss * 0.52);
		ctx.restore();
		return ctx.getImageData(0, 0, w, h).data;
	};

	const bevel = renderPass(1.1);
	const inner = renderPass(0.3);
	const shoulder = renderPass(2.6);
	if (!bevel || !inner || !shoulder) return null;

	const out = document.createElement('canvas');
	out.width = w;
	out.height = h;
	const outCtx = out.getContext('2d');
	if (!outCtx) return null;

	const img = outCtx.createImageData(w, h);
	const dst = img.data;
	const len = w * h * 4;
	for (let i = 0; i < len; i += 4) {
		dst[i] = bevel[i + 3];
		dst[i + 1] = inner[i + 3];
		dst[i + 2] = shoulder[i + 3];
		dst[i + 3] = 255;
	}
	outCtx.putImageData(img, 0, 0);
	return out;
}
