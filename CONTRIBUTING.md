# Contributing to svelte-fluid

Welcome! Thanks for taking the time to contribute. This guide covers
the toolchain, the architectural rules, the common workflows, and how
to file useful issues.

If you're considering anything more than a typo fix or a tuning
tweak, please open a discussion or issue first so we can align on
direction before you write code.

## Prerequisites

- [bun](https://bun.com) 1.3 or newer. That's it for development. Bun-first: no npm, pnpm or yarn for dev.

## Hard rules

These are non-negotiable. They exist because previous violations
caused real bugs.

1. **bun-first.** No npm, pnpm or yarn for dev. Helper one-shots use `bun -e`.
   `prepack` running `node scripts/check-public-declarations.mjs` is the only exception.
   See [ADR 0001](dev-docs/decisions/0001-bun-and-uv-only-tooling.md).
2. **Svelte 5 runes only.** Use `$props`, `$state`, `$derived`,
   `$effect`, `$bindable`, `untrack`. Never `export let`, never `$:`,
   never Svelte 4 stores. The whole component model is built around
   the runes API.
3. **`.js` extensions on every relative TypeScript import.** This
   project uses `moduleResolution: NodeNext` which requires explicit
   extensions: write `import { X } from './foo.js'` even when `foo`
   is `foo.ts`. The single most common contribution footgun.
4. **Engine changes require an ADR.** If your change touches anything
   in `src/lib/engine/` beyond a tuning value or a comment, write a
   new ADR in [`dev-docs/decisions/`](dev-docs/decisions/) first explaining the *why*. Use the
   existing ADRs as a template.
5. **No new runtime dependencies.** The peer dep on `svelte ^5` is
   the only allowed runtime dep. Devtime additions are fine but flag
   them in the PR.

## Local development

```sh
git clone <repo>
cd svelte-fluid
bun install            # populates node_modules + bun.lock
bun run dev            # demo playground at http://localhost:5173
```

The demo at `src/routes/+page.svelte` mounts 29 instances (1 hero + 28 lazy) across its
sections. Use it to verify any change interactively.

## Repository layout

```
svelte-fluid/
├── src/
│   ├── lib/                       ← the publishable library (becomes dist/)
│   │   ├── Fluid.svelte           ← thin Svelte 5 wrapper
│   │   ├── index.ts               ← public Svelte + engine re-exports
│   │   ├── engine.ts              ← standalone Svelte-free engine entry
│   │   ├── experimental.ts        ← experimental LiquidEngine / stepped entry
│   │   └── engine/                ← framework-agnostic engine
│   │       ├── FluidEngine.ts     ← the class
│   │       ├── shaders.ts         ← GLSL source strings
│   │       ├── gl-utils.ts        ← compileShader, FBO helpers, blit, ...
│   │       ├── dithering.ts       ← inlined procedural 64x64 blue-noise texture
│   │       ├── rng.ts             ← mulberry32 + color helpers
│   │       ├── pointer.ts         ← Pointer type + update helpers
│   │       ├── internal-types.ts  ← ResolvedConfig, FBO, ExtInfo (internal)
│   │       ├── engine-types.ts    ← FluidConfig, FluidHandle, ... (Svelte-free)
│   │       └── types.ts           ← component props + engine-types re-export
│   ├── routes/                    ← SvelteKit demo app
│   │   ├── +layout.svelte
│   │   ├── +page.svelte
│   │   └── components/
│   ├── app.html
│   └── app.d.ts
├── dev-docs/                      ← contributor & maintainer docs
│   ├── architecture.md            ← system design, module boundaries
│   ├── porting-notes.md           ← upstream symbol map
│   └── decisions/                 ← architectural decision records
├── CONTRIBUTING.md                ← you are here
├── README.md                      ← consumer-facing docs
├── CHANGELOG.md                   ← version history
├── LICENSE                        ← MIT
├── package.json
├── svelte.config.js
├── tsconfig.json
└── vite.config.ts
```

## Common workflows

### Add a new config field

1. Add the field to `FluidConfig` in `src/lib/engine/engine-types.ts` (camelCase).
2. Add the field to `ResolvedConfig` in `src/lib/engine/internal-types.ts` (SCREAMING_CASE).
3. Add a default value in `DEFAULTS` in `FluidEngine.ts`.
4. Add a line in `resolveConfig` mapping the camelCase prop to the
   SCREAMING_CASE internal name.
5. Decide which **bucket** the field belongs to (see
   [ADR 0005](dev-docs/decisions/0005-hot-update-buckets.md)) and update
   `FluidEngine.setConfig` if needed.
6. Add the prop to the destructure in `Fluid.svelte` and to the
   `buildConfig()` return. **Do not skip this** — because `FluidProps extends
   FluidConfig`, an unforwarded prop still type-checks but silently falls into
   `...rest` (spread onto the `<canvas>`) and never reaches the engine. The
   `fluid-props-forwarding.test.ts` guard fails if any `FluidConfig` field is
   missing from `buildConfig()`.
7. Add a `/docs/configuration` entry (`src/routes/docs/configuration/+page.svelte`).
   Add a `README.md` row only for headline props; the README table is a curated subset.
8. Run `bun run check` and `bun run dev`.

### Modify a shader

1. Edit `src/lib/engine/shaders.ts`. Each shader is a tagged template
   string — keep the same precision qualifiers and varyings as the
   original or things will break.
2. Run `bun run dev` and verify the demo still renders.
3. Read [`dev-docs/porting-notes.md`](dev-docs/porting-notes.md) before changing
   anything if you haven't already.

### Touch the engine

1. Read [`dev-docs/architecture.md`](dev-docs/architecture.md) and
   [`dev-docs/porting-notes.md`](dev-docs/porting-notes.md).
2. Make changes incrementally and run `bun run check` after each one.
3. Verify the demo (especially the controls instance) still behaves
   correctly across all four hot-update buckets.
4. Verify `bun run package` produces a clean `dist/`.

### Add a changeset to your PR

Releases are driven by [Changesets](https://github.com/changesets/changesets).
When you open a PR with user-visible changes, add a changeset describing the
change and the version impact:

```sh
bun run changeset
```

The CLI will ask:

1. **Bump type** — pick `patch`, `minor`, or `major`:
   - **patch** — bug fixes, doc fixes, internal refactors
   - **minor** — new presets, new props, additive engine features
   - **major** — breaking API changes (renamed props, removed exports,
     changed default behavior in a user-visible way)
2. **Summary** — a one-line description of the change

Commit the generated `.changeset/*.md` file with your PR. Changesets from
multiple PRs accumulate and are combined into the next release.

Internal-only changes (refactors invisible to consumers, dev-doc updates,
CI tweaks) don't need a changeset.

### How releases happen

Releases run automatically through `.github/workflows/release.yml`:

1. When changesets are present on `main`, the workflow opens a
   **"Version Packages"** PR that bumps `package.json`, regenerates the
   relevant section of `CHANGELOG.md`, and removes the changeset files.
2. Merging that PR triggers the workflow again. With no changesets left,
   it runs `bun run release` — which calls `changeset publish` to push to
   npm with **provenance** (verified GitHub Actions build attestation) and
   creates a GitHub release.

Do not publish manually. The initial `v0.1.0` bootstrap release is complete;
all future releases should use the Changesets flow above so npm publishes
include provenance.

## Verification checklist

Before pushing or opening a PR, run the local verification suite:

```sh
bun run verify:fast       # parallel node tests + svelte-check + site build + prepack (~8s)
bun run verify            # verify:fast + full parallel hardware-GPU WebGL2 browser suite
bun run test:browser:fast # parallel browser suite only (pass file substrings to filter)
bun run hooks:install     # optional pre-push hook (instant pass when HEAD is already stamped)
```

Pass `--report` (`bun run verify -- --report`) on a clean pushed commit to publish a
`local/webgl2-browser` GitHub commit status alongside CI.

GitHub Actions CI (`ci.yml`) runs the fast parallel check suite (`verify:fast` + browser
config check) on every PR and push to `main` so feedback completes in under a minute.
Heavy real-WebGL2 verification runs locally on hardware GPU (`bun run verify`), while
cloud SwiftShader browser shards remain available on demand via `workflow_dispatch` or
adding the `run-browser-ci` label to a PR. `release.yml` stays on `ubuntu-latest` so
npm Trusted Publishing (`--provenance`) keeps its verified Sigstore attestation.

If your change can move pixels (shaders, display pass, lighting, surfaces,
presets), also do a before/after visual review. Tests prove invariants, not
appearance, so the PR must include:

- Captures on the base commit and on your change, at DPR 2 and DPR 3, same
  seed, size and config, on the same machine and browser (hardware Chrome).
- A side-by-side at 100% that you looked at. Say in the PR what you saw.
- Presets: a pixel MAE table (mean absolute RGBA error, 0-255, DPR 2 and 3).
  `0.00` means identical; explain any non-zero row.
- Components: one contact sheet each (before above after, light and dark, DPR 2 and 3).

Keep the captures out of the repo (`/tmp`) and attach the sheets to the PR.
The numbers are evidence, not a CI gate.

If you touched anything in `src/lib/engine/`, also do these manual
checks in a real browser:

- [ ] All demo instances render fluid correctly
- [ ] Drag inside each instance — pointer input is isolated
- [ ] Resize the browser window — every instance resizes smoothly in place
  without blanking or leaking memory
- [ ] Control panel sliders work for the playground instance
- [ ] DevTools console has no WebGL warnings or errors
- [ ] DevTools Memory snapshot doesn't grow after multiple resizes

## Code style

- TypeScript, strict mode. No `any` unless strictly necessary.
- Tabs for indentation (matches the SvelteKit scaffold).
- Prettier handles formatting (run with `bunx prettier --write .`).
- Comments explain *why*, not *what*. The shader code does enough
  *what*.
- Keep ports of `script.js` mechanical — see
  [`dev-docs/porting-notes.md`](dev-docs/porting-notes.md) for the symbol map.
- Svelte 5 gotchas: `<script module>` runs once per module, so per-instance
  state and `export const handle` belong in plain `<script>`. Read a prop at
  the script root only through `untrack(() => prop)`; otherwise Svelte warns
  that it captures only the initial value.
- Import each type from one place. Importing the same type in both
  `<script module>` and `<script>` gives a "Duplicate identifier" error.
- A new `FluidConfig` field that is missing from `Fluid.svelte` (destructure and
  `buildConfig()`) type-checks and silently does nothing. Verify in the browser.

## Filing issues

Useful information:

- Browser + version
- Whether `gl.getExtension('OES_texture_float_linear')` returns null
  (visible in DevTools console)
- Approximate number of `<Fluid />` instances on the page
- Whether the issue reproduces on the demo at localhost:5173
