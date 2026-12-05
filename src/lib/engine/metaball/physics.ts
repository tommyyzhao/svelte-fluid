/*
 * svelte-fluid — Metaball droplet physics (Rayleigh-Lamb capillary modes +
 * Plateau-Rayleigh neck pinch-off).
 *
 * Pure TypeScript, zero DOM/WebGL/Svelte dependencies. All internal spatial
 * coordinates are centered at the button's rest center in CSS px with y UP
 * (matching GL). MetaballEngine flips DOM y once at the boundary.
 */
import type {
	MetaballConfig,
	MetaballCursorMode,
	MetaballLabelTransform,
	MetaballMaterial,
	MetaballShape,
	Vec2
} from '../engine-types.js';

export interface MetaballMaterialSpec {
	readonly label: string;
	readonly summary: string;
	/** Base angular frequency (rad/s) for the quadrupole mode m = 2. */
	readonly omega0: number;
	/** Base viscous damping ratio at m = 2. */
	readonly zeta: number;
	/** Viscous decay scaling exponent with mode number: gamma_m ~ (m / 2)^modeDecayPow. */
	readonly modeDecayPow: number;
	/** Centroid restoring angular frequency (rad/s). */
	readonly centroidOmega: number;
	/** Centroid spring damping ratio. */
	readonly centroidZeta: number;
	/** Max attraction tether stretch scale (fraction of minor half-axis R). */
	readonly pullStrength: number;
	/** Smooth-min blend radius k (fraction of R). */
	readonly pullRadius: number;
	/** Repulsion dent depth scale (fraction of R). */
	readonly repelStrength: number;
	/** Breakup distance outside rest boundary (multiple of R) for neck pinch-off. */
	readonly pinchThreshold: number;
	/** Capillary recoil multiplier injected into Rayleigh-Lamb modes on snap-back. */
	readonly recoilGain: number;
	/** Virtual cursor satellite radius (fraction of R). */
	readonly satelliteSize: number;
	/** Safety clamp on per-mode dimensionless amplitude so the SDF never folds. */
	readonly maxAmp: number;
}

export const METABALL_MATERIALS: Record<MetaballMaterial, MetaballMaterialSpec> = {
	mercury: {
		label: 'Mercury',
		summary: 'High surface tension, fast crisp capillary ringing, and a clean snap-off recoil.',
		omega0: 25,
		zeta: 0.14,
		modeDecayPow: 1.5,
		centroidOmega: 22,
		centroidZeta: 0.36,
		pullStrength: 0.72,
		pullRadius: 0.5,
		repelStrength: 0.54,
		pinchThreshold: 1.45,
		recoilGain: 1.25,
		satelliteSize: 0.34,
		maxAmp: 0.22
	},
	water: {
		label: 'Water',
		summary: 'Responsive travelling ripples, supple cursor meniscus, and lively surface tension.',
		omega0: 19,
		zeta: 0.18,
		modeDecayPow: 1.6,
		centroidOmega: 17,
		centroidZeta: 0.42,
		pullStrength: 0.84,
		pullRadius: 0.58,
		repelStrength: 0.58,
		pinchThreshold: 1.65,
		recoilGain: 1.08,
		satelliteSize: 0.38,
		maxAmp: 0.25
	},
	jelly: {
		label: 'Jelly',
		summary: 'Elastic low-frequency wobble with generous stretch and bouncy recoil.',
		omega0: 13.5,
		zeta: 0.095,
		modeDecayPow: 1.35,
		centroidOmega: 12.5,
		centroidZeta: 0.24,
		pullStrength: 0.92,
		pullRadius: 0.66,
		repelStrength: 0.64,
		pinchThreshold: 1.9,
		recoilGain: 1.42,
		satelliteSize: 0.42,
		maxAmp: 0.27
	},
	honey: {
		label: 'Honey',
		summary: 'Thick viscous oozing, long sticky bridge, and syrupy overdamped settling.',
		omega0: 9,
		zeta: 0.72,
		modeDecayPow: 1.65,
		centroidOmega: 8.5,
		centroidZeta: 0.84,
		pullStrength: 0.96,
		pullRadius: 0.74,
		repelStrength: 0.46,
		pinchThreshold: 2.1,
		recoilGain: 0.7,
		satelliteSize: 0.36,
		maxAmp: 0.21
	}
};

export const METABALL_MATERIAL_LIST: readonly MetaballMaterial[] = ['mercury', 'water', 'jelly', 'honey'];
export const METABALL_LOOK_LIST = ['glass', 'mercury', 'gel', 'fluid'] as const;
export const METABALL_CURSOR_MODE_LIST: readonly MetaballCursorMode[] = ['attract', 'repel'];
export const METABALL_SHAPE_LIST: readonly MetaballShape[] = ['pill', 'circle', 'squircle', 'rounded'];

/** Harmonic mode numbers evaluated around the droplet boundary. */
export const RAYLEIGH_MODES = [2, 3, 4, 5] as const;

/**
 * Rayleigh-Lamb capillary dispersion angular frequency for mode m >= 2:
 *   omega_m = omega_0 * sqrt(m * (m - 1) * (m + 2) / 8)
 * Normalized so m = 2 yields omega_0.
 */
export function rayleighLambOmega(m: number, omega0: number): number {
	return omega0 * Math.sqrt((m * (m - 1) * (m + 2)) / 8);
}

