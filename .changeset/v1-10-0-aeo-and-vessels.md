---
'svelte-fluid': minor
---

- Add opt-in `clipBackColor` config prop (Bucket A) to keep `backColor` strictly inside `containerShape` when `transparent` is enabled, leaving the exterior transparent
- Forward `transparent` on `PresetBaseProps` across shaped vessel presets (`Toroidal`, `FrozenSwirl`, `CircularFluid`, `AnnularFluid`, `FrameFluid`, `SvgPathFluid`, `LavaLamp`, `Venturi`) with automatic interior-clipped backdrop
- Tune `FrozenSwirl` saturation and swirl dynamics with Neutral tone mapping and MacCormack dye advection
- Replace bundled dithering bitmap with a procedural 64×64 tileable blue-noise PNG (Ulichney void-and-cluster) and cite Stam (1999, 2003) and Harris (GPU Gems Ch. 38, 2004)
- Ship `llms.txt` and compact `SKILL.md` (`./llms.txt`, `./SKILL.md` exports) inside the npm package and enrich top-level JSDoc and package keywords for coding agents
