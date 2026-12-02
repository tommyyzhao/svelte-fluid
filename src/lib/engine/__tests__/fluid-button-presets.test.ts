import { describe, expect, it } from 'vitest';
import {
	FLUID_BUTTON_MOTION_LIST,
	FLUID_BUTTON_PALETTE_LIST,
	FLUID_BUTTON_PALETTES,
	FLUID_BUTTON_SHAPE_LIST,
	FLUID_BUTTON_VARIANT_LIST,
	FLUID_BUTTON_VARIANTS,
	buildFluidCssFilter,
	fluidButtonSnippet,
	frostFilter,
	glassAlphaLayers,
	motionProfile,
	resolveFluidButtonPalette,
	shapeBorderRadius,
	shapeToContainerShape
} from '../fluid-button-presets.js';

describe('fluid-button-presets', () => {
	it('defines every documented variant with a valid default palette and bounded filters', () => {
		expect(FLUID_BUTTON_VARIANT_LIST.length).toBeGreaterThanOrEqual(10);
		for (const id of FLUID_BUTTON_VARIANT_LIST) {
			const spec = FLUID_BUTTON_VARIANTS[id];
			expect(FLUID_BUTTON_PALETTES[spec.palette], id).toBeDefined();
			expect(spec.filter.opacity, id).toBeGreaterThan(0);
			expect(spec.filter.opacity, id).toBeLessThanOrEqual(1);
			expect(spec.restOpacity, id).toBeGreaterThanOrEqual(0);
			expect(spec.restOpacity, id).toBeLessThanOrEqual(1);
		}
	});

	it('builds composable CSS filter and backdrop-filter strings', () => {
		const washed = buildFluidCssFilter(FLUID_BUTTON_VARIANTS.secondary.filter);
		expect(washed.filterCss).toContain('saturate(0.68)');
		expect(washed.filterCss).toContain('blur(0.4px)');
		expect(washed.backdropFilterCss).toContain('blur(1.5px)');

		const glass = buildFluidCssFilter(FLUID_BUTTON_VARIANTS.glass.filter);
		expect(glass.filterCss).not.toContain('blur(');
		expect(FLUID_BUTTON_VARIANTS.glass.bezel.strength).toBeGreaterThan(1.5);

		const custom = buildFluidCssFilter(FLUID_BUTTON_VARIANTS.glass.filter, {
			blur: 8,
			saturate: 0.4,
			hueRotate: 45,
			backdropBlur: 0,
			opacity: 0.5
		});
		expect(custom.filterCss).toContain('blur(8px)');
		expect(custom.filterCss).toContain('saturate(0.4)');
		expect(custom.filterCss).toContain('hue-rotate(45deg)');
		expect(custom.backdropFilterCss).toBe('none');
		expect(custom.opacity).toBe(0.5);
	});

	it('maps every shape to a matching border-radius and FluidEngine containerShape', () => {
		for (const shape of FLUID_BUTTON_SHAPE_LIST) {
			expect(shapeBorderRadius(shape)).toBeTruthy();
			const cs = shapeToContainerShape(shape);
			expect(cs.type).toBe(shape === 'circle' ? 'circle' : 'roundedRect');
		}
	});

	it('resolves auto, named, and custom palettes', () => {
		expect(resolveFluidButtonPalette('primary', 'auto')).toEqual(FLUID_BUTTON_PALETTES.amber);
		for (const p of FLUID_BUTTON_PALETTE_LIST) {
			expect(resolveFluidButtonPalette('glass', p)).toEqual(FLUID_BUTTON_PALETTES[p]);
		}
		const custom = [{ r: 1, g: 0.2, b: 0.3 }];
		expect(resolveFluidButtonPalette('glass', 'ocean', custom)).toEqual({
			colorful: false,
			colors: custom
		});
	});

	it('provides non-negative motion profiles for every motion mode', () => {
		for (const m of FLUID_BUTTON_MOTION_LIST) {
			const p = motionProfile(m);
			expect(p.autoSplatRate).toBeGreaterThanOrEqual(0);
			expect(p.splatForce).toBeGreaterThan(0);
		}
		expect(motionProfile('still').autoSplatRate).toBe(0);
		expect(motionProfile('hover').autoSplatRate).toBe(0);
		expect(motionProfile('ambient').autoSplatRate).toBeGreaterThan(0);
		expect(motionProfile('energetic').autoSplatRate).toBeGreaterThan(motionProfile('ambient').autoSplatRate);
	});

	it('generates clean Svelte usage snippets', () => {
		const simple = fluidButtonSnippet({ variant: 'glass', shape: 'pill', size: 'md', motion: 'hover', palette: 'auto' }, 'Click');
		expect(simple).toContain("import { FluidButton } from 'svelte-fluid';");
		expect(simple).toContain('<FluidButton>');
		expect(simple).toContain('Click');

		const rich = fluidButtonSnippet(
			{ variant: 'frosted', shape: 'squircle', motion: 'ambient', palette: 'copper', filter: { blur: 6, saturate: 0.5 } },
			'Launch'
		);
		expect(rich).toContain('variant="frosted"');
		expect(rich).toContain('shape="squircle"');
		expect(rich).toContain('motion="ambient"');
		expect(rich).toContain('palette="copper"');
		expect(rich).toContain('filter={{ blur: 6, saturate: 0.5 }}');
	});

	it('frostiness drives backdrop and fluid blur while explicit filter fields win', () => {
		expect(frostFilter(undefined, { blur: 2 })).toEqual({ blur: 2 });
		expect(frostFilter(4)).toEqual({ backdropBlur: 4, blur: 1.52 });
		expect(frostFilter(4, { blur: 0 })).toEqual({ backdropBlur: 4, blur: 0 });
		expect(frostFilter(-3)).toEqual({ backdropBlur: 0, blur: 0 });
		const css = buildFluidCssFilter(FLUID_BUTTON_VARIANTS.glass.filter, frostFilter(6));
		expect(css.backdropFilterCss).toContain('blur(6px)');
	});

	it('glassAlpha becomes the single tint layer in the variant tint colour', () => {
		const glass = FLUID_BUTTON_VARIANTS.glass;
		expect(glassAlphaLayers(glass, undefined)).toEqual({ scrim: glass.scrimBg, surface: glass.surfaceBg });
		expect(glassAlphaLayers(glass, 0.4)).toEqual({ scrim: 'rgba(255, 255, 255, 0.4)', surface: 'transparent' });
		expect(glassAlphaLayers(glass, 3).scrim).toBe('rgba(255, 255, 255, 1)');
		const primary = FLUID_BUTTON_VARIANTS.primary;
		expect(glassAlphaLayers(primary, 0.5)).toEqual({ scrim: 'rgba(18, 16, 14, 0.5)', surface: primary.surfaceBg });
	});

	it('snippets carry the glass axes and the glass-only flag', () => {
		const s = fluidButtonSnippet({ fluid: false, glassAlpha: 0.3, frostiness: 2 }, 'Copy');
		expect(s).toContain('fluid={false}');
		expect(s).toContain('glassAlpha={0.3}');
		expect(s).toContain('frostiness={2}');
	});
});
