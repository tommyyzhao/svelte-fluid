import { describe, expect, it } from 'vitest';
import { parseViewBox, transformPath } from '../exclude-path.js';
import { TESLA_VALVE_CONFIG } from '../../presets/registry.js';

const id = { scale: 1, tx: 0, ty: 0 };
const nums = (d: string) => (d.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) ?? []).map(Number);

describe('transformPath', () => {
	it('identity round-trips coordinates', () => {
		const d = 'M1 2L3.5 4.5C1 2 3 4 5 6Q1 1 2 2Z';
		expect(nums(transformPath(d, id))).toEqual(nums(d));
		expect(transformPath(d, id)).toBe('M1 2L3.5 4.5C1 2 3 4 5 6Q1 1 2 2Z');
	});

	it('scales and translates absolute commands', () => {
		expect(transformPath('M10 20 L30 40 H50 V60 Z', { scale: 2, tx: 5, ty: -5 })).toBe(
			'M25 35L65 75H105V115Z'
		);
		expect(transformPath('M0 0 C1 2 3 4 5 6 S7 8 9 10 Q1 1 2 2 T3 3', { scale: 2, tx: 1, ty: 1 })).toBe(
			'M1 1C3 5 7 9 11 13S15 17 19 21Q3 3 5 5T7 7'
		);
	});

	it('relative commands only scale', () => {
		expect(transformPath('m10 20 l1 2 h3 v4 c1 1 2 2 3 3 z', { scale: 2, tx: 100, ty: 100 })).toBe(
			'M120 140l2 4h6v8c2 2 4 4 6 6Z'
		);
	});

	it('repeats implicitly, M followed by implicit L', () => {
		expect(transformPath('M1 1 2 2 3 3', { scale: 2, tx: 0, ty: 0 })).toBe('M2 2L4 4L6 6');
		expect(transformPath('m1 1 2 2', { scale: 2, tx: 10, ty: 10 })).toBe('M12 12l4 4');
		expect(transformPath('M0 0 L1 1 2 2 H3 4', { scale: 1, tx: 0, ty: 0 })).toBe('M0 0L1 1L2 2H3H4');
	});

	it('handles compact number grammar', () => {
		expect(transformPath('M1-2L3.5.5', id)).toBe('M1 -2L3.5 0.5');
		expect(transformPath('M1e1 2E-1', id)).toBe('M10 0.2');
		expect(transformPath('M1,2,3,4', id)).toBe('M1 2L3 4');
	});

	it('scales arc radii, keeps rotation and flags, incl. compact flags', () => {
		const t = { scale: 2, tx: 10, ty: 10 };
		expect(transformPath('M0 0A1 2 30 1 0 5 5', t)).toBe('M10 10A2 4 30 1 0 20 20');
		expect(transformPath('M0 0a1 1 0 01 5 5', t)).toBe('M10 10a2 2 0 0 1 10 10');
		expect(transformPath('M0 0a1 1 0 1 1-5-5', t)).toBe('M10 10a2 2 0 1 1 -10 -10');
		expect(transformPath('M0 0a1 1 0 01 5 5 1 1 0 105 5', t)).toBe(
			'M10 10a2 2 0 0 1 10 10a2 2 0 1 0 10 10'
		);
	});

	it('leaves the TeslaValve outer subpath numerically unchanged at identity', () => {
		const full = (TESLA_VALVE_CONFIG.containerShape as { d: string }).d;
		const outer = full.slice(0, full.indexOf('Z') + 1);
		expect(outer.length).toBeGreaterThan(100);
		expect(nums(transformPath(outer, id))).toEqual(nums(outer));
		expect(transformPath(outer, id).endsWith('Z')).toBe(true);
	});

	it('returns empty string on malformed input', () => {
		for (const bad of ['L1 1', 'M1', 'M1 2 X', 'M1 2 L3', 'M1 2 Z 3 4', 'Mx y', 'M0 0A1 1 0 2 0 1 1', 'M0 0Q1 1 2']) {
			expect(transformPath(bad, id), bad).toBe('');
		}
		expect(transformPath('M0 0', { scale: NaN, tx: 0, ty: 0 })).toBe('');
	});
});

describe('parseViewBox', () => {
	it('parses valid input', () => {
		expect(parseViewBox('0 0 1220 257')).toEqual([0, 0, 1220, 257]);
		expect(parseViewBox('-5,-5, 10 20')).toEqual([-5, -5, 10, 20]);
	});
	it('defaults on missing or invalid', () => {
		for (const bad of [null, undefined, '', '1 2 3', '0 0 0 10', '0 0 10 -1', '0 0 a 1', '0 0 Infinity 1']) {
			expect(parseViewBox(bad as string | null | undefined)).toEqual([0, 0, 100, 100]);
		}
	});
});
