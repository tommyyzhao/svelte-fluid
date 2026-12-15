/*
 * One hidden WebGL2 context shared by model engines and every WebGL2
 * FluidEngine (ADR-0088, ADR-0093). This is the only module-level GL state in the library: the
 * context, a program cache and one fullscreen-quad VAO. Instances own their
 * fields and a visible 'bitmaprenderer' canvas; every render goes through
 * run(), so no instance can depend on state a sibling left behind. Frames come
 * from the shared frame-scheduler; the host never schedules work itself.
 * Internal: never root-exported, so GL types stay out of public declarations.
 */

import { compileShader, createBlit, createProgram, finishProgram, getWebGLContext, linkDone, WebGLUnavailableError } from './gl-utils.js';
import type { BlitFn, ProgramWrap } from './gl-utils.js';
import { notifyHost } from './notify-host.js';
import type { ExtInfo, FBO } from './internal-types.js';

export interface GlHostInstance {
	/** Visible canvas; its width/height are the instance's pixel size. */
	readonly canvas: HTMLCanvasElement;
	/** Every cached program and instance resource is gone; stop rendering. */
	onContextLost?(): void;
	/** Context is back: rebuild fields. Programs recompile on demand. */
	onContextRestored?(): void;
}

export interface GlHost {
	readonly gl: WebGL2RenderingContext;
	readonly ext: ExtInfo;
	/**
	 * Cached program, keyed by `name`, `defines` and the exact vertex and
	 * fragment sources (so an edited shader never reuses a stale program). The position attribute must sit at location 0 (the only
	 * attribute, or `layout(location = 0)`). The cache owns the program, and
	 * siblings share it, so set every uniform and texture binding you read.
	 */
	program(name: string, vertex: string, fragment: string, defines?: string[]): ProgramWrap;
	/** Start linking what program() with the same arguments will return, without waiting (see createProgram). */
	prefetch(name: string, vertex: string, fragment: string, defines?: string[]): void;
	/**
	 * Prefetch, then whether program() would return without waiting. Poll from a
	 * frame callback and skip the frame while false; a cold link can take 100+ ms.
	 */
	ready(name: string, vertex: string, fragment: string, defines?: string[]): boolean;
	/** Draw the shared quad into `target` (null = host drawing buffer). Only inside run(). */
	blit(target: FBO | null, clear?: boolean): void;
	/**
	 * Size the drawing buffer to `instance.canvas`, reset viewport, FBO, blend,
	 * program and VAO, then call `fn`. Returns false (without calling) while lost.
	 */
	run(instance: GlHostInstance, fn: (gl: WebGL2RenderingContext) => void): boolean;
	/**
	 * Snapshot the drawing buffer for the instance's visible canvas. Call right
	 * after run(); the snapshot is taken synchronously. If snapshot creation and
	 * transfer succeed, this frame displayed; a superseded snapshot means a newer
	 * frame displayed. Loss/release cancels presentation. Snapshot rejection
	 * fulfills without presentation (logging when current); transfer failure
	 * rejects. Older completed frames may display while newer requests are pending;
	 * no one-frame latency guarantee.
	 */
	present(instance: GlHostInstance, onPresented?: () => void): Promise<void>;
}

type Surface = OffscreenCanvas | HTMLCanvasElement;
interface Quad {
	vao: WebGLVertexArrayObject;
	buffers: WebGLBuffer[];
	blit: BlitFn;
}
interface Presenter {
	ctx: ImageBitmapRenderingContext;
	seq: number;
	/** Pending requests cannot starve progress; loss invalidates pre-loss snapshots. */
	presentedFloor: number;
}

