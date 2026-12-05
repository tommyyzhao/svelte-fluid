---
"svelte-fluid": minor
---

Textured reveal cover layers (`revealCoverImageUrl`, `revealCoverFit`, `revealCoverScale`).

- `revealCoverImageUrl?: string | null` on `FluidConfig` (available on `<Fluid>`, `<FluidReveal>`, and `FluidEngine`): supply any image or SVG texture URL for the top scratch-to-reveal cover layer instead of a flat solid color. Pass `null` to revert to solid `revealCoverColor`.
- `revealCoverFit?: 'cover' | 'contain' | 'tile'` (exported as `RevealCoverFit`, default `'cover'`) and `revealCoverScale?: number` (default `1.0`): fit, letterbox, or seamlessly tile non-POT textures at their natural aspect ratio on both WebGL1 and WebGL2.
- Clean feathered alpha by default when a cover texture is active; `revealFringeColor` and `revealAccentColor` stay opt-in for textured covers and now also accept `null` to clear a previously set fringe tint at runtime.
- `revealCoverColor` safely fills the cover while the texture loads, on load failure, behind transparent pixels, and in `'contain'` margins so underlying content is never exposed prematurely. `<FluidReveal>` defaults its WebGL-unavailable `poster` to `revealCoverImageUrl`.
