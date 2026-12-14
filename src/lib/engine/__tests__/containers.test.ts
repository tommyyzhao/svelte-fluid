import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import { LiquidContainer, MetaballContainer } from '../../index.js';
import fluidBackgroundSrc from '../../FluidBackground.svelte?raw';

describe('LiquidContainer & MetaballContainer', () => {
	it('renders MetaballContainer with semantic non-clickable tag, glass frost layer, and pill radius', () => {
		const { body } = render(MetaballContainer, {
			props: {
				as: 'nav',
				look: 'glass',
				shape: 'pill',
				class: 'nav',
				'aria-label': 'Primary'
			}
		});
		expect(body).toContain('<nav');
		expect(body).not.toContain('<button');
		expect(body).toContain('aria-label="Primary"');
		expect(body).toContain('--mc-radius:999px');
		expect(body).toContain('mc-frost-layer');
		expect(body).toContain('mc-canvas');
	});

	it('renders MetaballContainer with explicit numeric radius override when provided', () => {
		const { body } = render(MetaballContainer, {
			props: {
				as: 'section',
				shape: 'rounded',
				radius: 20,
				backdropFrost: false
			}
		});
		expect(body).toContain('<section');
		expect(body).toContain('--mc-radius:20px');
		expect(body).not.toContain('mc-frost-layer');
	});

	it('renders LiquidContainer with semantic non-clickable tag and liquid-glass layers', () => {
		const { body } = render(LiquidContainer, {
			props: {
				as: 'aside',
				variant: 'frosted',
				shape: 'squircle',
				class: 'panel',
				'aria-label': 'Inspector'
			}
		});
		expect(body).toContain('<aside');
		expect(body).not.toContain('<button');
		expect(body).toContain('aria-label="Inspector"');
		expect(body).toContain('lc-rim-stroke');
		expect(body).toContain('lc-css-liquid');
	});

	it('FluidBackground exclusion path honors each excluded element computed border-radius', () => {
		expect(fluidBackgroundSrc).toContain('getComputedStyle(el).borderTopLeftRadius');
		expect(fluidBackgroundSrc).toContain('const cornerR = elementRadius(el, r)');
	});
});
