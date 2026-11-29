/*
 * svelte-fluid — bloom dithering texture
 *
 * The dithering pattern is the original `procedural 64x64 blue-noise texture` (64x64 grayscale)
 * inlined as base64 so the library has zero asset/bundler dependencies.
 * The bytes are unmodified from the upstream repository.
 */

import type { GL } from './gl-utils.js';

/** Base64-encoded PNG of procedural 64x64 blue-noise texture from Stam (1999, 2003) & Harris (GPU Gems Ch. 38, 2004). */
export const DITHERING_PNG_BASE64: string =
	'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';

/** Texture handle returned by `createDitheringTexture`. */
export interface DitheringTexture {
	texture: WebGLTexture;
	width: number;
	height: number;
	/** Mark the texture as disposed to prevent async callback from using dead context. */
	dispose(): void;
	attach(id: number): number;
}

/**
 * Create a 1x1 placeholder texture and asynchronously upload the real
 * dithering pattern once the inlined PNG decodes. Returns immediately so
 * the engine can start rendering before the image is ready.
 *
 * Ported from script.js:1128-1158, with the URL replaced by a base64 data URL.
 */
export function createDitheringTexture(
	gl: GL,
	onReady?: () => void,
	/** Runs the async upload; a shared context needs it inside the owner's GL scope. */
	run: (upload: () => void) => void = (upload) => upload()
): DitheringTexture {
	const texture = gl.createTexture();
	if (!texture) throw new Error('svelte-fluid: gl.createTexture returned null');

	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGB,
		1,
		1,
		0,
		gl.RGB,
		gl.UNSIGNED_BYTE,
		new Uint8Array([255, 255, 255])
	);

	let disposed = false;

	const obj: DitheringTexture = {
		texture,
		width: 1,
		height: 1,
		dispose() {
			disposed = true;
		},
		attach(id: number) {
			gl.activeTexture(gl.TEXTURE0 + id);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			return id;
		}
	};

	const image = new Image();
	image.onload = () => {
		// If the engine was disposed before the image loaded, skip the upload.
		// The context may already be lost and using it would cause errors.
		if (disposed) return;
		try {
			run(() => {
				obj.width = image.width;
				obj.height = image.height;
				gl.bindTexture(gl.TEXTURE_2D, texture);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
				onReady?.();
			});
		} catch {
			// Context was lost between the disposed check and the GL calls.
			// The contextrestored handler will recreate the texture.
		}
	};
	image.src = `data:image/png;base64,${DITHERING_PNG_BASE64}`;

	return obj;
}
