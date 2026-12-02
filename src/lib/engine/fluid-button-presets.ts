/*
 * svelte-fluid — FluidButton visual presets, palettes & optical filter helpers
 *
 * Pure, GL-free, Svelte-free data and resolvers shared by `<FluidButton>` and
 * the interactive lab/docs. Integrates first-principles Liquid Glass bezel
 * optics (Snell's law convex bezel + chromatic dispersion + directional key/fill
 * specular rim) with live Navier-Stokes fluid cores.
 */
import type { ContainerShape, RGB } from './engine-types.js';
import type {
	FluidButtonFilter,
	FluidButtonMotion,
	FluidButtonPalette,
	FluidButtonProps,
	FluidButtonShape,
	FluidButtonVariant
} from './types.js';

export type FluidButtonResolvedPalette = {
	colorful: boolean;
	colors: readonly RGB[];
};

export interface FluidButtonBezelSpec {
	/** Curved bezel width as a fraction of min(width, height). 0 disables DOM refraction. */
	depth: number;
	/** Max bezel width in CSS px. */
	maxPx: number;
	/** Refraction pull multiplier at rim (0 = flat, ~1.8–2.2 = crisp Liquid Glass lens). */
	strength: number;
	/** Spectral chromatic split across the bezel (0–1). */
	dispersion: number;
	/** Subtle luminance lift of refracted backdrop (e.g. 0.04 = 104% brightness). */
	backdropGain: number;
}

export interface FluidButtonVariantSpec {
	label: string;
	summary: string;
	/** Default dye palette key when consumer passes `palette="auto"`. */
	palette: Exclude<FluidButtonPalette, 'auto'>;
	/** Underlying fluid canvas backColor (0–255 RGB). */
	backColor: RGB;
	/** Whether the fluid canvas renders with transparent alpha. */
	transparent: boolean;
	/** Text color CSS value (supports CSS custom properties for theme harmony). */
	textColor: string;
	/** Text color when `active={true}`. */
	activeTextColor: string;
	/** Fallback / resting surface CSS background. */
	surfaceBg: string;
	/** Border color (subtle hairline glass rim). */
	borderColor: string;
	/** Specular directional key rim light color. */
	rimLight: string;
	/** Specular directional fill bounce rim color (lower-right echo). */
	rimFill: string;
	/** Pointer-tracking specular highlight color. */
	sheenColor: string;
	/** Subtle legibility wash between fluid and text. */
	scrimBg: string;
	/** Outer glow/shadow & inner glass bevel depth shadow. */
	shadow: string;
	/** Optical filter defaults applied to the fluid canvas layer. */
	filter: Required<FluidButtonFilter>;
	/** Native Liquid Glass bezel lens parameters for live DOM backdrop refraction. */
	bezel: FluidButtonBezelSpec;
	/** Resting opacity of the fluid layer (when motion === 'hover' and not hovered/active). */
	restOpacity: number;
	/** WebGL glass shader defaults. */
	glassRefraction: number;
	glassReflectivity: number;
	glassChromatic: number;
	glassThickness: number;
	/** Physics defaults. */
	curl: number;
	viscosity: number;
	densityDissipation: number;
	velocityDissipation: number;
	bloom: boolean;
	bloomIntensity: number;
	shading: boolean;
	initialSplats: number;
}

export const FLUID_BUTTON_PALETTES: Record<
	Exclude<FluidButtonPalette, 'auto'>,
	FluidButtonResolvedPalette
