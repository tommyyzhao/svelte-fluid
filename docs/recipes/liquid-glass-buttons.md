# Recipe: Liquid Glass & Metaball Buttons in Svelte 5

Canonical HTML: https://svelte-fluid.dev/docs/recipes/liquid-glass-buttons · Index: https://svelte-fluid.dev/llms.txt

Both `<FluidButton>` and `<MetaballButton>` render native `<button>` or `<a href>` elements on the shared WebGL2 host context and fall back cleanly to styled native controls when WebGL2 is unavailable or `prefers-reduced-motion` is set.

```svelte
<script lang="ts">
  import { FluidButton, MetaballButton } from 'svelte-fluid';
</script>

<!-- Hero action with live Navier-Stokes core behind Snell-refracting glass -->
<FluidButton variant="primary" motion="ambient" onclick={() => {}}>Get started</FluidButton>

<!-- Dense toolbar icon button: glass optics with zero WebGL cost -->
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
</FluidButton>

<!-- Capillary metaball buttons (glass, mercury, gel, fluid) -->
<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>Liquid Glass</MetaballButton>
<MetaballButton look="mercury" material="mercury" cursorMode="attract" pinchOff>Chrome</MetaballButton>
```

## Key rules

- Prefer `<FluidButton>` / `<MetaballButton>` over deprecated `<LiquidButton>`.
- Set `fluid={false}` on repeated utility buttons so only hero actions allocate a Navier–Stokes simulation.
- Raise `glassAlpha` (0.3–0.5) and `frostiness` (px) when text sits over bright/busy backdrops.
- Supply `href` to render an accessible `<a>` link with identical optics.
