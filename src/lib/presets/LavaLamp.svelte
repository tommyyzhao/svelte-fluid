<!--
  svelte-fluid — LavaLamp preset

  Visual intent: warm, slow-rising blobs inside a glass vessel on a
  light-silver canvas. Density is locked to zero in steady state so the
  blobs never fade; velocity dissipation is tiny so the lazy buoyant
  motion meanders rather than freezing. A roundedRect container with
  glass refraction sells the physical metaphor of a real lamp body.

  The pinned configuration lives in `registry.ts` (LAVA_LAMP_CONFIG); see
  that file's design notes and ADR-0040 for why. The rationale for the
  individual values is preserved in the registry comments.
-->

<script lang="ts" module>
	export type { LavaLampProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { LavaLampProps, FluidHandle } from '../engine/types.js';
	import { LAVA_LAMP_CONFIG } from './registry.js';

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
	}: LavaLampProps = $props();

	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	/** Imperative API forwarded to the inner Fluid. */
	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<Fluid
	bind:this={inner}
	{...LAVA_LAMP_CONFIG}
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
	backColor={backColor ?? LAVA_LAMP_CONFIG.backColor}
	transparent={transparent ?? LAVA_LAMP_CONFIG.transparent}
	clipBackColor={transparent ? true : undefined}
/>
