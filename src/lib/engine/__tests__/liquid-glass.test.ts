import { describe, expect, it } from 'vitest';
import {
	bezelPull,
	buildBezelDisplacementData,
	evaluateBezelPull,
	evaluateShapeEdge,
	type LiquidGlassEdge,
	type LiquidGlassPull
} from '../liquid-glass.js';

describe('liquid-glass optical core', () => {
	it('Snell convex bezel pull peaks at rim and decays monotonically to 0 in interior', () => {
		const rim = bezelPull(0);
		const mid = bezelPull(0.4);
		const deep = bezelPull(0.85);
		const flat = bezelPull(1);
		expect(rim).toBeGreaterThan(0.95);
		expect(rim).toBeGreaterThan(mid);
		expect(mid).toBeGreaterThan(deep);
		expect(deep).toBeGreaterThan(flat);
		expect(flat).toBe(0);
	});

	it('evaluates circular and squircle SDFs cleanly inside and outside', () => {
		const edge: LiquidGlassEdge = { distance: 0, nx: 0, ny: 0 };
		// Center of a 120x44 pill (radius 22)
		evaluateShapeEdge(0, 0, 60, 22, 22, 2, edge);
		expect(edge.distance).toBeCloseTo(-22, 4);

		// Outside right boundary
		evaluateShapeEdge(65, 0, 60, 22, 22, 2, edge);
		expect(edge.distance).toBeCloseTo(5, 4);
		expect(edge.nx).toBe(1);
		expect(edge.ny).toBe(0);

		// Squircle corner (exponent = 4) lies closer to the square corner than circular (exponent = 2)
		const circ: LiquidGlassEdge = { distance: 0, nx: 0, ny: 0 };
		const squircle: LiquidGlassEdge = { distance: 0, nx: 0, ny: 0 };
		evaluateShapeEdge(55, 17, 60, 22, 16, 2, circ);
		evaluateShapeEdge(55, 17, 60, 22, 16, 4, squircle);
		expect(squircle.distance).toBeLessThan(circ.distance);
	});

	it('keeps bezel refraction strictly zero in the clear center and outward-aligned on the rim', () => {
		const shape = { width: 160, height: 48, radius: 24, exponent: 2 };
		const optics = { bezelDepth: 0.3, strength: 1.8, dispersion: 0.6 };
		const center: LiquidGlassPull = { edge: 0, x: 0, y: 0, amount: 0 };
		evaluateBezelPull(0, 0, shape, optics, center);
		expect(center.edge).toBeLessThan(0);
		expect(center.amount).toBe(0);

		const topRim: LiquidGlassPull = { edge: 0, x: 0, y: 0, amount: 0 };
		evaluateBezelPull(0, -23, shape, optics, topRim);
		expect(topRim.amount).toBeGreaterThan(0.5);
		expect(topRim.y).toBe(-1);
		expect(topRim.x).toBe(0);

		const rightRim: LiquidGlassPull = { edge: 0, x: 0, y: 0, amount: 0 };
		evaluateBezelPull(79, 0, shape, optics, rightRim);
		expect(rightRim.amount).toBeGreaterThan(0.5);
		expect(rightRim.x).toBe(1);
		expect(rightRim.y).toBe(0);
	});

	it('bakes a neutral-center (128,128) RGBA displacement map with opposing rim deflections', () => {
		const shape = { width: 120, height: 44, radius: 22, exponent: 2 };
		const optics = { bezelDepth: 0.32, strength: 1.8, dispersion: 0.6 };
		const map = buildBezelDisplacementData(shape, optics, 1);
		expect(map.width).toBe(120);
		expect(map.height).toBe(44);
		expect(map.scale).toBeGreaterThan(5);

		const midIdx = (22 * map.width + 60) * 4;
		expect(map.data[midIdx]).toBe(128);
		expect(map.data[midIdx + 1]).toBe(128);

		// Left edge pulls right (R > 128), right edge pulls left (R < 128)
		const leftIdx = (22 * map.width + 2) * 4;
		const rightIdx = (22 * map.width + (map.width - 3)) * 4;
		expect(map.data[leftIdx]).toBeGreaterThan(150);
		expect(map.data[rightIdx]).toBeLessThan(105);
	});
});