> = {
	amber: {
		colorful: false,
		colors: [
			{ r: 0.84, g: 0.28, b: 0.14 },
			{ r: 0.94, g: 0.58, b: 0.18 },
			{ r: 0.62, g: 0.18, b: 0.16 },
			{ r: 0.86, g: 0.44, b: 0.22 }
		]
	},
	copper: {
		colorful: false,
		colors: [
			{ r: 0.04, g: 0.82, b: 0.66 },
			{ r: 0.68, g: 0.22, b: 0.92 },
			{ r: 0.96, g: 0.5, b: 0.08 },
			{ r: 0.12, g: 0.6, b: 0.88 }
		]
	},
	ocean: {
		colorful: false,
		colors: [
			{ r: 0.12, g: 0.48, b: 0.96 },
			{ r: 0.06, g: 0.78, b: 0.92 },
			{ r: 0.34, g: 0.36, b: 0.94 },
			{ r: 0.16, g: 0.86, b: 0.8 }
		]
	},
	aurora: {
		colorful: false,
		colors: [
			{ r: 0.1, g: 0.86, b: 0.6 },
			{ r: 0.52, g: 0.28, b: 0.96 },
			{ r: 0.08, g: 0.72, b: 0.92 },
			{ r: 0.84, g: 0.3, b: 0.78 }
		]
	},
	sunset: {
		colorful: false,
		colors: [
			{ r: 0.96, g: 0.36, b: 0.28 },
			{ r: 0.9, g: 0.24, b: 0.6 },
			{ r: 0.98, g: 0.64, b: 0.16 },
			{ r: 0.68, g: 0.24, b: 0.74 }
		]
	},
	monochrome: {
		colorful: false,
		colors: [
			{ r: 0.62, g: 0.6, b: 0.56 },
			{ r: 0.38, g: 0.37, b: 0.35 },
			{ r: 0.78, g: 0.76, b: 0.72 },
			{ r: 0.48, g: 0.47, b: 0.44 }
		]
	},
	prismatic: {
		colorful: true,
		colors: [
			{ r: 0.14, g: 0.78, b: 0.98 },
			{ r: 0.96, g: 0.28, b: 0.64 },
			{ r: 0.98, g: 0.7, b: 0.12 },
			{ r: 0.32, g: 0.92, b: 0.54 }
		]
	}
};

const NO_BEZEL: FluidButtonBezelSpec = {
	depth: 0,
	maxPx: 0,
	strength: 0,
	dispersion: 0,
	backdropGain: 0
};

