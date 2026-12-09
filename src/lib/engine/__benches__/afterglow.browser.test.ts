import { afterEach, describe, expect, it } from 'vitest';
import { FluidEngine, _setContextTier } from '../FluidEngine.js';
import { AFTERGLOW_CONFIG, AFTERGLOW_MARBLING_CONFIG, AFTERGLOW_THERMAL_CONFIG } from '../../presets/registry.js';
import type { FluidConfig } from '../types.js';

const engines: FluidEngine[] = [];

afterEach(() => {
	for (const engine of engines.splice(0)) engine.dispose();
	_setContextTier('auto');
});

function createEngine(config: FluidConfig, shared = false, size = 128) {
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	_setContextTier(shared);
	try {
		const engine = new FluidEngine({
			canvas,
			autoStart: false,
			config: {
				simResolution: 64,
				dyeResolution: 128,
				pointerInput: false,
				bloom: false,
				sunrays: false,
				...config
			}
		});
		engines.push(engine);
		return { engine, canvas };
	} finally {
		_setContextTier('auto');
	}
}

function dyeStats(engine: FluidEngine) {
	const { data } = engine.readField('dye');
	let minLum = Infinity;
	let maxLum = 0;
	let sumLum = 0;
	let sumSq = 0;
	let maxChan = 0;
	let sumHeight = 0;
	const n = data.length / 4;
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];
		const a = data[i + 3];
		expect(Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(a)).toBe(true);
		const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
		if (lum < minLum) minLum = lum;
		if (lum > maxLum) maxLum = lum;
		maxChan = Math.max(maxChan, r, g, b);
		sumLum += lum;
		sumSq += lum * lum;
		sumHeight += a;
	}
	const meanLum = sumLum / n;
	const variance = Math.max(0, sumSq / n - meanLum * meanLum);
	return { minLum, maxLum, meanLum, stdLum: Math.sqrt(variance), maxChan, meanHeight: sumHeight / n };
}

function maxSpeed(engine: FluidEngine) {
	const { data } = engine.readField('velocity');
	let peak = 0;
	for (let i = 0; i < data.length; i += 2) {
		const vx = data[i];
		const vy = data[i + 1];
		expect(Number.isFinite(vx) && Number.isFinite(vy)).toBe(true);
		const s = Math.hypot(vx, vy);
		if (s > peak) peak = s;
	}
	return peak;
}

