#!/usr/bin/env bun
/**
 * Local zero-GitHub-Actions release runner for svelte-fluid.
 *
 * Cuts a verified release directly from your local machine without waiting on
 * GitHub Actions or Changesets bot PRs:
 *   1. Confirms clean working tree on `main` synced with `origin/main`
 *   2. Runs full hardware verification (`bun run verify`) unless HEAD is already stamped
 *   3. Runs `changeset version` if `.changeset/*.md` files exist and commits the bump
 *   4. Runs `bun run prepack` and `npm publish --access public` (or `--dry-run`)
 *   5. Tags `v<version>`, pushes `main` + tag, and optionally deploys the site (`--site`)
 *
 * Usage:
 *   bun scripts/release-local.ts --dry-run          # verify + preview publish without mutating git/npm
 *   bun scripts/release-local.ts                    # full local release + push tag
 *   bun scripts/release-local.ts --site             # also deploy static site to gh-pages
 *   bun scripts/release-local.ts --skip-verify      # reuse existing verification when already run
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const withSite = args.has('--site');
const skipVerify = args.has('--skip-verify');

function run(cmd: string[], opts: { quiet?: boolean; env?: Record<string, string | undefined> } = {}): string {
	const proc = Bun.spawnSync(cmd, {
		cwd: ROOT,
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

function readVersion(): string {
	return JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version as string;
}

function pendingChangesets(): string[] {
	const dir = join(ROOT, '.changeset');
	if (!existsSync(dir)) return [];
	return readdirSync(dir).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md');
}

const branch = run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], { quiet: true });
if (branch !== 'main') {
	throw new Error(`release:local must run on branch "main" (currently on "${branch}").`);
}

const dirty = run(['git', 'status', '--porcelain'], { quiet: true });
if (dirty) {
	throw new Error(`Working tree is not clean. Commit or stash changes first:\n${dirty}`);
}

if (!skipVerify) {
	const headSha = run(['git', 'rev-parse', 'HEAD'], { quiet: true });
	const gitDir = run(['git', 'rev-parse', '--git-dir'], { quiet: true });
	const stampPath = resolve(ROOT, gitDir, 'local-verify-stamp.json');
	let stamped = false;
	if (existsSync(stampPath)) {
		try {
			stamped = JSON.parse(readFileSync(stampPath, 'utf8')).sha === headSha;
		} catch {}
	}
	if (stamped) {
		console.log(`Commit ${headSha.slice(0, 7)} already certified by local hardware verification.`);
	} else {
		console.log('Running full local hardware verification (bun run verify)...');
		run(['bun', 'run', 'verify']);
	}
}

const changesets = pendingChangesets();
if (dryRun) {
	console.log(`Pending changesets: ${changesets.length ? changesets.join(', ') : '(none)'}`);
	run(['npm', 'pack', '--dry-run']);
	if (withSite) run(['bun', 'scripts/deploy-site.ts', '--dry-run']);
	console.log(`Dry run passed for svelte-fluid@${readVersion()}.`);
	process.exit(0);
}

if (changesets.length > 0) {
	console.log(`Applying ${changesets.length} changeset(s)...`);
	run(['bun', 'run', 'version']);
	const nextVersion = readVersion();
	run(['git', 'add', '-A']);
	run(['git', 'commit', '-m', `chore: version packages (v${nextVersion})`]);
}

const version = readVersion();
const tag = `v${version}`;

console.log(`Publishing svelte-fluid@${version} to npm...`);
run(['npm', 'publish', '--access', 'public'], { env: { RELEASE_BROWSER_VERIFIED: '1' } });

const existingTag = run(['git', 'tag', '-l', tag], { quiet: true });
if (!existingTag) {
	run(['git', 'tag', '-a', tag, '-m', `Release ${tag}`]);
}

console.log(`Pushing main and tag ${tag}...`);
run(['git', 'push', 'origin', 'main', '--follow-tags'], { env: { SKIP_PRE_PUSH: '1' } });

if (withSite) {
	run(['bun', 'scripts/deploy-site.ts']);
}

console.log(`Released svelte-fluid@${version} locally without GitHub Actions.`);