export const FLUID_BUTTON_VARIANTS: Record<FluidButtonVariant, FluidButtonVariantSpec> = {
	glass: {
		label: 'True Liquid Glass',
		summary: 'Crystal-clear optical bezel refraction with spectral rim dispersion and directional glass glint.',
		palette: 'ocean',
		backColor: { r: 238, g: 232, b: 221 },
		transparent: true,
		textColor: 'var(--ink, #1a1814)',
		activeTextColor: 'var(--ink, #1a1814)',
		surfaceBg: 'rgba(255, 255, 255, 0.08)',
		borderColor: 'rgba(255, 255, 255, 0.48)',
		rimLight: 'rgba(255, 255, 255, 0.98)',
		rimFill: 'rgba(255, 255, 255, 0.64)',
		sheenColor: 'rgba(255, 255, 255, 0.68)',
		scrimBg: 'rgba(255, 255, 255, 0.03)',
		shadow:
			'0 5px 22px rgba(20, 18, 16, 0.14), 0 1px 3px rgba(20, 18, 16, 0.1), inset 0 1.5px 0 rgba(255, 255, 255, 0.82), inset 0 -1.5px 4px rgba(20, 18, 16, 0.15)',
		// Calibrated toward a clear "glass blob": ~0.7px frost, a slimmer refracting
		// band and gentler chromatic aberration so icons read crisp through the centre.
		filter: { blur: 0, saturate: 1.12, brightness: 1.06, contrast: 1.04, opacity: 0.78, backdropBlur: 0.7, hueRotate: 0 },
		bezel: { depth: 0.32, maxPx: 30, strength: 2.3, dispersion: 0.62, backdropGain: 0.06 },
		restOpacity: 0.5,
		glassRefraction: 0.86,
		glassReflectivity: 0.34,
		glassChromatic: 0.5,
		glassThickness: 0.18,
		curl: 30,
		viscosity: 0.008,
		densityDissipation: 0.42,
		velocityDissipation: 0.15,
		bloom: false,
		bloomIntensity: 0.25,
		shading: true,
		initialSplats: 6
	},
	primary: {
		label: 'Primary Liquid Glass',
		summary: 'Deep sculptural dark glass infused with luminous swirling fluid and crisp specular bezel.',
		palette: 'amber',
		backColor: { r: 22, g: 20, b: 18 },
		transparent: false,
		textColor: '#faf6ee',
		activeTextColor: '#ffffff',
		surfaceBg: '#1b1815',
		borderColor: 'rgba(255, 255, 255, 0.2)',
		rimLight: 'rgba(255, 255, 255, 0.65)',
		rimFill: 'rgba(255, 232, 200, 0.34)',
		sheenColor: 'rgba(255, 248, 236, 0.32)',
		scrimBg: 'rgba(18, 16, 14, 0.24)',
		shadow:
			'0 8px 24px rgba(26, 24, 20, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.32), inset 0 -1px 2px rgba(0, 0, 0, 0.35)',
		filter: { blur: 0.4, saturate: 1.12, brightness: 1.0, contrast: 1.08, opacity: 0.96, backdropBlur: 0, hueRotate: 0 },
		bezel: NO_BEZEL,
		restOpacity: 0.9,
		glassRefraction: 0.64,
		glassReflectivity: 0.24,
		glassChromatic: 0.38,
		glassThickness: 0.12,
		curl: 28,
		viscosity: 0.012,
		densityDissipation: 0.38,
		velocityDissipation: 0.16,
		bloom: true,
		bloomIntensity: 0.38,
		shading: true,
		initialSplats: 6
	},
	secondary: {
		label: 'Washed-Out Secondary',
		summary: 'Clear, soft-chroma liquid glass with clearly visible flowing hues, calmer than primary.',
		palette: 'sunset',
		backColor: { r: 238, g: 231, b: 218 },
		transparent: true,
		textColor: 'var(--ink, #1a1814)',
		activeTextColor: 'var(--ink, #1a1814)',
		surfaceBg: 'rgba(244, 237, 224, 0.16)',
		borderColor: 'rgba(26, 24, 20, 0.18)',
		rimLight: 'rgba(255, 255, 255, 0.92)',
		rimFill: 'rgba(255, 250, 240, 0.55)',
		sheenColor: 'rgba(255, 255, 255, 0.58)',
		scrimBg: 'rgba(244, 237, 224, 0.08)',
		shadow:
			'0 3px 12px rgba(26, 24, 20, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.78), inset 0 -1px 2px rgba(26, 24, 20, 0.09)',
		filter: { blur: 0.4, saturate: 0.68, brightness: 1.06, contrast: 1.03, opacity: 0.92, backdropBlur: 1.5, hueRotate: 0 },
		bezel: { depth: 0.36, maxPx: 26, strength: 2.0, dispersion: 0.58, backdropGain: 0.04 },
		restOpacity: 0.8,
		glassRefraction: 0.66,
		glassReflectivity: 0.24,
		glassChromatic: 0.42,
		glassThickness: 0.14,
		curl: 28,
		viscosity: 0.01,
		densityDissipation: 0.3,
		velocityDissipation: 0.15,
		bloom: false,
		bloomIntensity: 0.24,
		shading: true,
		initialSplats: 7
	},
	frosted: {
		label: 'Frosted Liquid Glass',
		summary: 'Soft optical frost over live swirling fluid with refracted glass bezel and specular edge.',
		palette: 'aurora',
		backColor: { r: 236, g: 232, b: 224 },
		transparent: true,
		textColor: 'var(--ink, #1a1814)',
		activeTextColor: 'var(--ink, #1a1814)',
		surfaceBg: 'rgba(255, 255, 255, 0.28)',
		borderColor: 'rgba(255, 255, 255, 0.42)',
		rimLight: 'rgba(255, 255, 255, 0.9)',
		rimFill: 'rgba(255, 255, 255, 0.5)',
		sheenColor: 'rgba(255, 255, 255, 0.54)',
		scrimBg: 'rgba(255, 255, 255, 0.22)',
		shadow:
			'0 4px 18px rgba(26, 24, 20, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.8), inset 0 -1px 2px rgba(26, 24, 20, 0.08)',
		filter: { blur: 5.5, saturate: 0.96, brightness: 1.08, contrast: 0.98, opacity: 0.8, backdropBlur: 14, hueRotate: 0 },
		bezel: { depth: 0.32, maxPx: 24, strength: 1.35, dispersion: 0.35, backdropGain: 0.04 },
		restOpacity: 0.62,
		glassRefraction: 0.52,
		glassReflectivity: 0.18,
		glassChromatic: 0.28,
		glassThickness: 0.11,
		curl: 22,
		viscosity: 0.016,
		densityDissipation: 0.48,
		velocityDissipation: 0.22,
		bloom: false,
		bloomIntensity: 0.25,
		shading: true,
		initialSplats: 5
	},
	paper: {
		label: 'Warm Paper Glass',
		summary: 'Warm linen and terracotta liquid glass tuned specifically for Paper Glass surfaces.',
		palette: 'amber',
		backColor: { r: 239, g: 231, b: 215 },
		transparent: true,
		textColor: 'var(--ink, #1a1814)',
		activeTextColor: 'var(--ink, #1a1814)',
		surfaceBg: 'rgba(235, 227, 210, 0.42)',
		borderColor: 'rgba(26, 24, 20, 0.14)',
		rimLight: 'rgba(255, 252, 244, 0.88)',
		rimFill: 'rgba(255, 248, 234, 0.48)',
		sheenColor: 'rgba(255, 249, 236, 0.48)',
		scrimBg: 'rgba(244, 237, 224, 0.2)',
		shadow:
			'0 2px 10px rgba(72, 54, 34, 0.08), inset 0 1px 0 rgba(255, 252, 244, 0.78), inset 0 -1px 2px rgba(72, 54, 34, 0.08)',
		filter: { blur: 1.5, saturate: 0.72, brightness: 1.06, contrast: 0.98, opacity: 0.8, backdropBlur: 4, hueRotate: 0 },
		bezel: { depth: 0.3, maxPx: 22, strength: 1.4, dispersion: 0.38, backdropGain: 0.03 },
		restOpacity: 0.62,
		glassRefraction: 0.5,
		glassReflectivity: 0.16,
		glassChromatic: 0.24,
		glassThickness: 0.11,
		curl: 22,
		viscosity: 0.018,
		densityDissipation: 0.54,
		velocityDissipation: 0.24,
		bloom: false,
		bloomIntensity: 0.2,
		shading: true,
		initialSplats: 5
	},
	obsidian: {
		label: 'Smoked Obsidian',
		summary: 'Dark smoked mineral glass with moody iridescent eddies and liquid silver rim.',
		palette: 'copper',
		backColor: { r: 12, g: 13, b: 16 },
		transparent: false,
		textColor: '#f4f2ee',
		activeTextColor: '#ffffff',
		surfaceBg: '#0f1014',
		borderColor: 'rgba(255, 255, 255, 0.18)',
		rimLight: 'rgba(235, 245, 255, 0.62)',
		rimFill: 'rgba(180, 215, 255, 0.3)',
		sheenColor: 'rgba(220, 238, 255, 0.3)',
		scrimBg: 'rgba(10, 11, 14, 0.28)',
		shadow:
			'0 8px 24px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 -1px 2px rgba(0, 0, 0, 0.42)',
		filter: { blur: 0.5, saturate: 0.95, brightness: 0.92, contrast: 1.12, opacity: 0.94, backdropBlur: 0, hueRotate: 0 },
		bezel: NO_BEZEL,
		restOpacity: 0.86,
		glassRefraction: 0.68,
		glassReflectivity: 0.28,
		glassChromatic: 0.44,
		glassThickness: 0.13,
		curl: 28,
		viscosity: 0.012,
		densityDissipation: 0.42,
		velocityDissipation: 0.16,
		bloom: true,
		bloomIntensity: 0.4,
		shading: true,
		initialSplats: 6
	},
	prismatic: {
		label: 'Prismatic Chroma',
		summary: 'High-refraction dispersive crystal lens with vivid 5-tap spectral caustics.',
		palette: 'prismatic',
		backColor: { r: 18, g: 19, b: 26 },
		transparent: false,
		textColor: '#ffffff',
		activeTextColor: '#ffffff',
		surfaceBg: '#151722',
		borderColor: 'rgba(255, 255, 255, 0.3)',
		rimLight: 'rgba(255, 255, 255, 0.78)',
		rimFill: 'rgba(180, 230, 255, 0.45)',
		sheenColor: 'rgba(255, 255, 255, 0.42)',
		scrimBg: 'rgba(14, 15, 22, 0.22)',
		shadow:
			'0 6px 24px rgba(24, 30, 56, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.44), inset 0 -1px 2px rgba(0, 0, 0, 0.32)',
		filter: { blur: 0, saturate: 1.24, brightness: 1.04, contrast: 1.06, opacity: 0.98, backdropBlur: 0, hueRotate: 0 },
		bezel: NO_BEZEL,
		restOpacity: 0.92,
		glassRefraction: 0.9,
		glassReflectivity: 0.28,
		glassChromatic: 0.88,
		glassThickness: 0.15,
		curl: 34,
		viscosity: 0.008,
		densityDissipation: 0.36,
		velocityDissipation: 0.14,
		bloom: true,
		bloomIntensity: 0.48,
		shading: true,
		initialSplats: 7
	},
	milk: {
		label: 'Translucent Milk Glass',
		summary: 'Creamy porcelain glass that softens refracted light and fluid color into pastel clouds.',
		palette: 'sunset',
		backColor: { r: 248, g: 244, b: 238 },
		transparent: true,
		textColor: '#1f1c18',
		activeTextColor: '#141210',
		surfaceBg: 'rgba(255, 252, 247, 0.48)',
		borderColor: 'rgba(255, 255, 255, 0.56)',
		rimLight: 'rgba(255, 255, 255, 0.96)',
		rimFill: 'rgba(255, 250, 244, 0.58)',
		sheenColor: 'rgba(255, 255, 255, 0.68)',
		scrimBg: 'rgba(255, 252, 248, 0.32)',
		shadow:
			'0 3px 14px rgba(26, 24, 20, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.92), inset 0 -1px 2px rgba(26, 24, 20, 0.06)',
		filter: { blur: 4.5, saturate: 0.56, brightness: 1.18, contrast: 0.92, opacity: 0.72, backdropBlur: 12, hueRotate: 0 },
		bezel: { depth: 0.28, maxPx: 22, strength: 1.25, dispersion: 0.28, backdropGain: 0.05 },
		restOpacity: 0.56,
		glassRefraction: 0.44,
		glassReflectivity: 0.14,
		glassChromatic: 0.2,
		glassThickness: 0.1,
		curl: 18,
		viscosity: 0.02,
		densityDissipation: 0.58,
		velocityDissipation: 0.24,
		bloom: false,
		bloomIntensity: 0.18,
		shading: true,
		initialSplats: 5
	},
	neon: {
		label: 'Neon Glow Rim',
		summary: 'Electric flame-salt core behind dark liquid glass with luminous bloom and rim glow.',
		palette: 'copper',
		backColor: { r: 8, g: 10, b: 14 },
		transparent: false,
		textColor: '#f6fffd',
		activeTextColor: '#ffffff',
		surfaceBg: '#090b10',
		borderColor: 'rgba(72, 232, 198, 0.48)',
		rimLight: 'rgba(150, 255, 232, 0.82)',
		rimFill: 'rgba(92, 218, 255, 0.44)',
		sheenColor: 'rgba(110, 246, 218, 0.4)',
		scrimBg: 'rgba(6, 8, 12, 0.26)',
		shadow:
			'0 0 18px rgba(48, 216, 182, 0.26), 0 6px 18px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(140, 255, 230, 0.5)',
		filter: { blur: 0.3, saturate: 1.28, brightness: 1.08, contrast: 1.08, opacity: 0.96, backdropBlur: 0, hueRotate: 0 },
		bezel: NO_BEZEL,
		restOpacity: 0.88,
		glassRefraction: 0.72,
		glassReflectivity: 0.26,
		glassChromatic: 0.54,
		glassThickness: 0.13,
		curl: 32,
		viscosity: 0.01,
		densityDissipation: 0.34,
		velocityDissipation: 0.14,
		bloom: true,
		bloomIntensity: 0.62,
		shading: true,
		initialSplats: 6
	},
	subtle: {
		label: 'Quiet Glass Utility',
		summary: 'Minimalist clear hairline lens for copy icons, card toggles, tabs, and chips; bursts on click.',
		palette: 'amber',
		backColor: { r: 238, g: 231, b: 218 },
		transparent: true,
		textColor: 'var(--ink-soft, rgba(26, 24, 20, 0.76))',
		activeTextColor: 'var(--ink, #1a1814)',
		surfaceBg: 'rgba(255, 255, 255, 0.12)',
		borderColor: 'var(--hairline, rgba(26, 24, 20, 0.14))',
		rimLight: 'rgba(255, 255, 255, 0.76)',
		rimFill: 'rgba(255, 255, 255, 0.36)',
		sheenColor: 'rgba(255, 255, 255, 0.42)',
		scrimBg: 'rgba(244, 237, 224, 0.16)',
		shadow:
			'0 1px 4px rgba(26, 24, 20, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.62)',
		filter: { blur: 0.8, saturate: 0.54, brightness: 1.08, contrast: 0.98, opacity: 0.78, backdropBlur: 2, hueRotate: 0 },
		bezel: { depth: 0.28, maxPx: 18, strength: 1.35, dispersion: 0.35, backdropGain: 0.03 },
		restOpacity: 0.46,
		glassRefraction: 0.48,
		glassReflectivity: 0.16,
		glassChromatic: 0.24,
		glassThickness: 0.1,
		curl: 20,
		viscosity: 0.016,
		densityDissipation: 0.6,
		velocityDissipation: 0.24,
		bloom: false,
		bloomIntensity: 0.18,
		shading: true,
		initialSplats: 4
	}
};

