#!/usr/bin/env bun
/**
 * Local zero-GitHub-Actions static site deployer for svelte-fluid.
 *
 * Builds the SvelteKit static site (`build/`) with BASE_PATH='', ensures
 * `.nojekyll` and `CNAME` are present, and publishes the output directory
 * directly to the `gh-pages` branch using an isolated temporary git repo
 * (never mutates the current working tree, index, or `main` branch).
 *
 * Usage:
 *   bun scripts/deploy-site.ts              # build + push to origin/gh-pages
 *   bun scripts/deploy-site.ts --skip-build # push existing build/ to origin/gh-pages
 *   bun scripts/deploy-site.ts --dry-run    # build + validate only, do not push
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const BUILD_DIR = join(ROOT, 'build');
const BRANCH = process.env.DEPLOY_BRANCH || 'gh-pages';
const REMOTE = process.env.DEPLOY_REMOTE || 'origin';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const skipBuild = args.has('--skip-build');

function run(cmd: string[], opts: { cwd?: string; env?: Record<string, string | undefined>; quiet?: boolean } = {}): string {
	const proc = Bun.spawnSync(cmd, {
		cwd: opts.cwd ?? ROOT,
		env: { ...process.env, ...opts.env },
		stdout: opts.quiet ? 'pipe' : 'inherit',
		stderr: opts.quiet ? 'pipe' : 'inherit'
	});
	if (proc.exitCode !== 0) {
		const err = opts.quiet ? new TextDecoder().decode(proc.stderr).trim() : '';
		throw new Error(`Command failed (${proc.exitCode}): ${cmd.join(' ')}${err ? `\n${err}` : ''}`);
	}
	return opts.quiet ? new TextDecoder().decode(proc.stdout).trim() : '';
}

const t0 = performance.now();

if (!skipBuild) {
	console.log('Building static site (BASE_PATH="")...');
	run(['bun', 'run', 'build:site'], { env: { BASE_PATH: '' } });
}

if (!existsSync(join(BUILD_DIR, 'index.html'))) {
	throw new Error(`Missing ${join(BUILD_DIR, 'index.html')} — run build:site first.`);
}

// Ensure GitHub Pages serves underscore-prefixed SvelteKit `_app/` assets and preserves custom domain.
writeFileSync(join(BUILD_DIR, '.nojekyll'), '');
const staticCname = join(ROOT, 'static', 'CNAME');
const buildCname = join(BUILD_DIR, 'CNAME');
if (existsSync(staticCname) && !existsSync(buildCname)) {
	writeFileSync(buildCname, readFileSync(staticCname));
}

const headSha = run(['git', 'rev-parse', '--short', 'HEAD'], { quiet: true });
const remoteUrl = run(['git', 'remote', 'get-url', REMOTE], { quiet: true });

if (dryRun) {
	console.log(`Dry run OK: build/ verified for ${headSha} -> ${remoteUrl} (${BRANCH})`);
	process.exit(0);
}

// Publish from an isolated temporary git directory pointing its work-tree at `build/`.
const tmpGitDir = mkdtempSync(join(tmpdir(), 'svelte-fluid-gh-pages-'));
try {
	const git = (gitArgs: string[], quiet = true) =>
		run(['git', `--git-dir=${tmpGitDir}`, `--work-tree=${BUILD_DIR}`, ...gitArgs], { quiet });

	git(['init', '-q', '-b', BRANCH]);
	git(['add', '-A']);
	const authorName = run(['git', 'config', 'user.name'], { quiet: true }) || 'svelte-fluid';
	const authorEmail = run(['git', 'config', 'user.email'], { quiet: true }) || 'noreply@svelte-fluid.dev';
	git([
		'-c',
		`user.name=${authorName}`,
		'-c',
		`user.email=${authorEmail}`,
		'commit',
		'-q',
		'-m',
		`deploy: site from ${headSha}`
	]);
	console.log(`Pushing build/ (${headSha}) to ${REMOTE}/${BRANCH}...`);
	git(['push', '--force', remoteUrl, `HEAD:refs/heads/${BRANCH}`], false);
	console.log(`Deployed to ${REMOTE}/${BRANCH} in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
} finally {
	rmSync(tmpGitDir, { recursive: true, force: true });
}
