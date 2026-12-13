/*
 * svelte-fluid — pointer state and update helpers
 *
 * Every helper takes the current backbuffer width / height as explicit
 * arguments so multiple instances stay isolated.
 */

import { MAX_STROKE_SAMPLES_PER_FRAME, MAX_TOUCH_POINTERS } from './input-bounds.js';
import type { RGB } from './engine-types.js';

export interface Pointer {
	id: number;
	texcoordX: number;
	texcoordY: number;
	prevTexcoordX: number;
	prevTexcoordY: number;
	deltaX: number;
	deltaY: number;
	down: boolean;
	/** True only while a primary button or touch contact is physically held (never set by hover). */
	pressed: boolean;
	moved: boolean;
	color: RGB;
	/** Force multiplier for this pointer (pen pressure); 1 for everything else. */
	pressureScale: number;
	/** Queued stroke segments since the last frame: x, y, dx, dy per sample. */
	samples: Float32Array;
	sampleCount: number;
}

export function createPointer(): Pointer {
	return {
		id: -1,
		texcoordX: 0,
		texcoordY: 0,
		prevTexcoordX: 0,
		prevTexcoordY: 0,
		deltaX: 0,
		deltaY: 0,
		down: false,
		pressed: false,
		moved: false,
		color: { r: 0, g: 0, b: 0 },
		pressureScale: 1,
		samples: new Float32Array(4 * MAX_STROKE_SAMPLES_PER_FRAME),
		sampleCount: 0
	};
}

/** Pointer-down: snapshot the position, mark physically pressed, and assign a fresh color. */
export function updatePointerDownData(
	pointer: Pointer,
	id: number,
	posX: number,
	posY: number,
	canvasWidth: number,
	canvasHeight: number,
	color: RGB
): void {
	pointer.id = id;
	pointer.down = true;
	pointer.pressed = true;
	pointer.moved = false;
	pointer.texcoordX = posX / canvasWidth;
	pointer.texcoordY = 1.0 - posY / canvasHeight;
	pointer.prevTexcoordX = pointer.texcoordX;
	pointer.prevTexcoordY = pointer.texcoordY;
	pointer.deltaX = 0;
	pointer.deltaY = 0;
	pointer.sampleCount = 0;
	pointer.color = color;
}

/** Hover seed: start tracking deltas without marking a button/touch as pressed. */
export function seedHoverPointer(
	pointer: Pointer,
	id: number,
	posX: number,
	posY: number,
	canvasWidth: number,
	canvasHeight: number,
	color: RGB
): void {
	pointer.id = id;
	pointer.down = true;
	pointer.pressed = false;
	pointer.moved = false;
	pointer.pressureScale = 1;
	pointer.texcoordX = posX / canvasWidth;
	pointer.texcoordY = 1.0 - posY / canvasHeight;
	pointer.prevTexcoordX = pointer.texcoordX;
	pointer.prevTexcoordY = pointer.texcoordY;
	pointer.deltaX = 0;
	pointer.deltaY = 0;
	pointer.sampleCount = 0;
	pointer.color = color;
}

/** Drag in progress: update position and aspect-corrected delta. */
export function updatePointerMoveData(
	pointer: Pointer,
	posX: number,
	posY: number,
	canvasWidth: number,
	canvasHeight: number
): void {
	pointer.prevTexcoordX = pointer.texcoordX;
	pointer.prevTexcoordY = pointer.texcoordY;
	pointer.texcoordX = posX / canvasWidth;
	pointer.texcoordY = 1.0 - posY / canvasHeight;
	const aspectRatio = canvasWidth / canvasHeight;
	pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX, aspectRatio);
	pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY, aspectRatio);
	pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
}

/** Pointer up: clear both active-tracking and physically-pressed flags. */
export function updatePointerUpData(pointer: Pointer): void {
	pointer.down = false;
	pointer.pressed = false;
}

export function correctDeltaX(delta: number, aspectRatio: number): number {
	return aspectRatio < 1 ? delta * aspectRatio : delta;
}

export function correctDeltaY(delta: number, aspectRatio: number): number {
	return aspectRatio > 1 ? delta / aspectRatio : delta;
}

/**
 * Move the pointer and queue the segment for the next frame. Coalesced events
 * each add a sample; past the per-frame cap the last sample absorbs the rest
 * (position replaced, delta summed) so no force is lost and work stays bounded.
 */
