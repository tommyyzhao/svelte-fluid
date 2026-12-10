# Recipe: Splash cursor for Svelte 5

Canonical HTML: https://svelte-fluid.dev/docs/recipes/splash-cursor · Index: https://svelte-fluid.dev/llms.txt

A full-viewport, transparent, pointer-following fluid trail overlay for Svelte 5 and SvelteKit.

## Install via shadcn-svelte registry

```sh
npx shadcn-svelte@latest add https://svelte-fluid.dev/r/splash-cursor.json
```

## Copy-paste Svelte 5 component

```svelte
<script lang="ts">
  import { Fluid } from 'svelte-fluid';
</script>

<div class="splash-cursor" aria-hidden="true">
  <Fluid
    transparent
    pointerTarget="window"
    splatOnHover
    bloom={false}
    sunrays={false}
    densityDissipation={2}
    velocityDissipation={2}
    pressure={0.1}
    curl={3}
    splatRadius={0.25}
  />
</div>

<style>
  .splash-cursor { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }
</style>
```

## Notes

- `pointer-events: none` lets clicks pass through while `pointerTarget="window"` feeds pointer motion to the solver.
- `bloom={false}` and `sunrays={false}` keep frame cost minimal; pass `maxPixelRatio={2}` to cap DPR on 3× displays.
- Lower `z-index` (e.g. `0`) if modals or headers should sit above the trail.
