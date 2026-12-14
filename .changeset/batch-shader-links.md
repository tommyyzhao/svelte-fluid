---
'svelte-fluid': patch
---

Faster first load: engines now issue every shader link before waiting on any link status, so the browser compiles them in parallel instead of one at a time. With a cold shader cache (a first visit, or any visit after a browser update), main-thread stalls on the demo home page drop from about 4.3 s to 1.3 s. Compile errors are still thrown from the same calls, now reported when the link fails.
