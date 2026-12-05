/*
 * svelte-fluid — Instanced floating viewport droplet portal (`escapeBounds: true`).
 *
 * Instance-owned (zero module-level GL state): renders up to 24 detached droplets
 * (big beads, Plateau-Rayleigh neck satellites, and high-speed rim splatter) in ONE
 * `drawElementsInstanced` call reusing `gl-host`'s shared unit quad VAO.
 *
 * Slash-performance architecture:
 * - Quantizes canvas dimensions in 128 CSS px grow-only buckets during a burst so
 *   backing textures and layout are not reallocated every frame.
 * - Keeps the overlay hidden (with 0% idle GPU / unsubscribed from frame-scheduler)
 *   for a 1.8 s idle grace window before releasing the host & DOM node, avoiding
 *   `compactSurface` backing-store thrash across repeated slashes.
 * - Caches viewport dimensions on passive `resize` instead of forcing layout inside rAF.
 */
import type { MetaballLook, MetaballMaterial, MetaballTone, RGB, Vec2 } from '../engine-types.js';
import { subscribeFrame } from '../frame-scheduler.js';
import { acquireGlHost, releaseGlHost } from '../gl-host.js';
import type { GlHost, GlHostInstance } from '../gl-host.js';
import { createLinearClampTexture, type ProgramWrap } from '../gl-utils.js';
import { canvasPixelSize } from '../resolution.js';
import {
	METABALL_LOOK_ID,
	METABALL_MATERIALS,
	dropletCurrentRadius,
	resolvePinchGravity,
	stepFloatingDroplet,
	type FloatingDropletState
} from './physics.js';
import { DROPLET_INSTANCED_FS, DROPLET_INSTANCED_VS, MAX_PORTAL_DROPS } from './shaders.js';

export interface PortalDropletSpawn {
	/** Initial viewport coordinates (DOM CSS px, x right, y DOWN). */
	x: number;
	y: number;
	/** Initial velocity (DOM CSS px/s, x right, y DOWN). */
	vx: number;
	vy: number;
	radius: number;
	/** Evaporation lifetime in seconds. Default 2.0. */
	lifetime?: number;
	/** Magnetic cursor coupling scale (1 for main beads, reduced for fine splatter). Default 1. */
	magneticScale?: number;
	/** Size-dependent aerodynamic drag multiplier. Default 1. */
	dragScale?: number;
	look: MetaballLook;
	material: MetaballMaterial;
	tone: MetaballTone;
	accent: RGB;
	gravity: boolean | number | Vec2;
	pull: number;
	fluidSource: HTMLCanvasElement | null;
}

interface ActiveDroplet extends FloatingDropletState {
	look: MetaballLook;
	material: MetaballMaterial;
	tone: MetaballTone;
	accent: RGB;
	gx: number;
	gy: number; // DOM CSS px/s² (positive y is DOWN)
	pull: number;
	fluidSource: HTMLCanvasElement | null;
}

const DEFAULT_LIFETIME = 2.0;
const SIZE_BUCKET_PX = 128;
const IDLE_GRACE_MS = 1800;

function bucketUp(px: number, cap: number): number {
	return Math.min(cap, Math.max(SIZE_BUCKET_PX, Math.ceil(px / SIZE_BUCKET_PX) * SIZE_BUCKET_PX));
}

export class MetaballDropletPortal {
	private canvas: HTMLCanvasElement | null = null;
	private hostAdapter: GlHostInstance | null = null;
	private host: GlHost | null = null;
	private programWrap: ProgramWrap | null = null;
	private fluidTexture: WebGLTexture | null = null;
	private unsubscribe: (() => void) | null = null;
	private graceTimer: ReturnType<typeof setTimeout> | null = null;
	private drops: ActiveDroplet[] = [];

	private pointerActive = false;
	private pointerX = 0;
	private pointerY = 0;
	private lastNow = 0;
	private elapsed = 0;
	private boxLeft = -9999;
	private boxTop = -9999;
	private boxW = 0;
	private boxH = 0;
	private dpr = 1;
	private viewW = 1280;
	private viewH = 800;
	private hidden = true;
	private resizeBound = false;
	private lost = false;
	private disposed = false;

	private readonly dropPosRad = new Float32Array(MAX_PORTAL_DROPS * 4);
	private readonly dropVel = new Float32Array(MAX_PORTAL_DROPS * 2);

