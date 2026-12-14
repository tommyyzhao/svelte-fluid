import { describe, expect, it } from 'vitest';
import { FluidEngine } from '../FluidEngine.js';
import type { FluidConfig } from '../types.js';
import { fieldEnergy } from './reducers.js';

interface Internals {
	pointers: { down: boolean; id: number; moved: boolean }[];
	capturedPointers: Set<number>;
}

function setup(config: FluidConfig = {}) {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 128;
	canvas.style.cssText = 'position:fixed;left:0;top:0;width:128px;height:128px';
	document.body.appendChild(canvas);
	const engine = new FluidEngine({
		canvas,
		config: { initialSplatCount: 0, ...config },
		autoStart: false
	});
	return {
		canvas,
		engine,
		internals: engine as unknown as Internals,
		done() {
			engine.dispose();
			canvas.remove();
		}
	};
}

const pe = (type: string, init: PointerEventInit) =>
	new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, ...init });

const energy = (engine: FluidEngine, field: 'velocity' | 'dye' = 'velocity') =>
	fieldEnergy(engine.readField(field).data);

function stroke(target: EventTarget, init: PointerEventInit, xs: number[], y = 64) {
	target.dispatchEvent(pe('pointerdown', { ...init, clientX: xs[0], clientY: y, buttons: 1 }));
	for (const x of xs.slice(1)) {
		target.dispatchEvent(pe('pointermove', { ...init, clientX: x, clientY: y, buttons: 1 }));
	}
}

// advance() skips queued pointer input; update() is the per-frame path that
// applies it (same harness as paused-dirty-render).
const run = (engine: FluidEngine) => {
	const harness = engine as unknown as { rafRunning: boolean; update(): void };
	harness.rafRunning = true;
	harness.update();
	harness.rafRunning = false;
	engine.advance(5, 1 / 60);
};

