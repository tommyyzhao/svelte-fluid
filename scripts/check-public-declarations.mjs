// Strict-consumer check: compile a tiny TS consumer against dist/ with only the
// DOM lib (no GL augmentation), plus a Svelte-free consumer against dist/engine.js,
// then scan every declaration file in dist/ for GL / internal (or Svelte) type leaks.
import ts from 'typescript';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, '__public_declaration_consumer__.ts');
const engineFile = path.join(root, '__engine_only_consumer__.ts');
const engineSource = `
import { FluidEngine, MetaballEngine, isWebGLAvailable, WebGLUnavailableError,
	type FluidEngineOptions, type FluidConfig, type FluidHandle, type FlowConfig,
	type MetaballEngineOptions, type MetaballConfig, type MetaballMaterial, type MetaballLook,
	type ContainerShape, type Obstruction, type ContextProbeAttributes,
	type WebGLUnavailableReason } from './dist/engine.js';
export const engine: typeof FluidEngine = FluidEngine;
export const metaballEngine: typeof MetaballEngine = MetaballEngine;
export const metaballOpts: MetaballEngineOptions | undefined = undefined;
export const metaballCfg: MetaballConfig = { material: 'mercury', look: 'glass' };
export const opts: FluidEngineOptions | undefined = undefined;
export const cfg: FluidConfig = { curl: 20 };
export const handle: FluidHandle | undefined = undefined;
export const check: (a?: ContextProbeAttributes) => boolean = isWebGLAvailable;
export const err: typeof WebGLUnavailableError = WebGLUnavailableError;
export type Types = [FlowConfig, ContainerShape, Obstruction, WebGLUnavailableReason, MetaballMaterial, MetaballLook];
`;
const source = `
import { Fluid, FluidBackground, FluidReveal, FluidDistortion, FluidStick, FluidText, FluidEngine,
	isWebGLAvailable, WebGLUnavailableError,
	type FluidProps, type FluidBackgroundProps, type FluidRevealProps, type FluidDistortionProps,
	type FluidStickProps, type FluidTextProps, type FluidConfig, type FluidHandle,
	type Obstruction, type ContextProbeAttributes, type FlowSourceKind, type FlowProfile, type FlowScalarName,
	type FlowAdvection, type FlowVisualizationField, type FlowTransfer, type PresetBaseProps,
	type InteractivePresetProps } from './dist/index.js';
import type { ComponentProps } from 'svelte';
import { LiquidEngine, createSteppedFluidEngine, Cell, STONE, LOAM, type CellKind,
	type LiquidScene, type LiquidSim, type SteppedFluidEngine, type VelocitySnapshot,
	type CellRect, type CellVec, type SpeciesCounts, type LiquidSpecies, type LiquidWind, type LiquidRenderOptions,
	type LiquidFill, type LiquidRegion, type LiquidEmit,
	type Rect, type Vec, type Counts, type Species, type Wind, type RenderOptions } from './dist/experimental.js';
export const liquid: typeof LiquidEngine = LiquidEngine;
export const stepped: (canvas: HTMLCanvasElement) => SteppedFluidEngine = (canvas) => createSteppedFluidEngine({ canvas });
export type Experimental = [LiquidScene, LiquidSim, VelocitySnapshot, typeof STONE, typeof Cell.Solid, CellKind];
export const loam: CellKind = LOAM;
// Each deprecated alias must be mutually assignable with its replacement.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
export const aliases: [Same<Rect, CellRect>, Same<Vec, CellVec>, Same<Counts, SpeciesCounts>,
	Same<Species, LiquidSpecies>, Same<Wind, LiquidWind>, Same<RenderOptions, LiquidRenderOptions>] =
	[true, true, true, true, true, true];
export type Named = [LiquidFill, LiquidRegion, LiquidEmit];
// Stepped engines must not expose the RAF-owning controls.
// @ts-expect-error resume() would start requestAnimationFrame
export const noResume = (e: SteppedFluidEngine) => e.resume();
export const fluid: ComponentProps<typeof Fluid> = { simResolution: 64, onReady: () => {}, fallbackText: 'x' };
export const text: FluidTextProps = { text: 'hi', poster: '/p.png', posterAlt: 'p' };
export const props: FluidProps[] = [fluid];
export const handle: FluidHandle | undefined = undefined;
export const engine: typeof FluidEngine = FluidEngine;
export const values: unknown[] = [FluidBackground, FluidReveal, FluidDistortion, FluidStick, FluidText,
	isWebGLAvailable, WebGLUnavailableError];
export type RootTypes = [Obstruction, ContextProbeAttributes, FlowSourceKind, FlowProfile, FlowScalarName,
	FlowAdvection, FlowVisualizationField, FlowTransfer, PresetBaseProps, InteractivePresetProps];
export type Types = [FluidBackgroundProps, FluidRevealProps, FluidDistortionProps, FluidStickProps, FluidConfig];
`;
const options = {
	noEmit: true,
	strict: true,
	target: ts.ScriptTarget.ES2022,
	module: ts.ModuleKind.ESNext,
	moduleResolution: ts.ModuleResolutionKind.Bundler,
	lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
	types: [],
	skipLibCheck: false
};
const host = ts.createCompilerHost(options);
const read = host.getSourceFile.bind(host);
host.getSourceFile = (name, ...rest) => {
	const resolved = path.resolve(name);
	if (resolved === file) return ts.createSourceFile(name, source, rest[0]);
	if (resolved === engineFile) return ts.createSourceFile(name, engineSource, rest[0]);
	return read(name, ...rest);
};
const program = ts.createProgram([file, engineFile], options, host);
const engineProgram = ts.createProgram([engineFile], options, host);
const diagnostics = ts.getPreEmitDiagnostics(program);
let failed = false;
if (diagnostics.length) {
	failed = true;
	console.error(
		ts.formatDiagnosticsWithColorAndContext(diagnostics, {
			getCurrentDirectory: () => root,
			getCanonicalFileName: (n) => n,
			getNewLine: () => '\n'
		})
	);
}

