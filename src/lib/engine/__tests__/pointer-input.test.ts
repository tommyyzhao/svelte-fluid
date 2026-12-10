import { describe, expect, it } from 'vitest';
import { MAX_STROKE_SAMPLES_PER_FRAME, MAX_TOUCH_POINTERS } from '../input-bounds.js';
import engineSrc from '../FluidEngine.ts?raw';
import {
	PointerSlots,
	REFERENCE_POINTER_FORCE,
	boundCoalesced,
	clampToCanvas,
	computePointerStickPlan,
	createPointer,
	pointerDeltaToSimTexels,
	pressureScale,
	recordPointerMove,
	seedHoverPointer,
	updatePointerDownData,
	updatePointerUpData
} from '../pointer.js';

const RGB = { r: 1, g: 1, b: 1 };

describe('PointerSlots', () => {
	it('shares slot 0 for mouse and pen, never allocates for them', () => {
		const slots = new PointerSlots();
		expect(slots.slotFor(1, 'mouse', true)).toBe(0);
		expect(slots.slotFor(7, 'pen', true)).toBe(0);
	});

	it('assigns touches lowest free slot per pointerId and reuses released slots', () => {
		const slots = new PointerSlots();
		expect(slots.slotFor(10, 'touch', true)).toBe(1);
		expect(slots.slotFor(11, 'touch', true)).toBe(2);
		expect(slots.slotFor(10, 'touch', true)).toBe(1);
		slots.release(10);
		expect(slots.slotFor(12, 'touch', true)).toBe(1);
	});

	it('does not create slots on move and caps concurrent touches', () => {
		const slots = new PointerSlots();
		expect(slots.slotFor(99, 'touch', false)).toBe(-1);
		for (let i = 0; i < MAX_TOUCH_POINTERS; i++) slots.slotFor(i, 'touch', true);
		expect(slots.slotFor(1000, 'touch', true)).toBe(-1);
	});
});

describe('recordPointerMove', () => {
	it('queues one sample per move with aspect-corrected delta', () => {
		const p = createPointer();
		updatePointerDownData(p, 1, 0, 100, 100, 100, RGB);
		recordPointerMove(p, 10, 100, 100, 100);
		recordPointerMove(p, 20, 100, 100, 100);
		expect(p.sampleCount).toBe(2);
		expect(p.moved).toBe(true);
		expect(p.samples[2]).toBeCloseTo(0.1);
	});

	it('bounds samples per frame and conserves total delta', () => {
		const p = createPointer();
		updatePointerDownData(p, 1, 0, 100, 1000, 100, RGB);
		const n = MAX_STROKE_SAMPLES_PER_FRAME * 4;
		for (let i = 1; i <= n; i++) recordPointerMove(p, i, 100, 1000, 100);
		expect(p.sampleCount).toBe(MAX_STROKE_SAMPLES_PER_FRAME);
		let sum = 0;
		for (let i = 0; i < p.sampleCount; i++) sum += p.samples[4 * i + 2];
		// Aspect 10 > 1 leaves deltaX uncorrected: total = n / 1000.
		expect(sum).toBeCloseTo(n / 1000, 4);
		const last = (MAX_STROKE_SAMPLES_PER_FRAME - 1) * 4;
		expect(p.samples[last]).toBeCloseTo(n / 1000, 4);
	});

	it('ignores zero-delta moves', () => {
		const p = createPointer();
		updatePointerDownData(p, 1, 5, 5, 100, 100, RGB);
		recordPointerMove(p, 5, 5, 100, 100);
		expect(p.sampleCount).toBe(0);
		expect(p.moved).toBe(false);
	});

	it('separates hover tracking (down) from physical button/touch press (pressed)', () => {
		const p = createPointer();
		expect(p.down).toBe(false);
		expect(p.pressed).toBe(false);

		seedHoverPointer(p, 1, 20, 30, 100, 100, RGB);
		expect(p.down).toBe(true);
		expect(p.pressed).toBe(false);
		expect(p.pressureScale).toBe(1);

		recordPointerMove(p, 35, 30, 100, 100);
		expect(p.moved).toBe(true);
		expect(p.pressed).toBe(false);

		updatePointerDownData(p, 1, 35, 30, 100, 100, RGB);
		expect(p.down).toBe(true);
		expect(p.pressed).toBe(true);

		updatePointerUpData(p);
		expect(p.down).toBe(false);
		expect(p.pressed).toBe(false);
	});
});

