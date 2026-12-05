<!--
  svelte-fluid — TeslaValve preset

  Visual intent: a pulsed flame-salt jet through a passive Tesla-valve-like
  channel. Copper, potassium and sodium salts cycle through the inlet, glow as
  thermal emission, and cold isothermal walls remove heat (not salt). The
  channel is black under a glass cover, while the surrounding walls default to
  transparent so the valve sits seamlessly on any page surface.

  Honest note: this is a live incompressible throughflow visualization. It
  shows plausible routing, separation, and pocket recirculation cues, but it
  does not compute a reverse/forward pressure-drop ratio or real valve
  rectification.

  The pinned configuration lives in `registry.ts` (TESLA_VALVE_CONFIG).

  Transparent outer walls around the glass channel need markup: the canvas is
  transparent with borderless WebGL glass edges, backed by a static blurred
  shadow SVG so the valve floats cleanly above the surface at zero per-frame
  compositor cost. The nozzle matches the pipe mouth only at 3:1, so the stage
  letterboxes inside the frame. `class`, `style`, `width` and `height` apply to
  the frame, which fills its parent by default.
-->

<script lang="ts" module>
	export type { TeslaValveProps } from '../engine/types.js';
</script>

<script lang="ts">
	import Fluid from '../Fluid.svelte';
	import { forwardFluidHandle } from '../engine/performance-governor.js';
	import type { TeslaValveProps, FluidHandle } from '../engine/types.js';
	import { TESLA_VALVE_CONFIG } from './registry.js';
	// Separate import: registry.test.ts greps for the line above.
	import { TESLA_VALVE_FRAME } from './registry.js';

	let {
		width,
		height,
		maxPixelRatio,
		maxFps,
		class: className,
		style,
		seed,
		lazy,
		pointerInput = true,
		splatOnHover = true,
		'aria-label': ariaLabel,
		backColor,
		wallColor
	}: TeslaValveProps = $props();

	const valve = TESLA_VALVE_CONFIG.containerShape as { d: string; viewBox: [number, number, number, number] };
	const resolvedWall = $derived(wallColor ?? TESLA_VALVE_FRAME.wallColor);
	// Outer channel silhouette only (up to the first Z): the six wall islands stay
	// solid for an enclosing FluidBackground. ponytail: only the exact string
	// 'transparent' counts as see-through; 'rgba(0,0,0,0)' or '#0000' publish
	// nothing. Upgrade: resolve via getComputedStyle and test alpha === 0.
	const outline = $derived(resolvedWall === 'transparent' ? valve.d.slice(0, valve.d.indexOf('Z') + 1) : undefined);
	let inner = $state<{ handle: FluidHandle } | undefined>(undefined);

	export const handle: FluidHandle = forwardFluidHandle(() => inner?.handle);
</script>

<div
	class={className}
	style:--tv-wall={resolvedWall}
	style:--tv-aspect={TESLA_VALVE_FRAME.aspect}
	style:width={width != null ? `${width}px` : undefined}
	style:height={height != null ? `${height}px` : undefined}
	{style}
	data-teslavalve-frame
>
	<div
		class="tv-stage"
		data-fluid-exclude-path={outline}
		data-fluid-exclude-viewbox={outline ? valve.viewBox.join(' ') : undefined}
	>
		<!-- Static offset-blurred shadow cached once by the compositor (0 ms/frame at 120 Hz)
		     so the borderless glass valve floats cleanly above light and dark surfaces. -->
		<svg class="tv-shadow" viewBox={valve.viewBox.join(' ')} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
			<path d={valve.d} fill-rule="evenodd" />
		</svg>
		<Fluid
			bind:this={inner}
			{...TESLA_VALVE_CONFIG}
			{maxPixelRatio}
			{maxFps}
			{seed}
			{lazy}
			{pointerInput}
			{splatOnHover}
			aria-label={ariaLabel}
			backColor={backColor ?? TESLA_VALVE_CONFIG.backColor}
		/>
	</div>
</div>

<style>
	[data-teslavalve-frame] {
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
		container-type: size;
		background: var(--tv-wall);
	}
	.tv-stage {
		position: relative;
		width: min(100cqw, calc(100cqh * var(--tv-aspect)));
		aspect-ratio: var(--tv-aspect);
	}
	.tv-shadow {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		fill: rgb(0 0 0 / 0.24);
		filter: blur(clamp(3px, 1.8cqh, 10px));
		transform: translateY(clamp(2px, 1.4cqh, 7px));
	}
</style>
