# Recipe: Fluid Image Distortion & Wipe-to-Reveal

Canonical HTML: https://svelte-fluid.dev/docs/recipes/image-distortion-reveal · Index: https://svelte-fluid.dev/llms.txt

Use `<FluidDistortion>` to warp a served image with live fluid pressure, acceleration, or velocity fields, and `<FluidReveal>` to wipe away a solid or tiled cover over slotted content.

```svelte
<script lang="ts">
  import { FluidDistortion, FluidReveal } from 'svelte-fluid';
</script>

<!-- Image distortion (explicit dimensions; posterAlt sets accessible name) -->
<FluidDistortion
  src="/hero.jpg"
  posterAlt="Warped hero photograph"
  width={640}
  height={360}
  distortionField="pressure"
  distortionPower={0.4}
  intensity={24}
/>

<!-- Fluid reveal with tiled cover image -->
<FluidReveal
  revealCoverImageUrl="/reveal-damask.svg"
  revealCoverFit="tile"
  revealSensitivity={1.5}
  fadeSpeed={0.992}
  autoAnimate
>
  <img src="/hero.jpg" alt="Artwork beneath cover" style="width: 100%; height: 100%; object-fit: cover" />
</FluidReveal>
```

## Key rules

- `FluidDistortion` has no `alt` prop — use `posterAlt`. `distortion` is a boolean engine flag; warp strength is `distortionPower`.
- `distortionField`: `pressure` (default, bulges/sinks), `acceleration` (turns/speedups only), or `velocity` (advective slide).
- Both components place the canvas ABOVE children; do not place interactive buttons inside `<FluidReveal>`.
- `FluidReveal` hides its cover automatically under `prefers-reduced-motion: reduce`.
