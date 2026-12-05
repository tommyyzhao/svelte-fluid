import { afterEach, describe, expect, it } from 'vitest';
import { FluidEngine } from '../FluidEngine.js';
import { MetaballEngine } from '../metaball/MetaballEngine.js';
import { buildTextReliefCanvas } from '../metaball/relief.js';
import type { MetaballConfig, MetaballLook } from '../engine-types.js';

const engines: MetaballEngine[] = [];
const fluidEngines: FluidEngine[] = [];

const CANVAS_W = 240;
const CANVAS_H = 140;
const RECT = { x: 56, y: 46, width: 128, height: 48 };

function makeMetaball(config: MetaballConfig = {}) {
	const canvas = document.createElement('canvas');
	canvas.width = CANVAS_W;
	canvas.height = CANVAS_H;
	const engine = new MetaballEngine({
		canvas,
		config: {
			rect: RECT,
			bleed: 44,
			tone: 'light',
			...config
		}
	});
	engine.resize(CANVAS_W, CANVAS_H, 1);
	engines.push(engine);
	return { canvas, engine };
}

function pixelAt(data: Uint8Array, width: number, height: number, domX: number, domY: number): [number, number, number, number] {
	// readPixels is bottom-up; convert DOM y-down to GL y-up.
	const gx = Math.min(width - 1, Math.max(0, Math.round(domX)));
	const gy = Math.min(height - 1, Math.max(0, Math.round(height - 1 - domY)));
	const i = (gy * width + gx) * 4;
	return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

afterEach(() => {
	while (engines.length) engines.pop()!.dispose();
	while (fluidEngines.length) fluidEngines.pop()!.dispose();
});

describe('MetaballEngine (WebGL2)', () => {
	it('renders every look (glass, mercury, gel, fluid) with clean interior and transparent corners', async () => {
		const looks: MetaballLook[] = ['glass', 'mercury', 'gel', 'fluid'];
		const centerAlphas: Record<string, number> = {};

		for (const look of looks) {
			const { engine } = makeMetaball({
				look,
				material: 'water',
				accent: { r: 0.12, g: 0.45, b: 0.95 }
			});

			let fluidCanvas: HTMLCanvasElement | null = null;
			if (look === 'fluid') {
				fluidCanvas = document.createElement('canvas');
				fluidCanvas.width = 128;
				fluidCanvas.height = 64;
				const fe = new FluidEngine({
					canvas: fluidCanvas,
					preferSharedContext: true,
					config: {
						simResolution: 48,
						dyeResolution: 64,
						transparent: false,
						backColor: { r: 16, g: 24, b: 40 },
						initialSplatCount: 4,
						pointerInput: false
					}
				});
				fluidEngines.push(fe);
				// Give the shared host one RAF tick to present the fluid bitmap.
				await new Promise((r) => setTimeout(r, 40));
				engine.setFluidSource(fluidCanvas, true);
			}

			await engine.advance(2);
			const { width, height, data } = engine.readPixels();

			// Center of button must be visibly rendered.
			const center = pixelAt(data, width, height, RECT.x + RECT.width / 2, RECT.y + RECT.height / 2);
			centerAlphas[look] = center[3];
			expect(center[3], `${look} center alpha`).toBeGreaterThan(40);

			// Far corner outside bleed + shadow must be transparent.
			const corner = pixelAt(data, width, height, 2, 2);
			expect(corner[3], `${look} corner alpha`).toBe(0);

			if (look === 'mercury') {
				// Mercury is opaque liquid chrome.
				expect(center[3]).toBeGreaterThanOrEqual(250);
			}
			if (look === 'gel') {
				// Gel with blue accent should have blue channel > red channel at center.
				expect(center[2]).toBeGreaterThan(center[0] + 20);
			}
		}

		// Glass interior is intentionally more translucent than opaque mercury chrome.
		expect(centerAlphas.glass).toBeLessThan(centerAlphas.mercury);
	});

	it('deforms silhouette outward on pointer attract and snaps with Plateau-Rayleigh pinch-off', async () => {
		let pinched = 0;
		const canvas = document.createElement('canvas');
		canvas.width = CANVAS_W;
		canvas.height = CANVAS_H;
		const engine = new MetaballEngine({
			canvas,
			config: {
				look: 'mercury',
				material: 'mercury',
				cursorMode: 'attract',
				pinchOff: true,
				rect: RECT,
				bleed: 44
			},
			onPinchOff: () => {
				pinched++;
			}
		});
		engine.resize(CANVAS_W, CANVAS_H, 1);
		engines.push(engine);

		await engine.advance(2);
		const probeX = RECT.x + RECT.width + 12;
		const probeY = RECT.y + RECT.height / 2;

		// At rest, 12px outside the right rim has low/shadow-only alpha (not opaque mercury body).
		const restPx = engine.readPixels();
		const restProbe = pixelAt(restPx.data, restPx.width, restPx.height, probeX, probeY);
		expect(restProbe[3]).toBeLessThan(80);

		// Move pointer 16px outside the right edge: liquid meniscus stretches right across probeX.
		engine.setPointer(RECT.x + RECT.width + 16, probeY);
		await engine.advance(10);
		const pulledPx = engine.readPixels();
		const pulledProbe = pixelAt(pulledPx.data, pulledPx.width, pulledPx.height, probeX, probeY);
		expect(pulledProbe[3]).toBeGreaterThan(200);

		// Pull past breakup distance -> Plateau-Rayleigh pinch-off triggers!
		engine.setPointer(RECT.x + RECT.width + 44, probeY);
		await engine.advance(2);
		expect(pinched).toBe(1);
		expect(engine.pinchCount).toBe(1);
	});

	it('indents the rim in repel mode and settles back to idle after click ripples', async () => {
		const { engine } = makeMetaball({
			look: 'mercury',
			material: 'mercury',
			cursorMode: 'repel'
		});

		const rimX = RECT.x + RECT.width - 3;
		const rimY = RECT.y + RECT.height / 2;

		await engine.advance(2);
		const rest = engine.readPixels();
		expect(pixelAt(rest.data, rest.width, rest.height, rimX, rimY)[3]).toBeGreaterThan(220);

		// Repel cursor right on the edge dents the mercury inward past rimX.
		engine.setPointer(RECT.x + RECT.width + 1, rimY);
		await engine.advance(14);
		const repelled = engine.readPixels();
		expect(pixelAt(repelled.data, repelled.width, repelled.height, rimX, rimY)[3]).toBeLessThan(120);

		// Hovering across the outer repelReach boundary must NEVER render a stray exterior blob at the cursor.
		for (const dx of [24, 26, 27, 29, 32]) {
			const px = RECT.x + RECT.width + dx;
			engine.setPointer(px, rimY);
			await engine.advance(2);
			const frame = engine.readPixels();
			expect(pixelAt(frame.data, frame.width, frame.height, px, rimY)[3], `stray blob at dx=${dx}`).toBeLessThan(20);
		}

		// Leave pointer, fire a click impulse, and verify settling returns to idle.
		engine.leavePointer();
		engine.impulse(RECT.x + 12, rimY, 1.0);
		await engine.advance(2);
		expect(engine.settled).toBe(false);

		await engine.advance(240);
		expect(engine.settled).toBe(true);
	});

	it('imprints relief text directly into liquid mercury reflections and keeps pinchOff=false unbroken', async () => {
		const { engine } = makeMetaball({
			look: 'mercury',
			material: 'mercury',
			cursorMode: 'attract',
			pinchOff: false,
			escapeBounds: false
		});

		await engine.advance(2);
		const plain = engine.readPixels();

		const relief = buildTextReliefCanvas({
			text: 'Chrome',
			font: '700 18px sans-serif',
			widthCss: RECT.width,
			heightCss: RECT.height
		});
		expect(relief).not.toBeNull();
		engine.setTextRelief(relief);
		await engine.advance(2);
		const imprinted = engine.readPixels();

		// Measure luminance difference across the button center where the stamped glyphs sit.
		let diffSum = 0;
		for (let y = RECT.y + 12; y < RECT.y + RECT.height - 12; y += 2) {
			for (let x = RECT.x + 20; x < RECT.x + RECT.width - 20; x += 2) {
				const a = pixelAt(plain.data, plain.width, plain.height, x, y);
				const b = pixelAt(imprinted.data, imprinted.width, imprinted.height, x, y);
				diffSum += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
			}
		}
		expect(diffSum).toBeGreaterThan(2000);

		// With pinchOff: false, pulling well past the edge must NOT leave a detached floating orb.
		const midY = RECT.y + RECT.height / 2;
		engine.setPointer(RECT.x + RECT.width + 20, midY);
		await engine.advance(10);
		engine.setPointer(RECT.x + RECT.width + 48, midY);
		await engine.advance(12);
		expect(engine.pinchCount).toBe(0);
		const afterPull = engine.readPixels();
		const farProbe = pixelAt(afterPull.data, afterPull.width, afterPull.height, RECT.x + RECT.width + 38, midY);
		expect(farProbe[3]).toBeLessThan(30);
	});

	it('renders instanced floating splatter and pinch-off satellites via MetaballDropletPortal without WebGL errors', async () => {
		const errors: unknown[] = [];
		const canvas = document.createElement('canvas');
		canvas.width = CANVAS_W;
		canvas.height = CANVAS_H;
		canvas.style.cssText = 'position:fixed;top:80px;left:80px;width:240px;height:140px;';
		document.body.appendChild(canvas);

		const engine = new MetaballEngine({
			canvas,
			config: {
				look: 'gel',
				material: 'water',
				cursorMode: 'attract',
				pinchOff: true,
				splatter: true,
				gravity: true,
				escapeBounds: true,
				rect: RECT,
				bleed: 44
			},
			onFrameError: (err) => errors.push(err)
		});
		engine.resize(CANVAS_W, CANVAS_H, 1);
		engines.push(engine);

		try {
			const midY = RECT.y + RECT.height / 2;
			// High-speed rim slash spawns instanced splatter droplets in the floating portal.
			engine.setPointer(RECT.x + RECT.width - 10, midY, 0);
			await engine.advance(1);
			engine.setPointer(RECT.x + RECT.width + 26, midY - 6, 8.33);
			await engine.advance(1);

			expect(engine.pinchCount).toBe(0);
			expect(engine.hasActiveBead).toBe(true);
			// Let the instanced portal compile DROPLET_INSTANCED_VS/FS and render on real GPU.
			await new Promise((r) => setTimeout(r, 60));
			expect(errors).toEqual([]);
		} finally {
			engine.dispose();
			canvas.remove();
		}
	});
});
