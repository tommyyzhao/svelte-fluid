import { describe, expect, it } from 'vitest';
import { DEFAULTS, FluidEngine, resolveConfig } from '../FluidEngine.js';
import type { ResolvedConfig } from '../internal-types.js';
import { forwardFluidHandle } from '../performance-governor.js';
import { hasContinuousDriver, isInertSolver } from '../settle.js';
import { AFTERGLOW_CONFIG, AFTERGLOW_THERMAL_CONFIG } from '../../presets/registry.js';
import type { FluidConfig, FluidHandle } from '../types.js';

describe('afterglow / lock-in / stir engine capabilities', () => {
	it('resolves defaults cleanly and clamps/sanitizes all new config fields', () => {
		expect(DEFAULTS.INITIAL_DENSITY_DISSIPATION_CURVE).toBe('linear');
		expect(DEFAULTS.DENSITY_LOCK_TARGET).toBeNull();
		expect(DEFAULTS.DYE_ADVECTION).toBe('semilagrangian');
		expect(DEFAULTS.COLOR_RAMP).toBeNull();
		expect(DEFAULTS.COLOR_RAMP_RANGE).toEqual([0, 1]);
		expect(DEFAULTS.POINTER_MODE).toBe('splat');
		expect(DEFAULTS.STIR_RADIUS).toBeNull();
		expect(DEFAULTS.STIR_FORCE).toBeNull();
		expect(DEFAULTS.AMBIENT_DRIFT).toBe(0);
		expect(DEFAULTS.INITIAL_FILL).toBeNull();

		const resolved = resolveConfig(
			{
				initialDensityDissipationCurve: 'easeOut',
				densityLockTarget: 1.15,
				dyeAdvection: 'maccormack',
				colorRamp: [
					{ r: -0.2, g: 0.1, b: 0.2 },
					{ r: 1.5, g: 1.2, b: 0.9 }
				],
				colorRampRange: [0.2, 1.4],
				pointerMode: 'stir',
				stirRadius: 0.22,
				stirForce: 3200,
				ambientDrift: 18,
				initialFill: {
					mode: 'energy',
					hotColor: { r: 1, g: 0.95, b: 0.9 },
					intensity: 3.2,
					scale: 2.5,
					contrast: 1.5,
					swirl: -5
				}
			},
			DEFAULTS
		);
		expect(resolved.INITIAL_DENSITY_DISSIPATION_CURVE).toBe('easeOut');
		expect(resolved.DENSITY_LOCK_TARGET).toBe(1.15);
		expect(resolved.DYE_ADVECTION).toBe('maccormack');
		expect(resolved.COLOR_RAMP).toEqual([
			{ r: 0, g: 0.1, b: 0.2 },
			{ r: 1.5, g: 1.2, b: 0.9 }
		]);
		expect(resolved.COLOR_RAMP_RANGE).toEqual([0.2, 1.4]);
		expect(resolved.POINTER_MODE).toBe('stir');
		expect(resolved.STIR_RADIUS).toBe(0.22);
		expect(resolved.STIR_FORCE).toBe(3200);
		expect(resolved.AMBIENT_DRIFT).toBe(18);
		expect(resolved.INITIAL_FILL).toEqual({
			mode: 'energy',
			hotColor: { r: 1, g: 0.95, b: 0.9 },
			colors: undefined,
			intensity: 3.2,
			scale: 2.5,
			contrast: 1,
			swirl: 0
		});
	});

	it('ignores invalid/non-finite patches and resets nullable fields cleanly', () => {
		const hot = resolveConfig(
			{
				densityLockTarget: 1.1,
				colorRamp: [
					{ r: 0, g: 0, b: 0 },
					{ r: 1, g: 1, b: 1 }
				],
				stirRadius: 0.2,
				stirForce: 2500,
				ambientDrift: 14,
				initialFill: { mode: 'palette', intensity: 2.8 }
			},
			DEFAULTS
		);
		const invalid = resolveConfig(
			{
				initialDensityDissipationCurve: 'bogus' as unknown as FluidConfig['initialDensityDissipationCurve'],
				dyeAdvection: 'bogus' as unknown as FluidConfig['dyeAdvection'],
				pointerMode: 'bogus' as unknown as FluidConfig['pointerMode'],
				densityLockTarget: NaN,
				ambientDrift: Infinity,
				stirRadius: NaN,
				stirForce: NaN
			},
			hot
		);
		expect(invalid.INITIAL_DENSITY_DISSIPATION_CURVE).toBe('linear');
		expect(invalid.DYE_ADVECTION).toBe('semilagrangian');
		expect(invalid.POINTER_MODE).toBe('splat');
		expect(invalid.DENSITY_LOCK_TARGET).toBe(1.1);
		expect(invalid.AMBIENT_DRIFT).toBe(14);
		expect(invalid.STIR_RADIUS).toBe(0.2);
		expect(invalid.STIR_FORCE).toBe(2500);

		const cleared = resolveConfig(
			{
				densityLockTarget: null,
				colorRamp: null,
				stirRadius: null,
				stirForce: null,
				initialFill: null
			},
			hot
		);
		expect(cleared.DENSITY_LOCK_TARGET).toBeNull();
		expect(cleared.COLOR_RAMP).toBeNull();
		expect(cleared.STIR_RADIUS).toBeNull();
		expect(cleared.STIR_FORCE).toBeNull();
		expect(cleared.INITIAL_FILL).toBeNull();

		// Single-stop ramps are treated as disabled (< 2 stops).
		const oneStop = resolveConfig({ colorRamp: [{ r: 1, g: 1, b: 1 }] }, hot);
		expect(oneStop.COLOR_RAMP).toBeNull();
	});

	it('emits COLOR_RAMP display keyword only when active and compatible', () => {
		const harness = FluidEngine.prototype as unknown as {
			displayKeywords(config: ResolvedConfig): string[];
		};
		const ramp: NonNullable<FluidConfig['colorRamp']> = [
			{ r: 0.02, g: 0.02, b: 0.08 },
			{ r: 1.5, g: 1.4, b: 1.3 }
		];
		expect(harness.displayKeywords(resolveConfig({ colorRamp: ramp }, DEFAULTS))).toContain('COLOR_RAMP');
		expect(harness.displayKeywords(DEFAULTS)).not.toContain('COLOR_RAMP');
		expect(harness.displayKeywords(resolveConfig({ colorRamp: ramp, reveal: true }, DEFAULTS))).not.toContain('COLOR_RAMP');
		expect(harness.displayKeywords(resolveConfig({ colorRamp: ramp, distortion: true }, DEFAULTS))).not.toContain('COLOR_RAMP');
	});

	it('selects optional programs lazily and capability-gates MacCormack dye on linear filtering', () => {
		const select = (cfg: FluidConfig, supportLinearFiltering = true) =>
			(
				FluidEngine.prototype as unknown as {
					selectedOptionalPrograms(config: ResolvedConfig): Set<string>;
				}
			).selectedOptionalPrograms.call(
				{ ext: { isWebGL2: true, supportLinearFiltering }, useMacCormack: false, tracerFailure: null },
				resolveConfig(cfg, DEFAULTS)
			);

		const baseline = select({});
		expect(baseline.has('initialFill')).toBe(false);
		expect(baseline.has('dyeAdvectionMacCormack')).toBe(false);
		expect(baseline.has('ambientDrift')).toBe(false);

		const full = select({
			initialFill: { mode: 'palette' },
			dyeAdvection: 'maccormack',
			ambientDrift: 10
		});
		expect(full.has('initialFill')).toBe(true);
		expect(full.has('dyeAdvectionMacCormack')).toBe(true);
		expect(full.has('ambientDrift')).toBe(true);

		const noLinear = select({ dyeAdvection: 'maccormack' }, false);
		expect(noLinear.has('dyeAdvectionMacCormack')).toBe(false);
	});

	it('treats positive ambientDrift as a continuous driver for settle detection', () => {
		const base = {
			AUTO_SPLAT_RATE: 0,
			FLOW: null,
			COLORFUL: false,
			INITIAL_DENSITY_DISSIPATION_DURATION: 0,
			AMBIENT_DRIFT: 0
		};
		expect(hasContinuousDriver(base, 5)).toBe(false);
		expect(hasContinuousDriver({ ...base, AMBIENT_DRIFT: 6 }, 5)).toBe(true);

		const inert = resolveConfig(
			{ densityDissipation: 0, pressure: 0, curl: 0, ambientDrift: 0 },
			DEFAULTS
		);
		expect(isInertSolver(inert, 0, [64, 64, 128, 128])).toBe(true);
		expect(isInertSolver({ ...inert, AMBIENT_DRIFT: 4 }, 0, [64, 64, 128, 128])).toBe(false);
	});

	it('forwards stir, lockDecay, unlockDecay, isDecayLocked, and reseed through forwardFluidHandle', () => {
		const events: string[] = [];
		let locked = false;
		const inner: FluidHandle = {
			splat: () => events.push('splat'),
			stir: (x, y, dx, dy, radius) => events.push(`stir:${x},${y},${dx},${dy},${radius ?? 'def'}`),
			lockDecay: () => {
				locked = true;
				events.push('lock');
			},
			unlockDecay: () => {
				locked = false;
				events.push('unlock');
			},
			get isDecayLocked() {
				return locked;
			},
			reseed: () => {
				locked = false;
				events.push('reseed');
			},
			randomSplats: () => {},
			pause: () => {},
			resume: () => {},
			get isPaused() {
				return false;
			},
			getPerformanceState: () => ({
				enabled: false,
				tier: 'none',
				emaMs: 0,
				msSinceLastChange: 0,
				targetFrameMs: 0,
				pressureIterations: 0,
				substeps: 0,
				minPressureIterations: 0,
				minSubsteps: 1,
				lastAction: 'none'
			})
		};

		const unmounted = forwardFluidHandle(() => undefined);
		expect(unmounted.isDecayLocked).toBe(false);
		unmounted.stir(0.5, 0.5, 10, 20);
		unmounted.lockDecay();
		unmounted.reseed();
		expect(events).toEqual([]);

		const mounted = forwardFluidHandle(() => inner);
		mounted.stir(0.5, 0.5, 10, 20, 0.2);
		mounted.lockDecay();
		expect(mounted.isDecayLocked).toBe(true);
		mounted.unlockDecay();
		expect(mounted.isDecayLocked).toBe(false);
		mounted.reseed();
		expect(events).toEqual(['stir:0.5,0.5,10,20,0.2', 'lock', 'unlock', 'reseed']);
	});

	it('pins flagship Afterglow presets to homogeneous opening, zero steady decay, MacCormack dye, and stir-only cursor', () => {
		for (const cfg of [AFTERGLOW_CONFIG, AFTERGLOW_THERMAL_CONFIG]) {
			expect(cfg.initialSplatCount).toBe(0);
			expect(cfg.initialFill).toBeTruthy();
			expect(cfg.densityDissipation).toBe(0);
			expect(cfg.initialDensityDissipation).toBeGreaterThan(0);
			expect(cfg.initialDensityDissipationDuration).toBeGreaterThan(0);
			expect(cfg.initialDensityDissipationCurve).toBe('easeOut');
			expect(cfg.densityLockTarget).toBeGreaterThan(0);
			expect(cfg.dyeAdvection).toBe('maccormack');
			expect(cfg.pointerMode).toBe('stir');
			expect(cfg.ambientDrift).toBe(0);
		}
		expect(AFTERGLOW_CONFIG.initialFill?.mode).toBe('palette');
		expect(AFTERGLOW_THERMAL_CONFIG.initialFill?.mode).toBe('energy');
		expect(AFTERGLOW_THERMAL_CONFIG.colorRamp?.length).toBeGreaterThanOrEqual(4);
	});
});
