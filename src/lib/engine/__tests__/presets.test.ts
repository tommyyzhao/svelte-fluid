import { describe, expect, it } from 'vitest';
import typesSrc from '../types.ts?raw';
import annularFluid from '../../presets/AnnularFluid.svelte?raw';
import aurora from '../../presets/Aurora.svelte?raw';
import circularFluid from '../../presets/CircularFluid.svelte?raw';
import frameFluid from '../../presets/FrameFluid.svelte?raw';
import frozenSwirl from '../../presets/FrozenSwirl.svelte?raw';
import fuzzyLiquid from '../../presets/FuzzyLiquid.svelte?raw';
import inkInWater from '../../presets/InkInWater.svelte?raw';
import lavaLamp from '../../presets/LavaLamp.svelte?raw';
import plasma from '../../presets/Plasma.svelte?raw';
import gasFlare from '../../presets/GasFlare.svelte?raw';
import svgPathFluid from '../../presets/SvgPathFluid.svelte?raw';
import teslaValve from '../../presets/TeslaValve.svelte?raw';
import toroidal from '../../presets/Toroidal.svelte?raw';
import venturi from '../../presets/Venturi.svelte?raw';
import karman from '../../presets/Karman.svelte?raw';
import {
	GAS_FLARE_CONFIG,
	INK_IN_WATER_CONFIG,
	KARMAN_CONFIG,
	PRESET_BY_ID,
	PRESETS,
	TESLA_VALVE_CONFIG,
	VENTURI_CONFIG
} from '../../presets/registry.js';

const presets = {
	AnnularFluid: annularFluid,
	Aurora: aurora,
	CircularFluid: circularFluid,
	FrameFluid: frameFluid,
	FrozenSwirl: frozenSwirl,
	FuzzyLiquid: fuzzyLiquid,
	InkInWater: inkInWater,
	LavaLamp: lavaLamp,
	Plasma: plasma,
	GasFlare: gasFlare,
	SvgPathFluid: svgPathFluid,
	TeslaValve: teslaValve,
	Toroidal: toroidal,
	Venturi: venturi,
	Karman: karman
};

describe('preset pointer interaction defaults', () => {
	for (const [name, source] of Object.entries(presets)) {
		if (name === 'GasFlare') {
			it('GasFlare disables hover splats by default and tracks flame origin with pointer', () => {
				expect(source).toContain('splatOnHover = false');
				expect(source).toContain('{splatOnHover}');
				expect(source).toContain('pointermove');
			});
			continue;
		}
		it(`${name} enables hover splats by default`, () => {
			expect(source).toContain('splatOnHover = true');
			expect(source).toContain('{splatOnHover}');
		});
	}

	it('TeslaValve enables pointer input like the other flow presets', () => {
		expect(teslaValve).toContain('pointerInput = true');
		expect(teslaValve).toContain('{pointerInput}');
		expect(TESLA_VALVE_CONFIG.pointerInput).toBe(true);
		expect(TESLA_VALVE_CONFIG.splatOnHover).toBe(true);
	});
});

describe('preset base props', () => {
	it('share one base type that carries every commonly forwarded prop', () => {
		const base = typesSrc.slice(typesSrc.indexOf('export type PresetBaseProps')).split(';')[0];
		for (const prop of ['width', 'height', 'maxPixelRatio', 'maxFps', 'class', 'style', 'seed', 'lazy', 'splatOnHover', 'aria-label', 'backColor'])
			expect(base).toContain(`'${prop}'`);
		const interactive = typesSrc.slice(typesSrc.indexOf('export type InteractivePresetProps')).split(';')[0];
		expect(interactive).toContain("'pointerInput'");
	});
});

describe('preset pixel-ratio forwarding', () => {
	for (const [name, source] of Object.entries(presets)) {
		it(`${name} forwards maxPixelRatio`, () => {
			// The prop alias lives in engine/types.ts; the preset re-exports it.
			const alias = typesSrc.slice(typesSrc.indexOf(`export type ${name}Props`)).split(';')[0];
			expect(alias).toMatch(/= (PresetBaseProps|InteractivePresetProps)/);
			expect(source).toContain('{maxPixelRatio}');
		});
	}
});

