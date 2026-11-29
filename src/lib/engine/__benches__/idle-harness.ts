import { unmount } from 'svelte';
import { afterEach } from 'vitest';
import { FluidEngine } from '../FluidEngine.js';
import type { FBO } from '../internal-types.js';
import type { FluidConfig } from '../types.js';

export const CONFIG = { pointerInput: false, splatOnHover: true, simResolution: 64, dyeResolution: 256 } satisfies FluidConfig;

export const INERT = {
	initialSplatCount: 0, autoSplatRate: 0, densityDissipation: 0, pressure: 0,
	pressureIterations: 0, curl: 0, viscosity: 0, wallFriction: 0, velocityDissipation: 0,
	flow: null, containerShape: null, sticky: false, reveal: false,
	distortion: true, distortionPower: 0, refraction: 1, bloom: false, sunrays: false
} satisfies FluidConfig;

export interface InertProbe {
	gl: WebGL2RenderingContext;
	velocity: { read: FBO; width: number; height: number };
	dye: { read: FBO; width: number; height: number };
	pressure: { read: FBO };
	ext: { supportLinearFiltering: boolean; isWebGL2: boolean };
	distortionTexture: WebGLTexture;
	ditheringTexture: { width: number };
	autoStart: boolean;
	deterministicMode: boolean;
	canReadSettleFloat(): boolean;
	issueSettleProbe(): void;
	advanceSettleProbe(): void;
	pollSettleProbe(): boolean | null;
	trackSettle(): void;
	renderCore(target: FBO): void;
	copyProgram: { bind(): void; uniforms: Record<string, WebGLUniformLocation> };
	blit(target: FBO): void;
	settleProbe: { ready?: boolean; sync?: WebGLSync; inert: boolean } | null;
	settleBytes: Uint8Array;
	settlePixels: Float32Array;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function until(pred: () => boolean, timeoutMs: number): Promise<number> {
	const t0 = performance.now();
	while (!pred()) {
		if (performance.now() - t0 > timeoutMs) throw new Error(`timed out after ${timeoutMs} ms`);
		await sleep(50);
	}
	return performance.now() - t0;
}

export async function probeQuiet(p: InertProbe): Promise<boolean | null> {
	p.issueSettleProbe();
	for (let i = 0; i < 12 && !p.settleProbe?.ready && !p.settleProbe?.sync; i++) p.advanceSettleProbe();
	let quiet: boolean | null = null;
	await until(() => { quiet = p.pollSettleProbe(); return quiet !== null; }, 5000);
	return quiet;
}

/** Count rAF callbacks over a window. */
export async function rafCount(ms: number): Promise<number> {
	const original = window.requestAnimationFrame;
	let n = 0;
	window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
		n++;
		return original.call(window, cb);
	}) as typeof window.requestAnimationFrame;
	try {
		await sleep(ms);
	} finally {
		window.requestAnimationFrame = original;
	}
	return n;
}

export function maxAbsDiff(a: ArrayLike<number>, b: ArrayLike<number>): number {
	let m = 0;
	for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
	return m;
}

export function createIdleHarness() {
	const live: FluidEngine[] = [];
	const apps: object[] = [];

	afterEach(() => {
		for (const e of live.splice(0)) e.dispose();
		for (const a of apps.splice(0)) void unmount(a as never);
		document.body.replaceChildren();
	});

	function engine(config: FluidConfig = {}, autoStart = true, canvas = document.createElement('canvas')): FluidEngine {
		canvas.width = 128;
		canvas.height = 128;
		document.body.append(canvas);
		const e = new FluidEngine({ canvas, autoStart, config: { ...CONFIG, ...config } });
		live.push(e);
		return e;
	}

	return { engine, apps };
}
