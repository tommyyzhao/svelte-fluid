/*
 * svelte-fluid — MetaballEngine
 *
 * Standalone framework-agnostic WebGL2 renderer for Rayleigh-Lamb metaball
 * buttons on the shared `gl-host` context. Zero Svelte imports; GL-type-neutral
 * public API. All DOM coordinates enter in CSS px (x right, y down, origin at
 * the canvas's top-left) and are converted once to center-relative GL y-up.
 */
import type {
	MetaballConfig,
	MetaballEngineOptions,
	MetaballLabelTransform,
	MetaballLook,
	MetaballMaterial,
	MetaballRect,
	MetaballShape,
	MetaballTone,
	RGB,
	Vec2
} from '../engine-types.js';
import { createFrameGate, subscribeFrame } from '../frame-scheduler.js';
import { trackFps, untrackFps } from '../fps-debug.js';
import { acquireGlHost, releaseGlHost } from '../gl-host.js';
import type { GlHost, GlHostInstance } from '../gl-host.js';
import { createLinearClampTexture, type ProgramWrap } from '../gl-utils.js';
import { notifyHost } from '../notify-host.js';
import { canvasPixelSize } from '../resolution.js';
import {
	DEFAULT_PINCH_SPEED_THRESHOLD,
	METABALL_LOOK_ID,
	MetaballPhysics,
	type MetaballPhysicsSnapshot
} from './physics.js';
import { MetaballDropletPortal } from './portal.js';
import { DROPLET_INSTANCED_FS, DROPLET_INSTANCED_VS, METABALL_FS, METABALL_VS } from './shaders.js';

interface ResolvedConfig {
	material: MetaballMaterial;
	look: MetaballLook;
	cursorMode: 'attract' | 'repel';
	shape: MetaballShape;
	tone: MetaballTone;
	pinchOff: boolean;
	splatter: boolean;
	pinchSpeedThreshold: number;
	gravity: boolean | number | Vec2;
	escapeBounds: boolean;
	accent: RGB;
	rect: MetaballRect;
	radius: number | undefined;
	stiffness: number;
	damping: number;
	pull: number;
	bleed: number;
	focus: boolean;
	reducedMotion: boolean;
}

const DEFAULT_ACCENT: Record<MetaballLook, RGB> = {
	glass: { r: 0.42, g: 0.72, b: 0.98 },
	mercury: { r: 0.84, g: 0.9, b: 0.98 },
	gel: { r: 0.14, g: 0.54, b: 0.96 },
	fluid: { r: 0.22, g: 0.62, b: 0.96 }
};

const SHAPE_ID: Record<MetaballShape, number> = {
	pill: 0,
	circle: 1,
	squircle: 2,
	rounded: 3
};

