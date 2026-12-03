---
"svelte-fluid": minor
---

`<FluidBackground>`: non-rectangular exclusion zones.

- An element in the content can publish an outline with `data-fluid-exclude-path` (SVG path data) and `data-fluid-exclude-viewbox` (`"x y w h"`, default `"0 0 100 100"`). The path is fitted into the element's bounding box, centred at uniform scale, and only that outline blocks the fluid. It needs no `exclude` match, ignores `excludeRadius` and `excludePad`, and is skipped inside an element `exclude` already matches.
- `<TeslaValve>` with the default transparent walls publishes its channel outline this way.

Visible changes for existing users:

- A transparent-wall `<TeslaValve>` inside a `<FluidBackground>` now blocks background fluid along its channel outline. To keep a rectangular hole, list its wrapper in `exclude`. Any other `wallColor` publishes nothing.
- Eight preset `blurb` strings in the registry are shorter.

Docs: `PresetSplat` `dx`/`dy` are simulation texels per second, not pixels per frame.