	get active(): boolean {
		return this.drops.length > 0;
	}

	/** Live viewport pointer coordinates (DOM CSS px, y DOWN). */
	setPointer(clientX: number, clientY: number): void {
		if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
		this.pointerX = clientX;
		this.pointerY = clientY;
		this.pointerActive = true;
	}

	leavePointer(): void {
		this.pointerActive = false;
	}

	/** Spawn a detached aerodynamic droplet in viewport space. */
	spawn(spec: PortalDropletSpawn): boolean {
		if (this.disposed || typeof document === 'undefined' || !document.body) return false;
		this.clearGraceTimer();
		const g = resolvePinchGravity(spec.gravity);
		// resolvePinchGravity returns GL y-up; flip gy back to DOM y-down for viewport integration.
		const drop: ActiveDroplet = {
			x: spec.x,
			y: spec.y,
			vx: spec.vx,
			vy: spec.vy,
			aeroVx: spec.vx,
			aeroVy: spec.vy,
			baseRadius: spec.radius,
			mass: 1,
			lifetime: spec.lifetime && spec.lifetime > 0.1 ? spec.lifetime : DEFAULT_LIFETIME,
			magneticScale: spec.magneticScale ?? 1,
			dragScale: spec.dragScale ?? 1,
			look: spec.look,
			material: spec.material,
			tone: spec.tone,
			accent: { ...spec.accent },
			gx: g.gx,
			gy: -g.gy,
			pull: spec.pull,
			fluidSource: spec.fluidSource
		};

		if (this.drops.length >= MAX_PORTAL_DROPS) {
			this.drops.shift();
		}
		this.drops.push(drop);

		if (!this.ensureMounted()) {
			this.drops.length = 0;
			return false;
		}
		if (this.hidden && this.canvas) {
			this.canvas.style.visibility = 'visible';
			this.hidden = false;
		}
		this.startLoop();
		return true;
	}

