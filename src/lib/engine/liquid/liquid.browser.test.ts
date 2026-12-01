import { describe, expect, it } from 'vitest';
import { LiquidEngine } from './LiquidEngine.js';
import { Cell } from './types.js';
import { softwareGL } from '../__benches__/renderer.js';
import { PALETTE, conserved, finish, output, paint, rect, scene, setup, yieldGpu } from '../__benches__/liquid-harness.js';
import type { SensorFrame, TerrainEdit } from './types.js';

// Hardware-only (ADR 0114): real-GPU timings, captures and 3600-tick suites; software GL is too slow.
describe.skipIf(softwareGL)('Liquid real-GPU', () => {
	it('hardware smoke, exact sensors, compaction and epoch isolation', async () => {
		const { engine, gl } = setup();
		try {
			const debug = gl.getExtension('WEBGL_debug_renderer_info');
			expect(debug).not.toBeNull();
			const renderer = gl.getParameter(debug!.UNMASKED_RENDERER_WEBGL) as string;
			console.info('Liquid GPU:', renderer);
			expect(renderer.toLowerCase()).not.toMatch(/swiftshader|llvmpipe|software/);
			const s = scene();
			s.fills = [
				{ species: 0, rect: rect(4, 4, 12, 12), markers: 576 },
				{ species: 1, rect: rect(8, 8, 12, 12), markers: 576 },
				{ species: 2, rect: rect(12, 12, 12, 12), markers: 576 }
			];
			s.sensors = [
				{ id: 'all', rect: rect(0, 0, 64, 48) },
				{ id: 'left', rect: rect(0, 0, 18, 48) },
				{ id: 'overlap', rect: rect(9, 11, 20, 18) }
			];
			s.drains = [{ id: 'sink', rect: rect(0, 38, 64, 10) }];
			engine.load(s);
			let exact = 0;
			for (let tick = 0; tick < 90; tick++) {
				engine.step({ tick, emit: [], edits: [] });
				const particles = engine._debugParticles();
				const frames = await finish(engine, gl);
				for (const f of frames) {
					conserved(f);
					if (f.tick !== tick) continue;
					exact++;
					for (const sensor of s.sensors) {
						const counts = [0, 0, 0];
						const flux = [0, 0];
						for (let i = 0; i < particles.slots; i++) {
							const at = i * 4;
							if (particles.b[at + 1] !== 1) continue;
							const x = Math.floor(particles.a[at]);
							const y = Math.floor(particles.a[at + 1]);
							const r = sensor.rect;
							if (x < r.x || x >= r.x + r.w || y < r.y || y >= r.y + r.h) continue;
							counts[particles.b[at]]++;
							flux[0] += particles.a[at + 2];
							flux[1] += particles.a[at + 3];
						}
						expect(f.sensors[sensor.id].counts).toEqual(counts);
						expect(Math.abs(f.sensors[sensor.id].flux.x - flux[0])).toBeLessThan(0.02 + Math.abs(flux[0]) * 1e-5);
						expect(Math.abs(f.sensors[sensor.id].flux.y - flux[1])).toBeLessThan(0.02 + Math.abs(flux[1]) * 1e-5);
					}
				}
			}
			expect(exact).toBeGreaterThan(80);
			engine.compact();
			engine.step({ tick: 90, emit: [], edits: [] });
			for (const f of await finish(engine, gl)) conserved(f);
			expect(engine.capacityLeft).toBeGreaterThan(65_536 - 1728);
			engine.step({ tick: 91, emit: [], edits: [] });
			engine.load(s);
			engine.step({ tick: 0, emit: [], edits: [] });
			const frames = await finish(engine, gl);
			expect(frames.length).toBeGreaterThan(0);
			for (const f of frames) {
				expect(f.epoch).toBe(2);
				conserved(f);
			}
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 120_000);

	it('conserves every species through dam break, emission and drainage for 3600 ticks', async () => {
		const { engine, gl } = setup();
		try {
			const s = scene(96, 64);
			paint(s, rect(0, 62, 96, 2));
			paint(s, rect(40, 32, 2, 30));
			s.fills = [0, 1, 2].map((species) => ({
				species: species as 0 | 1 | 2,
				rect: rect(2 + species * 10, 4, 10, 48),
				markers: 1920
			}));
			s.drains = [{ id: 'out', rect: rect(90, 38, 6, 24) }];
			s.sensors = [{ id: 'whole', rect: rect(0, 0, 96, 64) }];
			engine.load(s);
			let frames = 0;
			let final: SensorFrame | undefined;
			for (let tick = 0; tick < 3600; tick++) {
				const edits =
					tick === 120
						? Array.from({ length: 60 }, (_, i) => ({
								x: 40 + (i % 2),
								y: 32 + Math.floor(i / 2),
								kind: 0 as const
						  }))
						: [];
				engine.step({
					tick,
					edits,
					emit:
						tick % 4 === 0 && tick < 2400
							? [
									{
										species: (tick % 3) as 0 | 1 | 2,
										count: 12,
										rect: rect(12, 2, 4, 2),
										velocity: { x: 35, y: 30 }
									}
							  ]
							: []
				});
				if (tick % 8 === 7) await yieldGpu();
				for (const f of engine.pollSensors()) {
					conserved(f);
					frames++;
					final = f;
				}
				if (tick === 1800) engine.compact();
			}
			for (const f of await finish(engine, gl)) {
				conserved(f);
				frames++;
				final = f;
			}
			expect(frames).toBeGreaterThan(100);
			expect(final!.drained.out.reduce((a, b) => a + b)).toBeGreaterThan(0);
			const report = {
				frames,
				final: final!.tick,
				alive: final!.alive,
				drained: final!.drained,
				seeded: final!.seeded,
				emitted: final!.emitted
			};
			console.info('Conservation:', report);
			await output.writeBenchJson('/tmp/svelte-fluid-liquid/engine/conservation.json', JSON.stringify(report, null, 2));
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 600_000);

	it('pushes every marker out of a newly solid 6×6 block without loss', async () => {
		const { engine, gl } = setup();
		try {
			const s = scene(48, 48);
			paint(s, rect(0, 46, 48, 2));
			s.fills = [{ species: 0, rect: rect(2, 26, 44, 20), markers: 3520 }];
			engine.load(s);
			for (let tick = 0; tick < 180; tick++) {
				engine.step({ tick, edits: [], emit: [] });
				if (tick % 8 === 7) {
					await yieldGpu();
					engine.pollSensors();
				}
			}
			const edits: TerrainEdit[] = [];
			for (let y = 34; y < 40; y++) for (let x = 20; x < 26; x++) edits.push({ x, y, kind: Cell.Solid });
			for (let tick = 180; tick < 190; tick++) engine.step({ tick, edits: tick === 180 ? edits : [], emit: [] });
			const particles = engine._debugParticles();
			let alive = 0;
			for (let i = 0; i < particles.slots; i++) {
				if (particles.b[i * 4 + 1] !== 1) continue;
				alive++;
				const x = Math.floor(particles.a[i * 4]);
				const y = Math.floor(particles.a[i * 4 + 1]);
				expect(x >= 20 && x < 26 && y >= 34 && y < 40).toBe(false);
			}
			expect(alive).toBe(3520);
			for (const f of await finish(engine, gl)) conserved(f);
			// Emission into solid must also survive a grid that never had velocity there.
			engine.load({ ...scene(48, 48), terrain: s.terrain.slice(), fills: [] });
			engine.step({
				tick: 0,
				edits,
				emit: [
					{
						species: 2,
						count: 64,
						rect: rect(22, 36, 1, 1),
						velocity: { x: 0, y: 0 }
					}
				]
			});
			for (let tick = 1; tick < 10; tick++) engine.step({ tick, edits: [], emit: [] });
			const emitted = engine._debugParticles();
			for (let i = 0; i < 64; i++) {
				expect(emitted.b[i * 4 + 1]).toBe(1);
				const x = Math.floor(emitted.a[i * 4]);
				const y = Math.floor(emitted.a[i * 4 + 1]);
				expect(x >= 20 && x < 26 && y >= 34 && y < 40).toBe(false);
				expect(Number.isFinite(emitted.a[i * 4 + 2])).toBe(true);
			}
			for (const f of await finish(engine, gl)) conserved(f);
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 120_000);

	it('rebuilds after real context loss; a caller can load a new epoch', async () => {
		const canvas = document.createElement('canvas');
		let lost = 0;
		let restored = 0;
		const engine = new LiquidEngine({
			canvas,
			seed: 42,
			palette: PALETTE,
			onContextLost: () => lost++,
			onContextRestored: () => restored++
		});
		const gl = canvas.getContext('webgl2')!;
		try {
			const extension = gl.getExtension('WEBGL_lose_context');
			expect(extension).not.toBeNull();
			const s = scene(24, 24);
			s.fills = [{ species: 0, rect: rect(2, 2, 10, 10), markers: 400 }];
			engine.load(s);
			extension!.loseContext();
			for (let i = 0; i < 100 && !lost; i++) await new Promise((resolve) => setTimeout(resolve, 10));
			expect(lost).toBe(1);
			engine.step({ tick: 0, emit: [], edits: [] });
			expect(engine.pollSensors()).toEqual([]);
			extension!.restoreContext();
			for (let i = 0; i < 100 && !restored; i++) await new Promise((resolve) => setTimeout(resolve, 10));
			expect(restored).toBe(1);
			engine.load(s);
			engine.step({ tick: 0, emit: [], edits: [] });
			for (const f of await finish(engine, gl)) {
				expect(f.epoch).toBe(2);
				conserved(f);
			}
			expect(engine._debugParticles().slots).toBe(400);
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	});

	it('validates boundaries and disposes twice without GL errors; fresh canvases work', () => {
		for (let i = 0; i < 2; i++) {
			const { engine, gl } = setup();
			try {
				expect(() => engine.load({ ...scene(), width: 257 })).toThrow();
				expect(() => engine.load({ ...scene(), terrain: new Uint8Array(1) })).toThrow();
				engine.load(scene());
				expect(() => engine.step({ tick: 0, emit: [], edits: [{ x: -1, y: 0, kind: 1 }] })).toThrow();
				expect(() =>
					engine.step({
						tick: 0,
						edits: [],
						emit: [
							{
								species: 0,
								count: -1,
								rect: rect(0, 0, 1, 1),
								velocity: { x: 0, y: 0 }
							}
						]
					})
				).toThrow();
				engine.step({ tick: 0, edits: [], emit: [] });
				expect(() => engine.step({ tick: 0, edits: [], emit: [] })).toThrow();
				engine.render({ time: 0 });
			} finally {
				engine.dispose();
				engine.dispose();
			}
			expect(gl.getError()).toBe(gl.NO_ERROR);
		}
	});
});
