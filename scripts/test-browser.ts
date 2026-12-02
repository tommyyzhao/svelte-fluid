#!/usr/bin/env bun
/**
 * Resource-aware parallel browser test runner for svelte-fluid.
 *
 * Schedules browser test files into non-contending lanes on hardware GPU:
 *  - `liquid` lane (1 serial worker): experimental FLIP 3600-tick GPU soak files
 *    never compete against each other on the GPU (prevents retrograde scaling
 *    and PBO sensor-fence starvation).
 *  - `gpu` lane (1 worker by default): heavy sustained FluidEngine GPU compute
 *    files (`flow-disturbance`, `shared-context`, `contrast`, `viscosity-mask`,
 *    `flow-outlet-relax`). Together with `liquid`, at most 2 heavy GPU processes
 *    ever saturate the GPU concurrently, preserving 60Hz rAF cadence.
 *  - `raf` lane (3 workers by default): wall-clock rAF/timer-bound tests and
 *    lightweight files (<5% GPU), with live-clock wake-parity ordered last.
 *
 * Uses a locally installed hardware Chrome binary when available (or set
 * `VITEST_CHROME_PATH` explicitly), isolates Vite cache dirs + browser API ports
 * per worker, balances via LPT timings cached in `.svelte-kit/browser-timings.json`,
 * and guards against Node 26 + Vite 7 esbuild teardown hangs after the JSON report flushes.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const TIMINGS_PATH = join(ROOT, '.svelte-kit', 'browser-timings.json');
const CHROME_CANDIDATES: Record<string, string[]> = {
	darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
	linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
};
// Grace window after Vitest flushes its complete JSON report before reaping a
// lingering esbuild --service child handle (Node 26 + Vite 7 teardown hang).
const TEARDOWN_GRACE_MS = 3_000;

const LIQUID_PREFIX = 'src/lib/engine/liquid/';

const HEAVY_GPU_FILES = new Set([
	'src/lib/engine/__benches__/flow-disturbance.browser.test.ts',
	'src/lib/engine/__benches__/shared-context.browser.test.ts',
	'src/lib/engine/__benches__/contrast.browser.test.ts'
]);

// Wall-clock rAF-sensitive files scheduled last in their worker so they run
// after the heaviest initial GPU soak passes complete.
const RUN_LAST_FILES = new Set([
	'src/lib/engine/__benches__/idle-live.browser.test.ts'
]);

// Approximate low-contention seed weights (ms) for cold LPT scheduling.
const SEED_WEIGHTS_MS: Record<string, number> = {
	'src/lib/engine/liquid/liquid-soak.browser.test.ts': 51_700,
	'src/lib/engine/__benches__/flow-disturbance.browser.test.ts': 48_300,
	'src/lib/engine/liquid/liquid.browser.test.ts': 42_900,
	'src/lib/engine/__benches__/ink-paper.browser.test.ts': 36_000,
	'src/lib/engine/__benches__/idle.browser.test.ts': 35_300,
	'src/lib/engine/__benches__/pigment.browser.test.ts': 34_300,
	'src/lib/engine/__benches__/idle-inert.browser.test.ts': 34_200,
	'src/lib/engine/__benches__/contrast.browser.test.ts': 32_000,
	'src/lib/engine/__benches__/idle-fallback.browser.test.ts': 31_200,
	'src/lib/engine/__benches__/idle-live.browser.test.ts': 29_700,
	'src/lib/engine/liquid/liquid-coupling.browser.test.ts': 29_300,
	'src/lib/engine/__benches__/shared-context.browser.test.ts': 24_600,
	'src/lib/engine/__benches__/caustics.browser.test.ts': 16_800,
	'src/lib/engine/__benches__/viscosity-mask.browser.test.ts': 15_800,
	'src/lib/engine/__benches__/flow-outlet-relax.browser.test.ts': 11_100,
	'src/lib/engine/__benches__/presentation-cap.browser.test.ts': 10_500,
	'src/lib/engine/__benches__/surface.browser.test.ts': 9_600,
	'src/lib/engine/__benches__/enamel.browser.test.ts': 8_900,
	'src/lib/engine/__benches__/lighting.browser.test.ts': 7_700,
	'src/lib/engine/__benches__/thermal.browser.test.ts': 7_500,
	'src/lib/engine/__benches__/flow-tracers.browser.test.ts': 6_300,
	'src/lib/engine/__benches__/toggle.browser.test.ts': 4_700,
	'src/lib/engine/__benches__/gl-host.browser.test.ts': 4_400,
	'src/lib/engine/__benches__/dropzone.browser.test.ts': 3_600,
	'src/lib/engine/__benches__/thermal-wall.browser.test.ts': 3_600,
	'src/lib/engine/__benches__/grid-scale.browser.test.ts': 3_100
};

interface CliOptions {
	workers?: number;
	noSync: boolean;
	filters: string[];
}

function parseArgs(argv: string[]): CliOptions {
	let workers: number | undefined;
	let noSync = false;
	const filters: string[] = [];
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--no-sync') {
			noSync = true;
		} else if (arg.startsWith('--workers=')) {
			workers = Number(arg.slice('--workers='.length));
		} else if (arg === '--workers' || arg === '-w') {
			workers = Number(argv[++i]);
		} else if (arg === '--help' || arg === '-h') {
			console.log('Usage: bun scripts/test-browser.ts [--workers=N] [--no-sync] [file-filters...]');
			process.exit(0);
		} else if (!arg.startsWith('-')) {
			filters.push(arg);
		}
	}
	if (workers !== undefined && (!Number.isInteger(workers) || workers < 1)) {
		throw new Error(`Invalid --workers value: ${workers}`);
	}
	return { workers, noSync, filters };
}

function resolveChromePath(): string | undefined {
	const browser = process.env.VITEST_BROWSER_NAME ?? 'chromium';
	if (browser !== 'chromium') return undefined;
	if ('VITEST_CHROME_PATH' in process.env) {
		return process.env.VITEST_CHROME_PATH || undefined;
	}
	if (!process.env.CI) {
		for (const candidate of CHROME_CANDIDATES[process.platform] ?? []) {
			if (existsSync(candidate)) return candidate;
		}
	}
	return undefined;
}

async function discoverFiles(filters: string[]): Promise<string[]> {
	process.env.VITEST_BROWSER = '1';
	const mod = (await import('../vitest.config.ts')).default as {
		test?: { projects?: Array<{ test?: { name?: string; exclude?: string[] } }> };
	};
	const browserProject = mod.test?.projects?.find((p) => p.test?.name === 'browser');
	const excludes = browserProject?.test?.exclude ?? [];
	const excludeGlobs = excludes.map((pattern) => new Bun.Glob(pattern));

	const files: string[] = [];
	for await (const match of new Bun.Glob('src/**/*.browser.test.ts').scan({ cwd: ROOT })) {
		const rel = match.replaceAll('\\', '/');
		if (excludeGlobs.some((g) => g.match(rel))) continue;
		if (filters.length && !filters.some((f) => rel.includes(f))) continue;
		files.push(rel);
	}
	return files.sort();
}

