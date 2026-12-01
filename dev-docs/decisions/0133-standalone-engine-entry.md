# ADR 0133: Standalone `svelte-fluid/engine` entry

**Status:** Accepted
**Date:** 2026-11-26

## Context

`FluidEngine` is documented as framework-agnostic (ADR 0002), and the README shows standalone usage (`import { FluidEngine } from 'svelte-fluid'`). However, `dist/index.js` re-exports raw `.svelte` components, so bundlers without a Svelte plugin fail immediately with `No loader is configured for ".svelte" files`, and `dist/engine/types.d.ts` imported `svelte` and `svelte/elements` types.

## Decision

Split framework-agnostic types into `src/lib/engine/engine-types.ts` (re-exported by `types.ts`) and expose a dedicated `svelte-fluid/engine` package entry (`src/lib/engine.ts`) exporting `FluidEngine`, `isWebGLAvailable`, `WebGLUnavailableError`, and all engine types with zero Svelte imports in JS or `.d.ts`.

## Consequences

- Vanilla JS/TS, React, Vue, and Astro apps can import `svelte-fluid/engine` without installing Svelte or a `.svelte` loader.
- `svelte-fluid` root exports remain unchanged (backwards-compatible).
- `prepack` (`scripts/check-public-declarations.mjs`) compiles a Svelte-free TypeScript consumer against `dist/engine.js` to prevent future Svelte type leaks.
