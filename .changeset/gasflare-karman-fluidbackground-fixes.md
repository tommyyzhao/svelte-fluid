---
"svelte-fluid": patch
---

First-principles fixes and performance improvements for `<GasFlare>`, `<Karman>`, and `<FluidBackground>`:

- `<GasFlare>` & flow engine:
  - Fixed unbounded additive temperature/dye accumulation (`inflow: true`), dead-end nozzle bore recirculation (`boundary.bottom: 'open'`, `walls: 'no-slip'`), excessive exit CFL (~16 → ~3.5), zero viscosity/thermal diffusivity, and murky non-zero `fire` transfer floor at $t = 0$.
  - Added 4-tap box-filtered scalar sampling and solid-cell masking to the buoyancy branch of `flowForceShader`, visible flare-stack silhouette (`obstructionColor`), AgX HDR fire tone mapping, radiative cooling, and buoyant `disturbance` puffing (~2.5× lower GPU cost).
  - Moved `OBSTRUCTION_FILL` ahead of `CONTRAST_FLOOR` in the display shader so painted obstructions respect `minContrast`.
- `<Karman>`:
  - Replaced the stretched 20%-blockage ellipse (`fit: 'fill'`) with a true circular cylinder (`fit: 'contain'`, ~11% blockage), enabled `walls: 'no-slip'` for authentic boundary-layer separation + paired viscosity Jacobi, concentrated 4 `inflow: true` shear-layer smoke-rake filaments into a single GPU batch, enabled flux-preserving `velocity: 'relax'` outflow, and trimmed `dyeResolution` (`1024 → 512`) and `simResolution` (`192 → 144`) (~3× lower GPU cost).
- `<FluidBackground>` & pointer splatting:
  - Normalized coalesced pointer sample dye RGB and thickness dose by `1 / sampleCount` in `FluidEngine` so 250–1000 Hz mice and trackpads no longer over-deposit 2×–16× dye brightness/width.
  - Calibrated `FluidBackground` defaults (`splatRadius: 0.06`, `splatForce: 1800`, `velocityDissipation: 0.45`, `pressureIterations: 10`) for crisp, cursor-speed-matched wakes on full-viewport canvases.
