import { afterEach, describe, expect, it } from 'vitest';
import { FluidEngine, _setContextTier } from '../FluidEngine.js';
import { AFTERGLOW_CONFIG, AFTERGLOW_RANDOM_CONFIG, AFTERGLOW_MARBLING_CONFIG, AFTERGLOW_THERMAL_CONFIG, FUZZY_LIQUID_CONFIG } from '../../presets/registry.js';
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
	let minChan = Infinity;
	let whitePixels = 0;
	let sumHeight = 0;
	let sumSat = 0;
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
		const hi = Math.max(r, g, b);
		const lo = Math.min(r, g, b);
		if (lo < minChan) minChan = lo;
		if (lo >= 1.0) whitePixels++;
		maxChan = Math.max(maxChan, hi);
		sumSat += hi > 1e-4 ? (hi - lo) / hi : 0;
		sumLum += lum;
		sumSq += lum * lum;
		sumHeight += a;
	}
	const meanLum = sumLum / n;
	const variance = Math.max(0, sumSq / n - meanLum * meanLum);
	return {
		minLum,
		maxLum,
		meanLum,
		stdLum: Math.sqrt(variance),
		maxChan,
		minChan,
		whiteFraction: whitePixels / n,
		meanHeight: sumHeight / n,
		meanSat: sumSat / n
	};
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
	it('couples a hover stroke gently to nearby water without adding dye', () => {
		const { engine, canvas } = createEngine({
			...AFTERGLOW_CONFIG, initialSplatDensity: null, ambientDrift: 0, pointerTarget: 'canvas'
		});
		document.body.appendChild(canvas);
		try {
			const rect = canvas.getBoundingClientRect();
			for (const x of [60, 64]) {
				canvas.dispatchEvent(new PointerEvent('pointermove', {
					pointerId: 1, pointerType: 'mouse', clientX: rect.left + x, clientY: rect.top + 64
				}));
			}
			// advance() only runs the solver. Consume queued input as the RAF loop does.
			(engine as unknown as { applyInputs(dt: number): void }).applyInputs(1 / 60);
			const peak = maxSpeed(engine);
			const cursorSpeed = 4 * 60;
			expect(peak).toBeGreaterThan(0.02 * cursorSpeed);
			expect(peak).toBeLessThan(0.12 * cursorSpeed);
			const { data, width } = engine.readField('velocity');
			expect(Math.abs(data[2 * (69 * width + 62)])).toBeLessThan(0.01 * peak);
			expect(dyeStats(engine).maxChan).toBe(0);
		} finally {
			canvas.remove();
		}
	});

	it('default Afterglow stratified giant multi-splats flood the canvas homogeneously, cool gently in ~3.2s, lock, and never fade to black on hover', () => {
		const { engine, canvas } = createEngine({
			...AFTERGLOW_CONFIG,
			pointerInput: true,
			pointerTarget: 'window',
			interactionDensityDissipation: 0.06,
			seed: 101
		});
		document.body.appendChild(canvas);
		try {
			const s0 = dyeStats(engine);
			// Big Bang opening: 100% homogeneous pure-white overexposure on frame 0
			// while retaining a strong HDR chromatic ratio underneath so slow cooling reveals vivid ribbons.
			expect(s0.whiteFraction, JSON.stringify({ minChan: s0.minChan, whiteFraction: s0.whiteFraction, s0Sat: s0.meanSat })).toBeGreaterThan(0.99);
			expect(s0.meanSat).toBeGreaterThan(0.35);
			expect(maxSpeed(engine)).toBeGreaterThan(10);

			// At T+0.5s (30 steps at 60 Hz): STILL practically overblown white exposure (>85% clipped white),
			// with only the tiniest microscopic hints of color beginning to emerge.
			engine.advance(30, 1 / 60);
			const sHalf = dyeStats(engine);
			expect(
				sHalf.whiteFraction,
				JSON.stringify({ t05White: sHalf.whiteFraction, t05MinChan: sHalf.minChan, t05Lum: sHalf.meanLum, t05Sat: sHalf.meanSat })
			).toBeGreaterThan(0.85);

			// Advance through the slow asymptotic exponential cooling tail (8.0s total -> 465 more steps) into exact zero-decay lock.
			engine.advance(465, 1 / 60);
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);
			const locked = dyeStats(engine);
			// Cools straight out of overblown white into vivid, luminous colored ribbons (never white-to-gray).
			expect(locked.meanLum, JSON.stringify({ s0: s0.meanLum, locked: locked.meanLum, lockedSat: locked.meanSat, whiteFraction: locked.whiteFraction })).toBeLessThan(s0.meanLum * 0.25);
			expect(locked.meanLum).toBeGreaterThan(0.35);
			expect(locked.whiteFraction).toBeLessThan(0.3);
			expect(locked.meanSat, JSON.stringify({ lockedSat: locked.meanSat, lockedLum: locked.meanLum })).toBeGreaterThan(0.35);
			expect(locked.stdLum).toBeGreaterThan(0.05);

			// Regression test: hovering on a window-targeted FluidBackground must NEVER trigger
			// interactionDensityDissipation or paint dye in hybrid mode; after 10s of hover + idle,
			// dye stays locked and never fades to black.
			const rect = canvas.getBoundingClientRect();
			for (let i = 0; i < 6; i++) {
				window.dispatchEvent(
					new PointerEvent('pointermove', {
						pointerId: 1,
						pointerType: 'mouse',
						buttons: 0,
						clientX: rect.left + 20 + i * 16,
						clientY: rect.top + 64,
						bubbles: true
					})
				);
				(engine as unknown as { applyInputs(dt: number): void }).applyInputs(1 / 60);
				engine.advance(2, 1 / 60);
			}
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);
			const afterHover = dyeStats(engine);

			// Advance 10 full seconds (600 frames) post-lock while pointer remains hovered (never pressed).
			engine.advance(600, 1 / 60);
			const after10s = dyeStats(engine);
			const speed10s = maxSpeed(engine);
			// Advance another 10 full seconds (600 frames) to verify long-term steady-state conservation.
			engine.advance(600, 1 / 60);
			const after20s = dyeStats(engine);
			const speed20s = maxSpeed(engine);
			// A uniformly colored moving field can have high saturation and speed.
			// Check spatial chroma differences and actual changes to the RGB field.
			const before = engine.readField('dye').data;
			engine.advance(60, 1 / 60);
			const after = engine.readField('dye').data;
			let delta = 0;
			let chroma = 0;
			let chromaSq = 0;
			const pixels = before.length / 4;
			for (let i = 0; i < before.length; i += 4) {
				const rb = before[i] - before[i + 2];
				chroma += rb;
				chromaSq += rb * rb;
				delta += Math.abs(after[i] - before[i]);
			}
			expect(Math.sqrt(chromaSq / pixels - (chroma / pixels) ** 2)).toBeGreaterThan(0.05);
			expect(delta / pixels).toBeGreaterThan(0.001);
			const statsMsg = JSON.stringify({
				s0: s0.meanLum.toFixed(4),
				locked: locked.meanLum.toFixed(4),
				afterHover: afterHover.meanLum.toFixed(4),
				after10s: after10s.meanLum.toFixed(4),
				after20s: after20s.meanLum.toFixed(4),
				speed10s: speed10s.toFixed(4),
				speed20s: speed20s.toFixed(4)
			});
			// Retains bright locked tapestry without hover black-out and keeps fine micro-ruffles alive (viscosity 0, curl 30).
			expect(after10s.meanLum, statsMsg).toBeGreaterThan(locked.meanLum * 0.8);
			expect(after20s.meanLum, statsMsg).toBeGreaterThan(after10s.meanLum * 0.85);
			expect(speed10s, statsMsg).toBeGreaterThan(3);

			// Stirring after lock conserves dye mass.
			for (let i = 0; i < 10; i++) {
				const angle = (i / 10) * Math.PI * 2;
				engine.stir(0.5 + 0.2 * Math.cos(angle), 0.5 + 0.2 * Math.sin(angle), -350 * Math.sin(angle), 350 * Math.cos(angle), 0.24);
				engine.advance(3, 1 / 60);
			}
			const afterStir = dyeStats(engine);
			expect(Math.abs(afterStir.meanLum - after10s.meanLum) / after10s.meanLum).toBeLessThan(0.1);
		} finally {
			canvas.remove();
		}
	});

	it('recovers the cooled colors after a flat wash and forgets them on reseed', () => {
		const { engine } = createEngine({
			initialSplatCount: 0, densityDissipation: 0, dyeAdvection: 'marbled',
			dyeMixMode: 'paint', splatRadius: 10, curl: 0
		}, true);
		engine.splat(0.5, 0.5, 0, 0, { r: 1, g: 0, b: 0 });
		engine.advance(2, 1 / 60);
		engine.setConfig({ splatRadius: 1000 });
		for (let i = 0; i < 5; i++) engine.splat(0.5, 0.5, 0, 0, { r: 0.5, g: 0.5, b: 0.5 });
		expect(dyeStats(engine).meanSat).toBeLessThan(0.02);
		engine.advance(180, 1 / 60);
		expect(dyeStats(engine).meanSat).toBeGreaterThan(0.2);
		engine.reseed();
		engine.advance(60, 1 / 60);
		expect(dyeStats(engine).maxChan).toBe(0);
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

	it('ignores right-clicks and data-fluid-ignore HUD controls on window targets, and clears pressed state on blur', () => {
		const { engine, canvas } = createEngine({
			...AFTERGLOW_CONFIG,
			pointerInput: true,
			pointerTarget: 'window',
			interactionDensityDissipation: 0.08,
			seed: 707
		});
		const hud = document.createElement('div');
		hud.setAttribute('data-fluid-ignore', '');
		const btn = document.createElement('button');
		hud.appendChild(btn);
		document.body.append(canvas, hud);
		try {
			engine.advance(490, 1 / 60);
			expect(engine.isDecayLocked).toBe(true);
			const rect = canvas.getBoundingClientRect();

			// Hover over the panel must also break the stroke before canvas re-entry.
			const mouse = (x: number) => new PointerEvent('pointermove', {
				pointerId: 1, pointerType: 'mouse', clientX: rect.left + x, clientY: rect.top + 40, bubbles: true
			});
			const { pointers } = engine as unknown as { pointers: { moved: boolean }[] };
			canvas.dispatchEvent(mouse(10));
			canvas.dispatchEvent(mouse(15));
			expect(pointers[0].moved).toBe(true);
			btn.dispatchEvent(mouse(45));
			expect(pointers[0].moved).toBe(false);
			canvas.dispatchEvent(mouse(80));
			expect(pointers[0].moved).toBe(false);

			// Right-click must never engage pressed state.
			window.dispatchEvent(
				new PointerEvent('pointerdown', {
					pointerId: 1,
					pointerType: 'mouse',
					button: 2,
					buttons: 2,
					clientX: rect.left + 40,
					clientY: rect.top + 40,
					bubbles: true
				})
			);
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);

			// Primary click on a HUD control inside [data-fluid-ignore] must not engage pressed state.
			btn.dispatchEvent(
				new PointerEvent('pointerdown', {
					pointerId: 1,
					pointerType: 'mouse',
					button: 0,
					buttons: 1,
					clientX: rect.left + 40,
					clientY: rect.top + 40,
					bubbles: true
				})
			);
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);

			// Primary click directly on canvas engages interaction dissipation, and blur clears it cleanly.
			canvas.dispatchEvent(
				new PointerEvent('pointerdown', {
					pointerId: 1,
					pointerType: 'mouse',
					button: 0,
					buttons: 1,
					clientX: rect.left + 40,
					clientY: rect.top + 40,
					bubbles: true
				})
			);
			expect(engine.isDecayLocked).toBe(false);
			expect(engine.effectiveDensityDissipation).toBeCloseTo(0.08, 5);

			window.dispatchEvent(new Event('blur'));
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);
		} finally {
			hud.remove();
			canvas.remove();
		}
	});

	it('holds initialBackColor during the opening plateau and smoothly fades to backColor over initialBackColorDuration', () => {
		const { engine } = createEngine({
			initialSplatCount: 0,
			initialSplatDensity: null,
			initialFill: null,
			backColor: { r: 0, g: 0, b: 0 },
			initialBackColor: { r: 255, g: 255, b: 255 },
			initialBackColorDuration: 2.0
		});
		const harness = engine as unknown as {
			gl: WebGL2RenderingContext;
			renderCore(target: null): void;
		};
		const readCenterR = () => {
			harness.renderCore(null);
			const px = new Uint8Array(4);
			harness.gl.readPixels(64, 64, 1, 1, harness.gl.RGBA, harness.gl.UNSIGNED_BYTE, px);
			return px[0];
		};

		// t = 0s and t = 0.5s (inside 35% hold plateau = 0.7s): backdrop stays pure white.
		expect(readCenterR()).toBeGreaterThan(250);
		engine.advance(30, 1 / 60);
		expect(readCenterR()).toBeGreaterThan(250);

		// Mid-fade (t = 1.35s): halfway between white and black.
		engine.advance(51, 1 / 60);
		const mid = readCenterR();
		expect(mid).toBeGreaterThan(80);
		expect(mid).toBeLessThan(185);

		// Post-fade (t = 2.1s): settled cleanly on backColor (black).
		engine.advance(45, 1 / 60);
		expect(readCenterR()).toBeLessThan(4);
	});

	it('keeps clipped dye tinted after both backdrop fade and cooling lock', () => {
		const { engine } = createEngine({
			...AFTERGLOW_RANDOM_CONFIG, seed: 704,
			initialBackColor: { r: 255, g: 224, b: 199 }, initialBackColorDuration: 0.5
		});
		const renderer = engine as unknown as { gl: WebGL2RenderingContext; renderCore(target: null): void };
		const read = () => {
			renderer.renderCore(null);
			const pixel = new Uint8Array(4);
			const gl = renderer.gl;
			gl.readPixels(64, 64, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
			return Array.from(pixel);
		};
		for (const steps of [0, 36]) {
			engine.advance(steps, 1 / 60);
			const pixel = read();
			for (const [i, channel] of [255, 224, 199].entries()) {
				expect(Math.abs(pixel[i] - channel), JSON.stringify(pixel)).toBeLessThanOrEqual(2);
			}
		}
		engine.advance(630, 1 / 60);
		expect(engine.isDecayLocked).toBe(true);
		// At the 0.9 default much of the original burst is still clipped.
		const pixels = new Uint8Array(128 * 128 * 4);
		renderer.renderCore(null);
		const { gl } = renderer;
		gl.readPixels(0, 0, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		let peach = 0;
		let white = 0;
		for (let i = 0; i < pixels.length; i += 4) {
			if (pixels[i] >= 253 && Math.abs(pixels[i+1] - 224) <= 2 && Math.abs(pixels[i+2] - 199) <= 2) peach++;
			if (Math.min(pixels[i], pixels[i+1], pixels[i+2]) >= 250) white++;
		}
		expect(peach).toBeGreaterThan(128 * 128 * 0.1);
		expect(white).toBe(0);
		// Force a clipped highlight independently of the random layout.
		engine.splat(0.5, 0.5, 0, 0, { r: 10, g: 10, b: 10 });
		const locked = read();
		for (const [i, channel] of [255, 224, 199].entries()) {
			expect(Math.abs(locked[i] - channel), JSON.stringify(locked)).toBeLessThanOrEqual(2);
		}
		engine.setConfig({ initialBackColor: null });
		expect(Math.min(...read())).toBeGreaterThan(250);
		engine.reseed();
		expect(Math.min(...read())).toBeGreaterThan(250);
	});

	it.each([
		{ distribution: 'stratified', seed: 704 },
		{ distribution: 'random', seed: 704 },
		{ distribution: 'random', seed: 42 }
	] as const)('renders a white 16:9 opening that cools into vivid ribbons ($distribution, seed $seed)', ({ distribution, seed }) => {
		const canvas = document.createElement('canvas');
		const w = 256;
		const h = 144;
		canvas.width = w;
		canvas.height = h;
		const engine = new FluidEngine({
			canvas,
			autoStart: false,
			config: {
				// Keep the higher-decay recipe as a separate check for saturated ribbons.
				...(distribution === 'random' ? { ...AFTERGLOW_RANDOM_CONFIG, initialDensityDissipation: 1.3 } : AFTERGLOW_CONFIG),
				pointerInput: false,
				seed
			}
		});
		engines.push(engine);
		const harness = engine as unknown as {
			gl: WebGL2RenderingContext;
			renderCore(target: null): void;
		};
		const screenStats = () => {
			harness.renderCore(null);
			const px = new Uint8Array(w * h * 4);
			harness.gl.readPixels(0, 0, w, h, harness.gl.RGBA, harness.gl.UNSIGNED_BYTE, px);
			let pureWhite = 0;
			let nearWhite = 0;
			let sumSat = 0;
			let sumLum = 0;
			const n = w * h;
			for (let i = 0; i < px.length; i += 4) {
				const r = px[i] / 255;
				const g = px[i + 1] / 255;
				const b = px[i + 2] / 255;
				const hi = Math.max(r, g, b);
				const lo = Math.min(r, g, b);
				if (lo >= 0.98) pureWhite++;
				if (lo >= 0.88) nearWhite++;
				sumSat += hi > 1e-4 ? (hi - lo) / hi : 0;
				sumLum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
			}
			return {
				pureWhite: +(pureWhite / n).toFixed(4),
				nearWhite: +(nearWhite / n).toFixed(4),
				meanSat: +(sumSat / n).toFixed(4),
				meanLum: +(sumLum / n).toFixed(4)
			};
		};

		// T+0.0s: completely overexposed pure white on the actual rendered framebuffer.
		const t0 = screenStats();
		expect(t0.pureWhite, JSON.stringify({ t0 })).toBeGreaterThan(0.99);
		expect(t0.meanSat, JSON.stringify({ t0 })).toBeLessThan(0.01);

		// T+0.5s: still practically overblown white exposure with only microscopic hints of color.
		engine.advance(30, 1 / 60);
		const t05 = screenStats();
		expect(t05.nearWhite, JSON.stringify({ t0, t05 })).toBeGreaterThan(0.9);
		expect(t05.meanSat, JSON.stringify({ t0, t05 })).toBeLessThan(0.06);

		// Sample after each opening has completed its cooling ramp.
		engine.advance(distribution === 'random' ? 645 : 465, 1 / 60);
		expect(engine.isDecayLocked).toBe(true);
		const tLocked = screenStats();
		expect(tLocked.pureWhite, JSON.stringify({ t0, t05, tLocked })).toBeLessThan(0.25);
		// Full-wheel random hues can overlap their complements, unlike the old restricted palette.
		expect(tLocked.meanSat, JSON.stringify({ t0, t05, tLocked })).toBeGreaterThan(distribution === 'random' ? 0.25 : 0.35);
		expect(tLocked.meanLum, JSON.stringify({ t0, t05, tLocked })).toBeGreaterThan(0.3);
	});

	it('FuzzyLiquid produces crisp micro-ruffle lace texture (viscosity 0, curl 30, MacCormack), locks after 3.5s, and never triggers hover black-out', () => {
		const { engine, canvas } = createEngine({ ...FUZZY_LIQUID_CONFIG, pointerInput: true, pointerTarget: 'window', seed: 704 });
		document.body.appendChild(canvas);
		try {
			const s0 = dyeStats(engine);
			expect(s0.meanLum).toBeGreaterThan(1.0);

			// Locks cleanly after the 3.5s exponential cooling window.
			engine.advance(225, 1 / 60);
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);
			const locked = dyeStats(engine);
			expect(locked.meanLum).toBeGreaterThan(0.5);

			// Hovering on a window target must never re-engage decay or fade the canvas to black.
			const rect = canvas.getBoundingClientRect();
			for (let i = 0; i < 4; i++) {
				window.dispatchEvent(
					new PointerEvent('pointermove', {
						pointerId: 1,
						pointerType: 'mouse',
						buttons: 0,
						clientX: rect.left + 24 + i * 16,
						clientY: rect.top + 64,
						bubbles: true
					})
				);
				engine.advance(2, 1 / 60);
			}
			expect(engine.isDecayLocked).toBe(true);
			expect(engine.effectiveDensityDissipation).toBe(0);

			// Retains bright pastel clouds (never blacks out) and live micro-ruffle texture after 10s.
			engine.advance(600, 1 / 60);
			const after10s = dyeStats(engine);
			expect(after10s.meanLum).toBeGreaterThan(locked.meanLum * 0.8);
			expect(maxSpeed(engine)).toBeGreaterThan(5);
		} finally {
			canvas.remove();
		}
	});

	it('dyeMixMode paint eliminates multi-stroke whiteout at zero decay and paints dark pigment over bright dye', () => {
		const { engine, canvas } = createEngine({
			initialSplatCount: 0,
			densityDissipation: 0,
			initialDensityDissipation: 0,
			initialDensityDissipationDuration: 0,
			dyeMixMode: 'paint',
			pointerInput: true,
			pointerMode: 'splat',
			splatRadius: 0.16,
			splatForce: 1000,
			colorful: true,
			colorUpdateSpeed: 30,
			bloom: false,
			sunrays: false,
			seed: 704
		});
		document.body.appendChild(canvas);
		const harness = engine as unknown as { rafRunning: boolean; update(): void; lastUpdateTime: number };
		try {
			const rect = canvas.getBoundingClientRect();
			for (let strokeIdx = 0; strokeIdx < 6; strokeIdx++) {
				const dir = strokeIdx % 2 === 0 ? 1 : -1;
				const x0 = dir === 1 ? 32 : 128;
				canvas.dispatchEvent(
					new PointerEvent('pointerdown', {
						pointerId: 1,
						pointerType: 'mouse',
						buttons: 1,
						clientX: rect.left + x0,
						clientY: rect.top + 80,
						bubbles: true
					})
				);
				for (let step = 1; step <= 12; step++) {
					canvas.dispatchEvent(
						new PointerEvent('pointermove', {
							pointerId: 1,
							pointerType: 'mouse',
							buttons: 1,
							clientX: rect.left + x0 + dir * step * 8,
							clientY: rect.top + 80,
							bubbles: true
						})
					);
					harness.lastUpdateTime = performance.now() - 16.67;
					harness.rafRunning = true;
					harness.update();
					harness.rafRunning = false;
				}
				window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', buttons: 0, bubbles: true }));
			}
			const afterStrokes = dyeStats(engine);
			expect(afterStrokes.maxChan).toBeLessThan(1.1);
			expect(afterStrokes.whiteFraction).toBe(0);
			expect(afterStrokes.meanLum).toBeGreaterThan(0.05);

			// Imperative paint mode can lay dark pigment cleanly over bright white dye.
			engine.splat(0.5, 0.5, 0, 0, { r: 1, g: 1, b: 1 });
			const centerAvg = () => {
				const f = engine.readField('dye');
				const idx = (Math.floor(f.height / 2) * f.width + Math.floor(f.width / 2)) * 4;
				return (f.data[idx] + f.data[idx + 1] + f.data[idx + 2]) / 3;
			};
			const bright = centerAvg();
			expect(bright).toBeGreaterThan(0.75);
			engine.splat(0.5, 0.5, 0, 0, { r: 0.05, g: 0.08, b: 0.25 });
			const darkened = centerAvg();
			expect(darkened).toBeLessThan(bright * 0.45);
		} finally {
			canvas.remove();
		}
	});
});