function createSurface(): { surface: Surface; gl: WebGL2RenderingContext; ext: ExtInfo } {
	const attributes: WebGLContextAttributes = {
		alpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false
	};
	let surface: Surface | null = null;
	let gl: WebGL2RenderingContext | null = null;
	if (typeof OffscreenCanvas !== 'undefined') {
		try {
			surface = new OffscreenCanvas(1, 1);
			gl = surface.getContext('webgl2', attributes);
		} catch {
			// OffscreenCanvas exists but WebGL2 is unsupported.
		}
	}
	if (!gl) {
		surface = document.createElement('canvas');
		gl = surface.getContext('webgl2', attributes);
	}
	if (!gl || !surface) throw new WebGLUnavailableError('no-webgl', 'svelte-fluid: WebGL2 is not supported in this browser');
	try {
		// Reuses the context above; never invokes gl-utils' WebGL1 fallback.
		return { surface, gl, ext: getWebGLContext(surface as HTMLCanvasElement).ext };
	} catch (error) {
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		throw error;
	}
}

function createQuad(gl: WebGL2RenderingContext): Quad {
	const vao = gl.createVertexArray();
	const vertices = gl.createBuffer();
	const indices = gl.createBuffer();
	try {
		if (!vao || !vertices || !indices) throw new Error('svelte-fluid: could not allocate the shared quad');
		gl.bindVertexArray(vao);
		const blit = createBlit(gl, vertices, indices);
		gl.bindVertexArray(null);
		return { vao, buffers: [vertices, indices], blit };
	} catch (error) {
		gl.deleteVertexArray(vao);
		gl.deleteBuffer(vertices);
		gl.deleteBuffer(indices);
		throw error;
	}
}

class Host implements GlHost {
	readonly instances = new Map<GlHostInstance, Presenter>();
	readonly gl: WebGL2RenderingContext;
	ext: ExtInfo;
	private surface: Surface;
	private programs = new Map<string, ProgramWrap>();
	/** Linked by prefetch, not yet checked by program(). */
	private pending = new Map<string, WebGLProgram>();
	private quad: Quad | null;
	private activeWidth = 1;
	private activeHeight = 1;

	constructor() {
		({ surface: this.surface, gl: this.gl, ext: this.ext } = createSurface());
		try {
			this.quad = createQuad(this.gl);
		} catch (error) {
			this.gl.getExtension('WEBGL_lose_context')?.loseContext();
			throw error;
		}
		this.surface.addEventListener('webglcontextlost', this.onLost);
		this.surface.addEventListener('webglcontextrestored', this.onRestored);
	}

	program(name: string, vertex: string, fragment: string, defines?: string[]): ProgramWrap {
		const key = this.link(name, vertex, fragment, defines);
		let wrap = this.programs.get(key);
		if (wrap) return wrap;
		const pending = this.pending.get(key)!;
		this.pending.delete(key);
		wrap = finishProgram(this.gl, pending);
		this.programs.set(key, wrap);
		return wrap;
	}

	prefetch(name: string, vertex: string, fragment: string, defines?: string[]): void {
		this.link(name, vertex, fragment, defines);
	}

	ready(name: string, vertex: string, fragment: string, defines?: string[]): boolean {
		const pending = this.pending.get(this.link(name, vertex, fragment, defines));
		return !pending || linkDone(this.gl, pending);
	}