export function recordPointerMove(
	pointer: Pointer,
	posX: number,
	posY: number,
	canvasWidth: number,
	canvasHeight: number
): void {
	updatePointerMoveData(pointer, posX, posY, canvasWidth, canvasHeight);
	if (pointer.deltaX === 0 && pointer.deltaY === 0) {
		pointer.moved = pointer.sampleCount > 0;
		return;
	}
	const s = pointer.samples;
	let i = pointer.sampleCount;
	if (i < MAX_STROKE_SAMPLES_PER_FRAME) {
		pointer.sampleCount++;
		i *= 4;
		s[i + 2] = pointer.deltaX;
		s[i + 3] = pointer.deltaY;
	} else {
		i = (MAX_STROKE_SAMPLES_PER_FRAME - 1) * 4;
		s[i + 2] += pointer.deltaX;
		s[i + 3] += pointer.deltaY;
	}
	s[i] = pointer.texcoordX;
	s[i + 1] = pointer.texcoordY;
	pointer.moved = true;
}

/** At most `max` items, evenly spaced, always keeping the first and last. */
export function boundCoalesced<T>(events: readonly T[], max: number): readonly T[] {
	const n = events.length;
	if (n <= max || max < 1) return max < 1 ? [] : events;
	if (max === 1) return [events[n - 1]];
	const out: T[] = [];
	for (let k = 0; k < max; k++) out.push(events[Math.round((k * (n - 1)) / (max - 1))]);
	return out;
}

/**
 * Pen pressure scales splat force 0.5x (light) to 1.5x (full); the default
 * pen pressure of 0.5 is neutral. Mouse/touch pressure is not meaningful
 * (constant or zero on many devices), so it never scales.
 */
export function pressureScale(pointerType: string, pressure: number): number {
	if (pointerType !== 'pen' || !Number.isFinite(pressure) || pressure <= 0) return 1;
	return 0.5 + Math.min(1, pressure);
}

/** Keep finite coordinates within a margin around the canvas; non-finite -> null. */
export function clampToCanvas(pos: number, size: number): number | null {
	if (!Number.isFinite(pos)) return null;
	return Math.max(-0.5 * size, Math.min(1.5 * size, pos));
}

/**
 * Reference `splatForce` / `stirForce` corresponding to a 1.0x stick-in-water
 * velocity target (matching cursor speed before Helmholtz pressure projection).
 */
export const REFERENCE_POINTER_FORCE = 2000;
/**
 * Exponential velocity-relaxation rate (1/s) under the pointer brush.
 * Composes identically across 60 Hz (~0.70/frame), 120 Hz (~0.45/frame), and
 * 240 Hz (~0.26/frame).
 */
export const STICK_COUPLING_RATE = 72;
export const DEFAULT_POINTER_DT = 1 / 60;
export const MIN_POINTER_DT = 1 / 240;
export const MAX_POINTER_DT = 1 / 20;

export interface PointerStickPlan {
	/** Per-sample mix factor for sequential point splats (0 = skip velocity injection). */
	blend: number;
	/** Whole-frame exponential coupling factor (`1 - exp(-k * dt)`) for capsule-batched splats. */
	frameBlend: number;
	/** Target fluid speed along each segment's tangent, in sim-grid texels/s. */
	targetSpeed: number;
	/** Total frame stroke length in sim-grid texels. */
	totalSimLength: number;
}

/**
 * Convert an aspect-corrected delta from `recordPointerMove` into raw sim-grid
 * texel displacement matching `advectionShader` (`coord = vUv - dt * u * texelSize`).
 */
export function pointerDeltaToSimTexels(
	deltaX: number,
	deltaY: number,
	aspectRatio: number,
	simWidth: number,
	simHeight: number,
	out: { x: number; y: number } = { x: 0, y: 0 }
): { x: number; y: number } {
	const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
	const rawDx = safeAspect < 1 ? deltaX / safeAspect : deltaX;
	const rawDy = safeAspect > 1 ? deltaY * safeAspect : deltaY;
	out.x = rawDx * simWidth;
	out.y = rawDy * simHeight;
	return out;
}

