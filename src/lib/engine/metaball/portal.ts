/*
 * svelte-fluid — Floating viewport droplet portal (`escapeBounds: true`).
 *
 * Instance-owned (zero module-level GL state): acquires the shared `gl-host`
 * only while one or more pinched-off droplets are alive, renders them inside a
 * tight `position: fixed` bounding-box canvas moved via `translate3d`, and
 * tears down immediately once every droplet has evaporated so idle cost is 0.
 */
import type { MetaballLook, MetaballMaterial, MetaballTone, RGB, Vec2 } from '../engine-types.js';
import { subscribeFrame } from '../frame-scheduler.js';
import { acquireGlHost, releaseGlHost } from '../gl-host.js';
import type { GlHost, GlHostInstance } from '../gl-host.js';
import { canvasPixelSize } from '../resolution.js';
import { METABALL_MATERIALS, computeDropletMagneticAccel, resolvePinchGravity } from './physics.js';
import { METABALL_FS, METABALL_VS } from './shaders.js';

export interface PortalDropletSpawn {
	/** Initial viewport coordinates (DOM CSS px, x right, y DOWN). */
	x: number;
	y: number;
	/** Initial velocity (DOM CSS px/s, x right, y DOWN). */
	vx: number;
	vy: number;
	radius: number;
	look: MetaballLook;
	material: MetaballMaterial;
	tone: MetaballTone;
	accent: RGB;
	gravity: boolean | number | Vec2;
	pull: number;
	fluidSource: HTMLCanvasElement | null;
}

interface ActiveDroplet {
	x: number;
	y: number;
	vx: number;
	vy: number;
	aeroVx: number;
	aeroVy: number;
	baseRadius: number;
	mass: number;
	look: MetaballLook;
	material: MetaballMaterial;
	tone: MetaballTone;
	accent: RGB;
	gx: number;
	gy: number; // DOM CSS px/s² (positive y is DOWN)
	pull: number;
	fluidSource: HTMLCanvasElement | null;
}

const LOOK_ID: Record<MetaballLook, number> = {
	glass: 0,
	mercury: 1,
	gel: 2,
	fluid: 3
};

const BEAD_LIFETIME = 2.1;
const MAX_DROPS = 4;

