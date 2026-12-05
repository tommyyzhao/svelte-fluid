// Unified demo-site theme registry: canonical Light (Paper Glass) and Dark (Velvet).
// Every demo page derives its CSS vars, fluid backColor, and reveal cover from the active theme.

import type { RGB } from '$lib/index.js';

export type DemoThemeId = 'paper-glass' | 'velvet';

export interface DemoTheme {
	id: DemoThemeId;
	name: string;
	group: 'Light' | 'Dark';
	/** Page background (hex). */
	paper: string;
	/** Card / surface background (hex). */
	card: string;
	/** Foreground text (hex). */
	ink: string;
	/** Accent / highlight (hex). */
	accent: string;
}

export const LIGHT_THEME_ID: DemoThemeId = 'paper-glass';
export const DARK_THEME_ID: DemoThemeId = 'velvet';

export const THEMES: DemoTheme[] = [
	{
		id: 'paper-glass',
		name: 'Paper Glass',
		group: 'Light',
		paper: '#f4ede0',
		card: '#ebe3d2',
		ink: '#1a1814',
		accent: '#8c2a1d'
	},
	{
		id: 'velvet',
		name: 'Velvet',
		group: 'Dark',
		paper: '#3a1f2c',
		card: '#4a2a37',
		ink: '#f5e8d4',
		accent: '#d4b896'
	}
];

export const DEFAULT_THEME_ID: DemoThemeId = LIGHT_THEME_ID;

export const THEME_STORAGE_KEY = 'svelte-fluid-demo-theme';

export function resolveStoredThemeId(saved: string | null | undefined): DemoThemeId {
	return saved === DARK_THEME_ID ? DARK_THEME_ID : LIGHT_THEME_ID;
}

export function toggleThemeId(current: string): DemoThemeId {
	return current === DARK_THEME_ID ? LIGHT_THEME_ID : DARK_THEME_ID;
}

export function themeById(id: string | null | undefined): DemoTheme {
	return id === DARK_THEME_ID ? THEMES[1] : THEMES[0];
}

/** Parse `#rrggbb` into the engine's 0–255 backColor convention. */
export function hexToRgb255(hex: string): RGB {
	return {
		r: parseInt(hex.slice(1, 3), 16),
		g: parseInt(hex.slice(3, 5), 16),
		b: parseInt(hex.slice(5, 7), 16)
	};
}

/** Parse `#rrggbb` into 0–1 linear RGB (reveal cover/accent convention). */
export function hexToRgb01(hex: string): RGB {
	const c = hexToRgb255(hex);
	return { r: c.r / 255, g: c.g / 255, b: c.b / 255 };
}

/** `#rrggbb` + alpha → `rgba()` string for derived CSS vars. */
export function rgbaFromHex(hex: string, alpha: number): string {
	const c = hexToRgb255(hex);
	return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
}

/** Linear blend between two hex colors, returned as 0–1 RGB. */
export function mix01(hexA: string, hexB: string, t: number): RGB {
	const a = hexToRgb01(hexA);
	const b = hexToRgb01(hexB);
	return {
		r: a.r + (b.r - a.r) * t,
		g: a.g + (b.g - a.g) * t,
		b: a.b + (b.b - a.b) * t
	};
}

/** Inline style string that overrides the page's themable CSS vars. */
export function themeStyle(t: DemoTheme): string {
	const isDark = t.group === 'Dark';
	return [
		`--paper: ${t.paper}`,
		`--card: ${t.card}`,
		`--surface: ${rgbaFromHex(t.card, isDark ? 0.78 : 0.72)}`,
		`--code-bg: ${rgbaFromHex(t.ink, isDark ? 0.08 : 0.04)}`,
		`--ink: ${t.ink}`,
		`--ink-soft: ${rgbaFromHex(t.ink, 0.62)}`,
		`--ink-faint: ${rgbaFromHex(t.ink, 0.14)}`,
		`--hairline: ${rgbaFromHex(t.ink, isDark ? 0.14 : 0.11)}`,
		`--rule: ${rgbaFromHex(t.ink, isDark ? 0.24 : 0.18)}`,
		`--hover: ${rgbaFromHex(t.ink, isDark ? 0.07 : 0.045)}`,
		`--accent: ${t.accent}`
	].join('; ');
}
