// Pure, GL-free, DOM-free SVG path helpers for FluidBackground outline exclusion.

export type ViewBox = [number, number, number, number];

/** Matches an SVG `viewBox` attribute default when none is published. */
export const DEFAULT_VIEWBOX: ViewBox = [0, 0, 100, 100];

/** Parse a `"x y w h"` viewBox attribute; missing or invalid input gives the default. */
export function parseViewBox(s: string | null | undefined): ViewBox {
	const n = (s ?? '').trim().split(/[\s,]+/).map(Number);
	if (n.length !== 4 || !n.every(Number.isFinite) || n[2] <= 0 || n[3] <= 0) {
		return [...DEFAULT_VIEWBOX];
	}
	return n as ViewBox;
}

// Argument roles per command: x/y coordinate, r radius (scaled), o rotation (kept), f arc flag (kept).
const ARGS: Record<string, string> = {
	M: 'xy',
	L: 'xy',
	H: 'x',
	V: 'y',
	C: 'xyxyxy',
	S: 'xyxy',
	Q: 'xyxy',
	T: 'xy',
	A: 'rrofxy'.replace('f', 'ff'),
	Z: ''
};

const NUM = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;

/**
 * Transform every coordinate of SVG path data: `x' = x * scale + tx`,
 * `y' = y * scale + ty`. Relative commands only scale (a translation cancels
 * in a delta). Arc radii scale; rotation and flags are kept. Output uses
 * explicit command letters and rounds to `digits` decimals so the string is
 * short and changes only when the mapping does. Relative deltas round
 * independently, so a long relative path drifts by up to half a rounding unit
 * per segment (ponytail: fine for outlines; carry the pen position if exact
 * relative geometry is ever needed). Malformed input returns ''.
 */
export function transformPath(
	d: string,
	{ scale, tx, ty }: { scale: number; tx: number; ty: number },
	digits = 3
): string {
	if (![scale, tx, ty].every(Number.isFinite)) return '';
	const k = 10 ** digits;
	const fmt = (v: number) => String(Math.round(v * k) / k + 0); // + 0 turns -0 into 0
	let i = 0;
	let out = '';
	let cmd = '';
	let first = true;

	const skip = () => {
		while (i < d.length && /[\s,]/.test(d[i])) i++;
	};
	const num = (): number | null => {
		skip();
		NUM.lastIndex = i;
		const m = NUM.exec(d);
		if (!m) return null;
		i = NUM.lastIndex;
		return Number(m[0]);
	};
	// Arc flags are a single 0/1 character and may abut the next number.
	const flag = (): number | null => {
		skip();
		const c = d[i];
		if (c !== '0' && c !== '1') return null;
		i++;
		return Number(c);
	};

	for (;;) {
		skip();
		if (i >= d.length) break;
		const c = d[i];
		if (/[a-zA-Z]/.test(c)) {
			if (!(c.toUpperCase() in ARGS)) return '';
			cmd = c;
			i++;
			if (first && cmd !== 'M' && cmd !== 'm') return '';
			if (cmd === 'Z' || cmd === 'z') {
				out += 'Z';
				cmd = '';
				continue;
			}
		} else if (!cmd) {
			return ''; // number with no command (or after Z)
		}
		const up = cmd.toUpperCase();
		const abs = cmd === up;
		const roles = ARGS[up];
		let vals = '';
		for (const role of roles) {
			const v = role === 'f' ? flag() : num();
			if (v === null) return '';
			let r = v;
			if (role === 'x') r = v * scale + (abs || first ? tx : 0);
			else if (role === 'y') r = v * scale + (abs || first ? ty : 0);
			else if (role === 'r') r = v * scale;
			vals += (vals ? ' ' : '') + (role === 'o' || role === 'f' ? String(v) : fmt(r));
		}
		// A leading `m` is absolute; emit `M` so concatenated subpaths stay absolute.
		out += (first ? cmd.toUpperCase() : cmd) + vals;
		first = false;
		// Extra coordinate pairs after M/m are implicit lineto.
		if (cmd === 'M') cmd = 'L';
		else if (cmd === 'm') cmd = 'l';
	}
	return out;
}
