import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import MetaballButton from '../../MetaballButton.svelte';
import {
	DEFAULT_PINCH_GRAVITY,
	METABALL_MATERIALS,
	METABALL_MATERIAL_LIST,
	MetaballPhysics,
	RAYLEIGH_MODES,
	bodyAngle,
	computeDropletMagneticAccel,
	rayleighLambGamma,
	rayleighLambOmega,
	resolvePinchGravity,
	sdRoundRect,
	stepDampedOscillator
} from '../metaball/physics.js';

describe('MetaballPhysics — Rayleigh-Lamb capillary modes & Plateau-Rayleigh pinch-off', () => {
	it('orders Rayleigh-Lamb frequencies and viscous decay rates strictly with mode number', () => {
		const omega0 = 20;
		const zeta = 0.18;
		const omegas = RAYLEIGH_MODES.map((m) => rayleighLambOmega(m, omega0));
		const gammas = RAYLEIGH_MODES.map((m) => rayleighLambGamma(m, omega0, zeta, 1.6));

		expect(omegas[0]).toBeCloseTo(omega0, 12);
		for (let i = 1; i < omegas.length; i++) {
			expect(omegas[i]).toBeGreaterThan(omegas[i - 1]);
			expect(gammas[i]).toBeGreaterThan(gammas[i - 1]);
		}
		// Exact ratio for m = 4: sqrt(4 * 3 * 6 / 8) = sqrt(9) = 3
		expect(omegas[2] / omegas[0]).toBeCloseTo(3, 12);
	});

	it('orders material presets physically from stiff mercury to viscous honey', () => {
		expect(METABALL_MATERIAL_LIST).toEqual(['mercury', 'water', 'jelly', 'honey']);
		expect(METABALL_MATERIALS.mercury.omega0).toBeGreaterThan(METABALL_MATERIALS.water.omega0);
		expect(METABALL_MATERIALS.water.omega0).toBeGreaterThan(METABALL_MATERIALS.jelly.omega0);
		expect(METABALL_MATERIALS.jelly.omega0).toBeGreaterThan(METABALL_MATERIALS.honey.omega0);
		expect(METABALL_MATERIALS.honey.zeta).toBeGreaterThan(METABALL_MATERIALS.water.zeta);
		expect(METABALL_MATERIALS.water.zeta).toBeGreaterThan(METABALL_MATERIALS.jelly.zeta);
	});

	it('steps underdamped, critically damped, and overdamped oscillators stably', () => {
		for (const [omega, gamma] of [
			[20, 2], // underdamped
			[20, 20], // critically damped
			[10, 18] // overdamped (honey)
		] as const) {
			let x = 1;
			let v = 0;
			for (let i = 0; i < 600; i++) {
				[x, v] = stepDampedOscillator(x, v, omega, gamma, 1 / 60);
				expect(Number.isFinite(x)).toBe(true);
				expect(Number.isFinite(v)).toBe(true);
			}
			expect(Math.abs(x)).toBeLessThan(1e-3);
			expect(Math.abs(v)).toBeLessThan(1e-2);
		}
	});

	it('launches directionally asymmetric travelling waves for left vs right edge clicks', () => {
		const left = new MetaballPhysics();
		const right = new MetaballPhysics();
		left.configure({ material: 'water' }, 70, 24);
		right.configure({ material: 'water' }, 70, 24);

		left.impulse(-60, 0, 1.0);
		right.impulse(60, 0, 1.0);
		left.step(1 / 60);
		right.step(1 / 60);

		const sLeft = left.snapshot();
		const sRight = right.snapshot();

		// Even mode (m = 2) is symmetric under 180° flip; odd mode (m = 3) flips sign.
		expect(sLeft.modesA[0]).toBeCloseTo(sRight.modesA[0], 4);
		expect(sLeft.modesA[1]).toBeCloseTo(-sRight.modesA[1], 4);
		expect(Math.abs(sLeft.modesA[1])).toBeGreaterThan(0.01);

		// Centroid recoil kicks away from the tapped edge (opposite signs).
		expect(sLeft.centroidX).toBeGreaterThan(0);
		expect(sRight.centroidX).toBeLessThan(0);
		expect(sLeft.centroidX).toBeCloseTo(-sRight.centroidX, 4);

		// Area conservation offset is negative during mode oscillation.
		expect(sLeft.areaOffset).toBeLessThan(0);
	});

	it('stretches a liquid tether in attract mode and snaps cleanly via Plateau-Rayleigh pinch-off', () => {
		const p = new MetaballPhysics();
		p.configure({ material: 'mercury', cursorMode: 'attract', pinchOff: true, bleed: 44 }, 64, 22);

		// Approach and attach near right rim.
		p.setPointer(70, 0);
		for (let i = 0; i < 6; i++) p.step(1 / 60);
		const attached = p.snapshot();
		expect(attached.satellites[0].radius).toBeGreaterThan(2);
		expect(attached.satellites[0].blendK).toBeGreaterThan(1);
		expect(attached.pinchCount).toBe(0);

		// Pull past breakup distance to trigger Plateau-Rayleigh neck snap.
		p.setPointer(112, 0);
		p.step(1 / 60);
		const ev = p.consumePinchOff();
		expect(ev).not.toBeNull();
		expect(ev?.count).toBe(1);

		const spawns = p.consumeDropletSpawns();
		// Deliberate pinch-off spawns the primary bead plus 1-2 Plateau-Rayleigh neck satellites.
		expect(spawns.some((d) => d.kind === 'bead')).toBe(true);
		expect(spawns.some((d) => d.kind === 'satellite')).toBe(true);

		const snapped = p.snapshot();
		expect(snapped.pinchCount).toBe(1);
		// Temporary button mass-loss shrinks areaOffset right after pinch-off, then re-inflates smoothly.
		expect(snapped.massDeficit).toBeGreaterThan(0.01);
		// Tether bridge snapped immediately to zero.
		expect(snapped.satellites[0].blendK).toBe(0);
		// Detached satellite droplet bead spawned cleanly with blendK = 0 (no re-bridge).
		expect(snapped.satellites[1].radius).toBeGreaterThan(2);
		expect(snapped.satellites[1].blendK).toBe(0);
		// Recoil injected energy into the Rayleigh-Lamb modes.
		const modeMag = Math.hypot(snapped.modesA[0], snapped.modesA[1], snapped.modesB[0], snapped.modesB[1]);
		expect(modeMag).toBeGreaterThan(0.01);

		// Immediately begins losing mass on the very next step and evaporates smoothly over time.
		const massAtSnap = snapped.beadMass;
		expect(massAtSnap).toBeLessThan(1);
		expect(massAtSnap).toBeGreaterThan(0.95);
		p.step(1 / 60);
		expect(p.snapshot().beadMass).toBeLessThan(massAtSnap);

		// Stepping through the full lifetime dissolves pinched beads & re-inflates massDeficit to zero.
		for (let i = 0; i < 140; i++) p.step(1 / 60);
		expect(p.snapshot().satellites[1].radius).toBe(0);
		expect(p.snapshot().massDeficit).toBe(0);
		expect(p.hasActiveBead).toBe(false);
	});

	it('skips big pinch-off on high-speed slashes and sheds material-aware rim splatter instead', () => {
		// 1. Water: fast rim slash (> 1200 px/s) sheds fine micro-splatter droplets without triggering big bead pinch-off.
		const water = new MetaballPhysics();
		water.configure({ material: 'water', cursorMode: 'attract', pinchOff: true, splatter: true, bleed: 56 }, 28, 28);
		water.setPointer(-18, 0, 0);
		water.step(1 / 120);
		water.setPointer(12, 4, 8.33);
		water.step(1 / 120);
		water.setPointer(46, 10, 16.66); // ~4080 px/s slash exiting the rim
		water.step(1 / 120);

		expect(water.consumePinchOff()).toBeNull();
		const waterSpawns = water.consumeDropletSpawns();
		expect(waterSpawns.length).toBeGreaterThanOrEqual(2);
		expect(waterSpawns.every((d) => d.kind === 'splatter')).toBe(true);
		expect(waterSpawns.every((d) => d.radius < 5)).toBe(true);
		expect(water.snapshot().pinchCount).toBe(0);
		expect(water.snapshot().splatterCount).toBe(waterSpawns.length);

		// 2. Jelly: elastic cohesive gel refuses to atomize into splatter and wobbles instead.
		const jelly = new MetaballPhysics();
		jelly.configure({ material: 'jelly', cursorMode: 'attract', pinchOff: true, splatter: true, bleed: 56 }, 28, 28);
		jelly.setPointer(-18, 0, 0);
		jelly.step(1 / 120);
		jelly.setPointer(12, 4, 8.33);
		jelly.step(1 / 120);
		jelly.setPointer(46, 10, 16.66);
		jelly.step(1 / 120);

		expect(jelly.consumePinchOff()).toBeNull();
		expect(jelly.consumeDropletSpawns()).toHaveLength(0);
		const jellySnap = jelly.snapshot();
		expect(jellySnap.splatterCount).toBe(0);
		expect(Math.hypot(jellySnap.modesA[0], jellySnap.modesB[0], jellySnap.modesA[1], jellySnap.modesB[1])).toBeGreaterThan(
			0.01
		);

		// 3. splatter: false suppresses splatter on fast swipes while still blocking accidental big pinch-off.
		const noSplatter = new MetaballPhysics();
		noSplatter.configure(
			{ material: 'water', cursorMode: 'attract', pinchOff: true, splatter: false, bleed: 56 },
			28,
			28
		);
		noSplatter.setPointer(-18, 0, 0);
		noSplatter.step(1 / 120);
		noSplatter.setPointer(12, 4, 8.33);
		noSplatter.step(1 / 120);
		noSplatter.setPointer(46, 10, 16.66);
		noSplatter.step(1 / 120);

		expect(noSplatter.consumePinchOff()).toBeNull();
		expect(noSplatter.consumeDropletSpawns()).toHaveLength(0);
		expect(noSplatter.snapshot().pinchCount).toBe(0);
		expect(noSplatter.snapshot().splatterCount).toBe(0);
	});

	it('attracts the pinched droplet strongly only at close range and yields rapidly to gravity', () => {
		expect(resolvePinchGravity(false)).toEqual({ gx: 0, gy: 0 });
		expect(resolvePinchGravity(true)).toEqual({ gx: 0, gy: -DEFAULT_PINCH_GRAVITY });
		expect(resolvePinchGravity(1.5)).toEqual({ gx: 0, gy: -DEFAULT_PINCH_GRAVITY * 1.5 });
		expect(resolvePinchGravity({ x: 100, y: 300 })).toEqual({ gx: 100, gy: -300 });

		// Close range (35px): magnetic pull overcomes gravity; mid/far range drops off smoothly so gravity dominates.
		const closeMag = computeDropletMagneticAccel(0, 35, 1).ay;
		const midMag = computeDropletMagneticAccel(0, 90, 1).ay;
		const farMag = computeDropletMagneticAccel(0, 160, 1).ay;
		expect(closeMag).toBeGreaterThan(DEFAULT_PINCH_GRAVITY);
		expect(midMag).toBeLessThan(DEFAULT_PINCH_GRAVITY * 0.25);
		expect(farMag).toBeGreaterThan(0); // smooth non-zero tail, never a hard cutoff
		expect(farMag).toBeLessThan(DEFAULT_PINCH_GRAVITY * 0.05);

		// 1. Close-range magnetic attraction with momentum (zero gravity).
		const zeroG = new MetaballPhysics();
		zeroG.configure({ material: 'water', cursorMode: 'attract', pinchOff: true, gravity: false, bleed: 128 }, 64, 22);
		zeroG.setPointer(70, 0);
		for (let i = 0; i < 6; i++) zeroG.step(1 / 60);
		zeroG.setPointer(115, 0);
		zeroG.step(1 / 60);
		expect(zeroG.consumePinchOff()).not.toBeNull();

		const start = zeroG.snapshot().satellites[1];
		// Place cursor close (+28px above bead): bead accelerates upward with momentum (does not teleport).
		zeroG.setPointer(start.x, start.y + 28);
		zeroG.step(1 / 60);
		const afterOne = zeroG.snapshot().satellites[1];
		expect(afterOne.y).toBeLessThan(start.y + 12);
		for (let i = 0; i < 16; i++) zeroG.step(1 / 60);
		const afterMany = zeroG.snapshot().satellites[1];
		expect(afterMany.y).toBeGreaterThan(start.y + 8);

		// 2. Gravity overwhelmingly drops the pinched droplet downward when cursor is away (e.g. 90px above).
		const withG = new MetaballPhysics();
		withG.configure({ material: 'water', cursorMode: 'attract', pinchOff: true, gravity: true, bleed: 128 }, 64, 22);
		withG.setPointer(70, 0);
		for (let i = 0; i < 6; i++) withG.step(1 / 60);
		withG.setPointer(115, 0);
		withG.step(1 / 60);
		expect(withG.consumePinchOff()).not.toBeNull();

		const gStart = withG.snapshot().satellites[1];
		withG.setPointer(gStart.x, gStart.y + 90);
		for (let i = 0; i < 30; i++) withG.step(1 / 60);
		const withGPos = withG.snapshot().satellites[1];
		// Falls rapidly downward (negative GL y) despite cursor sitting 90px above.
		expect(withGPos.y).toBeLessThan(gStart.y - 300);
		// Smoothed aerodynamic velocity is populated for teardrop orientation.
		expect(Math.hypot(withG.snapshot().beadVelX, withG.snapshot().beadVelY)).toBeGreaterThan(800);
	});

	it('never creates an extraneous detached ball when pinchOff is disabled', () => {
		const p = new MetaballPhysics();
		p.configure({ material: 'jelly', cursorMode: 'attract', pinchOff: false, bleed: 56 }, 64, 22);

		// Sweep cursor progressively outward across and past the breakup distance.
		for (const x of [70, 82, 94, 102, 118, 140]) {
			p.setPointer(x, 0);
			for (let i = 0; i < 8; i++) p.step(1 / 60);
			const snap = p.snapshot();
			expect(snap.pinchCount).toBe(0);
			expect(snap.satellites[1].radius).toBe(0);
			const sat = snap.satellites[0];
			if (sat.radius > 0.5) {
				// Exact sminCubic connectivity invariant: surface gap must stay below blendK / 3
				// while actively stretched, and retract back inside the body once released.
				const dOut = sdRoundRect(sat.x, sat.y, 64, 22, 22);
				if (dOut > sat.radius) {
					expect(dOut - sat.radius).toBeLessThan(sat.blendK / 3 + 0.5);
				}
			}
		}
	});

	it('indents the boundary in repel mode with negative blendK and positive area compensation', () => {
		const p = new MetaballPhysics();
		p.configure({ material: 'water', cursorMode: 'repel', bleed: 44 }, 64, 22);

		p.setPointer(62, 0);
		for (let i = 0; i < 12; i++) p.step(1 / 60);
		const snap = p.snapshot();

		expect(snap.satellites[0].radius).toBeGreaterThan(4);
		expect(snap.satellites[0].blendK).toBeLessThan(-1);
		// Centroid pushed away from pointer on the right -> negative centroidX.
		expect(snap.centroidX).toBeLessThan(0);
		// Area conservation swells the rest of the perimeter slightly when indented.
		expect(snap.areaOffset).toBeGreaterThan(0);
	});

	it('clamps label inertia strictly and settles to zero energy after release', () => {
		const p = new MetaballPhysics();
		p.configure({ material: 'jelly', bleed: 44 }, 64, 22);

		p.impulse(64, 18, 2.5);
		for (let i = 0; i < 30; i++) {
			p.step(1 / 60);
			const { label } = p.snapshot();
			expect(Math.abs(label.tx)).toBeLessThanOrEqual(3.501);
			expect(Math.abs(label.ty)).toBeLessThanOrEqual(3.501);
			expect(label.sx).toBeGreaterThanOrEqual(0.975);
			expect(label.sx).toBeLessThanOrEqual(1.025);
		}

		// Run until settled (jelly has low damping so allow a few seconds of sim time).
		for (let i = 0; i < 480; i++) p.step(1 / 60);
		expect(p.isSettled).toBe(true);
		const rest = p.snapshot();
		expect(rest.label).toEqual({ tx: 0, ty: 0, sx: 1, sy: 1 });
	});

	it('holds still under reducedMotion and computes exact geometry helpers', () => {
		const p = new MetaballPhysics();
		p.configure({ material: 'water', reducedMotion: true }, 64, 22);
		p.impulse(50, 0, 2);
		p.setPointer(70, 0);
		p.step(1 / 60);

		expect(p.isSettled).toBe(true);
		const snap = p.snapshot();
		expect(snap.modesA).toEqual([0, 0, 0, 0]);
		expect(snap.satellites[0].radius).toBe(0);
		expect(snap.label).toEqual({ tx: 0, ty: 0, sx: 1, sy: 1 });

		// Geometry helpers sanity
		expect(sdRoundRect(0, 0, 50, 20, 20)).toBe(-20);
		expect(sdRoundRect(50, 0, 50, 20, 20)).toBeCloseTo(0, 6);
		expect(bodyAngle(10, 0, 50, 20)).toBeCloseTo(0, 6);
		expect(bodyAngle(0, 10, 50, 20)).toBeCloseTo(Math.PI / 2, 6);
	});
});

describe('MetaballButton SSR', () => {
	it('server-renders native button and anchor variants without touching browser globals', () => {
		const btn = render(MetaballButton, {
			props: { look: 'glass', material: 'mercury', cursorMode: 'attract' }
		});
		expect(btn.body).toContain('<button');
		expect(btn.body).toContain('metaball-button');
		expect(btn.body).toContain('aria-hidden="true"');

		const link = render(MetaballButton, {
			props: { href: '/docs', look: 'gel', shape: 'squircle' }
		});
		expect(link.body).toContain('<a');
		expect(link.body).toContain('href="/docs"');
		expect(link.body).toContain('metaball-look-gel');
	});
});
