<!--
  svelte-fluid — FrozenSwirl preset

  Visual intent: a single dramatic icy whirlpool contained in a circular
  vessel that spins itself out and comes to rest. High velocity
  dissipation freezes the motion fast, leaving a permanent crystalline
  curl on a deep navy backdrop.

  The pinned configuration lives in `registry.ts` (FROZEN_SWIRL_CONFIG); see
  that file and ADR-0040. High `velocityDissipation` with `densityDissipation: 0`
  and MacCormack dye advection freezes the initial swirl cleanly in place.
-->

<script lang="ts" module>
	export type { FrozenSwirlProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { FrozenSwirlProps, FluidHandle } from '../engine/types.js';
	import { FROZEN_SWIRL_CONFIG } from './registry.js';

	let {
		width,
		height,
		maxPixelRatio,
		maxFps,
		class: className,
		style,
		seed,
		lazy,
		splatOnHover = true,
		'aria-label': ariaLabel,
		backColor,
		transparent
	}: FrozenSwirlProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...FROZEN_SWIRL_CONFIG}
	{width}
	{height}
	{maxPixelRatio}
	{maxFps}
	class={className}
	{style}
	{seed}
	{lazy}
	{splatOnHover}
	aria-label={ariaLabel}
	backColor={backColor ?? FROZEN_SWIRL_CONFIG.backColor}
	transparent={transparent ?? FROZEN_SWIRL_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
