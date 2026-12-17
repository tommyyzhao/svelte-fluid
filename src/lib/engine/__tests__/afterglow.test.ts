import { describe, expect, it } from 'vitest';
import { DEFAULTS, FluidEngine, resolveConfig, resolvePatch } from '../FluidEngine.js';
import type { ResolvedConfig } from '../internal-types.js';
import { forwardFluidHandle } from '../performance-governor.js';
import { hasContinuousDriver, isInertSolver } from '../settle.js';
import { AFTERGLOW_CONFIG, AFTERGLOW_MARBLING_CONFIG, AFTERGLOW_THERMAL_CONFIG } from '../../presets/registry.js';
import type { FluidConfig, FluidHandle } from '../types.js';

describe('afterglow / lock-in / stir engine capabilities', () => {
	it('gives every Big Bang spawn a kick even for zero and nearly zero random vectors', () => {
		const speeds: number[] = [];
		const draws = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.501, 0.502];
		const burst = (FluidEngine.prototype as unknown as {
			multipleSplats(count: number, opening: boolean): void;
		}).multipleSplats;
		burst.call({
			config: resolveConfig({ ...AFTERGLOW_CONFIG, initialSplatDistribution: 'random' }, DEFAULTS),
			bufferWidth: () => 128,
			bufferHeight: () => 128,
			hdrMultiplier: () => 10,
			rng: () => draws.shift(),
			splatWithDose: (_x: number, _y: number, dx: number, dy: number) => speeds.push(Math.hypot(dx, dy))
		}, 2, true);
		expect(draws).toHaveLength(0);
		expect(speeds).toHaveLength(2);
		for (const speed of speeds) expect(speed).toBeCloseTo(200);
	});

	it('resolves defaults cleanly and clamps/sanitizes all new config fields', () => {
		expect(DEFAULTS.INITIAL_DENSITY_DISSIPATION_CURVE).toBe('linear');
		expect(DEFAULTS.INTERACTION_DENSITY_DISSIPATION).toBeNull();
		expect(DEFAULTS.DENSITY_LOCK_TARGET).toBeNull();
		expect(DEFAULTS.INITIAL_SPLAT_RADIUS).toBeNull();
		expect(DEFAULTS.INITIAL_SPLAT_DENSITY).toBeNull();
		expect(DEFAULTS.INITIAL_SPLAT_INTENSITY).toBeNull();
		expect(DEFAULTS.INITIAL_SPLAT_DISTRIBUTION).toBe('random');
		expect(DEFAULTS.INITIAL_BACK_COLOR).toBeNull();
		expect(DEFAULTS.INITIAL_BACK_COLOR_DURATION).toBe(0);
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
		expect(
			hasContinuousDriver(
				{ ...base, INITIAL_BACK_COLOR: { r: 255, g: 255, b: 255 }, INITIAL_BACK_COLOR_DURATION: 2.2 },
				1.0
			)
		).toBe(true);
		expect(
			hasContinuousDriver(
				{ ...base, INITIAL_BACK_COLOR: { r: 255, g: 255, b: 255 }, INITIAL_BACK_COLOR_DURATION: 2.2 },
				2.5
			)
		).toBe(false);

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
			get effectiveDensityDissipation() {
				return locked ? 0 : 0.32;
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
		expect(unmounted.effectiveDensityDissipation).toBe(0);
		unmounted.stir(0.5, 0.5, 10, 20);
		unmounted.lockDecay();
		unmounted.reseed();
		expect(events).toEqual([]);

		const mounted = forwardFluidHandle(() => inner);
		expect(mounted.effectiveDensityDissipation).toBe(0.32);
		mounted.stir(0.5, 0.5, 10, 20, 0.2);
		mounted.lockDecay();
		expect(mounted.isDecayLocked).toBe(true);
		expect(mounted.effectiveDensityDissipation).toBe(0);
		mounted.unlockDecay();
		expect(mounted.isDecayLocked).toBe(false);
		expect(mounted.effectiveDensityDissipation).toBe(0.32);
		mounted.reseed();
		expect(events).toEqual(['stir:0.5,0.5,10,20,0.2', 'lock', 'unlock', 'reseed']);
	});

	it('supports exp cooling curve, interactionDensityDissipation, hybrid pointerMode, and construct-only opening splat options', () => {
		const resolved = resolveConfig(
			{
				initialDensityDissipationCurve: 'exp',
				interactionDensityDissipation: 0.06,
				pointerMode: 'hybrid',
				initialSplatRadius: 2.8,
				initialSplatDensity: 28,
				initialSplatIntensity: 7,
				initialSplatDistribution: 'stratified'
			},
			DEFAULTS
		);
		expect(resolved.INITIAL_DENSITY_DISSIPATION_CURVE).toBe('exp');
		expect(resolved.INTERACTION_DENSITY_DISSIPATION).toBe(0.06);
		expect(resolved.POINTER_MODE).toBe('hybrid');
		expect(resolved.INITIAL_SPLAT_RADIUS).toBe(2.8);
		expect(resolved.INITIAL_SPLAT_DENSITY).toBe(28);
		expect(resolved.INITIAL_SPLAT_INTENSITY).toBe(7);
		expect(resolved.INITIAL_SPLAT_DISTRIBUTION).toBe('stratified');

		// Construct-only fields survive runtime setConfig patches unchanged.
		const patched = resolvePatch(
			{
				initialSplatRadius: 0.5,
				initialSplatDensity: 10,
				initialSplatIntensity: 2,
				initialSplatDistribution: 'random',
				interactionDensityDissipation: 0.12
			},
			resolved
		);
		expect(patched.INITIAL_SPLAT_RADIUS).toBe(2.8);
		expect(patched.INITIAL_SPLAT_DENSITY).toBe(28);
		expect(patched.INITIAL_SPLAT_INTENSITY).toBe(7);
		expect(patched.INITIAL_SPLAT_DISTRIBUTION).toBe('stratified');
		expect(patched.INTERACTION_DENSITY_DISSIPATION).toBe(0.12);

		// Verify exponential cooling curve & interaction dissipation math directly using real `hasPressedPointer` & `isDecayLocked`.
		const proto = FluidEngine.prototype as unknown as {
			currentDensityDissipation(): number;
			hasPressedPointer(): boolean;
		};
		const isLockedGetter = Object.getOwnPropertyDescriptor(FluidEngine.prototype, 'isDecayLocked')!.get!;
		const mockEngine = (
			simTime: number,
			{ down = false, pressed = false }: { down?: boolean; pressed?: boolean },
			manualDecayLock = false,
			pointerMode: 'splat' | 'stir' | 'hybrid' = 'hybrid'
		) => ({
			config: resolveConfig(
				{
					densityDissipation: 0,
					initialDensityDissipation: 0.32,
					initialDensityDissipationDuration: 3.2,
					initialDensityDissipationCurve: 'exp',
					interactionDensityDissipation: 0.06,
					pointerMode
				},
				DEFAULTS
			),
			simTime,
			manualDecayLock,
			targetDecayLock: false,
			pointers: [{ down, pressed }],
			hasPressedPointer: proto.hasPressedPointer,
			currentDensityDissipation: proto.currentDensityDissipation
		});
		const d0 = proto.currentDensityDissipation.call(mockEngine(0, {}));
		const dEarly = proto.currentDensityDissipation.call(mockEngine(0.4, {}));
		const dMid = proto.currentDensityDissipation.call(mockEngine(1.4, {}));
		const dLocked = proto.currentDensityDissipation.call(mockEngine(3.2, {}));
		expect(d0).toBeCloseTo(0.32, 5);
		expect(dEarly).toBeLessThan(d0);
		expect(dMid).toBeLessThan(dEarly * 0.4);
		expect(dLocked).toBe(0);

		// Hover-only (`down: true, pressed: false`) must NEVER trigger interactionDensityDissipation or lie about isDecayLocked.
		const hoverOnly = mockEngine(5, { down: true, pressed: false }, false, 'hybrid');
		expect(proto.currentDensityDissipation.call(hoverOnly)).toBe(0);
		expect(isLockedGetter.call(hoverOnly)).toBe(true);

		// Physically dragging (`pressed: true`) briefly applies whisper anti-whiteout dissipation and truthfully reports unlocked; releasing locks back to 0.
		const dragging = mockEngine(5, { down: true, pressed: true }, false, 'hybrid');
		expect(proto.currentDensityDissipation.call(dragging)).toBeCloseTo(0.06, 5);
		expect(isLockedGetter.call(dragging)).toBe(false);
		expect(proto.currentDensityDissipation.call(mockEngine(5, { down: false, pressed: false }, false, 'hybrid'))).toBe(0);
		// Stir-only and explicit manual lock never inject interaction dissipation.
		expect(proto.currentDensityDissipation.call(mockEngine(5, { down: true, pressed: true }, false, 'stir'))).toBe(0);
		expect(proto.currentDensityDissipation.call(mockEngine(5, { down: true, pressed: true }, true, 'hybrid'))).toBe(0);
	});

	it('pins flagship Afterglow presets to 3.2s exp cooling lock, zero default interaction decay, and adaptive vorticity', () => {
		expect(AFTERGLOW_CONFIG.initialFill).toBeNull();
		expect(AFTERGLOW_CONFIG.initialSplatDensity).toBeGreaterThanOrEqual(20);
		expect(AFTERGLOW_CONFIG.initialSplatRadius).toBeGreaterThanOrEqual(1.5);
		expect(AFTERGLOW_CONFIG.initialSplatRadius).toBeLessThanOrEqual(2.8);
		expect(AFTERGLOW_CONFIG.initialSplatIntensity).toBeGreaterThanOrEqual(4);
		expect(AFTERGLOW_CONFIG.initialSplatDistribution).toBe('stratified');
		expect(AFTERGLOW_CONFIG.initialBackColor).toEqual({ r: 255, g: 255, b: 255 });
		expect(AFTERGLOW_CONFIG.initialBackColorDuration).toBeGreaterThanOrEqual(1.5);
		expect(AFTERGLOW_CONFIG.toneMapping).toBe('none');
		expect(AFTERGLOW_CONFIG.densityDissipation).toBe(0);
		expect(AFTERGLOW_CONFIG.initialDensityDissipation).toBeGreaterThan(0.8);
		expect(AFTERGLOW_CONFIG.initialDensityDissipation).toBeLessThan(2.5);
		expect(AFTERGLOW_CONFIG.initialDensityDissipationDuration).toBeGreaterThanOrEqual(6);
		expect(AFTERGLOW_CONFIG.initialDensityDissipationDuration).toBeLessThanOrEqual(12);
		expect(AFTERGLOW_CONFIG.initialDensityDissipationCurve).toBe('exp');
		expect(AFTERGLOW_CONFIG.interactionDensityDissipation).toBeNull();
		expect(AFTERGLOW_CONFIG.vorticityAdaptive).toBe(0.35);
		expect(AFTERGLOW_CONFIG.curl).toBe(30);
		expect(AFTERGLOW_CONFIG.viscosity ?? 0).toBe(0);
		expect(AFTERGLOW_CONFIG.dyeAdvection).toBe('marbled');
		expect(AFTERGLOW_CONFIG.pointerMode).toBe('hybrid');
		expect(AFTERGLOW_CONFIG.ambientDrift).toBeGreaterThan(0);

		for (const cfg of [AFTERGLOW_MARBLING_CONFIG, AFTERGLOW_THERMAL_CONFIG]) {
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
		expect(AFTERGLOW_MARBLING_CONFIG.initialFill?.mode).toBe('palette');
		expect(AFTERGLOW_THERMAL_CONFIG.initialFill?.mode).toBe('energy');
		expect(AFTERGLOW_THERMAL_CONFIG.colorRamp?.length).toBeGreaterThanOrEqual(4);
	});
});
