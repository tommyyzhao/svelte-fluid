---
'svelte-fluid': minor
---

Add homogeneous opening fill, decay lock-in, MacCormack dye advection, color ramp LUT display, stir-only pointer mode, bounded ambient drift, and the `<Afterglow />` preset:

- **Procedural opening fill (`initialFill`)**: single-pass GPU seeder (`'palette'` RGB marbling or `'energy'` scalar field) with aligned divergence-free curl swirl and container/obstruction masking for a homogeneous incandescent "Big Bang" opening that cools into a rich tapestry.
- **Decay-to-lock lifecycle**: switched initial dissipation ramps to simulation time (`simTime`), added `initialDensityDissipationCurve` (`'linear' | 'easeOut' | 'step'`) and `densityLockTarget` (auto-locks decay to zero once peak dye cools to target), plus `lockDecay()`, `unlockDecay()`, `isDecayLocked`, and `reseed()` on `FluidHandle`.
- **Anti-mudding & color ramp**: added opt-in 2nd-order Selle-limited MacCormack advection for ordinary dye (`dyeAdvection: 'maccormack'`) and 2–8 stop linear/HDR display color ramps (`colorRamp`, `colorRampRange`).
- **Stir-only pointer & post-lock motion**: added `pointerMode: 'splat' | 'stir'` (velocity-only stirring with optional `stirRadius`/`stirForce`), `FluidHandle.stir()`, and `ambientDrift` (settle-on-idle at `0` or bounded divergence-free curl drift when `> 0`).
- **Flagship `<Afterglow />` preset**: exported preset (`variant="marbling" | "thermal"`) with live Playground controls and an unlisted `/afterglow` preview route.
