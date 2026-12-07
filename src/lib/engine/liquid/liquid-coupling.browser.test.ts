import { describe, expect, it } from 'vitest';
import { LiquidEngine } from './LiquidEngine.js';
import { compileShader, makeProgram } from '../gl-utils.js';
import * as liquidShaders from './liquid-shaders.js';
import { mixtureLut } from './palette.js';
import { Cell } from './types.js';
import { softwareGL } from '../__benches__/renderer.js';
import { PALETTE, conserved, finish, output, paint, rect, scene, setup, surface, yieldGpu } from '../__benches__/liquid-harness.js';
import type { LiquidWind } from './types.js';

// Hardware-only (ADR 0114): real-GPU timings, captures and 3600-tick suites; software GL is too slow.
describe.skipIf(softwareGL)('one-way air coupling', () => {
	const wind = (x = 60, y = 0): LiquidWind => ({
		width: 1,
		height: 1,
		data: new Float32Array([x, y]),
	});
	function centroid(engine: LiquidEngine) {
		const p = engine._debugParticles();
		let x = 0,
			y = 0,
			n = 0;
		for (let i = 0; i < p.slots; i++)
			if (p.b[i * 4 + 1] === 1) {
				x += p.a[i * 4];
				y += p.a[i * 4 + 1];
				n++;
			}
		return { x: x / n, y: y / n, n };
	}

	it('deflects a falling stream in the same step, conserves exactly, renders evidence', async () => {
		const outcomes: number[] = [];
		for (const windy of [false, true]) {
			const { engine, gl, canvas } = setup(960, 360);
			try {
				const s = scene(192, 72);
				s.gravity = 300;
				paint(s, rect(0, 70, 192, 2));
				s.sensors = [{ id: 'all', rect: rect(0, 0, 192, 72) }];
				engine.load(s);
				const field = windy ? wind() : undefined;
				let frames = 0;
				const started = performance.now();
				for (let tick = 0; tick < 180; tick++) {
					engine.step({
						tick,
						edits: [],
						wind: field,
						emit:
							tick < 120
								? [
										{
											species: 0,
											count: 2,
											rect: rect(14, 2, 2, 1),
											velocity: { x: 0, y: 15 },
										},
									]
								: [],
					});
					if (tick % 8 === 7) await yieldGpu();
					for (const frame of engine.pollSensors()) {
						conserved(frame);
						frames++;
					}
					if (windy && tick === 90) {
						engine.render({ time: tick / 60 });
						const image = document.createElement('canvas');
						image.width = canvas.width; image.height = canvas.height;
						const ctx = image.getContext('2d')!;
						ctx.fillStyle = '#f8f1df'; ctx.fillRect(0, 0, image.width, image.height);
						ctx.drawImage(canvas, 0, 0);
						// Sparse airborne markers are below the beauty renderer's density threshold.
						// Show their actual positions rather than an empty/fictional liquid surface.
						const particles = engine._debugParticles();
						ctx.fillStyle = '#162b35';
						ctx.font = '16px sans-serif';
						ctx.fillText('Wind +60 cells/s: sparse marker diagnostic (1.5 s)', 160, 24);
						for (let i = 0; i < particles.slots; i++) if (particles.b[i * 4 + 1] === 1) {
							ctx.beginPath();
							ctx.arc(particles.a[i * 4] / s.width * image.width, particles.a[i * 4 + 1] / s.height * image.height, 2, 0, 2 * Math.PI);
							ctx.fill();
						}
						await output.writeBenchBase64('/tmp/svelte-fluid-liquid/v2/wind-stream.png', image.toDataURL('image/png').split(',')[1]);
					}
				}
				for (const frame of await finish(engine, gl)) {
					conserved(frame);
					frames++;
				}
				expect(frames).toBeGreaterThan(3);
				const p = engine._debugParticles();
				let x = 0,
					n = 0;
				for (let i = 0; i < p.slots; i++)
					if (p.a[i * 4 + 1] > 67) {
						x += p.a[i * 4];
						n++;
					}
				expect(n).toBeGreaterThan(10);
				outcomes.push(x / n);
				console.info('Wind stream:', {
					windy,
					landingX: x / n,
					landed: n,
					msPerTick: (performance.now() - started) / 180,
				});
				expect(gl.getError()).toBe(gl.NO_ERROR);
			} finally {
				engine.dispose();
				canvas.remove();
			}
		}
		const deflection = outcomes[1] - outcomes[0];
		console.info('Wind deflection cells:', deflection);
		expect(deflection).toBeGreaterThanOrEqual(8);
	}, 120_000);

	it('leaves a settled pool level and centroid stable for 3 seconds', async () => {
		const { engine, gl } = setup();
		try {
			const s = scene(64, 48);
			paint(s, rect(0, 44, 64, 4));
			paint(s, rect(0, 0, 2, 44));
			paint(s, rect(62, 0, 2, 44));
			s.fills = [{ species: 1, rect: rect(2, 28, 60, 16), markers: 3840 }];
			engine.load(s);
			let lastFrame: Awaited<ReturnType<typeof finish>>[number] | undefined;
			for (let tick = 0; tick < 600; tick++) {
				engine.step({ tick, emit: [], edits: [] });
				if (tick % 8 === 7) await yieldGpu();
				const frames = engine.pollSensors();
				if (frames.length) lastFrame = frames[frames.length - 1];
			}
			const before = centroid(engine);
			const f0 = (await finish(engine, gl)).at(-1) ?? lastFrame!;
			const level0 = surface(f0, 64, rect(5, 0, 54, 44));
			let maxLevelChange = 0,
				maxDrift = 0;
			const field = wind();
			for (let tick = 600; tick < 780; tick++) {
				engine.step({ tick, emit: [], edits: [], wind: field });
				if (tick % 8 === 7) await yieldGpu();
				for (const frame of engine.pollSensors()) {
					conserved(frame);
					maxLevelChange = Math.max(
						maxLevelChange,
						Math.abs(surface(frame, 64, rect(5, 0, 54, 44)) - level0)
					);
				}
				if (tick % 30 === 29)
					maxDrift = Math.max(
						maxDrift,
						Math.abs(centroid(engine).x - before.x)
					);
			}
			const after = centroid(engine);
			for (const frame of await finish(engine, gl)) {
				conserved(frame);
				maxLevelChange = Math.max(
					maxLevelChange,
					Math.abs(surface(frame, 64, rect(5, 0, 54, 44)) - level0)
				);
			}
			console.info('Wind pool:', { before, after, maxLevelChange, maxDrift });
			expect(after.n).toBe(before.n);
			expect(maxLevelChange).toBeLessThanOrEqual(2);
			expect(maxDrift).toBeLessThanOrEqual(1.5);
			expect(gl.getError()).toBe(gl.NO_ERROR);
		} finally {
			engine.dispose();
		}
	}, 180_000);

	it('validates wind before mutating a tick; reuploads changed contents only; omission disables drag', () => {
		const { engine, gl } = setup();
		try {
			const s = scene();
			s.gravity = 0;
			s.fills = [{ species: 0, rect: rect(20, 20, 1, 1), markers: 1 }];
			engine.load(s);
			const invalid = [
				{ ...wind(), width: 0 },
				{ ...wind(), width: 97 },
				{ ...wind(), height: 61 },
				{ ...wind(), height: 1.5 },
				{ ...wind(), data: new Float32Array(1) },
				wind(NaN),
				wind(Infinity),
				wind(401),
				wind(300, 300),
			];
			for (const field of invalid)
				expect(() =>
					engine.step({ tick: 0, emit: [], edits: [], wind: field })
				).toThrow();
			const original = gl.texSubImage2D.bind(gl);
			let uploads = 0;
			gl.texSubImage2D = ((...args: Parameters<typeof gl.texSubImage2D>) => {
				if (args[6] === gl.RG) uploads++;
				return original(...args);
			}) as typeof gl.texSubImage2D;
			const field = wind();
			engine.step({ tick: 0, emit: [], edits: [], wind: field });
			expect(uploads).toBe(1);
			const first = engine._debugParticles().a;
			expect(first[0]).toBeGreaterThan(20.05);
			engine.step({ tick: 1, emit: [], edits: [], wind: field });
			expect(uploads).toBe(1);
			field.data[0] = -60;
			engine.step({ tick: 2, emit: [], edits: [], wind: field });
			expect(uploads).toBe(2);
			engine.step({ tick: 3, emit: [], edits: [] });
			expect((engine as unknown as { hasWind: boolean }).hasWind).toBe(false);
			expect(gl.getError()).toBe(gl.NO_ERROR);
			gl.texSubImage2D = original;
		} finally {
			engine.dispose();
		}
	});
});


