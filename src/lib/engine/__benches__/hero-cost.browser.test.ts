import { describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { FluidEngine } from '../FluidEngine.js';
import { createFBO, disposeFBO } from '../gl-utils.js';
import type { FBO } from '../internal-types.js';
import type { FluidConfig } from '../types.js';
import { TESLA_VALVE_CONFIG } from '../../presets/registry.js';

/**
 * Home-hero TeslaValve GPU cost ranking (measurement only; opt in with
 * SVELTE_FLUID_GPU_BENCH=1). Wall ms per step+render, synchronised by a 1 px
 * readback, for config variants listed in SVELTE_FLUID_GPU_BENCH_OUT/spec.json:
 * { variants: [{ name, patch?, w?, h?, solver?: boolean, render?: boolean }] }.
 * Relative ranking only; absolute times include readback sync.
 */
const out = import.meta.env.SVELTE_FLUID_GPU_BENCH_OUT;
const cmd = commands as unknown as { writeBenchJson(path: string, data: string): Promise<void>; readBenchBase64(path: string): Promise<string> };
interface Harness { gl: WebGL2RenderingContext; renderCore(target: FBO | null): void }
interface Variant { name: string; patch?: FluidConfig; w?: number; h?: number; solver?: boolean; render?: boolean }

function run(v: Variant, frames: number, reps: number): number[] {
	const w = v.w ?? 2268, h = v.h ?? 756;
	const canvas = document.createElement('canvas');
	canvas.width = w; canvas.height = h;
	const e = new FluidEngine({ canvas, autoStart: false, config: { ...TESLA_VALVE_CONFIG, seed: 704, pointerInput: false, ...v.patch } });
	const g = e as unknown as Harness;
	const gl = g.gl;
	const target = createFBO(gl, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
	const px = new Uint8Array(4);
	const sync = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
	const frame = () => { if (v.solver !== false) e.advance(1, 1 / 120); if (v.render !== false) g.renderCore(target); };
	try {
		for (let i = 0; i < 120; i++) frame();
		sync();
		const times: number[] = [];
		for (let r = 0; r < reps; r++) {
			const t0 = performance.now();
			for (let i = 0; i < frames; i++) frame();
			sync();
			times.push((performance.now() - t0) / frames);
		}
		return times;
	} finally {
		disposeFBO(gl, target);
		e.dispose();
	}
}

describe('hero cost bench', () => {
	it.skipIf(!import.meta.env.SVELTE_FLUID_GPU_BENCH || !out)('ranks hero config variants by GPU time', async () => {
		const spec = JSON.parse(atob(await cmd.readBenchBase64(`${out}/spec.json`))) as { variants: Variant[]; frames?: number; reps?: number; rounds?: number };
		const result: Record<string, number[]> = {};
		// Interleave rounds so drift and thermal state hit every variant alike.
		for (let round = 0; round < (spec.rounds ?? 3); round++) {
			for (const v of spec.variants) (result[v.name] ??= []).push(...run(v, spec.frames ?? 120, spec.reps ?? 3));
		}
		const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
		const summary = Object.fromEntries(Object.entries(result).map(([k, a]) => [k, { medianMs: med(a), min: Math.min(...a), max: Math.max(...a), n: a.length }]));
		const dbg = document.createElement('canvas').getContext('webgl2')!;
		const renderer = dbg.getParameter(dbg.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL);
		await cmd.writeBenchJson(`${out}/cost.json`, JSON.stringify({ renderer, spec, result, summary }, null, 1));
		expect(Object.keys(summary).length).toBe(spec.variants.length);
	});
});