// Standalone engine entry must never pull any `svelte` declaration file.
for (const sf of engineProgram.getSourceFiles()) {
	if (sf.fileName.includes(`${path.sep}svelte${path.sep}`)) {
		failed = true;
		console.error(`dist/engine.d.ts transitively pulls Svelte declarations: ${path.relative(root, sf.fileName)}`);
	}
}

// The library's own, GL-free names that merely start with "WebGL".
const ALLOWED = new Set(['WebGLUnavailableError', 'WebGLUnavailableReason']);
const BANNED = /^(WebGL2?[A-Z]\w*|GPU[A-Z]\w*|ProgramWrap|DoubleFBO|FBO|ExtInfo|ResolvedConfig)$/;
const dist = path.join(root, 'dist') + path.sep;
// Scan identifier tokens only: prose in JSDoc may legitimately say "FBO" or "WebGL".
for (const sf of program.getSourceFiles()) {
	if (!sf.fileName.startsWith(dist) || !sf.fileName.endsWith('.d.ts')) continue;
	if (/__(tests|benches)__/.test(sf.fileName)) continue;
	const scanner = ts.createScanner(ts.ScriptTarget.ES2022, true, ts.LanguageVariant.Standard, sf.text);
	for (let t = scanner.scan(); t !== ts.SyntaxKind.EndOfFileToken; t = scanner.scan()) {
		const name = scanner.getTokenText();
		if (t !== ts.SyntaxKind.Identifier || !BANNED.test(name) || ALLOWED.has(name)) continue;
		failed = true;
		const { line } = sf.getLineAndCharacterOfPosition(scanner.getTokenStart());
		console.error(`${path.relative(root, sf.fileName)}:${line + 1}: public declaration mentions ${name}`);
	}
}

if (failed) process.exitCode = 1;
else console.log('Public declarations: strict consumer passes; no GL or internal types exposed.');
