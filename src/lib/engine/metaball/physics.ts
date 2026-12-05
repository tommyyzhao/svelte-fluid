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
	MetaballLook,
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
	/** Hydrodynamic meniscus fill rate (1/s) during slow deliberate draws. */
	readonly fillRate: number;
	/** Weber/Ohnesorge rim-splatter tendency on high-speed slashes (0 = elastic, never atomizes). */
	readonly splatterGain: number;
	/** Critical speed multiplier on `pinchSpeedThreshold` for rim-splatter onset. */
	readonly splatterSpeedMul: number;
	/** Maximum micro-droplets shed in a single high-speed rim slash. */
	readonly splatterMax: number;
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
		maxAmp: 0.22,
		fillRate: 7.5,
		splatterGain: 0.74,
		splatterSpeedMul: 1.22,
		splatterMax: 5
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
		maxAmp: 0.25,
		fillRate: 6.2,
		splatterGain: 1.0,
		splatterSpeedMul: 1.0,
		splatterMax: 7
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
		maxAmp: 0.27,
		fillRate: 4.6,
		splatterGain: 0,
		splatterSpeedMul: 1.15,
		splatterMax: 0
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
		maxAmp: 0.21,
		fillRate: 2.8,
		splatterGain: 0.14,
		splatterSpeedMul: 1.75,
		splatterMax: 1
	}
};

export const METABALL_MATERIAL_LIST: readonly MetaballMaterial[] = ['mercury', 'water', 'jelly', 'honey'];
export const METABALL_LOOK_LIST = ['glass', 'mercury', 'gel', 'fluid'] as const;
export const METABALL_LOOK_ID: Record<MetaballLook, number> = {
	glass: 0,
	mercury: 1,
	gel: 2,
	fluid: 3
};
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

export type MetaballDropletKind = 'bead' | 'satellite' | 'splatter';

export interface DropletSpawn {
	kind: MetaballDropletKind;
	/** Spawn offset relative to button rest center (CSS px, y UP). */
	x: number;
	y: number;
	/** Initial velocity (CSS px/s, y UP). */
	vx: number;
	vy: number;
	/** Initial radius (CSS px). */
	radius: number;
	/** Evaporation lifetime (seconds). */
	lifetime: number;
	/** Magnetic cursor coupling scale (1 for main beads, reduced for fine splatter). */
	magneticScale: number;
	/** Size-dependent aerodynamic drag scale (smaller droplets decelerate faster in air). */
	dragScale: number;
}