function clamp(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

export class MetaballDropletPortal {
	private canvas: HTMLCanvasElement | null = null;
	private hostAdapter: GlHostInstance | null = null;
	private host: GlHost | null = null;
	private fluidTexture: WebGLTexture | null = null;
	private unsubscribe: (() => void) | null = null;
	private drops: ActiveDroplet[] = [];

	private pointerActive = false;
	private pointerX = 0;
	private pointerY = 0;
	private lastNow = 0;
	private elapsed = 0;
	private boxLeft = 0;
	private boxTop = 0;
	private boxW = 1;
	private boxH = 1;
	private dpr = 1;
	private lost = false;
	private disposed = false;

	private readonly satPosRad = new Float32Array(16);
	private readonly satVel = new Float32Array(8);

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
			look: spec.look,
			material: spec.material,
			tone: spec.tone,
			accent: { ...spec.accent },
			gx: g.gx,
			gy: -g.gy,
			pull: spec.pull,
			fluidSource: spec.fluidSource
		};

		if (this.drops.length >= MAX_DROPS) {
			this.drops.shift();
		}
		this.drops.push(drop);

		if (!this.ensureMounted()) {
			this.drops.length = 0;
			return false;
		}
		this.startLoop();
		return true;
	}

	/** Update gravity/pull/look live for droplets already in flight. */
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

	private ensureMounted(): boolean {
		if (this.canvas && this.host) return true;
		try {
			const c = document.createElement('canvas');
			c.setAttribute('aria-hidden', 'true');
			c.style.cssText =
				'position:fixed;top:0;left:0;pointer-events:none;z-index:9999;will-change:transform;display:block;';
			document.body.appendChild(c);
			const adapter: GlHostInstance = {
				canvas: c,
				onContextLost: () => {
					this.lost = true;
					this.fluidTexture = null;
				},
				onContextRestored: () => {
					this.lost = false;
				}
			};
			this.host = acquireGlHost(adapter);
			this.canvas = c;
			this.hostAdapter = adapter;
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

	private teardown(): void {
		this.unsubscribe?.();
		this.unsubscribe = null;
		const gl = this.host?.gl;
		if (this.fluidTexture && gl && !this.lost && !gl.isContextLost()) {
			gl.deleteTexture(this.fluidTexture);
		}
		this.fluidTexture = null;
		if (this.hostAdapter) {
			releaseGlHost(this.hostAdapter);
			this.hostAdapter = null;
		}
		this.host = null;
		if (this.canvas) {
			this.canvas.remove();
			this.canvas = null;
		}
	}

	private onFrame = (now: number): void => {
		const dt = this.lastNow ? Math.min((now - this.lastNow) / 1000, 1 / 20) : 1 / 60;
		this.lastNow = now;
		this.elapsed += dt;

		if (this.drops.length === 0 || !this.canvas || !this.host || !this.hostAdapter) {
			this.teardown();
			return;
		}

		const vw = window.innerWidth || 1280;
		const vh = window.innerHeight || 800;

		// Step every active droplet in viewport DOM coordinates (x right, y DOWN).
		for (let i = this.drops.length - 1; i >= 0; i--) {
			const d = this.drops[i];
			d.mass = Math.max(0, d.mass - dt / BEAD_LIFETIME);
			if (d.mass <= 0 || d.y > vh + 120 || d.y < -220 || d.x < -220 || d.x > vw + 220) {
				this.drops.splice(i, 1);
				continue;
			}

			const spec = METABALL_MATERIALS[d.material];
			const substeps = 2;
			const subDt = dt / substeps;
			const drag = Math.exp(-subDt * (1.1 + 0.9 * spec.zeta));

			for (let s = 0; s < substeps; s++) {
				let ax = d.gx;
				let ay = d.gy;

				if (this.pointerActive) {
					const mag = computeDropletMagneticAccel(this.pointerX - d.x, this.pointerY - d.y, d.pull);
					ax += mag.ax;
					ay += mag.ay;
				}

				d.vx = (d.vx + ax * subDt) * drag;
				d.vy = (d.vy + ay * subDt) * drag;
				d.x += d.vx * subDt;
				d.y += d.vy * subDt;
			}

			const aeroAlpha = 1 - Math.exp(-dt * 16);
			d.aeroVx += (d.vx - d.aeroVx) * aeroAlpha;
			d.aeroVy += (d.vy - d.aeroVy) * aeroAlpha;
		}

		if (this.drops.length === 0) {
			this.teardown();
			return;
		}

		// Compute tight bounding box around active droplet(s) + aerodynamic wake & drop shadow margin.
		let minX = Number.POSITIVE_INFINITY;
		let minY = Number.POSITIVE_INFINITY;
		let maxX = Number.NEGATIVE_INFINITY;
		let maxY = Number.NEGATIVE_INFINITY;
		for (const d of this.drops) {
			const r = d.baseRadius * Math.sqrt(d.mass);
			const margin = Math.max(36, r * 3.4 + 24);
			minX = Math.min(minX, d.x - margin);
			minY = Math.min(minY, d.y - margin);
			maxX = Math.max(maxX, d.x + margin);
			maxY = Math.max(maxY, d.y + margin);
		}

		const left = Math.max(0, Math.floor(minX));
		const top = Math.max(0, Math.floor(minY));
		const right = Math.min(vw, Math.ceil(maxX));
		const bottom = Math.min(vh, Math.ceil(maxY));
		const cssW = Math.max(16, right - left);
		const cssH = Math.max(16, bottom - top);

		// Cap DPR slightly if multiple far-apart droplets widen the bounding box.
		const nativeDpr = window.devicePixelRatio || 1;
		const dpr = cssW * cssH > 260_000 ? Math.min(nativeDpr, 1.25) : Math.min(nativeDpr, 2);
		const { width, height } = canvasPixelSize(cssW, cssH, dpr);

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
		this.dpr = dpr;

		if (this.lost) return;

		const ran = this.host.run(this.hostAdapter, (gl) => this.draw(gl, left, top, cssW, cssH));
		if (ran) {
			void this.host.present(this.hostAdapter);
		}
	};

	private draw(gl: WebGL2RenderingContext, left: number, top: number, cssW: number, cssH: number): void {
		const host = this.host;
		if (!host || this.drops.length === 0) return;

		const primary = this.drops[this.drops.length - 1];
		const prog = host.program('metaball', METABALL_VS, METABALL_FS);
		gl.useProgram(prog.program);
		gl.disable(gl.BLEND);

		const centerX = cssW * 0.5;
		const centerY = cssH * 0.5;

		const u = prog.uniforms;
		if (u.uCanvasSize) gl.uniform2f(u.uCanvasSize, cssW, cssH);
		if (u.uBodyCenter) gl.uniform2f(u.uBodyCenter, centerX, centerY);
		if (u.uBodyHalf) gl.uniform2f(u.uBodyHalf, Math.max(16, primary.baseRadius * 2), Math.max(16, primary.baseRadius * 2));
		if (u.uBodyRadius) gl.uniform1f(u.uBodyRadius, primary.baseRadius);
		if (u.uMinorR) gl.uniform1f(u.uMinorR, Math.max(8, primary.baseRadius * 1.45));
		if (u.uBodyEnabled) gl.uniform1f(u.uBodyEnabled, 0);
		if (u.uDpr) gl.uniform1f(u.uDpr, this.dpr);
		if (u.uShape) gl.uniform1i(u.uShape, 1);
		if (u.uLook) gl.uniform1i(u.uLook, LOOK_ID[primary.look]);
		if (u.uTone) gl.uniform1f(u.uTone, primary.tone === 'dark' ? 1 : 0);
		if (u.uFocus) gl.uniform1f(u.uFocus, 0);

		if (u.uModesA) gl.uniform4f(u.uModesA, 0, 0, 0, 0);
		if (u.uModesB) gl.uniform4f(u.uModesB, 0, 0, 0, 0);
		if (u.uCentroid) gl.uniform2f(u.uCentroid, 0, 0);
		if (u.uAreaOffset) gl.uniform1f(u.uAreaOffset, 0);

		this.satPosRad.fill(0);
		this.satVel.fill(0);
		for (let i = 0; i < Math.min(4, this.drops.length); i++) {
			const d = this.drops[i];
			const r = d.baseRadius * Math.sqrt(d.mass);
			// Convert viewport DOM (x, y) to box-centered GL CSS px (y UP).
			const gx = d.x - left - centerX;
			const gy = top + centerY - d.y;
			const o4 = i * 4;
			this.satPosRad[o4] = gx;
			this.satPosRad[o4 + 1] = gy;
			this.satPosRad[o4 + 2] = r;
			// Allow multiple droplets from rapid pinch-offs to smin-merge gracefully if they collide.
			this.satPosRad[o4 + 3] = i > 0 ? r * 0.9 : 0;
			const o2 = i * 2;
			this.satVel[o2] = d.aeroVx;
			this.satVel[o2 + 1] = -d.aeroVy; // flip DOM y-down velocity to GL y-up
		}
		if (u['uSatellites[0]']) gl.uniform4fv(u['uSatellites[0]'], this.satPosRad);
		else if (u.uSatellites) gl.uniform4fv(u.uSatellites, this.satPosRad);
		if (u['uSatVel[0]']) gl.uniform2fv(u['uSatVel[0]'], this.satVel);
		else if (u.uSatVel) gl.uniform2fv(u.uSatVel, this.satVel);

		if (u.uAccent) gl.uniform3f(u.uAccent, primary.accent.r, primary.accent.g, primary.accent.b);
		const ptrRelX = this.pointerX - left - centerX;
		const ptrRelY = top + centerY - this.pointerY;
		if (u.uPointer) gl.uniform2f(u.uPointer, ptrRelX, ptrRelY);
		if (u.uHover) gl.uniform1f(u.uHover, this.pointerActive ? 1 : 0);
		if (u.uTime) gl.uniform1f(u.uTime, this.elapsed);

		let hasFluid = 0;
		if (
			primary.look === 'fluid' &&
			primary.fluidSource &&
			primary.fluidSource.width > 0 &&
			primary.fluidSource.height > 0
		) {
			const tex = this.ensureFluidTexture(gl);
			if (tex) {
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, tex);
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

		if (u.uTextTex) gl.uniform1i(u.uTextTex, 1);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		if (u.uTextTexSize) gl.uniform2f(u.uTextTexSize, 1, 1);
		if (u.uHasTextTex) gl.uniform1f(u.uHasTextTex, 0);

		host.blit(null, true);
	}

	private ensureFluidTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
		if (this.fluidTexture) return this.fluidTexture;
		const tex = gl.createTexture();
		if (!tex) return null;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		this.fluidTexture = tex;
		return tex;
	}
}