describe('Afterglow / initialFill / decay-lock / stir-only hardware WebGL2', () => {
	it('default Afterglow stratified giant multi-splats flood the canvas homogeneously, cool gently along exp curve, then lock', () => {
		const { engine } = createEngine({ ...AFTERGLOW_CONFIG, seed: 101 });
		const s0 = dyeStats(engine);
		// Stratified giant opening splats cover the entire domain on frame 0 with no dark corners.
		expect(s0.minLum).toBeGreaterThan(0.25);
		expect(s0.meanLum).toBeGreaterThan(0.8);
		expect(maxSpeed(engine)).toBeGreaterThan(10);

		// Advance past the 10s exponential cooling tail (600 steps at 60 Hz) into exact zero-decay lock.
		engine.advance(600, 1 / 60);
		expect(engine.isDecayLocked).toBe(true);
		const locked = dyeStats(engine);
		// Cools from incandescent Big Bang into a lush, locked tapestry with vivid contrast.
		expect(locked.meanLum).toBeLessThan(s0.meanLum * 0.85);
		expect(locked.meanLum).toBeGreaterThan(0.5);
		expect(locked.stdLum).toBeGreaterThan(0.05);

		// Stirring after lock conserves dye mass.
		for (let i = 0; i < 10; i++) {
			const angle = (i / 10) * Math.PI * 2;
			engine.stir(0.5 + 0.2 * Math.cos(angle), 0.5 + 0.2 * Math.sin(angle), -350 * Math.sin(angle), 350 * Math.cos(angle), 0.24);
			engine.advance(3, 1 / 60);
		}
		const afterStir = dyeStats(engine);
		expect(Math.abs(afterStir.meanLum - locked.meanLum) / locked.meanLum).toBeLessThan(0.06);
	});

	it('initialFill (marbling variant) populates the entire canvas homogeneously at t = 0 with zero dark corners', () => {
		const { engine } = createEngine({ ...AFTERGLOW_MARBLING_CONFIG, seed: 101 });
		const s0 = dyeStats(engine);
		// Frame 0 sits bright across the whole domain (homogeneous incandescent opening).
		expect(s0.minLum).toBeGreaterThan(0.5);
		expect(s0.meanLum).toBeGreaterThan(1.4);
		expect(s0.maxChan).toBeGreaterThan(2.0);
		expect(maxSpeed(engine)).toBeGreaterThan(1);
	});

	it('decays slightly into a rich tapestry, auto-locks at densityLockTarget, then conserves dye mass under stirring', () => {
		const { engine } = createEngine({
			...AFTERGLOW_MARBLING_CONFIG,
			seed: 202,
			initialDensityDissipation: 1.4,
			initialDensityDissipationDuration: 4.0,
			densityLockTarget: 1.25
		});
		const opening = dyeStats(engine);
		expect(engine.isDecayLocked).toBe(false);

		// Advance until densityLockTarget triggers before the 4s ramp expires.
		engine.advance(140, 1 / 60);
		expect(engine.isDecayLocked).toBe(true);
		const locked = dyeStats(engine);
		expect(locked.meanLum).toBeLessThan(opening.meanLum * 0.75);
		expect(locked.meanLum).toBeGreaterThan(0.25);

		// Stir vigorously without adding any splats or decaying further.
		for (let i = 0; i < 12; i++) {
			const angle = (i / 12) * Math.PI * 2;
			engine.stir(0.5 + 0.2 * Math.cos(angle), 0.5 + 0.2 * Math.sin(angle), -350 * Math.sin(angle), 350 * Math.cos(angle), 0.22);
			engine.advance(3, 1 / 60);
		}
		expect(maxSpeed(engine)).toBeGreaterThan(5);
		const afterStir = dyeStats(engine);
		// Zero new dye and zero decay: mean luminance and deposited height stay conserved within advection rounding.
		expect(Math.abs(afterStir.meanLum - locked.meanLum) / locked.meanLum).toBeLessThan(0.06);
		expect(Math.abs(afterStir.meanHeight - locked.meanHeight) / Math.max(locked.meanHeight, 1e-4)).toBeLessThan(0.06);
	});

	it('MacCormack dye advection preserves significantly more spatial contrast under repeated stirring than semi-Lagrangian', () => {
		const base: FluidConfig = {
			initialSplatCount: 0,
			initialFill: {
				mode: 'palette',
				intensity: 1.4,
				scale: 3.0,
				contrast: 0.75,
				swirl: 28
			},
			densityDissipation: 0,
			velocityDissipation: 0.15,
			curl: 18,
			seed: 303
		};
		const sl = createEngine({ ...base, dyeAdvection: 'semilagrangian' }).engine;
		const mc = createEngine({ ...base, dyeAdvection: 'maccormack' }).engine;

		for (let i = 0; i < 30; i++) {
			const t = (i / 30) * Math.PI * 2;
			const x = 0.5 + 0.24 * Math.cos(t);
			const y = 0.5 + 0.24 * Math.sin(t);
			const dx = -420 * Math.sin(t);
			const dy = 420 * Math.cos(t);
			sl.stir(x, y, dx, dy, 0.2);
			mc.stir(x, y, dx, dy, 0.2);
			sl.advance(4, 1 / 60);
			mc.advance(4, 1 / 60);
		}
		const slStats = dyeStats(sl);
		const mcStats = dyeStats(mc);
		expect(mcStats.stdLum).toBeGreaterThan(slStats.stdLum * 1.15);
	});

	it('supports imperative lockDecay(), unlockDecay(), and reseed() cleanly', () => {
		const { engine } = createEngine({
			initialSplatCount: 0,
			initialFill: { mode: 'energy', intensity: 2.5, swirl: 10 },
			densityDissipation: 1.5,
			seed: 404
		});
		const t0 = dyeStats(engine);
		engine.lockDecay();
		expect(engine.isDecayLocked).toBe(true);
		engine.advance(60, 1 / 60);
		const whileLocked = dyeStats(engine);
		expect(Math.abs(whileLocked.meanLum - t0.meanLum) / t0.meanLum).toBeLessThan(0.05);

		engine.unlockDecay();
		expect(engine.isDecayLocked).toBe(false);
		engine.advance(60, 1 / 60);
		const afterUnlock = dyeStats(engine);
		expect(afterUnlock.meanLum).toBeLessThan(whileLocked.meanLum * 0.5);

		engine.reseed();
		const reseeded = dyeStats(engine);
		expect(Math.abs(reseeded.meanLum - t0.meanLum) / t0.meanLum).toBeLessThan(0.02);
	});

	it('ambientDrift sustains bounded curl velocity forever without exploding under cursor strokes', () => {
		const { engine } = createEngine({
			initialSplatCount: 0,
			initialFill: { mode: 'palette', intensity: 1.5, swirl: 0 },
			densityDissipation: 0,
			velocityDissipation: 0.25,
			ambientDrift: 24,
			seed: 505
		});
		expect(maxSpeed(engine)).toBe(0);
		engine.advance(60, 1 / 60);
		const cruise = maxSpeed(engine);
		expect(cruise).toBeGreaterThan(2);
		expect(cruise).toBeLessThan(400);

		// Pump aggressively with stir; soft speed ceiling + damping keep velocity finite & bounded.
		for (let i = 0; i < 20; i++) {
			engine.stir(0.5, 0.5, 900, 900, 0.25);
			engine.advance(2, 1 / 60);
		}
		expect(maxSpeed(engine)).toBeLessThan(1001);
	});

	it('renders Afterglow thermal colorRamp mode cleanly on both own and shared WebGL2 contexts', () => {
		for (const shared of [false, true]) {
			const { engine } = createEngine({ ...AFTERGLOW_THERMAL_CONFIG, seed: 606 }, shared);
			engine.advance(135, 1 / 60);
			expect(engine.isDecayLocked).toBe(true);
			const s = dyeStats(engine);
			expect(s.meanLum).toBeGreaterThan(0.4);
			expect(s.maxChan).toBeLessThan(1.3);
		}
	});
});
