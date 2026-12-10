import{a as r,t as c,f as L}from"../chunks/CHZSxb4J.js";import{p as x,f as $,t as q,a as _,g as G,c as a,u as S,s as t,n,r as l}from"../chunks/CQcXs6Ru.js";import{s as C}from"../chunks/DYqNFeEo.js";import{b as z}from"../chunks/g9kBWqyp.js";import{F as P}from"../chunks/CR2yHvkp.js";import{M as v}from"../chunks/BpactaK-.js";import{S as W,h as N,b as R}from"../chunks/D40dM2Ym.js";var U=L(`<!> <h1>Liquid glass &amp; metaball buttons</h1> <p class="subtitle">Native <code>&lt;button&gt;</code> and <code>&lt;a href&gt;</code> controls on the shared WebGL2 host
	context, with automatic plain-control fallback and <code>prefers-reduced-motion</code> support.</p> <div class="live-row svelte-ptt0ii"><!> <!> <!></div> <h2 id="fluid-button">Liquid-glass FluidButton</h2> <p><code>&lt;FluidButton&gt;</code> renders a real button (or anchor when <code>href</code> is set) with
	Snell's-law bezel refraction, chromatic dispersion, and an optional Navier–Stokes fluid core. Use <code>fluid=&#123;false&#125;</code> on repeated utility actions to keep GPU cost near zero.</p> <pre><code></code></pre> <h2 id="metaball-button">Capillary MetaballButton</h2> <p><code>&lt;MetaballButton&gt;</code> simulates a deforming droplet with Rayleigh–Lamb capillary modes
	and Plateau–Rayleigh neck pinch-off recoil across four looks (<code>glass</code>, <code>mercury</code>, <code>gel</code>, <code>fluid</code>) and four physical materials (<code>water</code>, <code>mercury</code>, <code>jelly</code>, <code>honey</code>).</p> <pre><code></code></pre> <h2 id="notes">Notes</h2> <ul><li><strong>Shared WebGL2 host.</strong> Every <code>FluidButton</code> and <code>MetaballButton</code> shares one WebGL2 context, so pages with many buttons never hit the browser context limit.</li> <li><strong>Legibility on bright backdrops.</strong> Raise <code>glassAlpha</code> (0.3–0.5) and <code>frostiness</code> (px) when button labels sit over high-contrast imagery.</li> <li><strong>Prefer over LiquidButton.</strong> <code>LiquidButton</code> is deprecated in favour of <code>FluidButton</code>. See all props in <a>Components</a>.</li></ul>`,1);function I(B,y){x(y,!0);var u=U(),p=$(u);{let e=S(()=>[N({name:"Build liquid-glass and metaball buttons in Svelte 5",description:"Use FluidButton and MetaballButton for refracting liquid-glass and capillary droplet controls with native button/link semantics and automatic WebGL fallback.",path:"/docs/recipes/liquid-glass-buttons",steps:[{name:"Use FluidButton for glass-bezel buttons and links",text:'Render <FluidButton variant="primary"> for hero actions or <FluidButton fluid={false} shape="circle" size="icon" aria-label="..."> for dense toolbars.'},{name:"Use MetaballButton for deforming droplet controls",text:'Choose look ("glass", "mercury", "gel", or "fluid") and material ("water", "mercury", "jelly", or "honey") with attract/repel cursor interaction.'}]}),R([{name:"Home",path:"/"},{name:"Docs",path:"/docs"},{name:"Liquid glass & metaball buttons",path:"/docs/recipes/liquid-glass-buttons"}])]);W(p,{title:"Liquid Glass & Metaball Buttons for Svelte 5 — svelte-fluid",description:"Build Snell-refracting liquid-glass buttons (FluidButton) and Rayleigh-Lamb capillary metaball buttons (MetaballButton) in Svelte 5 on a shared WebGL2 context.",markdownHref:"/docs/recipes/liquid-glass-buttons.md",get jsonLd(){return G(e)}})}var i=t(p,6),m=a(i);P(m,{variant:"primary",motion:"ambient",children:(e,g)=>{n();var o=c("FluidButton");r(e,o)},$$slots:{default:!0}});var b=t(m,2);v(b,{look:"glass",material:"water",cursorMode:"attract",pinchOff:!0,children:(e,g)=>{n();var o=c("Metaball Glass");r(e,o)},$$slots:{default:!0}});var M=t(b,2);v(M,{look:"mercury",material:"mercury",cursorMode:"attract",pinchOff:!0,children:(e,g)=>{n();var o=c("Chrome");r(e,o)},$$slots:{default:!0}}),l(i);var s=t(i,6),k=a(s);k.textContent=`<script lang="ts">
  import { FluidButton } from 'svelte-fluid';
  let count = $state(0);
<\/script>

<!-- Hero button with live Navier-Stokes fluid behind refracting glass -->
<FluidButton variant="primary" motion="ambient" onclick={() => count++}>
  Clicks: {count}
</FluidButton>

<!-- Dense toolbar icon button: glass optics with zero WebGL simulation cost -->
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play" onclick={() => count++}>
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
</FluidButton>`,l(s);var d=t(s,6),w=a(d);w.textContent=`<script lang="ts">
  import { MetaballButton } from 'svelte-fluid';
<\/script>

<MetaballButton look="glass" material="water" cursorMode="attract" pinchOff>
  Liquid Glass
</MetaballButton>

<MetaballButton look="mercury" material="mercury" cursorMode="attract" pinchOff>
  Chrome
</MetaballButton>

<MetaballButton look="gel" material="jelly" accent="#2484f5">
  Tinted Gel
</MetaballButton>`,l(d);var f=t(d,4),h=t(a(f),4),F=t(a(h),6);n(),l(h),l(f),q(()=>C(F,"href",`${z??""}/docs/components#fluidbutton`)),r(B,u),_()}export{I as component};