function loadTimings(): Record<string, number> {
	try {
		if (existsSync(TIMINGS_PATH)) {
			return JSON.parse(readFileSync(TIMINGS_PATH, 'utf8')) as Record<string, number>;
		}
	} catch {
		// Ignore corrupt cache and rebuild from seed weights.
	}
	return {};
}

function saveTimings(timings: Record<string, number>): void {
	mkdirSync(join(ROOT, '.svelte-kit'), { recursive: true });
	writeFileSync(TIMINGS_PATH, JSON.stringify(timings, null, 2) + '\n');
}

type Lane = 'liquid' | 'gpu' | 'raf';

interface WorkerBucket {
	lane: Lane;
	files: string[];
}

function lptPack(files: string[], count: number, timings: Record<string, number>, lane: Lane): WorkerBucket[] {
	const actualCount = Math.min(count, files.length);
	if (actualCount <= 0) return [];
	const buckets: Array<{ files: string[]; load: number }> = Array.from({ length: actualCount }, () => ({
		files: [],
		load: 0
	}));
	const ranked = files
		.map((file) => ({
			file,
			est: timings[file] ?? SEED_WEIGHTS_MS[file] ?? 1_500
		}))
		.sort((a, b) => b.est - a.est || a.file.localeCompare(b.file));

	for (const item of ranked) {
		buckets.sort((a, b) => a.load - b.load);
		buckets[0].files.push(item.file);
		buckets[0].load += item.est;
	}
	return buckets
		.filter((b) => b.files.length > 0)
		.map((b) => {
			const ordered = [...b.files];
			// Push live-clock parity tests to the tail of their bucket so they execute
			// after the heaviest initial GPU soak passes complete.
			ordered.sort((a, c) => Number(RUN_LAST_FILES.has(a)) - Number(RUN_LAST_FILES.has(c)));
			return { lane, files: ordered };
		});
}

