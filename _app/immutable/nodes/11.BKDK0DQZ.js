import{a as m,f as g}from"../chunks/CHZSxb4J.js";import{p as f,f as w,t as b,a as F,g as y,c as o,u as C,s as e,r as t,n as S}from"../chunks/CQcXs6Ru.js";import{s as k}from"../chunks/DYqNFeEo.js";import{b as R}from"../chunks/g9kBWqyp.js";import{S as x,h as D,b as A}from"../chunks/D40dM2Ym.js";var W=g(`<!> <h1>Image distortion &amp; fluid reveal</h1> <p class="subtitle">Warp images with live Navier–Stokes fields (<code>&lt;FluidDistortion&gt;</code>) or wipe through a
	solid or tiled cover to reveal artwork beneath (<code>&lt;FluidReveal&gt;</code>).</p> <h2 id="distortion">Fluid image distortion</h2> <p><code>&lt;FluidDistortion&gt;</code> maps a fluid field onto UV displacement of <code>src</code>.
	Choose <code>distortionField="pressure"</code> (default: bulges and vortex dips), <code>"acceleration"</code> (warps only where flow curves or speeds up), or <code>"velocity"</code> (slides along streamlines).</p> <pre><code></code></pre> <h2 id="reveal">Fluid wipe-to-reveal</h2> <p><code>&lt;FluidReveal&gt;</code> uses fluid density as an opacity mask through a solid cover or <code>revealCoverImageUrl</code> (supporting <code>'cover'</code>, <code>'contain'</code>, and
	WebGL1-safe seamless <code>'tile'</code>). Under <code>prefers-reduced-motion: reduce</code>, the
	cover hides automatically so the content underneath is immediately visible.</p> <pre><code></code></pre> <h2 id="notes">Notes</h2> <ul><li><strong>Accessible naming.</strong> <code>FluidDistortion</code> has no <code>alt</code> prop — pass <code>posterAlt</code>, which sets both the live accessible name and the WebGL-unavailable fallback
		image <code>alt</code>.</li> <li><strong><code>distortionPower</code> vs <code>distortion</code>.</strong> <code>distortion</code> is
		the internal boolean mode flag; use <code>distortionPower</code> for warp strength and <code>intensity</code> for injected dye.</li> <li><strong>Non-interactive children.</strong> Both components draw their canvas above slotted children.
		Treat children as visual content, not clickable buttons or links. See full prop tables in <a>Components</a>.</li></ul>`,1);function G(l,c){f(c,!0);var a=W(),s=w(a);{let u=C(()=>[D({name:"Add WebGL fluid image distortion and wipe-to-reveal in Svelte 5",description:"Use FluidDistortion to warp served images with Navier-Stokes fields and FluidReveal to uncover slotted media via pointer strokes.",path:"/docs/recipes/image-distortion-reveal",steps:[{name:"Configure FluidDistortion with explicit dimensions",text:"Pass a served src URL, posterAlt for accessibility, explicit width/height (or a CSS-sized parent), distortionField, and distortionPower."},{name:"Configure FluidReveal over decorative children",text:"Wrap an image or graphic in <FluidReveal> with revealCoverColor or revealCoverImageUrl, revealSensitivity, and optional autoAnimate."}]}),A([{name:"Home",path:"/"},{name:"Docs",path:"/docs"},{name:"Image distortion & reveal",path:"/docs/recipes/image-distortion-reveal"}])]);x(s,{title:"Fluid Image Distortion & Wipe Reveal for Svelte 5 — svelte-fluid",description:"Warp images with WebGL fluid pressure, acceleration, or velocity fields using FluidDistortion, or wipe away solid and tiled covers with FluidReveal in Svelte 5.",markdownHref:"/docs/recipes/image-distortion-reveal.md",get jsonLd(){return y(u)}})}var i=e(s,10),p=o(i);p.textContent=`<script lang="ts">
  import { FluidDistortion } from 'svelte-fluid';
<\/script>

<FluidDistortion
  src="/hero.jpg"
  posterAlt="Interactive fluid-warped photograph"
  width={640}
  height={360}
  distortionField="pressure"
  distortionPower={0.4}
  intensity={24}
/>`,t(i);var r=e(i,6),v=o(r);v.textContent=`<script lang="ts">
  import { FluidReveal } from 'svelte-fluid';
<\/script>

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
</div>`,t(r);var d=e(r,4),n=e(o(d),4),h=e(o(n),2);S(),t(n),t(d),b(()=>k(h,"href",`${R??""}/docs/components#fluiddistortion`)),m(l,a),F()}export{G as component};
