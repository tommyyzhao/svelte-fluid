#!/usr/bin/env bun
/**
 * Unified local & CI verification runner for svelte-fluid.
 *
 * - `--fast` runs svelte-kit sync once, then executes unit tests, svelte-check,
 *   static site build, and library packaging/publint/declarations in parallel.
 * - Default (full) runs `--fast` fail-fast, then runs the duration-balanced
 *   parallel hardware-Chrome WebGL2 browser suite locally.
 * - On a clean git worktree, full verification records a local stamp in
 *   `.git/local-verify-stamp.json`; pass `--report` to also publish a GitHub
 *   commit status (`local/webgl2-browser`) for HEAD via `gh`.
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');

interface VerifyOptions {
	fast: boolean;
	browserOnly: boolean;
	report: boolean;
	workers?: number;
	browserFilters: string[];
}

function parseArgs(argv: string[]): VerifyOptions {
	let fast = false;
	let browserOnly = false;
	let report = false;
	let workers: number | undefined;
	const browserFilters: string[] = [];

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--fast') fast = true;
		else if (arg === '--browser-only') browserOnly = true;
		else if (arg === '--report') report = true;
		else if (arg.startsWith('--workers=')) workers = Number(arg.slice('--workers='.length));
		else if (arg === '--workers' || arg === '-w') workers = Number(argv[++i]);
		else if (arg === '--help' || arg === '-h') {
			console.log('Usage: bun scripts/verify.ts [--fast] [--browser-only] [--report] [--workers=N] [browser-filters...]');
			process.exit(0);
		} else if (!arg.startsWith('-')) {
			browserFilters.push(arg);
		}
	}
	return { fast, browserOnly, report, workers, browserFilters };
}

interface StepResult {
	name: string;
	exitCode: number;
	wallMs: number;
	output: string;
}

async function runStep(name: string, cmd: string[]): Promise<StepResult> {
	const start = performance.now();
	const proc = Bun.spawn(cmd, {
		cwd: ROOT,
		env: process.env,
		stdout: 'pipe',
		stderr: 'pipe'
	});
	const [stdout, stderr, exitCode] = await Promise.all([
		new Response(proc.stdout).text(),
		new Response(proc.stderr).text(),
		proc.exited
	]);
	const wallMs = performance.now() - start;
	const output = [stdout.trim(), stderr.trim()].filter(Boolean).join('\n');
	return { name, exitCode, wallMs, output };
}

async function runFastChecks(): Promise<number> {
	const t0 = performance.now();
	const sync = await runStep('sync', ['bunx', 'svelte-kit', 'sync']);
	if (sync.exitCode !== 0) {
		console.error(`FAIL sync (${(sync.wallMs / 1000).toFixed(1)}s)\n${sync.output}`);
		return sync.exitCode;
	}

	const tasks: Array<Promise<StepResult>> = [
		runStep('test (node)', ['bunx', 'vitest', 'run']),
		runStep('check (svelte-check)', ['bunx', 'svelte-check', '--tsconfig', './tsconfig.json']),
		runStep('browser-config', ['bun', 'scripts/check-browser-config.ts']),
		runStep('build:site', ['bunx', 'vite', 'build']),
		(async (): Promise<StepResult> => {
			const start = performance.now();
			const pkg = await runStep('svelte-package', ['bunx', 'svelte-package']);
			if (pkg.exitCode !== 0) return { name: 'prepack', exitCode: pkg.exitCode, wallMs: performance.now() - start, output: pkg.output };
			const [lint, decls] = await Promise.all([
				runStep('publint', ['bunx', 'publint']),
				runStep('declarations', ['node', 'scripts/check-public-declarations.mjs'])
			]);
			const combined = [lint.output, decls.output].filter(Boolean).join('\n');
			const exitCode = lint.exitCode || decls.exitCode;
			return { name: 'prepack (package + publint + decls)', exitCode, wallMs: performance.now() - start, output: combined };
		})()
	];

	const results = await Promise.all(
		tasks.map((p) =>
			p.then((res) => {
				const tag = res.exitCode === 0 ? 'PASS' : 'FAIL';
				console.log(`  ${tag} ${res.name} (${(res.wallMs / 1000).toFixed(1)}s)`);
				return res;
			})
		)
	);

	const failed = results.filter((r) => r.exitCode !== 0);
	if (failed.length) {
		for (const f of failed) {
			console.error(`\n--- FAIL ${f.name} ---\n${f.output}`);
		}
		return 1;
	}
	console.log(`Fast checks passed in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
	return 0;
}

function git(args: string[]): string | null {
	const res = Bun.spawnSync(['git', ...args], { cwd: ROOT, stdout: 'pipe', stderr: 'pipe' });
	if (res.exitCode !== 0) return null;
	return new TextDecoder().decode(res.stdout).trim();
}

function recordLocalStamp(wallSec: number): { sha: string; dirty: boolean } | null {
	const sha = git(['rev-parse', 'HEAD']);
	const gitDir = git(['rev-parse', '--git-dir']);
	if (!sha || !gitDir) return null;
	const status = git(['status', '--porcelain']);
	const dirty = Boolean(status);
	if (!dirty) {
		const stampPath = join(resolve(ROOT, gitDir), 'local-verify-stamp.json');
		writeFileSync(
			stampPath,
			JSON.stringify(
				{
					sha,
					verifiedAt: new Date().toISOString(),
					wallSeconds: Number(wallSec.toFixed(1)),
					platform: `${process.platform}/${process.arch}`
				},
				null,
				2
			) + '\n'
		);
	}
	return { sha, dirty };
}

function reportGitHubStatus(sha: string, wallSec: number): void {
	const remote = git(['remote', 'get-url', 'origin']);
	const match = remote?.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/);
	if (!match) {
		console.warn('Skipping --report: could not infer GitHub repository from origin remote.');
		return;
	}
	const repo = match[1];
	const desc = `Verified locally (${process.platform}/${process.arch} hardware Chrome) in ${wallSec.toFixed(1)}s`;
	const res = Bun.spawnSync(
		[
			'gh',
			'api',
			`repos/${repo}/statuses/${sha}`,
			'-f',
			'state=success',
			'-f',
			'context=local/webgl2-browser',
			'-f',
			`description=${desc}`
		],
		{ cwd: ROOT, stdout: 'pipe', stderr: 'pipe' }
	);
	if (res.exitCode === 0) {
		console.log(`Reported GitHub commit status local/webgl2-browser -> success for ${sha.slice(0, 7)}`);
	} else {
		const err = new TextDecoder().decode(res.stderr).trim();
		console.warn(`Could not publish GitHub commit status for ${sha.slice(0, 7)} (push commit first?): ${err}`);
	}
}

async function main() {
	const opts = parseArgs(process.argv.slice(2));
	const totalStart = performance.now();

	if (!opts.browserOnly) {
		console.log('Running fast checks in parallel...');
		const fastCode = await runFastChecks();
		if (fastCode !== 0) process.exit(fastCode);
	}

	if (!opts.fast) {
		console.log('');
		const browserArgs = ['bun', 'scripts/test-browser.ts'];
		if (!opts.browserOnly) browserArgs.push('--no-sync');
		if (opts.workers) browserArgs.push(`--workers=${opts.workers}`);
		browserArgs.push(...opts.browserFilters);

		const proc = Bun.spawn(browserArgs, { cwd: ROOT, env: process.env, stdio: ['inherit', 'inherit', 'inherit'] });
		const exitCode = await proc.exited;
		if (exitCode !== 0) process.exit(exitCode);
	}

	const totalSec = (performance.now() - totalStart) / 1000;
	console.log(`\nTotal verification time: ${totalSec.toFixed(1)}s`);

	if (!opts.fast && opts.browserFilters.length === 0) {
		const stamp = recordLocalStamp(totalSec);
		if (stamp && !stamp.dirty) {
			console.log(`Certified clean commit ${stamp.sha.slice(0, 7)} in .git/local-verify-stamp.json`);
			if (opts.report) {
				reportGitHubStatus(stamp.sha, totalSec);
			}
		} else if (opts.report) {
			console.warn('Skipping --report: working tree has uncommitted changes.');
		}
	}
}

await main();