function rectEqual(a: MetaballRect, b: MetaballRect): boolean {
	return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

function gravityEqual(a: boolean | number | Vec2, b: boolean | number | Vec2): boolean {
	if (a === b) return true;
	if (typeof a === 'object' && typeof b === 'object') {
		return a.x === b.x && a.y === b.y;
	}
	return false;
}

function rgbEqual(a: RGB, b: RGB): boolean {
	return a.r === b.r && a.g === b.g && a.b === b.b;
}

function labelEqual(a: MetaballLabelTransform, b: MetaballLabelTransform): boolean {
	return (
		Math.abs(a.tx - b.tx) < 0.01 &&
		Math.abs(a.ty - b.ty) < 0.01 &&
		Math.abs(a.sx - b.sx) < 0.0004 &&
		Math.abs(a.sy - b.sy) < 0.0004
	);
}

export class MetaballEngine {
	readonly canvas: HTMLCanvasElement;
	private readonly options: MetaballEngineOptions;
	private readonly hostAdapter: GlHostInstance;
	private host: GlHost | null;
	private readonly physics = new MetaballPhysics();
	private readonly portal = new MetaballDropletPortal();
	private config: ResolvedConfig;
	private customAccent = false;

	private cssWidth = 220;
	private cssHeight = 132;
	private dpr = 1;
	private dirty = true;
	private visible = true;
	private lost = false;
	private failed = false;
	private disposed = false;
	private frames = 0;
	private elapsed = 0;
	private lastNow = 0;
	private unsubscribe: (() => void) | null = null;
	private lastLabel: MetaballLabelTransform = { tx: 0, ty: 0, sx: 1, sy: 1 };

	private fluidSource: HTMLCanvasElement | null = null;
	private fluidTexture: WebGLTexture | null = null;
	private fluidLive = false;
	private readonly fluidIdleGate = createFrameGate(30);
	private textReliefSource: HTMLCanvasElement | null = null;
	private textReliefTexture: WebGLTexture | null = null;
	private textReliefDirty = false;
	private programWrap: ProgramWrap | null = null;
	private hasCanvasOrigin = false;
	private canvasOriginX = 0;
	private canvasOriginY = 0;
	private fps = null as ReturnType<typeof trackFps>;

	// Reusable uniform buffers (zero per-frame heap churn).
	private readonly satUniform = new Float32Array(16);
	private readonly satVelUniform = new Float32Array(8);

	constructor(options: MetaballEngineOptions) {
		this.options = options;
		this.canvas = options.canvas;
		const cfg = options.config ?? {};
		const look: MetaballLook = cfg.look ?? 'glass';
		this.customAccent = cfg.accent !== undefined;
		this.config = {
			material: cfg.material ?? 'water',
			look,
			cursorMode: cfg.cursorMode ?? 'attract',
			shape: cfg.shape ?? 'pill',
			tone: cfg.tone ?? 'light',
			pinchOff: cfg.pinchOff ?? true,
			splatter: cfg.splatter ?? true,
			pinchSpeedThreshold: cfg.pinchSpeedThreshold ?? DEFAULT_PINCH_SPEED_THRESHOLD,
			gravity: cfg.gravity ?? false,
			escapeBounds: cfg.escapeBounds ?? true,
			accent: cfg.accent ? { ...cfg.accent } : { ...DEFAULT_ACCENT[look] },
			rect: cfg.rect ? { ...cfg.rect } : { x: 56, y: 56, width: 132, height: 44 },
			radius: cfg.radius,
			stiffness: cfg.stiffness ?? 1,
			damping: cfg.damping ?? 1,
			pull: cfg.pull ?? 1,
			bleed: cfg.bleed ?? 56,
			focus: cfg.focus ?? false,
			reducedMotion: cfg.reducedMotion ?? false
		};

		this.syncPhysicsConfig();

		// Private adapter keeps GlHostInstance (and WebGL types) out of the public class signature.
		this.hostAdapter = {
			canvas: this.canvas,
			onContextLost: () => this.handleContextLost(),
			onContextRestored: () => this.handleContextRestored()
		};
		this.host = acquireGlHost(this.hostAdapter);
		// Start links now without waiting on them: the body program for the first
		// frame (onFrame skips frames until it is ready) and the droplet portal so
		// the first slash never hitches.
		try {
			this.host.prefetch(...this.programArgs());
			if (this.config.escapeBounds && this.config.pinchOff) {
				this.host.prefetch('metaball-droplet-instanced', DROPLET_INSTANCED_VS, DROPLET_INSTANCED_FS);
			}
			// Start compiling now, not at the end of this task.
			this.host.gl.flush();
		} catch {
			// Non-fatal (host lost at construction): programs link on first use after restore.
		}
		this.fps = trackFps(this.canvas);
		this.invalidate();
	}

	/** Number of rendered frames (observability / tests). */
	get frameCount(): number {
		return this.frames;
	}

	/** True while subscribed to the shared frame scheduler. */
	get running(): boolean {
		return this.unsubscribe !== null;
	}

	/** True when all droplet waves and tether motion have settled to rest. */
	get settled(): boolean {
		return this.physics.isSettled && !this.dirty;
	}

	/** Number of Plateau-Rayleigh pinch-offs triggered since construction. */
	get pinchCount(): number {
		return this.physics.getPinchCount();
	}

	/** True while a pinched-off satellite droplet still has remaining mass in flight. */
	get hasActiveBead(): boolean {
		return this.physics.hasActiveBead || this.portal.active;
	}

	/** Update any subset of configuration fields live (`undefined` preserves previous value). */
	setConfig(patch: MetaballConfig): void {
		if (this.disposed) return;
		const prev = this.config;
		let changed = false;

		if (patch.material !== undefined && patch.material !== prev.material) {
			prev.material = patch.material;
			changed = true;
		}
		if (patch.look !== undefined && patch.look !== prev.look) {
			prev.look = patch.look;
			this.programWrap = null;
			if (!this.customAccent && patch.accent === undefined) {
				prev.accent = { ...DEFAULT_ACCENT[patch.look] };
			}
			changed = true;
		}
		if (patch.cursorMode !== undefined && patch.cursorMode !== prev.cursorMode) {
			prev.cursorMode = patch.cursorMode;
			changed = true;
		}
		if (patch.shape !== undefined && patch.shape !== prev.shape) {
			prev.shape = patch.shape;
			changed = true;
		}
		if (patch.tone !== undefined && patch.tone !== prev.tone) {
			prev.tone = patch.tone;
			changed = true;
		}
		if (patch.pinchOff !== undefined && patch.pinchOff !== prev.pinchOff) {
			prev.pinchOff = patch.pinchOff;
			changed = true;
		}
		if (patch.splatter !== undefined && patch.splatter !== prev.splatter) {
			prev.splatter = patch.splatter;
			changed = true;
		}
		if (patch.pinchSpeedThreshold !== undefined && patch.pinchSpeedThreshold !== prev.pinchSpeedThreshold) {
			prev.pinchSpeedThreshold = patch.pinchSpeedThreshold;
			changed = true;
		}
		if (patch.gravity !== undefined && !gravityEqual(patch.gravity, prev.gravity)) {
			prev.gravity = typeof patch.gravity === 'object' ? { ...patch.gravity } : patch.gravity;
			this.portal.updateDefaults(prev.gravity, prev.pull);
			changed = true;
		}
		if (patch.escapeBounds !== undefined && patch.escapeBounds !== prev.escapeBounds) {
			prev.escapeBounds = patch.escapeBounds;
			changed = true;
		}
		if (patch.accent !== undefined) {
			this.customAccent = true;
			if (!rgbEqual(patch.accent, prev.accent)) {
				prev.accent = { ...patch.accent };
				changed = true;
			}
		}
		if (patch.rect !== undefined && !rectEqual(patch.rect, prev.rect)) {
			prev.rect = { ...patch.rect };
			changed = true;
		}
		if (patch.radius !== undefined && patch.radius !== prev.radius) {
			prev.radius = patch.radius;
			changed = true;
		}
		if (patch.stiffness !== undefined && patch.stiffness !== prev.stiffness) {
			prev.stiffness = patch.stiffness;
			changed = true;
		}
		if (patch.damping !== undefined && patch.damping !== prev.damping) {
			prev.damping = patch.damping;
			changed = true;
		}
		if (patch.pull !== undefined && patch.pull !== prev.pull) {
			prev.pull = patch.pull;
			this.portal.updateDefaults(prev.gravity, prev.pull);
			changed = true;
		}
		if (patch.bleed !== undefined && patch.bleed !== prev.bleed) {
			prev.bleed = patch.bleed;
			changed = true;
		}
		if (patch.focus !== undefined && patch.focus !== prev.focus) {
			prev.focus = patch.focus;
			changed = true;
		}
		if (patch.reducedMotion !== undefined && patch.reducedMotion !== prev.reducedMotion) {
			prev.reducedMotion = patch.reducedMotion;
			changed = true;
		}

		if (changed) {
			this.syncPhysicsConfig();
			this.invalidate();
		}
	}

	/** Size the visible canvas in CSS px and device pixel ratio. */
	resize(cssWidth: number, cssHeight: number, devicePixelRatio = 1): void {
		if (this.disposed || !(cssWidth > 0 && cssHeight > 0)) return;
		const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
		const { width, height } = canvasPixelSize(cssWidth, cssHeight, dpr);
		if (
			width === this.canvas.width &&
			height === this.canvas.height &&
			cssWidth === this.cssWidth &&
			cssHeight === this.cssHeight &&
			dpr === this.dpr
		) {
			return;
		}
		this.canvas.width = width;
		this.canvas.height = height;
		this.cssWidth = cssWidth;
		this.cssHeight = cssHeight;
		this.dpr = dpr;
		this.invalidate();
	}

	/** Update pointer coordinates in DOM CSS px relative to the canvas's top-left corner. */
	setPointer(domX: number, domY: number, timestampMs?: number): void {
		if (this.disposed || this.failed) return;
		const { cx, cy } = this.domToBody(domX, domY);
		const wasSettled = this.physics.isSettled;
		this.physics.setPointer(cx, cy, timestampMs);
		if (!wasSettled || !this.physics.isSettled) {
			this.invalidate();
		}
	}

	/**
	 * Update both canvas-relative and viewport pointer coordinates in one call,
	 * caching the canvas viewport origin (`clientX - domX`) so droplet spawns inside
	 * rAF never force synchronous layout via `getBoundingClientRect()`.
	 */
	setPointerWithViewport(
		domX: number,
		domY: number,
		clientX: number,
		clientY: number,
		timestampMs?: number
	): void {
		if (this.disposed || this.failed) return;
		if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
			this.portal.setPointer(clientX, clientY);
			if (Number.isFinite(domX) && Number.isFinite(domY)) {
				this.canvasOriginX = clientX - domX;
				this.canvasOriginY = clientY - domY;
				this.hasCanvasOrigin = true;
			}
		}
		this.setPointer(domX, domY, timestampMs);
	}

	/** Update live viewport pointer coordinates (DOM CSS px) for floating escaped droplets. */
	setViewportPointer(clientX: number, clientY: number): void {
		if (this.disposed || this.failed) return;
		this.portal.setPointer(clientX, clientY);
	}

	/** Signal that the pointer left the button's interaction zone (or browser window when `windowLeft` is true). */
	leavePointer(windowLeft = false): void {
		if (this.disposed || this.failed) return;
		this.physics.leavePointer();
		if (windowLeft) this.portal.leavePointer();
		this.invalidate();
	}

	/** Trigger a contact-point capillary impulse at DOM CSS px (canvas-relative). */
	impulse(domX: number, domY: number, strength = 1): void {
		if (this.disposed || this.failed) return;
		const { cx, cy } = this.domToBody(domX, domY);
		this.physics.impulse(cx, cy, strength);
		this.invalidate();
	}

	/**
	 * Attach or detach a live fluid canvas source sampled by `look: 'fluid'`.
	 * While attached with `live = true`, the metaball continuously composites the
	 * fluid inside its deforming SDF silhouette.
	 */
	setFluidSource(source: HTMLCanvasElement | null, live = Boolean(source)): void {
		if (this.disposed) return;
		this.fluidSource = source;
		this.fluidLive = Boolean(source) && live;
		if (!source) this.freeFluidTexture();
		this.invalidate();
	}

	/**
	 * Attach or detach a pre-rasterized RGB label relief canvas for imprinted
	 * liquid-metal typography (`look: 'mercury'`).
	 */
	setTextRelief(source: HTMLCanvasElement | null): void {
		if (this.disposed) return;
		this.textReliefSource = source;
		this.textReliefDirty = Boolean(source);
		if (!source) this.freeTextReliefTexture();
		this.invalidate();
	}

	/** Toggle visibility (IntersectionObserver): offscreen instances schedule zero frames. */
	setVisible(visible: boolean): void {
		this.visible = visible;
		this.schedule();
	}

	/** Current clamped DOM label transform (x right, y down). */
	getLabelTransform(): MetaballLabelTransform {
		return { ...this.physics.readRenderState().label };
	}

	/**
	 * Deterministic fixed-step render helper for tests and benchmarks.
	 * Steps `frames` times at 1/60 s and presents the final frame.
	 */
	advance(frames = 1): Promise<void> {
		let drawn = false;
		const count = Math.max(1, Math.floor(frames));
		for (let i = 0; i < count; i++) {
			drawn = this.tick(1 / 60, i === count - 1) || drawn;
		}
		return drawn && this.host && !this.lost ? this.host.present(this.hostAdapter) : Promise.resolve();
	}

	/**
	 * @internal Test hook: render current state to the host drawing buffer and read RGBA bytes
	 * (rows bottom-up, premultiplied sRGB).
	 */
	readPixels(): { width: number; height: number; data: Uint8Array } {
		const w = Math.max(1, this.canvas.width);
		const h = Math.max(1, this.canvas.height);
		const data = new Uint8Array(w * h * 4);
		this.host?.run(this.hostAdapter, (gl) => {
			this.draw(gl, this.physics.readRenderState());
			gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
		});
		return { width: w, height: h, data };
	}

	/** Dispose engine resources and release the shared GL host reference. Never calls loseContext(). */
	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		untrackFps(this.fps);
		this.stop();
		this.portal.dispose();
		this.freeFluidTexture();
		this.freeTextReliefTexture();
		this.fluidSource = null;
		this.fluidLive = false;
		this.textReliefSource = null;
		releaseGlHost(this.hostAdapter);
		this.host = null;
	}

	private canUsePortal(): boolean {
		return (
			this.config.escapeBounds &&
			!this.config.reducedMotion &&
			this.canvas.isConnected &&
			typeof document !== 'undefined' &&
			Boolean(document.body)
		);
	}

	private syncPhysicsConfig(): void {
		const { rect } = this.config;
		this.physics.configure(
			{
				material: this.config.material,
				cursorMode: this.config.cursorMode,
				shape: this.config.shape,
				pinchOff: this.config.pinchOff,
				splatter: this.config.splatter,
				pinchSpeedThreshold: this.config.pinchSpeedThreshold,
				gravity: this.config.gravity,
				radius: this.config.radius,
				stiffness: this.config.stiffness,
				damping: this.config.damping,
				pull: this.config.pull,
				bleed: this.config.bleed,
				reducedMotion: this.config.reducedMotion
			},
			Math.max(4, rect.width * 0.5),
			Math.max(4, rect.height * 0.5)
		);
	}

	/** Convert DOM CSS px (canvas top-left, y DOWN) to button-centered CSS px (y UP). */
	private domToBody(domX: number, domY: number): { cx: number; cy: number } {
		const { rect } = this.config;
		const bodyCenterX = rect.x + rect.width * 0.5;
		const bodyCenterY = rect.y + rect.height * 0.5;
		return {
			cx: domX - bodyCenterX,
			cy: bodyCenterY - domY
		};
	}

	private invalidate(): void {
		this.dirty = true;
		this.schedule();
	}

	private shouldAnimate(): boolean {
		const fluidNeedsTick = this.config.look === 'fluid' && this.fluidLive && !this.config.reducedMotion;
		return this.dirty || !this.physics.isSettled || fluidNeedsTick;
	}

	private schedule(): void {
		const active = !this.disposed && !this.lost && !this.failed && this.visible && this.shouldAnimate();
		if (active && !this.unsubscribe) {
			this.lastNow = 0;
			this.unsubscribe = subscribeFrame(this.onFrame, (error) => this.fail(error));
		} else if (!active) {
			this.stop();
		}
	}

	private stop(): void {
		this.unsubscribe?.();
		this.unsubscribe = null;
		this.fluidIdleGate.reset();
	}

	private onFrame = (now: number): void => {
		// When the droplet body is completely settled and only mirroring an idle fluid
		// core texture, pace texImage2D + present to 30 Hz so resting buttons stay cheap.
		const idleFluidOnly =
			this.physics.isSettled &&
			!this.dirty &&
			this.config.look === 'fluid' &&
			this.fluidLive &&
			!this.config.reducedMotion;
		if (idleFluidOnly) {
			if (!this.fluidIdleGate.shouldSubmit(now, 30)) {
				this.schedule();
				return;
			}
		} else {
			this.fluidIdleGate.reset();
		}
		// Never block the frame on a cold shader link; the first frame waits instead.
		if (!this.programWrap && this.host && !this.lost && !this.host.ready(...this.programArgs())) {
			this.schedule();
			return;
		}
		const dt = this.lastNow ? Math.min((now - this.lastNow) / 1000, 1 / 20) : 1 / 60;
		this.lastNow = now;
		if (this.tick(dt, true) && this.host && !this.lost) {
			void this.host.present(this.hostAdapter);
			if (this.fps) this.fps.p++;
		}
		this.schedule();
	};

	private tick(dt: number, render: boolean): boolean {
		const host = this.host;
		if (!host || this.lost || this.failed || this.disposed) return false;
		if (!(this.canvas.width > 0 && this.canvas.height > 0)) return false;

		this.elapsed += dt;
		const usePortal = this.canUsePortal();
		this.physics.setExternalBeadPortal(usePortal);
		this.physics.step(dt);

		const spawns = this.physics.consumeDropletSpawns();
		if (usePortal && spawns.length > 0) {
			let cLeft = this.canvasOriginX;
			let cTop = this.canvasOriginY;
			if (!this.hasCanvasOrigin) {
				const cRect = this.canvas.getBoundingClientRect();
				cLeft = cRect.left;
				cTop = cRect.top;
			}
			const { rect } = this.config;
			const originX = cLeft + rect.x + rect.width * 0.5;
			const originY = cTop + rect.y + rect.height * 0.5;
			for (const drop of spawns) {
				this.portal.spawn({
					x: originX + drop.x,
					y: originY - drop.y,
					vx: drop.vx,
					vy: -drop.vy, // flip GL y-up velocity to DOM y-down
					radius: drop.radius,
					lifetime: drop.lifetime,
					magneticScale: drop.magneticScale,
					dragScale: drop.dragScale,
					look: this.config.look,
					material: this.config.material,
					tone: this.config.tone,
					accent: this.config.accent,
					gravity: this.config.gravity,
					pull: this.config.pull,
					fluidSource: this.fluidSource
				});
			}
		}

		const pinch = this.physics.consumePinchOff();
		if (pinch) {
			notifyHost(this.options.onPinchOff, 'onPinchOff', { angle: pinch.angle, count: pinch.count });
		}

		const snap = this.physics.readRenderState();
		if (!labelEqual(snap.label, this.lastLabel)) {
			this.lastLabel = { ...snap.label };
			notifyHost(this.options.onLabelTransform, 'onLabelTransform', this.lastLabel);
		}

		if (render) {
			const ran = host.run(this.hostAdapter, (gl) => {
				this.draw(gl, snap);
				if (this.fps) this.fps.s++;
			});
			if (!ran) return false;
			this.frames++;
		}
		this.dirty = false;
		return render;
	}

	private draw(gl: WebGL2RenderingContext, snap: MetaballPhysicsSnapshot): void {
		const host = this.host;
		if (!host) return;

		if (!this.programWrap) {
			this.programWrap = host.program(...this.programArgs());
		}
		const prog = this.programWrap;
		const geom = this.physics.getGeometry();
		const { rect, shape, look, tone, accent, focus } = this.config;

		// Button center in GL CSS px (origin bottom-left, y UP).
		const centerX = rect.x + rect.width * 0.5;
		const centerY = this.cssHeight - (rect.y + rect.height * 0.5);

		gl.useProgram(prog.program);
		gl.disable(gl.BLEND);

		const u = prog.uniforms;
		if (u.uCanvasSize) gl.uniform2f(u.uCanvasSize, this.cssWidth, this.cssHeight);
		if (u.uBodyCenter) gl.uniform2f(u.uBodyCenter, centerX, centerY);
		if (u.uBodyHalf) gl.uniform2f(u.uBodyHalf, geom.halfW, geom.halfH);
		if (u.uBodyRadius) gl.uniform1f(u.uBodyRadius, geom.radius);
		if (u.uMinorR) gl.uniform1f(u.uMinorR, Math.max(4, Math.min(geom.halfW, geom.halfH)));
		if (u.uDpr) gl.uniform1f(u.uDpr, this.dpr);
		if (u.uShape) gl.uniform1i(u.uShape, SHAPE_ID[shape]);
		if (u.uLook) gl.uniform1i(u.uLook, METABALL_LOOK_ID[look]);
		if (u.uTone) gl.uniform1f(u.uTone, tone === 'dark' ? 1 : 0);
		if (u.uFocus) gl.uniform1f(u.uFocus, focus ? 1 : 0);

		if (u.uModesA) gl.uniform4f(u.uModesA, snap.modesA[0], snap.modesA[1], snap.modesA[2], snap.modesA[3]);
		if (u.uModesB) gl.uniform4f(u.uModesB, snap.modesB[0], snap.modesB[1], snap.modesB[2], snap.modesB[3]);
		if (u.uCentroid) gl.uniform2f(u.uCentroid, snap.centroidX, snap.centroidY);
		if (u.uAreaOffset) gl.uniform1f(u.uAreaOffset, snap.areaOffset);

		for (let i = 0; i < 4; i++) {
			const s = snap.satellites[i];
			const o = i * 4;
			this.satUniform[o] = s.x;
			this.satUniform[o + 1] = s.y;
			this.satUniform[o + 2] = s.radius;
			this.satUniform[o + 3] = s.blendK;
		}
		if (u['uSatellites[0]']) gl.uniform4fv(u['uSatellites[0]'], this.satUniform);
		else if (u.uSatellites) gl.uniform4fv(u.uSatellites, this.satUniform);

		for (let i = 0; i < 4; i++) {
			const v = snap.satelliteVelocities[i];
			const o = i * 2;
			this.satVelUniform[o] = v.x;
			this.satVelUniform[o + 1] = v.y;
		}
		if (u['uSatVel[0]']) gl.uniform2fv(u['uSatVel[0]'], this.satVelUniform);
		else if (u.uSatVel) gl.uniform2fv(u.uSatVel, this.satVelUniform);

		if (u.uAccent) gl.uniform3f(u.uAccent, accent.r, accent.g, accent.b);
		if (u.uPointer) gl.uniform2f(u.uPointer, snap.pointerX, snap.pointerY);
		if (u.uHover) gl.uniform1f(u.uHover, snap.hoverWeight);
		if (u.uTime) gl.uniform1f(u.uTime, this.elapsed);

		let hasFluid = 0;
		if (look === 'fluid' && this.fluidSource && this.fluidSource.width > 0 && this.fluidSource.height > 0) {
			if (!this.fluidTexture) this.fluidTexture = createLinearClampTexture(gl, 0);
			if (this.fluidTexture) {
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, this.fluidTexture);
				try {
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fluidSource);
					hasFluid = 1;
				} catch {
					// Source canvas may be transitioning; keep procedural fallback cleanly.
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

		let hasText = 0;
		if (look === 'mercury' && this.textReliefSource && this.textReliefSource.width > 0 && this.textReliefSource.height > 0) {
			if (!this.textReliefTexture) this.textReliefTexture = createLinearClampTexture(gl, 1);
			if (this.textReliefTexture) {
				gl.activeTexture(gl.TEXTURE1);
				gl.bindTexture(gl.TEXTURE_2D, this.textReliefTexture);
				if (this.textReliefDirty) {
					try {
						gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.textReliefSource);
						this.textReliefDirty = false;
					} catch {
						// Retry on next frame if source isn't ready.
					}
				}
				if (!this.textReliefDirty) {
					hasText = 1;
					if (u.uTextTexSize) gl.uniform2f(u.uTextTexSize, this.textReliefSource.width, this.textReliefSource.height);
				}
			}
		}
		if (u.uTextTex) gl.uniform1i(u.uTextTex, 1);
		if (hasText === 0) {
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, null);
			if (u.uTextTexSize) gl.uniform2f(u.uTextTexSize, 1, 1);
		}
		if (u.uHasTextTex) gl.uniform1f(u.uHasTextTex, hasText);

		host.blit(null, true);
	}

	/** The body program, specialised to the current look (see METABALL_FS LOOK). */
	private programArgs(): [string, string, string, string[]] {
		return ['metaball', METABALL_VS, METABALL_FS, [`LOOK ${METABALL_LOOK_ID[this.config.look]}`]];
	}

	private freeTextReliefTexture(): void {
		const gl = this.host?.gl;
		if (this.textReliefTexture && gl && !this.lost && !gl.isContextLost()) {
			gl.deleteTexture(this.textReliefTexture);
		}
		this.textReliefTexture = null;
	}

	private freeFluidTexture(): void {
		const gl = this.host?.gl;
		if (this.fluidTexture && gl && !this.lost && !gl.isContextLost()) {
			gl.deleteTexture(this.fluidTexture);
		}
		this.fluidTexture = null;
	}

	private handleContextLost(): void {
		this.lost = true;
		this.stop();
		this.programWrap = null;
		this.fluidTexture = null;
		this.textReliefTexture = null;
		this.textReliefDirty = Boolean(this.textReliefSource);
		notifyHost(this.options.onContextLost, 'onContextLost');
	}

	private handleContextRestored(): void {
		this.lost = false;
		notifyHost(this.options.onContextRestored, 'onContextRestored');
		this.invalidate();
	}

	private fail(error: unknown): void {
		if (this.failed) return;
		this.failed = true;
		this.stop();
		notifyHost(this.options.onFrameError, 'onFrameError', error);
	}
}
