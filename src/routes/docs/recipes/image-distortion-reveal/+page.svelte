<script lang="ts">
	import { base } from '$app/paths';
	import SeoHead from '../../../components/SeoHead.svelte';
	import { breadcrumbGraph, howToNode } from '../../../components/seo.js';

	const SCRIPT_OPEN = '<' + 'script lang="ts">';
	const SCRIPT_CLOSE = '</' + 'script>';

	const DISTORTION_SNIPPET = `${SCRIPT_OPEN}
  import { FluidDistortion } from 'svelte-fluid';
${SCRIPT_CLOSE}

<FluidDistortion
  src="/hero.jpg"
  posterAlt="Interactive fluid-warped photograph"
  width={640}
  height={360}
  distortionField="pressure"
  distortionPower={0.4}
  intensity={24}
/>`;

	const REVEAL_SNIPPET = `${SCRIPT_OPEN}
  import { FluidReveal } from 'svelte-fluid';
${SCRIPT_CLOSE}

<div style="width: 100%; height: 360px">
  <FluidReveal
    revealCoverImageUrl="/reveal-damask.svg"
    revealCoverFit="tile"
    revealSensitivity={1.5}
    fadeSpeed={0.992}
    autoAnimate
  >
    <img src="/hero.jpg" alt="Artwork beneath reveal cover" style="width: 100%; height: 100%; object-fit: cover" />
  </FluidReveal>
</div>`;
</script>

<SeoHead
	title="Fluid Image Distortion & Wipe Reveal for Svelte 5 — svelte-fluid"
	description="Warp images with WebGL fluid pressure, acceleration, or velocity fields using FluidDistortion, or wipe away solid and tiled covers with FluidReveal in Svelte 5."
	markdownHref="/docs/recipes/image-distortion-reveal.md"
	jsonLd={[
		howToNode({
			name: 'Add WebGL fluid image distortion and wipe-to-reveal in Svelte 5',
			description:
				'Use FluidDistortion to warp served images with Navier-Stokes fields and FluidReveal to uncover slotted media via pointer strokes.',
			path: '/docs/recipes/image-distortion-reveal',
			steps: [
				{
					name: 'Configure FluidDistortion with explicit dimensions',
					text: 'Pass a served src URL, posterAlt for accessibility, explicit width/height (or a CSS-sized parent), distortionField, and distortionPower.'
				},
				{
					name: 'Configure FluidReveal over decorative children',
					text: 'Wrap an image or graphic in <FluidReveal> with revealCoverColor or revealCoverImageUrl, revealSensitivity, and optional autoAnimate.'
				}
			]
		}),
		breadcrumbGraph([
			{ name: 'Home', path: '/' },
			{ name: 'Docs', path: '/docs' },
			{ name: 'Image distortion & reveal', path: '/docs/recipes/image-distortion-reveal' }
		])
	]}
/>

<h1>Image distortion &amp; fluid reveal</h1>
<p class="subtitle">
	Warp images with live Navier–Stokes fields (<code>&lt;FluidDistortion&gt;</code>) or wipe through a
	solid or tiled cover to reveal artwork beneath (<code>&lt;FluidReveal&gt;</code>).
</p>

<h2 id="distortion">Fluid image distortion</h2>

<p>
	<code>&lt;FluidDistortion&gt;</code> maps a fluid field onto UV displacement of <code>src</code>.
	Choose <code>distortionField="pressure"</code> (default: bulges and vortex dips),
	<code>"acceleration"</code> (warps only where flow curves or speeds up), or
	<code>"velocity"</code> (slides along streamlines).
</p>

<pre><code>{DISTORTION_SNIPPET}</code></pre>

<h2 id="reveal">Fluid wipe-to-reveal</h2>

<p>
	<code>&lt;FluidReveal&gt;</code> uses fluid density as an opacity mask through a solid cover or
	<code>revealCoverImageUrl</code> (supporting <code>'cover'</code>, <code>'contain'</code>, and
	WebGL1-safe seamless <code>'tile'</code>). Under <code>prefers-reduced-motion: reduce</code>, the
	cover hides automatically so the content underneath is immediately visible.
</p>

<pre><code>{REVEAL_SNIPPET}</code></pre>

<h2 id="notes">Notes</h2>

<ul>
	<li>
		<strong>Accessible naming.</strong> <code>FluidDistortion</code> has no <code>alt</code> prop — pass
		<code>posterAlt</code>, which sets both the live accessible name and the WebGL-unavailable fallback
		image <code>alt</code>.
	</li>
	<li>
		<strong><code>distortionPower</code> vs <code>distortion</code>.</strong> <code>distortion</code> is
		the internal boolean mode flag; use <code>distortionPower</code> for warp strength and
		<code>intensity</code> for injected dye.
	</li>
	<li>
		<strong>Non-interactive children.</strong> Both components draw their canvas above slotted children.
		Treat children as visual content, not clickable buttons or links. See full prop tables in
		<a href="{base}/docs/components#fluiddistortion">Components</a>.
	</li>
</ul>
