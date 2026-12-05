import { afterEach, describe, expect, it } from 'vitest';
import { FluidEngine } from '../FluidEngine.js';
import { createFBO, disposeFBO } from '../gl-utils.js';
import type { FBO } from '../internal-types.js';
import type { FluidConfig } from '../types.js';

interface Harness {
	gl: WebGL2RenderingContext;
	revealCoverReady: boolean;
	renderCore(target: FBO | null): void;
}

// 2x2 quadrant SVG (top-left red, top-right green, bottom-left blue, bottom-right yellow)
// — instant data-URI load with crisp color regions for cover/contain/tile verification.
const QUADRANT_SVG =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
			'<rect x="0" y="0" width="32" height="32" fill="#e03020"/>' +
			'<rect x="32" y="0" width="32" height="32" fill="#20c040"/>' +
			'<rect x="0" y="32" width="32" height="32" fill="#2050e0"/>' +
			'<rect x="32" y="32" width="32" height="32" fill="#e8c820"/>' +
			'</svg>'
	);

const SOLID_TEAL_SVG =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
			'<rect width="32" height="32" fill="#186058"/>' +
			'</svg>'
	);

const created: { engine: FluidEngine; canvas: HTMLCanvasElement; target?: FBO }[] = [];

function makeEngine(config: FluidConfig, width = 128, height = 128) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const engine = new FluidEngine({
		canvas,
		autoStart: false,
		config: {
			reveal: true,
			initialSplatCount: 0,
			curl: 0,
			bloom: false,
			sunrays: false,
			shading: false,
			densityDissipation: 1.0,
			velocityDissipation: 0.98,
			pressure: 1.0,
			pointerInput: false,
			...config
		}
	});
	const h = engine as unknown as Harness;
	const target = createFBO(h.gl, width, height, h.gl.RGBA8, h.gl.RGBA, h.gl.UNSIGNED_BYTE, h.gl.NEAREST);
	created.push({ engine, canvas, target });
	return { engine, h, target, width, height };
}

async function waitCoverReady(h: Harness, timeoutMs = 2000): Promise<void> {
	const deadline = performance.now() + timeoutMs;
	while (!h.revealCoverReady && performance.now() < deadline) {
		await new Promise((r) => setTimeout(r, 10));
	}
	expect(h.revealCoverReady).toBe(true);
}

function renderAndRead(h: Harness, target: FBO, width: number, height: number): Uint8Array {
	h.renderCore(target);
	const px = new Uint8Array(width * height * 4);
	h.gl.bindFramebuffer(h.gl.FRAMEBUFFER, target.fbo);
	h.gl.readPixels(0, 0, width, height, h.gl.RGBA, h.gl.UNSIGNED_BYTE, px);
	h.gl.bindFramebuffer(h.gl.FRAMEBUFFER, null);
	return px;
}

function pixelAt(px: Uint8Array, width: number, x: number, y: number): [number, number, number, number] {
	const i = (y * width + x) * 4;
	return [px[i], px[i + 1], px[i + 2], px[i + 3]];
}

afterEach(() => {
	while (created.length) {
		const item = created.pop()!;
		if (item.target) disposeFBO((item.engine as unknown as Harness).gl, item.target);
		item.engine.dispose();
	}
});

