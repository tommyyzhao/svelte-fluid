---
'svelte-fluid': patch
---

Cursor-tracking `GasFlare`, solver framerate independence, and GPU/CPU performance pass:

- **`GasFlare` preset**: removed bulky SVG nozzle obstructions and disabled cursor hover-splat by default (`splatOnHover = false`); the flame origin now tracks the pointer across the open domain and eases smoothly back to bottom-center on leave.
- **Framerate-independent solver & components**: normalized multiplicative advection dissipation, wall friction, outlet sponges, pressure warm-start, and `FluidReveal` / `FluidDistortion` / `FluidStick` auto-animate loops to `dt`, fixed the rounded-box SDF interior term for small/zero corner radii, fixed aspect-ratio swirl tangents (`autoSplatSwirl`) and `autoSplatBandHeight` clamping, added 10% vsync headroom to the performance governor so 59.94 Hz displays never false-shed, fixed governor `substeps` shedding clamp, cleared `FluidButton` pressed state on `pointerup`/`pointercancel`, and reset `MetaballButton` fluid cursor deltas on exit.
- **GPU & CPU optimizations**: factored `SurfaceEngine`'s 169-tap 2D Gaussian Hessian into an exact rank-1 separable 2×13-tap pass (6.5× fewer taps), skipped the 16-tap B-spline and SDF fetches in `LiquidCaustics` overlay mode, removed per-frame `Proxy` allocation and frame-0 cell mismatch in `SurfaceEngine`, rendered the sunrays mask directly at `sunraysResolution` (27× fewer fragments), stopped blinking `LiquidCaustics` invisible on child hover boundaries, right-sized classic/container preset FBO resolutions, and adapted `Toroidal` ring re-injection to live container aspect ratio.