function packLanes(files: string[], totalWorkers: number, timings: Record<string, number>): WorkerBucket[] {
	const liquidFiles = files.filter((f) => f.startsWith(LIQUID_PREFIX));
	const gpuFiles = files.filter((f) => HEAVY_GPU_FILES.has(f));
	const lightFiles = files.filter((f) => !f.startsWith(LIQUID_PREFIX) && !HEAVY_GPU_FILES.has(f));

	if (totalWorkers === 1) {
		return lptPack(files, 1, timings, 'gpu');
	}

	const buckets: WorkerBucket[] = [];
	let remaining = totalWorkers;

	// Keep all experimental FLIP liquid suites serial on 1 dedicated worker so
	// they never fight each other over Metal or starve PBO readback fences.
	if (liquidFiles.length > 0 && remaining > 0) {
		buckets.push(...lptPack(liquidFiles, 1, timings, 'liquid'));
		remaining -= 1;
	}

	// Cap heavy FluidEngine GPU compute to 1 worker when running alongside liquid
	// (2 total heavy GPU processes max -> zero retrograde scaling or rAF jitter).
	if (gpuFiles.length > 0 && remaining > 0) {
		const gpuWorkers = lightFiles.length > 0 ? Math.min(1, gpuFiles.length, remaining) : Math.min(2, gpuFiles.length, remaining);
		buckets.push(...lptPack(gpuFiles, gpuWorkers, timings, 'gpu'));
		remaining -= gpuWorkers;
	}

	if (lightFiles.length > 0) {
		const lightWorkers = Math.max(1, remaining);
		buckets.push(...lptPack(lightFiles, lightWorkers, timings, 'raf'));
	}

	return buckets;
}

interface VitestAssertion {
	fullName: string;
	status: string;
	duration?: number;
	failureMessages?: string[];
}

interface VitestSuite {
	name: string;
	status: string;
	startTime: number;
	endTime: number;
	message?: string;
	assertionResults: VitestAssertion[];
}

interface VitestJsonReport {
	success: boolean;
	numTotalTestSuites: number;
	numPassedTestSuites: number;
	numFailedTestSuites: number;
	numTotalTests: number;
	numPassedTests: number;
	numFailedTests: number;
	numPendingTests: number;
	testResults: VitestSuite[];
}

function tryReadReport(outputFile: string, expectedFiles: number): VitestJsonReport | null {
	if (!existsSync(outputFile)) return null;
	try {
		const report = JSON.parse(readFileSync(outputFile, 'utf8')) as VitestJsonReport;
		if (Array.isArray(report.testResults) && report.testResults.length >= expectedFiles) {
			return report;
		}
	} catch {
		// File may still be flushing.
	}
	return null;
}

async function drainStream(
	stream: ReadableStream<Uint8Array>,
	onChunk?: (text: string) => void
): Promise<string> {
	const reader = stream.getReader();
	const decoder = new TextDecoder();
	let out = '';
	try {
		while (true) {
			const { value, done } = await reader.read();
			if (done) break;
			const chunk = decoder.decode(value, { stream: true });
			out += chunk;
			onChunk?.(chunk);
		}
		out += decoder.decode();
	} catch {
		// Stream may abort when reaping a teardown-hung worker.
	}
	return out;
}

