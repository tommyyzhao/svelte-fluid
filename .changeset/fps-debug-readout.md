---
"svelte-fluid": patch
---

Debug frame-rate readout for local development. On `localhost`, `127.0.0.1` or `[::1]` with `?fps` in the page URL, every fluid canvas (`<Fluid>` and everything built on it, `InkPaper`, the `Liquid*` controls, `LiquidCaustics` and `EnamelText`) shows a small badge at its top-right corner with presented frames per second and solver steps per second, averaged over about a second. The switch is read once at page load. Anywhere else nothing is rendered and no timer runs. No prop or public API changes.
