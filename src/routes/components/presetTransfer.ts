/*
 * Preset → Playground transfer (demo site).
 *
 * Pure mapping from a registry preset's config to the playground editor's
 * control state, so "Open in Playground" loads the same configuration. The
 * playground also renders the EXACT preset (via its config) for full fidelity;
 * this mapping hydrates the editable controls and reports which config
 * dimensions the slider editor cannot represent (for an honest UI note).
 *
 * Kept pure and framework-free so it is unit-testable without mounting.
 */

import type { PresetDefinition } from '$lib/presets/registry.js';
import type { RGB } from '$lib/engine/types.js';

export type EditorMode = 'fluid' | 'flow' | 'reveal' | 'sticky' | 'distortion';
export type ContainerType = 'none' | 'circle' | 'roundedRect' | 'frame' | 'annulus';
export type FlowScene = 'GasFlare' | 'Venturi' | 'Karman' | 'TeslaValve' | 'CustomFlow';
export type FlowBoundaryPreset = 'channel' | 'open' | 'box';
export type FlowVisualizationChoice = 'dye' | 'speed' | 'temperature';
export type FlowTransferChoice = 'ink' | 'water' | 'fire' | 'cfd';

export interface CustomFlowControls {
	boundary: FlowBoundaryPreset;
	sourceRate: number;
	sourceVelocity: number;
	sourceWidth: number;
	scalarHeat: number;
	pressureForce: number;
	buoyancy: number;
	visualization: FlowVisualizationChoice;
	transfer: FlowTransferChoice;
}

/** Numeric controls the playground exposes as sliders. */
export const EDITOR_SCALAR_KEYS = [
	'curl',
	'splatRadius',
	'splatForce',
	'densityDissipation',
	'initialDensityDissipation',
	'initialDensityDissipationDuration',
	'velocityDissipation',
	'ambientDrift',
	'maxTimeStep',
	'substeps',
	'viscosity',
	'viscosityIterations',
	'wallFriction',
	'wallFrictionWidth',
	'pressure',
	'pressureIterations',
	'autoSplatRate',
	'autoSplatCount',
	'autoSplatVelocityX',
	'autoSplatVelocityY',
	'autoSplatCenterX',
	'autoSplatCenterY',
	'autoSplatBandWidth',
	'autoSplatBandHeight',
	'autoSplatSwirl'
] as const;

/** Boolean toggles the playground exposes. */
export const EDITOR_BOOL_KEYS = [
	'bloom',
	'shading',
	'sunrays',
	'colorful',
	'splatOnHover',
	'transparent',
	'autoSplatEvenX'
] as const;

export interface EditorState {
	mode: EditorMode;
	flowScene?: FlowScene;
	containerType: ContainerType;
	glass: boolean;
	backColor?: RGB;
	scalars: Record<string, number>;
	bools: Record<string, boolean>;
	/** Config dimensions the slider editor cannot reproduce (shown as a note). */
	unrepresented: string[];
}

const FLOW_SCENES = new Set(['GasFlare', 'Venturi', 'Karman', 'TeslaValve']);
const ANALYTICAL_SHAPES = new Set(['circle', 'roundedRect', 'frame', 'annulus']);

/**
 * Map a registry preset to the playground editor's control state. Flow presets
 * resolve to their flow scene (rendered by the real component); container/
 * classic presets hydrate the scalar/boolean sliders, container type, glass,
 * and background.
 */
export function presetToEditorState(def: PresetDefinition): EditorState {
	const c = def.config;
	const isFlow = !!c.flow;
	const shapeType = c.containerShape?.type;
	const containerType: ContainerType =
		shapeType && ANALYTICAL_SHAPES.has(shapeType) ? (shapeType as ContainerType) : 'none';

	const scalars: Record<string, number> = {};
	for (const k of EDITOR_SCALAR_KEYS) {
		const v = c[k];
		if (typeof v === 'number') scalars[k] = v;
	}
	const bools: Record<string, boolean> = {};
	for (const k of EDITOR_BOOL_KEYS) {
		const v = c[k];
		if (typeof v === 'boolean') bools[k] = v;
	}

	const unrepresented: string[] = [];
	if (c.presetSplats) unrepresented.push('presetSplats');
	if (c.flow) unrepresented.push('flow');
	if (c.obstructions) unrepresented.push('obstructions');
	if (c.obstructionColor) unrepresented.push('obstructionColor');
	if (shapeType === 'svgPath') unrepresented.push('containerShape (svgPath)');

	return {
		mode: isFlow ? 'flow' : 'fluid',
		flowScene: isFlow ? (FLOW_SCENES.has(def.id) ? (def.id as FlowScene) : 'CustomFlow') : undefined,
		containerType,
		glass: !!c.glass,
		backColor: c.backColor,
		scalars,
		bools,
		unrepresented
	};
}