async function runWorker(
	index: number,
	bucket: WorkerBucket,
	chromePath: string | undefined,
	reportDir: string
): Promise<{
	index: number;
	lane: Lane;
	exitCode: number;
	wallMs: number;
	report: VitestJsonReport | null;
	stderr: string;
	stdout: string;
}> {
	const outputFile = join(reportDir, `worker-${index}.json`);
	const port = 63415 + index * 2;
	const cacheDir = `.svelte-kit/vitest-cache-w${index}`;
	const env: Record<string, string | undefined> = {
		...process.env,
		VITEST_BROWSER: '1',
		VITEST_BROWSER_PORT: String(port),
		VITEST_CACHE_DIR: cacheDir
	};
	if (chromePath) env.VITEST_CHROME_PATH = chromePath;

	const start = performance.now();
	const proc = Bun.spawn(
		[
			'bunx',
			'vitest',
			'run',
			'--project',
			'browser',
			'--reporter=json',
			`--outputFile=${outputFile}`,
			...bucket.files
		],
		{
			cwd: ROOT,
			env,
			stdout: 'pipe',
			stderr: 'pipe'
		}
	);

	let reapedAfterReport = false;
	let graceTimer: ReturnType<typeof setTimeout> | null = null;
	let stdoutBuf = '';
	const reportMarker = `JSON report written to ${outputFile}`;

	const scheduleReapIfHung = () => {
		if (graceTimer) return;
		graceTimer = setTimeout(() => {
			if (tryReadReport(outputFile, bucket.files.length)) {
				reapedAfterReport = true;
				try {
					proc.kill('SIGTERM');
				} catch {
					// Already exited.
				}
				setTimeout(() => {
					try {
						proc.kill('SIGKILL');
					} catch {
						// Already exited.
					}
				}, 1_000).unref();
			}
		}, TEARDOWN_GRACE_MS);
		graceTimer.unref();
	};

	const stdoutPromise = drainStream(proc.stdout, (chunk) => {
		stdoutBuf += chunk;
		if (stdoutBuf.includes(reportMarker)) {
			scheduleReapIfHung();
		}
	});
	const stderrPromise = drainStream(proc.stderr);

	const rawExitCode = await proc.exited;
	if (graceTimer) clearTimeout(graceTimer);
	const wallMs = performance.now() - start;
	const [stdout, stderr] = await Promise.all([stdoutPromise, stderrPromise]);

	let report: VitestJsonReport | null = null;
	if (existsSync(outputFile)) {
		try {
			report = JSON.parse(readFileSync(outputFile, 'utf8')) as VitestJsonReport;
		} catch {
			report = null;
		}
	}

	let exitCode = rawExitCode;
	if (
		reapedAfterReport &&
		report &&
		report.success &&
		report.numFailedTests === 0 &&
		report.numFailedTestSuites === 0 &&
		report.testResults.length === bucket.files.length
	) {
		exitCode = 0;
	}

	return { index, lane: bucket.lane, exitCode, wallMs, report, stderr, stdout };
}

