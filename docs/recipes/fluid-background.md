# Recipe: Interactive Fluid Background with DOM Exclusions

Canonical HTML: https://svelte-fluid.dev/docs/recipes/fluid-background · Index: https://svelte-fluid.dev/llms.txt

Wrap page content in `<FluidBackground>` so fluid flows across open viewport space, routes around cards/nav bars, and keeps text legible.

```svelte
<script lang="ts">
  import { FluidBackground } from 'svelte-fluid';
</script>

<FluidBackground
  class="page-fluid"
  exclude=".nav, .panel"
  excludeRadius={12}
  splatOnHover
  minContrast={4.5}
  contrastColor={{ r: 247, g: 248, b: 250 }}
  backColor={{ r: 247, g: 248, b: 250 }}
  maxPixelRatio={1.5}
>
  <nav class="nav">Navigation</nav>
  <main class="content">
    <h1>Interactive Fluid Background</h1>
    <section class="panel">Excluded rectangular card</section>
    <div data-fluid-exclude-path="M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4 Z" data-fluid-exclude-viewbox="0 0 100 100">
      Circular SVG cutout
    </div>
  </main>
</FluidBackground>

<style>
  :global(.page-fluid) { min-height: 100vh; isolation: isolate; }
  .nav, .panel { position: relative; z-index: 2; pointer-events: auto; }
</style>
```

## Key rules

- `exclude` queries ONLY descendants inside `<FluidBackground>`.
- Keep open page backgrounds transparent; opaque full-page children hide the canvas.
- Restore `pointer-events: auto` on interactive links, buttons, and forms.
- Use `data-fluid-exclude-path` + `data-fluid-exclude-viewbox` for circles, rings, or arbitrary SVG cutouts (no `exclude` selector needed).