// Hardware-only (ADR 0114): real-GPU timings, captures and 3600-tick suites; software GL is too slow.
describe.skipIf(softwareGL)('falling-column air coupling', () => {
	it('deflects the real 6.4-marker/tick pour and captures beauty renders', async () => {
		const landings: number[] = [];
		for (const windy of [false, true]) {
			const { engine, gl, canvas } = setup(960, 400);
			try {
				const s = scene(192, 80);
				paint(s, rect(0, 78, 192, 2));
				s.drains = [{ id: 'landing', rect: rect(0, 76, 192, 2) }];
				engine.load(s);
				const field = { width: 1, height: 1, data: new Float32Array([60, 0]) };
				const landed = new Map<number, number>();
				for (let tick = 0; tick < 300; tick++) {
					engine.step({ tick, edits: [], wind: windy ? field : undefined,
						emit: tick < 180 ? [{ species: 0, count: Math.floor((tick + 1) * 6.4) - Math.floor(tick * 6.4), rect: rect(28, 4, 4, 4), velocity: { x: 0, y: 20 } }] : [] });
					if (tick % 8 === 7) await yieldGpu();
					for (const f of engine.pollSensors()) conserved(f);
					const p = engine._debugParticles();
					for (let i = 0; i < p.slots; i++) if (p.b[i * 4 + 1] === 2 && !landed.has(i)) landed.set(i, p.a[i * 4]);
					if (tick === 100) {
						engine.render({ time: tick / 60 });
						const image = document.createElement('canvas'); image.width = canvas.width; image.height = canvas.height;
						const ctx = image.getContext('2d')!;
						ctx.drawImage(canvas, 0, 0);
						const rgba = ctx.getImageData(0, 0, image.width, image.height).data;
						let gaps = 0;
						for (let y = 40; y < 370; y++) {
							let covered = false;
							for (let x = 0; x < image.width; x++) covered ||= rgba[(y * image.width + x) * 4 + 3] > 100;
							if (!covered) gaps++;
						}
						const widths = [45, 200, 360].map((y) => {
							let left = image.width, right = -1;
							for (let x = 0; x < image.width; x++) if (rgba[(y * image.width + x) * 4 + 3] > 100) { left = Math.min(left, x); right = x; }
							return Math.max(0, right - left + 1) / (image.width / s.width);
						});
						console.info('Dense beauty ribbon gaps/widths:', { windy, gaps, widths });
						if (!windy) expect(widths[1]).toBeLessThanOrEqual(5);
						expect(gaps).toBe(0);
						ctx.fillStyle = '#f8f1df'; ctx.fillRect(0, 0, image.width, image.height); ctx.drawImage(canvas, 0, 0);
						await output.writeBenchBase64(windy ? '/tmp/svelte-fluid-liquid/v2/wind-dense-pour.png' : '/tmp/svelte-fluid-liquid/v2/no-wind-dense-pour.png', image.toDataURL('image/png').split(',')[1]);
					}
				}
				for (const f of await finish(engine, gl)) conserved(f);
				expect(landed.size).toBe(1152);
				landings.push([...landed.values()].reduce((a, b) => a + b, 0) / landed.size);
				expect(gl.getError()).toBe(gl.NO_ERROR);
			} finally { engine.dispose(); }
		}
		console.info('Dense pour landings:', { landings, deflection: landings[1] - landings[0] });
		expect(landings[1] - landings[0]).toBeGreaterThanOrEqual(25);
	}, 120_000);

	it('wind does not lift the body of a sloshing dam-break pool', async () => {
		const runs: { y: number; above: number }[] = [];
		for (const windy of [false, true]) {
			const { engine, gl } = setup();
			try {
				const s = scene(64, 48);
				paint(s, rect(0, 44, 64, 4));
				paint(s, rect(0, 0, 2, 44)); paint(s, rect(62, 0, 2, 44));
				s.fills = [{ species: 0, rect: rect(2, 20, 20, 24), markers: 1920 }];
				engine.load(s);
				const field = { width: 1, height: 1, data: new Float32Array([60, 0]) };
				let minY = Infinity, maxAbove = 0;
				for (let tick = 0; tick < 180; tick++) {
					engine.step({ tick, edits: [], emit: [], wind: windy ? field : undefined });
					if (tick % 8 === 7) await yieldGpu();
					for (const f of engine.pollSensors()) conserved(f);
					if (tick % 15 === 14) {
						const p = engine._debugParticles(); let y = 0, above = 0;
						for (let i = 0; i < p.slots; i++) { y += p.a[i * 4 + 1]; if (p.a[i * 4 + 1] < 16) above++; }
						minY = Math.min(minY, y / p.slots); maxAbove = Math.max(maxAbove, above);
					}
				}
				for (const f of await finish(engine, gl)) conserved(f);
				runs.push({ y: minY, above: maxAbove });
				expect(gl.getError()).toBe(gl.NO_ERROR);
			} finally { engine.dispose(); }
		}
		console.info('Wind dam-break body:', runs);
		expect(runs[1].y).toBeGreaterThanOrEqual(runs[0].y - 2);
		expect(runs[1].above).toBeLessThanOrEqual(runs[0].above + 96);
	}, 120_000);
});