	/** Update gravity/pull live for droplets already in flight. */
	updateDefaults(gravity: boolean | number | Vec2, pull: number): void {
		const g = resolvePinchGravity(gravity);
		for (const d of this.drops) {
			d.gx = g.gx;
			d.gy = -g.gy;
			d.pull = pull;
		}
	}

	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.drops.length = 0;
		this.teardown();
	}

	private onViewportResize = (): void => {
		if (typeof window === 'undefined') return;
		this.viewW = window.innerWidth || 1280;
		this.viewH = window.innerHeight || 800;
		this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
	};

	private clearGraceTimer(): void {
		if (this.graceTimer !== null) {
			clearTimeout(this.graceTimer);
			this.graceTimer = null;
		}
	}

	private ensureMounted(): boolean {
		if (this.canvas && this.host) return true;
		try {
			this.onViewportResize();
			if (typeof window !== 'undefined' && !this.resizeBound) {
				window.addEventListener('resize', this.onViewportResize, { passive: true });
				this.resizeBound = true;
			}
			const c = document.createElement('canvas');
			c.setAttribute('aria-hidden', 'true');
			c.style.cssText =
				'position:fixed;top:0;left:0;pointer-events:none;z-index:9999;will-change:transform;display:block;visibility:visible;';
			document.body.appendChild(c);
			const adapter: GlHostInstance = {
				canvas: c,
				onContextLost: () => {
					this.lost = true;
					this.fluidTexture = null;
					this.programWrap = null;
				},
				onContextRestored: () => {
					this.lost = false;
				}
			};
			this.host = acquireGlHost(adapter);
			this.canvas = c;
			this.hostAdapter = adapter;
			this.hidden = false;
			this.boxW = 0;
			this.boxH = 0;
			this.boxLeft = -9999;
			this.boxTop = -9999;
			return true;
		} catch {
			this.teardown();
			return false;
		}
	}

	private startLoop(): void {
		if (this.unsubscribe || this.disposed) return;
		this.lastNow = 0;
		this.unsubscribe = subscribeFrame(this.onFrame, () => this.teardown());
	}

	/** Stop animating immediately (0% idle GPU) and hold the overlay warm through the grace window. */
	private enterIdleGrace(): void {
		this.unsubscribe?.();
		this.unsubscribe = null;
		if (this.canvas && !this.hidden) {
			this.canvas.style.visibility = 'hidden';
			this.hidden = true;
		}
		this.clearGraceTimer();
		if (!this.disposed) {
			this.graceTimer = setTimeout(() => {
				this.graceTimer = null;
				if (this.drops.length === 0) this.teardown();
			}, IDLE_GRACE_MS);
		}
	}

	private teardown(): void {
		this.clearGraceTimer();
		this.unsubscribe?.();
		this.unsubscribe = null;
		if (this.resizeBound && typeof window !== 'undefined') {
			window.removeEventListener('resize', this.onViewportResize);
			this.resizeBound = false;
		}
		const gl = this.host?.gl;
		if (this.fluidTexture && gl && !this.lost && !gl.isContextLost()) {
			gl.deleteTexture(this.fluidTexture);
		}
		this.fluidTexture = null;
		this.programWrap = null;
		if (this.hostAdapter) {
			releaseGlHost(this.hostAdapter);
			this.hostAdapter = null;
		}
		this.host = null;
		if (this.canvas) {
			this.canvas.remove();
			this.canvas = null;
		}
		this.hidden = true;
		this.boxW = 0;
		this.boxH = 0;
	}

	private onFrame = (now: number): void => {
		const dt = this.lastNow ? Math.min((now - this.lastNow) / 1000, 1 / 20) : 1 / 60;
		this.lastNow = now;
		this.elapsed += dt;

		if (this.drops.length === 0 || !this.canvas || !this.host || !this.hostAdapter) {
			this.enterIdleGrace();
			return;
		}

		const vw = this.viewW;
		const vh = this.viewH;

		// Step every active droplet in viewport DOM coordinates (x right, y DOWN).
		for (let i = this.drops.length - 1; i >= 0; i--) {
			const d = this.drops[i];
			const spec = METABALL_MATERIALS[d.material];
			const alive = stepFloatingDroplet(
				d,
				dt,
				d.gx,
				d.gy,
				this.pointerActive,
				this.pointerX,
				this.pointerY,
				d.pull,
				spec.zeta
			);
			if (!alive || d.y > vh + 120 || d.y < -220 || d.x < -220 || d.x > vw + 220) {
				this.drops.splice(i, 1);
			}
		}

		if (this.drops.length === 0) {
			this.enterIdleGrace();
			return;
		}

		// Compute tight droplet span, then grow canvas in 128 CSS px buckets (never shrinking mid-burst)
		// so canvas backing textures and layout stay stable across frames.
		let minX = Number.POSITIVE_INFINITY;
		let minY = Number.POSITIVE_INFINITY;
		let maxX = Number.NEGATIVE_INFINITY;
		let maxY = Number.NEGATIVE_INFINITY;
		for (const d of this.drops) {
			const r = dropletCurrentRadius(d.baseRadius, d.mass);
			const margin = Math.max(24, r * 3.4 + 18);
			minX = Math.min(minX, d.x - margin);
			minY = Math.min(minY, d.y - margin);
			maxX = Math.max(maxX, d.x + margin);
			maxY = Math.max(maxY, d.y + margin);
		}

		const clampedLeft = Math.max(0, Math.floor(minX));
		const clampedTop = Math.max(0, Math.floor(minY));
		const clampedRight = Math.min(vw, Math.ceil(maxX));
		const clampedBottom = Math.min(vh, Math.ceil(maxY));
		const needW = Math.max(16, clampedRight - clampedLeft);
		const needH = Math.max(16, clampedBottom - clampedTop);

		const cssW = Math.min(vw, Math.max(this.boxW, bucketUp(needW, vw)));
		const cssH = Math.min(vh, Math.max(this.boxH, bucketUp(needH, vh)));
		const left = Math.max(0, Math.min(vw - cssW, clampedLeft));
		const top = Math.max(0, Math.min(vh - cssH, clampedTop));

		const { width, height } = canvasPixelSize(cssW, cssH, this.dpr);

		if (this.canvas.width !== width || this.canvas.height !== height) {
			this.canvas.width = width;
			this.canvas.height = height;
		}
		if (cssW !== this.boxW || cssH !== this.boxH) {
			this.canvas.style.width = `${cssW}px`;
			this.canvas.style.height = `${cssH}px`;
			this.boxW = cssW;
			this.boxH = cssH;
		}
		if (left !== this.boxLeft || top !== this.boxTop) {
			this.canvas.style.transform = `translate3d(${left}px, ${top}px, 0)`;
			this.boxLeft = left;
			this.boxTop = top;
		}

		if (this.lost) return;

		const ran = this.host.run(this.hostAdapter, (gl) => this.draw(gl, left, top, cssW, cssH, width, height));
		if (ran) {
			void this.host.present(this.hostAdapter);
		}
	};

	private draw(
		gl: WebGL2RenderingContext,
		left: number,
		top: number,
		cssW: number,
		cssH: number,
		pixelW: number,
		pixelH: number
	): void {
		const host = this.host;
		const count = Math.min(MAX_PORTAL_DROPS, this.drops.length);
		if (!host || count === 0) return;

		const primary = this.drops[this.drops.length - 1];
		if (!this.programWrap) {
			this.programWrap = host.program('metaball-droplet-instanced', DROPLET_INSTANCED_VS, DROPLET_INSTANCED_FS);
		}
		const prog = this.programWrap;
		gl.useProgram(prog.program);

		// Clear only this portal's active region of the shared backing surface to transparent.
		gl.enable(gl.SCISSOR_TEST);
		gl.scissor(0, 0, pixelW, pixelH);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.disable(gl.SCISSOR_TEST);

		// Premultiplied source-over blending for overlapping instanced droplet quads.
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		const u = prog.uniforms;
		if (u.uCanvasSize) gl.uniform2f(u.uCanvasSize, cssW, cssH);
		if (u.uDpr) gl.uniform1f(u.uDpr, this.dpr);
		if (u.uLook) gl.uniform1i(u.uLook, METABALL_LOOK_ID[primary.look]);
		if (u.uTone) gl.uniform1f(u.uTone, primary.tone === 'dark' ? 1 : 0);
		if (u.uAccent) gl.uniform3f(u.uAccent, primary.accent.r, primary.accent.g, primary.accent.b);
		if (u.uPointer) gl.uniform2f(u.uPointer, this.pointerX - left, cssH - (this.pointerY - top));
		if (u.uHover) gl.uniform1f(u.uHover, this.pointerActive ? 1 : 0);
		if (u.uTime) gl.uniform1f(u.uTime, this.elapsed);

		for (let i = 0; i < count; i++) {
			const d = this.drops[i];
			const r = dropletCurrentRadius(d.baseRadius, d.mass);
			const halfSpan = Math.max(22, r * 3.4 + 16);
			// Canvas-local GL CSS px (origin bottom-left, y UP).
			const cx = d.x - left;
			const cy = cssH - (d.y - top);
			const o4 = i * 4;
			this.dropPosRad[o4] = cx;
			this.dropPosRad[o4 + 1] = cy;
			this.dropPosRad[o4 + 2] = r;
			this.dropPosRad[o4 + 3] = halfSpan;
			const o2 = i * 2;
			this.dropVel[o2] = d.aeroVx;
			this.dropVel[o2 + 1] = -d.aeroVy; // flip DOM y-down velocity to GL y-up
		}
		if (u['uDropPosRad[0]']) gl.uniform4fv(u['uDropPosRad[0]'], this.dropPosRad);
		else if (u.uDropPosRad) gl.uniform4fv(u.uDropPosRad, this.dropPosRad);
		if (u['uDropVel[0]']) gl.uniform2fv(u['uDropVel[0]'], this.dropVel);
		else if (u.uDropVel) gl.uniform2fv(u.uDropVel, this.dropVel);

		let hasFluid = 0;
		if (
			primary.look === 'fluid' &&
			primary.fluidSource &&
			primary.fluidSource.width > 0 &&
			primary.fluidSource.height > 0
		) {
			if (!this.fluidTexture) this.fluidTexture = createLinearClampTexture(gl, 0);
			if (this.fluidTexture) {
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, this.fluidTexture);
				try {
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, primary.fluidSource);
					hasFluid = 1;
				} catch {
					hasFluid = 0;
				}
			}
		}
		if (u.uFluidTex) gl.uniform1i(u.uFluidTex, 0);
		if (hasFluid === 0) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, null);
		}
		if (u.uHasFluidTex) gl.uniform1f(u.uHasFluidTex, hasFluid);

		// One instanced draw call using gl-host's already-bound shared unit quad VAO.
		gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, count);
		gl.disable(gl.BLEND);
	}
}
