---
'svelte-fluid': minor
---

Add the standalone `svelte-fluid/engine` subpath export for non-Svelte / vanilla JS bundlers (`FluidEngine`, `isWebGLAvailable`, `WebGLUnavailableError`, and all engine types without pulling in `.svelte` files).

Fixes and polish:

- Scale pointer offsets by actual canvas drawing-buffer ratio so `maxPixelRatio` capping keeps pointer strokes aligned on DPR 2+ displays.
- Guard WebGL1 missing `OES_texture_half_float` and WebGL2 `EXT_color_buffer_half_float` / `EXT_color_buffer_float` checks so unsupported GPUs cleanly fall back via `WebGLUnavailableError('no-float-textures')`.
- Harden engine construction/disposal, context restoration (`pause()`/`resume()`, settle probes), `FluidBackground` reactive `exclude` props, `FluidReveal` SSR hydration & pause timers, `FluidStick` pause timer, `TeslaValve` frame width, `Toroidal` paused interval & seeded RNG, and `LiquidToggle` / `LiquidDropZone` consumer event forwarding.
- Shrink published npm declarations (`dist/engine/shaders.d.ts`, `dist/engine/dithering.d.ts`) and exclude internal test/staggered artifacts from the package tarball.
