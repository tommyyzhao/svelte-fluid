import { describe, expect, it } from 'vitest';
import { DEFAULTS, resolveConfig, resolvePatch } from '../FluidEngine.js';
import type { RevealCoverFit } from '../types.js';

describe('reveal cover texture config resolution', () => {
	it('defaults to solid cover with no cover image and no explicit fringe/accent flags', () => {
		expect(DEFAULTS.REVEAL_COVER_IMAGE_URL).toBeNull();
		expect(DEFAULTS.REVEAL_COVER_FIT).toBe('cover');
		expect(DEFAULTS.REVEAL_COVER_SCALE).toBe(1.0);
		expect(DEFAULTS.REVEAL_HAS_FRINGE_COLOR).toBe(false);
		expect(DEFAULTS.REVEAL_HAS_ACCENT_COLOR).toBe(false);
	});

	it('resolves revealCoverImageUrl, revealCoverFit, and revealCoverScale', () => {
		const r = resolveConfig(
			{
				reveal: true,
				revealCoverImageUrl: '/damask.svg',
				revealCoverFit: 'tile',
				revealCoverScale: 0.5
			},
			DEFAULTS
		);
		expect(r.REVEAL_COVER_IMAGE_URL).toBe('/damask.svg');
		expect(r.REVEAL_COVER_FIT).toBe('tile');
		expect(r.REVEAL_COVER_SCALE).toBe(0.5);
	});

	it('clears revealCoverImageUrl on null or empty string', () => {
		const withImg = resolveConfig({ revealCoverImageUrl: '/damask.svg' }, DEFAULTS);
		expect(resolvePatch({ revealCoverImageUrl: null }, withImg).REVEAL_COVER_IMAGE_URL).toBeNull();
		expect(resolvePatch({ revealCoverImageUrl: '' }, withImg).REVEAL_COVER_IMAGE_URL).toBeNull();
	});

	it('validates revealCoverFit and rejects unknown values with RangeError', () => {
		for (const fit of ['cover', 'contain', 'tile'] as RevealCoverFit[]) {
			expect(resolveConfig({ revealCoverFit: fit }, DEFAULTS).REVEAL_COVER_FIT).toBe(fit);
		}
		expect(() => resolveConfig({ revealCoverFit: 'stretch' as RevealCoverFit }, DEFAULTS)).toThrow(RangeError);
	});

	it('clamps revealCoverScale >= 0.01 and ignores non-finite values', () => {
		expect(resolveConfig({ revealCoverScale: 0 }, DEFAULTS).REVEAL_COVER_SCALE).toBe(0.01);
		expect(resolveConfig({ revealCoverScale: -2 }, DEFAULTS).REVEAL_COVER_SCALE).toBe(0.01);
		expect(resolveConfig({ revealCoverScale: Number.NaN }, DEFAULTS).REVEAL_COVER_SCALE).toBe(1.0);
	});

	it('tracks explicit revealFringeColor and revealAccentColor presence and allows clearing via null', () => {
		const base = resolveConfig({ reveal: true, revealCoverImageUrl: '/damask.svg' }, DEFAULTS);
		expect(base.REVEAL_HAS_FRINGE_COLOR).toBe(false);
		expect(base.REVEAL_HAS_ACCENT_COLOR).toBe(false);

		const tinted = resolvePatch(
			{ revealFringeColor: { r: 0.9, g: 0.8, b: 0.5 }, revealAccentColor: { r: 0.2, g: 0.1, b: 0.05 } },
			base
		);
		expect(tinted.REVEAL_HAS_FRINGE_COLOR).toBe(true);
		expect(tinted.REVEAL_HAS_ACCENT_COLOR).toBe(true);
		expect(tinted.REVEAL_FRINGE_COLOR).toEqual({ r: 0.9, g: 0.8, b: 0.5 });

		// undefined leaves explicit tint intact
		const untouched = resolvePatch({ revealFringeColor: undefined, revealAccentColor: undefined }, tinted);
		expect(untouched.REVEAL_HAS_FRINGE_COLOR).toBe(true);
		expect(untouched.REVEAL_HAS_ACCENT_COLOR).toBe(true);

		// null clears back to default untinted state
		const cleared = resolvePatch({ revealFringeColor: null, revealAccentColor: null }, tinted);
		expect(cleared.REVEAL_HAS_FRINGE_COLOR).toBe(false);
		expect(cleared.REVEAL_HAS_ACCENT_COLOR).toBe(false);
		expect(cleared.REVEAL_FRINGE_COLOR).toEqual(DEFAULTS.REVEAL_FRINGE_COLOR);
		expect(cleared.REVEAL_ACCENT_COLOR).toEqual(DEFAULTS.REVEAL_ACCENT_COLOR);
	});
});

describe('reveal cover UV mapping (shader math mirror)', () => {
	function mapCoverUv(
		vUv: [number, number],
		canvasRatio: number,
		imgRatio: number,
		fit: RevealCoverFit,
		scale: number
	): { uv: [number, number]; inBounds: boolean } {
		const s = Math.max(scale, 0.01);
		let cx = vUv[0] - 0.5;
		let cy = vUv[1] - 0.5;
		if (fit === 'tile') {
			cx *= canvasRatio / Math.max(imgRatio, 0.0001);
			const fract = (n: number) => n - Math.floor(n);
			return { uv: [fract(cx / s + 0.5), fract(cy / s + 0.5)], inBounds: true };
		}
		if (fit === 'cover') {
			if (canvasRatio > imgRatio) cy *= imgRatio / canvasRatio;
			else cx *= canvasRatio / imgRatio;
		} else {
			if (canvasRatio > imgRatio) cx *= canvasRatio / imgRatio;
			else cy *= imgRatio / canvasRatio;
		}
		const u = cx / s + 0.5;
		const v = cy / s + 0.5;
		return { uv: [u, v], inBounds: u >= 0 && u <= 1 && v >= 0 && v <= 1 };
	}

	it('cover fills a wide canvas without going out of bounds', () => {
		const corner = mapCoverUv([0, 0], 2, 1, 'cover', 1);
		expect(corner.inBounds).toBe(true);
		expect(corner.uv[0]).toBeCloseTo(0, 5);
		expect(corner.uv[1]).toBeCloseTo(0.25, 5);
	});

	it('contain leaves letterbox margins out of bounds on a wide canvas', () => {
		const leftEdge = mapCoverUv([0.05, 0.5], 2, 1, 'contain', 1);
		const center = mapCoverUv([0.5, 0.5], 2, 1, 'contain', 1);
		expect(leftEdge.inBounds).toBe(false);
		expect(center.inBounds).toBe(true);
		expect(center.uv).toEqual([0.5, 0.5]);
	});

	it('tile stays in bounds everywhere and wraps with aspect-preserving scale', () => {
		// On a 2:1 canvas with a 1:1 tile at scale 0.5, moving +0.25 in canvas X advances one full tile
		const a = mapCoverUv([0.25, 0.5], 2, 1, 'tile', 0.5);
		const b = mapCoverUv([0.5, 0.5], 2, 1, 'tile', 0.5);
		expect(a.inBounds).toBe(true);
		expect(b.inBounds).toBe(true);
		expect(a.uv[0]).toBeCloseTo(b.uv[0], 5);
		expect(a.uv[1]).toBeCloseTo(b.uv[1], 5);
	});
});