describe('boundCoalesced', () => {
	it('passes small lists through and thins large ones keeping endpoints', () => {
		const a = [1, 2, 3];
		expect(boundCoalesced(a, 16)).toBe(a);
		const big = Array.from({ length: 1000 }, (_, i) => i);
		const out = boundCoalesced(big, 16);
		expect(out).toHaveLength(16);
		expect(out[0]).toBe(0);
		expect(out[15]).toBe(999);
		expect(boundCoalesced(big, 1)).toEqual([999]);
		expect(boundCoalesced(big, 0)).toEqual([]);
	});
});

describe('pressureScale / clampToCanvas', () => {
	it('scales only pen pressure, within 0.5x-1.5x', () => {
		expect(pressureScale('mouse', 0.5)).toBe(1);
		expect(pressureScale('touch', 1)).toBe(1);
		expect(pressureScale('pen', 0.5)).toBe(1);
		expect(pressureScale('pen', 1)).toBe(1.5);
		expect(pressureScale('pen', 0.01)).toBeCloseTo(0.51);
		expect(pressureScale('pen', 0)).toBe(1);
		expect(pressureScale('pen', Number.NaN)).toBe(1);
		expect(pressureScale('pen', 99)).toBe(1.5);
	});

	it('rejects non-finite and clamps far-outside coordinates', () => {
		expect(clampToCanvas(Number.NaN, 100)).toBeNull();
		expect(clampToCanvas(Infinity, 100)).toBeNull();
		expect(clampToCanvas(-1e9, 100)).toBe(-50);
		expect(clampToCanvas(1e9, 100)).toBe(150);
		expect(clampToCanvas(40, 100)).toBe(40);
	});

	it('scales canvas pointer offsets by actual drawing-buffer ratio rather than raw DPR', () => {
		const start = engineSrc.indexOf('private getCanvasOffset(');
		const body = engineSrc.slice(start, start + 500);
		expect(body).toContain('this.canvas.width / rect.width');
		expect(body).toContain('this.canvas.height / rect.height');
		expect(body).not.toContain('scaleByPixelRatio');
	});
});