/**
 * Viscous capillary decay rate gamma_m for mode m >= 2. Higher modes decay
 * strictly faster than lower modes so localized impacts disperse into smooth
 * quadrupole ringing as they settle.
 */
export function rayleighLambGamma(m: number, omega0: number, zeta: number, decayPow = 1.6): number {
	return zeta * omega0 * Math.pow(m / 2, decayPow);
}

/** Exact signed distance to a centered rounded rectangle (negative inside). */
export function sdRoundRect(px: number, py: number, halfW: number, halfH: number, radius: number): number {
	const r = Math.min(Math.max(0, radius), Math.min(halfW, halfH));
	const qx = Math.abs(px) - halfW + r;
	const qy = Math.abs(py) - halfH + r;
	const ox = Math.max(qx, 0);
	const oy = Math.max(qy, 0);
	return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Resolve corner radius (CSS px) from shape and button half-extents. */
export function resolveShapeRadius(shape: MetaballShape, halfW: number, halfH: number, explicitRadius?: number): number {
	const minHalf = Math.min(halfW, halfH);
	if (explicitRadius !== undefined && Number.isFinite(explicitRadius) && explicitRadius >= 0) {
		return Math.min(explicitRadius, minHalf);
	}
	switch (shape) {
		case 'pill':
		case 'circle':
			return minHalf;
		case 'squircle':
			return Math.min(18, minHalf * 0.72);
		case 'rounded':
			return Math.min(10, minHalf * 0.48);
	}
}

/**
 * Aspect-normalized polar angle around a pill or rounded box so modes m = 2..5
 * distribute evenly around the full perimeter rather than crowding on the caps.
 * Exact mirror of the angle evaluated in `shaders.ts`.
 */
export function bodyAngle(px: number, py: number, halfW: number, halfH: number): number {
	const ax = px * (halfH / Math.max(halfW, 1));
	return Math.atan2(py, ax);
}

/** Smooth cubic Hermite step. */
function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
	return t * t * (3 - 2 * t);
}

