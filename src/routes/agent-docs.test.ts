import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { compile } from 'svelte/compiler';
import { buildLlmsTxt, buildLlmsFullTxt, buildSkillMd, DEFAULT_SITE } from './agent-docs.js';
import { PRESET_BY_ID, PRESETS } from '$lib/presets/registry.js';
import presetDocs from './docs/presets/+page.svelte?raw';
import componentDocs from './docs/components/+page.svelte?raw';
import landingPage from './+page.svelte?raw';
import readme from '../../README.md?raw';

describe('generated API reference', () => {
	const engineFilename = decodeURIComponent(new URL('../lib/engine/engine-types.ts', import.meta.url).pathname);
	const filename = decodeURIComponent(new URL('../lib/engine/types.ts', import.meta.url).pathname);
	const program = ts.createProgram([engineFilename, filename], { strict: true, skipLibCheck: true });
	const checker = program.getTypeChecker();
	const sources = [program.getSourceFile(engineFilename)!, program.getSourceFile(filename)!];
	const types = new Map(sources.flatMap((sf) => sf.statements.filter(ts.isInterfaceDeclaration).map((node) => [node.name.text, checker.getTypeAtLocation(node)] as const)));
	const out = buildSkillMd();

	it('every table prop exists in its corresponding public type, including inheritance', () => {
		let typeName = '';
		let count = 0;
		for (const line of out.split('\n')) {
			if (line.startsWith('## FluidConfig')) typeName = 'FluidConfig';
			if (line.startsWith('### Shared fallback') || line.startsWith('### Fluid sizing')) typeName = 'FluidProps';
			const heading = /^### (\w+)(?:\s|$)/.exec(line)?.[1];
			if (heading && types.has(heading)) typeName = heading;
			if (line.startsWith('FlowSourceBase fields')) typeName = 'FlowSourceBase';
			const prop = /^\| `([^`]+)`/.exec(line)?.[1];
			if (!prop) continue;
			const type = types.get(typeName);
			expect(type, typeName).toBeDefined();
			expect(checker.getPropertyOfType(type!, prop), `${typeName}.${prop}`).toBeDefined();
			count++;
		}
		expect(count).toBeGreaterThan(200);
	});

	it('shared config and fallback rows remain accepted by every fluid wrapper', () => {
		const configProps = checker.getPropertiesOfType(types.get('FluidConfig')!).map((prop) => prop.name);
		const fallbackProps = ['fallback', 'poster', 'posterAlt', 'fallbackText', 'onReady', 'onError'];
		for (const component of ['Fluid', 'FluidBackground', 'FluidReveal', 'FluidDistortion', 'FluidStick', 'FluidText']) {
			const type = types.get(`${component}Props`)!;
			for (const prop of [...configProps, ...fallbackProps]) {
				expect(checker.getPropertyOfType(type, prop), `${component}Props.${prop}`).toBeDefined();
			}
		}
	});

	it('covers every config and own component prop with its source type', () => {
		for (const sf of sources) {
			for (const node of sf.statements.filter(ts.isInterfaceDeclaration)) {
				if (node.name.text !== 'FluidConfig' && !node.name.text.endsWith('Props')) continue;
				// Presets are Pick type aliases; their narrow surface is described separately.
				for (const prop of node.members.filter(ts.isPropertySignature)) {
					const type = prop.type!.getText(sf).replace(/\s+/g, ' ').replace(/\|/g, '\\|');
					expect(out, `${node.name.text}.${prop.name.getText(sf)}`).toContain(`| \`${prop.name.getText(sf)}\``);
					expect(out).toContain(`| \`${type}\` |`);
				}
			}
		}
	});

	it('covers thermal options, composition semantics, linear emission and approximation limits', () => {
		for (const name of ['inflow', 'diffusivity', 'diffusionIterations', 'wall', 'radiativeCooling', 'temperatureRatio', 'emission', 'walls']) expect(out).toContain(`| \`${name}\``);
		for (const text of ['unsupplied scalar channels survive', 'dye alpha stays deposited thickness', 'diffusivity/viscosity = 1/Pr', 'one tone map, one sRGB encode', 'not calibrated CFD', 'allocate no textures or framebuffers and compile no shaders']) expect(out).toContain(text);
	});

	it('documents SVG glass cover capability, isolation and legacy fallback', () => {
		for (const text of ['interior-only glass cover', 'glassThickness is bevel width relative to mask height', 'fluid fields unchanged', 'WebGL1/no-SDF retains the coverage-mask rim']) expect(out).toContain(text);
	});

	it('covers transmitted species, validation, precedence and hot-update ownership', () => {
		for (const text of ['| `absorption`', 'Beer–Lambert', 'three species concentrations', 'encoded exactly once', 'simultaneous emission throw RangeError', 'recompiles the display shader', 'mix-blend-mode: multiply', 'not measured dye spectra']) expect(out).toContain(text);
	});

	it('documents outlet modes, flux semantics, validation and optional lifecycle', () => {
		for (const generated of [out, buildLlmsFullTxt()]) {
			for (const text of ['| `velocity`', '| `relaxRate`', 'effective only with clearVelocity true', 'mask-weighted fluid-section mean', 'solids remain untouched', 'default 10', 'invalid modes/rates throw RangeError', 'outlet-pass flux, not whole-solver conservation', 'allocates or frees reduction targets', 'rate, extent and edge changes are hot updates', 'Preset defaults are unchanged']) expect(generated).toContain(text);
		}
	});

	it('documents passive tracer units, budgets, buckets and fallback', () => {
		for (const generated of [out, buildLlmsFullTxt()]) for (const text of ['| `tracers`', 'visualization only, not concentration', '0.75 dye texels', 'finite in 0.25–4/3', '2048 particles per simulation second', '262144 particles', 'Fractional emission survives rate changes', 'hot updates with no allocation or program link', 'RGBA16F additive blending', 'one-time warning', 'velocity and grid dye remain unchanged']) expect(generated).toContain(text);
	});

	it('documents disturbance units, defaults, calibration and hot ownership', () => {
		for (const generated of [out, buildLlmsFullTxt()]) {
			for (const text of ["kind: 'disturbance'", 'correlationTime: number', 'canvas-height units', '0–65535 defaults to 704', 'simulation time, never wall time', 'rig noise, not turbulence synthesis', 'inlet velocity RMS/U', 'baseline variance in quadrature', 'Changing acceleration, correlationTime or scale is a hot update', 'zero acceleration skips the pass']) expect(generated).toContain(text);
		}
	});

	it('all full-reference Svelte snippets compile as complete components', () => {
		const snippets = [...buildLlmsFullTxt().matchAll(/```svelte\n([\s\S]*?)\n```/g)];
		expect(snippets.length).toBeGreaterThan(14);
		for (const [index, match] of snippets.entries()) {
			expect(() => compile(match[1], { filename: `agent-docs-${index}.svelte`, generate: 'server' })).not.toThrow();
		}
	});

	it('keeps the FluidDistortion copy-paste size consistent across public references', () => {
		const snippet = '<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />';
		for (const generated of [buildSkillMd(), buildLlmsFullTxt()]) expect(generated).toContain(snippet);
		const canonical = componentDocs.split('<h2 id="fluiddistortion">')[1].split('</code></pre>')[0]
			.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll("{'{'}", '{').replaceAll("{'}'}", '}');
		expect(canonical).toContain(snippet);
	});

	it('states wrapper limits, sizing, typed handles and visible background containment', () => {
		expect(out).toContain('do NOT accept `aria-label`');
		expect(out).toContain('Numeric dimensions are CSS pixels');
		expect(out).toContain('$state<{ handle: FluidHandle } | undefined>(undefined)');
		expect(out).not.toContain('\n  let fluid;');
		expect(out).toContain('opaque full-page children hide it');
		expect(out).toContain('exclude` queries ONLY descendants');
	});
});