describe('computePointerStickPlan (stick-in-water velocity coupling)', () => {
	it('matches exact sim-texel displacement across landscape and portrait aspects', () => {
		// Landscape 1600x900 (aspect 16/9), sim 228x128: 10% move in X or Y.
		const land = createPointer();
		updatePointerDownData(land, 1, 100, 450, 1600, 900, RGB);
		recordPointerMove(land, 260, 360, 1600, 900); // +160px X (+0.1 UV), -90px Y (+0.1 GL UV)
		const landSim = pointerDeltaToSimTexels(land.samples[2], land.samples[3], 1600 / 900, 228, 128);
		expect(landSim.x).toBeCloseTo(22.8, 3);
		expect(landSim.y).toBeCloseTo(12.8, 3);

		// Portrait 900x1600 (aspect 9/16), sim 128x228: 10% move in X or Y.
		const port = createPointer();
		updatePointerDownData(port, 1, 100, 800, 900, 1600, RGB);
		recordPointerMove(port, 190, 640, 900, 1600); // +90px X (+0.1 UV), -160px Y (+0.1 GL UV)
		const portSim = pointerDeltaToSimTexels(port.samples[2], port.samples[3], 900 / 1600, 128, 228);
		expect(portSim.x).toBeCloseTo(12.8, 3);
		expect(portSim.y).toBeCloseTo(22.8, 3);
	});

	it('scales targetSpeed proportionally to cursor speed at reference force and stays frame-rate invariant', () => {
		const slow = createPointer();
		updatePointerDownData(slow, 1, 0, 64, 128, 128, RGB);
		recordPointerMove(slow, 2, 64, 128, 128); // 2 px in 1/60s -> 120 texels/s

		const fast = createPointer();
		updatePointerDownData(fast, 1, 0, 64, 128, 128, RGB);
		recordPointerMove(fast, 8, 64, 128, 128); // 8 px in 1/60s -> 480 texels/s

		const slowPlan = computePointerStickPlan(slow.samples, slow.sampleCount, 1 / 60, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		const fastPlan = computePointerStickPlan(fast.samples, fast.sampleCount, 1 / 60, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		expect(slowPlan.targetSpeed).toBeCloseTo(120, 3);
		expect(fastPlan.targetSpeed).toBeCloseTo(480, 3);
		expect(fastPlan.targetSpeed / slowPlan.targetSpeed).toBeCloseTo(4, 3);

		// 120 Hz: half the displacement in half the dt -> identical targetSpeed and composed blend.
		const half = createPointer();
		updatePointerDownData(half, 1, 0, 64, 128, 128, RGB);
		recordPointerMove(half, 1, 64, 128, 128); // 1 px in 1/120s -> 120 texels/s
		const plan120 = computePointerStickPlan(half.samples, half.sampleCount, 1 / 120, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		expect(plan120.targetSpeed).toBeCloseTo(slowPlan.targetSpeed, 3);
		const composed120 = 1 - Math.pow(1 - plan120.blend, 2);
		expect(composed120).toBeCloseTo(slowPlan.blend, 5);
	});

	it('normalizes coalesced sample blend so high-polling-rate mice match 60 Hz strokes', () => {
		const one = createPointer();
		updatePointerDownData(one, 1, 40, 64, 128, 128, RGB);
		recordPointerMove(one, 42, 64, 128, 128);

		const eight = createPointer();
		updatePointerDownData(eight, 1, 40, 64, 128, 128, RGB);
		for (let i = 1; i <= 8; i++) recordPointerMove(eight, 40 + i * 0.25, 64, 128, 128);

		const p1 = computePointerStickPlan(one.samples, one.sampleCount, 1 / 60, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		const p8 = computePointerStickPlan(eight.samples, eight.sampleCount, 1 / 60, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		expect(p8.targetSpeed).toBeCloseTo(p1.targetSpeed, 3);
		// Evaluate actual Gaussian-weighted composition at the center of the 8 coalesced stamps.
		const radiusUniform = 0.15 / 100;
		const center = 3;
		const stepUv = 0.25 / 128;
		let residual = 1;
		for (let k = 0; k < 8; k++) {
			const d = (k - center) * stepUv;
			const w = Math.exp(-(d * d) / radiusUniform);
			residual *= 1 - w * p8.blend;
		}
		expect(1 - residual).toBeCloseTo(p1.blend, 2);
	});

	it('is monotonic in force, zero at force <= 0, and caps teleport speeds', () => {
		const p = createPointer();
		updatePointerDownData(p, 1, 0, 64, 128, 128, RGB);
		recordPointerMove(p, 4, 64, 128, 128);

		expect(computePointerStickPlan(p.samples, p.sampleCount, 1 / 60, 1, 128, 128, 0.15, 0).blend).toBe(0);
		const low = computePointerStickPlan(p.samples, p.sampleCount, 1 / 60, 1, 128, 128, 0.15, 800);
		const ref = computePointerStickPlan(p.samples, p.sampleCount, 1 / 60, 1, 128, 128, 0.15, REFERENCE_POINTER_FORCE);
		const high = computePointerStickPlan(p.samples, p.sampleCount, 1 / 60, 1, 128, 128, 0.15, 3600);
		expect(low.blend * low.targetSpeed).toBeLessThan(ref.blend * ref.targetSpeed);
		expect(ref.blend * ref.targetSpeed).toBeLessThan(high.blend * high.targetSpeed);

		const teleport = createPointer();
		updatePointerDownData(teleport, 1, 0, 64, 128, 128, RGB);
		recordPointerMove(teleport, 128, 64, 128, 128); // entire canvas in 1 frame
		const capped = computePointerStickPlan(teleport.samples, teleport.sampleCount, 1 / 60, 1, 128, 128, 0.15, 4000);
		expect(capped.targetSpeed).toBeLessThanOrEqual(576);
	});
});
