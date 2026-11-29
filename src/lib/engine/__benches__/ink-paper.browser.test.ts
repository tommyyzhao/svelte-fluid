import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands } from 'vitest/browser';
import InkPaper from '../../InkPaper.svelte';
import { activeFrameSubscribers } from '../frame-scheduler.js';
import { MAX_WET_STEPS, MAX_DAB_DELAY } from '../pigment/brush.js';
import { waitForSurfaceSettle } from './renderer.js';

/* ADR-0090: InkPaper DOM interaction, resist outline wicking, and WebGL2 fallback. */

const PAPER = '#f4ecdc';
const PAPER_RGB = [0xf4, 0xec, 0xdc];
const live: (() => void)[] = [];

afterEach(() => {
	for (const stop of live.splice(0)) stop();
	document.body.replaceChildren();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const frames = (count: number) =>
	new Promise<void>((resolve) => {
		const next = () => (count-- <= 0 ? resolve() : requestAnimationFrame(next));
		next();
	});

/** Visible-canvas pixels via a 2D copy (bitmaprenderer cannot be read directly). */
function pixels(canvas: HTMLCanvasElement): Uint8ClampedArray {
	const copy = document.createElement('canvas');
	copy.width = canvas.width;
	copy.height = canvas.height;
	const ctx = copy.getContext('2d')!;
	ctx.drawImage(canvas, 0, 0);
	return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function pixelAt(px: Uint8ClampedArray, width: number, x: number, y: number): number[] {
	const i = (Math.floor(y) * width + Math.floor(x)) * 4;
	return [px[i], px[i + 1], px[i + 2]];
}

const near = (a: number[], b: number[], tol: number) => a.every((v, i) => Math.abs(v - b[i]) <= tol);

describe('InkPaper — interaction & fallback', () => {
	function host(width = 320, height = 200): HTMLElement {
		const el = document.createElement('div');
		el.style.cssText = `width:${width}px;height:${height}px`;
		document.body.append(el);
		return el;
	}
	const content = createRawSnippet(() => ({
		render: () => `<div style="padding:20px"><h2 data-ink-resist style="margin:0">Dry title</h2><button data-ink-wick="1" style="margin-top:40px">Wick</button></div>`
	}));

	function render(props: Record<string, unknown>) {
		const el = host();
		const app = mount(InkPaper, { target: el, props: { children: content, ...props } });
		live.push(() => {
			void unmount(app);
		});
		flushSync();
		return el;
	}

	it('wicks right up to a pill button outline and keeps the pill dry', async () => {
		const el = host(360, 200);
		const pill = createRawSnippet(() => ({
			render: () =>
				`<button data-ink-resist data-ink-wick="0" style="position:absolute;left:100px;top:60px;width:160px;height:44px;border:0;border-radius:999px;padding:0">Pill</button>`
		}));
		// Any CSS colour: normalised to hex for the spectral solver.
		const app = mount(InkPaper, { target: el, props: { children: pill, paper: 'rgb(244 236 220)', pigments: ['#2549a8'], seed: 21, style: 'width:360px;height:200px' } });
		live.push(() => {
			void unmount(app);
		});
		flushSync();
		const root = el.firstElementChild as HTMLElement;
		const canvas = root.querySelector('canvas')!;
		await vi.waitFor(() => expect(canvas.width).toBe(360), { timeout: 5000 });
		await waitForSurfaceSettle(activeFrameSubscribers, 30000, MAX_WET_STEPS + MAX_DAB_DELAY, 100);
		const before = pixels(canvas);
		(root.querySelector('button') as HTMLButtonElement).focus();
		await waitForSurfaceSettle(activeFrameSubscribers, 30000, MAX_WET_STEPS + MAX_DAB_DELAY, 100);
		await new Promise((r) => setTimeout(r, 50));
		const after = pixels(canvas);
		const W = canvas.width;
		const changed = (x: number, y: number) => {
			const a = pixelAt(before, W, x, y);
			const b = pixelAt(after, W, x, y);
			return Math.max(...a.map((v, i) => Math.abs(v - b[i]))) > 6;
		};
		// Pill: 160x44 at (100, 60), radius 22. Lower-left corner arc centre:
		const cx = 122;
		const cy = 82;
		let hits = 0;
		let samples = 0;
		for (let deg = 95; deg <= 175; deg += 5) {
			const a = (deg * Math.PI) / 180;
			samples++;
			// Within 2 CSS px outside the arc (y grows downward on screen).
			for (const d of [0.75, 1.25, 1.75]) {
				if (changed(cx + Math.cos(a) * (22 + d), cy + Math.sin(a) * (22 + d))) {
					hits++;
					break;
				}
			}
		}
		expect(hits / samples).toBeGreaterThan(0.6);
		// Inside the pill (1 px in from its outline): untouched paper.
		const inside = (x: number, y: number) => {
			const ex = Math.max(122 - x, x - 238, 0);
			return Math.hypot(ex, y - 82) < 21;
		};
		let wet = 0;
		for (let y = 60; y < 104; y++)
			for (let x = 100; x < 260; x++) if (inside(x + 0.5, y + 0.5) && !near(pixelAt(after, W, x, y), PAPER_RGB, 3)) wet++;
		expect(wet).toBe(0);
	});

	it('a drag on bare paper paints without selecting; a drag on text selects without painting', async () => {
		const text = createRawSnippet(() => ({
			render: () => `<div style="padding:20px"><p id="copy" style="margin:0;width:200px">Selectable paragraph text</p></div>`
		}));
		const el = host(400, 260);
		const app = mount(InkPaper, { target: el, props: { children: text, paper: PAPER, pigments: ['#2549a8'], seed: 4, style: 'width:400px;height:260px' } });
		live.push(() => {
			void unmount(app);
		});
		flushSync();
		const root = el.firstElementChild as HTMLElement;
		const canvas = root.querySelector('canvas')!;
		await vi.waitFor(() => expect(canvas.width).toBeGreaterThan(0));
		await waitForSurfaceSettle(activeFrameSubscribers, 30000, MAX_WET_STEPS + MAX_DAB_DELAY, 100);
		const dark = () => {
			const px = pixels(canvas);
			let n = 0;
			for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - PAPER_RGB[0]) + Math.abs(px[i + 1] - PAPER_RGB[1]) + Math.abs(px[i + 2] - PAPER_RGB[2]) > 24) n++;
			return n;
		};
		const dragFrom = async (from: [number, number], to: [number, number]) => {
			const r = root.getBoundingClientRect();
			await (commands as unknown as Record<string, (...a: number[]) => Promise<void>>).dragMouse(r.left + from[0], r.top + from[1], r.left + to[0], r.top + to[1]);
			await frames(20);
		};
		getSelection()?.removeAllRanges();
		const before = dark();
		await dragFrom([260, 200], [8, 22]);
		expect(getSelection()?.toString()).toBe('');
		expect(dark()).toBeGreaterThan(before);

		getSelection()?.removeAllRanges();
		await waitForSurfaceSettle(activeFrameSubscribers, 30000, MAX_WET_STEPS + MAX_DAB_DELAY, 100);
		const afterBare = dark();
		await dragFrom([22, 30], [190, 30]);
		expect(getSelection()?.toString().length).toBeGreaterThan(3);
		expect(dark()).toBe(afterBare);
	});

	it('falls back to plain paper with usable content when WebGL2 is unavailable', async () => {
		const original = HTMLCanvasElement.prototype.getContext;
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
			if (type === 'bitmaprenderer' || type === 'webgl2') return null;
			return (original as (...a: unknown[]) => unknown).call(this, type, ...args) as never;
		});
		const el = render({ paper: '#ffffff' });
		const root = el.firstElementChild as HTMLElement;
		expect(getComputedStyle(root.querySelector('canvas')!).display).toBe('none');
		expect(getComputedStyle(root).backgroundColor).toBe('rgb(255, 255, 255)');
		const button = root.querySelector('button') as HTMLButtonElement;
		button.focus();
		expect(document.activeElement).toBe(button);
		expect(activeFrameSubscribers()).toBe(0);
	});
});