/** Parse a `?preset=<id>` value into a known preset id, or null. */
export function parsePresetParam(value: string | null, knownIds: readonly string[]): string | null {
	if (!value) return null;
	return knownIds.includes(value) ? value : null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const roundStep = (v: number, step: number) => Math.round(v / step) * step;

/**
 * Derive initial Custom FlowConfig slider values from a flow preset so
 * "Edit Custom FlowConfig" forks the active scene instead of jumping to
 * unrelated defaults.
 */
export function flowPresetToCustomControls(def: PresetDefinition): CustomFlowControls {
	const flow = def.config.flow;
	const b = flow?.boundary;
	let boundary: FlowBoundaryPreset = 'channel';
	if (b) {
		if (b.left === 'wall' && b.right === 'wall' && b.top === 'wall' && b.bottom === 'wall') {
			boundary = 'box';
		} else if (b.top === 'open' || b.bottom === 'open') {
			boundary = 'open';
		}
	}

	const sources = flow?.sources ?? [];
	const first = sources[0];
	const sourceRate = first?.rate !== undefined ? clamp(Math.round(first.rate), 5, 80) : 44;
	const rawSpeed = first?.velocity ? Math.hypot(first.velocity.x, first.velocity.y) : 0;
	const sourceVelocity = rawSpeed > 0 ? clamp(roundStep(rawSpeed, 10), 80, 720) : 240;

	let sourceWidth = 0.58;
	if (first?.kind === 'line') {
		const len = Math.hypot(first.to.x - first.from.x, first.to.y - first.from.y);
		if (len > 0) sourceWidth = Number(clamp(roundStep(len, 0.02), 0.1, 0.9).toFixed(2));
	} else if (sources.length > 1 && sources.every((s) => s.kind === 'point')) {
		const ys = sources.map((s) => (s.kind === 'point' ? s.y : 0.5));
		const span = Math.max(...ys) - Math.min(...ys);
		if (span > 0) sourceWidth = Number(clamp(roundStep(span, 0.02), 0.1, 0.9).toFixed(2));
	}

	const rawHeat = first?.scalars?.temperature ?? 0;
	const scalarHeat = Number(clamp(roundStep(rawHeat, 0.05), 0, 3).toFixed(2));

	const forces = flow?.forces ?? [];
	const pg = forces.find((f) => f.kind === 'pressureGradient');
	const pressureForce =
		pg && pg.kind === 'pressureGradient'
			? clamp(Math.round(Math.hypot(pg.vector.x, pg.vector.y)), 0, 80)
			: 0;
	const buoy = forces.find((f) => f.kind === 'buoyancy');
	const buoyancy =
		buoy && buoy.kind === 'buoyancy' ? clamp(roundStep(buoy.strength, 5), 0, 320) : 0;

	const vis = flow?.visualization;
	const validTransfers = new Set<FlowTransferChoice>(['ink', 'water', 'fire', 'cfd']);
	const rawTransfer = vis?.transfer && validTransfers.has(vis.transfer as FlowTransferChoice)
		? (vis.transfer as FlowTransferChoice)
		: undefined;
	let visualization: FlowVisualizationChoice = 'dye';
	let transfer: FlowTransferChoice = rawTransfer ?? 'ink';
	if (vis?.emission || vis?.colorBy === 'temperature') {
		visualization = 'temperature';
		transfer = rawTransfer && rawTransfer !== 'cfd' ? rawTransfer : 'fire';
	} else if (vis?.colorBy === 'speed') {
		visualization = 'speed';
		transfer = 'cfd';
	}

	return {
		boundary,
		sourceRate,
		sourceVelocity,
		sourceWidth,
		scalarHeat,
		pressureForce,
		buoyancy,
		visualization,
		transfer
	};
}
