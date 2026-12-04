/*
 * Debug-only frame-rate readout (localhost + `?fps`). Engines call `trackFps`
 * once; when the switch is off it returns null and nothing else ever runs, so
 * the only per-frame cost is a null check. When on, one 500 ms timer draws a
 * badge at the top-right of every tracked canvas: presented frames per second
 * and solver steps per second, over about the last second. No GL, no Svelte.
 */

/** Pure switch: a loopback host and an `fps` query parameter. */
export function fpsDebugEnabled(hostname: string, search: string): boolean {
	const loopback = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
	return loopback && new URLSearchParams(search).has('fps');
}

// Read once at module load so client-side navigation keeps (or never gains) the readout.
const ENABLED = typeof location !== 'undefined' && typeof document !== 'undefined' && fpsDebugEnabled(location.hostname, location.search);

/** Counters an engine bumps: `p` presents, `s` solver steps. */
export interface FpsCounter {
	p: number;
	s: number;
}

interface Tracked extends FpsCounter {
	canvas: HTMLCanvasElement;
	badge: HTMLElement | null;
	history: { t: number; p: number; s: number }[];
}

const tracked = new Set<Tracked>();
let timer: ReturnType<typeof setInterval> | undefined;

/** Rate over the window spanned by the oldest and newest samples. */
export function rates(history: readonly { t: number; p: number; s: number }[]): { p: number; s: number } {
	const a = history[0];
	const b = history[history.length - 1];
	const dt = (b.t - a.t) / 1000;
	return dt > 0 ? { p: (b.p - a.p) / dt, s: (b.s - a.s) / dt } : { p: 0, s: 0 };
}

/** A canvas under a `position: fixed` ancestor stays put while the page scrolls. */
function inFixed(el: Element | null): boolean {
	for (; el; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') return true;
	return false;
}

function badgeFor(t: Tracked): HTMLElement | null {
	if (!t.canvas.isConnected) {
		t.badge?.remove();
		t.badge = null;
		return null;
	}
	if (t.badge?.isConnected) return t.badge;
	const el = document.createElement('span');
	el.setAttribute('aria-hidden', 'true');
	el.setAttribute('data-fps-debug', '');
	// On <body>, outside every stacking context and overflow clip; never in the canvas's layout.
	el.style.cssText =
		`position:${inFixed(t.canvas) ? 'fixed' : 'absolute'};z-index:2147483646;pointer-events:none;box-sizing:border-box;` +
		'width:13ch;padding:1px 4px;font:10px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;' +
		'white-space:pre;text-align:right;color:#fff;background:rgba(0,0,0,.72);border:1px solid rgba(255,255,255,.35);' +
		'border-radius:3px;transform:translateX(-100%);';
	document.body.append(el);
	t.badge = el;
	return el;
}

function refresh(): void {
	const now = performance.now();
	// Read every rect first, then write: one layout per refresh, not one per badge.
	const rows = [...tracked].map((t) => {
		t.history.push({ t: now, p: t.p, s: t.s });
		if (t.history.length > 3) t.history.shift();
		return { t, el: badgeFor(t), rect: t.canvas.getBoundingClientRect() };
	});
	for (const { t, el, rect } of rows) {
		if (!el) continue;
		if (rect.width === 0 && rect.height === 0) {
			el.style.display = 'none';
			continue;
		}
		el.style.display = '';
		const fixed = el.style.position === 'fixed';
		const r = rates(t.history);
		el.textContent = `${r.p.toFixed(0).padStart(3)} fps\n${r.s.toFixed(0).padStart(3)} step/s`;
		el.style.top = `${rect.top + (fixed ? 0 : scrollY)}px`;
		el.style.left = `${rect.right + (fixed ? 0 : scrollX)}px`;
	}
}

/** Start counting for `canvas`; null (and no work at all) unless the debug switch is on. */
export function trackFps(canvas: HTMLCanvasElement): FpsCounter | null {
	if (!ENABLED || !(canvas instanceof HTMLCanvasElement)) return null;
	const t: Tracked = { canvas, p: 0, s: 0, badge: null, history: [] };
	tracked.add(t);
	timer ??= setInterval(refresh, 500);
	return t;
}

/** Stop counting and remove the badge. */
export function untrackFps(counter: FpsCounter | null): void {
	if (!counter) return;
	const t = counter as Tracked;
	t.badge?.remove();
	tracked.delete(t);
	if (!tracked.size && timer !== undefined) {
		clearInterval(timer);
		timer = undefined;
	}
}
