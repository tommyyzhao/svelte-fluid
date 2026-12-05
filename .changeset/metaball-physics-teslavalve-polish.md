---
"svelte-fluid": minor
---

Refine `<MetaballButton>` physics and GPU rendering, upgrade `<TeslaValve>` geometry, and tighten `<FluidBackground>` card cutouts.

- `<MetaballButton>` & `MetaballEngine`:
  - Added `splatter?: boolean` (default `true`) and `pinchSpeedThreshold?: number` (default `520` CSS px/s) props to separate slow hydrodynamic meniscus draws from high-speed rim-splatter slashes (water and mercury shed fine spray; jelly wobbles without atomizing; honey resists atomizing).
  - Upgraded pointer tracking to timestamped velocity with 4-sample swept-segment CCD, deliberate Plateau–Rayleigh neck satellites, temporary mass-deficit recoil, and half-Mars gravity (`7031` CSS px/s²) with decoupled drag and wider short-range magnetic capture.
  - Replaced per-droplet portal passes with a single instanced WebGL2 droplet pass, grow-only 128 px bucketed portal canvas sizing, passive rect caching (zero forced layout during rapid slashes), idle 30 Hz Fluid Core simulation/upload pacing (uncapped on hover), and fixed the repel-mode phantom blob at the outer reach edge.
- `<TeslaValve>`: replaced the legacy polygon path with the CFD-optimized exact G¹ circular-arc channel (`viewBox [0, 0, 1220, 257]`) and a static compositor-cached floating-glass drop shadow.
- `<FluidBackground>`: changed default `excludePad` from `4` to `0` with pixel-snapped cutout coordinates so fluid meets card borders cleanly with no halo gap.
