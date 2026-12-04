---
"svelte-fluid": patch
---

Engine performance optimizations (bit-identical or within 1 LSB):

- **WebGL2 MRT thermal advection + clearance-SDF fast path:** thermal flow scenes with concentration dye (such as `<TeslaValve>`) now advect dye and thermal scalar together in two MRT passes instead of four, and skip per-fragment mask-grid DDA raymarches in the container interior when the conservative jump-flood clearance SDF guarantees fluid clearance.
- **Zero-readback GPU `svgPath` mask upload:** WebGL2 `svgPath` containers without obstructions, flow or MacCormack (including `<FluidBackground>` exclusion updates on scroll) upload coverage directly via `texSubImage2D` (`R8`) and build solid/neighbor textures on the GPU, eliminating main-thread `getImageData` stalls and redundant `gl.getError()` round-trips on in-place mask updates.
- **Non-stalling idle settle probes:** removed per-level and unsignaled `gl.getError()` IPC round-trips from `trackSettle()` and added adaptive backoff on continuously active scenes.
- **`lazy="once"` + `autoPause`:** separated the `lazy="once"` pre-mount observer (`240px`) from `autoPause` (`0px`) so off-screen canvases pre-mount ahead of entry without stepping while outside the viewport.