describe('flow-sensitive obstruction demos', () => {
	it('InkInWater remains an intermittent droplet preset, not a flow-scene retrofit', () => {
		// Source-level: no flow-scene wiring.
		expect(inkInWater).not.toContain('FlowConfig');
		expect(inkInWater).not.toContain('flow={FLOW}');
		// Config (registry): intermittent auto-splat droplets with bloom glow.
		expect(INK_IN_WATER_CONFIG.flow).toBeUndefined();
		expect(INK_IN_WATER_CONFIG.autoSplatRate).toBe(0.2);
		expect(INK_IN_WATER_CONFIG.autoSplatVelocityY).toBe(-180);
		expect(INK_IN_WATER_CONFIG.autoSplatCenterY).toBe(0.9);
		expect(INK_IN_WATER_CONFIG.bloom).toBe(true);
		expect(INK_IN_WATER_CONFIG.bloomIntensity).toBe(0.6);
	});

	it('Karman uses no-slip circular cylinder throughflow with a 4-line shear-layer smoke rake', () => {
		const flow = KARMAN_CONFIG.flow!;
		expect(flow.walls).toBe('no-slip');
		expect(flow.forces).toEqual([{ kind: 'pressureGradient', vector: { x: 46, y: 0 } }]);
		expect(flow.visualization).toEqual({ colorBy: 'dye' });
		expect(flow.boundary).toEqual({ left: 'open', right: 'open', top: 'open', bottom: 'open' });
		// True circular cylinder via uniform contain fit (~11% blockage).
		expect(KARMAN_CONFIG.obstructions?.[0]).toMatchObject({ fit: 'contain', offset: { x: -0.26, y: -0.015 } });
		// Startup freestream curtain — without it the first tracer packets
		// mushroom into still fluid while the body force spins up.
		expect(KARMAN_CONFIG.presetSplats?.length).toBe(5);
		// Flux-preserving relaxing right outlet plus drains on all four edges.
		expect(flow.outlets?.[0]).toMatchObject({
			edge: 'right',
			clearVelocity: true,
			velocity: 'relax'
		});
		expect(flow.outlets?.length).toBe(4);
		// Genuine flow tracers: a four-line streakline rake (single GPU batch) of
		// passive dye-only inflow point sources clustered around the shear layers.
		expect(KARMAN_CONFIG.autoSplatRate).toBeUndefined();
		expect(flow.sources?.length).toBe(4);
		expect(flow.sources?.every((s) => s.kind === 'point' && s.inflow === true)).toBe(true);
		expect(flow.sources?.every((s) => !('velocity' in s))).toBe(true);
		// The cylinder is painted so the bluff body is visible (ADR-0039).
		expect(KARMAN_CONFIG.obstructionColor).toEqual({ r: 86, g: 98, b: 122 });
		// Library preset conventions: pointer interactivity is exposed.
		expect(karman).toContain('pointerInput = true');
		expect(karman).toContain('{pointerInput}');
	});

	it('TeslaValve is a pulsed flame-salt jet through one channel-shaped container', () => {
		const shape = TESLA_VALVE_CONFIG.containerShape!;
		expect(shape).toMatchObject({
			type: 'svgPath',
			viewBox: [0, 0, 1220, 257],
			fillRule: 'evenodd',
			maskResolution: 2048
		});
		const flow = TESLA_VALVE_CONFIG.flow!;
		expect(flow).toMatchObject({ mode: 'live', walls: 'no-slip' });
		expect(flow.forces).toEqual([{ kind: 'pressureGradient', vector: { x: 56, y: 0 } }]);
		expect(flow.sources).toHaveLength(1);
		expect(flow.sources![0]).toMatchObject({
			kind: 'line',
			from: { x: 0.008, y: 0.389 },
			to: { x: 0.008, y: 0.59 },
			inflow: true,
			profile: 'parabolic',
			velocity: { x: 240, y: 0 },
			scalars: { temperature: 1 },
			pulse: { period: 1.2, floor: 1 / 3, sharpness: 12 },
			dyeCycle: { period: 6 }
		});
		expect(flow.sources![0].dyeCycle!.colors).toHaveLength(3);
		expect(flow.scalarFields).toMatchObject([{ name: 'temperature', wall: 'isothermal', temperatureRatio: 6 }]);
		expect(flow.visualization?.emission).toEqual({ scalar: 'temperature', intensity: 2, excitation: 14 });
		expect(flow.outlets).toMatchObject([{ edge: 'right', clearDye: 1, clearVelocity: false }]);
		// The jet is a flow source now, not the legacy inlet auto-splat band.
		expect(TESLA_VALVE_CONFIG.autoSplatRate).toBeUndefined();
		expect(TESLA_VALVE_CONFIG).toMatchObject({
			simResolution: 128,
			dyeResolution: 384,
			pressureIterations: 60,
			viscosity: 0.005,
			viscosityIterations: 20,
			maxTimeStep: 1 / 120,
			bloom: true,
			bloomResolution: 256,
			bloomIterations: 6,
			glass: true,
			toneMapping: 'agx',
			transparent: true,
			autoPerformance: true,
			autoPerformanceMinPressureIterations: 24
		});
		expect(TESLA_VALVE_CONFIG.obstructions).toBeUndefined();
	});

	it('GasFlare uses a bounded buoyant flame in an open domain with cursor-tracking origin', () => {
		const flow = GAS_FLARE_CONFIG.flow!;
		// Free-standing flame with no bulky SVG obstructions.
		expect(GAS_FLARE_CONFIG.obstructions).toBeUndefined();
		expect(flow.walls).toBe('no-slip');
		expect(flow.boundary?.bottom).toBe('open');
		// Bounded inflow line jet prevents runaway temperature/dye accumulation.
		expect(flow.sources?.[0]).toMatchObject({
			kind: 'line',
			inflow: true,
			profile: 'parabolic',
			scalars: { temperature: 2.2 }
		});
		expect(flow.forces?.[0]).toMatchObject({ kind: 'buoyancy', scalar: 'temperature' });
		expect(flow.scalarFields?.[0]).toMatchObject({
			name: 'temperature',
			wall: 'isothermal'
		});
		expect(flow.visualization?.colorBy).toBe('temperature');
		// Honest framing: not a compressible rocket-throat model.
		expect(gasFlare).not.toContain('de Laval');
	});

	it('Venturi uses pressure-gradient-style forcing so the throat speed-up is visible', () => {
		const flow = VENTURI_CONFIG.flow!;
		expect(flow.forces).toEqual([{ kind: 'pressureGradient', vector: { x: 42, y: 0 } }]);
		expect(VENTURI_CONFIG.maxTimeStep).toBe(1 / 60);
		expect(VENTURI_CONFIG.substeps).toBe(1);
		expect(VENTURI_CONFIG.viscosity).toBe(0.0128);
		expect(VENTURI_CONFIG.viscosityIterations).toBe(5);
		expect(VENTURI_CONFIG.wallFriction).toBe(0.16);
		expect(VENTURI_CONFIG.pressureIterations).toBe(26);
		// Field visualization (speed/CFD), not dye coloring, and no inlet source.
		expect(flow.sources).toBeUndefined();
		expect(flow.outlets?.[0]).toMatchObject({ edge: 'right', from: 0, to: 1, clearVelocity: true });
		expect(flow.visualization).toMatchObject({ colorBy: 'speed', transfer: 'cfd', range: [0, 170] });
	});
});

describe('Toroidal rename', () => {
	it('index.ts exports Toroidal and no longer exports the ToroidalTempest alias', async () => {
		const index = (await import('../../index.js?raw' as string)) as unknown as { default: string };
		expect(index.default).toContain(
			"export { default as Toroidal, type ToroidalProps } from './presets/Toroidal.svelte';"
		);
		expect(index.default).not.toContain('ToroidalTempest');
	});
});
