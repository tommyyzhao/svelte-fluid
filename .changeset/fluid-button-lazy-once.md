---
"svelte-fluid": minor
---

Add `<FluidButton>`: a native `<button>` (or `<a>` when `href` is set) backed by a live glass-refracted fluid surface, with `variant`, `shape`, `size`, `motion`, `palette` and `filter` props (types `FluidButtonProps`, `FluidButtonVariant`, `FluidButtonShape`, `FluidButtonSize`, `FluidButtonMotion`, `FluidButtonPalette`, `FluidButtonFilter`). A CSS layer shows until the fluid is ready and stays if WebGL is unavailable. `<LiquidButton>` is now deprecated in favour of it and still works.

New props:

- `lazy="once"` on `<Fluid>`, `<FluidDistortion>`, `<FluidReveal>`, `<FluidStick>` and `<FluidText>`: wait for the first viewport intersection, create the engine once, then rely on `autoPause` off-screen. No teardown or shader recompile on scroll. `lazy={true}` keeps its teardown-and-rebuild behaviour.
- `preferSharedContext` on `<Fluid>`, `<FluidStick>`, `<FluidText>` and the `FluidEngine` options: use the shared WebGL2 host straight away instead of taking one of the page's dedicated context slots. Read once at mount.
- `wallColor` on `<TeslaValve>`: CSS colour for the wall region outside the channel.

Visible changes for existing users:

- `glass` rendering is reworked (bezel refraction, edge dispersion, rim highlight), so existing `<Fluid glass>` output looks different.
- `<TeslaValve>` walls default to `transparent` instead of white. Pass `wallColor="#fff"` to restore the previous look.
- `<FluidText>` defaults to `preferSharedContext={true}`. Pass `false` to give it a dedicated context.
- `<LavaLamp>`, `<FrozenSwirl>`, `<CircularFluid>`, `<AnnularFluid>` and `<Toroidal>` containers now fill almost the whole canvas (for example circle radius 0.45 → 0.49).