function clamp(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Exact closed-form step for a 1D damped harmonic oscillator:
 *   x'' + 2 * gamma * x' + omega^2 * x = 0
 * Unconditionally stable for any dt, stiffness, or damping ratio (underdamped,
 * critically damped, or overdamped).
 */
export function stepDampedOscillator(
	x: number,
	v: number,
	omega: number,
	gamma: number,
	dt: number
): [number, number] {
	if (dt <= 0 || omega <= 0) return [x, v];
	const w2 = omega * omega;
	const g2 = gamma * gamma;
	const disc = w2 - g2;

	if (disc > 1e-6) {
		// Underdamped
		const wd = Math.sqrt(disc);
		const decay = Math.exp(-gamma * dt);
		const c = Math.cos(wd * dt);
		const s = Math.sin(wd * dt);
		const A = x;
		const B = (v + gamma * x) / wd;
		const nx = decay * (A * c + B * s);
		const nv = decay * ((B * wd - A * gamma) * c - (A * wd + B * gamma) * s);
		return [nx, nv];
	}

	if (disc < -1e-6) {
		// Overdamped
		const beta = Math.sqrt(-disc);
		const r1 = -gamma + beta;
		const r2 = -gamma - beta;
		const c1 = (v - r2 * x) / (2 * beta);
		const c2 = (r1 * x - v) / (2 * beta);
		const e1 = Math.exp(r1 * dt);
		const e2 = Math.exp(r2 * dt);
		return [c1 * e1 + c2 * e2, c1 * r1 * e1 + c2 * r2 * e2];
	}

	// Critically damped
	const decay = Math.exp(-gamma * dt);
	const B = v + gamma * x;
	const nx = decay * (x + B * dt);
	const nv = decay * (v - gamma * B * dt);
	return [nx, nv];
}

/** Packed primitive slot for the shader's smooth-min / smooth-max field union. */
export interface MetaballSatelliteUniform {
	/** Position relative to button rest center (CSS px, y UP). */
	x: number;
	y: number;
	/** Radius (CSS px). <= 0 disables this primitive. */
	radius: number;
	/** Smooth blend radius k (CSS px). Positive = smin union, negative = smax repel dent. */
	blendK: number;
}

export interface MetaballPhysicsSnapshot {
	/** Cosine amplitudes a_m for m = 2, 3, 4, 5. */
	readonly modesA: readonly [number, number, number, number];
	/** Sine amplitudes b_m for m = 2, 3, 4, 5. */
	readonly modesB: readonly [number, number, number, number];
	/** Centroid displacement in CSS px (x right, y UP). */
	readonly centroidX: number;
	readonly centroidY: number;
	/** Area-conserving radial correction in CSS px. */
	readonly areaOffset: number;
	/** Field satellites (slot 0: cursor tether/repel; slot 1: pinched bead; slots 2-3: reserved for group bridges). */
	readonly satellites: readonly [
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform
	];
	/** Clamped DOM label transform (x right, y DOWN). */
	readonly label: MetaballLabelTransform;
	/** Current normalized tether stretch (0..1+). */
	readonly stretch: number;
	/** Current pointer hover intensity (0..1) for specular sheen tracking. */
	readonly hoverWeight: number;
	/** Pointer position relative to button center (CSS px, y UP). */
	readonly pointerX: number;
	readonly pointerY: number;
	/** Total number of Plateau-Rayleigh pinch-offs triggered. */
	readonly pinchCount: number;
	/** Remaining normalized mass (0..1) of the pinched-off satellite droplet. */
	readonly beadMass: number;
	/** Smoothed velocity of the pinched-off droplet (CSS px/s, y UP) for aerodynamic teardrop alignment. */
	readonly beadVelX: number;
	readonly beadVelY: number;
	/** True when all motion has settled below visual threshold. */
	readonly settled: boolean;
}

export interface PinchOffEvent {
	angle: number;
	count: number;
	/** Spawn offset relative to button rest center (CSS px, y UP). */
	x: number;
	y: number;
	/** Initial velocity (CSS px/s, y UP). */
	vx: number;
	vy: number;
	/** Initial radius (CSS px). */
	radius: number;
}

/** Default downward gravitational acceleration for pinched droplets (CSS px/s²). */
export const DEFAULT_PINCH_GRAVITY = 980;

/**
 * Short-range dipole-like magnetic attraction for a pinched-off droplet toward
 * the cursor (CSS px/s²). Strong enough to catch/cradle a droplet within ~35 px,
 * dropping off smoothly as 1 / (1 + (d / r0)^3.2) so gravity overwhelmingly
 * dominates once the cursor pulls away — with no hard cutoff boundary.
 */
export function computeDropletMagneticAccel(
	dx: number,
	dy: number,
	pull: number
): { ax: number; ay: number } {
	const dist = Math.hypot(dx, dy);
	if (dist <= 1e-3 || pull <= 0) return { ax: 0, ay: 0 };
	const magSoft = 14;
	const magFalloff = 36;
	const magStrength = 1450 * clamp(0.45 + 0.55 * pull, 0.25, 1.8);
	const accelMag = magStrength / (1 + Math.pow(dist / magFalloff, 3.2));
	const pullFactor = dist / Math.hypot(dist, magSoft);
	return {
		ax: (dx / dist) * accelMag * pullFactor,
		ay: (dy / dist) * accelMag * pullFactor
	};
}

/** Resolve user gravity setting into GL-space acceleration (x right, y UP, CSS px/s²). */
export function resolvePinchGravity(gravity: boolean | number | Vec2 | undefined): { gx: number; gy: number } {
	if (!gravity) return { gx: 0, gy: 0 };
	if (gravity === true) return { gx: 0, gy: -DEFAULT_PINCH_GRAVITY };
	if (typeof gravity === 'number') {
		return Number.isFinite(gravity) ? { gx: 0, gy: -DEFAULT_PINCH_GRAVITY * gravity } : { gx: 0, gy: 0 };
	}
	const gx = Number.isFinite(gravity.x) ? gravity.x : 0;
	const gy = Number.isFinite(gravity.y) ? -gravity.y : 0;
	return { gx, gy };
}

const MODE_IMPULSE_WEIGHTS = [1.0, 0.72, 0.46, 0.28] as const;
const MAX_LABEL_SHIFT_PX = 3.5;
const MAX_LABEL_SQUASH = 0.024;
const SETTLED_ENERGY = 2.5e-5;
/** Seconds for a pinched-off droplet to gradually evaporate from mass 1 -> 0. */
const BEAD_LIFETIME = 2.0;

export class MetaballPhysics {
	private material: MetaballMaterial = 'water';
	private cursorMode: MetaballCursorMode = 'attract';
	private shape: MetaballShape = 'pill';
	private pinchOff = true;
	private gravityX = 0;
	private gravityY = 0;
	private stiffness = 1;
	private damping = 1;
	private pull = 1;
	private reducedMotion = false;

	private halfW = 72;
	private halfH = 24;
	private radius = 24;
	private bleed = 128;

	// Rayleigh-Lamb harmonic modes m = 2, 3, 4, 5
	private a: [number, number, number, number] = [0, 0, 0, 0];
	private b: [number, number, number, number] = [0, 0, 0, 0];
	private va: [number, number, number, number] = [0, 0, 0, 0];
	private vb: [number, number, number, number] = [0, 0, 0, 0];

	// Centroid inertia spring (CSS px, y UP)
	private cx = 0;
	private cy = 0;
	private vcx = 0;
	private vcy = 0;

	// Pointer state (CSS px relative to rest center, y UP)
	private pointerActive = false;
	private pointerX = 0;
	private pointerY = 0;
	private prevPointerX = 0;
	private prevPointerY = 0;
	private ptrVx = 0;
	private ptrVy = 0;
	private hasPrevPointer = false;
	private hoverWeight = 0;

	// Cursor tether / repel smoothed state
	private tetherState: 'idle' | 'attached' | 'pinched' = 'idle';
	private satX = 0;
	private satY = 0;
	private satRadius = 0;
	private satBlendK = 0;
	private stretch = 0;
	private repelWeight = 0;

	// Pinched-off satellite bead (magnetic attraction + momentum + gradual mass loss + gravity)
	private beadX = 0;
	private beadY = 0;
	private beadVx = 0;
	private beadVy = 0;
	private beadAeroVx = 0;
	private beadAeroVy = 0;
	private beadBaseRadius = 0;
	private beadMass = 0;
	private externalBeadPortal = false;
	private pinchCount = 0;
	private lastPinchEvent: PinchOffEvent | null = null;

	// Reusable snapshot buffers
	private areaOffset = 0;
	private settled = true;

	configure(config: Partial<MetaballConfig>, halfW?: number, halfH?: number): void {
		if (config.material !== undefined && config.material in METABALL_MATERIALS) {
			this.material = config.material;
		}
		if (config.cursorMode === 'attract' || config.cursorMode === 'repel') {
			if (config.cursorMode !== this.cursorMode) {
				this.tetherState = 'idle';
				this.stretch = 0;
				this.repelWeight = 0;
			}
			this.cursorMode = config.cursorMode;
		}
		if (config.shape !== undefined) this.shape = config.shape;
		if (config.pinchOff !== undefined) this.pinchOff = Boolean(config.pinchOff);
		if (config.gravity !== undefined) {
			const g = resolvePinchGravity(config.gravity);
			this.gravityX = g.gx;
			this.gravityY = g.gy;
		}
		if (config.stiffness !== undefined && Number.isFinite(config.stiffness)) {
			this.stiffness = clamp(config.stiffness, 0.3, 2.5);
		}
		if (config.damping !== undefined && Number.isFinite(config.damping)) {
			this.damping = clamp(config.damping, 0.25, 3.0);
		}
		if (config.pull !== undefined && Number.isFinite(config.pull)) {
			this.pull = clamp(config.pull, 0, 2.0);
		}
		if (config.bleed !== undefined && Number.isFinite(config.bleed)) {
			this.bleed = Math.max(8, config.bleed);
		}
		if (halfW !== undefined && halfW > 0) this.halfW = halfW;
		if (halfH !== undefined && halfH > 0) this.halfH = halfH;
		this.radius = resolveShapeRadius(this.shape, this.halfW, this.halfH, config.radius);

		if (config.reducedMotion !== undefined) {
			this.reducedMotion = Boolean(config.reducedMotion);
			if (this.reducedMotion) this.resetStill();
		}
	}

	/** Immediately settle all dynamic motion (used for reduced motion and clean resets). */
	resetStill(): void {
		for (let i = 0; i < 4; i++) {
			this.a[i] = 0;
			this.b[i] = 0;
			this.va[i] = 0;
			this.vb[i] = 0;
		}
		this.cx = 0;
		this.cy = 0;
		this.vcx = 0;
		this.vcy = 0;
		this.satRadius = 0;
		this.satBlendK = 0;
		this.stretch = 0;
		this.repelWeight = 0;
		this.beadMass = 0;
		this.beadBaseRadius = 0;
		this.beadVx = 0;
		this.beadVy = 0;
		this.beadAeroVx = 0;
		this.beadAeroVy = 0;
		this.ptrVx = 0;
		this.ptrVy = 0;
		this.tetherState = 'idle';
		this.areaOffset = 0;
		this.settled = true;
	}

	/**
	 * Inject a contact-point capillary impulse at `(px, py)` (CSS px relative to
	 * button rest center, y UP). Off-center hits launch a directional travelling
	 * wave across modes m = 2..5; dead-center hits excite symmetric breathing.
	 */
	impulse(px: number, py: number, strength = 1): void {
		if (this.reducedMotion || !Number.isFinite(px) || !Number.isFinite(py)) return;
		const s = clamp(Number.isFinite(strength) ? strength : 1, 0.15, 2.5);
		const spec = METABALL_MATERIALS[this.material];
		const omega0 = spec.omega0 * this.stiffness;
		const radialFrac = Math.min(1, Math.hypot(px / Math.max(this.halfW, 1), py / Math.max(this.halfH, 1)));

		if (radialFrac <= 0.14) {
			// Center press (e.g. keyboard Enter/Space): symmetric quadrupole + octupole resonance.
			this.va[0] += 0.16 * s * omega0;
			this.va[2] -= 0.06 * s * omega0;
		} else {
			const theta = bodyAngle(px, py, this.halfW, this.halfH);
			// Negative radial velocity at theta dents the contact point inward, then
			// rebounds as two opposite travelling crests around the perimeter.
			const baseVel = -0.17 * s * omega0 * (0.55 + 0.45 * radialFrac);
			for (let i = 0; i < 4; i++) {
				const m = RAYLEIGH_MODES[i];
				const w = MODE_IMPULSE_WEIGHTS[i];
				this.va[i] += baseVel * w * Math.cos(m * theta);
				this.vb[i] += baseVel * w * Math.sin(m * theta);
			}
			// Tactile mass recoil away from the tapped edge.
			const dist = Math.hypot(px, py) || 1;
			const R = Math.min(this.halfW, this.halfH);
			const kick = -0.26 * R * s * spec.centroidOmega * 0.35;
			this.vcx += (px / dist) * kick;
			this.vcy += (py / dist) * kick;
		}
		this.settled = false;
	}

	/** Update pointer coordinates (CSS px relative to rest center, y UP). */
	setPointer(px: number, py: number): void {
		if (!Number.isFinite(px) || !Number.isFinite(py)) return;
		if (this.pointerActive && this.hasPrevPointer && !this.reducedMotion) {
			const dx = px - this.prevPointerX;
			const dy = py - this.prevPointerY;
			// Smooth pointer velocity estimate (assumes ~60 Hz move events) so pinched droplets inherit flick momentum.
			this.ptrVx = clamp(this.ptrVx * 0.55 + dx * 27, -560, 560);
			this.ptrVy = clamp(this.ptrVy * 0.55 + dy * 27, -560, 560);
			const speed = Math.hypot(dx, dy);
			if (speed > 0.5) {
				const dRest = sdRoundRect(px, py, this.halfW, this.halfH, this.radius);
				const R = Math.min(this.halfW, this.halfH);
				if (dRest < R * 0.9) {
					// Subtle wake ripple as the pointer sweeps across the meniscus.
					const spec = METABALL_MATERIALS[this.material];
					const wake = clamp(speed / Math.max(R, 12), 0, 1.2) * 0.028 * spec.omega0 * this.stiffness * this.pull;
					const theta = bodyAngle(px, py, this.halfW, this.halfH);
					const sign = this.cursorMode === 'repel' ? -1 : 1;
					this.va[0] += sign * wake * Math.cos(2 * theta);
					this.vb[0] += sign * wake * Math.sin(2 * theta);
					this.va[1] += sign * wake * 0.65 * Math.cos(3 * theta);
					this.vb[1] += sign * wake * 0.65 * Math.sin(3 * theta);
				}
			}
		}
		this.prevPointerX = this.pointerX;
		this.prevPointerY = this.pointerY;
		this.hasPrevPointer = this.pointerActive;
		this.pointerX = px;
		this.pointerY = py;
		this.pointerActive = true;
		this.settled = false;
	}

	/**
	 * When `true`, pinched-off droplets are handed off to the shared floating
	 * viewport overlay (`escapeBounds`) instead of being rendered in local slot 1.
	 */
	setExternalBeadPortal(enabled: boolean): void {
		this.externalBeadPortal = enabled;
		if (enabled && this.beadMass > 0) {
			this.beadMass = 0;
			this.beadBaseRadius = 0;
		}
	}

	/** Signal pointer leaving the interaction zone; releases any stretched tether with recoil. */
	leavePointer(): void {
		if (this.pointerActive && this.tetherState === 'attached' && this.stretch > 0.18 && !this.reducedMotion) {
			this.injectSnapRecoil(this.pointerX, this.pointerY, this.stretch * 0.72, false);
		}
		this.pointerActive = false;
		this.hasPrevPointer = false;
		this.tetherState = 'idle';
		this.stretch = 0;
		this.settled = false;
	}

	/** Consume any pinch-off event generated during the most recent step(). */
	consumePinchOff(): PinchOffEvent | null {
		const ev = this.lastPinchEvent;
		this.lastPinchEvent = null;
		return ev;
	}

	/** Advance the droplet simulation by `dt` seconds. */
	step(dtRaw: number): void {
		const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0, 0, 0.05);
		if (dt <= 0) return;

		if (this.reducedMotion) {
			this.resetStill();
			return;
		}

		const spec = METABALL_MATERIALS[this.material];
		const R = Math.max(8, Math.min(this.halfW, this.halfH));
		const omega0 = spec.omega0 * this.stiffness;
		const zeta = spec.zeta * this.damping;

		// 1. Update cursor coupling (attract + Plateau-Rayleigh pinch-off, or repel dent).
		const breakDist = Math.min(R * spec.pinchThreshold, Math.max(16, this.bleed - 6));
		const dRest = this.pointerActive
			? sdRoundRect(this.pointerX, this.pointerY, this.halfW, this.halfH, this.radius)
			: Number.POSITIVE_INFINITY;

		const hoverTarget = this.pointerActive && dRest < breakDist * 1.15 ? 1 : 0;
		const hoverAlpha = 1 - Math.exp(-dt * 12);
		this.hoverWeight += (hoverTarget - this.hoverWeight) * hoverAlpha;

		let targetSatX = this.satX;
		let targetSatY = this.satY;
		let targetSatR = 0;
		let targetSatK = 0;
		let targetCx = 0;
		let targetCy = 0;
		let repelTarget = 0;

		if (this.pointerActive && this.pull > 0.001) {
			if (this.cursorMode === 'attract') {
				const rearmDist = breakDist * 0.42;
				if (this.tetherState === 'pinched') {
					if (dRest <= rearmDist) {
						this.tetherState = 'idle';
					}
				}
				if (this.tetherState !== 'pinched') {
					if (dRest <= breakDist) {
						this.tetherState = 'attached';
					} else if (this.tetherState === 'attached') {
						if (this.pinchOff) {
							// Plateau-Rayleigh breakup: snap neck and inject stored tension!
							this.injectSnapRecoil(this.pointerX, this.pointerY, 1.0, true);
							this.tetherState = 'pinched';
							this.stretch = 0;
						} else {
							// Pinch-off disabled: smoothly let go beyond reach without snapping.
							this.tetherState = 'idle';
							this.stretch = 0;
						}
					}
				}

				if (this.tetherState === 'attached') {
					const rawStretch = Math.max(0, dRest) / Math.max(1, breakDist);
					this.stretch = clamp(rawStretch, 0, 1);

					const baseSatR = R * spec.satelliteSize * clamp(0.65 + 0.35 * this.pull, 0.3, 1.35);
					const emerge = smoothstep(-R * 0.65, R * 0.15, dRest);

					// Compute closest boundary point and outward normal so the tether satellite
					// is positioned by exact surface-to-surface gap (sminCubic connects iff gap < k / 3).
					let sx = this.pointerX;
					let sy = this.pointerY;
					let dSatOut = Math.max(0, dRest);
					if (dRest > 0) {
						const eps = 0.5;
						const gx =
							sdRoundRect(this.pointerX + eps, this.pointerY, this.halfW, this.halfH, this.radius) -
							sdRoundRect(this.pointerX - eps, this.pointerY, this.halfW, this.halfH, this.radius);
						const gy =
							sdRoundRect(this.pointerX, this.pointerY + eps, this.halfW, this.halfH, this.radius) -
							sdRoundRect(this.pointerX, this.pointerY - eps, this.halfW, this.halfH, this.radius);
						const gLen = Math.hypot(gx, gy) || 1;
						const nx = gx / gLen;
						const ny = gy / gLen;
						const edgeX = this.pointerX - nx * dRest;
						const edgeY = this.pointerY - ny * dRest;

						if (!this.pinchOff) {
							// Pinch-off disabled: asymptotic elastic bulge that never detaches into a floating ball.
							const maxElastic = Math.min(R * 0.72 * clamp(this.pull, 0.25, 1.5), Math.max(8, this.bleed - 14));
							dSatOut = maxElastic * (1 - Math.exp(-dRest / Math.max(10, maxElastic)));
						} else {
							const maxStretchOut = Math.min(breakDist * 0.86, Math.max(10, this.bleed - 12));
							dSatOut = Math.min(dRest, maxStretchOut);
						}
						sx = edgeX + nx * dSatOut;
						sy = edgeY + ny * dSatOut;
					}

					targetSatX = sx;
					targetSatY = sy;
					if (!this.pinchOff) {
						targetSatR = baseSatR * (0.6 + 0.4 * emerge);
						// Guarantee sminCubic stays unbroken (gap < k / 3 with generous plump waist).
						const kConnected = Math.max(0, dSatOut - targetSatR + 5.5) * 3.15;
						targetSatK = Math.max(R * spec.pullRadius * clamp(this.pull, 0.2, 1.6) * emerge, kConnected);
					} else {
						targetSatR = baseSatR * (0.58 + 0.42 * emerge) * (1 - 0.16 * smoothstep(0.75, 1.0, this.stretch));
						// Keep neck unbroken while narrowing the Plateau-Rayleigh waist right up to breakup.
						const waist = 4.6 * (1 - 0.86 * smoothstep(0.6, 1.0, this.stretch));
						const kConnected = Math.max(0, dSatOut - targetSatR + waist) * 3.05;
						const baseK =
							R *
							spec.pullRadius *
							clamp(this.pull, 0.2, 1.6) *
							emerge *
							(1 - 0.35 * smoothstep(0.68, 1.0, this.stretch));
						targetSatK = Math.max(baseK, kConnected);
					}

					// Magnetic centroid lean toward cursor (capped to preserve layout stability).
					const leanScale = spec.pullStrength * this.pull * 0.22 * (1 - 0.35 * this.stretch);
					const dist = Math.hypot(this.pointerX, this.pointerY) || 1;
					const leanMag = Math.min(R * 0.34, dist * leanScale);
					targetCx = (this.pointerX / dist) * leanMag;
					targetCy = (this.pointerY / dist) * leanMag;

					// Gentle continuous quadrupole elongation toward the pulled neck.
					const theta = bodyAngle(this.pointerX, this.pointerY, this.halfW, this.halfH);
					const tug = 0.055 * this.stretch * this.pull * omega0 * omega0 * dt;
					this.va[0] += tug * Math.cos(2 * theta);
					this.vb[0] += tug * Math.sin(2 * theta);
					this.va[1] += tug * 0.5 * Math.cos(3 * theta);
					this.vb[1] += tug * 0.5 * Math.sin(3 * theta);
				} else {
					this.stretch = 0;
					// Retract tether satellite back into the body so it never lingers as a detached mid-air orb.
					targetSatX = 0;
					targetSatY = 0;
				}
			} else {
				// 'repel' mode: cursor indents the rim and nudges the centroid away.
				const repelReach = R * 1.15;
				if (dRest < repelReach) {
					const prox = 1 - smoothstep(-R * 0.35, repelReach, dRest);
					repelTarget = prox * clamp(this.pull, 0, 1.8);
					targetSatX = this.pointerX;
					targetSatY = this.pointerY;
					targetSatR = R * (0.48 + 0.26 * spec.repelStrength) * clamp(0.7 + 0.3 * this.pull, 0.3, 1.5);
					// Negative blendK instructs the shader to apply smooth subtraction (indent).
					targetSatK = -R * 0.42 * prox * clamp(this.pull, 0.2, 1.6);

					const dist = Math.hypot(this.pointerX, this.pointerY) || 1;
					const pushMag = Math.min(R * 0.26, R * 0.28 * prox * spec.repelStrength * this.pull);
					targetCx = -(this.pointerX / dist) * pushMag;
					targetCy = -(this.pointerY / dist) * pushMag;
				}
				this.stretch = 0;
			}
		} else {
			this.stretch = 0;
			if (this.cursorMode === 'attract') {
				targetSatX = 0;
				targetSatY = 0;
			}
		}

		// Smoothly track satellite target (snap blend quickly to 0 right after pinch-off).
		const satLerp = this.tetherState === 'pinched' ? 1 - Math.exp(-dt * 42) : 1 - Math.exp(-dt * 24);
		if (targetSatR > 0.01 && this.satRadius <= 0.01) {
			// Fresh appearance: start right at the target position instead of flying in from origin.
			this.satX = targetSatX;
			this.satY = targetSatY;
		} else {
			this.satX += (targetSatX - this.satX) * satLerp;
			this.satY += (targetSatY - this.satY) * satLerp;
		}
		this.satRadius += (targetSatR - this.satRadius) * satLerp;
		this.satBlendK += (targetSatK - this.satBlendK) * satLerp;
		this.repelWeight += (repelTarget - this.repelWeight) * satLerp;

		// 2. Step Rayleigh-Lamb harmonic modes m = 2, 3, 4, 5 via exact damped oscillator.
		let modeEnergy = 0;
		let ampSqSum = 0;
		for (let i = 0; i < 4; i++) {
			const m = RAYLEIGH_MODES[i];
			const wm = rayleighLambOmega(m, omega0);
			const gm = rayleighLambGamma(m, omega0, zeta, spec.modeDecayPow);

			const [na, nva] = stepDampedOscillator(this.a[i], this.va[i], wm, gm, dt);
			const [nb, nvb] = stepDampedOscillator(this.b[i], this.vb[i], wm, gm, dt);

			// Soft amplitude clamp preserves stability under rapid repeated impacts.
			const cap = spec.maxAmp / (1 + 0.28 * i);
			this.a[i] = clamp(na, -cap, cap);
			this.b[i] = clamp(nb, -cap, cap);
			this.va[i] = clamp(nva, -cap * wm * 2.4, cap * wm * 2.4);
			this.vb[i] = clamp(nvb, -cap * wm * 2.4, cap * wm * 2.4);

			const a2 = this.a[i] * this.a[i] + this.b[i] * this.b[i];
			const v2 = (this.va[i] * this.va[i] + this.vb[i] * this.vb[i]) / Math.max(1, wm * wm);
			ampSqSum += a2;
			modeEnergy += a2 + v2;
		}

		// 3. Step centroid spring toward targetCx/targetCy.
		const wc = spec.centroidOmega * Math.sqrt(this.stiffness);
		const gc = spec.centroidZeta * this.damping * wc;
		const [rcx, nvcx] = stepDampedOscillator(this.cx - targetCx, this.vcx, wc, gc, dt);
		const [rcy, nvcy] = stepDampedOscillator(this.cy - targetCy, this.vcy, wc, gc, dt);
		const maxShift = Math.min(R * 0.45, Math.max(4, this.bleed * 0.3));
		this.cx = clamp(targetCx + rcx, -maxShift, maxShift);
		this.cy = clamp(targetCy + rcy, -maxShift, maxShift);
		this.vcx = nvcx;
		this.vcy = nvcy;

		// 4. Advance pinched-off satellite droplet:
		//    - Gradually loses mass immediately from the moment of pinch-off.
		//    - Magnetically attracted to the cursor with smooth distance falloff (no hard cutoff)
		//      and carries its own momentum.
		//    - Optional realistic gravitational acceleration competes with magnetic pull.
		if (this.beadMass > 0) {
			this.beadMass = Math.max(0, this.beadMass - dt / BEAD_LIFETIME);
			const substeps = 2;
			const subDt = dt / substeps;
			const drag = Math.exp(-subDt * (1.1 + 0.9 * spec.zeta));

			for (let s = 0; s < substeps; s++) {
				let ax = this.gravityX;
				let ay = this.gravityY;

				if (this.pointerActive) {
					const mag = computeDropletMagneticAccel(this.pointerX - this.beadX, this.pointerY - this.beadY, this.pull);
					ax += mag.ax;
					ay += mag.ay;
				}

				this.beadVx = (this.beadVx + ax * subDt) * drag;
				this.beadVy = (this.beadVy + ay * subDt) * drag;
				this.beadX += this.beadVx * subDt;
				this.beadY += this.beadVy * subDt;
			}
			// Low-pass filter velocity for smooth aerodynamic teardrop tail whip on direction reversals.
			const aeroAlpha = 1 - Math.exp(-dt * 16);
			this.beadAeroVx += (this.beadVx - this.beadAeroVx) * aeroAlpha;
			this.beadAeroVy += (this.beadVy - this.beadAeroVy) * aeroAlpha;
		}

		// Decay cached pointer velocity between move events.
		const ptrDecay = Math.exp(-dt * 14);
		this.ptrVx *= ptrDecay;
		this.ptrVy *= ptrDecay;

		// 5. Second-order polar area conservation + subtle repel volume compensation.
		const polarComp = -0.25 * R * ampSqSum;
		const repelComp = 0.11 * R * this.repelWeight * spec.repelStrength;
		this.areaOffset = polarComp + repelComp;

		// 6. Energy check for zero-idle-GPU settling.
		const centroidEnergy =
			(this.cx * this.cx + this.cy * this.cy) / (R * R) +
			(this.vcx * this.vcx + this.vcy * this.vcy) / Math.max(1, R * R * wc * wc);
		const satEnergy =
			Math.abs(this.satRadius - targetSatR) / R +
			Math.abs(this.satBlendK - targetSatK) / R +
			Math.abs(this.hoverWeight - hoverTarget);
		const totalEnergy = modeEnergy + centroidEnergy + satEnergy + this.beadMass;

		if (
			totalEnergy < SETTLED_ENERGY &&
			!this.pointerActive &&
			this.satRadius < 0.05 &&
			this.beadMass <= 0
		) {
			this.resetStill();
		} else {
			this.settled = totalEnergy < SETTLED_ENERGY && Math.abs(this.hoverWeight - hoverTarget) < 1e-3 && this.beadMass <= 0;
		}
	}

	/** Inject Plateau-Rayleigh snap-back recoil into modes, centroid, and optional detached bead. */
	private injectSnapRecoil(px: number, py: number, tension: number, spawnBead: boolean): void {
		const spec = METABALL_MATERIALS[this.material];
		const omega0 = spec.omega0 * this.stiffness;
		const theta = bodyAngle(px, py, this.halfW, this.halfH);
		const gain = spec.recoilGain * clamp(tension, 0.2, 1.5) * clamp(0.6 + 0.4 * this.pull, 0.3, 1.6);

		// Negative radial velocity at the snapped neck pulls the tip sharply inward,
		// converting stored surface energy into a travelling Rayleigh-Lamb wave.
		const baseVel = -0.24 * gain * omega0;
		for (let i = 0; i < 4; i++) {
			const m = RAYLEIGH_MODES[i];
			const w = MODE_IMPULSE_WEIGHTS[i];
			this.va[i] += baseVel * w * Math.cos(m * theta);
			this.vb[i] += baseVel * w * Math.sin(m * theta);
		}

		// Centroid recoils cleanly away from the snapped neck.
		const dist = Math.hypot(px, py) || 1;
		const R = Math.min(this.halfW, this.halfH);
		const kick = -0.45 * R * gain * spec.centroidOmega * 0.45;
		this.vcx += (px / dist) * kick;
		this.vcy += (py / dist) * kick;

		// Snap tether blend immediately to zero so the neck separates cleanly.
		this.satBlendK = 0;
		this.satRadius = 0;

		if (spawnBead) {
			const bx = this.satX || px * 0.85;
			const by = this.satY || py * 0.85;
			// Launch with outward snap momentum + inherited pointer flick velocity.
			const bvx = (px / dist) * R * 1.9 + this.ptrVx * 0.42;
			const bvy = (py / dist) * R * 1.9 + this.ptrVy * 0.42;
			const br = Math.max(4.5, R * spec.satelliteSize * 0.84);
			if (!this.externalBeadPortal) {
				this.beadX = bx;
				this.beadY = by;
				this.beadVx = bvx;
				this.beadVy = bvy;
				this.beadAeroVx = bvx;
				this.beadAeroVy = bvy;
				this.beadBaseRadius = br;
				this.beadMass = 1;
			}
			this.pinchCount++;
			this.lastPinchEvent = {
				angle: theta,
				count: this.pinchCount,
				x: bx,
				y: by,
				vx: bvx,
				vy: bvy,
				radius: br
			};
		}
		this.settled = false;
	}

	/** Read current simulation state for shader uniforms and DOM label coupling. */
	snapshot(): MetaballPhysicsSnapshot {
		// 2D area-to-mass conservation: radius scales with sqrt(mass).
		const beadR = this.beadMass > 0 ? this.beadBaseRadius * Math.sqrt(this.beadMass) : 0;
		const tx = this.reducedMotion ? 0 : clamp(this.cx * 0.28, -MAX_LABEL_SHIFT_PX, MAX_LABEL_SHIFT_PX);
		// Flip GL y-up centroid displacement back to DOM y-down for CSS translate3d.
		const ty = this.reducedMotion ? 0 : clamp(-this.cy * 0.28, -MAX_LABEL_SHIFT_PX, MAX_LABEL_SHIFT_PX);
		const squash = this.reducedMotion ? 0 : clamp(this.a[0] * 0.14, -MAX_LABEL_SQUASH, MAX_LABEL_SQUASH);

		return {
			modesA: [this.a[0], this.a[1], this.a[2], this.a[3]],
			modesB: [this.b[0], this.b[1], this.b[2], this.b[3]],
			centroidX: this.cx,
			centroidY: this.cy,
			areaOffset: this.areaOffset,
			satellites: [
				{ x: this.satX, y: this.satY, radius: this.satRadius, blendK: this.satBlendK },
				// Pinched bead is detached (blendK = 0) so the snapped neck separates cleanly.
				{ x: this.beadX, y: this.beadY, radius: beadR, blendK: 0 },
				{ x: 0, y: 0, radius: 0, blendK: 0 },
				{ x: 0, y: 0, radius: 0, blendK: 0 }
			],
			label: {
				tx: Math.abs(tx) < 0.02 ? 0 : tx,
				ty: Math.abs(ty) < 0.02 ? 0 : ty,
				sx: Math.abs(squash) < 0.0005 ? 1 : 1 + squash,
				sy: Math.abs(squash) < 0.0005 ? 1 : 1 - squash
			},
			stretch: this.stretch,
			hoverWeight: this.hoverWeight,
			pointerX: this.pointerX,
			pointerY: this.pointerY,
			pinchCount: this.pinchCount,
			beadMass: this.beadMass,
			beadVelX: this.beadAeroVx,
			beadVelY: this.beadAeroVy,
			settled: this.settled
		};
	}

	/** Current half-extents and resolved corner radius (CSS px). */
	getGeometry(): { halfW: number; halfH: number; radius: number } {
		return { halfW: this.halfW, halfH: this.halfH, radius: this.radius };
	}

	get hasActiveBead(): boolean {
		return this.beadMass > 0;
	}

	get isSettled(): boolean {
		return this.settled;
	}
}