	/** Cache key; starts the link unless it is cached or already pending. */
	private link(name: string, vertex: string, fragment: string, defines?: string[]): string {
		if (!this.quad || this.gl.isContextLost()) throw new Error('svelte-fluid: gl-host context is lost or released');
		const keywords = [...new Set(defines)].sort();
		// Source ids keep an edited shader (HMR) from reusing a stale program.
		const key = JSON.stringify([name, keywords, sourceId(vertex), sourceId(fragment)]);
		if (this.programs.has(key) || this.pending.has(key)) return key;
		const gl = this.gl;
		// GLSL 300 requires #version before any #define; legacy GLSL has no version.
		const prefix = keywords.map((keyword) => `#define ${keyword}\n`).join('');
		const source = (src: string) => src.replace(/^(\s*#version[^\n]*\n)?/, (version) => version + prefix);
		// Deleting attached shaders only flags them; the program keeps them for error logs.
		const vs = compileShader(gl, gl.VERTEX_SHADER, source(vertex));
		try {
			const fs = compileShader(gl, gl.FRAGMENT_SHADER, source(fragment));
			try {
				this.pending.set(key, createProgram(gl, vs, fs));
			} finally {
				gl.deleteShader(fs);
			}
		} finally {
			gl.deleteShader(vs);
		}
		return key;
	}

	blit(target: FBO | null, clear?: boolean): void {
		if (!this.quad) return;
		const gl = this.gl;
		// Rebind: an instance may have bound its own VAO inside run().
		gl.bindVertexArray(this.quad.vao);
		if (target == null) {
			// Draw strictly into the active instance's bottom-left region of the
			// high-water-mark surface so gl_FragCoord.xy stays origin-(0,0).
			gl.viewport(0, 0, this.activeWidth, this.activeHeight);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			if (clear) {
				gl.enable(gl.SCISSOR_TEST);
				gl.scissor(0, 0, this.activeWidth, this.activeHeight);
				gl.clearColor(0.0, 0.0, 0.0, 1.0);
				gl.clear(gl.COLOR_BUFFER_BIT);
				gl.disable(gl.SCISSOR_TEST);
			}
			gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
			return;
		}
		this.quad.blit(target, clear);
	}

	run(instance: GlHostInstance, fn: (gl: WebGL2RenderingContext) => void): boolean {
		const gl = this.gl;
		if (!this.quad || gl.isContextLost() || !this.instances.has(instance)) return false;
		const width = Math.max(1, instance.canvas.width);
		const height = Math.max(1, instance.canvas.height);
		// Grow monotonically to the high-water mark: shrinking per instance
		// reallocates the Metal/ANGLE backing store on every sibling draw.
		if (this.surface.width < width || this.surface.height < height) this.growSurface();
		// Respect WebGL drawing-buffer clamping if the driver caps below requested size.
		const drawW = Math.max(1, Math.min(width, gl.drawingBufferWidth));
		const drawH = Math.max(1, Math.min(height, gl.drawingBufferHeight));
		this.activeWidth = drawW;
		this.activeHeight = drawH;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.disable(gl.SCISSOR_TEST);
		gl.viewport(0, 0, drawW, drawH);
		gl.disable(gl.BLEND);
		gl.useProgram(null);
		gl.bindVertexArray(this.quad.vao);
		try {
			fn(gl);
		} finally {
			gl.disable(gl.SCISSOR_TEST);
		}
		return true;
	}

	present(instance: GlHostInstance, onPresented?: () => void): Promise<void> {
		const presenter = this.instances.get(instance);
		if (!presenter || this.gl.isContextLost()) return Promise.resolve();
		// Not transferToImageBitmap(): Chrome intermittently crashed the renderer
		// on loseContext() while a transferred WebGL bitmap was displayed
		// (ADR-0088). createImageBitmap snapshots the drawing buffer now and
		// resolves later; only a newer successful transfer may supersede it.
		const seq = ++presenter.seq;
		// Crop the active bottom-left viewport (top-down sy = surfaceH - h) when
		// the high-water backing surface is larger than this instance.
		const width = Math.max(1, instance.canvas.width);
		const height = Math.max(1, instance.canvas.height);
		const sw = this.surface.width;
		const sh = this.surface.height;
		const snapshot =
			width < sw || height < sh
				? createImageBitmap(this.surface, 0, Math.max(0, sh - height), Math.min(width, sw), Math.min(height, sh))
				: createImageBitmap(this.surface);
		return snapshot.then(
			(bitmap) => {
				if (seq <= presenter.presentedFloor || this.instances.get(instance) !== presenter || this.gl.isContextLost()) {
					bitmap.close();
					return;
				}
				try {
					presenter.ctx.transferFromImageBitmap(bitmap);
					presenter.presentedFloor = seq;
					onPresented?.();
				} finally {
					bitmap.close();
				}
			},
			(error) => {
				if (presenter.seq === seq && this.instances.get(instance) === presenter)
					console.error('svelte-fluid: gl-host present failed', error);
			}
		);
	}

	private onLost = (event: Event): void => {
		event.preventDefault();
		this.programs.clear();
		this.pending.clear();
		this.quad = null;
		for (const presenter of this.instances.values()) presenter.presentedFloor = ++presenter.seq;
		for (const instance of [...this.instances.keys()]) {
			if (this.instances.has(instance)) notifyHost(() => instance.onContextLost?.(), 'onContextLost');
		}
	};

	private onRestored = (): void => {
		try {
			// Extensions (EXT_color_buffer_float) must be re-enabled after a restore.
			this.ext = getWebGLContext(this.surface as HTMLCanvasElement).ext;
			this.quad = createQuad(this.gl);
		} catch (error) {
			console.error('svelte-fluid: gl-host restore failed', error);
			return;
		}
		for (const instance of [...this.instances.keys()]) {
			if (this.instances.has(instance)) notifyHost(() => instance.onContextRestored?.(), 'onContextRestored');
		}
	};

	/**
	 * Each resize reallocates the drawing buffer in a synchronous GPU-process
	 * round trip. Grow once to cover every registered instance instead of one
	 * instance at a time (home page: 6 resizes -> 3).
	 */
	private growSurface(): void {
		let w = this.surface.width;
		let h = this.surface.height;
		for (const inst of this.instances.keys()) {
			w = Math.max(w, inst.canvas.width);
			h = Math.max(h, inst.canvas.height);
		}
		if (this.surface.width !== w) this.surface.width = w;
		if (this.surface.height !== h) this.surface.height = h;
	}

	compactSurface(): void {
		if (this.gl.isContextLost() || this.instances.size === 0) return;
		let maxW = 1;
		let maxH = 1;
		for (const inst of this.instances.keys()) {
			if (inst.canvas.width > maxW) maxW = inst.canvas.width;
			if (inst.canvas.height > maxH) maxH = inst.canvas.height;
		}
		if (this.surface.width * this.surface.height > Math.max(256 * 256, maxW * maxH * 4)) {
			this.surface.width = maxW;
			this.surface.height = maxH;
		}
	}

	dispose(): void {
		const gl = this.gl;
		this.surface.removeEventListener('webglcontextlost', this.onLost);
		this.surface.removeEventListener('webglcontextrestored', this.onRestored);
		if (!gl.isContextLost()) {
			for (const wrap of this.programs.values()) gl.deleteProgram(wrap.program);
			for (const program of this.pending.values()) gl.deleteProgram(program);
			if (this.quad) {
				gl.deleteVertexArray(this.quad.vao);
				for (const buffer of this.quad.buffers) gl.deleteBuffer(buffer);
			}
		}
		this.programs.clear();
		this.pending.clear();
		this.quad = null;
		// Unlike an engine (invariant #6) nothing rebuilds on this context: the
		// next acquire makes a new host, so free the slot now rather than at GC,
		// or mount/unmount churn piles up contexts toward the page cap.
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

let host: Host | null = null;

/** Exact (collision-free) small id per distinct source; V8 caches string hashes. */
const sourceIds = new Map<string, number>();
function sourceId(source: string): number {
	let id = sourceIds.get(source);
	if (id === undefined) sourceIds.set(source, (id = sourceIds.size));
	return id;
}

/** Register `instance` on the shared host, creating the context on first use. */
export function acquireGlHost(instance: GlHostInstance): GlHost {
	if (host?.instances.has(instance)) return host;
	// Create the host before claiming the canvas: a canvas locked to
	// 'bitmaprenderer' can no longer fall back to its own WebGL1 context.
	const created = !host;
	const current = (host ??= new Host());
	const ctx = instance.canvas.getContext('bitmaprenderer');
	if (!ctx) {
		if (created) {
			current.dispose();
			host = null;
		}
		throw new Error('svelte-fluid: canvas has no bitmaprenderer context (already used for another context type?)');
	}
	current.instances.set(instance, { ctx, seq: 0, presentedFloor: 0 });
	return current;
}

/** Unregister `instance`; the last release disposes the context and cache. */
export function releaseGlHost(instance: GlHostInstance): void {
	if (!host?.instances.delete(instance)) return;
	if (host.instances.size > 0) {
		host.compactSurface();
		return;
	}
	host.dispose();
	host = null;
}
