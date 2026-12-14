import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { compile } from 'svelte/compiler';
import {
	buildApiMd,
	buildComponentsMd,
	buildConfigurationMd,
	buildLlmsFullTxt,
	buildLlmsTxt,
	buildPresetsMd,
	buildRecipeMd,
	buildShapesMd,
	buildSkillMd,
	DEFAULT_SITE,
	PUBLIC_PRESETS
} from './agent-docs.js';
import { PRESET_BY_ID } from '$lib/presets/registry.js';
import presetDocs from './docs/presets/+page.svelte?raw';
import componentDocs from './docs/components/+page.svelte?raw';
import landingPage from './+page.svelte?raw';
import readme from '../../README.md?raw';
import rootLlmsTxt from '../../llms.txt?raw';
import rootSkillMd from '../../SKILL.md?raw';
import repoSkillMd from '../../skills/svelte-fluid/SKILL.md?raw';

const ALL_COMPONENTS = [
	'Fluid',
	'FluidButton',
	'LiquidContainer',
	'MetaballButton',
	'MetaballContainer',
	'FluidBackground',
	'FluidReveal',
	'FluidDistortion',
	'FluidStick',
	'FluidText',
	'InkPaper',
	'LiquidButton',
	'LiquidSegmented',
	'LiquidDropZone',
	'LiquidCaustics',
	'LiquidToggle',
	'EnamelText'
];