export const FLUID_BUTTON_VARIANT_LIST = Object.keys(FLUID_BUTTON_VARIANTS) as FluidButtonVariant[];
export const FLUID_BUTTON_PALETTE_LIST = Object.keys(FLUID_BUTTON_PALETTES) as Exclude<
	FluidButtonPalette,
	'auto'
>[];
export const FLUID_BUTTON_SHAPE_LIST: FluidButtonShape[] = ['pill', 'squircle', 'rounded', 'square', 'circle'];
export const FLUID_BUTTON_MOTION_LIST: FluidButtonMotion[] = ['hover', 'ambient', 'energetic', 'still'];

/** Maps button contour shape to CSS border-radius. */
export function shapeBorderRadius(shape: FluidButtonShape): string {
	switch (shape) {
		case 'pill':
			return '999px';
		case 'squircle':
			return '14px';
		case 'rounded':
			return '9px';
		case 'square':
			return '10px';
		case 'circle':
			return '50%';
	}
}

/** Maps button contour shape to numeric radius and superellipse exponent for bezel optics. */
export function shapeOpticsGeometry(
	shape: FluidButtonShape,
	width: number,
	height: number
): { radius: number; exponent: number } {
	const minHalf = Math.min(width, height) * 0.5;
	switch (shape) {
		case 'pill':
		case 'circle':
			return { radius: minHalf, exponent: 2 };
		case 'squircle':
			return { radius: Math.min(16, minHalf * 0.85), exponent: 4 };
		case 'square':
			return { radius: Math.min(10, minHalf * 0.6), exponent: 3 };
		case 'rounded':
			return { radius: Math.min(9, minHalf * 0.55), exponent: 2 };
	}
}