it('preserves resting pool and dam-break body rendering; captures before/after', async () => {
	const { engine, gl, canvas } = setup(768, 576);
	const internals = engine as unknown as { programs: Map<string, ReturnType<typeof makeProgram>> };
	const legacyDensity = liquidShaders.DENSITY_VS
		.replace(' + mix(8.0, 3.0, step(2.0, texelFetch(cells, c, 0).a)) * airborne', '')
		.replace('if (airborne > 0.0) radius *= 0.35;', '')
		.replace('streak = vec2(a.z, -a.w) / sceneSize * imageSize / 60.0 * airborne;', 'streak = vec2(0.0);');
	const legacyComposite = liquidShaders.COMPOSITE_FS.replace('edge = max(edge, airborneCoverage);', '');
	function program(vs: string, fs: string) {
		const v = compileShader(gl, gl.VERTEX_SHADER, vs), f = compileShader(gl, gl.FRAGMENT_SHADER, fs);
		try { return makeProgram(gl, v, f); } finally { gl.deleteShader(v); gl.deleteShader(f); }
	}
	const oldDensity = program(legacyDensity, liquidShaders.DENSITY_FS);
	const oldComposite = program(liquidShaders.FULLSCREEN, legacyComposite);
	try {
		for (const kind of ['pool', 'dam-break']) {
			const s = scene(64, 48);
			paint(s, rect(0, 44, 64, 4)); paint(s, rect(0, 0, 2, 44)); paint(s, rect(62, 0, 2, 44));
			s.fills = [{ species: 0, rect: kind === 'pool' ? rect(2, 28, 60, 16) : rect(2, 20, 20, 24), markers: kind === 'pool' ? 3840 : 1920 }];
			engine.load(s);
			for (let tick = 0; tick < (kind === 'pool' ? 600 : 45); tick++) {
				engine.step({ tick, emit: [], edits: [] });
				if (tick % 8 === 7) await yieldGpu(); engine.pollSensors();
			}
			const currentDensity = internals.programs.get('density')!, currentComposite = internals.programs.get('composite')!;
			const pixels: Uint8ClampedArray[] = [];
			for (const version of ['before', 'after']) {
				internals.programs.set('density', version === 'before' ? oldDensity : currentDensity);
				internals.programs.set('composite', version === 'before' ? oldComposite : currentComposite);
				engine.render({ time: 1 });
				const image = document.createElement('canvas'); image.width = canvas.width; image.height = canvas.height;
				const ctx = image.getContext('2d')!; ctx.drawImage(canvas, 0, 0);
				pixels.push(ctx.getImageData(0, 0, image.width, image.height).data);
				ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#f8f1df'; ctx.fillRect(0, 0, image.width, image.height);
				await output.writeBenchBase64(`/tmp/svelte-fluid-liquid/v2/${kind}-${version}.png`, image.toDataURL('image/png').split(',')[1]);
			}
			internals.programs.set('density', currentDensity); internals.programs.set('composite', currentComposite);
			let coreDifference = 0, allDifference = 0;
			for (let y = 12; y < canvas.height - 12; y++) for (let x = 12; x < canvas.width - 12; x++) {
				const at = (y * canvas.width + x) * 4;
				const diff = Math.max(...[0, 1, 2, 3].map((c) => Math.abs(pixels[0][at + c] - pixels[1][at + c])));
				allDifference = Math.max(allDifference, diff);
				if ([-12, 0, 12].every((dy) => [-12, 0, 12].every((dx) => pixels[0][((y + dy) * canvas.width + x + dx) * 4 + 3] > 235))) coreDifference = Math.max(coreDifference, diff);
			}
			console.info('Render body pixel differences:', { kind, coreDifference, allDifference });
			expect(coreDifference).toBeLessThanOrEqual(5);
			if (kind === 'pool') expect(allDifference).toBeLessThanOrEqual(2);
		}
		expect(gl.getError()).toBe(gl.NO_ERROR);
	} finally { gl.deleteProgram(oldDensity.program); gl.deleteProgram(oldComposite.program); engine.dispose(); }
}, 120_000);

