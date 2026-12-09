<!--
  Interactive playground for <Fluid>, Flow scenes, <FluidReveal>, <FluidStick>,
  and <FluidDistortion>. Extracted from +page.svelte with unified preset selection,
  native color picker, populated flow preset sidebar, crisp native pill controls,
  and SVG CopyButton snippet header.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import {
		Fluid,
		FluidDistortion,
		FluidReveal,
		FluidStick,
		GasFlare,
		Karman,
		MetaballButton,
		TeslaValve,
		Venturi,
		type DissipationCurve,
		type DyeAdvection,
		type FlowConfig,
		type FluidHandle,
		type InitialFillConfig,
		type InitialSplatDistribution,
		type MetaballButtonSize,
		type MetaballCursorMode,
		type MetaballLook,
		type MetaballMaterial,
		type MetaballShape,
		type MetaballTone,
		type PointerMode,
		type RevealCoverFit,
		type RGB,
		type ToneMapping
	} from '$lib/index.js';
	import {
		METABALL_MATERIALS,
		METABALL_MATERIAL_LIST,
		METABALL_SHAPE_LIST
	} from '$lib/engine/metaball/physics.js';
	import { PRESETS as REGISTRY_PRESETS, PRESET_BY_ID } from '$lib/presets/registry.js';
	import { presetUsageSnippet, presetScaffoldSnippet, configValueLiteral } from './presetSnippet.js';
	import {
		flowPresetToCustomControls,
		parsePresetParam,
		presetToEditorState,
		type FlowBoundaryPreset,
		type FlowScene,
		type FlowTransferChoice,
		type FlowVisualizationChoice
	} from './presetTransfer.js';
	import CopyButton from './CopyButton.svelte';
	import IconAction from './IconAction.svelte';

	let {
		paperColor,
		cardColor,
		revealCoverColor,
		revealFringeColor,
		revealAccentColor,
		stickyAutoAnimate,
		themeTone = 'light',
		standalone = false
	}: {
		paperColor: RGB;
		cardColor: RGB;
		revealCoverColor: RGB;
		revealFringeColor: RGB;
		revealAccentColor: RGB;
		stickyAutoAnimate: boolean;
		themeTone?: MetaballTone;
		standalone?: boolean;
	} = $props();

	export type PlaygroundMode = 'fluid' | 'flow' | 'reveal' | 'sticky' | 'distortion' | 'buttons';
	type ContainerChoice = 'none' | 'circle' | 'roundedRect' | 'frame' | 'annulus';

	let mode = $state<PlaygroundMode>('fluid');
	let flowScene = $state<FlowScene>('TeslaValve');
	let presetView = $state<string | null>(null);
	let activeQuick = $state<string | null>('Default');
	let showFullRecipe = $state(false);

	// Fluid / solver controls
	let curl = $state(30);
	let splatRadius = $state(0.25);
	let splatForce = $state(6000);
	let densityDissipation = $state(1.0);
	let velocityDissipation = $state(0.2);
	let pressure = $state(0.8);
	let maxTimeStep = $state(1 / 60);
	let substeps = $state(1);
	let viscosity = $state(0);
	let viscosityIterations = $state(8);
	let wallFriction = $state(0);
	let wallFrictionWidth = $state(1);
	let pressureIterations = $state(20);

	// Auto-splat controls
	let autoSplatRate = $state(0.45);
	let autoSplatCount = $state(1);
	let autoSplatSwirl = $state(350);

	// Afterglow / lock-in / stir controls
	type ColorRampPreset = 'none' | 'thermal' | 'aurora' | 'obsidian';
	const COLOR_RAMP_PRESETS: Record<Exclude<ColorRampPreset, 'none'>, { label: string; stops: RGB[]; range: [number, number] }> = {
		thermal: {
			label: 'Thermal',
			stops: [
				{ r: 0.03, g: 0.02, b: 0.08 },
				{ r: 0.18, g: 0.05, b: 0.34 },
				{ r: 0.68, g: 0.12, b: 0.32 },
				{ r: 0.98, g: 0.46, b: 0.1 },
				{ r: 1.15, g: 0.88, b: 0.45 },
				{ r: 1.65, g: 1.58, b: 1.48 }
			],
			range: [0.42, 1.02]
		},
		aurora: {
			label: 'Aurora',
			stops: [
				{ r: 0.02, g: 0.03, b: 0.1 },
				{ r: 0.07, g: 0.18, b: 0.45 },
				{ r: 0.14, g: 0.62, b: 0.78 },
				{ r: 0.56, g: 0.32, b: 0.86 },
				{ r: 0.95, g: 0.72, b: 0.96 },
				{ r: 1.6, g: 1.6, b: 1.65 }
			],
			range: [0.42, 1.02]
		},
		obsidian: {
			label: 'Obsidian',
			stops: [
				{ r: 0.04, g: 0.04, b: 0.06 },
				{ r: 0.16, g: 0.18, b: 0.24 },
				{ r: 0.44, g: 0.46, b: 0.54 },
				{ r: 0.86, g: 0.78, b: 0.66 },
				{ r: 1.55, g: 1.52, b: 1.46 }
			],
			range: [0.42, 1.02]
		}
	};
	let fluidStageRef = $state<{ handle: FluidHandle } | undefined>(undefined);
	let presetStageRef = $state<{ handle: FluidHandle } | undefined>(undefined);
	let pointerMode = $state<PointerMode>('splat');
	let initialFillMode = $state<'none' | 'palette' | 'energy'>('none');
	let initialFillIntensity = $state(3.1);
	let initialFillHotHex = $state('#fffaf0');
	let initialFillSwirl = $state(22);
	let initialSplatRadius = $state(0);
	let initialSplatDensity = $state(0);
	let initialSplatIntensity = $state(1);
	let initialBackColor = $state<RGB | null>(null);
	let initialBackColorDuration = $state(0);
	let initialSplatDistribution = $state<InitialSplatDistribution>('random');
	let initialDensityDissipation = $state(1.0);
	let initialDensityDissipationDuration = $state(0);
	let initialDensityDissipationCurve = $state<DissipationCurve>('linear');
	let interactionDensityDissipation = $state(0);
	let densityLockTarget = $state(0);
	let dyeAdvection = $state<DyeAdvection>('semilagrangian');
	let colorRampPreset = $state<ColorRampPreset>('none');
	let ambientDrift = $state(0);
	let toneMapping = $state<ToneMapping>('none');
	let decayManuallyLocked = $state(false);
	let fluidKey = $state(0);

	const activeColorRamp = $derived<ReadonlyArray<RGB> | null>(
		colorRampPreset === 'none' ? null : COLOR_RAMP_PRESETS[colorRampPreset].stops
	);
	const activeColorRampRange = $derived<[number, number]>(
		colorRampPreset === 'none' ? [0, 1] : COLOR_RAMP_PRESETS[colorRampPreset].range
	);
	const activeInitialFill = $derived.by<InitialFillConfig | null>(() => {
		if (initialFillMode === 'none') return null;
		const hot255 = hexToRgb(initialFillHotHex);
		const hotColor: RGB = { r: hot255.r / 255, g: hot255.g / 255, b: hot255.b / 255 };
		return {
			mode: initialFillMode,
			hotColor,
			intensity: initialFillIntensity,
			scale: 2.3,
			contrast: initialFillMode === 'energy' ? 0.55 : 0.48,
			swirl: initialFillSwirl
		};
	});

	function activeFluidHandle(): FluidHandle | undefined {
		return presetView ? presetStageRef?.handle : fluidStageRef?.handle;
	}

	function reigniteStage() {
		decayManuallyLocked = false;
		const h = activeFluidHandle();
		if (h) h.reseed();
		else fluidKey++;
	}

	function toggleDecayLock() {
		const h = activeFluidHandle();
		if (!h) return;
		if (decayManuallyLocked || h.isDecayLocked) {
			h.unlockDecay();
			decayManuallyLocked = false;
		} else {
			h.lockDecay();
			decayManuallyLocked = true;
		}
	}

	// Visual toggles
	let bloom = $state(true);
	let shading = $state(true);
	let sunrays = $state(true);
	let colorful = $state(true);
	let splatOnHover = $state(true);
	let transparent = $state(false);
	let backColor = $state<RGB>({ r: 247, g: 248, b: 250 });
	let backColorCustom = $state(false);
	let containerType = $state<ContainerChoice>('none');
	let glass = $state(false);

	// Mode-specific controls
	let revealSensitivity = $state(0.1);
	let revealAutoReveal = $state(false);
	let revealFadeBack = $state(true);
	let revealCoverMode = $state<'texture' | 'solid'>('texture');
	let revealCoverFit = $state<RevealCoverFit>('tile');
	let revealCoverScale = $state(0.65);
	let stickyText = $state('FLUID');
	let stickyAutoAnimateOn = $state(true);
	let distortionStrength = $state(0.35);
	let distortionIntensity = $state(24);
	let distortionField = $state<'pressure' | 'acceleration' | 'velocity'>('pressure');

	// Metaball Button Lab controls (full physics & tuning inside Playground 'buttons' tab)
	const BUTTON_LAB_LOOKS: Array<{ id: MetaballLook; label: string; buttonText: string }> = [
		{ id: 'glass', label: 'Glass', buttonText: 'Liquid Glass' },
		{ id: 'mercury', label: 'Mercury', buttonText: 'Chrome' },
		{ id: 'gel', label: 'Gel', buttonText: 'Tinted Gel' },
		{ id: 'fluid', label: 'Fluid', buttonText: 'Fluid Core' }
	];
	let mbMaterial = $state<MetaballMaterial>('water');
	let mbCursorMode = $state<MetaballCursorMode>('attract');
	let mbShape = $state<MetaballShape>('circle');
	let mbSize = $state<MetaballButtonSize>('md');
	let mbPinchOff = $state(true);
	let mbSplatter = $state(true);
	let mbPinchSpeed = $state(520);
	let mbGravity = $state(true);
	let mbEscapeBounds = $state(true);
	let mbStiffness = $state(1.0);
	let mbDamping = $state(1.0);
	let mbPull = $state(1.0);
	let mbAccent = $state('#2484f5');

	// Custom Flow controls
	const FLOW_OUTLET_WIDTH = 0.04;
	let flowBoundaryPreset = $state<FlowBoundaryPreset>('channel');
	let flowSourceRate = $state(44);
	let flowSourceVelocity = $state(360);
	let flowSourceWidth = $state(0.58);
	let flowScalarHeat = $state(1.4);
	let flowPressureForce = $state(18);
	let flowBuoyancy = $state(55);
	let flowVisualization = $state<FlowVisualizationChoice>('dye');
	let flowTransfer = $state<FlowTransferChoice>('ink');

	const effectiveStickyText = $derived(stickyText.trim() || 'FLUID');

	let stickyKey = $state(0);
	let distortKey = $state(0);
	let revealKey = $state(0);

	// Reveal uncovers a picture through a tileable damask texture; distortion warps
	// a 0.5 KB grid, which shows the displacement field more plainly and loads at once.
	const stageImage = `${base}/bosch-garden.jpg`;
	const revealCoverImage = `${base}/reveal-damask.svg`;
	const revealTextureFallbackColor: RGB = { r: 0.075, g: 0.16, b: 0.155 };
	const distortionImage = `${base}/distortion-grid.svg`;

	// Props each stage passes, with the defaults of the component it renders
	// (engine defaults overridden by FluidReveal / FluidStick / FluidDistortion).
	const ENGINE = {
		curl: 30,
		splatRadius: 0.25,
		splatForce: 6000,
		densityDissipation: 1,
		velocityDissipation: 0.2,
		pressure: 0.8,
		pressureIterations: 20
	};
	const SNIPPET_DEFAULTS: Record<PlaygroundMode, Record<string, number | boolean>> = {
		fluid: {
			...ENGINE,
			maxTimeStep: 1 / 60,
			substeps: 1,
			viscosity: 0,
			viscosityIterations: 8,
			wallFriction: 0,
			wallFrictionWidth: 1,
			autoSplatRate: 0,
			autoSplatCount: 1,
			autoSplatSwirl: 0,
			bloom: true,
			shading: true,
			sunrays: true,
			colorful: true,
			splatOnHover: false,
			transparent: false
		},
		flow: {
			...ENGINE,
			maxTimeStep: 1 / 60,
			substeps: 1,
			viscosity: 0,
			viscosityIterations: 8,
			wallFriction: 0,
			wallFrictionWidth: 1
		},
		reveal: {
			curl: 0,
			splatRadius: 0.2,
			splatForce: 6000,
			velocityDissipation: 0.98,
			pressure: 1,
			pressureIterations: 20,
			bloom: false,
			shading: false,
			sunrays: false,
			colorful: true,
			splatOnHover: false,
			transparent: false,
			autoAnimate: false,
			revealSensitivity: 0.1,
			fadeBack: true
		},
		sticky: {
			...ENGINE,
			curl: 20,
			splatRadius: 1,
			densityDissipation: 0.98,
			bloom: false,
			shading: true,
			sunrays: false,
			colorful: true,
			splatOnHover: true,
			transparent: false,
			autoAnimate: true
		},
		distortion: {
			...ENGINE,
			curl: 0,
			splatRadius: 1,
			densityDissipation: 0.98,
			velocityDissipation: 0.97,
			pressure: 0,
			distortionPower: 0.4,
			intensity: 24
		},
		buttons: {}
	};

	// Keep background anchored to theme unless the user explicitly customized it.
	$effect(() => {
		if (!backColorCustom) {
			backColor = { ...paperColor };
		}
	});

	// Glass requires a container shape.
	$effect(() => {
		if (glass && containerType === 'none') containerType = 'roundedRect';
	});

	function rgbToHex(c: RGB) {
		const h = (n: number) =>
			Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
		return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
	}
	function hexToRgb(hex: string): RGB {
		const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
		if (!m) return { r: 0, g: 0, b: 0 };
		return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
	}

	function parseHexColor(raw: string): RGB | null {
		const trimmed = raw.trim().replace(/^#/, '');
		if (/^[a-f\d]{6}$/i.test(trimmed)) return hexToRgb(`#${trimmed}`);
		if (/^[a-f\d]{3}$/i.test(trimmed)) {
			const expanded = trimmed
				.split('')
				.map((ch) => ch + ch)
				.join('');
			return hexToRgb(`#${expanded}`);
		}
		return null;
	}

	let backColorHex = $derived(rgbToHex(backColor));
	let backColorInput = $state('#f7f8fa');

	$effect(() => {
		backColorInput = backColorHex;
	});

	function onColorChange(hex: string) {
		const parsed = parseHexColor(hex);
		if (parsed) {
			backColor = parsed;
			backColorCustom = true;
			markCustom();
		}
	}

	function onColorTextInput(raw: string) {
		backColorInput = raw;
		const trimmed = raw.trim().replace(/^#/, '');
		if (/^[a-f\d]{6}$/i.test(trimmed)) {
			backColor = hexToRgb(`#${trimmed}`);
			backColorCustom = true;
			markCustom();
		}
	}

	function onColorTextBlur() {
		const parsed = parseHexColor(backColorInput);
		if (parsed) {
			backColor = parsed;
			backColorCustom = true;
			markCustom();
		}
		backColorInput = rgbToHex(backColor);
	}

	function markCustom() {
		activeQuick = null;
		presetView = null;
	}

	type QuickPreset = {
		mode: PlaygroundMode;
		curl?: number;
		splatRadius?: number;
		splatForce?: number;
		densityDissipation?: number;
		velocityDissipation?: number;
		pressure?: number;
		pressureIterations?: number;
		viscosity?: number;
		viscosityIterations?: number;
		bloom?: boolean;
		shading?: boolean;
		sunrays?: boolean;
		colorful?: boolean;
		splatOnHover?: boolean;
		containerType?: ContainerChoice;
		glass?: boolean;
		flowScene?: FlowScene;
		distortionField?: 'pressure' | 'acceleration' | 'velocity';
		autoAnimate?: boolean;
		pointerMode?: PointerMode;
		initialFillMode?: 'none' | 'palette' | 'energy';
		initialFillIntensity?: number;
		initialFillHotHex?: string;
		initialFillSwirl?: number;
		initialSplatRadius?: number;
		initialSplatDensity?: number;
		initialSplatIntensity?: number;
		initialSplatDistribution?: InitialSplatDistribution;
		initialDensityDissipation?: number;
		initialDensityDissipationDuration?: number;
		initialDensityDissipationCurve?: DissipationCurve;
		interactionDensityDissipation?: number;
		densityLockTarget?: number;
		dyeAdvection?: DyeAdvection;
		colorRampPreset?: ColorRampPreset;
		ambientDrift?: number;
		toneMapping?: ToneMapping;
		autoSplatRate?: number;
		backColor?: RGB;
		initialBackColor?: RGB | null;
		initialBackColorDuration?: number;
	};

	const QUICK_PRESETS: Record<string, QuickPreset> = {
		Default: {
			mode: 'fluid',
			curl: 30,
			splatRadius: 0.25,
			splatForce: 6000,
			densityDissipation: 1.0,
			velocityDissipation: 0.2,
			pressure: 0.8,
			pressureIterations: 20,
			bloom: true,
			shading: true,
			sunrays: true,
			colorful: true,
			splatOnHover: true,
			containerType: 'none',
			glass: false
		},
		Afterglow: {
			mode: 'fluid',
			curl: 22,
			splatRadius: 0.32,
			splatForce: 4200,
			densityDissipation: 0,
			initialDensityDissipation: 1.95,
			initialDensityDissipationDuration: 8.0,
			initialDensityDissipationCurve: 'exp',
			interactionDensityDissipation: 0,
			densityLockTarget: 0,
			velocityDissipation: 0.72,
			viscosity: 0.08,
			viscosityIterations: 4,
			pressure: 0.8,
			pressureIterations: 24,
			autoSplatRate: 0,
			bloom: true,
			shading: true,
			sunrays: false,
			colorful: true,
			splatOnHover: true,
			containerType: 'none',
			glass: false,
			pointerMode: 'hybrid',
			initialFillMode: 'none',
			initialSplatRadius: 2.2,
			initialSplatDensity: 24,
			initialSplatIntensity: 12,
			initialSplatDistribution: 'stratified',
			dyeAdvection: 'maccormack',
			colorRampPreset: 'none',
			ambientDrift: 0,
			toneMapping: 'none',
			backColor: { r: 6, g: 6, b: 10 },
			initialBackColor: { r: 255, g: 255, b: 255 },
			initialBackColorDuration: 3.5
		},
		FuzzyLiquid: {
			mode: 'fluid',
			curl: 4,
			splatRadius: 0.28,
			splatForce: 2200,
			densityDissipation: 0,
			initialDensityDissipation: 0.95,
			initialDensityDissipationDuration: 5.5,
			initialDensityDissipationCurve: 'exp',
			interactionDensityDissipation: 0,
			densityLockTarget: 0,
			velocityDissipation: 0.42,
			viscosity: 0.12,
			viscosityIterations: 6,
			pressure: 0.8,
			pressureIterations: 24,
			autoSplatRate: 0,
			bloom: true,
			shading: true,
			sunrays: false,
			colorful: true,
			splatOnHover: true,
			containerType: 'none',
			glass: false,
			pointerMode: 'hybrid',
			initialFillMode: 'palette',
			initialFillIntensity: 3.4,
			initialFillHotHex: '#fffcf5',
			initialFillSwirl: 12,
			initialSplatRadius: 0,
			initialSplatDensity: 0,
			initialSplatIntensity: 1,
			initialSplatDistribution: 'random',
			dyeAdvection: 'semilagrangian',
			colorRampPreset: 'none',
			ambientDrift: 0,
			toneMapping: 'agx',
			backColor: { r: 6, g: 6, b: 10 },
			initialBackColor: { r: 255, g: 252, b: 245 },
			initialBackColorDuration: 2.6
		},
		Glass: {
			mode: 'fluid',
			curl: 28,
			splatRadius: 0.32,
			splatForce: 4500,
			densityDissipation: 0.35,
			velocityDissipation: 0.1,
			bloom: true,
			shading: true,
			sunrays: false,
			colorful: true,
			splatOnHover: true,
			containerType: 'roundedRect',
			glass: true
		},
		'Bold Ink': {
			mode: 'fluid',
			curl: 22,
			splatRadius: 0.72,
			splatForce: 8500,
			densityDissipation: 0.45,
			shading: false,
			bloom: true,
			sunrays: false,
			splatOnHover: true,
			containerType: 'none',
			glass: false
		},
		TeslaValve: { mode: 'flow', flowScene: 'TeslaValve' },
		Reveal: {
			mode: 'reveal',
			curl: 0,
			velocityDissipation: 0.95,
			splatRadius: 0.2,
			pressure: 1.0,
			pressureIterations: 10,
			bloom: false,
			shading: false,
			sunrays: false,
			colorful: true,
			splatOnHover: false,
			containerType: 'none',
			glass: false,
			autoAnimate: true
		},
		Sticky: {
			mode: 'sticky',
			curl: 20,
			splatRadius: 1.0,
			densityDissipation: 0.98,
			velocityDissipation: 0.2,
			bloom: false,
			shading: true,
			sunrays: false,
			colorful: true,
			splatOnHover: true,
			containerType: 'none',
			glass: false
		},
		Distortion: {
			mode: 'distortion',
			curl: 0,
			velocityDissipation: 0.97,
			densityDissipation: 0.98,
			pressure: 0,
			splatRadius: 1.0,
			bloom: false,
			shading: false,
			sunrays: false,
			colorful: false,
			splatOnHover: false,
			containerType: 'none',
			glass: false,
			distortionField: 'pressure'
		}
	};

	function resetEditorControls() {
		const d = QUICK_PRESETS.Default;
		curl = d.curl!;
		splatRadius = d.splatRadius!;
		splatForce = d.splatForce!;
		densityDissipation = d.densityDissipation!;
		velocityDissipation = d.velocityDissipation!;
		pressure = d.pressure!;
		pressureIterations = d.pressureIterations!;
		maxTimeStep = 1 / 60;
		substeps = 1;
		viscosity = 0;
		viscosityIterations = 8;
		wallFriction = 0;
		wallFrictionWidth = 1;
		autoSplatRate = 0.45;
		autoSplatCount = 1;
		autoSplatSwirl = 350;
		pointerMode = 'splat';
		initialFillMode = 'none';
		initialFillIntensity = 3.1;
		initialFillHotHex = '#fffaf0';
		initialFillSwirl = 22;
		initialSplatRadius = 0;
		initialSplatDensity = 0;
		initialSplatIntensity = 1;
		initialBackColor = null;
		initialBackColorDuration = 0;
		initialSplatDistribution = 'random';
		initialDensityDissipation = 1.0;
		initialDensityDissipationDuration = 0;
		initialDensityDissipationCurve = 'linear';
		interactionDensityDissipation = 0;
		densityLockTarget = 0;
		dyeAdvection = 'semilagrangian';
		colorRampPreset = 'none';
		ambientDrift = 0;
		toneMapping = 'none';
		decayManuallyLocked = false;
		bloom = d.bloom!;
		shading = d.shading!;
		sunrays = d.sunrays!;
		colorful = d.colorful!;
		splatOnHover = d.splatOnHover!;
		transparent = false;
		containerType = d.containerType!;
		glass = d.glass!;
		revealSensitivity = 0.1;
		revealAutoReveal = false;
		revealFadeBack = true;
		revealCoverMode = 'texture';
		revealCoverFit = 'tile';
		revealCoverScale = 0.65;
		stickyText = 'FLUID';
		stickyAutoAnimateOn = true;
		distortionStrength = 0.35;
		distortionIntensity = 24;
		backColorCustom = false;
		backColor = { ...paperColor };
	}

	function applyEditorState(s: ReturnType<typeof presetToEditorState>) {
		containerType = s.containerType;
		glass = s.glass;
		if (s.backColor) {
			backColor = { ...s.backColor };
			backColorCustom = true;
		}
		const sc = s.scalars;
		if (sc.curl !== undefined) curl = sc.curl;
		if (sc.splatRadius !== undefined) splatRadius = sc.splatRadius;
		if (sc.splatForce !== undefined) splatForce = sc.splatForce;
		if (sc.densityDissipation !== undefined) densityDissipation = sc.densityDissipation;
		if (sc.velocityDissipation !== undefined) velocityDissipation = sc.velocityDissipation;
		if (sc.maxTimeStep !== undefined) maxTimeStep = sc.maxTimeStep;
		if (sc.substeps !== undefined) substeps = sc.substeps;
		if (sc.viscosity !== undefined) viscosity = sc.viscosity;
		if (sc.viscosityIterations !== undefined) viscosityIterations = sc.viscosityIterations;
		if (sc.wallFriction !== undefined) wallFriction = sc.wallFriction;
		if (sc.wallFrictionWidth !== undefined) wallFrictionWidth = sc.wallFrictionWidth;
		if (sc.pressure !== undefined) pressure = sc.pressure;
		if (sc.pressureIterations !== undefined) pressureIterations = sc.pressureIterations;
		if (sc.autoSplatRate !== undefined) autoSplatRate = sc.autoSplatRate;
		if (sc.autoSplatCount !== undefined) autoSplatCount = sc.autoSplatCount;
		if (sc.autoSplatSwirl !== undefined) autoSplatSwirl = sc.autoSplatSwirl;
		if (sc.initialDensityDissipation !== undefined) initialDensityDissipation = sc.initialDensityDissipation;
		if (sc.initialDensityDissipationDuration !== undefined) initialDensityDissipationDuration = sc.initialDensityDissipationDuration;
		if (sc.ambientDrift !== undefined) ambientDrift = sc.ambientDrift;
		const bo = s.bools;
		if (bo.bloom !== undefined) bloom = bo.bloom;
		if (bo.shading !== undefined) shading = bo.shading;
		if (bo.sunrays !== undefined) sunrays = bo.sunrays;
		if (bo.colorful !== undefined) colorful = bo.colorful;
		if (bo.splatOnHover !== undefined) splatOnHover = bo.splatOnHover;
		if (bo.transparent !== undefined) transparent = bo.transparent;
	}

	export function applyQuickPreset(name: string, container?: ContainerChoice, scroll = false) {
		if (!QUICK_PRESETS[name]) return;
		// Layer on Default and reset every unlisted control, so a chip (or Reset)
		// gives the same result whatever was selected before it.
		const p = { ...QUICK_PRESETS.Default, ...QUICK_PRESETS[name] };
		resetEditorControls();
		presetView = null;
		showFullRecipe = false;
		mode = p.mode;
		if (p.curl !== undefined) curl = p.curl;
		if (p.splatRadius !== undefined) splatRadius = p.splatRadius;
		if (p.splatForce !== undefined) splatForce = p.splatForce;
		if (p.densityDissipation !== undefined) densityDissipation = p.densityDissipation;
		if (p.velocityDissipation !== undefined) velocityDissipation = p.velocityDissipation;
		if (p.pressure !== undefined) pressure = p.pressure;
		if (p.pressureIterations !== undefined) pressureIterations = p.pressureIterations;
		if (p.viscosity !== undefined) viscosity = p.viscosity;
		if (p.viscosityIterations !== undefined) viscosityIterations = p.viscosityIterations;
		if (p.bloom !== undefined) bloom = p.bloom;
		if (p.shading !== undefined) shading = p.shading;
		if (p.sunrays !== undefined) sunrays = p.sunrays;
		if (p.colorful !== undefined) colorful = p.colorful;
		if (p.splatOnHover !== undefined) splatOnHover = p.splatOnHover;
		if (p.containerType !== undefined) containerType = p.containerType;
		if (p.glass !== undefined) glass = p.glass;
		if (p.flowScene !== undefined) flowScene = p.flowScene;
		if (p.distortionField !== undefined) distortionField = p.distortionField;
		if (p.autoAnimate !== undefined) revealAutoReveal = p.autoAnimate;
		if (p.autoSplatRate !== undefined) autoSplatRate = p.autoSplatRate;
		if (p.pointerMode !== undefined) pointerMode = p.pointerMode;
		if (p.initialFillMode !== undefined) initialFillMode = p.initialFillMode;
		if (p.initialFillIntensity !== undefined) initialFillIntensity = p.initialFillIntensity;
		if (p.initialFillHotHex !== undefined) initialFillHotHex = p.initialFillHotHex;
		if (p.initialFillSwirl !== undefined) initialFillSwirl = p.initialFillSwirl;
		if (p.initialSplatRadius !== undefined) initialSplatRadius = p.initialSplatRadius;
		if (p.initialSplatDensity !== undefined) initialSplatDensity = p.initialSplatDensity;
		if (p.initialSplatIntensity !== undefined) initialSplatIntensity = p.initialSplatIntensity;
		if (p.initialSplatDistribution !== undefined) initialSplatDistribution = p.initialSplatDistribution;
		if (p.initialDensityDissipation !== undefined) initialDensityDissipation = p.initialDensityDissipation;
		if (p.initialDensityDissipationDuration !== undefined) initialDensityDissipationDuration = p.initialDensityDissipationDuration;
		if (p.initialDensityDissipationCurve !== undefined) initialDensityDissipationCurve = p.initialDensityDissipationCurve;
		if (p.interactionDensityDissipation !== undefined) interactionDensityDissipation = p.interactionDensityDissipation;
		if (p.densityLockTarget !== undefined) densityLockTarget = p.densityLockTarget;
		if (p.dyeAdvection !== undefined) dyeAdvection = p.dyeAdvection;
		if (p.colorRampPreset !== undefined) colorRampPreset = p.colorRampPreset;
		if (p.ambientDrift !== undefined) ambientDrift = p.ambientDrift;
		if (p.toneMapping !== undefined) toneMapping = p.toneMapping;
		if (p.backColor !== undefined) {
			backColor = { ...p.backColor };
			backColorCustom = true;
		}
		if (p.initialBackColor !== undefined) initialBackColor = p.initialBackColor ? { ...p.initialBackColor } : null;
		if (p.initialBackColorDuration !== undefined) initialBackColorDuration = p.initialBackColorDuration;
		activeQuick = name;
		if (container !== undefined) {
			containerType = container;
			activeQuick = null;
		}
		if (mode === 'fluid') fluidKey++;
		if (mode === 'sticky') stickyKey++;
		if (mode === 'distortion') distortKey++;
		if (mode === 'reveal') revealKey++;
		if (scroll) document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
	}

	export function openRegistryPreset(id: string, scroll = true) {
		const def = PRESET_BY_ID[id];
		if (!def) return;
		const s = presetToEditorState(def);
		resetEditorControls();
		showFullRecipe = false;
		mode = s.mode;
		if (s.flowScene) flowScene = s.flowScene;
		applyEditorState(s);
		if (def.config.pointerMode) pointerMode = def.config.pointerMode;
		if (def.config.dyeAdvection) dyeAdvection = def.config.dyeAdvection;
		if (def.config.toneMapping) toneMapping = def.config.toneMapping;
		if (def.config.initialDensityDissipationCurve) initialDensityDissipationCurve = def.config.initialDensityDissipationCurve;
		if (def.config.interactionDensityDissipation) interactionDensityDissipation = def.config.interactionDensityDissipation;
		if (def.config.densityLockTarget) densityLockTarget = def.config.densityLockTarget;
		if (def.config.initialSplatRadius) initialSplatRadius = def.config.initialSplatRadius;
		if (def.config.initialSplatDensity) initialSplatDensity = def.config.initialSplatDensity;
		if (def.config.initialSplatIntensity) initialSplatIntensity = def.config.initialSplatIntensity;
		if (def.config.initialBackColor !== undefined) initialBackColor = def.config.initialBackColor ? { ...def.config.initialBackColor } : null;
		if (def.config.initialBackColorDuration !== undefined) initialBackColorDuration = def.config.initialBackColorDuration;
		if (def.config.initialSplatDistribution) initialSplatDistribution = def.config.initialSplatDistribution;
		if (def.config.initialFill) {
			initialFillMode = def.config.initialFill.mode ?? 'palette';
			if (def.config.initialFill.intensity !== undefined) initialFillIntensity = def.config.initialFill.intensity;
			if (def.config.initialFill.swirl !== undefined) initialFillSwirl = def.config.initialFill.swirl;
		}
		activeQuick = null;
		presetView = id;
		if (scroll) document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
	}

	function forkFlowPresetToCustom() {
		const def = flowScene !== 'CustomFlow' ? PRESET_BY_ID[flowScene] : undefined;
		if (def) {
			resetEditorControls();
			applyEditorState(presetToEditorState(def));
			const c = flowPresetToCustomControls(def);
			flowBoundaryPreset = c.boundary;
			flowSourceRate = c.sourceRate;
			flowSourceVelocity = c.sourceVelocity;
			flowSourceWidth = c.sourceWidth;
			flowScalarHeat = c.scalarHeat;
			flowPressureForce = c.pressureForce;
			flowBuoyancy = c.buoyancy;
			flowVisualization = c.visualization;
			flowTransfer = c.transfer;
		}
		presetView = null;
		activeQuick = null;
		showFullRecipe = false;
		flowScene = 'CustomFlow';
	}

	export function openFlowScene(scene: FlowScene, scroll = true) {
		presetView = null;
		showFullRecipe = false;
		mode = 'flow';
		flowScene = scene;
		activeQuick = scene === 'TeslaValve' ? 'TeslaValve' : null;
		if (scroll) document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
	}

	export function openDistortion(field: 'pressure' | 'acceleration' | 'velocity', scroll = true) {
		applyQuickPreset('Distortion', undefined, false);
		distortionField = field;
		distortKey++;
		if (scroll) document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
	}

	export function openButtons(
		opts?: {
			material?: MetaballMaterial;
			cursorMode?: MetaballCursorMode;
			shape?: MetaballShape;
			accent?: string;
			pinchOff?: boolean;
			gravity?: boolean;
		},
		scroll = true
	) {
		presetView = null;
		showFullRecipe = false;
		activeQuick = null;
		mode = 'buttons';
		if (opts?.material) mbMaterial = opts.material;
		if (opts?.cursorMode) mbCursorMode = opts.cursorMode;
		if (opts?.shape) mbShape = opts.shape;
		if (opts?.accent) mbAccent = opts.accent;
		if (opts?.pinchOff !== undefined) mbPinchOff = opts.pinchOff;
		if (opts?.gravity !== undefined) mbGravity = opts.gravity;
		if (scroll) document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
	}

	function resetButtonLab() {
		mbMaterial = 'water';
		mbCursorMode = 'attract';
		mbShape = 'circle';
		mbSize = 'md';
		mbPinchOff = true;
		mbSplatter = true;
		mbPinchSpeed = 520;
		mbGravity = true;
		mbEscapeBounds = true;
		mbStiffness = 1.0;
		mbDamping = 1.0;
		mbPull = 1.0;
		mbAccent = '#2484f5';
	}

	// Deep links: `/playground?preset=<id>`, `/playground?mode=buttons`, `/playground?mode=flow&scene=TeslaValve`,
	// `/playground?mode=distortion&field=pressure`, `/playground?mode=reveal|sticky`, `/playground?quick=Glass&container=circle`
	let deepLinkHandled = false;
	$effect(() => {
		if (deepLinkHandled || typeof window === 'undefined') return;
		deepLinkHandled = true;
		const params = new URLSearchParams(window.location.search);

		const presetParam = params.get('preset');
		const id = parsePresetParam(
			presetParam,
			REGISTRY_PRESETS.map((p) => p.id)
		);
		if (id) {
			openRegistryPreset(id, !standalone);
			return;
		}

		const quickParam = params.get('quick');
		if (quickParam && quickParam in QUICK_PRESETS) {
			const containerParam = params.get('container');
			const container: ContainerChoice | undefined =
				containerParam === 'none' ||
				containerParam === 'circle' ||
				containerParam === 'roundedRect' ||
				containerParam === 'frame' ||
				containerParam === 'annulus'
					? containerParam
					: undefined;
			applyQuickPreset(quickParam, container, !standalone);
			return;
		}

		const modeParam = params.get('mode');
		if (modeParam === 'buttons') {
			openButtons(undefined, !standalone);
		} else if (modeParam === 'flow') {
			const sceneParam = params.get('scene');
			const scene: FlowScene =
				sceneParam === 'TeslaValve' ||
				sceneParam === 'GasFlare' ||
				sceneParam === 'Venturi' ||
				sceneParam === 'Karman' ||
				sceneParam === 'CustomFlow'
					? sceneParam
					: 'TeslaValve';
			openFlowScene(scene, !standalone);
		} else if (modeParam === 'distortion') {
			const fieldParam = params.get('field');
			const field: 'pressure' | 'acceleration' | 'velocity' =
				fieldParam === 'acceleration' || fieldParam === 'velocity' ? fieldParam : 'pressure';
			openDistortion(field, !standalone);
		} else if (modeParam === 'reveal') {
			applyQuickPreset('Reveal', undefined, !standalone);
		} else if (modeParam === 'sticky') {
			applyQuickPreset('Sticky', undefined, !standalone);
		}
	});

	const MODE_PRESET: Record<PlaygroundMode, string> = {
		fluid: 'Default',
		flow: 'TeslaValve',
		reveal: 'Reveal',
		sticky: 'Sticky',
		distortion: 'Distortion',
		buttons: 'Default'
	};

	// A tab starts from that component's tuned settings: sliders left at another
	// mode's values (e.g. density 1.0 in Distortion) make the stage misbehave.
	function setMode(m: PlaygroundMode) {
		presetView = null;
		showFullRecipe = false;
		if (m === mode) return;
		if (m === 'buttons') {
			mode = 'buttons';
			activeQuick = null;
			return;
		}
		applyQuickPreset(MODE_PRESET[m]);
	}

	const containerShape = $derived.by(() => {
		if (containerType === 'circle') return { type: 'circle' as const, cx: 0.5, cy: 0.5, radius: 0.45 };
		if (containerType === 'roundedRect')
			return { type: 'roundedRect' as const, cx: 0.5, cy: 0.5, halfW: 0.5, halfH: 0.5, cornerRadius: 0.06 };
		if (containerType === 'frame')
			return {
				type: 'frame' as const,
				cx: 0.5,
				cy: 0.5,
				halfW: 0.22,
				halfH: 0.22,
				outerHalfW: 0.48,
				outerHalfH: 0.48,
				innerCornerRadius: 0.04,
				outerCornerRadius: 0.06
			};
		if (containerType === 'annulus')
			return { type: 'annulus' as const, cx: 0.5, cy: 0.5, innerRadius: 0.16, outerRadius: 0.42 };
		return null;
	});

	const flowBoundary = $derived.by(() => {
		if (flowBoundaryPreset === 'open') return { left: 'open', right: 'open', top: 'open', bottom: 'open' } as const;
		if (flowBoundaryPreset === 'box') return { left: 'wall', right: 'wall', top: 'wall', bottom: 'wall' } as const;
		return { left: 'open', right: 'open', top: 'wall', bottom: 'wall' } as const;
	});

	const customFlowConfig = $derived.by<FlowConfig>(() => {
		const halfSource = Math.min(0.48, flowSourceWidth / 2);
		const visualization =
			flowVisualization === 'temperature'
				? {
						colorBy: 'temperature' as const,
						scalar: 'temperature',
						glowBy: 'scalar' as const,
						transfer: flowTransfer === 'cfd' ? ('fire' as const) : flowTransfer,
						range: [0, 2.6] as [number, number],
						scale: 1
					}
				: flowVisualization === 'speed'
					? {
							colorBy: 'speed' as const,
							glowBy: 'none' as const,
							transfer: 'cfd' as const,
							range: [0, 340] as [number, number],
							scale: 1
						}
					: {
							colorBy: 'dye' as const,
							glowBy: 'none' as const,
							transfer: flowTransfer,
							range: [0, 1.4] as [number, number],
							scale: 1
						};
		return {
			mode: 'live',
			boundary: flowBoundary,
			sources: [
				{
					kind: 'line',
					from: { x: 0.08, y: 0.5 - halfSource },
					to: { x: 0.08, y: 0.5 + halfSource },
					thickness: 0.035,
					velocity: { x: flowSourceVelocity, y: 0 },
					dye: { r: 0.12, g: 0.55, b: 1.0 },
					scalars: { temperature: flowScalarHeat },
					rate: flowSourceRate,
					radius: 0.055,
					profile: 'parabolic'
				}
			],
			outlets: [
				{
					edge: 'right',
					from: 0,
					to: 1,
					width: FLOW_OUTLET_WIDTH,
					clearDye: 0.18,
					clearScalars: true,
					clearVelocity: true
				},
				...(flowBoundaryPreset === 'open'
					? [
							{ edge: 'top' as const, from: 0, to: 1, width: 0.025, clearDye: 0.12, clearScalars: true },
							{ edge: 'bottom' as const, from: 0, to: 1, width: 0.025, clearDye: 0.12, clearScalars: true }
						]
					: [])
			],
			scalarFields: [
				{
					name: 'temperature',
					dissipation: 0.36,
					advection: 'standard',
					color: { r: 1.0, g: 0.46, b: 0.12 },
					range: [0, 2.6]
				}
			],
			forces: [
				{ kind: 'pressureGradient', vector: { x: flowPressureForce, y: 0 } },
				{
					kind: 'buoyancy',
					scalar: 'temperature',
					direction: { x: 0, y: 1 },
					strength: flowBuoyancy,
					ambient: 0.02
				}
			],
			visualization
		};
	});

	// Preset fields the editable controls cannot hold; the first edit loses them.
	const presetDropped = $derived(
		presetView ? presetToEditorState(PRESET_BY_ID[presetView]).unrepresented : []
	);

	const activeRegistryId = $derived(
		presetView ?? (mode === 'flow' && flowScene !== 'CustomFlow' ? flowScene : null)
	);

	const playgroundSnippet = $derived.by(() => {
		if (mode === 'buttons' && !presetView) {
			const extra: string[] = [];
			if (mbMaterial !== 'water') extra.push(`material="${mbMaterial}"`);
			if (mbCursorMode !== 'attract') extra.push(`cursorMode="${mbCursorMode}"`);
			if (mbShape !== 'pill') extra.push(`shape="${mbShape}"`);
			if (mbSize !== 'md') extra.push(`size="${mbSize}"`);
			if (!mbPinchOff) extra.push('pinchOff={false}');
			if (!mbSplatter && mbPinchOff) extra.push('splatter={false}');
			if (mbPinchOff && Math.abs(mbPinchSpeed - 520) > 1) extra.push(`pinchSpeedThreshold={${mbPinchSpeed}}`);
			if (mbGravity && mbPinchOff) extra.push('gravity');
			if (!mbEscapeBounds) extra.push('escapeBounds={false}');
			if (Math.abs(mbStiffness - 1) > 0.01) extra.push(`stiffness={${mbStiffness.toFixed(2)}}`);
			if (Math.abs(mbDamping - 1) > 0.01) extra.push(`damping={${mbDamping.toFixed(2)}}`);
			if (Math.abs(mbPull - 1) > 0.01) extra.push(`pull={${mbPull.toFixed(2)}}`);
			const attrs = extra.length ? ' ' + extra.join(' ') : '';
			const label = mbShape === 'circle' ? '+' : null;
			const open = '<' + 'script>';
			const close = '</' + 'script>';
			return `${open}\n\timport { MetaballButton } from 'svelte-fluid';\n${close}\n\n<MetaballButton look="glass"${attrs}>${label ?? 'Liquid Glass'}</MetaballButton>\n<MetaballButton look="mercury"${attrs}>${label ?? 'Chrome'}</MetaballButton>\n<MetaballButton look="gel" accent="${mbAccent}"${attrs}>${label ?? 'Tinted Gel'}</MetaballButton>\n<MetaballButton look="fluid"${attrs}>${label ?? 'Fluid Core'}</MetaballButton>`;
		}
		if (activeRegistryId) {
			return showFullRecipe
				? presetScaffoldSnippet(activeRegistryId)
				: presetUsageSnippet(activeRegistryId);
		}
		const tag =
			mode === 'reveal'
				? 'FluidReveal'
				: mode === 'sticky'
					? 'FluidStick'
					: mode === 'distortion'
						? 'FluidDistortion'
						: 'Fluid';
		const fmt = (n: number) => Number(n.toFixed(4)).toString();
		const rgb = (c: RGB) => `{{ r: ${fmt(c.r)}, g: ${fmt(c.g)}, b: ${fmt(c.b)} }}`;
		// Each mode emits exactly the props its stage passes, compared against
		// that component's own defaults, so the pasted code renders the stage.
		const d = SNIPPET_DEFAULTS[mode];
		const lines: string[] = [];
		const num = (name: string, v: number) => {
			if (name in d && d[name] !== v) lines.push(`\t${name}={${fmt(v)}}`);
		};
		const bool = (name: string, v: boolean) => {
			if (name in d && d[name] !== v) lines.push(v ? `\t${name}` : `\t${name}={false}`);
		};

		if (mode === 'flow') {
			lines.push(`\tflow={${configValueLiteral(customFlowConfig, 1)}}`);
			lines.push('\topenBoundary', '\tpointerInput={false}', '\tinitialSplatCount={0}');
			lines.push('\tshading={false}', '\tcolorful={false}', '\tbloom={false}', '\tsunrays={false}');
			lines.push('\tsimResolution={128}', '\tdyeResolution={512}', '\tbackColor={{ r: 6, g: 10, b: 14 }}');
		}
		if (mode === 'sticky') {
			lines.push(`\ttext=${JSON.stringify(effectiveStickyText)}`, '\tfont="900 110px Geist, Inter, sans-serif"');
			lines.push('\tautoAnimateDuration={4}');
			bool('autoAnimate', stickyAutoAnimateOn);
		}
		if (mode === 'distortion') {
			lines.push(`\tsrc="${distortionImage}"`);
			lines.push('\tinitialSplats={6}', '\ttransparent');
			num('distortionPower', distortionStrength);
			num('intensity', distortionIntensity);
			if (distortionField !== 'pressure') lines.push(`\tdistortionField="${distortionField}"`);
		}
		if (mode === 'reveal') {
			if (revealCoverMode === 'texture') {
				lines.push(`\trevealCoverImageUrl="${revealCoverImage}"`);
				if (revealCoverFit !== 'cover') lines.push(`\trevealCoverFit="${revealCoverFit}"`);
				if (revealCoverScale !== 1) lines.push(`\trevealCoverScale={${fmt(revealCoverScale)}}`);
			}
			bool('autoAnimate', revealAutoReveal);
			num('revealSensitivity', revealSensitivity);
			bool('fadeBack', revealFadeBack);
		}
		num('curl', curl);
		num('splatRadius', splatRadius);
		num('splatForce', splatForce);
		num('densityDissipation', densityDissipation);
		num('velocityDissipation', velocityDissipation);
		num('maxTimeStep', maxTimeStep);
		num('substeps', substeps);
		num('viscosity', viscosity);
		num('viscosityIterations', viscosityIterations);
		num('wallFriction', wallFriction);
		num('wallFrictionWidth', wallFrictionWidth);
		num('pressure', pressure);
		num('pressureIterations', pressureIterations);
		if (mode === 'fluid') {
			if (activeInitialFill) {
				lines.push('\tinitialSplatCount={0}');
				lines.push(`\tinitialFill={${configValueLiteral(activeInitialFill, 1)}}`);
			} else if (initialSplatDensity > 0) {
				lines.push('\tinitialSplatCount={0}');
				lines.push(`\tinitialSplatDensity={${fmt(initialSplatDensity)}}`);
				if (initialSplatRadius > 0) lines.push(`\tinitialSplatRadius={${fmt(initialSplatRadius)}}`);
				if (initialSplatDistribution !== 'random') lines.push(`\tinitialSplatDistribution="${initialSplatDistribution}"`);
			} else {
				lines.push('\tinitialSplatCount={20}', '\tautoSplatBandHeight={1.6}');
				if (initialSplatRadius > 0) lines.push(`\tinitialSplatRadius={${fmt(initialSplatRadius)}}`);
				if (initialSplatDistribution !== 'random') lines.push(`\tinitialSplatDistribution="${initialSplatDistribution}"`);
			}
			if (initialDensityDissipationDuration > 0) {
				lines.push(`\tinitialDensityDissipation={${fmt(initialDensityDissipation)}}`);
				lines.push(`\tinitialDensityDissipationDuration={${fmt(initialDensityDissipationDuration)}}`);
				if (initialDensityDissipationCurve !== 'linear') {
					lines.push(`\tinitialDensityDissipationCurve="${initialDensityDissipationCurve}"`);
				}
			}
			if (interactionDensityDissipation > 0) {
				lines.push(`\tinteractionDensityDissipation={${fmt(interactionDensityDissipation)}}`);
			}
			if (densityLockTarget > 0) lines.push(`\tdensityLockTarget={${fmt(densityLockTarget)}}`);
			if (dyeAdvection !== 'semilagrangian') lines.push(`\tdyeAdvection="${dyeAdvection}"`);
			if (pointerMode !== 'splat') lines.push(`\tpointerMode="${pointerMode}"`);
			if (ambientDrift > 0) lines.push(`\tambientDrift={${fmt(ambientDrift)}}`);
			if (toneMapping !== 'none') lines.push(`\ttoneMapping="${toneMapping}"`);
			if (activeColorRamp) {
				lines.push(`\tcolorRamp={${configValueLiteral(activeColorRamp, 1)}}`);
				lines.push(`\tcolorRampRange={[${fmt(activeColorRampRange[0])}, ${fmt(activeColorRampRange[1])}]}`);
			}
			num('autoSplatRate', autoSplatRate);
			num('autoSplatCount', autoSplatCount);
			num('autoSplatSwirl', autoSplatSwirl);
		}
		bool('bloom', bloom);
		bool('shading', shading);
		bool('sunrays', sunrays);
		bool('colorful', colorful);
		bool('splatOnHover', splatOnHover);
		bool('transparent', transparent);
		if (mode === 'fluid' || mode === 'sticky') lines.push(`\tbackColor=${rgb(backColor)}`);
		if (mode === 'reveal' && revealCoverMode === 'solid') {
			lines.push(`\trevealCoverColor=${rgb(revealCoverColor)}`);
			lines.push(`\trevealFringeColor=${rgb(revealFringeColor)}`);
			lines.push(`\trevealAccentColor=${rgb(revealAccentColor)}`);
		}
		if (mode !== 'flow' && mode !== 'distortion') {
			if (containerType !== 'none' && containerShape) {
				lines.push(`\tcontainerShape={${configValueLiteral(containerShape, 1)}}`);
			}
			if (glass) lines.push('\tglass');
		}
		const open = '<' + 'script>';
		const close = '</' + 'script>';
		const head = `${open}\n\timport { ${tag} } from 'svelte-fluid';\n${close}\n\n<${tag}`;
		const attrs = lines.length ? `\n${lines.join('\n')}\n` : ' ';
		if (mode === 'reveal') {
			return `${head}${attrs}>\n\t<img src="${stageImage}" alt="" />\n</${tag}>`;
		}
		return `${head}${attrs}/>`;
	});

	const registryCategories = ['classic', 'container', 'flow'] as const;
</script>

<section class="section playground-section" id="playground">
	<header class="section-head">
		{#if standalone}
			<h1>Playground</h1>
		{:else}
			<h2>Playground</h2>
		{/if}
	</header>

	<div class="toolbar">
		<div class="mode-tabs" role="group" aria-label="Playground mode">
			{#each (['fluid', 'flow', 'reveal', 'sticky', 'distortion', 'buttons'] as PlaygroundMode[]) as m (m)}
				<button
					type="button"
					class="pill-btn pill-tab"
					class:is-active={mode === m && !presetView}
					aria-pressed={mode === m && !presetView}
					onclick={() => setMode(m)}
				>
					{m === 'fluid'
						? '<Fluid>'
						: m === 'flow'
							? 'Flow'
							: m === 'reveal'
								? 'Reveal'
								: m === 'sticky'
									? 'Sticky'
									: m === 'distortion'
										? 'Distortion'
										: 'Buttons'}
				</button>
			{/each}
		</div>

		{#if mode === 'buttons' && !presetView}
			<div class="preset-bar">
				<IconAction icon="reset" label="Reset Button Lab defaults" onclick={resetButtonLab} />
			</div>
		{:else}
		<div class="preset-bar">
			<label class="library-select">
				<span>Preset</span>
				<select
					value={presetView ?? (mode === 'flow' && flowScene !== 'CustomFlow' ? flowScene : '')}
					onchange={(e) => {
						const v = (e.currentTarget as HTMLSelectElement).value;
						if (v) openRegistryPreset(v, false);
					}}
					aria-label="Load library preset"
				>
					<option value="">Custom…</option>
					{#each registryCategories as cat (cat)}
						<optgroup label={cat[0].toUpperCase() + cat.slice(1)}>
							{#each REGISTRY_PRESETS.filter((p) => p.category === cat) as p (p.id)}
								<option value={p.id}>{p.name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</label>

			<div class="quick-chips" role="group" aria-label="Quick styles">
				{#each Object.keys(QUICK_PRESETS) as name (name)}
					<button
						type="button"
						class="pill-btn"
						class:is-active={activeQuick === name}
						onclick={() => applyQuickPreset(name, undefined, false)}
					>
						{name}
					</button>
				{/each}
				<IconAction icon="reset" label="Reset to defaults" onclick={() => applyQuickPreset('Default', undefined, false)} />
			</div>
		</div>
		{/if}
	</div>

	{#if presetView}
		<div class="preset-banner" aria-live="polite">
			<span>
				<strong>{PRESET_BY_ID[presetView].name}</strong>{#if presetDropped.length}. Editing drops
					<code>{presetDropped.join(', ')}</code>.{/if}
			</span>
		</div>
	{/if}

	<div class="playground-grid">
		<div class="stage-card" class:stage-buttons={mode === 'buttons' && !presetView} aria-label="Interactive playground stage">
			<div class="stage-canvas" class:stage-canvas-buttons={mode === 'buttons' && !presetView}>
				{#if presetView}
					{#key presetView}
						{#if presetView === 'TeslaValve'}
							<TeslaValve lazy="once" maxPixelRatio={1.5} seed={4242} aria-label="TeslaValve preset" />
						{:else}
							<Fluid
								bind:this={presetStageRef}
								{...PRESET_BY_ID[presetView].config}
								lazy="once"
								maxPixelRatio={1.5}
								seed={4242}
								aria-label={`${PRESET_BY_ID[presetView].name} preset`}
							/>
						{/if}
					{/key}
				{:else if mode === 'buttons'}
					<div class="pg-btn-stage">
						{#each BUTTON_LAB_LOOKS as item (item.id)}
							<div class="pg-btn-cell">
								<div class="pg-btn-cell-head">
									<span class="pg-btn-cell-name">{item.label}</span>
								</div>
								<div class="pg-btn-cell-pad">
									<MetaballButton
										look={item.id}
										material={mbMaterial}
										cursorMode={mbCursorMode}
										shape={mbShape}
										size={mbSize}
										tone={themeTone}
										pinchOff={mbPinchOff}
										splatter={mbSplatter}
										pinchSpeedThreshold={mbPinchSpeed}
										gravity={mbGravity}
										escapeBounds={mbEscapeBounds}
										accent={item.id === 'gel' || item.id === 'glass' ? mbAccent : undefined}
										stiffness={mbStiffness}
										damping={mbDamping}
										pull={mbPull}
										aria-label={mbShape === 'circle' ? item.buttonText : undefined}
									>
										{#if mbShape === 'circle'}
											{#if item.id === 'mercury'}
												<span style="font-size: 1.55rem; font-weight: 500; line-height: 1">+</span>
											{:else}
												<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
													<path
														d="M8 2.8v10.4M2.8 8h10.4"
														stroke="currentColor"
														stroke-width="1.8"
														stroke-linecap="round"
													/>
												</svg>
											{/if}
										{:else}
											{item.buttonText}
										{/if}
									</MetaballButton>
								</div>
							</div>
						{/each}
					</div>
				{:else if mode === 'reveal'}
					{#key revealKey}
						<FluidReveal
							lazy="once"
							maxPixelRatio={1.5}
							{revealSensitivity}
							autoAnimate={revealAutoReveal && stickyAutoAnimate}
							fadeBack={revealFadeBack}
							{curl}
							{splatRadius}
							{splatForce}
							{velocityDissipation}
							{pressure}
							{pressureIterations}
							{bloom}
							{shading}
							{sunrays}
							{colorful}
							{splatOnHover}
							{transparent}
							revealCoverImageUrl={revealCoverMode === 'texture' ? revealCoverImage : null}
							{revealCoverFit}
							{revealCoverScale}
							revealCoverColor={revealCoverMode === 'texture' ? revealTextureFallbackColor : revealCoverColor}
							revealFringeColor={revealCoverMode === 'solid' ? revealFringeColor : null}
							revealAccentColor={revealCoverMode === 'solid' ? revealAccentColor : null}
							containerShape={containerType !== 'none' ? containerShape : undefined}
							{glass}
						>
							<img class="reveal-content" src={stageImage} alt="The Garden of Earthly Delights, Hieronymus Bosch" />
						</FluidReveal>
					{/key}
				{:else if mode === 'sticky'}
					{#key stickyKey}
						<FluidStick
							lazy="once"
							maxPixelRatio={1.5}
							seed={42}
							text={effectiveStickyText}
							font="900 110px Geist, Inter, sans-serif"
							autoAnimate={stickyAutoAnimateOn && stickyAutoAnimate}
							autoAnimateDuration={4}
							{curl}
							{splatRadius}
							{splatForce}
							{densityDissipation}
							{velocityDissipation}
							{pressure}
							{pressureIterations}
							{bloom}
							{shading}
							{sunrays}
							{colorful}
							{splatOnHover}
							{transparent}
							{backColor}
							{initialBackColor}
							{initialBackColorDuration}
							containerShape={containerType !== 'none' ? containerShape : undefined}
							{glass}
						/>
					{/key}
				{:else if mode === 'distortion'}
					{#key distortKey}
						<FluidDistortion
							lazy="once"
							maxPixelRatio={1.5}
							seed={42}
							src={distortionImage}
							initialSplats={6}
							transparent
							distortionPower={distortionStrength}
							{distortionField}
							intensity={distortionIntensity}
							{curl}
							{splatRadius}
							{splatForce}
							{densityDissipation}
							{velocityDissipation}
							{pressure}
							{pressureIterations}
						/>
					{/key}
				{:else if mode === 'flow'}
					{#key flowScene}
						{#if flowScene === 'GasFlare'}
							<GasFlare lazy="once" maxPixelRatio={1.5} seed={717} aria-label="GasFlare playground scene" />
						{:else if flowScene === 'Karman'}
							<Karman lazy="once" maxPixelRatio={1.5} seed={737} aria-label="Karman playground scene" />
						{:else if flowScene === 'TeslaValve'}
							<TeslaValve lazy="once" maxPixelRatio={1.5} seed={747} aria-label="TeslaValve playground scene" />
						{:else if flowScene === 'CustomFlow'}
							<Fluid
								lazy="once"
								maxPixelRatio={1.5}
								seed={757}
								flow={customFlowConfig}
								openBoundary
								pointerInput={false}
								splatOnHover={false}
								initialSplatCount={0}
								{curl}
								{splatRadius}
								{splatForce}
								{densityDissipation}
								{velocityDissipation}
								{maxTimeStep}
								{substeps}
								{viscosity}
								{viscosityIterations}
								{wallFriction}
								{wallFrictionWidth}
								{pressure}
								{pressureIterations}
								shading={false}
								colorful={false}
								bloom={false}
								sunrays={false}
								simResolution={128}
								dyeResolution={512}
								backColor={{ r: 6, g: 10, b: 14 }}
								aria-label="Custom FlowConfig playground scene"
							/>
						{:else}
							<Venturi lazy="once" maxPixelRatio={1.5} seed={727} backColor={cardColor} aria-label="Venturi playground scene" />
						{/if}
					{/key}
				{:else}
					{#key fluidKey}
						<Fluid
							bind:this={fluidStageRef}
							lazy="once"
							maxPixelRatio={1.5}
							seed={4242}
							initialSplatCount={activeInitialFill || initialSplatDensity > 0 ? 0 : 20}
							initialSplatRadius={initialSplatRadius > 0 ? initialSplatRadius : null}
							initialSplatDensity={initialSplatDensity > 0 ? initialSplatDensity : null}
							initialSplatIntensity={initialSplatIntensity !== 1 ? initialSplatIntensity : null}
							{initialSplatDistribution}
							initialFill={activeInitialFill}
							autoSplatRate={stickyAutoAnimate ? autoSplatRate : 0}
							{autoSplatCount}
							{autoSplatSwirl}
							autoSplatBandHeight={1.6}
							{curl}
							{splatRadius}
							{splatForce}
							{densityDissipation}
							{initialDensityDissipation}
							{initialDensityDissipationDuration}
							{initialDensityDissipationCurve}
							interactionDensityDissipation={interactionDensityDissipation > 0 ? interactionDensityDissipation : null}
							densityLockTarget={densityLockTarget > 0 ? densityLockTarget : null}
							{dyeAdvection}
							colorRamp={activeColorRamp}
							colorRampRange={activeColorRampRange}
							{pointerMode}
							{ambientDrift}
							{toneMapping}
							{velocityDissipation}
							{maxTimeStep}
							{substeps}
							{viscosity}
							{viscosityIterations}
							{wallFriction}
							{wallFrictionWidth}
							{pressure}
							{pressureIterations}
							{bloom}
							{shading}
							{sunrays}
							{colorful}
							{splatOnHover}
							{transparent}
							{backColor}
							{initialBackColor}
							{initialBackColorDuration}
							containerShape={containerType !== 'none' ? containerShape : undefined}
							{glass}
							aria-label="Interactive playground"
						/>
					{/key}
				{/if}
			</div>
		</div>

		<aside class="panel" aria-label="Playground controls">
			{#if mode === 'buttons' && !presetView}
				<div class="knob-group">
					<div class="knob-group-title">Metaball Button</div>
					<label class="knob-row">
						<span class="knob-label">material</span>
						<select bind:value={mbMaterial} class="select">
							{#each METABALL_MATERIAL_LIST as m (m)}
								<option value={m}>{METABALL_MATERIALS[m].label}</option>
							{/each}
						</select>
					</label>
					<label class="knob-row">
						<span class="knob-label">cursorMode</span>
						<select bind:value={mbCursorMode} class="select">
							<option value="attract">attract</option>
							<option value="repel">repel</option>
						</select>
					</label>
					<label class="knob-row">
						<span class="knob-label">shape</span>
						<select bind:value={mbShape} class="select">
							{#each METABALL_SHAPE_LIST as s (s)}
								<option value={s}>{s}</option>
							{/each}
						</select>
					</label>
					<label class="knob-row">
						<span class="knob-label">size</span>
						<select bind:value={mbSize} class="select">
							<option value="sm">sm</option>
							<option value="md">md</option>
							<option value="lg">lg</option>
						</select>
					</label>
					<label class="color-row">
						<span class="knob-label">accent</span>
						<input
							type="color"
							class="color-picker"
							bind:value={mbAccent}
							aria-label="Pick button accent tint"
						/>
						<input
							type="text"
							class="text-input color-text"
							bind:value={mbAccent}
							maxlength="7"
							spellcheck="false"
							aria-label="Button accent hex"
						/>
					</label>
				</div>

				<div class="knob-group">
					<div class="knob-group-title">Capillary &amp; Pinch-Off Physics</div>
					<label class="knob-row">
						<span class="knob-label">stiffness</span>
						<input type="range" min="0.4" max="2.0" step="0.05" bind:value={mbStiffness} />
						<span class="knob-value">{mbStiffness.toFixed(2)}×</span>
					</label>
					<label class="knob-row">
						<span class="knob-label">damping</span>
						<input type="range" min="0.35" max="2.4" step="0.05" bind:value={mbDamping} />
						<span class="knob-value">{mbDamping.toFixed(2)}×</span>
					</label>
					<label class="knob-row">
						<span class="knob-label">pull</span>
						<input type="range" min="0" max="1.6" step="0.05" bind:value={mbPull} />
						<span class="knob-value">{mbPull.toFixed(2)}×</span>
					</label>
					<label class="knob-row">
						<span class="knob-label">pinchSpeed</span>
						<input type="range" min="200" max="1200" step="20" bind:value={mbPinchSpeed} disabled={!mbPinchOff} />
						<span class="knob-value">{mbPinchSpeed}</span>
					</label>
					<div class="toggle-grid">
						<label class="toggle-row">
							<input type="checkbox" bind:checked={mbPinchOff} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>pinchOff</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={mbSplatter} disabled={!mbPinchOff} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>splatter</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={mbGravity} disabled={!mbPinchOff} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>gravity</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={mbEscapeBounds} disabled={!mbPinchOff} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>escapeBounds</span>
						</label>
					</div>
				</div>
			{:else if mode === 'flow'}
				<div class="knob-group">
					<div class="knob-group-title">Flow Scene</div>
					<label class="knob-row">
						<span class="knob-label">scene</span>
						<select
							value={flowScene}
							onchange={(e) => {
								presetView = null;
								flowScene = (e.currentTarget as HTMLSelectElement).value as FlowScene;
								activeQuick = flowScene === 'TeslaValve' ? 'TeslaValve' : null;
							}}
							class="select"
						>
							<option value="TeslaValve">TeslaValve</option>
							<option value="GasFlare">GasFlare</option>
							<option value="Venturi">Venturi (velocity view)</option>
							<option value="Karman">Karman</option>
							<option value="CustomFlow">Custom FlowConfig</option>
						</select>
					</label>

					{#if flowScene !== 'CustomFlow'}
						<div class="flow-cta-row">
							<button
								type="button"
								class="pill-btn"
								onclick={forkFlowPresetToCustom}
							>
								Fork to Custom Flow
							</button>
							<button
								type="button"
								class="pill-btn"
								class:is-active={showFullRecipe}
								onclick={() => (showFullRecipe = !showFullRecipe)}
							>
								{showFullRecipe ? 'Show preset tag' : 'Show full recipe'}
							</button>
						</div>
					{/if}
				</div>

				{#if flowScene === 'CustomFlow'}
					<div class="knob-group">
						<div class="knob-group-title">Sources &amp; Boundary</div>
						<label class="knob-row">
							<span class="knob-label">boundary</span>
							<select bind:value={flowBoundaryPreset} onchange={markCustom} class="select">
								<option value="channel">channel</option>
								<option value="open">open</option>
								<option value="box">box</option>
							</select>
						</label>
						<label class="knob-row">
							<span class="knob-label">source rate</span>
							<input type="range" min="5" max="80" step="1" bind:value={flowSourceRate} oninput={markCustom} />
							<span class="knob-value">{flowSourceRate}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">velocity</span>
							<input type="range" min="80" max="720" step="10" bind:value={flowSourceVelocity} oninput={markCustom} />
							<span class="knob-value">{flowSourceVelocity}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">source height</span>
							<input type="range" min="0.1" max="0.9" step="0.02" bind:value={flowSourceWidth} oninput={markCustom} />
							<span class="knob-value">{flowSourceWidth.toFixed(2)}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">temperature</span>
							<input type="range" min="0" max="3" step="0.05" bind:value={flowScalarHeat} oninput={markCustom} />
							<span class="knob-value">{flowScalarHeat.toFixed(2)}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">pressureGrad</span>
							<input type="range" min="0" max="80" step="1" bind:value={flowPressureForce} oninput={markCustom} />
							<span class="knob-value">{flowPressureForce}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">buoyancy</span>
							<input type="range" min="0" max="320" step="5" bind:value={flowBuoyancy} oninput={markCustom} />
							<span class="knob-value">{flowBuoyancy}</span>
						</label>
					</div>

					<div class="knob-group">
						<div class="knob-group-title">Visualization</div>
						<label class="knob-row">
							<span class="knob-label">colorBy</span>
							<select bind:value={flowVisualization} onchange={markCustom} class="select">
								<option value="dye">dye</option>
								<option value="speed">speed</option>
								<option value="temperature">temperature</option>
							</select>
						</label>
						<label class="knob-row">
							<span class="knob-label">transfer</span>
							<select bind:value={flowTransfer} onchange={markCustom} class="select">
								<option value="ink">ink</option>
								<option value="water">water</option>
								<option value="fire">fire</option>
								<option value="cfd">cfd</option>
							</select>
						</label>
					</div>
				{/if}
			{:else}
				<div class="knob-group">
					<div class="knob-group-title">Physics</div>
					<label class="knob-row">
						<span class="knob-label">curl</span>
						<input type="range" min="0" max="50" step="1" bind:value={curl} oninput={markCustom} />
						<span class="knob-value">{curl}</span>
					</label>
					<label class="knob-row">
						<span class="knob-label">splatRadius</span>
						<input type="range" min="0.05" max="1" step="0.01" bind:value={splatRadius} oninput={markCustom} />
						<span class="knob-value">{splatRadius.toFixed(2)}</span>
					</label>
					<label class="knob-row">
						<span class="knob-label">splatForce</span>
						<input type="range" min="1000" max="9000" step="100" bind:value={splatForce} oninput={markCustom} />
						<span class="knob-value">{splatForce}</span>
					</label>
					{#if mode !== 'reveal'}
						<label class="knob-row">
							<span class="knob-label">densityDissip.</span>
							<input type="range" min="0" max="1" step="0.01" bind:value={densityDissipation} oninput={markCustom} />
							<span class="knob-value">{densityDissipation.toFixed(2)}</span>
						</label>
					{/if}
					<label class="knob-row">
						<span class="knob-label">velocityDissip.</span>
						<input type="range" min="0" max="1" step="0.01" bind:value={velocityDissipation} oninput={markCustom} />
						<span class="knob-value">{velocityDissipation.toFixed(2)}</span>
					</label>
					{#if mode === 'fluid'}
					<label class="knob-row">
						<span class="knob-label">viscosity</span>
						<input type="range" min="0" max="0.15" step="0.002" bind:value={viscosity} oninput={markCustom} />
						<span class="knob-value">{viscosity.toFixed(3)}</span>
					</label>
					{/if}
					<label class="knob-row">
						<span class="knob-label">pressure</span>
						<input type="range" min="0" max="1" step="0.01" bind:value={pressure} oninput={markCustom} />
						<span class="knob-value">{pressure.toFixed(2)}</span>
					</label>
				</div>

				{#if mode === 'fluid'}
					<div class="knob-group">
						<div class="knob-group-title">Afterglow &amp; Lock-In</div>
						<div class="quick-chips" style="margin-bottom: 0.25rem;">
							<button type="button" class="pill-btn" onclick={reigniteStage}>Re-ignite</button>
							<button
								type="button"
								class="pill-btn"
								class:is-active={decayManuallyLocked}
								onclick={toggleDecayLock}
							>
								{decayManuallyLocked ? 'Unlock decay' : 'Lock decay'}
							</button>
						</div>
						<label class="knob-row">
							<span class="knob-label">pointerMode</span>
							<select bind:value={pointerMode} onchange={markCustom} class="select">
								<option value="splat">splat (paint)</option>
								<option value="stir">stir (velocity only)</option>
								<option value="hybrid">hybrid (hover stir · drag paint)</option>
							</select>
						</label>
						<label class="knob-row">
							<span class="knob-label">initialFill</span>
							<select
								bind:value={initialFillMode}
								onchange={() => {
									markCustom();
									if (initialFillMode === 'energy' && colorRampPreset === 'none') {
										colorRampPreset = 'thermal';
									}
									fluidKey++;
								}}
								class="select"
							>
								<option value="none">off (multi-splats)</option>
								<option value="palette">palette (RGB marbling)</option>
								<option value="energy">energy (color ramp)</option>
							</select>
						</label>
						{#if initialFillMode === 'none'}
							<label class="knob-row">
								<span class="knob-label">splatDist</span>
								<select
									bind:value={initialSplatDistribution}
									onchange={() => {
										markCustom();
										fluidKey++;
									}}
									class="select"
								>
									<option value="random">random</option>
									<option value="stratified">stratified (even)</option>
								</select>
							</label>
							<label class="knob-row">
								<span class="knob-label">initRadius</span>
								<input
									type="range"
									min="0"
									max="5"
									step="0.1"
									bind:value={initialSplatRadius}
									onchange={() => {
										markCustom();
										fluidKey++;
									}}
								/>
								<span class="knob-value">{initialSplatRadius > 0 ? initialSplatRadius.toFixed(1) : 'auto'}</span>
							</label>
							<label class="knob-row">
								<span class="knob-label">initDensity</span>
								<input
									type="range"
									min="0"
									max="48"
									step="2"
									bind:value={initialSplatDensity}
									onchange={() => {
										markCustom();
										fluidKey++;
									}}
								/>
								<span class="knob-value">{initialSplatDensity > 0 ? initialSplatDensity : 'fixed'}</span>
							</label>
						{/if}
						{#if initialFillMode !== 'none'}
							<label class="knob-row">
								<span class="knob-label">fillIntensity</span>
								<input
									type="range"
									min="0.8"
									max="4.5"
									step="0.1"
									bind:value={initialFillIntensity}
									onchange={() => {
										markCustom();
										reigniteStage();
									}}
								/>
								<span class="knob-value">{initialFillIntensity.toFixed(1)}</span>
							</label>
							<label class="color-row">
								<span class="knob-label">hotColor</span>
								<input
									type="color"
									class="color-picker"
									bind:value={initialFillHotHex}
									onchange={() => {
										markCustom();
										reigniteStage();
									}}
									aria-label="Pick hottest opening color"
								/>
								<input
									type="text"
									class="text-input color-text"
									bind:value={initialFillHotHex}
									onchange={() => {
										markCustom();
										reigniteStage();
									}}
									maxlength="7"
									spellcheck="false"
									aria-label="Hottest opening color hex"
								/>
							</label>
						{/if}
						<label class="knob-row">
							<span class="knob-label">colorRamp</span>
							<select bind:value={colorRampPreset} onchange={markCustom} class="select">
								<option value="none">off (RGB dye)</option>
								{#each Object.entries(COLOR_RAMP_PRESETS) as [id, preset] (id)}
									<option value={id}>{preset.label}</option>
								{/each}
							</select>
						</label>
						<label class="knob-row">
							<span class="knob-label">initialDecay</span>
							<input type="range" min="0" max="2.5" step="0.02" bind:value={initialDensityDissipation} oninput={markCustom} />
							<span class="knob-value">{initialDensityDissipation.toFixed(2)}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">coolDuration</span>
							<input type="range" min="0" max="20" step="0.5" bind:value={initialDensityDissipationDuration} oninput={markCustom} />
							<span class="knob-value">{initialDensityDissipationDuration.toFixed(1)}s</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">decayCurve</span>
							<select bind:value={initialDensityDissipationCurve} onchange={markCustom} class="select">
								<option value="exp">exp (asymptotic)</option>
								<option value="easeOut">easeOut</option>
								<option value="linear">linear</option>
								<option value="step">step</option>
							</select>
						</label>
						<label class="knob-row">
							<span class="knob-label">dragDecay</span>
							<input type="range" min="0" max="0.25" step="0.01" bind:value={interactionDensityDissipation} oninput={markCustom} />
							<span class="knob-value">{interactionDensityDissipation > 0 ? interactionDensityDissipation.toFixed(2) : 'off'}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">lockTarget</span>
							<input type="range" min="0" max="2" step="0.05" bind:value={densityLockTarget} oninput={markCustom} />
							<span class="knob-value">{densityLockTarget > 0 ? densityLockTarget.toFixed(2) : 'off'}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">ambientDrift</span>
							<input type="range" min="0" max="60" step="1" bind:value={ambientDrift} oninput={markCustom} />
							<span class="knob-value">{ambientDrift}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">toneMapping</span>
							<select bind:value={toneMapping} onchange={markCustom} class="select">
								<option value="none">none</option>
								<option value="neutral">neutral</option>
								<option value="agx">agx</option>
							</select>
						</label>
						<div class="toggle-grid">
							<label class="toggle-row">
								<input
									type="checkbox"
									checked={dyeAdvection === 'maccormack'}
									onchange={(e) => {
										dyeAdvection = (e.currentTarget as HTMLInputElement).checked ? 'maccormack' : 'semilagrangian';
										markCustom();
									}}
								/>
								<span class="toggle-pill" aria-hidden="true"></span>
								<span>MacCormack dye</span>
							</label>
						</div>
					</div>

					<div class="knob-group">
						<div class="knob-group-title">Ambient Motion</div>
						<label class="knob-row">
							<span class="knob-label">autoSplatRate</span>
							<input type="range" min="0" max="3" step="0.05" bind:value={autoSplatRate} oninput={markCustom} />
							<span class="knob-value">{autoSplatRate.toFixed(2)}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">autoSplatSwirl</span>
							<input type="range" min="0" max="900" step="25" bind:value={autoSplatSwirl} oninput={markCustom} />
							<span class="knob-value">{autoSplatSwirl}</span>
						</label>
					</div>
				{/if}

				{#if mode === 'reveal'}
					<div class="knob-group">
						<div class="knob-group-title">Reveal</div>
						<label class="knob-row">
							<span class="knob-label">cover</span>
							<select bind:value={revealCoverMode} onchange={markCustom} class="select">
								<option value="texture">damask texture</option>
								<option value="solid">solid color</option>
							</select>
						</label>
						{#if revealCoverMode === 'texture'}
							<label class="knob-row">
								<span class="knob-label">fit</span>
								<select bind:value={revealCoverFit} onchange={markCustom} class="select">
									<option value="tile">tile</option>
									<option value="cover">cover</option>
									<option value="contain">contain</option>
								</select>
							</label>
							<label class="knob-row">
								<span class="knob-label">scale</span>
								<input type="range" min="0.25" max="2" step="0.05" bind:value={revealCoverScale} oninput={markCustom} />
								<span class="knob-value">{revealCoverScale.toFixed(2)}</span>
							</label>
						{/if}
						<label class="knob-row">
							<span class="knob-label">sensitivity</span>
							<input type="range" min="0" max="1" step="0.01" bind:value={revealSensitivity} oninput={markCustom} />
							<span class="knob-value">{revealSensitivity.toFixed(2)}</span>
						</label>
						<div class="toggle-grid">
							<label class="toggle-row">
								<input type="checkbox" bind:checked={revealAutoReveal} onchange={() => { revealKey++; markCustom(); }} />
								<span class="toggle-pill" aria-hidden="true"></span>
								<span>autoAnimate</span>
							</label>
							<label class="toggle-row">
								<input type="checkbox" bind:checked={revealFadeBack} onchange={() => { revealKey++; markCustom(); }} />
								<span class="toggle-pill" aria-hidden="true"></span>
								<span>fadeBack</span>
							</label>
						</div>
					</div>
				{/if}

				{#if mode === 'sticky'}
					<div class="knob-group">
						<div class="knob-group-title">Sticky Mask</div>
						<label class="knob-row">
							<span class="knob-label">text</span>
							<input
								type="text"
								class="text-input"
								bind:value={stickyText}
								oninput={markCustom}
								placeholder="FLUID"
								maxlength="16"
							/>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={stickyAutoAnimateOn} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>autoAnimate</span>
						</label>
					</div>
				{/if}

				{#if mode === 'distortion'}
					<div class="knob-group">
						<div class="knob-group-title">Distortion</div>
						<label class="knob-row">
							<span class="knob-label">power</span>
							<input type="range" min="0" max="0.5" step="0.01" bind:value={distortionStrength} oninput={markCustom} />
							<span class="knob-value">{distortionStrength.toFixed(2)}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">intensity</span>
							<input type="range" min="0" max="60" step="1" bind:value={distortionIntensity} oninput={markCustom} />
							<span class="knob-value">{distortionIntensity}</span>
						</label>
						<label class="knob-row">
							<span class="knob-label">field</span>
							<select bind:value={distortionField} onchange={markCustom} class="select">
								<option value="pressure">pressure</option>
								<option value="acceleration">acceleration</option>
								<option value="velocity">velocity</option>
							</select>
						</label>
					</div>
				{/if}

				{#if mode !== 'distortion'}
				<div class="knob-group">
					<div class="knob-group-title">Visuals &amp; Shape</div>
					<label class="knob-row">
						<span class="knob-label">container</span>
						<select bind:value={containerType} onchange={markCustom} class="select">
							<option value="none">none</option>
							<option value="circle">circle</option>
							<option value="roundedRect">roundedRect</option>
							<option value="frame">frame</option>
							<option value="annulus">annulus</option>
						</select>
					</label>
					{#if mode !== 'reveal'}
						<label class="color-row">
							<span class="knob-label">backColor</span>
							<input
								type="color"
								class="color-picker"
								{@attach (el: HTMLInputElement) => {
									el.value = backColorHex;
								}}
								oninput={(e) => onColorChange((e.currentTarget as HTMLInputElement).value)}
								aria-label="Pick background color"
							/>
							<input
								type="text"
								class="text-input color-text"
								value={backColorInput}
								oninput={(e) => onColorTextInput((e.currentTarget as HTMLInputElement).value)}
								onblur={onColorTextBlur}
								maxlength="7"
								spellcheck="false"
								aria-label="Background color hex"
							/>
						</label>
					{/if}
					<div class="toggle-grid">
						<label class="toggle-row">
							<input type="checkbox" bind:checked={bloom} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>bloom</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={shading} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>shading</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={sunrays} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>sunrays</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={colorful} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>colorful</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={glass} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>glass</span>
						</label>
						<label class="toggle-row">
							<input type="checkbox" bind:checked={transparent} onchange={markCustom} />
							<span class="toggle-pill" aria-hidden="true"></span>
							<span>transparent</span>
						</label>
					</div>
				</div>
				{/if}
			{/if}

			<div class="snippet-box">
				<div class="snippet-head">
					<span>{activeRegistryId && showFullRecipe ? 'Full <Fluid> recipe' : 'Snippet'}</span>
					<CopyButton text={playgroundSnippet} label="Copy playground snippet" />
				</div>
				<pre class="snippet-code"><code>{playgroundSnippet}</code></pre>
			</div>
		</aside>
	</div>
</section>

<style>
	.section {
		position: relative;
		pointer-events: auto;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.section-head {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.section-head h1,
	.section-head h2 {
		margin: 0;
		font-size: clamp(22px, 2.4vw, 28px);
		font-weight: 600;
		letter-spacing: -0.025em;
		color: var(--ink);
		line-height: 1.15;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 16px;
	}
	.mode-tabs {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px;
		padding: 4px;
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 999px;
	}
	.preset-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.library-select {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 10px 3px 12px;
		border-radius: 999px;
		border: 1px solid var(--hairline);
		background: var(--card);
		font-size: 11.5px;
		color: var(--ink-soft);
	}
	.library-select select {
		border: 0;
		background: transparent;
		color: var(--ink);
		font-family: var(--mono);
		font-size: 11.5px;
		cursor: pointer;
	}
	.quick-chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 5px;
	}
	.pill-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 28px;
		padding: 0 11px;
		border-radius: 999px;
		border: 1px solid var(--hairline);
		background: var(--card);
		color: var(--ink-soft);
		font: 500 12px/1 inherit;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}
	.pill-btn:hover {
		background: var(--hover);
		border-color: var(--rule);
		color: var(--ink);
	}
	.pill-btn.is-active {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
	.pill-btn.pill-tab {
		border-color: transparent;
		background: transparent;
	}
	.pill-btn.pill-tab:hover {
		background: var(--hover);
		color: var(--ink);
	}
	.pill-btn.pill-tab.is-active {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.pill-btn:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.preset-banner {
		padding: 10px 14px;
		border-radius: 10px;
		background: var(--card);
		border: 1px solid var(--hairline);
		font-size: 13px;
		color: var(--ink-soft);
	}
	.preset-banner strong,
	.preset-banner code {
		color: var(--ink);
	}

	.playground-grid {
		display: grid;
		grid-template-columns: 1fr 332px;
		gap: 18px;
		align-items: start;
		min-width: 0;
	}
	.stage-card {
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 14px;
		overflow: hidden;
		min-width: 0;
	}
	.stage-card.stage-buttons {
		overflow: visible;
	}
	.stage-canvas {
		position: relative;
		width: 100%;
		height: 520px;
		min-width: 0;
	}
	.stage-canvas.stage-canvas-buttons {
		height: auto;
		min-height: 520px;
		display: flex;
	}
	.pg-btn-stage {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1px;
		background: var(--hairline);
		border-radius: 13px;
	}
	.pg-btn-cell {
		position: relative;
		display: flex;
		flex-direction: column;
		background-color: var(--card);
		background-image:
			linear-gradient(color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px);
		background-size: 24px 24px;
	}
	.pg-btn-cell:nth-child(1) {
		border-top-left-radius: 13px;
	}
	.pg-btn-cell:nth-child(2) {
		border-top-right-radius: 13px;
	}
	.pg-btn-cell:nth-child(3) {
		border-bottom-left-radius: 13px;
	}
	.pg-btn-cell:nth-child(4) {
		border-bottom-right-radius: 13px;
	}
	.pg-btn-cell:hover,
	.pg-btn-cell:focus-within {
		z-index: 4;
	}
	.pg-btn-cell-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		padding: 12px 14px 0;
	}
	.pg-btn-cell-name {
		font-size: 12.5px;
		font-weight: 650;
		color: var(--ink);
	}
	.pg-btn-cell-pad {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 210px;
		padding: 36px 24px;
		overflow: visible;
	}
	@media (max-width: 640px) {
		.pg-btn-stage {
			grid-template-columns: 1fr;
		}
	}
	.reveal-content {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.panel {
		background: var(--card);
		border: 1px solid var(--hairline);
		border-radius: 14px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.knob-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.knob-group-title {
		font-size: 12px;
		font-weight: 600;
		color: var(--ink);
		padding-bottom: 5px;
		border-bottom: 1px solid var(--hairline);
	}
	.knob-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.knob-label {
		font-family: var(--mono);
		font-size: 11px;
		color: var(--ink-soft);
		min-width: 96px;
	}
	.knob-row input[type='range'] {
		flex: 1;
		min-width: 0;
		accent-color: var(--accent);
	}
	.knob-value {
		font-family: var(--mono);
		font-size: 11px;
		color: var(--ink-soft);
		min-width: 38px;
		text-align: right;
	}
	.flow-cta-row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.toggle-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px 10px;
		padding-top: 2px;
	}
	.toggle-row {
		display: flex;
		align-items: center;
		gap: 7px;
		cursor: pointer;
		font-family: var(--mono);
		font-size: 11px;
		color: var(--ink);
	}
	.toggle-row input[type='checkbox'] {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}
	.toggle-row:has(input:focus-visible) .toggle-pill {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.toggle-pill {
		width: 28px;
		height: 16px;
		border-radius: 999px;
		background: transparent;
		border: 1px solid var(--rule);
		position: relative;
		transition: background 0.18s;
		flex-shrink: 0;
	}
	.toggle-pill::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 10px;
		height: 10px;
		border-radius: 999px;
		background: var(--ink);
		transition: transform 0.18s, background 0.18s;
	}
	.toggle-row input:checked + .toggle-pill {
		background: var(--ink);
		border-color: var(--ink);
	}
	.toggle-row input:checked + .toggle-pill::after {
		transform: translateX(12px);
		background: var(--paper);
	}

	.select,
	.text-input {
		flex: 1;
		min-width: 0;
		background: var(--paper);
		color: var(--ink);
		border: 1px solid var(--hairline);
		border-radius: 7px;
		font-family: var(--mono);
		font-size: 11px;
		padding: 5px 8px;
	}
	.color-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.color-picker {
		width: 28px;
		height: 26px;
		padding: 1px;
		border: 1px solid var(--hairline);
		border-radius: 6px;
		background: var(--paper);
		cursor: pointer;
		flex-shrink: 0;
	}
	.color-text {
		max-width: 96px;
		text-transform: lowercase;
	}

	.snippet-box {
		border: 1px solid var(--hairline);
		border-radius: 10px;
		overflow: hidden;
		background: var(--code-bg);
	}
	.snippet-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 6px 8px 6px 12px;
		border-bottom: 1px solid var(--hairline);
		background: var(--paper);
		font-size: 12px;
		font-weight: 500;
		color: var(--ink-soft);
	}
	.snippet-code {
		margin: 0;
		padding: 12px;
		max-height: 240px;
		overflow: auto;
		tab-size: 2;
		-moz-tab-size: 2;
		font-family: var(--mono);
		font-size: 11px;
		line-height: 1.55;
		color: var(--ink);
	}

	@media (max-width: 980px) {
		.playground-grid {
			grid-template-columns: 1fr;
		}
		.stage-canvas {
			height: 360px;
		}
	}
</style>
