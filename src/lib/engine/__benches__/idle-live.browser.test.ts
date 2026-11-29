import { describe, expect, it } from 'vitest';
import { activeFrameSubscribers } from '../frame-scheduler.js';
import type { FluidConfig } from '../types.js';
import { glDeadline, softwareGL } from './renderer.js';
import { createIdleHarness, maxAbsDiff, rafCount, sleep, until } from './idle-harness.js';

/* ADR 0099: live-clock settle, wake, and parity behavior. */

const { engine } = createIdleHarness();

describe('settle visible idle fluid — live clock (ADR 0099)', () => {
	it('default engine settles to zero frame subscribers, then renders no rAF, wake + re-settle', async () => {
		const e = engine({ densityDissipation: 4 });
		expect(activeFrameSubscribers()).toBeGreaterThanOrEqual(1);
		const settleMs = await until(() => activeFrameSubscribers() === 0, glDeadline(20_000));
		console.info(`[idle] time-to-settle (densityDissipation 4): ${(settleMs / 1000).toFixed(2)} s`);
		expect(e.isSettled).toBe(true);
		expect(await rafCount(2000)).toBe(0);

		e.splat(0.5, 0.5, 300, 0, { r: 1, g: 0.5, b: 0.2 });
		expect(e.isSettled).toBe(false);
		expect(activeFrameSubscribers()).toBeGreaterThanOrEqual(1);
		await until(() => activeFrameSubscribers() === 0, glDeadline(20_000));
		expect(e.isSettled).toBe(true);
		const stats = e.settleCheckStats;
		console.info(
			`[idle] check cost: ${(stats.totalMs / stats.checks).toFixed(3)} ms per check, ${(stats.totalMs / stats.checks / 30).toFixed(4)} ms/frame (${stats.checks} checks)`
		);
	}, glDeadline(60_000));

	// The title is the hardware deadline; software GL scales the clamped-clock wait.
	it('default densityDissipation settles within 20 s', async () => {
		engine();
		const settleMs = await until(() => activeFrameSubscribers() === 0, glDeadline(20_000));
		console.info(`[idle] time-to-settle (default config): ${(settleMs / 1000).toFixed(2)} s`);
	}, glDeadline(30_000));

	it('a pointermove on the canvas wakes a settled engine (hover splat)', async () => {
		const canvas = document.createElement('canvas');
		const e = engine({ densityDissipation: 4, pointerInput: true }, true, canvas);
		await until(() => activeFrameSubscribers() === 0, glDeadline(20_000));
		expect(e.isSettled).toBe(true);
		canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', clientX: 40, clientY: 40, bubbles: true }));
		expect(activeFrameSubscribers()).toBeGreaterThanOrEqual(1);
		expect(e.isSettled).toBe(false);
	}, glDeadline(40_000));

	it('explicit pause clears settled; setConfig wakes', async () => {
		const e = engine({ densityDissipation: 4 });
		await until(() => activeFrameSubscribers() === 0, glDeadline(20_000));
		e.setConfig({ curl: 5 });
		expect(activeFrameSubscribers()).toBeGreaterThanOrEqual(1);
		e.pause();
		expect(e.isSettled).toBe(false);
		expect(activeFrameSubscribers()).toBe(0);
	}, glDeadline(40_000));

	it('wake parity: settled+splat vs never-stopped engine, same moment', async () => {
		// Same seed, both live. A settles (loop stopped) while B is kept alive by
		// a zero-strength driver that cannot settle; both then get splat S at the
		// same wall time and are compared 1 s later. Not bit-exact: each runs its
		// own wall-clock dt sequence (variable, clamped), and A's first dt after
		// wake is clamped from a long gap.
		const cfg = {
			densityDissipation: 4, seed: 7,
			// Software GL's long draws give the engines different clamped wall-clock dt.
			// Isolate wake parity there; retain the original live hardware timing gate.
			...(softwareGL ? { simResolution: 16, dyeResolution: 64, initialSplatCount: 0, bloom: false, sunrays: false } : {})
		} satisfies FluidConfig;
		const a = engine(cfg);
		const b = engine({ ...cfg, autoSplatRate: 1e-9 });
		await until(() => a.isSettled, glDeadline(20_000));
		if (softwareGL) for (const e of [a, b]) {
			(e as unknown as { calcDeltaTime(): number }).calcDeltaTime = () => 1 / 60;
		}
		expect(b.isSettled).toBe(false);
		const S = [0.4, 0.5, 200, 20, { r: 0.8, g: 0.3, b: 0.1 }] as const;
		a.splat(...S);
		b.splat(...S);
		await sleep(1000);
		a.pause();
		b.pause();
		const diff = maxAbsDiff(a.readField('dye').data, b.readField('dye').data);
		console.info(`[idle] wake parity max |dye diff| = ${diff.toExponential(3)}`);
		expect(diff).toBeLessThan(0.02);
	}, glDeadline(60_000));
});