/** Maps button contour shape to a matching FluidEngine ContainerShape for glass refraction. */
export function shapeToContainerShape(shape: FluidButtonShape): ContainerShape {
	if (shape === 'circle') {
		return { type: 'circle', cx: 0.5, cy: 0.5, radius: 0.49 };
	}
	const cornerRadius =
		shape === 'pill' ? 0.46 : shape === 'squircle' ? 0.24 : shape === 'square' ? 0.22 : 0.16;
	return {
		type: 'roundedRect',
		cx: 0.5,
		cy: 0.5,
		halfW: 0.495,
		halfH: 0.495,
		cornerRadius
	};
}

/** Motion profile parameters for `<FluidButton>`. Every non-reduced mode has hover + explosive click bursts. */
export function motionProfile(motion: FluidButtonMotion): {
	autoSplatRate: number;
	autoSplatSwirl: number;
	splatForce: number;
	hoverBoost: number;
	clickBurstCount: number;
	clickBurstForce: number;
} {
	switch (motion) {
		case 'still':
			return { autoSplatRate: 0, autoSplatSwirl: 0, splatForce: 3200, hoverBoost: 0, clickBurstCount: 0, clickBurstForce: 0 };
		case 'hover':
			return { autoSplatRate: 0, autoSplatSwirl: 240, splatForce: 5600, hoverBoost: 1.35, clickBurstCount: 12, clickBurstForce: 1240 };
		case 'ambient':
			return { autoSplatRate: 0.46, autoSplatSwirl: 300, splatForce: 6000, hoverBoost: 1.45, clickBurstCount: 12, clickBurstForce: 1300 };
		case 'energetic':
			return { autoSplatRate: 1.15, autoSplatSwirl: 480, splatForce: 7200, hoverBoost: 1.75, clickBurstCount: 14, clickBurstForce: 1480 };
	}
}

