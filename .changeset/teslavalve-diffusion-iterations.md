---
"svelte-fluid": patch
---

`TeslaValve`: the temperature field's implicit diffusion runs 3 Jacobi iterations per step instead of 11. The solve is warm-started from the previous field and is already converged at 3: presented pixels differ from 11 iterations by at most one 8-bit level, and velocity and salt dye are bit-identical. This cuts the preset's largest per-step pass by about two thirds.
