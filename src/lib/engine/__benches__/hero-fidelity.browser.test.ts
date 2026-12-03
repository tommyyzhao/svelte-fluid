import { describe, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { FluidEngine } from '../FluidEngine.js';
import { createFBO, disposeFBO } from '../gl-utils.js';
import type { FBO } from '../internal-types.js';
import type { FluidConfig } from '../types.js';
import { TESLA_VALVE_CONFIG } from '../../presets/registry.js';
import { mulberry32 } from '../rng.js';

/**
 * Home-hero TeslaValve fidelity probe (measurement only; opt in with
 * SVELTE_FLUID_GPU_BENCH=1). Steps the hero config deterministically at the home
 * page's hero buffer size and writes field statistics plus raw float fields and
 * the presented frame to SVELTE_FLUID_GPU_BENCH_OUT, for comparing an engine
 * change against the unchanged engine's own dt-jitter spread.
 * `<OUT>/spec.json`: { tag, patch?: FluidConfig, diffusionIterations?: number, jitterSeed?: number, steps?: number[] }.
 */
const out = import.meta.env.SVELTE_FLUID_GPU_BENCH_OUT;
const cmd = commands as unknown as {
	writeBenchJson(path: string, data: string): Promise<void>;
	writeBenchBase64(path: string, data: string): Promise<void>;
	readBenchBase64(path: string): Promise<string>;
};
const W = 2268, H = 756;
interface Harness { gl: WebGL2RenderingContext; renderCore(target: FBO | null): void; simTime: number }

function b64(bytes: Uint8Array): string {
	let s = '';
	for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(s);
}

function stats(dye: Float32Array, vel: Float32Array, scal: Float32Array, sw: number, sh: number, vw: number) {
	let dyeSum = 0, lumSum = 0, lumSq = 0;
	for (let i = 0; i < dye.length; i += 4) {
		dyeSum += dye[i] + dye[i + 1] + dye[i + 2];
		const l = 0.2126 * dye[i] + 0.7152 * dye[i + 1] + 0.0722 * dye[i + 2];
		lumSum += l; lumSq += l * l;
	}
	const n = dye.length / 4;
	let ke = 0, vmax = 0;
	const speeds: number[] = [];
	for (let i = 0; i < vel.length; i += 2) {
		const s = Math.hypot(vel[i], vel[i + 1]);
		ke += s * s; speeds.push(s); vmax = Math.max(vmax, s);
	}
	const hist = new Array(16).fill(0);
	for (const s of speeds) hist[Math.min(15, Math.floor((s / 400) * 16))]++;
	let tSum = 0, jet = 0;
	for (let x = 0; x < sw; x++) {
		let m = 0;
		for (let y = 0; y < sh; y++) { const t = scal[(y * sw + x) * 4]; tSum += t; m = Math.max(m, t); }
		if (m > 0.05) jet = x;
	}
	// Inlet strip (first 2 % of columns): total temperature, for the pulse period.
	let inlet = 0;
	for (let x = 0; x < Math.ceil(sw * 0.02); x++) for (let y = 0; y < sh; y++) inlet += scal[(y * sw + x) * 4];
	return { dyeSum, lumMean: lumSum / n, lumVar: lumSq / n - (lumSum / n) ** 2, ke, vmax, hist: hist.map((h) => h / speeds.length), tSum, jetFrac: jet / sw, inlet, velW: vw };
}

describe('hero fidelity probe', () => {
	it.skipIf(!import.meta.env.SVELTE_FLUID_GPU_BENCH || !out)('steps the home hero and records fields', async () => {
		const spec = JSON.parse(atob(await cmd.readBenchBase64(`${out}/spec.json`))) as { tag: string; patch?: FluidConfig; diffusionIterations?: number; jitterSeed?: number; steps?: number[] };
		const horizons = spec.steps ?? [60, 600];
		const canvas = document.createElement('canvas');
		canvas.width = W; canvas.height = H;
		document.body.append(canvas);
		const base = { ...TESLA_VALVE_CONFIG, seed: 704, pointerInput: false, ...spec.patch };
		if (spec.diffusionIterations !== undefined && base.flow) {
			base.flow = { ...base.flow, scalarFields: base.flow.scalarFields?.map((f) => ({ ...f, diffusionIterations: spec.diffusionIterations })) };
		}
		const e = new FluidEngine({ canvas, autoStart: false, config: base });
		const h = e as unknown as Harness;
		const target = createFBO(h.gl, W, H, h.gl.RGBA8, h.gl.RGBA, h.gl.UNSIGNED_BYTE, h.gl.NEAREST);
		const rng = spec.jitterSeed === undefined ? null : mulberry32(spec.jitterSeed);
		const series: { step: number; t: number; inlet: number; tSum: number }[] = [];
		const report: Record<string, unknown> = { spec, renderer: h.gl.getParameter(h.gl.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL), horizons: {} };
		try {
			await new Promise((r) => setTimeout(r, 300)); // dither texture upload
			let done = 0, simT = 0;
			for (const horizon of horizons) {
				// Jittered runs stop at the fixed run's simulated time (horizon / 120 s).
				const tEnd = horizon / 120;
				while (rng ? simT < tEnd - 1e-9 : done < horizon) {
					const dt = rng ? Math.min((0.95 + 0.05 * rng()) / 120, tEnd - simT) : 1 / 120;
					e.advance(1, dt);
					simT += dt; done++;
					if (done % 6 === 0) {
						const { data: s, width: sw } = e.readField('scalar');
						let inlet = 0, tSum = 0;
						for (let i = 0; i < s.length; i += 4) { tSum += s[i]; if ((i / 4) % sw < Math.ceil(sw * 0.02)) inlet += s[i]; }
						series.push({ step: done, t: simT, inlet, tSum });
					}
				}
				const dye = e.readField('dye');
				const vel = e.readField('velocity');
				const scal = e.readField('scalar');
				h.renderCore(target);
				const px = new Uint8Array(W * H * 4);
				h.gl.bindFramebuffer(h.gl.FRAMEBUFFER, target.fbo);
				h.gl.readPixels(0, 0, W, H, h.gl.RGBA, h.gl.UNSIGNED_BYTE, px);
				h.gl.bindFramebuffer(h.gl.FRAMEBUFFER, null);
				const dir = `${out}/h${horizon}`;
				(report.horizons as Record<string, unknown>)[horizon] = {
					steps: done, simT,
					dims: { dye: [dye.width, dye.height], vel: [vel.width, vel.height], scal: [scal.width, scal.height] },
					...stats(dye.data, vel.data, scal.data, scal.width, scal.height, vel.width)
				};
				await cmd.writeBenchBase64(`${dir}/dye.f32`, b64(new Uint8Array(dye.data.slice().buffer)));
				await cmd.writeBenchBase64(`${dir}/vel.f32`, b64(new Uint8Array(vel.data.slice().buffer)));
				await cmd.writeBenchBase64(`${dir}/scal.f32`, b64(new Uint8Array(scal.data.slice().buffer)));
				await cmd.writeBenchBase64(`${dir}/frame.rgba`, b64(px));
			}
			report.series = series;
			await cmd.writeBenchJson(`${out}/report.json`, JSON.stringify(report));
			expect(series.length).toBeGreaterThan(0);
		} finally {
			disposeFBO(h.gl, target);
			e.dispose();
			canvas.remove();
		}
	});
});