/**
 * Compute stick-in-water velocity relaxation parameters for one frame's queued
 * pointer stroke samples.
 *
 * Unlike additive velocity splatting (`u += F * dx`), relaxing `u` toward the
 * actual cursor velocity (`mix(u, v_target, weight * uBlend)`) prevents
 * multi-frame overlap overshoot on slow drags while keeping fast swipes crisp
 * and proportional, invariant to display refresh rate and mouse polling rate.
 */
export function computePointerStickPlan(
	samples: Float32Array,
	sampleCount: number,
	dt: number,
	aspectRatio: number,
	simWidth: number,
	simHeight: number,
	radius: number,
	force: number
): PointerStickPlan {
	if (
		sampleCount <= 0 ||
		!(force > 0) ||
		!Number.isFinite(force) ||
		!(radius > 0) ||
		!Number.isFinite(radius) ||
		!(simWidth > 0) ||
		!(simHeight > 0)
	) {
		return { blend: 0, frameBlend: 0, targetSpeed: 0, totalSimLength: 0 };
	}

	const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
	const pointerDt =
		Number.isFinite(dt) && dt >= MIN_POINTER_DT
			? Math.min(MAX_POINTER_DT, dt)
			: DEFAULT_POINTER_DT;

	let totalSimLength = 0;
	let totalP = 0;
	for (let i = 0; i < sampleCount; i++) {
		const dx = samples[4 * i + 2];
		const dy = samples[4 * i + 3];
		if (!Number.isFinite(dx) || !Number.isFinite(dy)) continue;
		const rawDx = safeAspect < 1 ? dx / safeAspect : dx;
		const rawDy = safeAspect > 1 ? dy * safeAspect : dy;
		totalSimLength += Math.hypot(rawDx * simWidth, rawDy * simHeight);
		totalP += Math.hypot(rawDx * safeAspect, rawDy);
	}

	if (!(totalSimLength > 0)) {
		return { blend: 0, frameBlend: 0, targetSpeed: 0, totalSimLength: 0 };
	}

	const gain = force / REFERENCE_POINTER_FORCE;
	const speedScale = gain < 1 ? Math.sqrt(gain) : gain;
	const couplingRate = STICK_COUPLING_RATE * (gain < 1 ? Math.sqrt(gain) : 1);
	const frameCoupling = 1 - Math.exp(-couplingRate * pointerDt);

	let blend = frameCoupling;
	if (sampleCount > 1) {
		const radiusUniform = safeAspect > 1 ? (radius / 100) * safeAspect : radius / 100;
		let overlap = sampleCount;
		if (radiusUniform > 0) {
			const avgStepP = totalP / sampleCount;
			const stepRatio = (avgStepP * avgStepP) / radiusUniform;
			const center = (sampleCount - 1) >> 1;
			overlap = 0;
			for (let k = 0; k < sampleCount; k++) {
				const d = k - center;
				overlap += Math.exp(-d * d * stepRatio);
			}
			overlap = Math.max(1, Math.min(sampleCount, overlap));
		}
		blend = 1 - Math.pow(1 - frameCoupling, 1 / overlap);
	}

	const frameSpeed = totalSimLength / pointerDt;
	const maxSpeed = Math.min(900, Math.max(240, 4.5 * Math.max(simWidth, simHeight)));
	const targetSpeed = Math.min(maxSpeed, frameSpeed * speedScale);
	return { blend, frameBlend: frameCoupling, targetSpeed, totalSimLength };
}

/**
 * Maps pointerIds to pointer slots. Slot 0 is the shared mouse/pen pointer
 * (hover, glass light); touches take slots 1..maxTouches, lowest free first.
 */
export class PointerSlots {
	private touches = new Map<number, number>();
	constructor(readonly maxTouches = MAX_TOUCH_POINTERS) {}

	/** Slot for this pointer, or -1 (unknown touch, or table full when `create`). */
	slotFor(pointerId: number, pointerType: string, create: boolean): number {
		if (pointerType !== 'touch') return 0;
		const existing = this.touches.get(pointerId);
		if (existing !== undefined) return existing;
		if (!create || this.touches.size >= this.maxTouches) return -1;
		const used = new Set(this.touches.values());
		let slot = 1;
		while (used.has(slot)) slot++;
		this.touches.set(pointerId, slot);
		return slot;
	}

	release(pointerId: number): void {
		this.touches.delete(pointerId);
	}

	clear(): void {
		this.touches.clear();
	}
}
