import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMagneticChapters } from './magneticSnap.svelte.js';

function makeChapter(top: number, height: number, getScrollY: () => number): HTMLElement {
	return {
		getBoundingClientRect: () => ({
			top: top - getScrollY(),
			bottom: top + height - getScrollY(),
			height,
			left: 0,
			right: 1200,
			width: 1200,
			x: 0,
			y: top - getScrollY(),
			toJSON: () => ({})
		})
	} as unknown as HTMLElement;
}

describe('createMagneticChapters (natural scroll + post-stop centroid snap)', () => {
	let listeners = new Map<string, { fn: EventListener; options?: AddEventListenerOptions | boolean }[]>();
	let scrollY = 0;
	let innerWidth = 1280;
	let innerHeight = 800;
	let scrollHeight = 4000;
	let rafQueue: FrameRequestCallback[] = [];
	let rafId = 0;
	let nowMs = 0;

	const dispatch = (type: string, event: Partial<Event> = {}) => {
		const list = listeners.get(type) ?? [];
		for (const entry of [...list]) {
			entry.fn(event as Event);
		}
	};

	const stepRaf = (frames: number, dtMs = 16) => {
		for (let i = 0; i < frames; i++) {
			nowMs += dtMs;
			const batch = rafQueue.splice(0, rafQueue.length);
			for (const cb of batch) cb(nowMs);
		}
	};

	beforeEach(() => {
		vi.useFakeTimers();
		listeners = new Map();
		scrollY = 0;
		innerWidth = 1280;
		innerHeight = 800;
		scrollHeight = 4000;
		rafQueue = [];
		rafId = 0;
		nowMs = 1000;

		vi.stubGlobal('performance', { now: () => nowMs });
		vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
			rafQueue.push(cb);
			return ++rafId;
		});
		vi.stubGlobal('cancelAnimationFrame', () => {
			rafQueue = [];
		});
		vi.stubGlobal('document', {
			documentElement: {
				get scrollHeight() {
					return scrollHeight;
				}
			}
		});
		vi.stubGlobal('window', {
			get scrollY() {
				return scrollY;
			},
			get innerWidth() {
				return innerWidth;
			},
			get innerHeight() {
				return innerHeight;
			},
			matchMedia: () => ({ matches: false }),
			scrollTo: (a: number | ScrollToOptions, b?: number) => {
				scrollY = typeof a === 'number' ? (b ?? 0) : (a.top ?? 0);
			},
			addEventListener: (type: string, fn: EventListener, options?: AddEventListenerOptions | boolean) => {
				const arr = listeners.get(type) ?? [];
				arr.push({ fn, options });
				listeners.set(type, arr);
			},
			removeEventListener: (type: string, fn: EventListener) => {
				const arr = listeners.get(type);
				if (!arr) return;
				listeners.set(
					type,
					arr.filter((e) => e.fn !== fn)
				);
			}
		});
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it('never hijacks wheel events (passive listener only, never preventDefault)', () => {
		const els = [makeChapter(0, 800, () => scrollY), makeChapter(800, 800, () => scrollY)];
		const ctrl = createMagneticChapters(() => els, () => {});
		const cleanup = ctrl.mount();
		try {
			const wheelEntries = listeners.get('wheel') ?? [];
			expect(wheelEntries).toHaveLength(1);
			expect(wheelEntries[0].options).toEqual({ passive: true });
			const preventDefault = vi.fn();
			dispatch('wheel', { preventDefault } as unknown as Event);
			expect(preventDefault).not.toHaveBeenCalled();
		} finally {
			cleanup();
		}
	});

	it('snaps to the nearest chapter centroid when natural scroll stops, and yields immediately to new wheel input', () => {
		const els = [
			makeChapter(0, 800, () => scrollY),
			makeChapter(800, 800, () => scrollY),
			makeChapter(1600, 800, () => scrollY)
		];
		const activeChanges: number[] = [];
		const ctrl = createMagneticChapters(() => els, (i) => activeChanges.push(i));
		const cleanup = ctrl.mount();
		try {
			// User flicks naturally and stops slightly past chapter 1's centroid (800 -> 920).
			scrollY = 920;
			dispatch('scroll');
			dispatch('scrollend');
			expect(activeChanges.at(-1)).toBe(1);
			expect(rafQueue.length).toBeGreaterThan(0);

			// Spring settles smoothly onto chapter 1's exact centroid (800), NOT chapter 2 (1600).
			stepRaf(120);
			expect(scrollY).toBe(800);

			// Start another snap toward chapter 2, verify decaying 1px inertia tail does NOT cancel it,
			// then verify a fresh wheel gesture immediately interrupts it.
			scrollY = 1480;
			dispatch('scroll');
			dispatch('scrollend');
			expect(rafQueue.length).toBeGreaterThan(0);
			dispatch('wheel', { deltaY: 2, deltaMode: 0 } as unknown as Event);
			expect(rafQueue.length).toBeGreaterThan(0);
			stepRaf(3);
			const yAtInterrupt = scrollY;
			dispatch('wheel', { deltaY: 24, deltaMode: 0 } as unknown as Event);
			expect(rafQueue.length).toBe(0);
			stepRaf(20);
			expect(scrollY).toBe(yAtInterrupt);
		} finally {
			cleanup();
		}
	});

	it('catches decaying trackpad inertia on the next frame with zero scrollend wait', () => {
		const els = [
			makeChapter(0, 800, () => scrollY),
			makeChapter(800, 800, () => scrollY),
			makeChapter(1600, 800, () => scrollY)
		];
		const ctrl = createMagneticChapters(() => els, () => {});
		const cleanup = ctrl.mount();
		try {
			// Simulate fast flick decelerating into low-velocity creep (< 65 px/s) without scrollend ever firing.
			nowMs += 16;
			scrollY = 400;
			dispatch('scroll');
			nowMs += 16;
			scrollY = 860; // high speed burst -> sets peakScrollSpeed
			dispatch('scroll');
			nowMs += 16;
			scrollY = 860.5; // decays into creep (~31 px/s)
			dispatch('scroll');
			nowMs += 16;
			scrollY = 860.7;
			dispatch('scroll');

			// On the very next frame (no 180ms pause, no scrollend), spring engages and pulls to centroid 800.
			stepRaf(1, 16);
			expect(rafQueue.length).toBeGreaterThan(0);
			stepRaf(120, 16);
			expect(scrollY).toBe(800);
		} finally {
			cleanup();
		}
	});

	it('does not yank the user while scrolling inside a section taller than the viewport', () => {
		const els = [
			makeChapter(0, 800, () => scrollY),
			makeChapter(800, 1500, () => scrollY), // tall multi-row section (e.g. Presets)
			makeChapter(2300, 800, () => scrollY)
		];
		const ctrl = createMagneticChapters(() => els, () => {});
		const cleanup = ctrl.mount();
		try {
			// User is comfortably reading the upper half of the tall section (top = -200, bottom = 1300 > 800).
			scrollY = 1000;
			dispatch('scroll');
			dispatch('scrollend');
			expect(rafQueue.length).toBe(0);
			expect(scrollY).toBe(1000);
		} finally {
			cleanup();
		}
	});

	it('disables snapping on mobile viewports (<= 760px) while still tracking active chapter', () => {
		innerWidth = 390;
		const els = [makeChapter(0, 800, () => scrollY), makeChapter(800, 800, () => scrollY)];
		const activeChanges: number[] = [];
		const ctrl = createMagneticChapters(() => els, (i) => activeChanges.push(i));
		const cleanup = ctrl.mount();
		try {
			scrollY = 620;
			dispatch('scroll');
			dispatch('scrollend');
			vi.advanceTimersByTime(500);
			expect(activeChanges.at(-1)).toBe(1);
			expect(rafQueue.length).toBe(0);
			expect(scrollY).toBe(620);
		} finally {
			cleanup();
		}
	});
});
