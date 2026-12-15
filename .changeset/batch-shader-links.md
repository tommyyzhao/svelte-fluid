---
'svelte-fluid': patch
---

Faster first load. Engines issue every shader link before waiting on any, so the browser compiles them in parallel. Components (`<Fluid>` and everything built on it, `MetaballButton`, `MetaballContainer`) no longer wait for links at all: where `KHR_parallel_shader_compile` is available they start rendering on the first frame after their shaders finish. Metaball surfaces compile only the look in use (glass links ~3x faster). With a cold shader cache (a first visit, or any visit after a browser update), main-thread stalls on the demo home page drop from about 4.1 s to 0.9 s, and the longest freeze from 3.9 s to 0.75 s; warm loads from 330 ms to 200 ms. Compile errors are still thrown, now when the link fails; a component whose deferred setup fails reports it through the frame-error path.