describe('Pointer Events input', () => {
	for (const pointerType of ['mouse', 'touch', 'pen'] as const) {
		it(`${pointerType} drag raises velocity and dye energy`, () => {
			const { canvas, engine, done } = setup();
			try {
				expect(energy(engine)).toBe(0);
				stroke(
					canvas,
					{ pointerType, pointerId: pointerType === 'mouse' ? 1 : 5, pressure: 0.5 },
					[20, 40, 60, 80, 100]
				);
				run(engine);
				expect(energy(engine)).toBeGreaterThan(0);
				expect(energy(engine, 'dye')).toBeGreaterThan(0);
			} finally {
				done();
			}
		});
	}

	it('hover splats for mouse and pen but never touch', () => {
		for (const [pointerType, expected] of [
			['mouse', true],
			['pen', true],
			['touch', false]
		] as const) {
			const { canvas, engine, done } = setup({ splatOnHover: true });
			try {
				for (const x of [20, 40, 60, 80]) {
					canvas.dispatchEvent(
						pe('pointermove', { pointerType, pointerId: 3, clientX: x, clientY: 64, buttons: 0 })
					);
				}
				run(engine);
				expect(energy(engine) > 0).toBe(expected);
			} finally {
				done();
			}
		}
	});

	it('does not splat on hover without splatOnHover', () => {
		const { canvas, engine, done } = setup();
		try {
			for (const x of [20, 40, 60, 80]) {
				canvas.dispatchEvent(
					pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: x, clientY: 64 })
				);
			}
			run(engine);
			expect(energy(engine)).toBe(0);
		} finally {
			done();
		}
	});

	it('tracks two touches independently per pointerId', () => {
		const { canvas, engine, internals, done } = setup();
		try {
			canvas.dispatchEvent(
				pe('pointerdown', { pointerType: 'touch', pointerId: 11, clientX: 20, clientY: 30, buttons: 1 })
			);
			canvas.dispatchEvent(
				pe('pointerdown', { pointerType: 'touch', pointerId: 12, clientX: 20, clientY: 100, buttons: 1 })
			);
			for (const x of [40, 60, 80]) {
				canvas.dispatchEvent(
					pe('pointermove', { pointerType: 'touch', pointerId: 11, clientX: x, clientY: 30, buttons: 1 })
				);
			}
			const { pointers } = internals;
			expect(
				pointers
					.filter((p) => p.down)
					.map((p) => p.id)
					.sort()
			).toEqual([11, 12]);
			expect(pointers[1].moved).toBe(true);
			expect(pointers[2].moved).toBe(false);
			// Lifting one finger leaves the other down.
			window.dispatchEvent(pe('pointerup', { pointerType: 'touch', pointerId: 11 }));
			expect(pointers.filter((p) => p.down).map((p) => p.id)).toEqual([12]);
			run(engine);
			expect(energy(engine)).toBeGreaterThan(0);
		} finally {
			done();
		}
	});

	it('capture: strokes continue outside the canvas until release', () => {
		const { canvas, engine, internals, done } = setup();
		try {
			const id = 21;
			const captures: number[] = [];
			canvas.setPointerCapture = (pointerId: number) => {
				captures.push(pointerId);
			};
			canvas.dispatchEvent(
				pe('pointerdown', { pointerType: 'mouse', pointerId: id, clientX: 60, clientY: 64, buttons: 1 })
			);
			expect(captures).toEqual([id]);
			// Synthetic events cannot acquire real capture, so stand in for the
			// browser's retargeting: deliver moves to the canvas at coordinates
			// outside its bounds. The stroke must stay down and keep splatting at
			// the (clamped) positions, here just past the right edge.
			for (const x of [135, 145, 155, 400]) {
				canvas.dispatchEvent(
					pe('pointermove', { pointerType: 'mouse', pointerId: id, clientX: x, clientY: 64, buttons: 1 })
				);
			}
			expect(internals.pointers[0].down).toBe(true);
			expect(internals.pointers[0].moved).toBe(true);
			run(engine);
			expect(energy(engine)).toBeGreaterThan(0);
			// Release outside the canvas (window-level) ends the stroke.
			window.dispatchEvent(pe('pointerup', { pointerType: 'mouse', pointerId: id }));
			expect(internals.pointers[0].down).toBe(false);
			expect(internals.capturedPointers.has(id)).toBe(false);
			canvas.dispatchEvent(
				pe('pointermove', { pointerType: 'mouse', pointerId: id, clientX: 330, clientY: 64, buttons: 0 })
			);
			expect(internals.pointers[0].moved).toBe(false);
		} finally {
			done();
		}
	});

	it('window target receives events anywhere', () => {
		const { engine, done } = setup({ pointerTarget: 'window' });
		try {
			stroke(window, { pointerType: 'mouse', pointerId: 1 }, [10, 30, 50, 70]);
			run(engine);
			expect(energy(engine)).toBeGreaterThan(0);
		} finally {
			done();
		}
	});

	it('touch-action is none only while the canvas owns input', () => {
		const { canvas, engine, done } = setup();
		try {
			expect(canvas.style.touchAction).toBe('none');
			engine.setConfig({ pointerInput: false });
			expect(canvas.style.touchAction).toBe('');
			engine.setConfig({ pointerInput: true });
			expect(canvas.style.touchAction).toBe('none');
			engine.setConfig({ pointerTarget: 'window' });
			expect(canvas.style.touchAction).toBe('');
		} finally {
			done();
		}
	});

	it('stick-in-water coupling bounds slow drags and scales velocity proportionally with swipe speed', () => {
		const peakSpeed = (engine: FluidEngine) => {
			const { data } = engine.readField('velocity');
			let max = 0;
			for (let i = 0; i < data.length; i += 4) {
				const s = Math.hypot(data[i], data[i + 1]);
				if (s > max) max = s;
			}
			return max;
		};
		const stepFrame = (engine: FluidEngine, dt: number) => {
			const h = engine as unknown as {
				withGl(fn: () => void): void;
				simulateFrame(dt: number): void;
			};
			h.withGl(() => h.simulateFrame(dt));
		};

		// 128x128 canvas with simResolution=128 (1 px == 1 sim texel), curl=0, velocityDissipation=0
		// so velocity reflects pure stick coupling + incompressible pressure projection.
		const slowCtx = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });
		const fastCtx = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });
		try {
			const dt = 1 / 60;
			// Slow drag: 1 px/frame for 6 frames -> v_cursor = 60 texels/s.
			slowCtx.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 50, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 6; i++) {
				slowCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 50 + i, clientY: 64, buttons: 1 }));
				stepFrame(slowCtx.engine, dt);
			}
			const slowPeak = peakSpeed(slowCtx.engine);

			// Fast swipe: 6 px/frame for 6 frames -> v_cursor = 360 texels/s (6x faster).
			fastCtx.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 30, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 6; i++) {
				fastCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 30 + i * 6, clientY: 64, buttons: 1 }));
				stepFrame(fastCtx.engine, dt);
			}
			const fastPeak = peakSpeed(fastCtx.engine);

			// No multi-frame additive overshoot: peak fluid speed stays below v_cursor (~60 texels/s).
			expect(slowPeak).toBeGreaterThan(15);
			expect(slowPeak).toBeLessThan(65);
			// Fast swipe moves proportionally faster than slow drag while still bounded by v_cursor (~360 texels/s).
			expect(fastPeak).toBeGreaterThan(slowPeak * 3.5);
			expect(fastPeak).toBeLessThan(370);
		} finally {
			slowCtx.done();
			fastCtx.done();
		}
	});

	it('stick-in-water coupling stays consistent across 60 Hz and 120 Hz frames while imperative stir stays additive', () => {
		const peakSpeed = (engine: FluidEngine) => {
			const { data } = engine.readField('velocity');
			let max = 0;
			for (let i = 0; i < data.length; i += 4) {
				const s = Math.hypot(data[i], data[i + 1]);
				if (s > max) max = s;
			}
			return max;
		};
		const stepFrame = (engine: FluidEngine, dt: number) => {
			const h = engine as unknown as {
				withGl(fn: () => void): void;
				simulateFrame(dt: number): void;
			};
			h.withGl(() => h.simulateFrame(dt));
		};

		const hz60 = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });
		const hz120 = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });
		const imp = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatRadius: 0.25 });
		try {
			// Same 240 texels/s motion over 4/60 s (16 px total): 4 steps @ 60 Hz vs 8 steps @ 120 Hz.
			hz60.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 48, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 4; i++) {
				hz60.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 48 + i * 4, clientY: 64, buttons: 1 }));
				stepFrame(hz60.engine, 1 / 60);
			}
			hz120.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 48, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 8; i++) {
				hz120.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 48 + i * 2, clientY: 64, buttons: 1 }));
				stepFrame(hz120.engine, 1 / 120);
			}
			const p60 = peakSpeed(hz60.engine);
			const p120 = peakSpeed(hz120.engine);
			expect(p60).toBeGreaterThan(60);
			expect(Math.abs(p120 - p60) / p60).toBeLessThan(0.2);

			// Imperative stir() remains additive (uBlend = 0): two identical stirs double velocity.
			imp.engine.stir(0.5, 0.5, 40, 0);
			const after1 = peakSpeed(imp.engine);
			imp.engine.stir(0.5, 0.5, 40, 0);
			const after2 = peakSpeed(imp.engine);
			expect(after1).toBeGreaterThan(38);
			expect(after1).toBeLessThanOrEqual(40.1);
			expect(after2).toBeCloseTo(after1 * 2, 1);
		} finally {
			hz60.done();
			hz120.done();
			imp.done();
		}
	});

	it('handles portrait aspect, time-dilated maxTimeStep (wall dt), and splatForce=0 dye-only strokes', () => {
		const peakSpeed = (engine: FluidEngine) => {
			const { data } = engine.readField('velocity');
			let max = 0;
			for (let i = 0; i < data.length; i += 4) {
				const s = Math.hypot(data[i], data[i + 1]);
				if (s > max) max = s;
			}
			return max;
		};

		// Portrait 72x128 (9:16) canvas: horizontal and vertical equal-px drags give matching bounded speeds.
		const pCanvas = document.createElement('canvas');
		pCanvas.width = 72;
		pCanvas.height = 128;
		pCanvas.style.cssText = 'position:fixed;left:0;top:0;width:72px;height:128px';
		document.body.appendChild(pCanvas);
		const pEngine = new FluidEngine({
			canvas: pCanvas,
			config: { initialSplatCount: 0, simResolution: 72, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 },
			autoStart: false
		});

		// Time-dilated (maxTimeStep = 1/120, like TeslaValve) driven with wallDt = 1/60 vs 1/120.
		const td60 = setup({ simResolution: 128, maxTimeStep: 1 / 120, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });
		const td120 = setup({ simResolution: 128, maxTimeStep: 1 / 120, curl: 0, velocityDissipation: 0, splatForce: 2000, splatRadius: 0.15 });

		// Zero force: paints dye with zero velocity injection.
		const zeroCtx = setup({ simResolution: 128, curl: 0, velocityDissipation: 0, splatForce: 0, splatRadius: 0.15 });

		try {
			const stepFrame = (engine: FluidEngine, simDt: number, wallDt = simDt) => {
				const h = engine as unknown as {
					withGl(fn: () => void): void;
					simulateFrame(dt: number, pointerDt?: number): void;
				};
				h.withGl(() => h.simulateFrame(simDt, wallDt));
			};

			// Portrait 2 px/frame vertical drag (120 texels/s).
			pCanvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 36, clientY: 50, buttons: 1 }));
			for (let i = 1; i <= 4; i++) {
				pCanvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 36, clientY: 50 + i * 2, buttons: 1 }));
				stepFrame(pEngine, 1 / 60);
			}
			const pPeak = peakSpeed(pEngine);
			expect(pPeak).toBeGreaterThan(30);
			expect(pPeak).toBeLessThan(125);

			// Time-dilated TeslaValve-like config: same 240 px/s cursor speed at 60 Hz wallDt vs 120 Hz wallDt.
			td60.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 48, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 4; i++) {
				td60.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 48 + i * 4, clientY: 64, buttons: 1 }));
				stepFrame(td60.engine, 1 / 120, 1 / 60);
			}
			td120.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 48, clientY: 64, buttons: 1 }));
			for (let i = 1; i <= 8; i++) {
				td120.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 48 + i * 2, clientY: 64, buttons: 1 }));
				stepFrame(td120.engine, 1 / 120, 1 / 120);
			}
			const t60 = peakSpeed(td60.engine);
			const t120 = peakSpeed(td120.engine);
			expect(t60).toBeGreaterThan(60);
			expect(t60).toBeLessThan(250);
			expect(Math.abs(t120 - t60) / t60).toBeLessThan(0.25);

			// splatForce=0 paints dye without injecting velocity.
			stroke(zeroCtx.canvas, { pointerType: 'mouse', pointerId: 1 }, [40, 50, 60, 70]);
			stepFrame(zeroCtx.engine, 1 / 60);
			expect(energy(zeroCtx.engine, 'velocity')).toBe(0);
			expect(energy(zeroCtx.engine, 'dye')).toBeGreaterThan(0);
		} finally {
			pEngine.dispose();
			pCanvas.remove();
			td60.done();
			td120.done();
			zeroCtx.done();
		}
	});

	it('batches coalesced strokes into continuous capsules, hoists layout rect reads, and avoids wake-frame velocity spikes', () => {
		const { canvas, engine, done } = setup({
			simResolution: 128,
			dyeResolution: 256,
			splatRadius: 0.08,
			splatForce: 2000,
			curl: 0,
			velocityDissipation: 0,
			densityDissipation: 0,
			colorful: false
		});
		const h = engine as unknown as {
			rafRunning: boolean;
			update(): void;
			lastUpdateTime: number;
			settled: boolean;
			wake(): void;
			userPaused: boolean;
		};
		try {
			// 1. Hoisted getBoundingClientRect: 16 coalesced events invoke getBoundingClientRect once.
			let rectCalls = 0;
			const origRect = canvas.getBoundingClientRect.bind(canvas);
			canvas.getBoundingClientRect = () => {
				rectCalls++;
				return origRect();
			};
			canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 16, clientY: 64, buttons: 1 }));
			rectCalls = 0;
			const move = pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 112, clientY: 64, buttons: 1 });
			const coalesced = Array.from({ length: 16 }, (_, k) =>
				pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 16 + (k + 1) * 6, clientY: 64, buttons: 1 })
			);
			Object.defineProperty(move, 'getCoalescedEvents', { value: () => coalesced });
			canvas.dispatchEvent(move);
			expect(rectCalls).toBe(1);

			// 2. Continuous capsule coverage along fast swipe (zero beading gaps).
			h.lastUpdateTime = performance.now() - 16.67;
			h.rafRunning = true;
			h.update();
			h.rafRunning = false;
			const dye = engine.readField('dye');
			const row = Math.floor(dye.height / 2);
			let minLum = Infinity;
			let maxLum = 0;
			for (let x = Math.floor(0.2 * dye.width); x <= Math.floor(0.8 * dye.width); x++) {
				const idx = (row * dye.width + x) * 4;
				const lum = dye.data[idx] + dye.data[idx + 1] + dye.data[idx + 2];
				if (lum < minLum) minLum = lum;
				if (lum > maxLum) maxLum = lum;
			}
			expect(maxLum).toBeGreaterThan(0.05);
			expect(minLum / maxLum).toBeGreaterThan(0.9);
		} finally {
			done();
		}

		// 3. Wake-frame guard: waking from settled with a 5 ms RAF interval matches normal 60 Hz velocity.
		const measurePeak = (elapsedMs: number, fromWake: boolean) => {
			const ctx = setup({
				simResolution: 128,
				dyeResolution: 128,
				splatRadius: 0.12,
				splatForce: 2000,
				curl: 0,
				velocityDissipation: 0
			});
			const harness = ctx.engine as unknown as typeof h;
			try {
				ctx.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 40, clientY: 64, buttons: 1 }));
				if (fromWake) {
					harness.settled = true;
					harness.wake();
					ctx.engine.pause();
					harness.userPaused = false;
				}
				ctx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 52, clientY: 64, buttons: 1 }));
				harness.lastUpdateTime = performance.now() - elapsedMs;
				harness.rafRunning = true;
				harness.update();
				harness.rafRunning = false;
				const v = ctx.engine.readField('velocity');
				let max = 0;
				for (let i = 0; i < v.data.length; i += v.components) {
					const s = Math.hypot(v.data[i], v.data[i + 1]);
					if (s > max) max = s;
				}
				return max;
			} finally {
				ctx.done();
			}
		};
		const steady = measurePeak(16.67, false);
		const wake5ms = measurePeak(5.0, true);
		expect(wake5ms / steady).toBeGreaterThan(0.85);
		expect(wake5ms / steady).toBeLessThan(1.15);
	});

	it('splatOnClick blooms on bare click, and hoverDwellDelay activates hover splatting after stillness then stops after hoverDwellDuration', async () => {
		const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

		// 1. splatOnClick emits an immediate splat on pointerdown without dragging.
		const clickCtx = setup({ splatOnClick: true, splatOnHover: false, densityDissipation: 0 });
		try {
			expect(energy(clickCtx.engine, 'dye')).toBe(0);
			clickCtx.canvas.dispatchEvent(pe('pointerdown', { pointerType: 'mouse', pointerId: 1, clientX: 64, clientY: 64, buttons: 1 }));
			clickCtx.canvas.dispatchEvent(pe('pointerup', { pointerType: 'mouse', pointerId: 1, clientX: 64, clientY: 64, buttons: 0 }));
			expect(energy(clickCtx.engine, 'dye')).toBeGreaterThan(0);
			expect(energy(clickCtx.engine, 'velocity')).toBeGreaterThan(0);
		} finally {
			clickCtx.done();
		}

		// 2. Dwell-to-hover lifecycle: plain hover -> zero; dwell > delay -> blooms; move -> trails for duration -> stops.
		const dwellCtx = setup({
			splatOnHover: false,
			hoverDwellDelay: 0.08,
			hoverDwellDuration: 0.12,
			densityDissipation: 0,
			velocityDissipation: 4
		});
		try {
			// Continuous hover moving faster than hoverDwellDelay must NOT splat.
			for (const x of [20, 45, 70, 95]) {
				dwellCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: x, clientY: 64, buttons: 0 }));
				await wait(25);
			}
			run(dwellCtx.engine);
			expect(energy(dwellCtx.engine, 'dye')).toBe(0);

			// Hold still at (64, 64) for > 80ms -> dwell activates and blooms!
			dwellCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: 64, clientY: 64, buttons: 0 }));
			await wait(120);
			const afterDwellDye = energy(dwellCtx.engine, 'dye');
			expect(afterDwellDye).toBeGreaterThan(0);

			// Start moving the cursor -> continues splatting along the hover trail during hoverDwellDuration.
			for (const x of [76, 92, 108]) {
				dwellCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: x, clientY: 64, buttons: 0 }));
			}
			run(dwellCtx.engine);
			const afterTrailDye = energy(dwellCtx.engine, 'dye');
			expect(afterTrailDye).toBeGreaterThan(afterDwellDye * 1.1);

			// Wait past hoverDwellDuration -> hover stops splatting again.
			await wait(170);
			for (const x of [30, 50, 70]) {
				dwellCtx.canvas.dispatchEvent(pe('pointermove', { pointerType: 'mouse', pointerId: 1, clientX: x, clientY: 16, buttons: 0 }));
			}
			// No hover pointer stroke was queued after the trail duration expired.
			expect(dwellCtx.internals.pointers[0].moved).toBe(false);
			expect(dwellCtx.internals.pointers[0].down).toBe(false);
			run(dwellCtx.engine);
			// And the top band where the expired hover moved remains untouched.
			const dye = dwellCtx.engine.readField('dye');
			const topRow = Math.floor((1 - 16 / 128) * dye.height);
			const topCol = Math.floor((50 / 128) * dye.width);
			const topIdx = (topRow * dye.width + topCol) * dye.components;
			expect(dye.data[topIdx] + dye.data[topIdx + 1] + dye.data[topIdx + 2]).toBeLessThan(0.01);
		} finally {
			dwellCtx.done();
		}
	});
});