describe('reveal cover texture (WebGL2)', () => {
	it('paints the cover texture opaque at rest and scratches through cleanly without default tint', async () => {
		const { engine, h, target, width, height } = makeEngine({
			revealCoverImageUrl: SOLID_TEAL_SVG,
			revealCoverColor: { r: 1, g: 1, b: 1 }
		});
		await waitCoverReady(h);

		// At rest: full opaque teal cover (#186058 ≈ 24, 96, 88)
		const before = renderAndRead(h, target, width, height);
		const centerBefore = pixelAt(before, width, 64, 64);
		expect(centerBefore[3]).toBe(255);
		expect(centerBefore[0]).toBeLessThan(40);
		expect(centerBefore[1]).toBeGreaterThan(80);
		expect(centerBefore[2]).toBeGreaterThan(75);

		// Scratch through the center
		engine.splat(0.5, 0.5, 0, 0, { r: 12, g: 12, b: 12 });
		engine.advance(1, 1 / 60);
		const after = renderAndRead(h, target, width, height);

		// Center fully transparent (revealed), corner stays opaque teal
		const centerAfter = pixelAt(after, width, 64, 64);
		const cornerAfter = pixelAt(after, width, 4, 4);
		expect(centerAfter[3]).toBe(0);
		expect(cornerAfter[3]).toBe(255);
		expect(cornerAfter[1]).toBeGreaterThan(80);

		// Check feathered edge pixels (alpha between 40 and 200): unpremultiplied hue must stay
		// close to teal (no default blue/navy solid-reveal fringe injected).
		let midCount = 0;
		for (let i = 0; i < after.length; i += 4) {
			const a = after[i + 3];
			if (a >= 50 && a <= 200) {
				midCount++;
				const r = (after[i] / a) * 255;
				const g = (after[i + 1] / a) * 255;
				const b = (after[i + 2] / a) * 255;
				expect(Math.abs(r - 24)).toBeLessThan(20);
				expect(Math.abs(g - 96)).toBeLessThan(20);
				expect(Math.abs(b - 88)).toBeLessThan(20);
			}
		}
		expect(midCount).toBeGreaterThan(0);
	});

	it('applies opt-in revealFringeColor on transition edge and clears it when set to null', async () => {
		const { engine, h, target, width, height } = makeEngine({
			revealCoverImageUrl: SOLID_TEAL_SVG,
			revealFringeColor: { r: 1, g: 0.1, b: 0.1 }
		});
		await waitCoverReady(h);

		engine.splat(0.5, 0.5, 0, 0, { r: 12, g: 12, b: 12 });
		engine.advance(1, 1 / 60);
		const tinted = renderAndRead(h, target, width, height);

		// Transition pixels should shift strongly toward red
		let maxRedUnpremul = 0;
		for (let i = 0; i < tinted.length; i += 4) {
			const a = tinted[i + 3];
			if (a >= 50 && a <= 180) {
				maxRedUnpremul = Math.max(maxRedUnpremul, (tinted[i] / a) * 255);
			}
		}
		expect(maxRedUnpremul).toBeGreaterThan(180);

		// Clear explicit fringe back to null → returns to clean teal feathered edge
		engine.setConfig({ revealFringeColor: null });
		const untinted = renderAndRead(h, target, width, height);
		let maxRedAfterClear = 0;
		for (let i = 0; i < untinted.length; i += 4) {
			const a = untinted[i + 3];
			if (a >= 50 && a <= 180) {
				maxRedAfterClear = Math.max(maxRedAfterClear, (untinted[i] / a) * 255);
			}
		}
		expect(maxRedAfterClear).toBeLessThan(50);
	});

	it('supports contain margins filled with revealCoverColor and seamless tile repetition', async () => {
		// 2:1 canvas with 1:1 quadrant image
		const { engine, h, target, width, height } = makeEngine(
			{
				revealCoverImageUrl: QUADRANT_SVG,
				revealCoverFit: 'contain',
				revealCoverColor: { r: 0.1, g: 0.1, b: 0.1 }
			},
			256,
			128
		);
		await waitCoverReady(h);

		// In contain mode on 2:1 canvas, image spans x in [64..192]; x=10 is letterbox margin (coverColor ≈ 26)
		const containPx = renderAndRead(h, target, width, height);
		const margin = pixelAt(containPx, width, 10, 64);
		expect(margin[3]).toBe(255);
		expect(margin[0]).toBeLessThan(40);
		expect(margin[1]).toBeLessThan(40);
		expect(margin[2]).toBeLessThan(40);

		// Switch to tile mode at scale 0.5: x=10 now samples the tiled quadrant pattern instead of dark gray
		engine.setConfig({ revealCoverFit: 'tile', revealCoverScale: 0.5 });
		const tilePx = renderAndRead(h, target, width, height);
		// Every tiled region should hit bright quadrant colors (max channel > 150)
		const p1 = pixelAt(tilePx, width, 16, 16);
		const p2 = pixelAt(tilePx, width, 144, 16);
		expect(Math.max(p1[0], p1[1], p1[2])).toBeGreaterThan(150);
		expect(Math.max(p2[0], p2[1], p2[2])).toBeGreaterThan(150);
		// Two pixels separated by 128px (2 full 64px tiles at scale 0.5) should match
		expect(Math.abs(p1[0] - p2[0])).toBeLessThan(10);
		expect(Math.abs(p1[1] - p2[1])).toBeLessThan(10);
		expect(Math.abs(p1[2] - p2[2])).toBeLessThan(10);
	});

	it('falls back to opaque revealCoverColor on broken image URL or revert to null (never exposes content)', async () => {
		const { engine, h, target, width, height } = makeEngine({
			revealCoverImageUrl: 'data:image/png;base64,not-valid-image-bytes',
			revealCoverColor: { r: 0.2, g: 0.4, b: 0.6 }
		});
		// Give image error callback a moment to fire
		await new Promise((r) => setTimeout(r, 80));
		const failedPx = renderAndRead(h, target, width, height);
		const c = pixelAt(failedPx, width, 64, 64);
		expect(c[3]).toBe(255);
		expect(Math.abs(c[0] - 51)).toBeLessThan(8);
		expect(Math.abs(c[1] - 102)).toBeLessThan(8);
		expect(Math.abs(c[2] - 153)).toBeLessThan(8);

		// Load a real texture, then revert to null → returns to solid revealCoverColor
		engine.setConfig({ revealCoverImageUrl: SOLID_TEAL_SVG });
		await waitCoverReady(h);
		engine.setConfig({ revealCoverImageUrl: null });
		const revertedPx = renderAndRead(h, target, width, height);
		const rc = pixelAt(revertedPx, width, 64, 64);
		expect(rc[3]).toBe(255);
		expect(Math.abs(rc[2] - 153)).toBeLessThan(8);
	});
});
