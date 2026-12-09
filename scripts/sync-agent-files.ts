#!/usr/bin/env bun
/**
 * Sync generated agent-discovery files from src/routes/agent-docs.ts to:
 *   - llms.txt                     (repo root + shipped inside npm tarball)
 *   - SKILL.md                     (repo root + shipped inside npm tarball)
 *   - skills/svelte-fluid/SKILL.md (Agent Skills standard for `npx skills add tommyyzhao/svelte-fluid`)
 *
 * Uses Vite's SSR loader so `$lib/...` and `?raw` imports resolve identically to
 * SvelteKit and Vitest, keeping a single source of truth with zero drift.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createServer } from 'vite';

const ROOT = resolve(import.meta.dir, '..');

async function main() {
	const server = await createServer({
		root: ROOT,
		logLevel: 'silent',
		server: { middlewareMode: true, hmr: false }
	});
	try {
		const mod = (await server.ssrLoadModule('/src/routes/agent-docs.ts')) as {
			buildLlmsTxt: () => string;
			buildSkillMd: () => string;
		};
		const llms = mod.buildLlmsTxt();
		const skill = mod.buildSkillMd();

		const targets: Array<[string, string]> = [
			['llms.txt', llms],
			['SKILL.md', skill],
			['skills/svelte-fluid/SKILL.md', skill]
		];

		for (const [rel, content] of targets) {
			const abs = resolve(ROOT, rel);
			mkdirSync(dirname(abs), { recursive: true });
			writeFileSync(abs, content, 'utf8');
		}
		const skillBytes = Buffer.byteLength(skill, 'utf8');
		console.log(`Synced llms.txt (${Buffer.byteLength(llms, 'utf8')} B) and SKILL.md (${skillBytes} B)`);
	} finally {
		await server.close();
	}
}

await main();
