import{P as g}from"./uZlA5ksK.js";function w(t){return`<script>
	import { ${t} } from 'svelte-fluid';
<\/script>

<${t} />`}function $(t){return`'${t.replace(/\\/g,"\\\\").replace(/\r/g,"\\r").replace(/\n/g,"\\n").replace(/\t/g,"\\t").replace(/'/g,"\\'")}'`}function l(t){return t===null||typeof t=="string"||typeof t=="number"||typeof t=="boolean"}function u(t){return/^[A-Za-z_$][\w$]*$/.test(t)?t:$(t)}function f(t,n=0){if(t===null)return"null";if(typeof t=="string")return $(t);if(typeof t=="number"||typeof t=="boolean")return String(t);const i="	".repeat(n),r="	".repeat(n+1);if(Array.isArray(t)){if(t.length===0)return"[]";if(t.every(l)&&t.length<=6){const s=`[${t.map(e=>f(e,0)).join(", ")}]`;if(s.length<=72)return s}return`[
${t.map(s=>`${r}${f(s,n+1)}`).join(`,
`)}
${i}]`}if(typeof t=="object"){const o=Object.entries(t).filter(([,e])=>e!==void 0);if(o.length===0)return"{}";if(o.every(([,e])=>l(e))&&o.length<=4){const e=`{ ${o.map(([c,p])=>`${u(c)}: ${f(p,0)}`).join(", ")} }`;if(e.length<=72)return e}return`{
${o.map(([e,c])=>`${r}${u(e)}: ${f(c,n+1)}`).join(`,
`)}
${i}}`}return String(t)}function y(t,n){return n===!0?t:n===!1?`${t}={false}`:typeof n=="number"?`${t}={${n}}`:typeof n=="string"?`${t}=${JSON.stringify(n)}`:`${t}={${f(n)}}`}function b(t){const n=g[t];return n?`<Fluid
${d(n.config).map(r=>"	"+r.replace(/\n/g,`
	`)).join(`
`)}
/>`:""}function d(t){return Object.entries(t).filter(([,n])=>n!==void 0).map(([n,i])=>y(n,i))}function j(t){const n=[];for(const[i,r]of Object.entries(t))typeof r=="string"&&/url$|image|mask|src/i.test(i)&&n.push(`<!-- Asset: serve the file for ${i} (${r}) from your static/ folder -->`);return n}function x(t,n=420){const i=b(t);if(!i)return"";const r=g[t],o=j(r.config),s=r.frame,e=(c,p)=>c.split(`
`).map(a=>"	".repeat(p)+a).join(`
`);if(s){const{containerShape:c,...p}=r.config,m=`			<Fluid
${["{containerShape}",...d(p)].map(h=>"				"+h.replace(/\n/g,`
				`)).join(`
`)}
			/>`;return["<script>","	import { Fluid } from 'svelte-fluid';","",`	const containerShape = ${f(c).replace(/\n/g,`
	`)};`,"<\/script>","",...o.length?[...o,""]:[],`<div style="width: 100%; height: ${n}px">`,`	<div style="width: 100%; height: 100%; display: grid; place-items: center; container-type: size; background: ${s.wallColor}">`,`		<div style="position: relative; width: min(100cqw, calc(100cqh * ${s.aspect})); aspect-ratio: ${s.aspect}">`,`			<svg viewBox={containerShape.viewBox.join(' ')} style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; fill: rgb(0 0 0 / 0.24); filter: blur(clamp(3px, 1.8cqh, 10px)); transform: translateY(clamp(2px, 1.4cqh, 7px))" aria-hidden="true">`,'				<path d={containerShape.d} fill-rule="evenodd" />',"			</svg>",m,"		</div>","	</div>","</div>"].join(`
`)}return["<script>","	import { Fluid } from 'svelte-fluid';","<\/script>","",...o.length?[...o,""]:[],`<div style="width: 100%; height: ${n}px">`,e(i,1),"</div>"].join(`
`)}export{x as a,f as c,w as p};
