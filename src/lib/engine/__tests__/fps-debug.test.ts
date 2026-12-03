import { describe, expect, it } from 'vitest';
import { fpsDebugEnabled, rates, trackFps } from '../fps-debug.js';

describe('fpsDebugEnabled', () => {
	it('needs a loopback host and the fps parameter', () => {
		expect(fpsDebugEnabled('localhost', '?fps')).toBe(true);
		expect(fpsDebugEnabled('127.0.0.1', '?fps=1')).toBe(true);
		expect(fpsDebugEnabled('[::1]', '?a=1&fps')).toBe(true);
		expect(fpsDebugEnabled('localhost', '')).toBe(false);
		expect(fpsDebugEnabled('localhost', '?fpsx')).toBe(false);
		expect(fpsDebugEnabled('svelte-fluid.dev', '?fps')).toBe(false);
		expect(fpsDebugEnabled('localhost.evil.com', '?fps')).toBe(false);
		expect(fpsDebugEnabled('192.168.1.2', '?fps')).toBe(false);
	});

	it('tracks nothing without a DOM (switch read once, off)', () => {
		expect(trackFps({} as HTMLCanvasElement)).toBeNull();
	});
});

describe('rates', () => {
	it('averages over the sampled window', () => {
		expect(rates([{ t: 0, p: 0, s: 0 }, { t: 500, p: 15, s: 60 }, { t: 1000, p: 30, s: 120 }])).toEqual({ p: 30, s: 120 });
		expect(rates([{ t: 5, p: 3, s: 3 }])).toEqual({ p: 0, s: 0 });
	});
});
