import { describe, expect, it, vi } from 'vitest';
import { _setContextTier } from '../FluidEngine.js';
import { activeFrameSubscribers } from '../frame-scheduler.js';
import { createFBO, disposeFBO } from '../gl-utils.js';
import type { FBO } from '../internal-types.js';
import { isQuiet, isQuietFlags } from '../settle.js';
import { glDeadline } from './renderer.js';
import { type InertProbe, createIdleHarness, rafCount, sleep, until } from './idle-harness.js';

/* ADR 0099: WebGL1/byte fallback, delayed readiness, and settle-probe failure isolation. */

const { engine } = createIdleHarness();

describe('settle visible idle fluid — fallback & readiness (ADR 0099)', () => {
	it.each(['webgl1', 'webgl2-byte'] as const)('%s fallback settles, preserves final image, wakes and re-settles', async (mode) => {
		const canvas = document.createElement('canvas');
		if (mode === 'webgl1') {
			const get = canvas.getContext.bind(canvas) as (t: string, ...args: unknown[]) => unknown;
			(canvas as unknown as { getContext: unknown }).getContext = (t: string, ...args: unknown[]) => t === 'webgl2' || t === 'bitmaprenderer' ? null : get(t, ...args);
		}
		const e = engine({ densityDissipation: 4, initialSplatCount: 0 }, false, canvas);
		const p = e as unknown as { canReadSettleFloat(): boolean; autoStart: boolean; deterministicMode: boolean; settleBytes: Uint8Array; gl: WebGLRenderingContext };
		if (mode === 'webgl2-byte') p.canReadSettleFloat = () => false;
		p.autoStart = true;
		p.deterministicMode = false;
		e.resume();
		await until(() => e.isSettled, glDeadline(20_000));
		expect(activeFrameSubscribers()).toBe(0);
		expect(isQuietFlags(p.settleBytes)).toBe(true);
		// Render once into a retained target: default drawing buffers need not persist.
		const gl = p.gl;
		const target = createFBO(gl, 128, 128, mode === 'webgl1' ? gl.RGBA : (gl as WebGL2RenderingContext).RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
		try {
			(e as unknown as { renderCore(target: FBO): void }).renderCore(target);
			const read = () => {
				const bytes = new Uint8Array(128 * 128 * 4);
				gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
				gl.readPixels(0, 0, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
				expect(gl.getError()).toBe(gl.NO_ERROR);
				return bytes;
			};
			const before = read();
			await sleep(200);
			expect(read()).toEqual(before);
			(e as unknown as { renderCore(target: FBO): void }).renderCore(target);
			expect(read()).toEqual(before);
		} finally { disposeFBO(gl, target); }
		e.splat(0.5, 0.5, -300, 400, { r: 2, g: 0.5, b: 0.2 });
		expect(e.isSettled).toBe(false);
		await until(() => e.isSettled, glDeadline(20_000));
		expect(activeFrameSubscribers()).toBe(0);
		const stats = e.settleCheckStats;
		console.info(`[idle ${mode}] CPU stage ${(stats.stageMs / stats.checks).toFixed(3)} ms/check, readback ${(stats.readbackMs / stats.checks).toFixed(3)} ms/check; not GPU certification`);
	}, glDeadline(60_000));

	it.each(['webgl1', 'webgl2-byte'] as const)('%s delayed image/dither readiness wakes empty special renderers and re-settles', async (mode) => {
		const NativeImage = window.Image;
		const pending: { image: HTMLImageElement; ready: boolean; release(): void }[] = [];
		vi.stubGlobal('Image', function () {
			const image = new NativeImage();
			let callback: ((event: Event) => void) | null = null;
			const entry = { image, ready: false, release: () => callback?.call(image, new Event('load')) };
			image.addEventListener('load', () => { entry.ready = true; });
			Object.defineProperty(image, 'onload', { set: (value) => { callback = value; } });
			pending.push(entry);
			return image;
		});
		try {
			const source = document.createElement('canvas');
			source.width = 8; source.height = 4;
			const context = source.getContext('2d')!;
			context.fillStyle = '#f00'; context.fillRect(0, 0, 8, 4);
			const url = source.toDataURL();
			for (const special of ['reveal', 'distortion'] as const) {
				pending.length = 0;
				const canvas = document.createElement('canvas');
				if (mode === 'webgl1') {
					const get = canvas.getContext.bind(canvas) as (t: string, ...args: unknown[]) => unknown;
					(canvas as unknown as { getContext: unknown }).getContext = (t: string, ...args: unknown[]) => t === 'webgl2' || t === 'bitmaprenderer' ? null : get(t, ...args);
				}
				const e = engine({ initialSplatCount: 0, autoSplatRate: 0, [special]: true,
					distortionImageUrl: special === 'distortion' ? url : undefined }, false, canvas);
				const p = e as unknown as InertProbe & { distortionLoadedUrl: string | null; distortionTextureW: number };
				if (mode === 'webgl2-byte') p.canReadSettleFloat = () => false;
				p.autoStart = true; p.deterministicMode = false; e.resume();
				await until(() => pending.every((entry) => entry.ready), 5000);
				expect(pending).toHaveLength(special === 'distortion' ? 2 : 1);
				await until(() => e.isSettled, glDeadline(10_000));
				expect(p.ditheringTexture.width).toBe(1);
				// Decode real images normally; defer only delivery of readiness callbacks.
				for (const entry of pending) {
					expect(activeFrameSubscribers()).toBe(0);
					entry.release();
					expect(e.isSettled).toBe(false);
					expect(activeFrameSubscribers()).toBe(1);
					await until(() => e.isSettled, glDeadline(10_000));
					expect(activeFrameSubscribers()).toBe(0);
				}
				expect(p.ditheringTexture.width).toBe(64);
				if (special === 'distortion') {
					expect(p.distortionLoadedUrl).toBe(url);
					expect(p.distortionTextureW).toBe(8);
					const target = createFBO(p.gl, 128, 128, mode === 'webgl1' ? p.gl.RGBA : p.gl.RGBA8, p.gl.RGBA, p.gl.UNSIGNED_BYTE, p.gl.NEAREST);
					try {
						p.renderCore(target);
						const pixel = new Uint8Array(4);
						p.gl.bindFramebuffer(p.gl.FRAMEBUFFER, target.fbo);
						p.gl.readPixels(64, 64, 1, 1, p.gl.RGBA, p.gl.UNSIGNED_BYTE, pixel);
						expect(pixel[0]).toBeGreaterThan(200);
						expect(pixel[1]).toBeLessThan(40);
					} finally { disposeFBO(p.gl, target); }
				}
				expect(p.gl.getError()).toBe(p.gl.NO_ERROR);
				expect(await rafCount(250)).toBe(0);
				e.dispose();
			}
		} finally { vi.unstubAllGlobals(); }
	}, glDeadline(60_000));

	it.each(['webgl1', 'webgl2-byte'] as const)('%s flags equal issue-time signed velocity/HDR dye maxima across odd edges', async (mode) => {
		const canvas = document.createElement('canvas');
		if (mode === 'webgl1') {
			const get = canvas.getContext.bind(canvas) as (t: string, ...args: unknown[]) => unknown;
			(canvas as unknown as { getContext: unknown }).getContext = (t: string, ...args: unknown[]) => t === 'webgl2' || t === 'bitmaprenderer' ? null : get(t, ...args);
		}
		const e = engine({ simResolution: 61, dyeResolution: 203, initialSplatCount: 0 }, false, canvas);
		const p = e as unknown as { canReadSettleFloat(): boolean; issueSettleProbe(): void; advanceSettleProbe(): void; pollSettleProbe(): boolean | null; settleProbe: { ready?: boolean } | null; settleBytes: Uint8Array; config: { DENSITY_DISSIPATION: number } };
		if (mode === 'webgl2-byte') p.canReadSettleFloat = () => false;
		e.splat(0.999, 0.001, -900, 1200, { r: 0.2, g: 1.7, b: 2.3 });
		const max = (data: Float32Array) => data.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
		// WebGL1 cannot read half-float maxima to CPU; known signed/HDR input must be nonquiet.
		const expected = mode === 'webgl1' ? false : isQuiet(max(e.readField('velocity').data), max(e.readField('dye', { components: 3 }).data), p.config.DENSITY_DISSIPATION);
		p.issueSettleProbe();
		for (let i = 0; i < 12 && !p.settleProbe?.ready; i++) { e.advance(1, 1 / 60); p.advanceSettleProbe(); }
		expect(p.pollSettleProbe()).toBe(expected);
		expect([...p.settleBytes]).toEqual([255, 0, 255, 255, 255, 255, 255, 255]);
	});

	it('restored context re-probes capability and builds byte targets', async () => {
		const canvas = document.createElement('canvas');
		const e = engine({ initialSplatCount: 0 }, false, canvas);
		const p = e as unknown as { gl: WebGL2RenderingContext; issueSettleProbe(): void; settleProbe: { bytes: boolean } | null; canReadSettleFloat(): boolean; contextLost: boolean; failed: boolean };
		p.issueSettleProbe();
		expect(p.settleProbe?.bytes).toBe(false);
		const loss = p.gl.getExtension('WEBGL_lose_context');
		if (!loss) throw new Error('WEBGL_lose_context unavailable');
		loss.loseContext();
		await until(() => p.contextLost, 5000);
		p.canReadSettleFloat = () => false;
		loss.restoreContext();
		await until(() => !p.contextLost, 10_000);
		expect(p.failed).toBe(false);
		expect(p.settleProbe).toBeNull();
		p.issueSettleProbe();
		expect(p.settleProbe?.bytes).toBe(true);
	}, 20_000);

	it('byte snapshots cancel before and after readback on lifecycle changes', () => {
		for (const ready of [false, true]) for (const action of ['splat', 'config', 'resize', 'pause', 'loss', 'dispose']) {
			const e = engine({ initialSplatCount: 0 }, false);
			const p = e as unknown as { canReadSettleFloat(): boolean; issueSettleProbe(): void; advanceSettleProbe(): void; pollSettleProbe(): boolean | null; handleContextLost(): void; settleProbe: { ready?: boolean } | null; settleCheckCount: number };
			p.canReadSettleFloat = () => false;
			p.issueSettleProbe();
			if (ready) for (let i = 0; i < 12 && !p.settleProbe?.ready; i++) p.advanceSettleProbe();
			expect(p.settleProbe).not.toBeNull();
			if (action === 'splat') e.splat(0.5, 0.5, 1, 0, { r: 1, g: 0, b: 0 });
			else if (action === 'config') e.setConfig({ curl: 1 });
			else if (action === 'resize') e.resize(131, 127);
			else if (action === 'pause') e.pause();
			else if (action === 'loss') p.handleContextLost();
			else e.dispose();
			expect(p.settleProbe).toBeNull();
			expect(p.pollSettleProbe()).toBeNull();
			expect(p.settleCheckCount).toBe(0);
			e.dispose();
		}
	});

	it.each([false, true])('byte readback error fails closed (silent=%s)', (silent) => {
		const e = engine({}, false);
		const p = e as unknown as { canReadSettleFloat(): boolean; gl: WebGL2RenderingContext; issueSettleProbe(): void; advanceSettleProbe(): void; settleProbe: unknown; failed: boolean; settleCheckCount: number };
		p.canReadSettleFloat = () => false;
		const read = p.gl.readPixels;
		p.gl.readPixels = (() => { if (silent) p.gl.bindBuffer(-1, null); else throw new Error('injected readback failure'); }) as typeof read;
		try {
			p.issueSettleProbe();
			for (let i = 0; i < 12 && p.settleProbe; i++) p.advanceSettleProbe();
		} finally { p.gl.readPixels = read; }
		expect(p.failed).toBe(true);
		expect(p.settleProbe).toBeNull();
		expect(p.settleCheckCount).toBe(0);
		expect(e.isSettled).toBe(false);
	});

	it.each([false, true])('shared byte settle-probe failure isolates its instance, sibling still renders and settles (silent=%s)', async (silent) => {
		_setContextTier('shared');
		try {
			const e = engine({ initialSplatCount: 0 }, false);
			const sibling = engine({ initialSplatCount: 0 }, false);
			const p = e as unknown as InertProbe & { failed: boolean; settleCheckCount: number };
			const other = sibling as unknown as InertProbe & { failed: boolean };
			p.canReadSettleFloat = other.canReadSettleFloat = () => false;
			expect(p.gl).toBe(other.gl);
			const read = p.gl.readPixels;
			p.gl.readPixels = (() => { if (silent) p.gl.bindBuffer(-1, null); else throw new Error('injected shared byte readback failure'); }) as typeof read;
			try {
				p.issueSettleProbe();
				for (let i = 0; i < 12 && p.settleProbe; i++) p.advanceSettleProbe();
			} finally { p.gl.readPixels = read; }
			expect(p.failed).toBe(true);
			expect(p.settleProbe).toBeNull();
			expect(p.settleCheckCount).toBe(0);
			expect(e.isSettled).toBe(false);
			sibling.splat(0.5, 0.5, 0, 0, { r: 1, g: 0.2, b: 0.1 });
			sibling.advance(2, 1 / 60);
			sibling.renderOnce();
			await sibling.presented();
			expect(sibling.readField('dye').data.some((v) => v > 0)).toBe(true);
			expect(other.failed).toBe(false);
			expect(other.gl.getError()).toBe(other.gl.NO_ERROR);
			e.dispose();
			sibling.setConfig({ densityDissipation: 100 });
			other.autoStart = true; other.deterministicMode = false; sibling.resume();
			await until(() => sibling.isSettled, glDeadline(10_000));
			expect(other.failed).toBe(false);
			expect(activeFrameSubscribers()).toBe(0);
		} finally { _setContextTier('auto'); }
	}, glDeadline(20_000));
});