export interface MetaballPhysicsSnapshot {
	/** Cosine amplitudes a_m for m = 2, 3, 4, 5. */
	readonly modesA: readonly [number, number, number, number];
	/** Sine amplitudes b_m for m = 2, 3, 4, 5. */
	readonly modesB: readonly [number, number, number, number];
	/** Centroid displacement in CSS px (x right, y UP). */
	readonly centroidX: number;
	readonly centroidY: number;
	/** Area-conserving radial correction in CSS px (includes temporary pinch mass-loss). */
	readonly areaOffset: number;
	/** Field satellites (slot 0: cursor tether/repel; slots 1-3: local floating droplets when escapeBounds=false). */
	readonly satellites: readonly [
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform
	];
	/** Smoothed aerodynamic velocities (CSS px/s, y UP) aligned with `satellites[0..3]`. */
	readonly satelliteVelocities: readonly [Vec2, Vec2, Vec2, Vec2];
	/** Clamped DOM label transform (x right, y DOWN). */
	readonly label: MetaballLabelTransform;
	/** Current normalized tether stretch (0..1+). */
	readonly stretch: number;
	/** Current hydrodynamic meniscus fill (0..1) developed during deliberate draw. */
	readonly drawnVolume: number;
	/** Temporary button mass deficit (0..0.16) after a pinch-off before re-inflation. */
	readonly massDeficit: number;
	/** Current pointer hover intensity (0..1) for specular sheen tracking. */
	readonly hoverWeight: number;
	/** Pointer position relative to button center (CSS px, y UP). */
	readonly pointerX: number;
	readonly pointerY: number;
	/** Total number of deliberate Plateau-Rayleigh pinch-offs triggered. */
	readonly pinchCount: number;
	/** Total number of rim-splatter micro-droplets emitted on fast slashes. */
	readonly splatterCount: number;
	/** Remaining normalized mass (0..1) of the primary local pinched-off droplet. */
	readonly beadMass: number;
	/** Smoothed velocity of the primary local pinched-off droplet (CSS px/s, y UP). */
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

/** Default speed threshold (CSS px/s) separating deliberate pinch-offs from high-speed rim slashes. */
export const DEFAULT_PINCH_SPEED_THRESHOLD = 520;

/** W3C CSS reference pixel density (1 in = 96 CSS px, 1 m = 3779.53 CSS px). */
export const CSS_PX_PER_INCH = 96;
/** Mars surface gravitational acceleration (m/s², ~0.379g). */
export const MARS_GRAVITY_M_S2 = 3.72076;
/**
 * Default downward gravitational acceleration for pinched droplets (CSS px/s²):
 * half-Mars scale (~0.19g at 96 CSS px/in) for smooth, clearly legible arcing
 * falls (~18 px/frame terminal speed at 60 Hz) without moon-gravity floating.
 */
export const DEFAULT_PINCH_GRAVITY = Math.round(MARS_GRAVITY_M_S2 * 0.5 * (CSS_PX_PER_INCH / 0.0254));
/**
 * Independent quadratic aerodynamic drag coefficient (1 / CSS px).
 * Decoupled from `DEFAULT_PINCH_GRAVITY` so zero-g coasting stays invariant
 * while default free-fall settles cleanly around ~1,085 CSS px/s.
 */
export const DROPLET_QUAD_DRAG = 0.0047;

const MAG_SOFT_PX = 16;
const MAG_FALLOFF_PX = 44;
const MAG_FALLOFF_POW = 3.2;
const MAG_BASE_STRENGTH = Math.round(DEFAULT_PINCH_GRAVITY * 2.15);

/** Shared droplet state integrated by both local fallback (`physics.ts`) and floating portal (`portal.ts`). */
export interface FloatingDropletState {
	x: number;
	y: number;
	vx: number;
	vy: number;
	aeroVx: number;
	aeroVy: number;
	baseRadius: number;
	mass: number;
	lifetime: number;
	magneticScale: number;
	dragScale: number;
}

/** Current rendered radius (2D area-to-mass conservation: r ~ sqrt(mass)). */
export function dropletCurrentRadius(baseRadius: number, mass: number): number {
	return mass > 0 ? baseRadius * Math.sqrt(mass) : 0;
}

/** Single canonical magnetic dipole + proximity-falloff evaluation shared by physics and tests. */
function evalDropletMagnetism(
	dx: number,
	dy: number,
	pull: number,
	magneticScale: number,
	out: { ax: number; ay: number; prox: number }
): void {
	const scale = clamp(magneticScale, 0, 1.5);
	if (pull <= 0.001 || scale <= 0.001) {
		out.ax = 0;
		out.ay = 0;
		out.prox = 0;
		return;
	}
	const dist = Math.hypot(dx, dy);
	if (dist <= 1e-3) {
		out.ax = 0;
		out.ay = 0;
		out.prox = Math.min(1, scale);
		return;
	}
	const fall = 1 / (1 + Math.pow(dist / MAG_FALLOFF_PX, MAG_FALLOFF_POW));
	const magStrength = MAG_BASE_STRENGTH * clamp(0.45 + 0.55 * pull, 0.25, 1.8) * scale;
	const accelMag = magStrength * fall;
	const pullFactor = dist / Math.hypot(dist, MAG_SOFT_PX);
	out.ax = (dx / dist) * accelMag * pullFactor;
	out.ay = (dy / dist) * accelMag * pullFactor;
	out.prox = fall * Math.min(1, scale);
}

/**
 * Short-range dipole-like magnetic attraction for a pinched-off droplet toward
 * the cursor (CSS px/s²). Strong enough to catch/cradle a droplet within ~22 px
 * under default Mars gravity, dropping off smoothly as 1 / (1 + (d / 28)^3.6)
 * so gravity overwhelmingly dominates once the cursor pulls away — with no hard
 * cutoff boundary.
 */
export function computeDropletMagneticAccel(
	dx: number,
	dy: number,
	pull: number,
	magneticScale = 1
): { ax: number; ay: number } {
	const out = { ax: 0, ay: 0, prox: 0 };
	evalDropletMagnetism(dx, dy, pull, magneticScale, out);
	return { ax: out.ax, ay: out.ay };
}

const MAG_SCRATCH = { ax: 0, ay: 0, prox: 0 };

/**
 * Advance a floating droplet's mass, position, velocity, and aerodynamic wake velocity
 * in any consistent coordinate sign convention (GL y-up in `MetaballPhysics`, DOM y-down
 * in `MetaballDropletPortal`). Returns `false` once the droplet has evaporated.
 */
export function stepFloatingDroplet(
	d: FloatingDropletState,
	dt: number,
	gx: number,
	gy: number,
	pointerActive: boolean,
	pointerX: number,
	pointerY: number,
	pull: number,
	zeta: number
): boolean {
	d.mass = Math.max(0, d.mass - dt / d.lifetime);
	if (d.mass <= 0) return false;

	const substeps = 4;
	const subDt = dt / substeps;
	const safeDrag = clamp(d.dragScale, 0.5, 4.0);
	const quadCoeff = DROPLET_QUAD_DRAG * safeDrag;
	const baseLinDrag = (1.1 + 0.9 * zeta) * Math.sqrt(safeDrag);

	for (let s = 0; s < substeps; s++) {
		let ax = gx;
		let ay = gy;
		let proxDrag = 0;

		if (pointerActive && pull > 0.001 && d.magneticScale > 0.001) {
			evalDropletMagnetism(pointerX - d.x, pointerY - d.y, pull, d.magneticScale, MAG_SCRATCH);
			ax += MAG_SCRATCH.ax;
			ay += MAG_SCRATCH.ay;
			proxDrag = 15 * MAG_SCRATCH.prox;
		}

		const speed = Math.hypot(d.vx, d.vy);
		const drag = Math.exp(-subDt * (baseLinDrag + proxDrag + quadCoeff * speed));
		d.vx = (d.vx + ax * subDt) * drag;
		d.vy = (d.vy + ay * subDt) * drag;
		d.x += d.vx * subDt;
		d.y += d.vy * subDt;
	}

	const aeroAlpha = 1 - Math.exp(-dt * 16);
	d.aeroVx += (d.vx - d.aeroVx) * aeroAlpha;
	d.aeroVy += (d.vy - d.aeroVy) * aeroAlpha;
	return true;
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
/** Seconds for a primary pinched-off droplet to gradually evaporate from mass 1 -> 0. */
const BEAD_LIFETIME = 2.0;
/** Minimum hydrodynamic meniscus fill required before breakup pinches off a full bead. */
const MIN_DELIBERATE_VOLUME = 0.34;
/** Cooldown (seconds) between high-speed rim splatter bursts on the same button. */
const SPLATTER_COOLDOWN_S = 0.095;

interface LocalDroplet extends FloatingDropletState {
	kind: MetaballDropletKind;
}

export class MetaballPhysics {
	private material: MetaballMaterial = 'water';
	private cursorMode: MetaballCursorMode = 'attract';
	private shape: MetaballShape = 'pill';
	private pinchOff = true;
	private splatter = true;
	private pinchSpeedThreshold = DEFAULT_PINCH_SPEED_THRESHOLD;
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

	// Pointer state (CSS px relative to rest center, y UP) + timestamped velocity
	private pointerActive = false;
	private pointerX = 0;
	private pointerY = 0;
	private ptrVx = 0;
	private ptrVy = 0;
	private peakSwipeSpeed = 0;
	private simTime = 0;
	private lastPtrTsMs: number | null = null;
	private lastPtrSimTime = 0;
	private hoverWeight = 0;

	// Cursor tether / repel smoothed state + hydrodynamic wetting fill
	private tetherState: 'idle' | 'attached' | 'pinched' = 'idle';
	private satX = 0;
	private satY = 0;
	private satRadius = 0;
	private satBlendK = 0;
	private stretch = 0;
	private drawnVolume = 0;
	private repelWeight = 0;
	private massDeficit = 0;
	private splatterCooldown = 0;
	private rngState = 0x9e3779b9;

	// Local fallback droplets (slots 1..3 when escapeBounds is false) + portal handoff queue
	private localDrops: LocalDroplet[] = [];
	private pendingSpawns: DropletSpawn[] = [];
	private externalBeadPortal = false;
	private pinchCount = 0;
	private splatterCount = 0;
	private lastPinchEvent: PinchOffEvent | null = null;

	// Reusable render buffers (zero per-frame heap allocation in the 60/120 Hz render path)
	private areaOffset = 0;
	private settled = true;
	private readonly geomBuf = { halfW: 72, halfH: 24, radius: 24 };
	private readonly renderSatBuf: [
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform,
		MetaballSatelliteUniform
	] = [
		{ x: 0, y: 0, radius: 0, blendK: 0 },
		{ x: 0, y: 0, radius: 0, blendK: 0 },
		{ x: 0, y: 0, radius: 0, blendK: 0 },
		{ x: 0, y: 0, radius: 0, blendK: 0 }
	];
	private readonly renderSatVelBuf: [Vec2, Vec2, Vec2, Vec2] = [
		{ x: 0, y: 0 },
		{ x: 0, y: 0 },
		{ x: 0, y: 0 },
		{ x: 0, y: 0 }
	];
	private readonly renderLabelBuf: MetaballLabelTransform = { tx: 0, ty: 0, sx: 1, sy: 1 };
	private readonly renderSnapBuf = {
		modesA: [0, 0, 0, 0] as [number, number, number, number],
		modesB: [0, 0, 0, 0] as [number, number, number, number],
		centroidX: 0,
		centroidY: 0,
		areaOffset: 0,
		satellites: [] as unknown as readonly [
			MetaballSatelliteUniform,
			MetaballSatelliteUniform,
			MetaballSatelliteUniform,
			MetaballSatelliteUniform
		],
		satelliteVelocities: [] as unknown as readonly [Vec2, Vec2, Vec2, Vec2],
		label: { tx: 0, ty: 0, sx: 1, sy: 1 } as MetaballLabelTransform,
		stretch: 0,
		drawnVolume: 0,
		massDeficit: 0,
		hoverWeight: 0,
		pointerX: 0,
		pointerY: 0,
		pinchCount: 0,
		splatterCount: 0,
		beadMass: 0,
		beadVelX: 0,
		beadVelY: 0,
		settled: true
	};

	constructor() {
		this.renderSnapBuf.satellites = this.renderSatBuf;
		this.renderSnapBuf.satelliteVelocities = this.renderSatVelBuf;
		this.renderSnapBuf.label = this.renderLabelBuf;
	}

	configure(config: Partial<MetaballConfig>, halfW?: number, halfH?: number): void {
		if (config.material !== undefined && config.material in METABALL_MATERIALS) {
			this.material = config.material;
		}
		if (config.cursorMode === 'attract' || config.cursorMode === 'repel') {
			if (config.cursorMode !== this.cursorMode) {
				this.tetherState = 'idle';
				this.stretch = 0;
				this.drawnVolume = 0;
				this.repelWeight = 0;
			}
			this.cursorMode = config.cursorMode;
		}
		if (config.shape !== undefined) this.shape = config.shape;
		if (config.pinchOff !== undefined) this.pinchOff = Boolean(config.pinchOff);
		if (config.splatter !== undefined) this.splatter = Boolean(config.splatter);
		if (config.pinchSpeedThreshold !== undefined && Number.isFinite(config.pinchSpeedThreshold)) {
			this.pinchSpeedThreshold = clamp(config.pinchSpeedThreshold, 120, 2600);
		}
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
		this.drawnVolume = 0;
		this.repelWeight = 0;
		this.massDeficit = 0;
		this.splatterCooldown = 0;
		this.localDrops.length = 0;
		this.pendingSpawns.length = 0;
		this.ptrVx = 0;
		this.ptrVy = 0;
		this.peakSwipeSpeed = 0;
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
			this.addModeImpulse(theta, baseVel);
			// Tactile mass recoil away from the tapped edge.
			const dist = Math.hypot(px, py) || 1;
			const R = Math.min(this.halfW, this.halfH);
			const kick = -0.26 * R * s * spec.centroidOmega * 0.35;
			this.vcx += (px / dist) * kick;
			this.vcy += (py / dist) * kick;
		}
		this.settled = false;
	}

	/**
	 * Update pointer coordinates (CSS px relative to rest center, y UP).
	 * Optional `timestampMs` (e.g. `PointerEvent.timeStamp`) ensures frame-rate and
	 * polling-rate independent velocity across 60 Hz, 120 Hz, and 1000 Hz inputs.
	 */
	setPointer(px: number, py: number, timestampMs?: number): void {
		if (!Number.isFinite(px) || !Number.isFinite(py)) return;
		const prevX = this.pointerX;
		const prevY = this.pointerY;

		if (this.pointerActive && !this.reducedMotion) {
			const dx = px - prevX;
			const dy = py - prevY;
			const segLen = Math.hypot(dx, dy);

			let rawDt: number;
			if (timestampMs !== undefined && Number.isFinite(timestampMs) && this.lastPtrTsMs !== null) {
				rawDt = (timestampMs - this.lastPtrTsMs) / 1000;
			} else {
				rawDt = this.simTime - this.lastPtrSimTime;
			}
			const moveDt = rawDt > 1e-4 ? clamp(rawDt, 1 / 240, 0.08) : 1 / 60;
			const instVx = clamp(dx / moveDt, -3400, 3400);
			const instVy = clamp(dy / moveDt, -3400, 3400);
			const alpha = 1 - Math.exp(-moveDt / 0.028);
			this.ptrVx = clamp(this.ptrVx + (instVx - this.ptrVx) * alpha, -3200, 3200);
			this.ptrVy = clamp(this.ptrVy + (instVy - this.ptrVy) * alpha, -3200, 3200);

			const instSpeed = Math.hypot(instVx, instVy);
			const smoothSpeed = Math.hypot(this.ptrVx, this.ptrVy);
			const swipeSpeed = Math.max(instSpeed * 0.85, smoothSpeed);
			this.peakSwipeSpeed = Math.max(this.peakSwipeSpeed, swipeSpeed);

			if (segLen > 0.5) {
				const R = Math.min(this.halfW, this.halfH);
				const spec = METABALL_MATERIALS[this.material];
				// Swept-segment sampling (CCD) prevents fast swipes from tunneling past small circles.
				let minD = Number.POSITIVE_INFINITY;
				let minT = 1;
				for (let k = 1; k <= 4; k++) {
					const t = k * 0.25;
					const sx = prevX + dx * t;
					const sy = prevY + dy * t;
					const sd = sdRoundRect(sx, sy, this.halfW, this.halfH, this.radius);
					if (sd < minD) {
						minD = sd;
						minT = t;
					}
				}
				const dEnd = sdRoundRect(px, py, this.halfW, this.halfH, this.radius);

				if (minD < R * 0.9) {
					// Travelling capillary wake as the pointer sweeps across the meniscus.
					const hitX = prevX + dx * minT;
					const hitY = prevY + dy * minT;
					const wake = clamp(segLen / Math.max(R, 12), 0, 1.3) * 0.028 * spec.omega0 * this.stiffness * this.pull;
					const theta = bodyAngle(hitX, hitY, this.halfW, this.halfH);
					const sign = this.cursorMode === 'repel' ? -1 : 1;
					this.va[0] += sign * wake * Math.cos(2 * theta);
					this.vb[0] += sign * wake * Math.sin(2 * theta);
					this.va[1] += sign * wake * 0.65 * Math.cos(3 * theta);
					this.vb[1] += sign * wake * 0.65 * Math.sin(3 * theta);
				}

				// High-speed rim slash (Weber-Ohnesorge regime): shear off micro-splatter (or elastic wobble for jelly)
				// instead of triggering a deliberate big-bead pinch-off.
				const onset = this.pinchSpeedThreshold * spec.splatterSpeedMul;
				const exitingRim = minD <= R * 0.42 && dEnd > minD + 2 && dEnd > -R * 0.15;
				if (
					this.cursorMode === 'attract' &&
					this.pinchOff &&
					this.splatter &&
					this.pull > 0.05 &&
					exitingRim &&
					swipeSpeed >= onset &&
					this.drawnVolume < MIN_DELIBERATE_VOLUME &&
					this.splatterCooldown <= 0
				) {
					const exitT = clamp(minT + 0.22, 0.25, 1);
					const ex = prevX + dx * exitT;
					const ey = prevY + dy * exitT;
					this.emitRimSplatter(ex, ey, instVx, instVy, swipeSpeed);
					// Reset tether so a fast slash never immediately re-arms into a big pinch-off.
					this.tetherState = 'pinched';
					this.drawnVolume = 0;
					this.stretch = 0;
				}
			}
		}

		this.pointerX = px;
		this.pointerY = py;
		this.pointerActive = true;
		this.lastPtrSimTime = this.simTime;
		if (timestampMs !== undefined && Number.isFinite(timestampMs)) {
			this.lastPtrTsMs = timestampMs;
		}
		if (!this.settled || this.isPointerWithinReach(px, py)) {
			this.settled = false;
		}
	}

	/** True when `(px, py)` (CSS px relative to center, y UP) is inside the active hover/tether/repel reach. */
	isPointerWithinReach(px: number, py: number): boolean {
		const spec = METABALL_MATERIALS[this.material];
		const R = Math.max(8, Math.min(this.halfW, this.halfH));
		const breakDist = Math.min(R * spec.pinchThreshold, Math.max(16, this.bleed - 6));
		const reach = this.cursorMode === 'repel' ? R * 1.2 : breakDist * 1.18;
		return sdRoundRect(px, py, this.halfW, this.halfH, this.radius) < reach;
	}

	/**
	 * When `true`, spawned droplets (big beads, neck satellites, splatter) are handed
	 * off to the instanced floating viewport portal (`escapeBounds`) instead of local slots.
	 */
	setExternalBeadPortal(enabled: boolean): void {
		this.externalBeadPortal = enabled;
		if (enabled && this.localDrops.length > 0) {
			this.localDrops.length = 0;
		}
	}

	/** Signal pointer leaving the interaction zone; releases any stretched tether with recoil. */
	leavePointer(): void {
		if (this.pointerActive && this.tetherState === 'attached' && this.stretch > 0.18 && !this.reducedMotion) {
			this.injectSnapRecoil(this.pointerX, this.pointerY, this.stretch * 0.72, false, 0);
		}
		this.pointerActive = false;
		this.lastPtrTsMs = null;
		this.tetherState = 'idle';
		this.stretch = 0;
		this.drawnVolume = 0;
		this.settled = false;
	}

	/** Consume any deliberate pinch-off event generated during the most recent step(). */
	consumePinchOff(): PinchOffEvent | null {
		const ev = this.lastPinchEvent;
		this.lastPinchEvent = null;
		return ev;
	}

	/** Drain all floating droplets spawned since the previous tick (beads, neck satellites, splatter). */
	consumeDropletSpawns(): DropletSpawn[] {
		if (this.pendingSpawns.length === 0) return [];
		const out = this.pendingSpawns.slice();
		this.pendingSpawns.length = 0;
		return out;
	}

	/** Advance the droplet simulation by `dt` seconds. */
	step(dtRaw: number): void {
		const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0, 0, 0.05);
		if (dt <= 0) return;

		if (this.reducedMotion) {
			this.resetStill();
			return;
		}

		this.simTime += dt;
		if (this.splatterCooldown > 0) {
			this.splatterCooldown = Math.max(0, this.splatterCooldown - dt);
		}

		const spec = METABALL_MATERIALS[this.material];
		const R = Math.max(8, Math.min(this.halfW, this.halfH));
		const omega0 = spec.omega0 * this.stiffness;
		const zeta = spec.zeta * this.damping;
		const curSpeed = Math.hypot(this.ptrVx, this.ptrVy);

		// 1. Update cursor coupling (attract + hydrodynamic wetting + Plateau-Rayleigh pinch-off, or repel dent).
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
							const deliberate =
								this.drawnVolume >= MIN_DELIBERATE_VOLUME &&
								curSpeed <= this.pinchSpeedThreshold * 1.35;
							if (deliberate) {
								// Deliberate Plateau-Rayleigh breakup: big bead + 1-2 neck satellites + mass-loss recoil.
								this.injectSnapRecoil(
									this.pointerX,
									this.pointerY,
									0.72 + 0.35 * this.drawnVolume,
									true,
									this.drawnVolume
								);
								this.tetherState = 'pinched';
							} else {
								// Fast exit without enough neck fill: ripple recoil + optional rim splatter instead of a big bead.
								const slashSpeed = Math.max(curSpeed, this.peakSwipeSpeed);
								const onset = this.pinchSpeedThreshold * spec.splatterSpeedMul;
								if (this.splatter && slashSpeed >= onset && this.splatterCooldown <= 0) {
									this.emitRimSplatter(
										this.pointerX,
										this.pointerY,
										this.ptrVx,
										this.ptrVy,
										slashSpeed
									);
								} else {
									this.injectSnapRecoil(this.pointerX, this.pointerY, 0.42, false, 0);
								}
								this.tetherState = 'idle';
							}
							this.drawnVolume = 0;
							this.stretch = 0;
						} else {
							// Pinch-off disabled: smoothly let go beyond reach without snapping.
							this.tetherState = 'idle';
							this.drawnVolume = 0;
							this.stretch = 0;
						}
					}
				}

				if (this.tetherState === 'attached') {
					const rawStretch = Math.max(0, dRest) / Math.max(1, breakDist);
					this.stretch = clamp(rawStretch, 0, 1);

					// Hydrodynamic wetting: slow/deliberate draws fill the meniscus volume; high-speed
					// swipes shear past too fast to feed a big bead.
					const wetEfficiency =
						1 / (1 + Math.pow(curSpeed / Math.max(120, this.pinchSpeedThreshold * 0.85), 2.4));
					if (dRest > -R * 0.55) {
						const fillDrive = spec.fillRate * wetEfficiency * (0.48 + 0.52 * this.stretch);
						this.drawnVolume = clamp(this.drawnVolume + dt * fillDrive, 0, 1);
					} else {
						this.drawnVolume *= Math.exp(-dt * 4.0);
					}

					const baseSatR = R * spec.satelliteSize * clamp(0.65 + 0.35 * this.pull, 0.3, 1.35);
					const emerge = smoothstep(-R * 0.65, R * 0.15, dRest);
					const volumeScale = this.pinchOff ? 0.54 + 0.46 * Math.sqrt(this.drawnVolume) : 1;

					// Compute closest boundary point and outward normal so the tether satellite
					// is positioned by exact surface-to-surface gap (sminCubic connects iff gap < k / 3).
					let sx = this.pointerX;
					let sy = this.pointerY;
					let dSatOut = Math.max(0, dRest);
					if (dRest > 0) {
						const { nx, ny, edgeX, edgeY } = this.closestBoundary(this.pointerX, this.pointerY, dRest);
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
						targetSatR =
							baseSatR *
							volumeScale *
							(0.58 + 0.42 * emerge) *
							(1 - 0.16 * smoothstep(0.75, 1.0, this.stretch));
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
					this.drawnVolume *= Math.exp(-dt * 9.0);
					if (this.drawnVolume < 1e-4) this.drawnVolume = 0;
					// Retract tether satellite back into the body so it never lingers as a detached mid-air orb.
					targetSatX = 0;
					targetSatY = 0;
				}
			} else {
				// 'repel' mode: cursor indents the rim and nudges the centroid away.
				const repelReach = R * 1.15;
				if (dRest < repelReach) {
					const prox = 1 - smoothstep(-R * 0.35, repelReach, dRest);
					if (prox > 0.002) {
						repelTarget = prox * clamp(this.pull, 0, 1.8);
						targetSatX = this.pointerX;
						targetSatY = this.pointerY;
						targetSatR =
							R *
							(0.48 + 0.26 * spec.repelStrength) *
							clamp(0.7 + 0.3 * this.pull, 0.3, 1.5) *
							smoothstep(0, 0.14, prox);
						// Negative blendK instructs the shader to apply smooth subtraction (indent).
						targetSatK = -Math.max(0.15, R * 0.42 * prox * clamp(this.pull, 0.2, 1.6));

						const dist = Math.hypot(this.pointerX, this.pointerY) || 1;
						const pushMag = Math.min(R * 0.26, R * 0.28 * prox * spec.repelStrength * this.pull);
						targetCx = -(this.pointerX / dist) * pushMag;
						targetCy = -(this.pointerY / dist) * pushMag;
					}
				}
				this.stretch = 0;
				this.drawnVolume = 0;
			}
		} else {
			this.stretch = 0;
			this.drawnVolume *= Math.exp(-dt * 9.0);
			if (this.drawnVolume < 1e-4) this.drawnVolume = 0;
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

		// 4. Advance local detached droplets (when escapeBounds=false):
		//    gradual mass loss + short-range cursor magnetism + Mars gravity + size-dependent air drag.
		let localMassSum = 0;
		for (let i = this.localDrops.length - 1; i >= 0; i--) {
			const d = this.localDrops[i];
			if (
				!stepFloatingDroplet(
					d,
					dt,
					this.gravityX,
					this.gravityY,
					this.pointerActive,
					this.pointerX,
					this.pointerY,
					this.pull,
					spec.zeta
				)
			) {
				this.localDrops.splice(i, 1);
				continue;
			}
			localMassSum += d.mass;
		}

		// Smoothly replenish temporary mass lost during a pinch-off (~0.45s recovery).
		if (this.massDeficit > 0) {
			this.massDeficit *= Math.exp(-dt * 4.8);
			if (this.massDeficit < 1e-4) this.massDeficit = 0;
		}

		// Decay cached pointer velocity & swipe peak between move events.
		const ptrDecay = Math.exp(-dt * 14);
		this.ptrVx *= ptrDecay;
		this.ptrVy *= ptrDecay;
		this.peakSwipeSpeed *= Math.exp(-dt * 18);

		// 5. Second-order polar area conservation + repel compensation - temporary pinch mass-loss.
		const polarComp = -0.25 * R * ampSqSum;
		const repelComp = 0.11 * R * this.repelWeight * spec.repelStrength;
		const massLossComp = -R * 0.52 * this.massDeficit;
		this.areaOffset = polarComp + repelComp + massLossComp;

		// 6. Energy check for zero-idle-GPU settling.
		const centroidEnergy =
			(this.cx * this.cx + this.cy * this.cy) / (R * R) +
			(this.vcx * this.vcx + this.vcy * this.vcy) / Math.max(1, R * R * wc * wc);
		const satEnergy =
			Math.abs(this.satRadius - targetSatR) / R +
			Math.abs(this.satBlendK - targetSatK) / R +
			Math.abs(this.hoverWeight - hoverTarget);
		const totalEnergy = modeEnergy + centroidEnergy + satEnergy + localMassSum + this.massDeficit;

		if (
			totalEnergy < SETTLED_ENERGY &&
			!this.pointerActive &&
			this.satRadius < 0.05 &&
			this.localDrops.length === 0 &&
			this.massDeficit === 0
		) {
			this.resetStill();
		} else {
			this.settled =
				totalEnergy < SETTLED_ENERGY &&
				Math.abs(this.hoverWeight - hoverTarget) < 1e-3 &&
				this.localDrops.length === 0 &&
				this.massDeficit === 0;
		}
	}

	/** Closest point and unit outward normal on the rest contour for an exterior point. */
	private closestBoundary(
		px: number,
		py: number,
		dRest: number
	): { nx: number; ny: number; edgeX: number; edgeY: number } {
		const eps = 0.5;
		const gx =
			sdRoundRect(px + eps, py, this.halfW, this.halfH, this.radius) -
			sdRoundRect(px - eps, py, this.halfW, this.halfH, this.radius);
		const gy =
			sdRoundRect(px, py + eps, this.halfW, this.halfH, this.radius) -
			sdRoundRect(px, py - eps, this.halfW, this.halfH, this.radius);
		const gLen = Math.hypot(gx, gy) || 1;
		const nx = gx / gLen;
		const ny = gy / gLen;
		return {
			nx,
			ny,
			edgeX: px - nx * dRest,
			edgeY: py - ny * dRest
		};
	}

	/** Deterministic xorshift32 in [0, 1) for repeatable organic splatter fan jitter. */
	private nextRand(): number {
		let x = this.rngState | 0;
		x ^= x << 13;
		x ^= x >>> 17;
		x ^= x << 5;
		this.rngState = x;
		return (x >>> 0) / 4294967296;
	}

	private recordDroplet(spawn: DropletSpawn): void {
		this.pendingSpawns.push(spawn);
		if (!this.externalBeadPortal) {
			if (this.localDrops.length >= 3) {
				// Prefer evicting oldest small splatter/satellite before a main bead.
				const victimIdx = this.localDrops.findIndex((d) => d.kind !== 'bead');
				this.localDrops.splice(victimIdx >= 0 ? victimIdx : 0, 1);
			}
			this.localDrops.push({
				kind: spawn.kind,
				x: spawn.x,
				y: spawn.y,
				vx: spawn.vx,
				vy: spawn.vy,
				aeroVx: spawn.vx,
				aeroVy: spawn.vy,
				baseRadius: spawn.radius,
				mass: 1,
				lifetime: spawn.lifetime,
				magneticScale: spawn.magneticScale,
				dragScale: spawn.dragScale
			});
		}
	}

	/**
	 * Material-aware rim splatter when a fast cursor slash exceeds the material's
	 * Weber threshold. Water and mercury shed velocity-aligned micro-droplets with
	 * size-dependent air drag; elastic jelly wobbles instead of atomizing; viscous
	 * honey resists breakup until extreme whip speed.
	 */
	private emitRimSplatter(px: number, py: number, vx: number, vy: number, speed: number): void {
		const spec = METABALL_MATERIALS[this.material];
		const omega0 = spec.omega0 * this.stiffness;
		const R = Math.max(8, Math.min(this.halfW, this.halfH));
		const theta = bodyAngle(px, py, this.halfW, this.halfH);
		const dRest = sdRoundRect(px, py, this.halfW, this.halfH, this.radius);
		const { nx, ny, edgeX, edgeY } = this.closestBoundary(px, py, dRest);

		this.splatterCooldown = SPLATTER_COOLDOWN_S;
		this.satBlendK = 0;
		this.satRadius = 0;

		const vLen = Math.hypot(vx, vy) || 1;
		const vDirX = vx / vLen;
		const vDirY = vy / vLen;
		// Blend slash direction with outward rim normal so spray peels cleanly off the meniscus.
		const outX = vDirX * 0.78 + nx * 0.36;
		const outY = vDirY * 0.78 + ny * 0.36;
		const outLen = Math.hypot(outX, outY) || 1;
		const dirX = outX / outLen;
		const dirY = outY / outLen;
		const tanX = -dirY;
		const tanY = dirX;

		const onset = this.pinchSpeedThreshold * spec.splatterSpeedMul;
		const excess = clamp((speed - onset) / Math.max(220, this.pinchSpeedThreshold), 0, 2.2);

		if (spec.splatterGain <= 0.01 || spec.splatterMax <= 0) {
			// Cohesive elastic material (Jelly): refuses to atomize, converts slash energy into juicy wobble.
			this.addModeImpulse(theta, -0.26 * spec.recoilGain * omega0 * (0.75 + 0.35 * excess));
			const kick = 0.24 * R * spec.centroidOmega * 0.35;
			this.vcx += dirX * kick;
			this.vcy += dirY * kick;
			this.settled = false;
			return;
		}

		// Travelling capillary shear ripple along the slashed rim.
		this.addModeImpulse(theta, -0.18 * spec.recoilGain * omega0 * (0.65 + 0.3 * excess));

		const rawCount = Math.round((1.6 + excess * 2.6) * spec.splatterGain);
		const count = clamp(rawCount, 1, spec.splatterMax);
		const launchBase = clamp(speed * 0.42, 240, 1150);

		for (let i = 0; i < count; i++) {
			const u0 = this.nextRand();
			const u1 = this.nextRand();
			const u2 = this.nextRand();
			// Fan spread ~ +/- 22 deg centered on slash exit vector.
			const fan = (count > 1 ? i / (count - 1) - 0.5 : 0) * 0.62 + (u0 - 0.5) * 0.24;
			const cosF = Math.cos(fan);
			const sinF = Math.sin(fan);
			const dxDir = dirX * cosF - dirY * sinF;
			const dyDir = dirX * sinF + dirY * cosF;

			// Fine micro-droplets: ~2.1–4.4 px (distinctly smaller than a deliberate 8–11 px bead).
			const r = clamp(2.1 + u1 * 2.2 * (this.material === 'honey' ? 1.15 : 1.0), 1.9, 4.8);
			// Smaller ligament fragments shed slightly faster and feel stronger air drag (~1/r).
			const sizeSpeedBoost = 0.72 + (1 - (r - 1.9) / 3.0) * 0.52 + u2 * 0.22;
			const launch = launchBase * sizeSpeedBoost;
			const tangentJitter = (u0 - 0.5) * Math.min(12, R * 0.45);
			const sx = edgeX + nx * (r + 2.5) + tanX * tangentJitter;
			const sy = edgeY + ny * (r + 2.5) + tanY * tangentJitter;

			this.recordDroplet({
				kind: 'splatter',
				x: sx,
				y: sy,
				vx: dxDir * launch,
				vy: dyDir * launch,
				radius: r,
				lifetime: 0.68 + u2 * 0.48,
				magneticScale: 0.22,
				dragScale: clamp(7.2 / r, 1.1, 3.0)
			});
			this.splatterCount++;
		}

		this.massDeficit = clamp(this.massDeficit + count * 0.011, 0, 0.16);
		this.settled = false;
	}

	/** Inject Plateau-Rayleigh snap-back recoil into modes, centroid, and optional deliberate bead + neck satellites. */
	private injectSnapRecoil(
		px: number,
		py: number,
		tension: number,
		spawnBead: boolean,
		volumeFrac = 1
	): void {
		const spec = METABALL_MATERIALS[this.material];
		const omega0 = spec.omega0 * this.stiffness;
		const theta = bodyAngle(px, py, this.halfW, this.halfH);
		const gain = spec.recoilGain * clamp(tension, 0.2, 1.5) * clamp(0.6 + 0.4 * this.pull, 0.3, 1.6);

		// Negative radial velocity at the snapped neck pulls the tip sharply inward,
		// converting stored surface energy into a travelling Rayleigh-Lamb wave.
		this.addModeImpulse(theta, -0.24 * gain * omega0);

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
			const bvx = (px / dist) * R * 1.9 + this.ptrVx * 0.38;
			const bvy = (py / dist) * R * 1.9 + this.ptrVy * 0.38;
			const volScale = Math.sqrt(clamp(volumeFrac, MIN_DELIBERATE_VOLUME, 1.0));
			const br = Math.max(4.5, R * spec.satelliteSize * 0.86 * volScale);

			this.recordDroplet({
				kind: 'bead',
				x: bx,
				y: by,
				vx: bvx,
				vy: bvy,
				radius: br,
				lifetime: BEAD_LIFETIME,
				magneticScale: 1,
				dragScale: 1
			});

			// Plateau-Rayleigh neck satellite micro-droplets: a thinning bridge breaks at both
			// ends, leaving 1-2 tiny satellite beads along the snapped filament axis.
			const dRest = sdRoundRect(bx, by, this.halfW, this.halfH, this.radius);
			const { nx, ny, edgeX, edgeY } = this.closestBoundary(bx, by, Math.max(0, dRest));
			const neckDx = bx - edgeX;
			const neckDy = by - edgeY;
			const neckLen = Math.hypot(neckDx, neckDy);
			if (neckLen > 4) {
				const tanX = -ny;
				const tanY = nx;
				const satCount = volumeFrac >= 0.58 ? 2 : 1;
				for (let s = 0; s < satCount; s++) {
					const frac = satCount === 2 ? (s === 0 ? 0.36 : 0.64) : 0.48;
					const jitter = (this.nextRand() - 0.5) * 3.0;
					const sr = clamp(br * (s === 0 ? 0.34 : 0.25), 2.0, 3.8);
					this.recordDroplet({
						kind: 'satellite',
						x: edgeX + neckDx * frac + tanX * jitter,
						y: edgeY + neckDy * frac + tanY * jitter,
						vx: bvx * (0.28 + 0.14 * frac) + tanX * jitter * 18,
						vy: bvy * (0.28 + 0.14 * frac) + tanY * jitter * 18,
						radius: sr,
						lifetime: 1.05 + 0.25 * s,
						magneticScale: 0.45,
						dragScale: clamp(7.2 / sr, 1.3, 2.8)
					});
				}
			}

			// Temporary mass-conservation shrink on the button body (re-inflates over ~0.45s).
			const areaFrac = (br * br) / Math.max(120, this.halfW * this.halfH);
			this.massDeficit = clamp(this.massDeficit + areaFrac * 1.15, 0, 0.16);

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

	/** Inject a directional impulse across Rayleigh-Lamb modes m = 2..5 at perimeter angle `theta`. */
	private addModeImpulse(theta: number, baseVel: number): void {
		for (let i = 0; i < 4; i++) {
			const m = RAYLEIGH_MODES[i];
			const w = MODE_IMPULSE_WEIGHTS[i];
			this.va[i] += baseVel * w * Math.cos(m * theta);
			this.vb[i] += baseVel * w * Math.sin(m * theta);
		}
	}

	/**
	 * Zero-allocation live render view of current simulation state for `MetaballEngine`.
	 * Reuses internal buffers across frames; callers that keep older snapshots must use `snapshot()`.
	 */
	readRenderState(): MetaballPhysicsSnapshot {
		const snap = this.renderSnapBuf;
		for (let i = 0; i < 4; i++) {
			snap.modesA[i] = this.a[i];
			snap.modesB[i] = this.b[i];
		}
		snap.centroidX = this.cx;
		snap.centroidY = this.cy;
		snap.areaOffset = this.areaOffset;

		this.renderSatBuf[0].x = this.satX;
		this.renderSatBuf[0].y = this.satY;
		this.renderSatBuf[0].radius = this.satRadius;
		this.renderSatBuf[0].blendK = this.satBlendK;
		this.renderSatVelBuf[0].x = 0;
		this.renderSatVelBuf[0].y = 0;

		for (let i = 0; i < 3; i++) {
			const d = this.localDrops[i];
			const sat = this.renderSatBuf[i + 1];
			const vel = this.renderSatVelBuf[i + 1];
			sat.x = d?.x ?? 0;
			sat.y = d?.y ?? 0;
			sat.radius = d ? dropletCurrentRadius(d.baseRadius, d.mass) : 0;
			sat.blendK = 0;
			vel.x = d?.aeroVx ?? 0;
			vel.y = d?.aeroVy ?? 0;
		}

		const tx = this.reducedMotion ? 0 : clamp(this.cx * 0.28, -MAX_LABEL_SHIFT_PX, MAX_LABEL_SHIFT_PX);
		const ty = this.reducedMotion ? 0 : clamp(-this.cy * 0.28, -MAX_LABEL_SHIFT_PX, MAX_LABEL_SHIFT_PX);
		const squash = this.reducedMotion ? 0 : clamp(this.a[0] * 0.14, -MAX_LABEL_SQUASH, MAX_LABEL_SQUASH);
		this.renderLabelBuf.tx = Math.abs(tx) < 0.02 ? 0 : tx;
		this.renderLabelBuf.ty = Math.abs(ty) < 0.02 ? 0 : ty;
		this.renderLabelBuf.sx = Math.abs(squash) < 0.0005 ? 1 : 1 + squash;
		this.renderLabelBuf.sy = Math.abs(squash) < 0.0005 ? 1 : 1 - squash;

		const d0 = this.localDrops[0];
		snap.stretch = this.stretch;
		snap.drawnVolume = this.drawnVolume;
		snap.massDeficit = this.massDeficit;
		snap.hoverWeight = this.hoverWeight;
		snap.pointerX = this.pointerX;
		snap.pointerY = this.pointerY;
		snap.pinchCount = this.pinchCount;
		snap.splatterCount = this.splatterCount;
		snap.beadMass = d0?.mass ?? 0;
		snap.beadVelX = d0?.aeroVx ?? 0;
		snap.beadVelY = d0?.aeroVy ?? 0;
		snap.settled = this.settled;
		return snap;
	}

	/** Read an immutable copy of current simulation state (safe to compare across steps). */
	snapshot(): MetaballPhysicsSnapshot {
		const s = this.readRenderState();
		return {
			modesA: [s.modesA[0], s.modesA[1], s.modesA[2], s.modesA[3]],
			modesB: [s.modesB[0], s.modesB[1], s.modesB[2], s.modesB[3]],
			centroidX: s.centroidX,
			centroidY: s.centroidY,
			areaOffset: s.areaOffset,
			satellites: [
				{ ...s.satellites[0] },
				{ ...s.satellites[1] },
				{ ...s.satellites[2] },
				{ ...s.satellites[3] }
			],
			satelliteVelocities: [
				{ ...s.satelliteVelocities[0] },
				{ ...s.satelliteVelocities[1] },
				{ ...s.satelliteVelocities[2] },
				{ ...s.satelliteVelocities[3] }
			],
			label: { ...s.label },
			stretch: s.stretch,
			drawnVolume: s.drawnVolume,
			massDeficit: s.massDeficit,
			hoverWeight: s.hoverWeight,
			pointerX: s.pointerX,
			pointerY: s.pointerY,
			pinchCount: s.pinchCount,
			splatterCount: s.splatterCount,
			beadMass: s.beadMass,
			beadVelX: s.beadVelX,
			beadVelY: s.beadVelY,
			settled: s.settled
		};
	}

	/** Current half-extents and resolved corner radius (CSS px, reused buffer). */
	getGeometry(): { halfW: number; halfH: number; radius: number } {
		this.geomBuf.halfW = this.halfW;
		this.geomBuf.halfH = this.halfH;
		this.geomBuf.radius = this.radius;
		return this.geomBuf;
	}

	getPinchCount(): number {
		return this.pinchCount;
	}

	get hasActiveBead(): boolean {
		return this.localDrops.length > 0;
	}

	get isSettled(): boolean {
		return this.settled;
	}
}
