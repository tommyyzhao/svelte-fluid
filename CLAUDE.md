# svelte-fluid — Agent Instructions

## Identity

WebGL Navier-Stokes fluid simulation as a Svelte 5 component library.
MIT licensed. Implements GPU Eulerian stable fluids (Stam 1999/2003, Harris GPU Gems Ch. 38 2004).
Repo: github.com/tommyyzhao/svelte-fluid

## Commands

```sh
bun install              # install deps
bun run dev              # dev server at localhost:5173
bun run test             # vitest (full node suite)
bun run check            # svelte-check (0 errors expected)
bun run prepack          # svelte-package + publint (must pass before publish)
bun run build            # full demo site build + prepack
bun run verify:fast      # parallel node test + check + browser-config + site build + prepack (~8s)
bun run ci               # alias for verify:fast (full local CI parity)
bun run verify           # verify:fast + full parallel hardware-GPU browser suite
bun run test:browser:fast # parallel hardware-GPU browser suite (accepts file filters)
bun run deploy:site      # build static site and push directly to gh-pages (zero GH Actions)
bun run release:local    # verified local npm release + git tag (optional --dry-run, --site)
```

Always run `bun run ci` (`verify:fast`) after any code change.
Run `bun run verify` locally before pushing engine/component/shader changes (CI, site deploy, and releases are all local-first; GitHub Actions workflows stay optional for external PRs and manual dispatch).

## Architecture invariants — never break these

1. **Engine never imports Svelte.** `FluidEngine` is framework-agnostic.
2. **Module-level mutable GL state lives only in `gl-host.ts`**: one WebGL2 context, program cache and shared quad for model engines and shared-tier `FluidEngine`s. A new `FluidEngine` owns its context while fewer than 8 do (`OWN_CONTEXT_LIMIT`, a slot count, not GL state); later ones (or engines passing `preferSharedContext: true`) go shared. The tier belongs to the canvas: every later engine on it (lazy rebuild) keeps its first tier. A shared-tier engine owns its fields/FBOs/textures/uniforms, does all GL work inside `host.run()`, and binds every piece of state it reads; never assume state a sibling left. WebGL1 / `requireHardwareAcceleration` engines always own their context.
3. **gl-utils.ts is stateless.** Every helper takes `gl` as first arg.
4. **shaders.ts is GL-free.** Raw GLSL strings only; compilation happens in the engine.
5. **The Svelte component never touches WebGL directly.** It hands the canvas to the engine.
6. **Engine dispose() does NOT call loseContext().** All resources freed explicitly via gl.delete* calls. A shared-tier `FluidEngine` frees only its fields and releases its host reference (cached programs stay); its `lazy` scroll-out is dispose-and-release, not loseContext. Own-tier dispose frees its context slot count; `lazy` on own-tier still releases the context with loseContext in `Fluid.svelte`. Narrow exception: the final shared-host release or failed host construction frees its unowned context slot; never lose a still-shared context.
7. **Public declarations are GL-type-neutral.** `index.ts` and everything reachable from it must not name `WebGL*`/`GPU*` types, `FBO`, `DoubleFBO`, `ExtInfo`, `ProgramWrap` or `ResolvedConfig`; those live in `engine/internal-types.ts` / `gl-utils.ts`. `prepack` (`scripts/check-public-declarations.mjs`) and `public-surface.test.ts` enforce it.

## setConfig 4-bucket system

When props change at runtime, `engine.setConfig()` classifies each field:

- **Bucket A** (hot scalars): written to `this.config.X`, picked up next frame.
- **Bucket B** (keyword recompile): `shading`, `bloom`, `sunrays`, `toneMapping`, `reveal`, `distortion`, `obstructionColor` presence → `updateKeywords()` recompiles the display shader.
- **Bucket C** (owned FBO transition): `simResolution`, `dyeResolution`, `bloomResolution`, `bloomIterations`, `sunraysResolution` → transition only the owning simulation, dye/scalar, bloom, or sunrays group.
- **Bucket D** (construct-only): `seed`, `initialSplatCount*`, `presetSplats`, `requireHardwareAcceleration` → ignored after construction.

When adding a new prop, decide which bucket it belongs to and wire it accordingly.

Special triggers beyond the 4 buckets:
- `containerShape` with `type: 'svgPath'` → mask texture rebuild
- `glass` boolean → sceneFBO alloc/dispose via `initGlassFramebuffer()`
- `sticky`/`stickyMask` → sticky mask texture rebuild
- `distortionImageUrl` → async image load

## Container shapes — adding a new one

Two approaches coexist: **analytical** (SDF in GLSL + TypeScript mirror) and **mask texture** (svgPath, rasterized via OffscreenCanvas). For a new analytical shape:

1. Add the variant to `ContainerShape` union in `types.ts`
2. Add GLSL SDF in `shaders.ts` (inside `containerSDF` function)
3. Add TypeScript SDF mirror in `container-shapes.ts`
4. Update `containerShapeEqual` for the new variant
5. Update `resolveConfig` in `FluidEngine.ts`

## Conventions

- Bun only (no npm/yarn for dev). `.npmrc` has `engine-strict=true`.
- Svelte 5 runes only (no Svelte 4 syntax).
- `.js` extensions in all TypeScript imports.
- Document non-obvious engine algorithm, field semantics, or lifecycle decisions clearly in code comments and PR descriptions.
- No new *runtime* dependencies — the `dependencies` map (currently empty; only `dist` ships). devDependencies for test/dev/build infra are unrestricted (`publint`/`prepack` guard `dist`).
- Tabs, Prettier formatting.
- Comments explain "why", not "what".

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full contributing guide, including
workflows for adding config fields, modifying shaders, and publishing releases.

## Docs routes (canonical)

The `/docs` site routes are the **canonical documentation**. When you change
the public API (props, types, components, presets), update the corresponding
route as part of the same change — not as a follow-up.

| Route | Content |
|-------|---------|
| `src/routes/docs/+page.svelte` | Getting Started, recipes index, FAQ & trade-offs |
| `src/routes/docs/components/+page.svelte` | All 15 components (6 fluid, `FluidButton`, `MetaballButton`, and 7 interface primitives) with props and live examples |
| `src/routes/docs/configuration/+page.svelte` | Full FluidConfig prop reference (90+ props) |
| `src/routes/docs/shapes/+page.svelte` | ContainerShape variants and fields |
| `src/routes/docs/presets/+page.svelte` | All 14 public presets (registry-driven tables via `PresetReference`; `Afterglow` unlisted) |
| `src/routes/docs/api/+page.svelte` | FluidHandle imperative API, RGB, PresetSplat |
| `src/routes/docs/recipes/*/+page.svelte` | Factual Svelte 5 task recipes (splash cursor, fluid background, liquid glass buttons, image distortion & reveal) |
| `src/routes/for-agents/+page.svelte` | "For Agents" hub linking `/llms.txt`, compact `/SKILL.md`, per-route `/docs/*.md` mirrors, and `/llms-full.txt` |
| `src/routes/agent-docs.ts` | Generates `/llms.txt`, `/SKILL.md` (<= 18 KB), `/llms-full.txt`, and `/docs/*.md` mirrors; synced to root `llms.txt`, `SKILL.md`, and `skills/svelte-fluid/SKILL.md` via `bun run sync:agent-files` |

## Further reading

| Resource | What's there |
|----------|-------------|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Hard rules, local setup, workflows, verification checklist, code style |