/**
 * Fold `frostiness` (one blur axis, CSS px) into filter overrides: it sets the
 * backdrop blur and a proportional fluid blur, while explicit `filter` fields win.
 */
export function frostFilter(frostiness: number | undefined, filter?: FluidButtonFilter): FluidButtonFilter | undefined {
	if (frostiness == null || !Number.isFinite(frostiness)) return filter;
	const f = Math.max(0, frostiness);
	return { backdropBlur: f, blur: Number((f * 0.38).toFixed(2)), ...filter };
}

/**
 * `glassAlpha` as the single tint layer between the fluid and the label (the
 * scrim), in the variant's tint colour. Transparent variants drop their surface
 * tint so alpha is the only tint; opaque bodies keep their solid surface.
 */
export function glassAlphaLayers(
	spec: Pick<FluidButtonVariantSpec, 'scrimBg' | 'surfaceBg' | 'transparent'>,
	glassAlpha: number | undefined
): { scrim: string; surface: string } {
	if (glassAlpha == null || !Number.isFinite(glassAlpha)) return { scrim: spec.scrimBg, surface: spec.surfaceBg };
	const a = Math.max(0, Math.min(1, glassAlpha));
	const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(spec.scrimBg);
	const rgb = m ? `${m[1]}, ${m[2]}, ${m[3]}` : '255, 255, 255';
	return {
		scrim: `rgba(${rgb}, ${Number(a.toFixed(3))})`,
		surface: spec.transparent ? 'transparent' : spec.surfaceBg
	};
}