// Hardware-only (ADR 0114): real-GPU timings, captures and 3600-tick suites; software GL is too slow.
describe.skipIf(softwareGL)('render-only connected liquid mixing', () => {
	it('mixes layered pools with KM, isolates stone basins and preserves falling gold', async () => {
		const { engine, gl, canvas } = setup(640, 480);
		const baseline = setup(64, 48);
		const internals = engine as unknown as {
			programs: Map<string, ReturnType<typeof makeProgram>>;
		};
		const current = internals.programs.get('composite')!;
		const vertex = compileShader(gl, gl.VERTEX_SHADER, liquidShaders.FULLSCREEN);
		const fragment = compileShader(
			gl,
			gl.FRAGMENT_SHADER,
			liquidShaders.COMPOSITE_FS.replace('weights = mix(weights, mixed.rgb / max(dot(mixed.rgb, vec3(1.0)), 1e-6), mixing);', '')
		);
		const legacy = makeProgram(gl, vertex, fragment);
		gl.deleteShader(vertex);
		gl.deleteShader(fragment);
		const lut = mixtureLut(PALETTE);
		const srgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
		const hue = (rgb: number[]) => {
			const [r, g, b] = rgb,
				hi = Math.max(...rgb),
				lo = Math.min(...rgb),
				d = hi - lo;
			if (d < 1e-6) return 0;
			return ((hi === r ? (g - b) / d : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 + 1) % 1;
		};
		const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
		const expected = (sap: number) => {
			const x = sap * 63,
				left = Math.floor(x),
				f = x - left;
			return hue([0, 1, 2].map((c) => srgb(lut[left * 4 + c] * (1 - f) + lut[Math.min(63, left + 1) * 4 + c] * f)));
		};
		let gridWidth = 64,
			gridHeight = 48;
		function sample(pixels: Uint8ClampedArray, x: number, y: number) {
			const at = (Math.floor((y * canvas.height) / gridHeight) * canvas.width + Math.floor((x * canvas.width) / gridWidth)) * 4;
			expect(pixels[at + 3]).toBeGreaterThan(200);
			return hue(Array.from(pixels.subarray(at, at + 3)));
		}
		try {
			for (const kind of ['mixed-pool', 'divided-basins', 'stream-into-pool', 'single-species', 'two-springs-urn']) {
				const s = scene(64, 48);
				paint(s, rect(0, 44, 64, 4));
				paint(s, rect(0, 0, 2, 44));
				paint(s, rect(62, 0, 2, 44));
				paint(s, rect(18, 0, 2, 44));
				paint(s, rect(44, 0, 2, 44));
				if (kind === 'divided-basins') {
					paint(s, rect(30, 0, 4, 44));
					s.fills = [
						{ species: 0, rect: rect(20, 24, 10, 20), markers: 800 },
						{ species: 1, rect: rect(34, 24, 10, 20), markers: 800 }
					];
				} else if (kind === 'mixed-pool') {
					s.fills = [
						{ species: 0, rect: rect(20, 20, 24, 12), markers: 1152 },
						{ species: 1, rect: rect(20, 32, 24, 12), markers: 1152 }
					];
				} else s.fills = [{ species: 0, rect: rect(20, 32, 24, 12), markers: 1152 }];
				s.sensors = [
					{ id: 'all', rect: rect(0, 0, 64, 48) },
					{ id: 'lower', rect: rect(20, 36, 24, 8) }
				];
				if (kind === 'two-springs-urn') {
					// Reference urn (20,17,6,5) LU, four solver cells per LU.
					s.width = 192;
					s.height = 120;
					s.terrain = new Uint8Array(192 * 120);
					paint(s, rect(76, 68, 4, 24));
					paint(s, rect(104, 68, 4, 24));
					paint(s, rect(76, 88, 32, 4));
					s.fills = [
						{ species: 0, rect: rect(80, 68, 12, 20), markers: 832 },
						{ species: 1, rect: rect(92, 68, 12, 20), markers: 832 }
					];
					s.sensors = [{ id: 'green-urn', rect: rect(80, 68, 24, 20) }];
				}
				gridWidth = s.width;
				gridHeight = s.height;
				engine.load(s);
				baseline.engine.load(s);
				for (let tick = 0; tick < 120; tick++) {
					const input = {
						tick,
						edits: [],
						emit:
							kind === 'stream-into-pool' && tick >= 60
								? [
										{
											species: 1 as const,
											count: 6,
											rect: rect(30, 2, 4, 4),
											velocity: { x: 0, y: 20 }
										}
								  ]
								: []
					};
					engine.step(input);
					baseline.engine.step(input);
					engine.render({ time: tick / 60 });
					if (tick === 118) {
						await finish(engine, gl);
						await finish(baseline.engine, baseline.gl);
					} else if (tick % 8 === 7 && tick !== 119) {
						await yieldGpu();
						engine.pollSensors();
						baseline.engine.pollSensors();
					}
				}
				const frames = await finish(engine, gl),
					reference = await finish(baseline.engine, baseline.gl);
				const latest = frames.at(-1)!,
					original = reference.at(-1)!;
				expect(latest.tick).toBe(119);
				expect(original.tick).toBe(119);
				expect(latest.sensors).toEqual(original.sensors);
				expect(latest.alive).toEqual(original.alive);
				conserved(latest);
				const particles = engine._debugParticles(),
					untouched = baseline.engine._debugParticles();
				expect(particles.a.subarray(0, particles.slots * 4)).toEqual(untouched.a.subarray(0, untouched.slots * 4));
				expect(particles.b.subarray(0, particles.slots * 4)).toEqual(untouched.b.subarray(0, untouched.slots * 4));
				const images: Uint8ClampedArray[] = [];
				for (const version of ['before', 'after']) {
					internals.programs.set('composite', version === 'before' ? legacy : current);
					engine.render({ time: 2 });
					const image = document.createElement('canvas');
					image.width = canvas.width;
					image.height = canvas.height;
					const ctx = image.getContext('2d')!;
					ctx.drawImage(canvas, 0, 0);
					images.push(ctx.getImageData(0, 0, image.width, image.height).data);
					ctx.globalCompositeOperation = 'destination-over';
					ctx.fillStyle = '#0f2a2e';
					ctx.fillRect(0, 0, image.width, image.height);
					await output.writeBenchBase64(`/tmp/svelte-fluid-liquid/mix/${kind}-${version}.png`, image.toDataURL('image/png').split(',')[1]);
				}
				internals.programs.set('composite', current);
				if (kind === 'stream-into-pool') {
					engine.resize(282, 211);
					engine.render({ time: 2 });
					const scaleImage = document.createElement('canvas');
					scaleImage.width = 282;
					scaleImage.height = 211;
					const ctx = scaleImage.getContext('2d')!;
					ctx.fillStyle = '#0f2a2e';
					ctx.fillRect(0, 0, 282, 211);
					ctx.drawImage(canvas, 0, 0);
					await output.writeBenchBase64('/tmp/svelte-fluid-liquid/mix/stream-reference-scale-after.png', scaleImage.toDataURL('image/png').split(',')[1]);
					engine.resize(640, 480);
				}
				const after = images[1];
				if (kind === 'mixed-pool') {
					const hues = [
						rect(24, 20, 1, 1),
						rect(39, 20, 1, 1),
						rect(24, 25, 1, 1),
						rect(39, 25, 1, 1),
						rect(24, 39, 1, 1),
						rect(39, 39, 1, 1)
					].map(({ x, y }) => sample(after, x, y));
					console.info('Layered pool KM hues:', {
						expected: expected(0.5),
						hues
					});
					for (const h of hues) expect(hueDistance(h, expected(0.5))).toBeLessThan(0.045);
				} else if (kind === 'divided-basins') {
					for (const y of [29, 38]) {
						expect(hueDistance(sample(after, 28, y), expected(0))).toBeLessThan(0.025);
						expect(hueDistance(sample(after, 36, y), expected(1))).toBeLessThan(0.025);
					}
				} else if (kind === 'stream-into-pool') {
					for (const y of [10, 18, 24]) expect(hueDistance(sample(after, 32, y), expected(1))).toBeLessThan(0.025);
				} else if (kind === 'two-springs-urn') {
					for (const x of [84, 100]) for (const y of [76, 84]) expect(hueDistance(sample(after, x, y), expected(0.5))).toBeLessThan(0.045);
				} else {
					let difference = 0;
					for (let i = 0; i < after.length; i++) difference = Math.max(difference, Math.abs(after[i] - images[0][i]));
					console.info('Single-species mixing pixel difference:', difference);
					expect(difference).toBeLessThanOrEqual(2);
				}
				expect(gl.getError()).toBe(gl.NO_ERROR);
				expect(baseline.gl.getError()).toBe(baseline.gl.NO_ERROR);
			}
		} finally {
			internals.programs.set('composite', current);
			gl.deleteProgram(legacy.program);
			engine.dispose();
			baseline.engine.dispose();
		}
	}, 120_000);
});