describe('Plasma product language', () => {
	const generated = [buildLlmsTxt(), buildLlmsFullTxt(), buildSkillMd()];
	const publicCopy = [PRESET_BY_ID.Plasma.blurb, presetDocs, landingPage, readme, ...generated];

	it('describes Plasma as a visual fluid effect rather than plasma physics', () => {
		expect(PRESET_BY_ID.Plasma.blurb).toContain('visual fluid preset');
		expect(presetDocs).toContain('not a plasma-physics');
		for (const copy of publicCopy) {
			expect(copy).not.toMatch(/magnetic[- ]pinch|discharge simulation/i);
		}
	});

	it('keeps generated agent descriptions aligned with the registry', () => {
		for (const output of generated) {
			expect(output).toContain(PRESET_BY_ID.Plasma.blurb);
		}
	});
});

describe('buildLlmsTxt', () => {
	const out = buildLlmsTxt();
	it('follows the llms.txt shape (H1 + blockquote summary)', () => {
		expect(out.startsWith('# svelte-fluid\n')).toBe(true);
		expect(out).toContain('\n> WebGL');
	});
	it('lists every preset and links the agent resources', () => {
		for (const p of PRESETS) expect(out, p.id).toContain(`- ${p.id} (${p.category}):`);
		expect(out).toContain(`${DEFAULT_SITE}/SKILL.md`);
		expect(out).toContain(`${DEFAULT_SITE}/llms-full.txt`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/presets`);
	});
	it('indexes every public component and steers buttons to FluidButton', () => {
		expect(out).toContain('## Components');
		for (const c of ['Fluid', 'FluidButton', 'FluidBackground', 'FluidReveal', 'FluidDistortion', 'FluidStick', 'FluidText', 'InkPaper', 'LiquidButton', 'LiquidSegmented', 'LiquidDropZone', 'LiquidCaustics', 'LiquidToggle', 'EnamelText'])
			expect(out, c).toContain(`- ${c}: `);
		expect(out).toContain('all fourteen components');
		expect(out).toMatch(/- LiquidButton: Deprecated: use FluidButton/);
	});
	it('uses the provided site origin for links', () => {
		expect(buildLlmsTxt('https://svelte-fluid.dev')).toContain('https://svelte-fluid.dev/docs');
	});
});

describe('buildSkillMd', () => {
	const out = buildSkillMd();
	it('covers engine model, components, config, API, and presets', () => {
		expect(out).toContain('# svelte-fluid — Agent Skill');
		expect(out).toContain('Mental model');
		expect(out).toContain('FluidHandle');
		expect(out).toContain('containerShape');
		expect(out).toContain('autoPerformanceTargetFrameMs');
		expect(out).toContain('maxPixelRatio');
		expect(out).toContain('maxFps');
		expect(out).toContain('Maximum PRESENTED frames per second');
		expect(out).toContain('simulation still advances every animation frame');
		// All fourteen public components must be listed.
		for (const c of ['Fluid', 'FluidButton', 'FluidBackground', 'FluidReveal', 'FluidDistortion', 'FluidStick', 'FluidText', 'InkPaper', 'LiquidButton', 'LiquidSegmented', 'LiquidDropZone', 'LiquidCaustics', 'LiquidToggle', 'EnamelText'])
			expect(out, c).toContain(`<${c}>`);
		for (const p of PRESETS) expect(out, p.id).toContain(`**${p.id}**`);
		expect(out).toContain('EnamelText');
	});
});

describe('buildLlmsFullTxt', () => {
	const out = buildLlmsFullTxt();
	it('embeds the skill plus a forkable recipe per preset', () => {
		expect(out).toContain('# svelte-fluid — Agent Skill');
		expect(out).toContain('Every preset config');
		for (const p of PRESETS) {
			expect(out, p.id).toContain(`### ${p.id} — ${p.name}`);
		}
		// Recipes are real <Fluid> code.
		expect(out).toContain('<Fluid');
		expect(out).not.toContain('":'); // no leaked JSON keys
	});
});
