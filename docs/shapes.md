# svelte-fluid — Container Shapes & Obstructions

Canonical HTML: https://svelte-fluid.dev/docs/shapes · Index: https://svelte-fluid.dev/llms.txt · Skill: https://svelte-fluid.dev/SKILL.md

`containerShape` is a physical wall: velocity is zeroed outside and dye is masked after advection. `obstructions` are interior solid obstacles the fluid flows around. Coordinates are normalized `x` left→right, `y` bottom→top; radii are normalized by canvas height.

## Types

- `ContainerShape`: `| { type: 'circle'; cx: number; cy: number; radius: number } | { type: 'frame'; cx: number; cy: number; halfW: number; halfH: number; innerCornerRadius?: number; outerHalfW?: number; outerHalfH?: number; outerCornerRadius?: number; } | { type: 'roundedRect'; cx: number; cy: number; halfW: number; halfH: number; cornerRadius: number; } | { type: 'annulus'; cx: number; cy: number; innerRadius: number; outerRadius: number; } | { type: 'svgPath'; d?: string; text?: string; font?: string; viewBox?: [number, number, number, number]; fillRule?: 'nonzero' | 'evenodd'; maskResolution?: number; }`

### Obstruction

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `d` | `string` | SVG path data string (path mode). Takes precedence over `text`. |
| `text` | `string` | Text to rasterize as the obstruction (text mode). |
| `font` | `string` | CSS font string for text mode. Default `'bold 72px sans-serif'`. |
| `viewBox` | `[number, number, number, number]` | viewBox for path mode. Default `[0, 0, 100, 100]`. |
| `fillRule` | `'nonzero' \| 'evenodd'` | Fill rule for path mode. Default `'nonzero'`. |
| `offset` | `{ x: number; y: number }` | UV-space translation applied after the base fit transform. Default `{ x: 0, y: 0 }`. |
| `scale` | `number` | Multiplier on the base fit scale. Default 1. |
| `fit` | `'contain' \| 'fill'` | How the `viewBox` maps onto the (non-square) canvas. Default `'contain'`. - `'contain'`: uniform-fit + center — shape-accurate, but letterboxes into the canvas's narrower axis, leaving open margins. Best for discrete obstacles placed via `offset`/`scale`. - `'fill'`: stretch each axis independently to fill the whole canvas at any aspect (no margins). Best for canvas-spanning geometry like a maze or a nozzle channel, where the fluid must be confined edge-to-edge and injection coordinates must line up regardless of the card's shape. Path mode only; text mode always centers. |

### StickyMask

| Prop | Type | Meaning / defaults |
| --- | --- | --- |
| `d` | `string` | SVG path data string. |
| `text` | `string` | Text to rasterize as the mask. `d` takes precedence if both are supplied. |
| `font` | `string` | CSS font string for text mode. Default `'bold 72px sans-serif'`. |
| `viewBox` | `[number, number, number, number]` | viewBox for path mode. Default `[0, 0, 100, 100]`. |
| `fillRule` | `'nonzero' \| 'evenodd'` | Fill rule for path mode. Default `'nonzero'`. |
| `maskResolution` | `number` | Rasterization resolution (longest dimension). Default 512. |
| `blur` | `number` | Blur radius in mask pixels. Softens edges for smoother physics. Default 0. |
| `padding` | `number` | How much of the mask texture the text fills (text mode only). 0.9 = text fills 90% of the texture (default). Use smaller values when combining with a container shape (e.g. 0.5 to fit inside a circle with radius 0.45). Ignored in path mode. Default 0.9. |

## Rules

- `ContainerShape.svgPath` requires `d` or `text`; `StickyMask` and `Obstruction` also use SVG path `d` or `text`, never an image URL.
- `fit` exists on `Obstruction`, NOT `ContainerShape` or `StickyMask`.
- `viewBox` is a 4-number tuple `[x, y, width, height]`, not a string.
- Pair `transparent` + `clipBackColor` with any `containerShape` to keep `backColor` inside the vessel while leaving the exterior transparent.
- Pair `glass` with `containerShape` for Snell-law dome refraction (`circle`), bevel refraction (`svgPath` on WebGL2 SDF), or rim refraction (all other shapes).

## Examples

```svelte
<script lang="ts">
  import { Fluid } from 'svelte-fluid';
</script>

<Fluid containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.45 }} glass />
<Fluid containerShape={{ type: 'annulus', cx: 0.5, cy: 0.5, innerRadius: 0.15, outerRadius: 0.45 }} transparent clipBackColor />
<Fluid containerShape={{ type: 'svgPath', text: 'FLUID', font: 'bold 120px sans-serif' }} />
```
