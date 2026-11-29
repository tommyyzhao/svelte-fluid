import { describe, expect, it } from 'vitest';
import { softwareGL } from '../__benches__/renderer.js';
import { conserved, finish, occupied, output, paint, rect, scene, setup, surface, yieldGpu } from '../__benches__/liquid-harness.js';
import type { SensorFrame } from './types.js';

// Hardware-only (ADR 0114): real-GPU timings, captures and 3600-tick suites; software GL is too slow.
describe.skipIf(softwareGL)('Liquid real-GPU — soak & timings', () => {
	it('never leaks through a two-cell stone box under a falling stream for 3600 ticks', async () => {
		const { engine, gl } = setup();
		try {
			const s = scene(64, 72);
			paint(s, rect(8, 8, 48, 2));
			paint(s, rect(8, 62, 48, 2));
			paint(s, rect(8, 8, 2, 56));
			paint(s, rect(54, 8, 2, 56));
			s.fills = [{ species: 0, rect: rect(10, 38, 44, 24), markers: 4224 }];
			s.sensors = [
				{ id: 'left', rect: rect(0, 0, 8, 72) },
				{ id: 'right', rect: rect(56, 0, 8, 72) },
				{ id: 'top', rect: rect(8, 0, 48, 8) },
				{ id: 'bottom', rect: rect(8, 64, 48, 8) }
			];
			engine.load(s);
			let frames = 0;
			for (let tick = 0; tick < 3600; tick++) {
				engine.step({
					tick,
					edits: [],
					emit:
						tick < 1800 && tick % 4 === 0
							? [
									{
										species: 1,
										count: 8,
										rect: rect(28, 11, 4, 2),
										velocity: { x: 0, y: 150 }
									}
							  ]
							: []
				});
				if (tick % 8 === 7) await yieldGpu();
				for (const f of engine.pollSensors()) {
					conserved(f);
					frames++;
					for (const reading of Object.values(f.sensors)) expect(reading.counts).toEqual([0, 0, 0]);
				}
			}
			for (const f of await finish(engine, gl)) for (const reading of Object.values(f.sensors)) expect(reading.counts).toEqual([0, 0, 0]);
			expect(frames).toBeGreaterThan(100);
			console.info('Leakage:', { frames, escaped: 0 });
			await output.writeBenchJson('/tmp/svelte-fluid-liquid/engine/leakage.json', JSON.stringify({ ticks: 3600, frames, escaped: 0 }, null, 2));
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 600_000);

	it('levels communicating vessels within ten seconds and preserves occupied volume for thirty seconds', async () => {
		const { engine, gl } = setup();
		try {
			const s = scene(72, 96);
			paint(s, rect(0, 0, 4, 96));
			paint(s, rect(68, 0, 4, 96));
			paint(s, rect(0, 92, 72, 4));
			paint(s, rect(26, 0, 20, 80));
			s.fills = [{ species: 0, rect: rect(4, 8, 22, 84), markers: 7392 }];
			engine.load(s);
			let start: SensorFrame | undefined;
			let end: SensorFrame | undefined;
			for (let tick = 0; tick <= 2400; tick++) {
				if (tick === 600 || tick === 2400) {
					// A synchronous particle probe is test-only; it drains queued GPU work before
					// polling every old fence, leaving a free PBO for this exact measurement tick.
					engine._debugParticles();
					for (let i = 0; i < 3; i++) {
						await new Promise((resolve) => setTimeout(resolve, 20));
						engine.pollSensors();
					}
				}
				engine.step({ tick, edits: [], emit: [] });
				if (tick === 600 || tick === 2400) {
					engine._debugParticles();
					let measured: SensorFrame | undefined;
					for (let i = 0; i < 30 && !measured; i++) {
						await new Promise((resolve) => setTimeout(resolve, 5));
						for (const f of engine.pollSensors()) {
							conserved(f);
							if (f.tick === tick) measured = f;
						}
					}
					expect(measured?.tick).toBe(tick);
					if (tick === 600) start = measured;
					end = measured;
				} else {
					if (tick % 8 === 7) await yieldGpu();
					for (const f of engine.pollSensors()) {
						conserved(f);
						end = f;
					}
				}
			}
			for (const f of await finish(engine, gl)) end = f;
			expect(start?.tick).toBe(600);
			expect(end?.tick).toBe(2400);
			const a = surface(start!, 72, rect(6, 0, 18, 92));
			const b = surface(start!, 72, rect(48, 0, 18, 92));
			const drift = Math.abs(occupied(end!) / occupied(start!) - 1);
			const report = {
				left: a,
				right: b,
				difference: Math.abs(a - b),
				occupiedStart: occupied(start!),
				occupiedEnd: occupied(end!),
				drift
			};
			console.info('Vessels:', report);
			await output.writeBenchJson('/tmp/svelte-fluid-liquid/engine/vessels.json', JSON.stringify(report, null, 2));
			expect(Math.abs(a - b)).toBeLessThanOrEqual(2);
			expect(drift).toBeLessThanOrEqual(0.1);
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 600_000);

	it('reports 50k-marker GPU timings and captures coherent dam-break and pigment surfaces', async () => {
		const { engine, gl, canvas } = setup(1280, 800);
		try {
			const s = scene(192, 120);
			paint(s, rect(0, 118, 192, 2));
			s.fills = [
				{ species: 0, rect: rect(4, 12, 75, 106), markers: 31_800 },
				{ species: 1, rect: rect(79, 60, 60, 58), markers: 13_920 },
				{ species: 2, rect: rect(139, 80, 49, 38), markers: 4280 }
			];
			engine.load(s);
			for (let tick = 0; tick < 30; tick++) {
				engine.step({ tick, emit: [], edits: [] });
				if (tick % 8 === 7) {
					await yieldGpu();
					engine.pollSensors();
				}
			}
			await finish(engine, gl);
			const begin = performance.now();
			for (let tick = 30; tick < 50; tick++) engine.step({ tick, emit: [], edits: [] });
			gl.finish();
			engine._debugParticles();
			const stepMs = (performance.now() - begin) / 20;
			engine.render({ time: 1 });
			gl.finish();
			const renderStart = performance.now();
			for (let i = 0; i < 30; i++) {
				// Charge mixing every frame, as during playback, not the paused-tick cache.
				(engine as unknown as { resources: { mixtureTick: number } }).resources.mixtureTick = -2;
				engine.render({ time: 1 + i / 60 });
			}
			gl.finish();
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
			const renderMs = (performance.now() - renderStart) / 30;
			expect(gl.isContextLost()).toBe(false);
			expect(engine._debugParticles().slots).toBe(50_000);
			const authored = {
				...s,
				fills: [
					{ species: 0 as const, rect: rect(4, 12, 40, 106), markers: 16_960 },
					{ species: 1 as const, rect: rect(44, 60, 40, 58), markers: 9280 },
					{ species: 2 as const, rect: rect(84, 94, 39, 24), markers: 3760 }
				]
			};
			engine.load(authored);
			for (let tick = 0; tick < 30; tick++) {
				engine.step({ tick, emit: [], edits: [] });
				if (tick % 8 === 7) {
					await yieldGpu();
					engine.pollSensors();
				}
			}
			await finish(engine, gl);
			const authoredStart = performance.now();
			for (let tick = 30; tick < 50; tick++) engine.step({ tick, emit: [], edits: [] });
			gl.finish();
			engine._debugParticles();
			const authoredStepMs = (performance.now() - authoredStart) / 20;
			const report = {
				markers: 50_000,
				grid: [192, 120],
				canvas: [1280, 800],
				stepMs,
				renderMs,
				authoredMarkers: 30_000,
				authoredStepMs,
				substeps: 2,
				pressureIterations: 24
			};
			console.info('Liquid perf:', report);
			await output.writeBenchJson('/tmp/svelte-fluid-liquid/engine/perf.json', JSON.stringify(report, null, 2));
			// Wall-clock budgets only mean something on a quiet machine; the report is always written.
			if (import.meta.env.SVELTE_FLUID_GPU_BENCH) {
				expect(authoredStepMs).toBeLessThanOrEqual(8);
				expect(renderMs).toBeLessThanOrEqual(2);
			}
			canvas.style.cssText = 'position:fixed;inset:0;display:block;width:1280px;height:800px;max-width:none;background:#f8f1df';
			document.body.style.margin = '0';
			document.body.append(canvas);
			await yieldGpu();
			engine.render({ time: 1.5 });
			const screenshot = (background = '#f8f1df') => {
				const image = document.createElement('canvas');
				image.width = 1280;
				image.height = 800;
				const ctx = image.getContext('2d')!;
				ctx.fillStyle = background;
				ctx.fillRect(0, 0, 1280, 800);
				ctx.drawImage(canvas, 0, 0);
				return image.toDataURL('image/png').split(',')[1];
			};
			await output.writeBenchBase64('/tmp/svelte-fluid-liquid/engine/dam-break.png', screenshot());
			await output.writeBenchBase64('/tmp/svelte-fluid-liquid/engine/dam-break-dark.png', screenshot('#0f2a2e'));
			const mixed = scene(192, 120);
			paint(mixed, rect(0, 118, 192, 2));
			mixed.fills = [
				{ species: 0, rect: rect(6, 70, 56, 48), markers: 5376 },
				{ species: 1, rect: rect(6, 70, 56, 48), markers: 5376 },
				{ species: 0, rect: rect(68, 70, 56, 48), markers: 5376 },
				{ species: 2, rect: rect(68, 70, 56, 48), markers: 5376 },
				{ species: 0, rect: rect(130, 70, 56, 48), markers: 3584 },
				{ species: 1, rect: rect(130, 70, 56, 48), markers: 3584 },
				{ species: 2, rect: rect(130, 70, 56, 48), markers: 3584 }
			];
			engine.load(mixed);
			for (let tick = 0; tick < 180; tick++) {
				engine.step({ tick, emit: [], edits: [] });
				if (tick % 8 === 7) {
					await yieldGpu();
					engine.pollSensors();
				}
			}
			engine.render({ time: 3, glow: 0.15 });
			await output.writeBenchBase64('/tmp/svelte-fluid-liquid/engine/mixed-pool.png', screenshot());
			await output.writeBenchBase64('/tmp/svelte-fluid-liquid/engine/mixed-pool-dark.png', screenshot('#0f2a2e'));
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			canvas.remove();
			engine.dispose();
		}
	}, 180_000);
});