describe('generated API reference (per-route mirrors + llms-full.txt)', () => {
	const engineFilename = decodeURIComponent(new URL('../lib/engine/engine-types.ts', import.meta.url).pathname);
	const filename = decodeURIComponent(new URL('../lib/engine/types.ts', import.meta.url).pathname);
	const program = ts.createProgram([engineFilename, filename], { strict: true, skipLibCheck: true });
	const checker = program.getTypeChecker();
	const sources = [program.getSourceFile(engineFilename)!, program.getSourceFile(filename)!];
	const types = new Map(
		sources.flatMap((sf) =>
			sf.statements.filter(ts.isInterfaceDeclaration).map((node) => [node.name.text, checker.getTypeAtLocation(node)] as const)
		)
	);
	const componentsMd = buildComponentsMd();
	const configMd = buildConfigurationMd();
	const shapesMd = buildShapesMd();
	const apiMd = buildApiMd();
	const presetsMd = buildPresetsMd();
	const full = buildLlmsFullTxt();
	const skill = buildSkillMd();

	it('every table prop across deep mirrors exists in its corresponding public type, including inheritance', () => {
		const combined = [componentsMd, configMd, apiMd].join('\n');
		let typeName = '';
		let count = 0;
		for (const line of combined.split('\n')) {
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

	it('covers every config and own component prop with its source type across mirrors and llms-full.txt', () => {
		const combined = [componentsMd, configMd, apiMd].join('\n');
		for (const sf of sources) {
			for (const node of sf.statements.filter(ts.isInterfaceDeclaration)) {
				if (node.name.text !== 'FluidConfig' && !node.name.text.endsWith('Props')) continue;
				// Presets are Pick type aliases; their narrow surface is described separately.
				for (const prop of node.members.filter(ts.isPropertySignature)) {
					const type = prop.type!.getText(sf).replace(/\s+/g, ' ').replace(/\|/g, '\\|');
					expect(combined, `${node.name.text}.${prop.name.getText(sf)}`).toContain(`| \`${prop.name.getText(sf)}\``);
					expect(combined).toContain(`| \`${type}\` |`);
					expect(full).toContain(`| \`${prop.name.getText(sf)}\``);
				}
			}
		}
	});

	it('covers thermal options, composition semantics, linear emission and approximation limits', () => {
		for (const name of ['inflow', 'diffusivity', 'diffusionIterations', 'wall', 'radiativeCooling', 'temperatureRatio', 'emission', 'walls']) {
			expect(apiMd).toContain(`| \`${name}\``);
		}
		for (const text of [
			'unsupplied scalar channels survive',
			'dye alpha stays deposited thickness',
			'diffusivity/viscosity = 1/Pr',
			'one tone map, one sRGB encode',
			'not calibrated CFD',
			'allocate no textures or framebuffers and compile no shaders'
		]) {
			expect(apiMd).toContain(text);
			expect(full).toContain(text);
		}
	});

	it('documents SVG glass cover capability, isolation, clipBackColor and legacy fallback', () => {
		for (const text of [
			'interior-only glass cover',
			'glassThickness is bevel width relative to mask height',
			'fluid fields unchanged',
			'WebGL1/no-SDF retains the coverage-mask rim',
			'clipBackColor'
		]) {
			expect(configMd).toContain(text);
			expect(full).toContain(text);
		}
	});

	it('covers transmitted species, validation, precedence and hot-update ownership', () => {
		for (const text of [
			'| `absorption`',
			'Beer–Lambert',
			'three species concentrations',
			'encoded exactly once',
			'simultaneous emission throw RangeError',
			'recompiles the display shader',
			'mix-blend-mode: multiply',
			'not measured dye spectra'
		]) {
			expect(apiMd).toContain(text);
			expect(full).toContain(text);
		}
	});

	it('documents outlet modes, flux semantics, validation and optional lifecycle', () => {
		for (const generated of [apiMd, full]) {
			for (const text of [
				'| `velocity`',
				'| `relaxRate`',
				'effective only with clearVelocity true',
				'mask-weighted fluid-section mean',
				'solids remain untouched',
				'default 10',
				'invalid modes/rates throw RangeError',
				'outlet-pass flux, not whole-solver conservation',
				'allocates or frees reduction targets',
				'rate, extent and edge changes are hot updates',
				'Preset defaults are unchanged'
			]) {
				expect(generated).toContain(text);
			}
		}
	});

	it('documents passive tracer units, budgets, buckets and fallback', () => {
		for (const generated of [apiMd, full]) {
			for (const text of [
				'| `tracers`',
				'visualization only, not concentration',
				'0.75 dye texels',
				'finite in 0.25–4/3',
				'2048 particles per simulation second',
				'262144 particles',
				'Fractional emission survives rate changes',
				'hot updates with no allocation or program link',
				'RGBA16F additive blending',
				'one-time warning',
				'velocity and grid dye remain unchanged'
			]) {
				expect(generated).toContain(text);
			}
		}
	});

	it('documents disturbance units, defaults, calibration and hot ownership', () => {
		for (const generated of [apiMd, full]) {
			for (const text of [
				"kind: 'disturbance'",
				'correlationTime: number',
				'canvas-height units',
				'0–65535 defaults to 704',
				'simulation time, never wall time',
				'rig noise, not turbulence synthesis',
				'inlet velocity RMS/U',
				'baseline variance in quadrature',
				'Changing acceleration, correlationTime or scale is a hot update',
				'zero acceleration skips the pass'
			]) {
				expect(generated).toContain(text);
			}
		}
	});

	it('all Svelte snippets across SKILL.md, per-route mirrors, recipes, and llms-full.txt compile cleanly', () => {
		const docs = [
			skill,
			shapesMd,
			apiMd,
			presetsMd,
			buildRecipeMd('splash-cursor'),
			buildRecipeMd('fluid-background'),
			buildRecipeMd('liquid-glass-buttons'),
			buildRecipeMd('image-distortion-reveal'),
			full
		];
		const snippets = docs.flatMap((doc) => [...doc.matchAll(/```svelte\n([\s\S]*?)\n```/g)]);
		expect(snippets.length).toBeGreaterThan(20);
		for (const [index, match] of snippets.entries()) {
			expect(() => compile(match[1], { filename: `agent-docs-${index}.svelte`, generate: 'server' })).not.toThrow();
		}
	});

	it('keeps the FluidDistortion copy-paste size consistent across public references', () => {
		const snippet = '<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />';
		for (const generated of [skill, componentsMd, full]) expect(generated).toContain(snippet);
		const canonical = componentDocs
			.split('<h2 id="fluiddistortion">')[1]
			.split('</code></pre>')[0]
			.replaceAll('&lt;', '<')
			.replaceAll('&gt;', '>')
			.replaceAll("{'{'}", '{')
			.replaceAll("{'}'}", '}');
		expect(canonical).toContain(snippet);
	});

	it('states wrapper limits, sizing, typed handles and visible background containment', () => {
		expect(componentsMd).toContain('do NOT accept `aria-label`');
		expect(componentsMd).toContain('Numeric dimensions are CSS pixels');
		expect(apiMd).toContain('$state<{ handle: FluidHandle } | undefined>(undefined)');
		expect(apiMd).not.toContain('\n  let fluid;');
		expect(componentsMd).toContain('opaque full-page children hide it');
		expect(componentsMd).toContain('exclude` queries ONLY descendants');
	});
});

describe('Plasma product language & unlisted Afterglow exclusion', () => {
	const generated = [
		buildLlmsTxt(),
		buildSkillMd(),
		buildComponentsMd(),
		buildConfigurationMd(),
		buildShapesMd(),
		buildPresetsMd(),
		buildApiMd(),
		buildLlmsFullTxt()
	];
	const publicCopy = [PRESET_BY_ID.Plasma.blurb, presetDocs, landingPage, readme, ...generated];

	it('describes Plasma as a visual fluid effect rather than plasma physics', () => {
		expect(PRESET_BY_ID.Plasma.blurb).toContain('visual fluid preset');
		expect(presetDocs).toContain('not a plasma-physics');
		for (const copy of publicCopy) {
			expect(copy).not.toMatch(/magnetic[- ]pinch|discharge simulation/i);
		}
	});

	it('keeps generated agent descriptions aligned with the registry', () => {
		for (const output of [buildLlmsTxt(), buildSkillMd(), buildPresetsMd(), buildLlmsFullTxt()]) {
			expect(output).toContain(PRESET_BY_ID.Plasma.blurb);
		}
	});

	it('keeps unlisted Afterglow out of public docs, README, and generated agent files', () => {
		for (const copy of [presetDocs, readme, buildLlmsTxt(), buildSkillMd(), buildPresetsMd(), buildLlmsFullTxt()]) {
			expect(copy).not.toContain('Afterglow');
		}
	});
});

describe('buildLlmsTxt (Tier 1)', () => {
	const out = buildLlmsTxt();
	it('follows the llms.txt shape (H1 + blockquote summary + task routing)', () => {
		expect(out.startsWith('# svelte-fluid\n')).toBe(true);
		expect(out).toContain('\n> WebGL');
		expect(out).toContain('## Pick the right component');
	});
	it('lists all 15 public presets and links all agent resources and Markdown mirrors', () => {
		expect(PUBLIC_PRESETS).toHaveLength(15);
		for (const p of PUBLIC_PRESETS) expect(out, p.id).toContain(`- ${p.id} (${p.category}):`);
		expect(out).toContain(`${DEFAULT_SITE}/SKILL.md`);
		expect(out).toContain(`${DEFAULT_SITE}/llms-full.txt`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/presets.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/components.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/configuration.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/api.md`);
	});
	it('indexes all 15 public components and steers buttons to FluidButton', () => {
		expect(out).toContain('## Components (15)');
		for (const c of ALL_COMPONENTS) expect(out, c).toContain(`- ${c}: `);
		expect(out).toContain('all 15 components');
		expect(out).toMatch(/- LiquidButton: Deprecated: use FluidButton/);
	});
	it('uses the provided site origin for links', () => {
		expect(buildLlmsTxt('https://svelte-fluid.dev')).toContain('https://svelte-fluid.dev/docs');
	});
});

describe('buildSkillMd (Tier 2 compact skill)', () => {
	const out = buildSkillMd();
	it('has valid YAML frontmatter and stays strictly under 18 KB for context-window hygiene', () => {
		expect(out.startsWith('---\nname: svelte-fluid\ndescription: ')).toBe(true);
		expect(Buffer.byteLength(out, 'utf8')).toBeLessThanOrEqual(18_432);
	});
	it('covers engine model, all 15 components, all 14 public presets, API, gotchas, and mirror links', () => {
		expect(out).toContain('# svelte-fluid — Agent Skill');
		expect(out).toContain('Mental model');
		expect(out).toContain('FluidHandle');
		expect(out).toContain('containerShape');
		expect(out).toContain('autoPerformanceTargetFrameMs');
		expect(out).toContain('maxPixelRatio');
		expect(out).toContain('maxFps');
		expect(out).toContain('Maximum PRESENTED frames per second');
		expect(out).toContain('simulation still advances every animation frame');
		for (const c of ALL_COMPONENTS) expect(out, c).toContain(`<${c}>`);
		for (const p of PUBLIC_PRESETS) expect(out, p.id).toContain(`**${p.id}**`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/components.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/configuration.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/presets.md`);
		expect(out).toContain(`${DEFAULT_SITE}/docs/api.md`);
	});
	it('stays byte-for-byte synced with root llms.txt, root SKILL.md, and skills/svelte-fluid/SKILL.md', () => {
		expect(rootLlmsTxt).toBe(buildLlmsTxt());
		expect(rootSkillMd).toBe(out);
		expect(repoSkillMd).toBe(out);
	});
});

describe('buildLlmsFullTxt (Tier 3 exhaustive dump)', () => {
	const out = buildLlmsFullTxt();
	it('embeds the skill plus deep references and forkable recipes for all 14 public presets', () => {
		expect(out).toContain('# svelte-fluid — Agent Skill');
		expect(out).toContain('Every preset config');
		for (const p of PUBLIC_PRESETS) {
			expect(out, p.id).toContain(`### ${p.id} — ${p.name}`);
		}
		expect(out).toContain('<Fluid');
		expect(out).not.toContain('":'); // no leaked JSON keys
	});
});