async function main() {
	const opts = parseArgs(process.argv.slice(2));
	const chromePath = resolveChromePath();
	const browser = process.env.VITEST_BROWSER_NAME ?? 'chromium';
	const files = await discoverFiles(opts.filters);
	if (files.length === 0) {
		console.error('No browser test files matched.');
		process.exit(1);
	}

	const cpuCount = cpus().length;
	const envWorkers = process.env.BROWSER_WORKERS ? Number(process.env.BROWSER_WORKERS) : undefined;
	// 5 workers (1 liquid + 1 gpu + 3 raf/light) caps concurrent heavy GPU compute
	// to 2 processes while overlapping all wall-clock rAF tests cleanly.
	const defaultWorkers = chromePath
		? Math.min(5, Math.max(2, cpuCount - 2))
		: Math.min(4, Math.max(1, cpuCount));
	const workerCount = Math.min(files.length, opts.workers ?? envWorkers ?? defaultWorkers);

	if (!opts.noSync) {
		const sync = Bun.spawnSync(['bunx', 'svelte-kit', 'sync'], {
			cwd: ROOT,
			stdio: ['inherit', 'inherit', 'inherit']
		});
		if (sync.exitCode !== 0) process.exit(sync.exitCode ?? 1);
	}

	const timings = loadTimings();
	const buckets = packLanes(files, workerCount, timings);
	const laneSummary = (['liquid', 'gpu', 'raf'] as const)
		.map((l) => {
			const n = buckets.filter((b) => b.lane === l).length;
			return n ? `${n} ${l}` : null;
		})
		.filter(Boolean)
		.join(' + ');
	const modeLabel = chromePath ? `hardware Chrome (${browser})` : `Playwright ${browser}`;
	console.log(`Browser suite: ${files.length} files across ${buckets.length} workers (${laneSummary}, ${modeLabel})`);

	const reportDir = mkdtempSync(join(tmpdir(), 'svelte-fluid-browser-'));
	const t0 = performance.now();
	try {
		const results = await Promise.all(
			buckets.map((bucket, idx) =>
				runWorker(idx, bucket, chromePath, reportDir).then((res) => {
					const passed = res.report?.numPassedTests ?? 0;
					const failed = res.report?.numFailedTests ?? 0;
					const skipped = res.report?.numPendingTests ?? 0;
					const status = res.exitCode === 0 ? 'PASS' : 'FAIL';
					console.log(
						`  [${res.lane}${idx + 1}/${buckets.length}] ${status} ${(res.wallMs / 1000).toFixed(1)}s — ${bucket.files.length} files (${passed} passed, ${skipped} skipped${failed ? `, ${failed} failed` : ''})`
					);
					return res;
				})
			)
		);

		const totalWallMs = performance.now() - t0;
		let totalPassed = 0;
		let totalFailed = 0;
		let totalSkipped = 0;
		let filesPassed = 0;
		let filesSkipped = 0;
		let filesFailed = 0;
		const measuredFiles: Array<{ rel: string; ms: number }> = [];
		const failures: Array<{ file: string; detail: string }> = [];
		let anyFailed = false;

		for (const res of results) {
			if (res.exitCode !== 0) anyFailed = true;
			if (!res.report) {
				anyFailed = true;
				failures.push({
					file: `${res.lane}-${res.index + 1}`,
					detail: (res.stderr || res.stdout || `exited with code ${res.exitCode}`).trim()
				});
				continue;
			}
			totalPassed += res.report.numPassedTests;
			totalFailed += res.report.numFailedTests;
			totalSkipped += res.report.numPendingTests;

			for (const suite of res.report.testResults) {
				const rel = relative(ROOT, suite.name).replaceAll('\\', '/');
				const durMs = Math.max(0, Math.round(suite.endTime - suite.startTime));
				measuredFiles.push({ rel, ms: durMs });
				if (suite.status === 'passed') {
					const hasRun = suite.assertionResults.some((a) => a.status === 'passed');
					if (hasRun) filesPassed++;
					else filesSkipped++;
					if (durMs > 0) {
						timings[rel] = timings[rel] ? Math.round(timings[rel] * 0.4 + durMs * 0.6) : durMs;
					}
				} else {
					filesFailed++;
					anyFailed = true;
					const failedAssertions = suite.assertionResults.filter((a) => a.status === 'failed');
					if (failedAssertions.length) {
						for (const a of failedAssertions) {
							failures.push({
								file: `${rel} > ${a.fullName}`,
								detail: (a.failureMessages ?? []).join('\n').trim()
							});
						}
					} else {
						failures.push({
							file: rel,
							detail: (suite.message || res.stderr || 'suite failed').trim()
						});
					}
				}
			}
		}

		if (!anyFailed && opts.filters.length === 0) {
			saveTimings(timings);
		}

		const slowest = measuredFiles.sort((a, b) => b.ms - a.ms).slice(0, 5);
		console.log(
			`\nBrowser result: ${filesPassed} passed, ${filesSkipped} skipped, ${filesFailed} failed (${files.length} files) | ${totalPassed} passed, ${totalSkipped} skipped, ${totalFailed} failed | ${(totalWallMs / 1000).toFixed(1)}s wall`
		);
		if (slowest.length) {
			console.log(
				'Slowest files: ' + slowest.map((s) => `${s.rel.split('/').pop()} (${(s.ms / 1000).toFixed(1)}s)`).join(', ')
			);
		}

		if (failures.length) {
			console.error('\n--- FAILURES ---');
			for (const f of failures) {
				console.error(`\nFAIL ${f.file}\n${f.detail}`);
			}
		}

		if (anyFailed) process.exit(1);
	} finally {
		rmSync(reportDir, { recursive: true, force: true });
	}
}

await main();
