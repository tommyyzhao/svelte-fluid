import { expect } from 'vitest';
import { commands } from 'vitest/browser';
import { LiquidEngine } from '../liquid/LiquidEngine.js';
import { Cell } from '../liquid/types.js';
import type { CellRect, LiquidScene, SensorFrame } from '../liquid/types.js';

export const PALETTE = ['#6ec6ff', '#f2b134', '#e8608a'] as const;

export const output = commands as unknown as {
	writeBenchJson(path: string, json: string): Promise<void>;
	writeBenchBase64(path: string, base64: string): Promise<void>;
	captureCanvasScreenshot(rect: { x: number; y: number; width: number; height: number }): Promise<string>;
};

export const yieldGpu = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export const rect = (x: number, y: number, w: number, h: number): CellRect => ({
	x,
	y,
	w,
	h
});

export function scene(width = 64, height = 48): LiquidScene {
	return {
		width,
		height,
		terrain: new Uint8Array(width * height),
		fills: [],
		sensors: [],
		drains: []
	};
}

export function paint(s: LiquidScene, r: CellRect, kind = Cell.Solid): void {
	for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) s.terrain[y * s.width + x] = kind;
}

export function setup(
	width = 640,
	height = 400
): {
	engine: LiquidEngine;
	canvas: HTMLCanvasElement;
	gl: WebGL2RenderingContext;
} {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	canvas.getContext('webgl2', {
		alpha: true,
		premultipliedAlpha: true,
		antialias: false,
		depth: false,
		stencil: false,
		preserveDrawingBuffer: true
	});
	const engine = new LiquidEngine({
		canvas,
		seed: 4821,
		palette: PALETTE,
		onContextLost: () => console.error('Unexpected liquid context loss'),
		onError: (error) => console.error('Liquid error', error)
	});
	const gl = canvas.getContext('webgl2')!;
	return { engine, canvas, gl };
}

export function conserved(frame: SensorFrame): void {
	for (let sp = 0; sp < 3; sp++) {
		const drained = Object.values(frame.drained).reduce((sum, c) => sum + c[sp], 0);
		expect(frame.alive[sp] + drained, `tick ${frame.tick}, species ${sp}`).toBe(frame.seeded[sp] + frame.emitted[sp]);
	}
	expect(Number.isFinite(frame.activity)).toBe(true);
}

export async function finish(engine: LiquidEngine, gl: WebGL2RenderingContext): Promise<readonly SensorFrame[]> {
	gl.finish();
	for (let i = 0; i < 20; i++) {
		await new Promise<void>((resolve) => setTimeout(resolve, 5));
		const frames = engine.pollSensors();
		if (frames.length) return frames;
	}
	return [];
}

export function occupied(f: SensorFrame): number {
	return f.occupancy.reduce((sum, v) => sum + +(v > 0), 0);
}

export function surface(f: SensorFrame, width: number, r: CellRect): number {
	const columns: number[] = [];
	for (let x = r.x; x < r.x + r.w; x++) {
		for (let y = r.y; y < r.y + r.h; y++)
			if (f.occupancy[y * width + x]) {
				columns.push(y);
				break;
			}
	}
	columns.sort((a, b) => a - b);
	return columns[Math.floor(columns.length / 2)] ?? Infinity;
}
