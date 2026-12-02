---
'svelte-fluid': minor
---

FluidButton: liquid-glass axes and a glass-only mode.

- `glassAlpha` (0–1): one glass tint over everything seen through the lens, under the label. Raise it for text on glass and keep it low for icon "glass blobs".
- `frostiness` (CSS px): one blur axis that drives the backdrop blur, the lens frost and the fluid blur. Explicit `filter.backdropBlur` / `filter.blur` still take precedence.
- `fluid={false}`: keeps the bezel lens, rim, sheen and resting wash but never creates a WebGL engine. Use it for dense toolbars and card actions.
- The `glass` variant is now calibrated as a clear glass blob: 0.7 px frost, a slimmer refracting bezel and gentler chromatic aberration.
- Chromatic aberration now follows real glass: blue refracts further than red. This applies to both the SVG lens and the GL glass shader.
- The bezel displacement maps are now baked once per geometry and cached. Hovering or pressing previously re-encoded two PNGs per change.