/** Merge variant default filter with consumer overrides into a CSS `filter` string. */
export function buildFluidCssFilter(base: Required<FluidButtonFilter>, override?: FluidButtonFilter): {
	filterCss: string;
	backdropFilterCss: string;
	opacity: number;
} {
	const blur = override?.blur ?? base.blur;
	const saturate = override?.saturate ?? base.saturate;
	const brightness = override?.brightness ?? base.brightness;
	const contrast = override?.contrast ?? base.contrast;
	const opacity = override?.opacity ?? base.opacity;
	const backdropBlur = override?.backdropBlur ?? base.backdropBlur;
	const hueRotate = override?.hueRotate ?? base.hueRotate;

	const parts: string[] = [];
	if (blur > 0.01) parts.push(`blur(${Number(blur.toFixed(2))}px)`);
	if (Math.abs(saturate - 1) > 0.005) parts.push(`saturate(${Number(saturate.toFixed(2))})`);
	if (Math.abs(brightness - 1) > 0.005) parts.push(`brightness(${Number(brightness.toFixed(2))})`);
	if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${Number(contrast.toFixed(2))})`);
	if (Math.abs(hueRotate) > 0.1) parts.push(`hue-rotate(${Math.round(hueRotate)}deg)`);

	const backdropFilterCss =
		backdropBlur > 0.1
			? `blur(${Number(backdropBlur.toFixed(1))}px) saturate(${Math.round(115 + saturate * 30)}%)`
			: 'none';

	return {
		filterCss: parts.length ? parts.join(' ') : 'none',
		backdropFilterCss,
		opacity: Math.max(0, Math.min(1, opacity))
	};
}

/** Resolve dye palette for a `<FluidButton>` instance. */
export function resolveFluidButtonPalette(
	variant: FluidButtonVariant,
	palette: FluidButtonPalette = 'auto',
	customColors?: RGB[]
): FluidButtonResolvedPalette {
	if (customColors && customColors.length > 0) {
		return { colorful: false, colors: customColors };
	}
	const key = palette === 'auto' ? FLUID_BUTTON_VARIANTS[variant].palette : palette;
	return FLUID_BUTTON_PALETTES[key];
}

/** Produce a clean copyable Svelte snippet for a configured `<FluidButton>`. */
export function fluidButtonSnippet(
	opts: Pick<
		FluidButtonProps,
		| 'variant'
		| 'shape'
		| 'size'
		| 'motion'
		| 'palette'
		| 'filter'
		| 'glassRefraction'
		| 'glassChromatic'
		| 'glassReflectivity'
		| 'glassAlpha'
		| 'frostiness'
		| 'fluid'
		| 'curl'
		| 'viscosity'
		| 'bloom'
	>,
	label = 'Explore fluid'
): string {
	const attrs: string[] = [];
	if (opts.variant && opts.variant !== 'glass') attrs.push(`variant="${opts.variant}"`);
	if (opts.shape && opts.shape !== 'pill') attrs.push(`shape="${opts.shape}"`);
	if (opts.size && opts.size !== 'md') attrs.push(`size="${opts.size}"`);
	if (opts.motion && opts.motion !== 'hover') attrs.push(`motion="${opts.motion}"`);
	if (opts.palette && opts.palette !== 'auto') attrs.push(`palette="${opts.palette}"`);
	if (opts.fluid === false) attrs.push('fluid={false}');
	if (opts.glassAlpha !== undefined) attrs.push(`glassAlpha={${Number(opts.glassAlpha.toFixed(2))}}`);
	if (opts.frostiness !== undefined) attrs.push(`frostiness={${Number(opts.frostiness.toFixed(1))}}`);
	if (opts.glassRefraction !== undefined) attrs.push(`glassRefraction={${Number(opts.glassRefraction.toFixed(2))}}`);
	if (opts.glassReflectivity !== undefined)
		attrs.push(`glassReflectivity={${Number(opts.glassReflectivity.toFixed(2))}}`);
	if (opts.glassChromatic !== undefined) attrs.push(`glassChromatic={${Number(opts.glassChromatic.toFixed(2))}}`);
	if (opts.curl !== undefined) attrs.push(`curl={${Math.round(opts.curl)}}`);
	if (opts.viscosity !== undefined) attrs.push(`viscosity={${Number(opts.viscosity.toFixed(3))}}`);
	if (opts.bloom !== undefined) attrs.push(opts.bloom ? 'bloom' : 'bloom={false}');
	if (opts.filter && Object.keys(opts.filter).length > 0) {
		const entries = Object.entries(opts.filter)
			.filter(([, v]) => v !== undefined)
			.map(([k, v]) => `${k}: ${Number(Number(v).toFixed(2))}`);
		if (entries.length > 0) attrs.push(`filter={{ ${entries.join(', ')} }}`);
	}
	const open = attrs.length === 0 ? '<FluidButton>' : `<FluidButton\n\t${attrs.join('\n\t')}\n>`;
	return `<script>\n\timport { FluidButton } from 'svelte-fluid';\n</script>\n\n${open}\n\t${label}\n</FluidButton>`;
}
