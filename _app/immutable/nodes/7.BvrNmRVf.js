import{a as H,f as ie,d as Be,b as ro,k as Gt,c as Zo,t as oe,e as Jo}from"../chunks/CHZSxb4J.js";import{p as pe,al as I,aa as Qo,b as Ot,ak as re,t as le,a as fe,g as x,c as m,ab as P,s as u,am as yt,r as g,u as Te,f as io,k as es,n as z}from"../chunks/CQcXs6Ru.js";import{s as he}from"../chunks/Deh6TSIZ.js";import{g as be,S as We,b as Se,C as Fe,r as ts,s as ne,a as no}from"../chunks/DYqNFeEo.js";import{b as ue}from"../chunks/g9kBWqyp.js";import{F as Ee}from"../chunks/CR2yHvkp.js";import{S as He,r as se,d as ae,e as Le,p as It,f as os,O as ss,g as rs,h as Xt,M as Me}from"../chunks/BpactaK-.js";import{o as xe}from"../chunks/CEyJ4v2W.js";import{s as Ae}from"../chunks/CQxtHUOw.js";import{b as X}from"../chunks/Bua3rMp2.js";import{p as V,r as ye}from"../chunks/BDkks6oX.js";import{M as is,x as ds,y as ns,m as wt,a as ao,d as bt,t as co,u as lo,n as j,b as uo,k as as,J as ho,o as po,e as fo,z as cs,w as vo,r as xt,c as jt,s as ft,S as ls,T as us,l as hs,j as vt,i as Vt}from"../chunks/Bi_Yfr52.js";import{c as mo,L as Ne,d as ps,m as fs}from"../chunks/BGMiNDqt.js";import{e as vs}from"../chunks/CXvBdJ2J.js";import{c as ms,a as gs}from"../chunks/BX3StmzU.js";import{i as go}from"../chunks/BMWn2iTz.js";import{S as bs,t as xs,b as ys}from"../chunks/D40dM2Ym.js";const Re=32,ws=2*Re,Es=512,Ts=2048,Ss=60,Et=.0028,bo=1.6,ks=Math.ceil(bo/Et)+30;function xo(d){const e=Math.min(bo,Math.max(0,d.water)*4+.3);return(d.delay??0)+Math.min(ks,Math.ceil(e/Et)+30)}function _s(d){return[d.x,d.y,d.r,d.water,d.vx??0,d.vy??0,d.hard??0,d.delay??0].every(Number.isFinite)&&d.pigment?.length===4&&d.pigment.every(Number.isFinite)&&d.r>0}class Rs{items=[];wetSteps=0;get size(){return this.items.length}push(e){let t=0;for(const o of e){if(this.items.length>=Es)break;if(!_s(o))continue;const s={...o,pigment:o.pigment.map(r=>Math.max(0,r)),water:Math.max(0,o.water),delay:Math.min(Ss,Math.max(0,Math.round(o.delay??0)))};this.items.push(s),this.wetSteps=Math.max(this.wetSteps,xo(s)),t++}return t}take(){const e=[],t=[];for(const o of this.items)(o.delay??0)<=0&&e.length<ws?e.push(o):t.push(o.delay?{...o,delay:o.delay-1}:o);return this.items=t,e}tick(){this.wetSteps=Math.max(0,this.wetSteps-1),this.wetSteps===0&&this.items.length&&(this.wetSteps=1)}get wet(){return this.wetSteps>0||this.items.length>0}clear(){this.items=[],this.wetSteps=0}}class Cs{dabs=[];record(e){for(const o of e)this.dabs.push({...o,delay:0});const t=this.dabs.length-Ts;t>0&&this.dabs.splice(0,t)}batches(){const e=[];for(let t=0;t<this.dabs.length;t+=Re)e.push(this.dabs.slice(t,t+Re));return e}get size(){return this.dabs.length}clear(){this.dabs=[]}}const Ce=(d,e)=>{const t=[0,0,0,0];return t[Math.max(0,Math.min(3,d|0))]=e,t};function Fs(d,e,t,o){const s=wt(o),r=s()*6.28,n=.62+.2*s(),i=.08+.12*s(),a=[],c=Math.min(1,Math.max(.4,Math.min(d,e*1.6)/900)),h=Math.max(70,Math.min(240,Math.ceil(.8*d/(5*c))));for(let p=0;p<h;p++){const l=p/(h-1),f=Math.sin(Math.PI*Math.min(1,l*1.15))*.75+.2;a.push({x:d*(.1+.8*l),y:e*(n+.1*Math.sin(l*5.2+r)-i*l),r:(8+20*f)*c,water:.12+.12*f,pigment:Ce(t,.05*f),vx:2.2,vy:0,hard:.55})}return a}function Ls(d,e,t,o,s,r,n=0){const i=wt(r),a=[{x:d,y:e,r:t*.55,water:.8,pigment:Ce(o,s),hard:.3,delay:n}];for(let c=0;c<9;c++){const h=c/9*Math.PI*2+i()*.6,p=t*(.35+i()*.3);a.push({x:d+Math.cos(h)*p,y:e+Math.sin(h)*p*.8,r:t*(.3+i()*.2),water:.55,pigment:Ce(o,s*.7),hard:.3,delay:n})}return a}function As(d,e){let t=[],o=[];for(const s of d)e(s)?o.push(s):o=[],o.length>t.length&&(t=o.slice());return t}function Ms(d,e,t,o,s){const r=wt(o^2654435769),n=t>1?1:0,i=Math.max(30,Math.min(d,e)*(.18+.06*r())),a=As(Fs(d,e,0,o),s),c=Ls(d*(.2+.6*r()),e*(.3+.4*r()),i,n,.08,o+1,20);return[...a.length>=12?a:[],...s(c[0])?c.filter(s):[]]}const Ps=(d,e,t)=>d.x+d.r>e.x-t&&d.x-d.r<e.x+e.w+t&&d.y+d.r>e.y-t&&d.y-d.r<e.y+e.h+t;function Ds(d,e,t,o,s=[],r=0){if(t<1||d<8||e<8)return[];let n=[],i=-1;for(let a=0;a<8;a++){const c=Ms(d,e,t,o+a*7919,l=>!s.some(f=>Ps(l,f,r))),h=c.filter(l=>l.delay).length,p=c.length+(h?100:0);if(p>i&&(n=c,i=p),!s.length)break}return n}function Bs(d,e,t){const o=d.trim().split(/\s+/),s=(r,n)=>{if(!r)return 0;const i=Number.parseFloat(r);return!Number.isFinite(i)||i<=0?0:r.endsWith("%")?i/100*n:i};return{x:s(o[0],e),y:s(o[1]??o[0],t)}}function Us(d,e,t=null){const o=d.h/2+5,s=d.y+d.h/2,r=d.x+d.h/2,n=Math.max(r,d.x+d.w-d.h/2),i=Math.PI*o*.5,a=i*2+(n-r),c=E=>{let y=E*a;if(y<i){const w=Math.PI-y/i*(Math.PI/2);return{x:r+Math.cos(w)*o,y:s+Math.sin(w)*o}}if(y-=i,y<n-r)return{x:r+y,y:s+o};const T=Math.PI/2-(y-(n-r))/i*(Math.PI/2);return{x:n+Math.cos(T)*o,y:s+Math.sin(T)*o}},p=Math.min(1,Math.max(0,((t??r)-(r-o))/(n-r+2*o))),l=[],f=14;for(let E=0;E<f;E++){const y=(E+1)/f,T=1-.6*y;for(const w of[-1,1]){const v=p+w*y*Math.max(p,1-p);v<0||v>1||l.push({...c(v),r:10*T+5,water:.45*T,pigment:Ce(e,.2*T),hard:.4,delay:Math.round(E*1.7)})}}return l}function zs(d,e,t){const o=new Map;let s=0,r=0;const n=a=>{const c=t();if(c.channels<1)return;const h=d.getBoundingClientRect(),p=a.timeStamp;r&&p-r>700&&(s=(s+1)%c.channels),r=p;const l=c.channel>=0?Math.min(c.channel,c.channels-1):s%c.channels;let f=o.get(a.pointerId);if(!f&&o.size>is)return;const E=a.getCoalescedEvents?.()??[],y=[];for(const T of ds(E.length?E:[a],ns)){const w=T.clientX-h.left,v=T.clientY-h.top;if(!Number.isFinite(w)||!Number.isFinite(v))continue;const L=T.buttons!==0||T.pointerType!=="mouse",S=T.pointerType==="mouse"?L?.6:.25:T.pointerType==="pen"?Math.max(.15,Math.min(1,T.pressure||.5)):.5,b=c.size/23*(7+16*S);if(!f){f={x:w,y:v,carry:0},o.set(a.pointerId,f);continue}const F=w-f.x,B=v-f.y,_=Math.hypot(F,B);if(_>200){f.x=w,f.y=v;continue}const k=Math.max(1,b*.3);f.carry+=_;const U=.05*S;for(;f.carry>=k;){f.carry-=k;const M=1-f.carry/Math.max(_,.001);y.push({x:f.x+F*M,y:f.y+B*M,r:b,water:(.09+.12*S)*c.water,pigment:Ce(l,U),vx:F*.12,vy:B*.12,hard:.55})}f.x=w,f.y=v}y.length&&e(y)},i=a=>{o.delete(a.pointerId)};return d.addEventListener("pointermove",n),d.addEventListener("pointerleave",i),d.addEventListener("pointercancel",i),d.addEventListener("pointerup",i),()=>{d.removeEventListener("pointermove",n),d.removeEventListener("pointerleave",i),d.removeEventListener("pointercancel",i),d.removeEventListener("pointerup",i)}}const Kt=4,yo=Object.freeze({paper:"#f4ecdc",pigments:["#2549a8","#e7b112","#b8325a","#2e8a5a"],brush:{size:23,water:1,pigment:-1},seed:1}),qs=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;function ze(d){return typeof d=="string"&&qs.test(d.trim())}const Pe=d=>typeof d=="number"&&Number.isFinite(d),mt=(d,e,t)=>Math.min(t,Math.max(e,d));function ke(d,e={}){const t={...d,pigments:[...d.pigments],brush:{...d.brush}};if(ze(e.paper)&&(t.paper=e.paper.trim()),Array.isArray(e.pigments)){const s=e.pigments.filter(ze).map(r=>r.trim()).slice(0,Kt);s.length&&(t.pigments=s)}const o=e.brush;return o&&(Pe(o.size)&&o.size>0&&(t.brush.size=mt(o.size,2,120)),Pe(o.water)&&o.water>=0&&(t.brush.water=mt(o.water,.1,3)),o.pigment===null?t.brush.pigment=-1:Pe(o.pigment)&&(t.brush.pigment=o.pigment<0?-1:mt(Math.floor(o.pigment),0,Kt-1))),Pe(e.seed)&&(t.seed=Math.floor(e.seed)>>>0),t}const Ws=`#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main() {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}`,de=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform vec2 texel;
`,Ge=`
uniform sampler2D uResist;
uniform float uResistScale;
float resistAt(vec2 uv) { return clamp(0.5 - texture(uResist, uv).r * uResistScale, 0.0, 1.0); }
`,Hs=`
float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
	float s = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		s += a * vnoise(p);
		p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.0;
		a *= 0.5;
	}
	return s / 0.9375;
}
// Cold-press paper: a rounded tooth (felt marks, ~7 CSS px) plus short, fine
// fibres. Each fibre layer's direction wanders with position (domain-warped
// angle) so no family of parallel strokes forms; a fixed angle reads as hatching.
float paperHeight(vec2 css, float seed) {
	float tooth = fbm(css / 7.0 + seed);
	float fibres = 0.0;
	for (int k = 0; k < 4; k++) {
		float th = 6.2832 * vnoise(css / 23.0 + float(k) * 7.3 + seed);
		vec2 dir = vec2(cos(th), sin(th));
		vec2 q = vec2(dot(css, dir), dot(css, vec2(-dir.y, dir.x)));
		float n = vnoise(q * vec2(0.16, 1.4) + float(k) * 31.7 + seed);
		fibres += pow(1.0 - abs(2.0 * n - 1.0), 14.0);
	}
	return clamp(0.86 * tooth + 0.05 * fibres + 0.05, 0.0, 1.0);
}
`,Yt=`${de}${Hs}
uniform vec2 cssPerTexel;
uniform float cssHeight;
uniform float seed;
out vec4 o;
void main() {
	vec2 css = vec2(gl_FragCoord.x * cssPerTexel.x, cssHeight - gl_FragCoord.y * cssPerTexel.y);
	float e = max(cssPerTexel.x, 0.5);
	float h = paperHeight(css, seed);
	float hx = paperHeight(css + vec2(e, 0.0), seed);
	float hy = paperHeight(css - vec2(0.0, e), seed);
	vec2 slope = vec2(hx - h, hy - h) / e;
	// Sizing is uneven at the felt-mark scale: water feathers along clumps.
	float perm = 0.35 + 1.3 * fbm(css / 13.0 + seed * 3.1);
	o = vec4(h, clamp(slope * 0.5 + 0.5, 0.0, 1.0), clamp(perm / 1.7, 0.0, 1.0));
}`,ge=32,Ns=`${de}${Ge}
uniform sampler2D uVel, uWater, uSusp, uPaper;
uniform vec4 uA[${ge}]; // x, y (uv), radius (uv y), water
uniform vec4 uB[${ge}]; // pigment per channel
uniform vec4 uC[${ge}]; // vx, vy (texels/step), hardness, -
uniform int uCount;
uniform float uAspect;
layout(location = 0) out vec2 oVel;
layout(location = 1) out float oWater;
layout(location = 2) out vec4 oSusp;
void main() {
	vec2 vel = texture(uVel, vUv).xy;
	float water = texture(uWater, vUv).r;
	vec4 susp = texture(uSusp, vUv);
	float h = texture(uPaper, vUv).r;
	float free = 1.0 - resistAt(vUv);
	for (int i = 0; i < ${ge}; i++) {
		if (i >= uCount) break;
		vec2 d = vUv - uA[i].xy;
		d.x *= uAspect;
		// Bristles leave a ragged edge: the paper tooth catches the brush.
		float r = length(d) / (uA[i].z * (0.9 + 0.25 * h));
		float f = (1.0 - smoothstep(uC[i].z, 1.0, r)) * free;
		vel += uC[i].xy * f;
		water += uA[i].w * f;
		susp += uB[i] * f;
	}
	oVel = vel;
	oWater = min(water, 1.6);
	oSusp = susp;
}`,Gs=`${de}${Ge}
uniform sampler2D uVel, uWater;
uniform float uDamp;
out vec2 o;
void main() {
	vec2 v = texture(uVel, vUv).xy;
	vec2 a = texture(uVel, vUv - v * texel).xy * uDamp;
	float w = texture(uWater, vUv).r;
	// Water only flows where the sheet is wet; dry paper is a no-slip floor.
	o = a * smoothstep(0.03, 0.2, w) * (1.0 - resistAt(vUv));
}`,Os=`${de}
uniform sampler2D uVel;
out float o;
void main() {
	float L = texture(uVel, vUv - vec2(texel.x, 0.0)).y;
	float R = texture(uVel, vUv + vec2(texel.x, 0.0)).y;
	float B = texture(uVel, vUv - vec2(0.0, texel.y)).x;
	float T = texture(uVel, vUv + vec2(0.0, texel.y)).x;
	o = 0.5 * (R - L - T + B);
}`,Is=`${de}
uniform sampler2D uVel, uCurl;
uniform float uStrength;
out vec2 o;
void main() {
	float L = texture(uCurl, vUv - vec2(texel.x, 0.0)).r;
	float R = texture(uCurl, vUv + vec2(texel.x, 0.0)).r;
	float B = texture(uCurl, vUv - vec2(0.0, texel.y)).r;
	float T = texture(uCurl, vUv + vec2(0.0, texel.y)).r;
	float C = texture(uCurl, vUv).r;
	vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
	f = f / (length(f) + 1e-4) * uStrength * C;
	f.y = -f.y;
	o = texture(uVel, vUv).xy + f;
}`,Xs=`${de}
uniform sampler2D uVel;
out float o;
void main() {
	float L = texture(uVel, vUv - vec2(texel.x, 0.0)).x;
	float R = texture(uVel, vUv + vec2(texel.x, 0.0)).x;
	float B = texture(uVel, vUv - vec2(0.0, texel.y)).y;
	float T = texture(uVel, vUv + vec2(0.0, texel.y)).y;
	o = 0.5 * (R - L + T - B);
}`,js=`${de}
uniform sampler2D uP, uDiv;
uniform float uScale;
out float o;
void main() {
	float L = texture(uP, vUv - vec2(texel.x, 0.0)).r;
	float R = texture(uP, vUv + vec2(texel.x, 0.0)).r;
	float B = texture(uP, vUv - vec2(0.0, texel.y)).r;
	float T = texture(uP, vUv + vec2(0.0, texel.y)).r;
	o = 0.25 * ((L + R + B + T) * uScale - texture(uDiv, vUv).r);
}`,Vs=`${de}
uniform sampler2D uP, uDiv;
uniform float uScale;
out float o;
float inner(vec2 uv) {
	float L = texture(uP, uv - vec2(texel.x, 0.0)).r;
	float R = texture(uP, uv + vec2(texel.x, 0.0)).r;
	float B = texture(uP, uv - vec2(0.0, texel.y)).r;
	float T = texture(uP, uv + vec2(0.0, texel.y)).r;
	return 0.25 * ((L + R + B + T) * uScale - texture(uDiv, uv).r);
}
vec2 center(vec2 uv) { return clamp(uv, 0.5 * texel, vec2(1.0) - 0.5 * texel); }
void main() {
	float L = inner(center(vUv - vec2(texel.x, 0.0)));
	float R = inner(center(vUv + vec2(texel.x, 0.0)));
	float B = inner(center(vUv - vec2(0.0, texel.y)));
	float T = inner(center(vUv + vec2(0.0, texel.y)));
	o = 0.25 * (L + R + B + T - texture(uDiv, vUv).r);
}`,Ks=`${de}
uniform sampler2D uP, uVel, uWater;
uniform float uEta;
out vec2 o;
void main() {
	vec2 dx = vec2(texel.x, 0.0);
	vec2 dy = vec2(0.0, texel.y);
	vec2 gp = 0.5 * vec2(texture(uP, vUv + dx).r - texture(uP, vUv - dx).r, texture(uP, vUv + dy).r - texture(uP, vUv - dy).r);
	vec2 gw = 0.5 * vec2(texture(uWater, vUv + dx).r - texture(uWater, vUv - dx).r, texture(uWater, vUv + dy).r - texture(uWater, vUv - dy).r);
	float w = texture(uWater, vUv).r;
	o = (texture(uVel, vUv).xy - gp - uEta * gw) * smoothstep(0.03, 0.2, w);
}`,Ys=`${de}${Ge}
uniform sampler2D uVel, uWater, uSusp, uDep, uPaper;
uniform float uDiffuse, uHold, uPin, uEvap, uEdgeEvap, uWetDry;
uniform vec4 uSettle, uGran, uLift;
layout(location = 0) out float oWater;
layout(location = 1) out vec4 oSusp;
layout(location = 2) out vec4 oDep;

float wAt(vec2 uv) { return texture(uWater, uv).r; }

void main() {
	vec2 v = texture(uVel, vUv).xy;
	vec2 back = vUv - v * texel;
	float w = texture(uWater, back).r;
	vec4 g = texture(uSusp, back);

	float wc = wAt(vUv);
	vec4 gc = texture(uSusp, vUv);
	vec4 pc = texture(uPaper, vUv);
	float rc = resistAt(vUv);
	vec4 cc = gc / max(wc, 0.02);
	float dw = 0.0;
	vec4 dg = vec4(0.0);
	// Isotropic 8-neighbour stencil (axis 4 : diagonal 1, same total rate as
	// the 4-neighbour one). With only axis neighbours, a diagonal cell sees
	// two wet neighbours and the pinned front outruns itself along diagonals:
	// blooms dry as squares.
	vec2 offs[8] = vec2[8](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0),
		vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0));
	for (int i = 0; i < 8; i++) {
		vec2 uv = vUv + offs[i] * texel;
		float k = i < 4 ? 0.8 : 0.2;
		float wn = wAt(uv);
		float perm = 0.5 * (pc.a + texture(uPaper, uv).a) * (1.0 - resistAt(uv)) * (1.0 - rc);
		// Contact-line pinning: water only invades dry paper under a real head
		// (uPin); inside the wet region it levels above the fibres' hold.
		float thr = min(wn, wc) < 0.005 ? uPin : uHold;
		float F = k * uDiffuse * perm * (max(wn - thr, 0.0) - max(wc - thr, 0.0));
		vec4 gn = texture(uSusp, uv);
		dw += F;
		dg += F > 0.0 ? F * gn / max(wn, 0.02) : F * cc;
	}
	// Deegan's coffee ring: evaporation flux peaks at a pinned contact line, so
	// cells near dry paper (or a resist) lose water faster; the interior levels
	// toward them and the pigment it carries stays at the rim.
	float edge = 0.0;
	for (int i = 0; i < 8; i++) {
		float a = float(i) * 0.7854;
		vec2 uv = vUv + 2.5 * texel * vec2(cos(a), sin(a));
		edge += max(step(wAt(uv), 0.005), resistAt(uv));
	}
	float evap = uEvap * (1.0 + uEdgeEvap * edge * 0.125);
	float wn = max(w + dw - evap, 0.0) * (1.0 - step(0.5, rc));
	g = max(g + dg, 0.0);

	vec4 d = texture(uDep, vUv);
	float h = pc.r;
	float dryness = 1.0 - smoothstep(0.0, uWetDry, wn);
	vec4 rate = clamp(uSettle * (1.0 + uGran * (0.5 - h) * 1.5) + dryness, 0.0, 1.0);
	vec4 down = g * rate;
	vec4 up = d * uLift * smoothstep(uWetDry, 0.5, wn);
	oWater = wn;
	oSusp = g - down + up;
	oDep = d + down - up;
}`,$s=`${de}
uniform sampler2D uSrc;
uniform vec2 uScale, uOffset;
out vec4 o;
void main() {
	vec2 uv = vUv * uScale + uOffset;
	o = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))) ? vec4(0.0) : texture(uSrc, uv);
}`,Zs=`${de}${Ge}
uniform sampler2D uSusp, uDep, uWater, uPaperHi;
uniform vec4 uK[12];
uniform vec4 uS;
uniform vec4 uGran;
uniform vec4 uPaperR[3];
uniform vec4 uCmf[9];
uniform mat3 uXyzToRgb;
uniform vec3 uWhite; // per-channel correction: exact paper token / K–M paper
uniform vec2 uSimTexel;
out vec4 o;

const float WET_DARKEN = 0.06;
const float RELIEF = 0.07;
const float SHEEN = 0.05;

vec4 overPaper(vec4 K, float S, vec4 Rg) {
	float s = max(S, 1e-4);
	vec4 a = 1.0 + K / s;
	vec4 b = max(sqrt(a * a - 1.0), 1e-3);
	vec4 e = exp(-2.0 * b * s);
	vec4 t = (1.0 - e) / (1.0 + e);
	vec4 d = a * t + b;
	vec4 R = t / d;
	vec4 T = 2.0 * b * sqrt(e) / ((1.0 + e) * d);
	return R + T * T * Rg / (1.0 - R * Rg);
}

vec4 bandK(vec4 c, int j) {
	return c.x * uK[j] + c.y * uK[3 + j] + c.z * uK[6 + j] + c.w * uK[9 + j];
}

// Bicubic B-spline from 4 bilinear taps: the sim grid is coarser than the
// screen, and bilinear upsampling of concentration shows diamond artefacts.
vec4 cubic(sampler2D t, vec2 uv) {
	vec2 p = uv / uSimTexel - 0.5;
	vec2 f = fract(p);
	vec2 i = p - f;
	vec2 f2 = f * f;
	vec2 f3 = f2 * f;
	vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
	vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
	vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
	vec2 w3 = f3 / 6.0;
	vec2 g0 = w0 + w1;
	vec2 g1 = w2 + w3;
	vec2 h0 = (i - 0.5 + w1 / g0) * uSimTexel;
	vec2 h1 = (i + 1.5 + w3 / g1) * uSimTexel;
	return g0.y * (g0.x * texture(t, h0) + g1.x * texture(t, vec2(h1.x, h0.y))) +
		g1.y * (g0.x * texture(t, vec2(h0.x, h1.y)) + g1.x * texture(t, h1));
}

float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
	// A resist edge is one device pixel wide whatever the sim grid: the bicubic
	// footprint must not bleed pigment under a dry control.
	float open = 1.0 - resistAt(vUv);
	vec4 gs = max(cubic(uSusp, vUv), 0.0) * open;
	vec4 gd = max(cubic(uDep, vUv), 0.0) * open;
	float w = max(cubic(uWater, vUv).r, 0.0) * open;
	vec4 ph = texture(uPaperHi, vUv);
	float h = ph.r;
	vec2 slope = ph.gb * 2.0 - 1.0;

	// Granulation: settled grains sit in the valleys of the tooth.
	vec4 gde = gd * clamp(1.0 + uGran * (0.5 - h) * 1.6, 0.45, 1.8);
	// Water fills the air gaps between fibres, cutting surface scatter: wet paper
	// reads slightly darker, and so does the pigment lying on it.
	float wet = smoothstep(0.02, 0.35, w);
	float paperScale = 1.0 - WET_DARKEN * wet;
	float Sd = dot(gde, uS);
	float Ss = dot(gs, uS);
	vec3 xyz = vec3(0.0);
	for (int j = 0; j < 3; j++) {
		vec4 Rd = overPaper(bandK(gde, j), Sd, uPaperR[j] * paperScale);
		vec4 R = overPaper(bandK(gs, j), Ss, Rd);
		xyz += vec3(dot(uCmf[j], R), dot(uCmf[3 + j], R), dot(uCmf[6 + j], R));
	}
	vec3 lin = max(uXyzToRgb * xyz, 0.0) * uWhite;

	// One soft raking light from the upper left over the paper relief.
	vec3 L = normalize(vec3(-0.55, 0.55, 0.62));
	vec3 n = normalize(vec3(-slope * 0.35, 1.0));
	lin *= 1.0 + RELIEF * (dot(n, L) - L.z) / L.z;
	// Standing water: a faint sheen where the meniscus tilts toward the light.
	vec2 gw = vec2(texture(uWater, vUv + vec2(uSimTexel.x, 0.0)).r - texture(uWater, vUv - vec2(uSimTexel.x, 0.0)).r,
		texture(uWater, vUv + vec2(0.0, uSimTexel.y)).r - texture(uWater, vUv - vec2(0.0, uSimTexel.y)).r);
	vec3 nw = normalize(vec3(-gw * 3.0 - slope * 0.15 * wet, 1.0));
	float spec = pow(max(dot(nw, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 60.0);
	lin += SHEEN * wet * spec;

	vec3 c = clamp(lin, 0.0, 1.0);
	vec3 srgb = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	srgb += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
	o = vec4(srgb, 1.0);
}`,Ue=38,ve={W:[1.001161,1.001161,1.00116,1.001159,1.001153,1.001133,1.001085,1.000997,1.000865,1.000696,1.000505,1.000308,1.00012,.9999528,.9998218,.9997386,.9997096,.9997319,.9997994,.9999003,1.00002,1.000145,1.00026,1.000356,1.000428,1.000476,1.000507,1.000525,1.000535,1.00054,1.000543,1.000544,1.000544,1.000545,1.000545,1.000545,1.000545,1.000545],C:[.970585,.9705925,.9706253,.9707868,.9713687,.9731632,.9767402,.9815876,.9862803,.9899491,.9924927,.9941457,.995184,.9957568,.9959128,.9956062,.9945976,.9922157,.9862365,.9679433,.891285,.5362025,.1541081,.05745751,.03153499,.02226339,.01820228,.01629906,.01536562,.01491116,.01469543,.01459641,.01454702,.01452288,.01451203,.01450669,.01450445,.0145038],M:[.9906736,.9906715,.9906626,.9906181,.9904515,.9898711,.9882866,.9842907,.9739349,.9418178,.8173903,.4324728,.138454,.05373472,.0292175,.02131365,.02013495,.02413231,.03722361,.07605066,.2053755,.5412689,.8158417,.9128177,.9463398,.9599277,.9662606,.969326,.9708545,.9716051,.9719628,.9721273,.9722094,.9722496,.9722676,.9722765,.9722802,.9722813],Y:[.02105234,.02105646,.02107462,.02116491,.0215028,.02267388,.02582356,.03348794,.05190697,.100749,.2391299,.5348043,.7978076,.9114499,.953798,.9712416,.9793031,.9833801,.9854612,.986435,.9867383,.9866179,.9862778,.9858606,.9854749,.9851769,.9849716,.9848463,.9847754,.9847381,.9847196,.984711,.9847067,.9847046,.9847036,.9847031,.9847029,.9847029],R:[.03156057,.03155207,.03151482,.0313318,.03067299,.02864805,.02464504,.01929608,.01420666,.01029426,.007619146,.005898041,.004823325,.004229875,.004059917,.00435337,.005343443,.00769172,.01359698,.03169754,.1078612,.4638126,.8470554,.9431854,.9688622,.9780307,.9820436,.9839236,.9848455,.9852943,.9855073,.9856051,.9856538,.9856777,.9856884,.9856937,.9856959,.9856965],G:[.009556075,.009558158,.009567325,.009612913,.009783709,.01037862,.01200265,.01609777,.02670619,.05955554,.1860398,.5705798,.8614678,.9458791,.9704655,.9784136,.979589,.9755335,.9622888,.9231216,.793434,.4592701,.1855741,.0881775,.05436302,.04062884,.03422152,.03111858,.02957089,.02881087,.02844863,.02828203,.02819884,.02815817,.02813989,.02813089,.02812711,.02812601],B:[.9794048,.9794007,.9793829,.9792944,.978963,.9778145,.9747243,.9671985,.9490797,.9008501,.7631504,.4659222,.2012633,.08775244,.04571768,.02847061,.02052718,.01653028,.01451351,.01360035,.01336043,.01354889,.01395944,.01444343,.01488544,.01522543,.01545928,.0156018,.01568249,.01572488,.01574581,.01575561,.01576054,.01576296,.01576405,.01576459,.01576481,.01576488]},_e=[[64692e-9,.0002194099,.001120574,.003766613,.01188055,.02328644,.03455942,.03722379,.03241838,.02123321,.01049099,.003295838,.0005070352,.0009486742,.006273718,.01686462,.02868965,.04267481,.05625475,.0694704,.08305315,.0861261,.09046614,.08500387,.07090667,.05062889,.03547396,.02146821,.01251646,.006804582,.003464566,.00149761,.0007697005,.0004073681,.0001690104,9522452e-11,4903099e-11,1999615e-11],[1844289e-12,6205324e-12,310096e-10,.0001047484,.0003536405,.0009514714,.002282263,.004207329,.006688798,.009888396,.01524945,.02141831,.03342293,.05131001,.07040208,.08783871,.09424905,.09795667,.09415219,.08678102,.07885653,.0635267,.05374142,.04264606,.03161735,.02088521,.01386011,.00810264,.004630102,.00249138,.001259303,.0005416465,.0002779529,.0001471081,6103275e-11,3438732e-11,1770599e-11,7220975e-12],[.0003050171,.001036807,.005313136,.01795439,.05707758,.1136516,.1733587,.1962066,.1860824,.1399505,.08917453,.04789621,.02814563,.01613766,.007759102,.004296148,.002005509,.0008614711,.0003690387,.0001914287,.0001495556,9231093e-11,6813492e-11,2882637e-11,1576718e-11,3940604e-12,1584013e-12,0,0,0,0,0,0,0,0,0,0,0]],wo=[[3.24097,-1.537383,-.4986108],[-.9692436,1.875968,.04155506],[.05563008,-.203977,1.056972]],qe=12,Js=d=>d>.04045?((d+.055)/1.055)**2.4:d/12.92;function Qs(d){const e=d.replace("#",""),t=e.length===3?[...e].map(o=>o+o).join(""):e;return[0,2,4].map(o=>parseInt(t.slice(o,o+2),16)/255)}const Eo=d=>Qs(d).map(Js),To=(()=>{const d=Array.from({length:Ue},(r,n)=>_e[0][n]+_e[1][n]+_e[2][n]),e=d.reduce((r,n)=>r+n),t=[];let o=0,s=0;for(let r=0;r<Ue;r++)o+=d[r],t.length<qe-1&&o>=e*(t.length+1)/qe-1e-9&&(t.push([s,r+1]),s=r+1);return t.push([s,Ue]),t})(),So=_e.map(d=>To.map(([e,t])=>d.slice(e,t).reduce((o,s)=>o+s,0)));function er(d){const e=Math.min(...d),[t,o,s]=d.map(p=>p-e),r=Math.min(o,s),n=Math.min(t,s),i=Math.min(t,o),a=Math.max(0,Math.min(t-s,t-o)),c=Math.max(0,Math.min(o-s,o-t)),h=Math.max(0,Math.min(s-o,s-t));return Array.from({length:Ue},(p,l)=>Math.max(1e-4,e*ve.W[l]+r*ve.C[l]+n*ve.M[l]+i*ve.Y[l]+a*ve.R[l]+c*ve.G[l]+h*ve.B[l]))}function ko(d){const e=er(Eo(d));return To.map(([t,o])=>{let s=0,r=0;for(let n=t;n<o;n++){const i=_e[1][n]+1e-6;s+=e[n]*i,r+=i}return s/r})}function tr(d){const e=So.map(t=>t.reduce((o,s,r)=>o+s*d[r],0));return wo.map(t=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2])}function $t(d,e,t=1){const o=Math.max(e,1e-5),s=1+d/o,r=Math.max(Math.sqrt(s*s-1),.001),n=Math.exp(-2*r*o*t),i=(1-n)/(1+n),a=s*i+r;return{R:i/a,T:r*2*Math.sqrt(n)/((1+n)*a)}}const Zt=(d,e)=>d.R+d.T*d.T*e/(1-d.R*e);function or(d,e,t){return{K:ko(d).map(r=>{let n=0,i=200;if(Zt($t(0,e),t)<=r)return 0;for(let a=0;a<48;a++){const c=(n+i)/2;Zt($t(c,e),t)>r?n=c:i=c}return(n+i)/2}),S:e}}const sr=.12;function rr(d){const e=new Float32Array(4*qe),t=new Float32Array(4);return d.slice(0,4).forEach((o,s)=>{e.set(o.K,s*qe),t[s]=o.S}),{K:e,S:t}}const ir=new Float32Array([.004,.003,.004,.004]),Jt=new Float32Array([.9,.2,.35,.5]),dr=new Float32Array([.004,.01,.004,.004]),nr=.04,ar=16,De=1e3/60,cr=3,lr=16,ur=3,hr=512,pr=1024,fr=16;class vr{canvas;host=null;opts;callbacks;fbo=null;f32=!1;fields=null;paperHi=null;resist=null;resistFbo=null;jfa=null;resistRects=[];maskCss=1;cssW=0;cssH=0;dpr=1;queue=new Rs;log=new Cs;replay=[];uniforms={};unsubscribe=null;visible=!0;still=!1;settling=!1;dirty=!0;lost=!1;failed=!1;disposed=!1;lastNow=0;acc=0;wantOpening;presents=0;lastPresent=Promise.resolve();fps=null;constructor(e){this.canvas=e.canvas,this.callbacks=e,this.wantOpening=e.openingWash??!0,this.opts=ke(yo,e),this.packLook(),this.host=ao(this);try{this.host.run(this,t=>this.initGl(t))}catch(t){throw this.fbo&&this.host.run(this,o=>{o.deleteFramebuffer(this.fbo),this.fbo=null}),bt(this),this.host=null,t}this.fps=co(this.canvas)}resize(e,t,o){if(this.disposed||this.failed||!(e>0&&t>0))return;const s=Number.isFinite(o)&&o>0?o:1;if(e===this.cssW&&t===this.cssH&&s===this.dpr&&this.fields)return;const r={w:this.cssW,h:this.cssH};this.cssW=e,this.cssH=t,this.dpr=s,this.guard(()=>this.host.run(this,n=>this.allocate(n,r))),this.invalidate()}setOptions(e){const t=ke(this.opts,e),o=t.paper!==this.opts.paper||t.pigments.join()!==this.opts.pigments.join(),s=t.seed!==this.opts.seed;this.opts=t,o&&this.packLook(),s&&this.fields&&this.guard(()=>this.host.run(this,r=>this.drawPaper(r))),(o||s)&&this.invalidate()}get options(){return this.opts}setResist(e){const t=e.filter(o=>[o.x,o.y,o.w,o.h].every(Number.isFinite)&&o.w>0&&o.h>0).map(o=>({...o,radii:o.radii?.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y))?o.radii:void 0}));JSON.stringify(t)!==JSON.stringify(this.resistRects)&&(this.resistRects=t,this.fields&&this.guard(()=>this.host.run(this,o=>this.buildResist(o))),this.invalidate())}paint(e){if(this.disposed||this.failed)return 0;const t=this.queue.push(e);return t&&this.wake(),t}get brush(){return this.opts.brush}get pigmentCount(){return this.opts.pigments.length}setVisible(e){this.visible=e,e?this.wake():this.sleep()}setStill(e){this.still=e,this.invalidate()}settle(e=4e3){this.guard(()=>{for(let t=0;t<e&&this.wet;t++)this.host.run(this,o=>this.step(o));this.present()}),this.wet||this.sleep()}get wet(){return this.queue.wet||this.replay.length>0||this.wantOpening&&!!this.fields}landOpening(){!this.wantOpening||!this.fields||(this.wantOpening=!1,this.queue.push(Ds(this.cssW,this.cssH,this.opts.pigments.length,this.opts.seed,this.resistRects,fr)))}get subscribed(){return this.unsubscribe!==null}get isLost(){return this.lost}readField(e){const t=this.fields;if(!t||!this.host)return null;const o=e==="water"?t.water[0]:e==="wet"?t.susp[0]:t.dep[0],s=new Float32Array(t.simW*t.simH*4);return this.host.run(this,n=>{this.bindTargets(n,[o]),n.readPixels(0,0,t.simW,t.simH,n.RGBA,n.FLOAT,s)})?{data:s,width:t.simW,height:t.simH}:null}dispose(){if(this.disposed)return;this.disposed=!0,lo(this.fps),this.sleep();const e=this.host;e&&!this.lost&&!e.gl.isContextLost()&&this.freeGl(e.gl),this.fields=null,bt(this),this.host=null}onContextLost(){this.lost=!0,this.sleep(),this.fields=null,this.paperHi=null,this.resist=null,this.resistFbo=null,this.jfa=null,this.fbo=null,j(this.callbacks.onContextLost,"onContextLost")}onContextRestored(){this.disposed||this.failed||(this.lost=!1,!this.guard(()=>this.host.run(this,t=>{this.initGl(t),this.cssW>0&&this.allocate(t,{w:0,h:0})})))||(this.replay=this.log.batches(),this.settling=this.replay.length>0,this.invalidate(),j(this.callbacks.onContextRestored,"onContextRestored"))}guard(e){if(this.failed||!this.host)return!1;try{return e(),!0}catch(t){return this.fail(t),!1}}fail(e){this.failed||(this.failed=!0,this.sleep(),console.error("svelte-fluid: pigment surface failed",e),j(this.callbacks.onError,"onError",e))}invalidate(){this.dirty=!0,this.wake()}wake(){this.unsubscribe||!this.visible||this.lost||this.failed||this.disposed||!this.fields||!this.wet&&!this.dirty||(this.lastNow=0,this.acc=0,this.unsubscribe=uo(e=>this.frame(e),e=>{this.unsubscribe=null,this.fail(e)}))}sleep(){this.unsubscribe?.(),this.unsubscribe=null}frame(e){const t=this.host,o=this.still||this.settling;let s;o?s=lr:(this.acc+=this.lastNow?Math.min(e-this.lastNow,De*cr):De,s=Math.floor(this.acc/De),this.acc-=s*De),this.lastNow=e;let r=!1;for(let n=0;n<s&&this.wet;n++)t.run(this,i=>this.step(i)),r=!0,this.fps&&this.fps.s++;this.wet||(this.settling=!1),(o&&!this.wet||!o&&r||this.dirty&&!this.wet)&&(this.present(),this.dirty=!1),!this.wet&&!this.dirty&&this.sleep()}present(){const e=this.host;!this.fields||!e.run(this,t=>this.display(t))||(this.presents++,this.fps&&this.fps.p++,this.lastPresent=e.present(this))}initGl(e){const t=this.host;if(this.fbo=e.createFramebuffer(),!this.fbo)throw new Error("svelte-fluid: could not allocate a pigment framebuffer");this.f32=t.ext.supportLinearFiltering&&as(e,e.RGBA32F,e.RGBA,e.FLOAT),this.jfa=new ho(e,t.ext,(o,s)=>t.program(o,po,s),t.blit.bind(t))}texture(e,t,o,s,r,n){const i=e.createTexture();if(!i)throw new Error("svelte-fluid: gl.createTexture returned null");return e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,s,t,o,0,r,n,null),{tex:i,w:t,h:o}}field(e,t,o,s){const r=this.host.ext,n=this.f32?s===1?this.texture(e,t,o,e.R32F,e.RED,e.FLOAT):s===2?this.texture(e,t,o,e.RG32F,e.RG,e.FLOAT):this.texture(e,t,o,e.RGBA32F,e.RGBA,e.FLOAT):(()=>{const i=s===1?r.formatR:s===2?r.formatRG:r.formatRGBA;return this.texture(e,t,o,i.internalFormat,i.format,r.halfFloatTexType)})();return this.clear(e,n),n}clear(e,t,o=0){this.bindTargets(e,[t]),e.clearColor(o,o,o,o),e.clear(e.COLOR_BUFFER_BIT)}bindTargets(e,t){e.bindFramebuffer(e.FRAMEBUFFER,this.fbo);for(let o=0;o<3;o++)e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+o,e.TEXTURE_2D,t[o]?.tex??null,0);e.drawBuffers([0,1,2].map(o=>o<t.length?e.COLOR_ATTACHMENT0+o:e.NONE)),e.viewport(0,0,t[0].w,t[0].h)}allocate(e,t){const o=Number(e.getParameter(e.MAX_TEXTURE_SIZE))||4096,s=fo(this.cssW,this.cssH,this.dpr,null),r=cs(s.width,s.height,o,o);this.canvas.width!==r.width&&(this.canvas.width=r.width),this.canvas.height!==r.height&&(this.canvas.height=r.height);const n=Math.max(ur,Math.max(this.cssW,this.cssH)/hr),i=Math.max(8,Math.round(this.cssW/n)),a=Math.max(8,Math.round(this.cssH/n)),c=this.fields;if(!c||c.simW!==i||c.simH!==a||c.cell!==n){const h={simW:i,simH:a,cell:n,vel:[this.field(e,i,a,2),this.field(e,i,a,2)],water:[this.field(e,i,a,1),this.field(e,i,a,1)],susp:[this.field(e,i,a,4),this.field(e,i,a,4)],dep:[this.field(e,i,a,4),this.field(e,i,a,4)],pressure:[this.field(e,i,a,1),this.field(e,i,a,1)],div:this.field(e,i,a,1),curl:this.field(e,i,a,1),paper:this.texture(e,i,a,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE)};if(c&&t.w>0&&t.h>0){const p=this.cssW/t.w,l=this.cssH/t.h,f=(E,y)=>this.pass(e,"pigment-resample",$s,[y],{uSrc:E.tex,uScale:["2f",[p,l]],uOffset:["2f",[0,1-l]]});f(c.vel[0],h.vel[0]),f(c.water[0],h.water[0]),f(c.susp[0],h.susp[0]),f(c.dep[0],h.dep[0])}c&&this.freeFields(e,c),this.fields=h,this.drawPaperSim(e)}(!this.paperHi||this.paperHi.w!==r.width||this.paperHi.h!==r.height)&&(this.paperHi&&e.deleteTexture(this.paperHi.tex),this.paperHi=null,this.paperHi=this.texture(e,r.width,r.height,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE),this.drawPaperHi(e)),this.buildResist(e)}drawPaper(e){this.drawPaperSim(e),this.drawPaperHi(e)}drawPaperSim(e){const t=this.fields;this.pass(e,"pigment-paper",Yt,[t.paper],{cssPerTexel:["2f",[this.cssW/t.simW,this.cssH/t.simH]],cssHeight:this.cssH,seed:this.paperSeed()})}drawPaperHi(e){const t=this.paperHi;this.pass(e,"pigment-paper",Yt,[t],{cssPerTexel:["2f",[this.cssW/t.w,this.cssH/t.h]],cssHeight:this.cssH,seed:this.paperSeed()})}paperSeed(){return this.opts.seed%997*.731}buildResist(e){const t=this.host.ext;if(!this.resistRects.length){if(this.resist&&!this.resistFbo)return;this.freeResist(e),this.resist=this.texture(e,1,1,t.formatR.internalFormat,t.formatR.format,t.halfFloatTexType),this.clear(e,this.resist,1e4),this.maskCss=1;return}this.maskCss=Math.max(1,Math.max(this.cssW,this.cssH)/pr);const o=Math.max(1,Math.round(this.cssW/this.maskCss)),s=Math.max(1,Math.round(this.cssH/this.maskCss)),r=typeof OffscreenCanvas<"u"?new OffscreenCanvas(o,s):Object.assign(document.createElement("canvas"),{width:o,height:s}),n=r.getContext("2d");if(!n)throw new Error("svelte-fluid: no 2D context for the resist mask");n.fillStyle="#fff";const i=1/this.maskCss;n.beginPath();for(const c of this.resistRects){const h=c.radii?.map(p=>({x:Math.max(0,p.x*i),y:Math.max(0,p.y*i)}));h?.some(p=>p.x>0&&p.y>0)?n.roundRect(c.x*i,c.y*i,c.w*i,c.h*i,h):n.rect(c.x*i,c.y*i,c.w*i,c.h*i)}n.fill();const a=e.createTexture();if(!a)throw new Error("svelte-fluid: gl.createTexture returned null");try{e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0);try{e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,e.RGBA,e.UNSIGNED_BYTE,r)}finally{e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1)}const c=this.resistFbo&&this.resistFbo.width===o&&this.resistFbo.height===s?this.resistFbo:null;c?this.resist=null:this.freeResist(e),this.resistFbo=this.jfa.build(a,o,s,c),this.resist={tex:this.resistFbo.texture,w:o,h:s}}finally{e.deleteTexture(a)}}freeResist(e){this.resistFbo?(e.deleteFramebuffer(this.resistFbo.fbo),e.deleteTexture(this.resistFbo.texture)):this.resist&&e.deleteTexture(this.resist.tex),this.resistFbo=null,this.resist=null}freeFields(e,t){for(const o of[...t.vel,...t.water,...t.susp,...t.dep,...t.pressure,t.div,t.curl,t.paper])e.deleteTexture(o.tex)}freeGl(e){this.fields&&this.freeFields(e,this.fields),this.paperHi&&e.deleteTexture(this.paperHi.tex),this.freeResist(e),this.jfa?.dispose(),e.deleteFramebuffer(this.fbo),this.paperHi=null,this.jfa=null,this.fbo=null}packLook(){const e=this.opts.pigments.slice(0,4);for(;e.length<4;)e.push(e[0]);const t=e.map(i=>or(i,sr,1)),o=rr(t.map((i,a)=>a<this.opts.pigments.length?i:{K:i.K.map(()=>0),S:0})),s=ko(this.opts.paper),r=Eo(this.opts.paper),n=tr(s);this.uniforms={uK:["4f",o.K],uS:["4f",o.S],uGran:["4f",Jt],uPaperR:["4f",new Float32Array(s)],uCmf:["4f",new Float32Array(So.flat())],uXyzToRgb:["m3",new Float32Array(wo.flat())],uWhite:["3f",new Float32Array(r.map((i,a)=>n[a]>1e-4?i/n[a]:1))]}}pass(e,t,o,s,r){const n=this.host,i=n.program(t,Ws,o);i.bind();const a=l=>l in i.uniforms?i.uniforms[l]:i.uniforms[`${l}[0]`]??null,c=s?.[0]??{w:this.fields?.simW??1,h:this.fields?.simH??1},h=a("texel");h&&e.uniform2f(h,1/c.w,1/c.h);let p=0;for(const[l,f]of Object.entries(r)){const E=a(l);if(E!==null)if(typeof f=="number")e.uniform1f(E,f);else if(Array.isArray(f)){const[y,T]=f;y==="1i"?e.uniform1i(E,T[0]):y==="2f"?e.uniform2fv(E,T):y==="3f"?e.uniform3fv(E,T):y==="4f"?e.uniform4fv(E,T):e.uniformMatrix3fv(E,!0,T)}else e.activeTexture(e.TEXTURE0+p),e.bindTexture(e.TEXTURE_2D,f),e.uniform1i(E,p++)}s?(this.bindTargets(e,s),n.blit({fbo:this.fbo,width:c.w,height:c.h})):n.blit(null)}resistInputs(e){return{uResist:this.resist.tex,uResistScale:this.maskCss/e}}landDabs(e,t,o){const s=1/t.cell;for(let r=0;r<o.length;r+=Re){const n=o.slice(r,r+Re),i=new Float32Array(4*ge),a=new Float32Array(4*ge),c=new Float32Array(4*ge);n.forEach((h,p)=>{i.set([h.x/this.cssW,1-h.y/this.cssH,h.r/this.cssH,h.water],p*4),a.set(h.pigment,p*4),c.set([(h.vx??0)*s,-(h.vy??0)*s,h.hard??.2,0],p*4)}),this.pass(e,"pigment-splat",Ns,[t.vel[1],t.water[1],t.susp[1]],{uVel:t.vel[0].tex,uWater:t.water[0].tex,uSusp:t.susp[0].tex,uPaper:t.paper.tex,...this.resistInputs(t.cell),uA:["4f",i],uB:["4f",a],uC:["4f",c],uCount:["1i",[n.length]],uAspect:this.cssW/this.cssH}),ce(t.vel),ce(t.water),ce(t.susp)}}solvePressure(e,t){const o=this.fields;for(let s=0;s<t;s+=2){const r=s+1<t;this.pass(e,r?"pigment-jacobi2":"pigment-jacobi",r?Vs:js,[o.pressure[1]],{uP:o.pressure[0].tex,uDiv:o.div.tex,uScale:s===0?.8:1}),ce(o.pressure)}}step(e){const t=this.fields;this.landOpening();const o=this.replay.shift();if(o){this.landDabs(e,t,o);for(const n of o)this.queue.wetSteps=Math.max(this.queue.wetSteps,xo(n))}const s=this.replay.length?[]:this.queue.take();s.length&&(this.landDabs(e,t,s),this.log.record(s));const r=this.resistInputs(t.cell);this.pass(e,"pigment-advect",Gs,[t.vel[1]],{uVel:t.vel[0].tex,uWater:t.water[0].tex,...r,uDamp:.94}),ce(t.vel),this.pass(e,"pigment-curl",Os,[t.curl],{uVel:t.vel[0].tex}),this.pass(e,"pigment-vorticity",Is,[t.vel[1]],{uVel:t.vel[0].tex,uCurl:t.curl.tex,uStrength:.12}),ce(t.vel),this.pass(e,"pigment-divergence",Xs,[t.div],{uVel:t.vel[0].tex}),this.solvePressure(e,ar),this.pass(e,"pigment-gradient",Ks,[t.vel[1]],{uP:t.pressure[0].tex,uVel:t.vel[0].tex,uWater:t.water[0].tex,uEta:.35}),ce(t.vel),this.pass(e,"pigment-transport",Ys,[t.water[1],t.susp[1],t.dep[1]],{uVel:t.vel[0].tex,uWater:t.water[0].tex,uSusp:t.susp[0].tex,uDep:t.dep[0].tex,uPaper:t.paper.tex,...r,uDiffuse:.11,uHold:.01,uPin:.3,uEdgeEvap:9,uEvap:this.queue.wetSteps===1&&!this.replay.length?10:Et,uWetDry:nr,uSettle:["4f",ir],uGran:["4f",Jt],uLift:["4f",dr]}),ce(t.water),ce(t.susp),ce(t.dep),this.queue.tick()}display(e){const t=this.fields;this.pass(e,"pigment-display",Zs,null,{...this.uniforms,uSusp:t.susp[0].tex,uDep:t.dep[0].tex,uWater:t.water[0].tex,uPaperHi:this.paperHi.tex,...this.resistInputs(this.cssW/this.canvas.width),uSimTexel:["2f",[1/t.simW,1/t.simH]]})}}function ce(d){const e=d[0];d[0]=d[1],d[1]=e}var mr=new Set(["$$slots","$$events","$$legacy","paper","pigments","brush","seed","class","children"]),gr=ie('<div><canvas aria-hidden="true"></canvas> <!></div>');function br(d,e){pe(e,!0);let t=V(e,"class",3,""),o=ye(e,mr),s,r,n=null,i=I(!1),a=I(!1);function c(w){if(w===void 0||ze(w))return w;if(typeof CSS>"u"||!CSS.supports("color",w))return;const{r:v,g:L,b:S}=mo(w,{r:255,g:255,b:255});return"#"+[v,L,S].map(b=>b.toString(16).padStart(2,"0")).join("")}let h=I(Qo(ke(yo,Ot(()=>({pigments:e.pigments,brush:e.brush,seed:e.seed,paper:ze(e.paper)?e.paper:void 0})))));function p(){const w=s.getBoundingClientRect(),v=[];for(const L of s.querySelectorAll("[data-ink-resist]")){const S=L.getBoundingClientRect();if(!S.width||!S.height)continue;const b=getComputedStyle(L),F=B=>Bs(B,S.width,S.height);v.push({x:S.left-w.left,y:S.top-w.top,w:S.width,h:S.height,radii:[F(b.borderTopLeftRadius),F(b.borderTopRightRadius),F(b.borderBottomRightRadius),F(b.borderBottomLeftRadius)]})}return v}function l(w,v,L){const S=Number.parseInt(w.dataset.inkWick??"",10);return Number.isFinite(S)&&S>=0?S%v:L%v}xe(()=>{let w=!1,v=0,L=!1;P(h,ke(x(h),{paper:c(e.paper)}),!0),P(a,!0);try{n=new vr({canvas:r,...x(h),onError:()=>{P(i,!0)}})}catch{P(i,!0);return}const S=n,b=()=>{const A=s.getBoundingClientRect();S.resize(A.width,A.height,window.devicePixelRatio||1),S.setResist(p())},F=vo(A=>{w=A,S.setStill(A)});b();const B=new ResizeObserver(b);B.observe(s);const _=new MutationObserver(()=>S.setResist(p()));_.observe(s,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["data-ink-resist","class","style"]}),window.addEventListener("resize",b);const k=new IntersectionObserver(([A])=>S.setVisible(A.isIntersecting),{rootMargin:"50px"});k.observe(s);const U=zs(s,A=>{!w&&!L&&S.paint(A)},()=>({size:S.brush.size,water:S.brush.water,channel:S.brush.pigment,channels:S.pigmentCount})),M=A=>{S.setResist(p()),!(A.pointerType==="touch"||A.button!==0)&&(L=!$(A.target),L||A.preventDefault())},G=()=>{L=!1},$=A=>{if(!A||A.closest("[data-ink-resist], a, button, input, select, textarea, label, summary, [contenteditable], [tabindex]"))return!1;for(const C of A.childNodes)if(C.nodeType===Node.TEXT_NODE&&C.textContent?.trim())return!1;const W=getSelection();return!(W&&!W.isCollapsed&&W.containsNode(A,!0))},Q=(A,W)=>{S.setResist(p());const C=s.getBoundingClientRect(),O=A.getBoundingClientRect(),R={x:O.left-C.left,y:O.top-C.top,w:O.width,h:O.height};S.paint(Us(R,l(A,S.pigmentCount,v++),W===null?null:W-C.left))},N=A=>{const W=A instanceof Element?A.closest("[data-ink-wick]"):null;return W&&s.contains(W)?W:null},Z=A=>{const W=N(A.target);W&&W!==N(A.relatedTarget)&&Q(W,null)},ee=A=>{const W=N(A.target);W&&W!==N(A.relatedTarget)&&A.pointerType!=="touch"&&Q(W,A.clientX)};return s.addEventListener("pointerdown",M),window.addEventListener("pointerup",G),window.addEventListener("pointercancel",G),s.addEventListener("focusin",Z),s.addEventListener("pointerover",ee),()=>{F(),B.disconnect(),_.disconnect(),k.disconnect(),window.removeEventListener("resize",b),U(),s.removeEventListener("pointerdown",M),window.removeEventListener("pointerup",G),window.removeEventListener("pointercancel",G),s.removeEventListener("focusin",Z),s.removeEventListener("pointerover",ee),S.dispose(),n=null}}),re(()=>{const w={paper:e.paper,pigments:e.pigments,brush:e.brush,seed:e.seed};x(a)&&Ot(()=>{const v={...w,paper:c(w.paper)};P(h,ke(x(h),v),!0),n?.setOptions(v)})});var f=gr();be(f,()=>({...o,class:`svelte-fluid-ink-paper ${t()??""}`,[We]:{"background-color":x(a)?x(h).paper:e.paper??x(h).paper}}),void 0,void 0,void 0,"svelte-1c7ae51");var E=m(f);let y;X(E,w=>r=w,()=>r);var T=u(E,2);Ae(T,()=>e.children??yt),g(f),X(f,w=>s=w,()=>s),le(()=>y=Se(E,1,"svelte-1c7ae51",null,y,{failed:x(i)})),H(d,f),fe()}var xr=new Set(["$$slots","$$events","$$legacy","tone","type","children","class","onpointerdown","onkeydown","onfocus","onblur"]),yr=ie('<button><canvas aria-hidden="true" class="svelte-11i2bnr"></canvas> <span class="label svelte-11i2bnr"><!></span></button>');function wr(d,e){pe(e,!0);let t=V(e,"tone",3,"auto"),o=V(e,"type",3,"button"),s=V(e,"class",3,""),r=ye(e,xr),n,i,a,c=I(!1),h=I(!1),p=I("light"),l=null;const f=Te(()=>Ne.button[x(p)]);function E(){const _=parseFloat(getComputedStyle(n).borderTopLeftRadius)||0;return{control:"button",tone:x(p),rect:se(n,i),radius:_,labels:[se(a,i)],focus:x(h)&&n.matches(":focus-visible")}}xe(()=>(P(p,ae(t(),n),!0),l=Le(i,n,E,_=>P(c,_,!0)),()=>l?.destroy())),re(()=>{P(p,ae(t(),n),!0)}),re(()=>{x(p),x(h),l?.update()});function y(_){const k=i.getBoundingClientRect();return{x:_.clientX-k.left,y:_.clientY-k.top}}var T=yr(),w=_=>{if(_.button===0&&!n.disabled){const k=y(_);l?.press(k.x,k.y,_.pointerType==="pen"?.5+_.pressure:1)}j(e.onpointerdown,"onpointerdown",_)},v=_=>{if((_.key==="Enter"||_.key===" ")&&!_.repeat&&!n.disabled){const k=se(n,i);l?.press(k.x+k.width/2,k.y+k.height/2)}j(e.onkeydown,"onkeydown",_)},L=_=>{P(h,!0),j(e.onfocus,"onfocus",_)},S=_=>{P(h,!1),j(e.onblur,"onblur",_)};be(T,()=>({type:o(),class:`liquid-button ${s()??""}`,onpointerdown:w,onkeydown:v,onfocus:L,onblur:S,...r,[Fe]:{live:x(c)},[We]:{"--liquid-fill":x(f).fill,"--liquid-fill-low":x(f).fillLow,"--liquid-text":x(f).text,"--liquid-ring":x(f).ring,"--liquid-pad":`${He}px`}}),void 0,void 0,void 0,"svelte-11i2bnr");var b=m(T);X(b,_=>i=_,()=>i);var F=u(b,2),B=m(F);Ae(B,()=>e.children??yt),g(F),X(F,_=>a=_,()=>a),g(T),X(T,_=>n=_,()=>n),H(d,T),fe()}var Er=new Set(["$$slots","$$events","$$legacy","options","value","name","legend","tone","disabled","class","onchange"]),Tr=ie('<label class="svelte-1ioe8yz"><input type="radio" class="svelte-1ioe8yz"/> <span class="svelte-1ioe8yz"> </span></label>'),Sr=ie('<fieldset><legend class="svelte-1ioe8yz"> </legend> <div class="track svelte-1ioe8yz"><canvas aria-hidden="true" class="svelte-1ioe8yz"></canvas> <!></div></fieldset>');function kr(d,e){pe(e,!0);const t=[];let o=V(e,"value",15),s=V(e,"tone",3,"auto"),r=V(e,"disabled",3,!1),n=V(e,"class",3,""),i=ye(e,Er),a,c;const h=[];let p=I(!1),l=I(!1),f=I("light"),E=null;const y=Te(()=>Ne.segmented[x(f)]),T=Te(()=>e.options.findIndex(k=>k.value===o()));function w(){const k=parseFloat(getComputedStyle(a).borderTopLeftRadius)||0,U=h[x(T)];return{control:"segmented",tone:x(f),rect:se(a,c),radius:k,lens:U?se(U,c):null,labels:h.filter(Boolean).map(M=>se(M.querySelector("span"),c)),focus:x(l)&&!!a.querySelector("input:focus-visible")}}xe(()=>(P(f,ae(s(),a),!0),E=Le(c,a,w,k=>P(p,k,!0)),()=>E?.destroy())),re(()=>{P(f,ae(s(),a),!0)}),re(()=>{x(f),x(T),x(l),e.options.length,E?.update()});var v=Sr();be(v,()=>({...i,class:`liquid-segmented ${n()??""}`,disabled:r(),[Fe]:{live:x(p)}}),void 0,void 0,void 0,"svelte-1ioe8yz");var L=m(v),S=m(L,!0);g(L);var b=u(L,2);let F;var B=m(b);X(B,k=>c=k,()=>c);var _=u(B,2);vs(_,19,()=>e.options,k=>k.value,(k,U,M)=>{var G=Tr(),$=m(G);ts($);var Q,N=u($,2),Z=m(N,!0);g(N),g(G),X(G,(ee,A)=>h[A]=ee,ee=>h?.[ee],()=>[x(M)]),le(()=>{ne($,"name",e.name),Q!==(Q=x(U).value)&&($.value=($.__value=x(U).value)??""),he(Z,x(U).label)}),Be("change",$,()=>j(e.onchange,"onchange",x(U).value)),ms(t,[],$,()=>(x(U).value,o()),o),H(k,G)}),g(b),X(b,k=>a=k,()=>a),g(v),le(()=>{he(S,e.legend),F=no(b,"",F,{"--liquid-fill":x(y).fill,"--liquid-fill-low":x(y).fillLow,"--liquid-text":x(y).text,"--liquid-ring":x(y).ring,"--liquid-pad":`${He}px`})}),Be("focusin",b,()=>P(l,!0)),Be("focusout",b,()=>P(l,!1)),H(d,v),fe()}ro(["focusin","focusout","change"]);var _r=new Set(["$$slots","$$events","$$legacy","accept","multiple","label","children","onfiles","announce","tone","disabled","name","class","ondragenter","ondragover","ondragleave","ondrop"]),Rr=ie('<label><canvas aria-hidden="true" class="svelte-1jc2vl0"></canvas> <input type="file" class="input svelte-1jc2vl0"/> <span class="text svelte-1jc2vl0"><!></span> <span class="status svelte-1jc2vl0" role="status" aria-live="polite"> </span></label>');function Cr(d,e){pe(e,!0);let t=V(e,"multiple",3,!1),o=V(e,"label",3,"Choose a file or drop it here"),s=V(e,"tone",3,"auto"),r=V(e,"disabled",3,!1),n=V(e,"class",3,""),i=ye(e,_r),a,c,h,p,l=I(!1),f=I(!1),E=I(!1),y=I(""),T=I("light"),w=null;const v=Te(()=>Ne.dropzone[x(T)]);function L(){return{control:"dropzone",tone:x(T),rect:se(a,h),radius:parseFloat(getComputedStyle(a).borderTopLeftRadius)||0,labels:[se(p,h)],focus:x(f)&&c.matches(":focus-visible")}}const S=R=>!!R.dataTransfer&&[...R.dataTransfer.types].includes("Files"),b=R=>{const Y=h.getBoundingClientRect();return{x:R.clientX-Y.left,y:R.clientY-Y.top}},F=()=>{P(E,!1),w?.update({drag:null})};xe(()=>{P(T,ae(s(),a),!0),w=Le(h,a,L,te=>P(l,te,!0));const R=te=>{!r()&&S(te)&&w?.update({drag:b(te)})},Y=te=>{te.relatedTarget||F()};return addEventListener("dragover",R),addEventListener("dragleave",Y),addEventListener("drop",F),addEventListener("dragend",F),()=>{removeEventListener("dragover",R),removeEventListener("dragleave",Y),removeEventListener("drop",F),removeEventListener("dragend",F),w?.destroy()}}),re(()=>{P(T,ae(s(),a),!0)}),re(()=>{x(T),x(f),w?.update()});function B(R){P(y,os(R,e.onfiles,e.announce)||x(y),!0)}function _(R){if(R.preventDefault(),P(E,!1),r()||!R.dataTransfer)return;const Y=It(R.dataTransfer.files,e.accept,t()),te=b(R);w?.update({drag:null}),Y.length&&w?.press(te.x,te.y);try{const we=new DataTransfer;for(const Oe of Y)we.items.add(Oe);Y.length&&(c.files=we.files)}catch{}B(Y)}var k=Rr(),U=R=>{!r()&&S(R)&&(R.preventDefault(),P(E,!0)),j(e.ondragenter,"ondragenter",R)},M=R=>{!r()&&S(R)&&(R.preventDefault(),R.dataTransfer.dropEffect="copy",P(E,!0)),j(e.ondragover,"ondragover",R)},G=R=>{a.contains(R.relatedTarget)||P(E,!1),j(e.ondragleave,"ondragleave",R)},$=R=>{_(R),j(e.ondrop,"ondrop",R)};be(k,()=>({...i,class:`liquid-dropzone ${n()??""}`,ondragenter:U,ondragover:M,ondragleave:G,ondrop:$,[Fe]:{live:x(l),over:x(E),disabled:r()},[We]:{"--liquid-fill":x(v).fill,"--liquid-fill-low":x(v).fillLow,"--liquid-text":x(v).text,"--liquid-ring":x(v).ring,"--liquid-pad":`${He}px`}}),void 0,void 0,void 0,"svelte-1jc2vl0");var Q=m(k);X(Q,R=>h=R,()=>h);var N=u(Q,2);X(N,R=>c=R,()=>c);var Z=u(N,2),ee=m(Z);{var A=R=>{var Y=Zo(),te=io(Y);Ae(te,()=>e.children),H(R,Y)},W=R=>{var Y=oe();le(()=>he(Y,o())),H(R,Y)};go(ee,R=>{e.children?R(A):R(W,-1)})}g(Z),X(Z,R=>p=R,()=>p);var C=u(Z,2),O=m(C,!0);g(C),g(k),X(k,R=>a=R,()=>a),le(()=>{ne(N,"accept",e.accept),N.multiple=t(),N.disabled=r(),ne(N,"name",e.name),he(O,x(y))}),Be("change",N,()=>B(It(c.files??[],void 0,!0))),Gt("focus",N,()=>P(f,!0)),Gt("blur",N,()=>P(f,!1)),H(d,k),fe()}ro(["change"]);var Fr=new Set(["$$slots","$$events","$$legacy","tone","intensity","children","class","onpointermove","onfocusin"]),Lr=ie('<div><!> <canvas aria-hidden="true"></canvas></div>');function Ar(d,e){pe(e,!0);let t=V(e,"tone",3,"auto"),o=V(e,"class",3,""),s=ye(e,Fr),r,n,i=I(!1),a=I("light"),c=null;const h={t:-1/0,x:-1/0,y:-1/0};let p=()=>{};function l(){return ps(r,n,e.intensity,x(a))}function f(){const b=l();return n.style.visibility=b>0?"":"hidden",{control:"overlay",tone:x(a),rect:se(r,n),radius:parseFloat(getComputedStyle(r).borderTopLeftRadius)||0,overlay:b}}xe(()=>{P(a,ae(t(),r),!0),c=Le(n,r,f,k=>P(i,k,!0));let b=0;const F=()=>{b||(b=requestAnimationFrame(()=>{b=0,P(a,ae(t(),r),!0),c?.update()}))};p=()=>{n.style.visibility="hidden",F()};const B=new MutationObserver(k=>{k.some(U=>!(U.target===n||n.contains(U.target)))&&p()});B.observe(r,{subtree:!0,childList:!0,characterData:!0,attributes:!0,attributeFilter:["class","style","hidden"],attributeOldValue:!0});for(let k=r.parentElement;k;k=k.parentElement)B.observe(k,{attributes:!0,attributeFilter:["class","style"],attributeOldValue:!0});const _=["pointerover","pointerout","pointerdown","pointerup","focusin","focusout"];for(const k of _)r.addEventListener(k,F,!0);return document.fonts?.addEventListener("loadingdone",p),()=>{B.disconnect(),cancelAnimationFrame(b);for(const k of _)r.removeEventListener(k,F,!0);document.fonts?.removeEventListener("loadingdone",p),p=()=>{},c?.destroy()}}),re(()=>{P(a,ae(t(),r),!0)}),re(()=>{x(a),e.intensity,c?.update()});function E(b,F,B=ss){const _=n.getBoundingClientRect();rs(h,performance.now(),b-_.left,F-_.top)&&c?.press(b-_.left,F-_.top,B)}var y=Lr(),T=b=>{E(b.clientX,b.clientY),j(e.onpointermove,"onpointermove",b)},w=b=>{const F=b.target.getBoundingClientRect();E(F.left+F.width/2,F.top+F.height/2,1.5),j(e.onfocusin,"onfocusin",b)};be(y,()=>({class:`liquid-caustics ${o()??""}`,onpointermove:T,onfocusin:w,...s,[Fe]:{live:x(i)}}),void 0,void 0,void 0,"svelte-1dx0wim");var v=m(y);Ae(v,()=>e.children??yt);var L=u(v,2);let S;X(L,b=>n=b,()=>n),g(y),X(y,b=>r=b,()=>r),le(()=>S=Se(L,1,"svelte-1dx0wim",null,S,{screen:x(a)==="dark"})),H(d,y),fe()}var Mr=new Set(["$$slots","$$events","$$legacy","checked","tone","disabled","onchange","onclick","onpointerdown","onkeydown","children","class"]),Pr=ie('<span class="label"><!></span>'),Dr=ie('<label><input/> <span class="track svelte-1ptvw7b" aria-hidden="true"><canvas class="svelte-1ptvw7b"></canvas> <span><span>Off</span></span> <span><span>On</span></span></span> <!></label>');function Br(d,e){pe(e,!0);let t=V(e,"checked",15,!1),o=V(e,"tone",3,"auto"),s=V(e,"disabled",3,!1),r=V(e,"class",3,""),n=ye(e,Mr),i,a,c,h,p,l=I(!1),f=I("light"),E=null;const y=Te(()=>Ne.segmented[x(f)]);function T(){const C=se(i,c);return{control:"segmented",tone:x(f),rect:C,radius:C.height/2,lens:{...C,x:C.x+(t()?C.width/2:0),width:C.width/2},labels:[se(h,c),se(p,c)],focus:!1}}xe(()=>(a.defaultChecked=t(),P(f,ae(o(),i),!0),E=Le(c,i,T,C=>P(l,C,!0)),()=>E?.destroy())),re(()=>{P(f,ae(o(),i),!0)}),re(()=>{t(),x(f),E?.update()});function w(C){if(s()||!C.isPrimary||C.button!==0)return;const O=c.getBoundingClientRect();E?.press(Math.max(0,Math.min(O.width,C.clientX-O.left)),Math.max(0,Math.min(O.height,C.clientY-O.top)),C.pointerType==="pen"?.5+C.pressure:1)}var v=Dr();let L,S;var b=m(v),F=C=>j(e.onclick,"onclick",C),B=()=>{E?.update(),j(e.onchange,"onchange",a.checked)},_=C=>{w(C),j(e.onpointerdown,"onpointerdown",C)},k=C=>{if(C.code==="Space"&&!C.repeat&&!s()){const O=T().rect;E?.press(O.x+O.width/2,O.y+O.height/2)}j(e.onkeydown,"onkeydown",C)};be(b,()=>({type:"checkbox",role:"switch",disabled:s(),...n,onclick:F,onchange:B,onpointerdown:_,onkeydown:k}),void 0,void 0,void 0,"svelte-1ptvw7b",!0),X(b,C=>a=C,()=>a);var U=u(b,2),M=m(U);X(M,C=>c=C,()=>c);var G=u(M,2);let $;var Q=m(G);X(Q,C=>h=C,()=>h),g(G);var N=u(G,2);let Z;var ee=m(N);X(ee,C=>p=C,()=>p),g(N),g(U),X(U,C=>i=C,()=>i);var A=u(U,2);{var W=C=>{var O=Pr(),R=m(O);Ae(R,()=>e.children),g(O),H(C,O)};go(A,C=>{e.children&&C(W)})}g(v),le(()=>{L=Se(v,1,`liquid-toggle ${r()??""}`,"svelte-1ptvw7b",L,{live:x(l),disabled:s()}),S=no(v,"",S,{"--liquid-fill":x(y).fill,"--liquid-fill-low":x(y).fillLow,"--liquid-text":x(y).text,"--liquid-ring":x(y).ring,"--liquid-pad":`${He}px`}),$=Se(G,1,"end svelte-1ptvw7b",null,$,{selected:!t()}),Z=Se(N,1,"end svelte-1ptvw7b",null,Z,{selected:t()})}),gs(b,t),H(d,v),fe()}const Ur={light:{ambient:.1,envLow:[.12,.13,.15],envHigh:[.9,.92,.96],key:4.5,width:.5,occlusion:.6,rim:.32},dark:{ambient:.12,envLow:[.004,.005,.008],envHigh:[.14,.15,.19],key:5,width:.5,occlusion:.6,rim:.9}},zr=(()=>{const d=[-.55,.7,.75],e=Math.hypot(...d);return d.map(t=>t/e)})();function qr(d,e){return d>=24||e>=700&&d>=18.66}function Wr(d,e){return qr(d,e)?3:4.5}const Hr=1.05;function Nr(d,e,t){const o=xt(e.r/255,e.g/255,e.b/255),s=xt(d.r/255,d.g/255,d.b/255),r=Math.min(21,t*Hr),n=(o+.05)/r-.05,i=(o+.05)*r-.05,a=n>=0,c=i<=1,h=l=>({side:-1,lo:0,hi:l,knee:.12*Math.max(l,.02)}),p=l=>({side:1,lo:l,hi:1,knee:.12*Math.max(1-l,.02)});return a&&(s<=o||!c)?h(n):c?p(i):jt(0,o)>=jt(1,o)?h(0):p(1)}function Gr(d){return[ft(d.r/255),ft(d.g/255),ft(d.b/255)]}const K={peak:.72,plateau:.085,relief:.12,dentRelief:.04,smooth:.025,occlusion:.05,rimInset:.013,rimWidth:.0065,diffusivity:.012,contact:2.4,sigma:.06,solidBelow:.08,substep:1/240,tail:1.6},Or=512;function Ir(d,e){return K.peak*Math.sin(Math.min(d/e,1)*Math.PI/2)}function Xr(d,e,t){const o=Math.max(1,t/48,Math.max(d,e)/Or);return{cols:Math.max(2,Math.ceil(d/o)),rows:Math.max(2,Math.ceil(e/o)),cell:o}}function jr(d,e,t=K.substep){const o=K.diffusivity*d*d/(e*e);return .5*(1-Math.exp(-2*o*t))}function Vr(d){return d%2===0?[0,1,2,3]:[3,2,1,0]}const me=`#version 300 es
layout(location = 0) in vec2 aPosition;
void main () {
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,gt=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSource;   // FROM_SDF: SDF (device px); else the x-blurred rest
uniform float uDpr;
uniform float uPlateau;      // CSS px
uniform float uPeak;
uniform float uSigma;        // device px
uniform ivec2 uDir;
out vec4 outRest;
float rest (ivec2 c) {
	ivec2 n = textureSize(uSource, 0);
	c = clamp(c, ivec2(0), n - 1);
#ifdef FROM_SDF
	float d = -texelFetch(uSource, c, 0).r / uDpr;
	return d <= 0.0 ? 0.0 : uPeak * sin(min(d / uPlateau, 1.0) * 1.5707963);
#else
	return texelFetch(uSource, c, 0).r;
#endif
}
void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	int radius = int(ceil(3.0 * uSigma));
	float sum = 0.0;
	float weight = 0.0;
	for (int k = -radius; k <= radius; k++) {
		float w = exp(-float(k * k) / (2.0 * uSigma * uSigma));
		sum += w * rest(c + k * uDir);
		weight += w;
	}
	outRest = vec4(sum / weight, 0.0, 0.0, 1.0);
}
`,Qt=`#version 300 es
precision highp float;
uniform sampler2D uRestFine;
uniform sampler2D uCoverage;
uniform vec2 uCss;           // canvas CSS px
uniform float uCell;         // CSS px
uniform float uSolidBelow;
out vec4 outRest;
void main () {
	vec2 cell = floor(gl_FragCoord.xy);
	float rest = 0.0;
	float coverage = 0.0;
	for (int j = 0; j < 4; j++) {
		for (int i = 0; i < 4; i++) {
			vec2 uv = (cell + (vec2(i, j) + 0.5) / 4.0) * uCell / uCss;
			float c = texture(uCoverage, uv).r;
			rest += texture(uRestFine, uv).r * c;
			coverage += c;
		}
	}
	outRest = vec4(coverage / 16.0 < uSolidBelow ? -1.0 : rest / 16.0, 0.0, 0.0, 1.0);
}
`,eo=`#version 300 es
precision highp float;
uniform sampler2D uRest;
out vec4 outHeight;
void main () {
	outHeight = vec4(max(texelFetch(uRest, ivec2(gl_FragCoord.xy), 0).r, 0.0), 0.0, 0.0, 1.0);
}
`,to=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uHeight;
uniform sampler2D uRest;
uniform int uPhase;
uniform float uF;            // exchange fraction (profile.ts exchangeFraction)
uniform vec4 uContact;       // centre (cells, y up), strength, sigma (cells)
uniform float uContactGain;
out vec4 outHeight;
float contact (ivec2 c) {
	if (uContact.z <= 0.0) return 0.0;
	vec2 d = vec2(c) + 0.5 - uContact.xy;
	return uContactGain * uContact.z * exp(-dot(d, d) / (2.0 * uContact.w * uContact.w));
}
void main () {
	ivec2 n = textureSize(uHeight, 0);
	ivec2 self = ivec2(gl_FragCoord.xy);
	float h = texelFetch(uHeight, self, 0).r;
	bool horizontal = uPhase < 2;
	int coord = horizontal ? self.x : self.y;
	bool isA = (coord & 1) == (uPhase & 1);
	ivec2 axis = horizontal ? ivec2(1, 0) : ivec2(0, 1);
	ivec2 a = isA ? self : self - axis;
	ivec2 b = a + axis;
	outHeight = vec4(h, 0.0, 0.0, 1.0);
	if (a.x < 0 || a.y < 0 || b.x >= n.x || b.y >= n.y) return;
	float ra = texelFetch(uRest, a, 0).r;
	float rb = texelFetch(uRest, b, 0).r;
	if (ra < 0.0 || rb < 0.0) return;
	float ha = texelFetch(uHeight, a, 0).r;
	float hb = texelFetch(uHeight, b, 0).r;
	float requested = uF * ((ha - ra) - (hb - rb) + contact(a) - contact(b));
	// Donor-bounded: limiting changes speed under extreme forcing, never mass.
	float flux = min(ha, max(-hb, requested));
	outHeight.r = isA ? ha - flux : hb + flux;
}
`,oo=`#version 300 es
precision highp float;
uniform sampler2D uHeight;
uniform sampler2D uRest;
out vec4 outSurface;
void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	float rest = texelFetch(uRest, c, 0).r;
	outSurface = vec4(rest < 0.0 ? 0.0 : texelFetch(uHeight, c, 0).r - rest, 0.0, 0.0, 1.0);
}
`,so=`#version 300 es
precision highp float;
precision highp int;
${ls}
${us}
uniform sampler2D uCoverage;
uniform sampler2D uRestFine;
uniform sampler2D uSurface;
uniform sampler2D uDither;
uniform sampler2D uCavity;       // rest blurred at the occlusion scale
uniform float uDpr;
uniform float uCell;          // CSS px
uniform float uRelief;        // CSS px of height per rest unit (rest profile)
uniform float uDentRelief;    // CSS px of height per rest unit (press deviation)
uniform vec3 uBody;           // linear
uniform float uAmbient;
uniform vec3 uLight;
uniform vec3 uEnvLow;
uniform vec3 uEnvHigh;
uniform vec2 uKey;            // radiance, angular sigma
uniform vec4 uBand;           // side, lo, hi, knee
uniform float uOcclusion;     // strength 0–1
uniform float uPeak;          // rest units at the plateau
uniform vec3 uRim;            // radiance, rest level, half-width (CSS px)
out vec4 outColor;

const float F0 = 0.04;        // glaze, n ≈ 1.5

void bspline (float t, out vec4 w, out vec4 dw) {
	float t2 = t * t;
	float s = 1.0 - t;
	w = vec4(s * s * s, 3.0 * t2 * t - 6.0 * t2 + 4.0, -3.0 * t2 * t + 3.0 * t2 + 3.0 * t + 1.0, t2 * t) / 6.0;
	dw = vec4(-0.5 * s * s, 1.5 * t2 - 2.0 * t, -1.5 * t2 + t + 0.5, 0.5 * t2);
}
float softplus (float x) { return x > 30.0 ? x : log(1.0 + exp(x)); }
float compressLum (float l) {
	float k = uBand.w;
	if (uBand.x < 0.0) return clamp(uBand.z - k * softplus((uBand.z - l) / k), 0.0, uBand.z);
	return clamp(uBand.y + k * softplus((l - uBand.y) / k), uBand.y, 1.0);
}
vec3 clampGlyph (vec3 c) {
	c = max(c, vec3(0.0));
	float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
	float target = compressLum(l);
	if (l < 1e-6) return vec3(target);
	float peak = max(c.r, max(c.g, c.b));
	vec3 v = c * min(target / l, 1.0 / peak);
	float lv = dot(v, vec3(0.2126, 0.7152, 0.0722));
	float t = clamp((target - lv) / max(1.0 - lv, 1e-6), 0.0, 1.0);
	return min(v + (1.0 - v) * t, vec3(1.0));
}
vec3 studio (vec3 r) {
	vec2 q = r.xy / max(r.z, 0.05);
	vec3 room = mix(uEnvLow, uEnvHigh, smoothstep(-0.8, 0.8, q.y));
	vec2 dk = q - uLight.xy / uLight.z;
	return room + vec3(1.0, 0.98, 0.95) * uKey.x * exp(-dot(dk, dk) / (2.0 * uKey.y * uKey.y));
}

void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	ivec2 n = textureSize(uRestFine, 0);
	float coverage = texelFetch(uCoverage, c, 0).r;
	if (coverage <= 0.0) {
		outColor = vec4(0.0);
		return;
	}
	float rl = texelFetch(uRestFine, clamp(c - ivec2(1, 0), ivec2(0), n - 1), 0).r;
	float rr = texelFetch(uRestFine, clamp(c + ivec2(1, 0), ivec2(0), n - 1), 0).r;
	float rb = texelFetch(uRestFine, clamp(c - ivec2(0, 1), ivec2(0), n - 1), 0).r;
	float rt = texelFetch(uRestFine, clamp(c + ivec2(0, 1), ivec2(0), n - 1), 0).r;
	vec2 grad = vec2(rr - rl, rt - rb) * 0.5 * uDpr;   // rest units per CSS px

	// Deviation: cubic B-spline over 4×4 cells, C² so the dent has no cell seams.
	ivec2 m = textureSize(uSurface, 0);
	vec2 g = gl_FragCoord.xy / uDpr / uCell - 0.5;
	vec2 f = floor(g);
	vec4 wx, dwx, wy, dwy;
	bspline(g.x - f.x, wx, dwx);
	bspline(g.y - f.y, wy, dwy);
	ivec2 base = ivec2(f) - 1;
	vec2 dgrad = vec2(0.0);
	for (int j = 0; j < 4; j++) {
		for (int i = 0; i < 4; i++) {
			float v = texelFetch(uSurface, clamp(base + ivec2(i, j), ivec2(0), m - 1), 0).r;
			dgrad += vec2(dwx[i] * wy[j], wx[i] * dwy[j]) * v;
		}
	}
	// The press keeps its own (shallower) relief: the deep rest profile would
	// steepen the dent into grazing Fresnel streaks.
	vec3 nrm = normalize(vec3(-(grad * uRelief + dgrad / uCell * uDentRelief), 1.0));
	// Cavity occlusion: how far the surrounding rest surface rises above this
	// one. A straight edge foot sees about half a plateau, a concave corner
	// more, so the smoothstep leaves edges lightly shaded and corners deep.
	float rest0 = texelFetch(uRestFine, c, 0).r;
	float cavity = (texelFetch(uCavity, c, 0).r - rest0) / uPeak;
	float occ = 1.0 - uOcclusion * smoothstep(0.15, 0.75, cavity);
	float diffuse = (uAmbient + (1.0 - uAmbient) * max(dot(nrm, uLight), 0.0) / uLight.z) * occ;
	vec3 r = reflect(vec3(0.0, 0.0, -1.0), nrm);
	float fresnel = F0 + (1.0 - F0) * pow(1.0 - nrm.z, 5.0);
	vec3 color = uBody * diffuse * (1.0 - fresnel) + studio(r) * fresnel * mix(1.0, occ, 0.5);
	// Rim: the glaze catching the key along the light-facing lip, drawn on a
	// level set of the smoothed rest surface (distance ≈ Δrest / |∇rest|), so
	// it is anti-aliased and follows curves with no SDF quantisation ticks.
	vec2 rg = vec2(rr - rl, rt - rb) * 0.5 * uDpr;
	float slope = length(rg);
	float facing = slope > 1e-4 ? max(dot(-rg / slope, normalize(uLight.xy)), 0.0) : 0.0;
	float rimT = (rest0 - uRim.y) / max(slope, 1e-4) / uRim.z;
	color += vec3(1.0, 0.98, 0.95) * uRim.x * exp(-0.5 * rimT * rimT) * facing * facing * occ;
	color = clampGlyph(toneMapNeutral(max(color, vec3(0.0))));

	vec2 px = gl_FragCoord.xy;
	float dither = (texture(uDither, px / 64.0).r * 2.0 - 1.0) / 255.0;
	vec3 srgb = clamp(linearToSrgb(color) + dither, 0.0, 1.0);
	outColor = vec4(srgb * coverage, coverage);
}
`,Kr=512;function Yr(d,e,t,o){const s=d.textContent??"";if(!s.trim()||s.length>Kr)throw new Error("svelte-fluid: EnamelText needs short, nonempty display text");const r=d.firstChild;if(!r||r.nodeType!==Node.TEXT_NODE||d.childNodes.length!==1)throw new Error("svelte-fluid: EnamelText needs one plain text node");const n=getComputedStyle(d);if(n.writingMode!=="horizontal-tb"||n.textTransform!=="none")throw new Error("svelte-fluid: EnamelText supports horizontal, untransformed text");const i=document.createElement("canvas");i.width=t,i.height=o;const a=i.getContext("2d");if(!a)throw new Error("svelte-fluid: no 2D canvas for the enamel raster");a.fillStyle="#000",a.fillRect(0,0,t,o),a.scale(t/Math.max(1,e.width),o/Math.max(1,e.height)),a.font=`${n.fontStyle} ${n.fontWeight} ${n.fontSize} ${n.fontFamily}`,a.letterSpacing=n.letterSpacing==="normal"?"0px":n.letterSpacing,a.wordSpacing=n.wordSpacing==="normal"?"0px":n.wordSpacing,a.fontKerning=n.fontKerning,a.direction=n.direction==="rtl"?"rtl":"ltr",a.textAlign=a.direction==="rtl"?"right":"left",a.textBaseline="alphabetic",a.fillStyle="#fff";const c=document.createRange(),h=[];let p=0;for(const T of s){const w=p;if(p+=T.length,T===`
`||T==="\r")continue;c.setStart(r,w),c.setEnd(r,p);const v=c.getBoundingClientRect(),L=h.at(-1);L&&Math.abs(L.top-v.top)<.5&&!s.slice(L.end,w).includes(`
`)?L.end=p:h.push({start:w,end:p,top:v.top})}const l=[];for(const T of h){c.setStart(r,T.start),c.setEnd(r,T.end);const w=c.getBoundingClientRect(),v=s.slice(T.start,T.end),L=a.measureText(v),S=L.fontBoundingBoxAscent??L.actualBoundingBoxAscent,b=L.fontBoundingBoxDescent??L.actualBoundingBoxDescent,F=w.top-e.top+(w.height-S-b)/2+S,B=(a.direction==="rtl"?w.right:w.left)-e.left;a.fillText(v,B,F),l.push(B,F,w.width)}const f=parseFloat(n.fontSize)||16,E=parseFloat(n.fontWeight)||400,y=JSON.stringify([s,a.font,a.letterSpacing,a.wordSpacing,a.direction,e.width,e.height,t,o,l]);return{canvas:i,fontPx:f,weight:E,key:y}}const $r={tone:"light",body:{r:26,g:28,b:33},page:{r:255,g:255,b:255},reducedMotion:!1},Zr=.06;class Jr{constructor(e){this.options=e,this.canvas=e.canvas,this.config=Xt({...$r},e.config??{}),this.host=ao(this);try{if(!this.host.gl.getExtension("EXT_color_buffer_float"))throw new Error("svelte-fluid: EnamelText needs EXT_color_buffer_float");this.build()}catch(t){throw this.dispose(),t}this.fps=co(this.canvas)}options;canvas;host;config;raster=null;uploadedKey="";coverage=null;sdf=null;jfa=null;restFine=null;blur=null;cavity=null;rest=null;height=null;surface=null;dither=null;cols=0;rows=0;cell=1;cssWidth=1;cssHeight=1;contact=null;held=0;tail=0;accumulator=0;tick=0;settle=!1;dirty=!0;surfaceStale=!0;unsubscribe=null;visible=!0;lost=!1;failed=!1;disposed=!1;presented=!1;last=0;frames=0;fps=null;get frameCount(){return this.frames}get running(){return this.unsubscribe!==null}get grid(){return{cols:this.cols,rows:this.rows,cell:this.cell}}setConfig(e){const t=this.config;this.config=Xt({...t},e),this.config.reducedMotion&&!t.reducedMotion&&(this.held=0,this.contact=null,this.tail=0,this.settle=!0),this.invalidate()}resize(e,t,o){if(this.disposed||!(e>0&&t>0))return;const{width:s,height:r}=fo(e,t,o);this.canvas.width!==s&&(this.canvas.width=s),this.canvas.height!==r&&(this.canvas.height=r),this.cssWidth=e,this.cssHeight=t,this.relayout()}relayout(){if(this.disposed)return;const e=this.canvas.getBoundingClientRect(),t=new DOMRect(e.left,e.top,this.cssWidth,this.cssHeight),o=Yr(this.options.source,t,this.canvas.width,this.canvas.height);o.key!==this.raster?.key&&(this.raster=o,this.invalidate())}press(e,t,o=1){if(this.config.reducedMotion||this.failed||this.disposed||!this.cols)return;const s=Number.isFinite(o)?Math.min(1.5,Math.max(.25,o)):1,r=Math.max(6,K.sigma*(this.raster?.fontPx??16))/this.cell;this.held=s,this.contact={x:e/this.cell,y:(this.cssHeight-t)/this.cell,strength:this.contact?.strength??0,sigma:r},this.tail=K.tail,this.invalidate()}release(){this.held&&(this.held=0,this.tail=K.tail,this.invalidate())}setVisible(e){this.visible=e,this.schedule()}advance(e=1){for(let t=0;t<e;t++)this.frame(1/60);return this.schedule(),this.host&&!this.lost?this.present():Promise.resolve()}busyFrames(e){for(let t=0;t<e;t++)this.press(this.cssWidth*(.2+.6*(t*.618%1)),this.cssHeight/2),this.frame(1/60)}readModel(){const e=this.cols*this.rows,t=o=>{const s=new Float32Array(e*4);return this.host?.run(this,r=>{o&&(r.bindFramebuffer(r.FRAMEBUFFER,o.fbo),r.readPixels(0,0,this.cols,this.rows,r.RGBA,r.FLOAT,s))}),Float32Array.from({length:e},(r,n)=>s[n*4])};return{cols:this.cols,rows:this.rows,height:t(this.height?.read),rest:t(this.rest)}}dispose(){this.disposed||(this.disposed=!0,lo(this.fps),this.stop(),this.dither?.dispose(),this.freeResources(),bt(this),this.host=null)}onContextLost(){this.lost=!0,this.presented=!1,this.stop(),this.dither?.dispose(),this.coverage=this.sdf=this.jfa=this.restFine=this.blur=this.cavity=this.rest=this.height=this.surface=this.dither=null,this.uploadedKey="",j(this.options.onContextLost,"onContextLost")}onContextRestored(){this.lost=!1;try{this.build()}catch(e){this.fail(e);return}j(this.options.onContextRestored,"onContextRestored"),this.invalidate()}build(){const e=this.host;if(e){if(!e.gl.getExtension("EXT_color_buffer_float"))throw new Error("svelte-fluid: EnamelText needs EXT_color_buffer_float");e.run(this,t=>{this.dither=hs(t,()=>this.invalidate(),o=>{this.host?.run(this,()=>o())}),this.jfa=new ho(t,e.ext,(o,s)=>e.program(o,po,s),e.blit.bind(e));for(const[o,s,r]of this.programs())e.program(o,me,s,r)})}}programs(){return[["enamel-rest-sdf",gt,["FROM_SDF"]],["enamel-rest",gt],["enamel-coarse",Qt],["enamel-reset",eo],["enamel-transfer",to],["enamel-surface",oo],["enamel-composite",so]]}freeResources(){const e=this.host?.gl;if(!(!e||this.lost||e.isContextLost())){for(const t of[this.sdf,this.restFine,this.blur,this.cavity,this.rest,this.height?.read,this.height?.write,this.surface])vt(e,t??void 0);e.deleteTexture(this.coverage),this.jfa?.dispose(),this.dither&&e.deleteTexture(this.dither.texture),this.coverage=this.sdf=this.jfa=this.restFine=this.blur=this.cavity=this.rest=this.height=this.surface=this.dither=null}}fail(e){this.failed||(this.failed=!0,this.stop(),j(this.options.onFrameError,"onFrameError",e))}invalidate(){this.dirty=!0,this.schedule()}animating(){return!this.config.reducedMotion&&(this.held>0||this.tail>0)}schedule(){const e=!this.disposed&&!this.lost&&!this.failed&&this.visible&&!!this.raster&&(this.dirty||this.animating());e&&!this.unsubscribe?(this.last=0,this.unsubscribe=uo(this.onFrame,t=>this.fail(t))):e||this.stop()}stop(){this.unsubscribe?.(),this.unsubscribe=null}onFrame=e=>{const t=this.last?Math.min((e-this.last)/1e3,.05):.016666666666666666;this.last=e,this.frame(t),this.host&&!this.lost&&(this.present(),this.fps&&this.fps.p++),this.schedule()};present(){return this.host.present(this,()=>{!this.presented&&!this.disposed&&!this.lost&&!this.failed&&(this.presented=!0,j(this.options.onPresent,"onPresent"))})}frame(e){const t=this.host;if(!t||this.lost||this.failed||!this.raster)return;let o=0;if(this.animating()){if(this.accumulator=Math.min(this.accumulator+e,3/60),o=Math.floor((this.accumulator+1e-6)/K.substep),this.accumulator-=o*K.substep,this.contact){const s=this.held,r=s>this.contact.strength?1:1-Math.exp(-e/Zr);this.contact.strength+=(s-this.contact.strength)*r,!this.held&&this.contact.strength<.001&&(this.contact=null)}this.held||(this.tail=Math.max(0,this.tail-e),this.tail===0&&(this.settle=!0))}t.run(this,s=>{this.ensureResources(s),this.settle?this.blitReset(s):o&&(this.simulate(s,o),this.fps&&this.fps.s++),this.composite(s)}),this.settle=!1,this.dirty=!1,this.frames++}ensureResources(e){const t=this.host,o=this.raster;if(o.key===this.uploadedKey&&this.height)return;const s=this.canvas.width,r=this.canvas.height,n=s/this.cssWidth;this.coverage||(this.coverage=e.createTexture()),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.coverage);for(const y of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,y,e.LINEAR);e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_ALIGNMENT,1);try{e.texImage2D(e.TEXTURE_2D,0,e.R8,e.RED,e.UNSIGNED_BYTE,o.canvas)}finally{e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_ALIGNMENT,4)}this.sdf=this.jfa.build(this.coverage,s,r,this.sdf);const i=(y,T,w)=>y&&y.width===T&&y.height===w?y:(vt(e,y??void 0),Vt(e,T,w,e.R32F,e.RED,e.FLOAT,e.NEAREST));this.restFine=i(this.restFine,s,r),this.blur=i(this.blur,s,r);const a=o.fontPx,c=Math.max(.75,K.smooth*a)*n;this.cavity=i(this.cavity,s,r);const h=(y,T,w,v,L,S)=>{const b=t.program(y,me,gt,T);b.bind(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,w),e.uniform1i(b.uniforms.uSource,0),e.uniform1f(b.uniforms.uDpr,n),e.uniform1f(b.uniforms.uPlateau,K.plateau*a),e.uniform1f(b.uniforms.uPeak,K.peak),e.uniform1f(b.uniforms.uSigma,S),e.uniform2i(b.uniforms.uDir,v[0],v[1]),t.blit(L)};h("enamel-rest-sdf",["FROM_SDF"],this.sdf.texture,[1,0],this.blur,c),h("enamel-rest",void 0,this.blur.texture,[0,1],this.restFine,c);const p=K.occlusion*a*n;h("enamel-rest",void 0,this.restFine.texture,[1,0],this.blur,p),h("enamel-rest",void 0,this.blur.texture,[0,1],this.cavity,p);const l=Xr(this.cssWidth,this.cssHeight,a),f=l.cols!==this.cols||l.rows!==this.rows||l.cell!==this.cell;if(this.cols=l.cols,this.rows=l.rows,this.cell=l.cell,this.rest=i(f?null:this.rest,l.cols,l.rows),f||!this.height){for(const y of[this.height?.read,this.height?.write,this.surface])vt(e,y??void 0);this.height={read:i(null,l.cols,l.rows),write:i(null,l.cols,l.rows)},this.surface=Vt(e,l.cols,l.rows,e.RGBA16F,e.RGBA,e.HALF_FLOAT,e.NEAREST)}const E=t.program("enamel-coarse",me,Qt);E.bind(),e.uniform1i(E.uniforms.uRestFine,this.restFine.attach(0)),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.coverage),e.uniform1i(E.uniforms.uCoverage,1),e.uniform2f(E.uniforms.uCss,this.cssWidth,this.cssHeight),e.uniform1f(E.uniforms.uCell,this.cell),e.uniform1f(E.uniforms.uSolidBelow,K.solidBelow),t.blit(this.rest),this.blitReset(e),this.contact=null,this.held=0,this.tail=0,this.uploadedKey=o.key}blitReset(e){const t=this.host,o=t.program("enamel-reset",me,eo);o.bind(),e.uniform1i(o.uniforms.uRest,this.rest.attach(0)),t.blit(this.height.read),this.surfaceStale=!0}simulate(e,t){const o=this.host,s=this.height,r=o.program("enamel-transfer",me,to);r.bind();const n=r.uniforms;e.uniform1f(n.uF,jr(this.raster.fontPx,this.cell)),e.uniform1f(n.uContactGain,K.contact);const i=this.contact;e.uniform4f(n.uContact,i?.x??0,i?.y??0,i?.strength??0,i?.sigma??1),e.uniform1i(n.uRest,this.rest.attach(1));for(let a=0;a<t;a++,this.tick++)for(const c of Vr(this.tick))e.uniform1i(n.uPhase,c),e.uniform1i(n.uHeight,s.read.attach(0)),o.blit(s.write),[s.read,s.write]=[s.write,s.read];this.surfaceStale=!0}composite(e){const t=this.host;if(this.surfaceStale){const a=t.program("enamel-surface",me,oo);a.bind(),e.uniform1i(a.uniforms.uHeight,this.height.read.attach(0)),e.uniform1i(a.uniforms.uRest,this.rest.attach(1)),t.blit(this.surface),this.surfaceStale=!1}const o=this.raster,s=Ur[this.config.tone],r=Nr(this.config.body,this.config.page,Wr(o.fontPx,o.weight)),n=t.program("enamel-composite",me,so);n.bind();const i=n.uniforms;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.coverage),e.uniform1i(i.uCoverage,0),e.uniform1i(i.uRestFine,this.restFine.attach(1)),e.uniform1i(i.uSurface,this.surface.attach(2)),e.uniform1i(i.uDither,this.dither.attach(3)),e.uniform1f(i.uDpr,this.canvas.width/this.cssWidth),e.uniform1f(i.uCell,this.cell),e.uniform1f(i.uRelief,K.relief*o.fontPx),e.uniform1f(i.uDentRelief,K.dentRelief*o.fontPx),e.uniform3fv(i.uBody,Gr(this.config.body)),e.uniform1f(i.uAmbient,s.ambient),e.uniform3fv(i.uLight,zr),e.uniform3fv(i.uEnvLow,s.envLow),e.uniform3fv(i.uEnvHigh,s.envHigh),e.uniform2f(i.uKey,s.key,s.width),e.uniform4f(i.uBand,r.side,r.lo,r.hi,r.knee),e.uniform1i(i.uCavity,this.cavity.attach(4)),e.uniform1f(i.uOcclusion,s.occlusion),e.uniform1f(i.uPeak,K.peak),e.uniform3f(i.uRim,s.rim,Ir(K.rimInset,K.plateau),Math.max(.6,K.rimWidth*o.fontPx)),t.blit(null)}}var Qr=new Set(["$$slots","$$events","$$legacy","text","tone","color","class"]),ei=ie('<span><span class="source svelte-128kuxc"> </span><canvas aria-hidden="true" class="svelte-128kuxc"></canvas></span>');function ti(d,e){pe(e,!0);let t=V(e,"tone",3,"auto"),o=V(e,"class",3,""),s=ye(e,Qr),r,n,i,a=I(!1),c=null;function h(){const v=fs(r.parentElement),L=mo(getComputedStyle(r).color,v),S=xt(v.r/255,v.g/255,v.b/255),b=t()==="light"||t()==="dark"?t():S<.179?"dark":"light";return{page:v,body:L,tone:b}}let p;function l(){if(!c)return;const v=p??i.getBoundingClientRect();try{c.resize(v.width,v.height,devicePixelRatio)}catch(L){console.warn("svelte-fluid: EnamelText shows plain text",L),f()}}function f(){P(a,!1),c?.dispose(),c=null}xe(()=>{try{c=new Jr({canvas:i,source:n,config:h(),onPresent:()=>P(a,!0),onFrameError:f,onContextLost:()=>P(a,!1)})}catch(M){console.warn("svelte-fluid: EnamelText unavailable; showing plain text",M);return}const v=new ResizeObserver(([M])=>{p=M.contentRect,l()});v.observe(i);const L=new ResizeObserver(l);try{L.observe(i,{box:"device-pixel-content-box"})}catch{}window.addEventListener("resize",l);const S=new IntersectionObserver(([M])=>c?.setVisible(M.isIntersecting));S.observe(r);const b=vo(M=>c?.setConfig({reducedMotion:M}));document.fonts?.addEventListener("loadingdone",l),document.fonts?.ready.then(l),l();let F=-1;const B=M=>{const G=i.getBoundingClientRect(),$=M.pointerType!=="mouse"&&M.pressure>0&&M.pressure!==.5?.5+M.pressure:1;c?.press(M.clientX-G.left,M.clientY-G.top,$)},_=M=>{M.button===0&&(F=M.pointerId,B(M))},k=M=>{M.pointerId===F&&B(M)},U=M=>{M.pointerId===F&&(F=-1,c?.release())};return r.addEventListener("pointerdown",_),addEventListener("pointermove",k),addEventListener("pointerup",U),addEventListener("pointercancel",U),()=>{r.removeEventListener("pointerdown",_),removeEventListener("pointermove",k),removeEventListener("pointerup",U),removeEventListener("pointercancel",U),document.fonts?.removeEventListener("loadingdone",l),v.disconnect(),L.disconnect(),window.removeEventListener("resize",l),S.disconnect(),b(),f()}}),re(()=>{e.text,t(),e.color,c&&es().then(()=>{c&&(c.setConfig(h()),l())})});var E=ei();be(E,()=>({class:`enamel-text ${o()??""}`,...s,[Fe]:{live:x(a)},[We]:{color:e.color}}),void 0,void 0,void 0,"svelte-128kuxc");var y=m(E),T=m(y,!0);g(y),X(y,v=>n=v,()=>n);var w=u(y);X(w,v=>i=v,()=>i),g(E),X(E,v=>r=v,()=>r),le(()=>he(T,e.text)),H(d,E),fe()}var oi=ie('<h3 data-ink-resist="" style="margin: 0 0 0.5rem; color: inherit; width: fit-content">Field notes</h3> <p data-ink-resist="" style="margin: 0 0 1rem; max-width: 28rem; width: fit-content; color: inherit">Pigment mixes subtractively and dries into the grain.</p> <button data-ink-resist="" data-ink-wick="0" style="padding: 0.5rem 1rem; border: 1px solid #1d1a14; border-radius: 8px; background: #fffaf0; color: #1d1a14; font: inherit; cursor: pointer">Keep this dry</button>',1),si=Jo('<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor"></path></svg>'),ri=ie('<h3 style="margin: 0 0 0.5rem; color: inherit">Tide tables</h3> <p style="margin: 0 0 0.5rem; max-width: 28rem; color: inherit">The text stays selectable and crisp.</p> <a href="#liquidcaustics" style="color: #a4bce6">A focusable link</a>',1),ii=ie(`<!> <h1>Components</h1> <p class="subtitle">Fifteen components. Six wrap the fluid engine; two are liquid-glass and capillary buttons; seven are interface primitives on a shared WebGL2 context.</p> <ul class="component-index svelte-pef63v"><li>Fluid: <a href="#fluid">Fluid</a>, <a href="#fluidbackground">FluidBackground</a>, <a href="#fluidreveal">FluidReveal</a>, <a href="#fluiddistortion">FluidDistortion</a>, <a href="#fluidstick">FluidStick</a>, <a href="#fluidtext">FluidText</a></li> <li>Liquid Glass &amp; Metaball buttons: <a href="#fluidbutton">FluidButton</a>, <a href="#metaballbutton">MetaballButton</a></li> <li>Interface primitives: <a href="#inkpaper">InkPaper</a>, <a href="#liquidbutton">LiquidButton</a>, <a href="#liquidsegmented">LiquidSegmented</a>, <a href="#liquiddropzone">LiquidDropZone</a>, <a href="#liquidcaustics">LiquidCaustics</a>, <a href="#liquidtoggle">LiquidToggle</a>, <a href="#enameltext">EnamelText</a></li></ul> <h2 id="fluid">&lt;Fluid&gt;</h2> <p><strong>Input:</strong> mouse, touch and pen drags (<code>pointerInput</code>); hover splats only with <code>splatOnHover</code>, never for touch; pen pressure scales force. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <p>Accepts all <a>FluidConfig</a> props plus:</p> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>width</code></td><td><code>number</code></td><td>—</td><td>Fixed width in CSS px. Omit to fill parent.</td></tr><tr><td><code>height</code></td><td><code>number</code></td><td>—</td><td>Fixed height in CSS px. Omit to fill parent.</td></tr><tr><td><code>maxPixelRatio</code></td><td><code>number | null</code></td><td><code>null</code></td><td>Cap physical pixels per CSS pixel. The default, <code>null</code>, uses native device DPR; pass e.g. <code>2</code> to cap on DPR 3+ displays. CSS quality tiers are unchanged.</td></tr><tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on wrapper div.</td></tr><tr><td><code>style</code></td><td><code>string</code></td><td>—</td><td>Inline style on wrapper div.</td></tr><tr><td><code>lazy</code></td><td><code>boolean | 'once'</code></td><td><code>false</code></td><td>Defer engine until the element enters the viewport. <code>true</code> tears down when scrolled away; <code>'once'</code> constructs on first entry and keeps the simulation alive (auto-paused offscreen).</td></tr><tr><td><code>autoPause</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Pause the RAF loop when not visible or tab is hidden.</td></tr><tr><td><code>preferSharedContext</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Use the shared WebGL2 context instead of a dedicated context slot.</td></tr><tr><td><code>fallback</code></td><td><code></code></td><td>—</td><td>Custom UI rendered when WebGL is permanently unavailable. Receives the typed failure <code>reason</code>. Takes precedence over <code>poster</code>.</td></tr><tr><td><code>poster</code></td><td><code>string</code></td><td>—</td><td>Static image (object-fit: cover) shown when WebGL is unavailable and no <code>fallback</code> is given.</td></tr><tr><td><code>posterAlt</code></td><td><code>string</code></td><td><code>''</code></td><td>Alt text for <code>poster</code>; empty means decorative.</td></tr><tr><td><code>fallbackText</code></td><td><code>string</code></td><td><em>see below</em></td><td>Visually-hidden message for the default fallback, discoverable by assistive tech (rendered alongside a <code>poster</code> too). Set <code>''</code> to suppress for purely decorative instances.</td></tr><tr><td><code>onReady</code></td><td><code>() =&gt; void</code></td><td>—</td><td>Called after the engine is constructed and its first frame is scheduled; fires again when a <code>lazy</code> instance rebuilds. Throwing callbacks are caught and logged.</td></tr><tr><td><code>onError</code></td><td><code>(error: Error) =&gt; void</code></td><td>—</td><td>Called when engine construction fails — a <code>WebGLUnavailableError</code> (check <code>.reason</code>) or another init error. Throwing callbacks are caught and logged.</td></tr></tbody></table> <div class="callout"><strong>WebGL fallback:</strong> when WebGL is <em>permanently</em> unavailable (no WebGL, or no half-float texture support), <code>&lt;Fluid&gt;</code> renders your <code>fallback</code> snippet, else a <code>poster</code> image, else a <code>backColor</code> fill with a visually-hidden <code>fallbackText</code> (default: <em>"This animation requires WebGL, which isn't available in your browser."</em>). Transient failures, such as the browser's live-context cap on a dense <code>lazy</code> page, stay blank and retry on the next scroll. <code>transparent</code> stays see-through; <code>reveal</code> uses the cover color and shows the fallback on <em>any</em> failure, so hidden content is never exposed. For <code>distortion</code>, pass <code>poster=&#123;yourImageUrl&#125;</code>. <a><code>requireHardwareAcceleration</code></a> also treats a software-only renderer as unavailable. <code>isWebGLAvailable()</code> is exported. A frame that throws at runtime is terminal: the engine is evicted, <code>onError</code> fires once, and the fallback appears with reason <code>'render-failed'</code>; it is never retried.</div> <div class="callout"><strong>Reduced motion:</strong> under <code>prefers-reduced-motion: reduce</code> every component settles the opening scene for a fixed 60 steps at 1/60 s, renders one finished frame, and stays still with no animation loop and no pointer response. <code>FluidReveal</code> drops its cover so content shows in full; auto-animation (<code>autoAnimate</code>) is skipped. The preference is followed live in both directions.</div> <p><code>bind:this</code> gives an object whose <code>handle</code> is a <a><code>FluidHandle</code></a>.</p> <h2 id="fluidbackground">&lt;FluidBackground&gt;</h2> <p>Wrap your page content in it. The canvas is fixed to the viewport, behind the content.</p> <p><strong>Input:</strong> pointer events are read from <code>window</code>; the canvas never intercepts clicks or touch scrolling. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <p>Elements inside the slot that match <code>exclude</code> become holes the fluid flows around, updated on scroll, resize and DOM mutation.</p> <p>For a hole that is not a rectangle, put <code>data-fluid-exclude-path</code> (SVG path data) and <code>data-fluid-exclude-viewbox</code> (<code>"x y w h"</code>, default <code>"0 0 100 100"</code>) on an element in the slot. The path is fitted into the element's bounding box, centred at uniform scale, and only that outline blocks the fluid. It needs no <code>exclude</code> match, ignores <code>excludeRadius</code> and <code>excludePad</code>, and is skipped inside an element <code>exclude</code> already matches. <code>&lt;TeslaValve&gt;</code> with transparent walls publishes its channel outline this way.</p> <div class="callout"><strong>Composition:</strong> slot content defaults to <code>pointer-events: none</code> so window-level pointer input keeps feeding the fluid. Restore <code>pointer-events: auto</code> on interactive descendants. Only elements inside the slot can match <code>exclude</code>.</div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>exclude</code></td><td><code>string</code></td><td>—</td><td>CSS selector, matched inside the slot only.</td></tr><tr><td><code>excludeRadius</code></td><td><code>number</code></td><td><code>16</code></td><td>Border radius of exclusion zones in CSS px.</td></tr><tr><td><code>excludePad</code></td><td><code>number</code></td><td><code>0</code></td><td>Padding around exclusion zones in CSS px.</td></tr><tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on wrapper div.</td></tr><tr><td><code>style</code></td><td><code>string</code></td><td>—</td><td>Inline style on wrapper div.</td></tr><tr><td><code>minContrast</code></td><td><code>number</code></td><td><code>0</code> (off)</td><td>WCAG ratio the fluid must keep against <code>contrastColor</code>. Use <code>4.5</code> for body text.</td></tr><tr><td><code>contrastColor</code></td><td><code>RGB</code></td><td>content's computed text colour</td><td>Text colour (0–255) to guarantee contrast against. Set it when text colours vary or change at runtime.</td></tr></tbody></table> <div class="callout"><strong>Contrast:</strong> with <code></code> every fluid pixel is lightened or darkened (hue kept) until it meets AA against the text colour; pixels that already pass are untouched. Glass presets are excluded because reflections composite after this pass. The text colour is read once on mount; pass <code>contrastColor</code> for theme switches or per-section colours.</div> <p>Defaults to <code>pointerTarget='window'</code>, <code>splatOnHover=true</code>, <code>splatRadius=0.075</code>, <code>splatForce=2000</code>, <code>velocityDissipation=0.45</code>, and <code>pressureIterations=10</code> (calibrated for a 64-grid full-viewport canvas). Also accepts <code>maxPixelRatio</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a>FluidConfig</a> props.</p> <h2 id="fluidreveal">&lt;FluidReveal&gt;</h2> <p><strong>Input:</strong> touch is forced harder than mouse; the first pointer or touch interaction stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>revealSensitivity</code></td><td><code>number</code></td><td><code>0.1</code></td><td>Higher = less dye needed to reveal.</td></tr><tr><td><code>revealCurve</code></td><td><code>number</code></td><td><code>0.5</code></td><td>Power exponent for reveal alpha. Higher = crisper edge.</td></tr><tr><td><code>revealCoverImageUrl</code></td><td><code>string | null</code></td><td><code>null</code></td><td>URL of an image or texture for the top cover layer. Scratching fades cleanly to transparent unless a fringe/accent colour is explicitly set. Also used as default WebGL-unavailable poster.</td></tr><tr><td><code>revealCoverFit</code></td><td><code>'cover' | 'contain' | 'tile'</code></td><td><code>'cover'</code></td><td>How the cover texture fits the canvas (<code>'tile'</code> repeats seamlessly at its natural aspect ratio).</td></tr><tr><td><code>revealCoverScale</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Texture size multiplier (<code>&gt; 1</code> zooms in / larger tiles, <code>&lt; 1</code> shrinks / denser tiles).</td></tr><tr><td><code>revealCoverColor</code></td><td><code>RGB</code></td><td><code></code></td><td>Solid cover colour (0–1 linear). Also fills while <code>revealCoverImageUrl</code> loads, on error, and in <code>'contain'</code> margins.</td></tr><tr><td><code>revealAccentColor</code></td><td><code>RGB | null</code></td><td><code></code></td><td>Inner fringe at reveal edges, 0–1 linear. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td></tr><tr><td><code>revealFringeColor</code></td><td><code>RGB | null</code></td><td><code></code></td><td>Outer fringe between cover and accent, 0–1 linear. Off by default with a cover texture; pass an RGB to opt in or <code>null</code> to clear.</td></tr><tr><td><code>fadeBack</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Revealed areas fade back to covered.</td></tr><tr><td><code>densityDissipation</code></td><td><code>number</code></td><td>—</td><td>Per-frame multiplier here: 1.0 = permanent, 0.99 = slow fade. Overrides <code>fadeBack</code>.</td></tr><tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Reveal along a looping path until the first interaction.</td></tr><tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Speed multiplier.</td></tr></tbody></table> <p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a>FluidConfig</a> props.</p> <p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p> <div class="callout"><strong>Note:</strong> the canvas sits on top of the children, so links and buttons inside the slot get no pointer events.</div> <div class="callout"><strong>Contrast:</strong> fully revealed pixels (cover alpha under 0.1) keep at least 80% of your text's own contrast (measured, 5th percentile). The cover and fringe are <em>not</em> AA-guaranteed: do not put essential text only reachable through a half-revealed cover. Reduced-motion users get the content with no cover. Pick <code>revealCoverColor</code> and text colour as a pair with at least 4.5:1.</div> <h2 id="fluiddistortion">&lt;FluidDistortion&gt;</h2> <p><strong>Input:</strong> the first pointer or touch interaction stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>src</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong></td></tr><tr><td><code>distortionPower</code></td><td><code>number</code></td><td><code>0.4</code></td><td>0–1. Each <code>distortionField</code> is scaled to look comparably strong.</td></tr><tr><td><code>distortionField</code></td><td><code>'pressure' | 'acceleration' | 'velocity'</code></td><td><code>'pressure'</code></td><td>What warps the image: pressure (bulges where fluid crowds, sinks into swirl centres), acceleration (moves only where the flow speeds up, slows or turns) or velocity (slides along the flow, the pre-1.4 look).</td></tr><tr><td><code>intensity</code></td><td><code>number</code></td><td><code>24</code></td><td>How much dye each interaction injects.</td></tr><tr><td><code>distortionFit</code></td><td><code>'cover' | 'contain'</code></td><td><code>'cover'</code></td><td></td></tr><tr><td><code>distortionScale</code></td><td><code>number</code></td><td><code>1.0</code></td><td>&gt;1 zooms out, &lt;1 zooms in.</td></tr><tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Distort along a looping path until the first interaction.</td></tr><tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>1.0</code></td><td>Speed multiplier.</td></tr><tr><td><code>initialSplats</code></td><td><code>number</code></td><td><code>20</code></td><td>Random splats at startup; 0 starts undistorted.</td></tr><tr><td><code>bleed</code></td><td><code>number</code></td><td><code>60</code></td><td>Extra canvas px beyond each visible edge, so velocity does not bounce at the boundary.</td></tr></tbody></table> <p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a>FluidConfig</a> props.</p> <p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p> <h2 id="fluidstick">&lt;FluidStick&gt;</h2> <p>Dye fades slower on the mask, and a small pressure push moves fluid around it.</p> <p><strong>Input:</strong> hover splats are on by default; the first pointer activity stops <code>autoAnimate</code>. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>text</code></td><td><code>string</code></td><td>—</td><td>Mask text.</td></tr><tr><td><code>font</code></td><td><code>string</code></td><td><code>'bold 72px sans-serif'</code></td><td></td></tr><tr><td><code>d</code></td><td><code>string</code></td><td>—</td><td>SVG path data. Takes precedence over <code>text</code> if both are set.</td></tr><tr><td><code>maskViewBox</code></td><td><code>[n, n, n, n]</code></td><td><code>[0,0,100,100]</code></td><td>viewBox for path mode.</td></tr><tr><td><code>maskFillRule</code></td><td><code>'nonzero' | 'evenodd'</code></td><td><code>'nonzero'</code></td><td>Fill rule for path mode.</td></tr><tr><td><code>maskResolution</code></td><td><code>number</code></td><td><code>512</code></td><td>Mask rasterization resolution.</td></tr><tr><td><code>maskBlur</code></td><td><code>number</code></td><td><code>4</code></td><td>Blur radius in mask pixels.</td></tr><tr><td><code>maskPadding</code></td><td><code>number</code></td><td><code>0.9</code></td><td>Fraction of the mask the text fills (text mode only).</td></tr><tr><td><code>stickyStrength</code></td><td><code>number</code></td><td><code>0.95</code></td><td>How strongly dissipation is reduced on the mask. 1 = dye never fades.</td></tr><tr><td><code>stickyPressure</code></td><td><code>number</code></td><td><code>0.15</code></td><td>Pressure on the mask that pushes fluid around it.</td></tr><tr><td><code>stickyAmplify</code></td><td><code>number</code></td><td><code>2.0</code></td><td>Splat intensity multiplier on the mask.</td></tr><tr><td><code>autoAnimate</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Deposit dye along a looping path until the first interaction.</td></tr><tr><td><code>autoAnimateSpeed</code></td><td><code>number</code></td><td><code>2.0</code></td><td>Speed multiplier.</td></tr><tr><td><code>autoAnimateDuration</code></td><td><code>number</code></td><td><code>5.0</code></td><td>Seconds before <code>autoAnimate</code> stops. 0 = until interaction.</td></tr></tbody></table> <p>Also accepts <code>width</code>, <code>height</code>, <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a>FluidConfig</a> props.</p> <p>Older prop names still work as <code>@deprecated</code> aliases and will be removed in 2.0.</p> <h2 id="fluidtext">&lt;FluidText&gt;</h2> <p>Wraps <code>&lt;Fluid&gt;</code> with an <code>svgPath</code> text container. The aspect ratio follows the text, so the glyph height stays the same at any length.</p> <p><strong>Input:</strong> same as <code>&lt;Fluid&gt;</code>. The wrapper is <code>role="img"</code> labelled by the text. No keyboard role; the canvas is <code>aria-hidden</code>.</p> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>text</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong></td></tr><tr><td><code>font</code></td><td><code>string</code></td><td><code>'bold 100px "Helvetica Neue", Arial, sans-serif'</code></td><td></td></tr><tr><td><code>maskResolution</code></td><td><code>number</code></td><td><code>512</code></td><td>Mask rasterization resolution.</td></tr><tr><td><code>height</code></td><td><code>number</code></td><td>—</td><td>Fixed height in CSS px.</td></tr><tr><td><code>minContrast</code></td><td><code>number</code></td><td><code>4.5</code></td><td>WCAG AA ratio the glyph outline keeps against the page at every text size. Explicit <code>3</code> is valid for large text; use <code>1</code> to disable.</td></tr><tr><td><code>contrastColor</code></td><td><code>RGB</code></td><td>nearest opaque ancestor background</td><td>Page colour (0–255) to guarantee contrast against. Measured once on mount; set it for gradients, images or theme switches.</td></tr></tbody></table> <div class="callout"><strong>Contrast:</strong> the canvas is transparent, so a thin ~1.5 CSS px outline keeps at least 4.5:1 against the page by default; interior dye is unchanged. WebGL1 builds the outline from the coverage mask. Page colour is measured once on mount; image or gradient backgrounds need an explicit <code>contrastColor</code>.</div> <p>Also accepts <code>class</code>, <code>style</code>, <code>maxPixelRatio</code>, <code>lazy</code>, <code>autoPause</code>, <code>fallback</code>, <code>poster</code>, <code>posterAlt</code>, <code>fallbackText</code>, <code>onReady</code>, <code>onError</code>, and all <a>FluidConfig</a> props. Defaults to <code>transparent=true</code>.</p> <h2 id="interface-primitives">Interface primitives</h2> <p>Each is a native element (button, radio group, file input, switch, <code>span</code> or <code>div</code>) with a decorative WebGL2 surface. They share one WebGL2 context per page, so a dense page does not hit the browser's context cap. Without WebGL2 each renders a plain native control that behaves identically. They are not <code>&lt;Fluid&gt;</code> wrappers and take no <code>FluidConfig</code> props.</p> <h2 id="inkpaper">&lt;InkPaper&gt;</h2> <div class="example svelte-pef63v"><!></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>paper</code></td><td><code>string</code></td><td><code>#f4ecdc</code></td><td>Paper colour, any CSS colour (normalised to opaque sRGB). Also the fallback background.</td></tr><tr><td><code>pigments</code></td><td><code>string[]</code></td><td>4 built-in colours</td><td>Up to four <code>#rgb</code>/<code>#rrggbb</code> pigments, mixed subtractively. Invalid entries are dropped.</td></tr><tr><td><code>brush</code></td><td><code>InkBrush</code></td><td><code>&#123; size: 23, water: 1, pigment: null &#125;</code></td><td><code>size</code> in CSS px (2–120), <code>water</code> relative load (0.1–3), <code>pigment</code> index or <code>null</code> to rotate after each pause. Omitted fields keep their value.</td></tr><tr><td><code>seed</code></td><td><code>number</code></td><td><code>1</code></td><td>Seeds the grain and opening wash.</td></tr><tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Content above the paper. Descendants with <code>data-ink-resist</code> stay dry; focusing or hovering a <code>data-ink-wick</code> descendant blooms pigment (an integer value picks the pigment).</td></tr><tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLDivElement&gt;</code></td><td>—</td><td>All other <code>div</code> attributes are forwarded.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> pen pressure scales the brush. Vertical touch drags still scroll the page. The paper takes no keyboard input; focusing a <code>data-ink-wick</code> control blooms pigment around it.<br/> <strong>Reduced motion:</strong> no painting and no animation; the paper settles to one finished still.<br/> <strong>Contrast:</strong> pigment never covers a <code>data-ink-resist</code> box. Keep body text at 4.5:1 against the paper and the darkest pigment mix.<br/> <strong>No WebGL2:</strong> the <code>div</code> is a flat <code>paper</code> colour and every child works.</div> <h2 id="fluidbutton">&lt;FluidButton&gt;</h2> <p>A native <code>&lt;button&gt;</code> (or <code>&lt;a href&gt;</code>) with a live fluid core behind refracting glass, on the shared WebGL2 context.</p> <div class="example example-row svelte-pef63v"><!> <!> <!> <!> <!> <!></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>variant</code></td><td><code>FluidButtonVariant</code></td><td><code>'glass'</code></td><td><code>'glass' | 'primary' | 'secondary' | 'frosted' | 'paper' | 'obsidian' | 'prismatic' | 'milk' | 'neon' | 'subtle'</code></td></tr><tr><td><code>shape</code></td><td><code>FluidButtonShape</code></td><td><code>'pill'</code></td><td><code>'pill' | 'squircle' | 'rounded' | 'square' | 'circle'</code></td></tr><tr><td><code>size</code></td><td><code>FluidButtonSize</code></td><td><code>'md'</code></td><td><code>'xs' | 'sm' | 'md' | 'lg' | 'icon'</code></td></tr><tr><td><code>motion</code></td><td><code>FluidButtonMotion</code></td><td><code>'hover'</code></td><td><code>'hover'</code> (calm at rest, wakes on pointer), <code>'ambient'</code>, <code>'energetic'</code>, or <code>'still'</code>.</td></tr><tr><td><code>palette</code></td><td><code>FluidButtonPalette</code></td><td><code>'auto'</code></td><td><code>'auto' | 'amber' | 'copper' | 'ocean' | 'aurora' | 'sunset' | 'monochrome' | 'prismatic'</code></td></tr><tr><td><code>filter</code></td><td><code>FluidButtonFilter</code></td><td>variant default</td><td>Composable overrides: <code>blur</code>, <code>saturate</code>, <code>brightness</code>, <code>contrast</code>, <code>opacity</code>, <code>backdropBlur</code>, <code>hueRotate</code>. Explicit fields win over <code>frostiness</code>.</td></tr><tr><td><code>glassAlpha</code></td><td><code>number</code></td><td>variant tint</td><td>0–1 opacity of the tint over everything seen through the lens, under the label. ≈0.3–0.5 for text labels; ≈0.1 for icon buttons.</td></tr><tr><td><code>frostiness</code></td><td><code>number</code></td><td>variant frost</td><td>CSS px. Drives the backdrop blur, the lens frost and the fluid blur together. <code>0</code> is clear; the <code>glass</code> variant uses 0.7.</td></tr><tr><td><code>glassChromatic</code></td><td><code>number</code></td><td>variant default</td><td>Chromatic aberration (0 = off). Scaled to the button so <code>xs</code> and <code>lg</code> fringe alike.</td></tr><tr><td><code>glassRefraction</code></td><td><code>number</code></td><td>variant default</td><td>Bezel refraction strength; swells on hover and press.</td></tr><tr><td><code>fluid</code></td><td><code>boolean</code></td><td><code>true</code></td><td><code>false</code> keeps the glass lens, rim and sheen but creates no WebGL engine. Use it when a page has many buttons. Read at mount.</td></tr><tr><td><code>href</code></td><td><code>string</code></td><td>—</td><td>Renders an <code>&lt;a&gt;</code> instead of a <code>&lt;button&gt;</code>.</td></tr><tr><td><code>active</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Selected / pressed state.</td></tr></tbody></table> <h3 id="liquid-design">Usage</h3> <ul><li><strong>Prefer icon buttons.</strong> Use <code>shape="circle"</code> or <code>"squircle"</code> with <code>size="icon"</code>, a low <code>glassAlpha</code> and an <code>aria-label</code>/<code>title</code>. Keep text-only buttons for actions no icon conveys unambiguously.</li> <li><strong>Text needs alpha.</strong> Raise <code>glassAlpha</code> (or use <code>subtle</code>/<code>paper</code>/<code>frosted</code>) under a text label; <code>frostiness</code> softens a busy backdrop.</li> <li><strong>Limit live fluid.</strong> Keep it for a few main actions; pass <code></code> to repeated ones.</li></ul> <h2 id="metaballbutton">&lt;MetaballButton&gt;</h2> <p>A native <code>&lt;button&gt;</code> (or <code>&lt;a href&gt;</code>) shaped by a Rayleigh–Lamb capillary droplet on the shared WebGL2 context. Clicking an edge launches directional travelling waves across modes <em>m</em> = 2–5; dragging away stretches a smooth-min liquid tether that snaps via Plateau–Rayleigh pinch-off and recoils back into the droplet. Zero FBOs and 0% idle GPU for <code>glass</code>, <code>mercury</code>, and <code>gel</code>; <code>fluid</code> masks a live Navier–Stokes core cleanly inside the deforming silhouette.</p> <div class="example example-row svelte-pef63v" style="padding: 2.2rem 1.5rem; gap: 1.5rem; flex-wrap: wrap;"><!> <!> <!> <!></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>look</code></td><td><code>MetaballLook</code></td><td><code>'glass'</code></td><td><code>'glass' | 'mercury' | 'gel' | 'fluid'</code> optical surface shader.</td></tr><tr><td><code>material</code></td><td><code>MetaballMaterial</code></td><td><code>'water'</code></td><td><code>'mercury' | 'water' | 'jelly' | 'honey'</code> physical capillary stiffness, viscous decay, and snap recoil preset.</td></tr><tr><td><code>cursorMode</code></td><td><code>MetaballCursorMode</code></td><td><code>'attract'</code></td><td><code>'attract'</code> pulls a smooth-min liquid tether toward the pointer; <code>'repel'</code> indents the boundary away from it.</td></tr><tr><td><code>pinchOff</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Enables deliberate Plateau–Rayleigh neck pinch-off (with neck satellites and temporary mass-loss recoil) when pulling past breakup.</td></tr><tr><td><code>splatter</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Enables material-aware rim splatter on high-speed cursor slashes above <code>pinchSpeedThreshold</code> (water &amp; mercury shed fine spray; jelly wobbles; honey resists atomizing).</td></tr><tr><td><code>pinchSpeedThreshold</code></td><td><code>number</code></td><td><code>520</code></td><td>Speed boundary (CSS px/s) separating slow, deliberate meniscus draws from fast rim-splatter slashes.</td></tr><tr><td><code>gravity</code></td><td><code>boolean | number | Vec2</code></td><td><code>false</code></td><td>Gravitational acceleration on pinched-off droplets competing with magnetic cursor attraction (<code>true</code> = smooth ~0.19g downward default, number scales downward, or <code>&#123; x, y &#125;</code> in CSS px/s²).</td></tr><tr><td><code>escapeBounds</code></td><td><code>boolean</code></td><td><code>true</code></td><td>Renders pinched-off aerodynamic teardrops in a lightweight floating viewport canvas so they stay visible across component boundaries and <code>overflow: hidden</code> containers.</td></tr><tr><td><code>shape</code></td><td><code>MetaballShape</code></td><td><code>'pill'</code></td><td><code>'pill' | 'circle' | 'squircle' | 'rounded'</code> rest contour.</td></tr><tr><td><code>size</code></td><td><code>MetaballButtonSize</code></td><td><code>'md'</code></td><td><code>'sm' | 'md' | 'lg'</code>.</td></tr><tr><td><code>tone</code></td><td><code>LiquidTone</code></td><td><code>'auto'</code></td><td><code>'auto' | 'light' | 'dark'</code>; <code>'auto'</code> measures the page colour behind the button.</td></tr><tr><td><code>accent</code></td><td><code>RGB | string</code></td><td>look default</td><td>Optional linear RGB (0–1) or <code>#rrggbb</code> hex tint for <code>gel</code> absorption and <code>glass</code>/<code>fluid</code> sheen.</td></tr><tr><td><code>stiffness</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on the material's Rayleigh–Lamb natural frequency (0.3–2.5).</td></tr><tr><td><code>damping</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on viscous mode damping (0.25–3.0).</td></tr><tr><td><code>pull</code></td><td><code>number</code></td><td><code>1</code></td><td>Multiplier on pointer attraction/repulsion strength (0–2.0).</td></tr><tr><td><code>bleed</code></td><td><code>number</code></td><td><code>56</code></td><td>Overflow canvas margin in CSS px around the button for tethers and ripples.</td></tr><tr><td><code>href</code></td><td><code>string</code></td><td>—</td><td>Renders an <code>&lt;a&gt;</code> instead of a <code>&lt;button&gt;</code> (<code>target</code> and <code>rel</code> supported).</td></tr><tr><td><code>onpinchoff</code></td><td><code>(info) =&gt; void</code></td><td>—</td><td>Fires with <code>&#123; angle, count &#125;</code> whenever a Plateau–Rayleigh neck pinch-off snaps.</td></tr></tbody></table> <div class="callout"><strong>Input &amp; keyboard:</strong> native <code>&lt;button&gt;</code> / <code>&lt;a&gt;</code> with a stable layout box; Enter/Space sends a center capillary pulse and the focus ring follows the deforming SDF contour.<br/> <strong>Reduced motion:</strong> disables capillary waves, tether stretching, and label inertia; draws a settled still droplet.<br/> <strong>No WebGL2:</strong> renders a clean, styled native button with identical semantics.</div> <h2 id="liquidbutton">&lt;LiquidButton&gt;</h2> <p><em>Deprecated:</em> use <a href="#fluidbutton"><code>&lt;FluidButton&gt;</code></a> for new code.</p> <div class="example svelte-pef63v"><!></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr><tr><td><code>type</code></td><td><code>'button' | 'submit' | 'reset'</code></td><td><code>'button'</code></td><td></td></tr><tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Label, drawn in the DOM above the liquid.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLButtonAttributes</code></td><td>—</td><td>Every native attribute and handler (<code>onclick</code>, <code>disabled</code>, <code>aria-*</code>) is forwarded to the <code>&lt;button&gt;</code>.</td></tr><tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on the root element.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> a native <code>&lt;button&gt;</code>; every activation sends one ripple (pen pressure scales it). Focus ring on <code>:focus-visible</code>. Minimum height 2.75rem.<br/> <strong>Reduced motion:</strong> presses add no ripple; the surface is drawn once as a still.<br/> <strong>Contrast:</strong> the label rides above the liquid; light added under it is clamped so the label keeps at least 4.5:1 in both tones.<br/> <strong>No WebGL2 / forced colours:</strong> a gradient-filled native button; system colours under <code>forced-colors</code>.</div> <h2 id="liquidsegmented">&lt;LiquidSegmented&gt;</h2> <div class="example svelte-pef63v"><!> <p class="example-out svelte-pef63v">Selected: <code> </code></p></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>options</code></td><td><code>&#123; value: string; label: string &#125;[]</code></td><td>—</td><td><strong>Required.</strong></td></tr><tr><td><code>value</code></td><td><code>string</code></td><td>—</td><td>Selected value; <code>bind:value</code>.</td></tr><tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong> Radio group name; unique on the page.</td></tr><tr><td><code>legend</code></td><td><code>string</code></td><td>—</td><td><strong>Required.</strong> Visible group label (<code>&lt;legend&gt;</code>).</td></tr><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr><tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr><tr><td><code>onchange</code></td><td><code>(value: string) =&gt; void</code></td><td>—</td><td>Called with the new value after a user selection. Exceptions are caught and logged.</td></tr><tr><td><code>class</code></td><td><code>string</code></td><td>—</td><td>Class on the <code>&lt;fieldset&gt;</code>.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLFieldsetAttributes</code></td><td>—</td><td>Native fieldset attributes are forwarded to the <code>&lt;fieldset&gt;</code>.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> a <code>&lt;fieldset&gt;</code> of native radios: arrow keys move and select, and it submits in forms.<br/> <strong>Reduced motion:</strong> the lens snaps to the selection with no slosh.<br/> <strong>Contrast:</strong> labels keep at least 4.5:1 against the surface in both tones.<br/> <strong>No WebGL2 / forced colours:</strong> a plain segmented control; system colours under <code>forced-colors</code>.</div> <h2 id="liquiddropzone">&lt;LiquidDropZone&gt;</h2> <div class="example svelte-pef63v"><!> <p class="example-out svelte-pef63v"> </p></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>accept</code></td><td><code>string</code></td><td>—</td><td>Native <code>accept</code> list; dropped files are filtered by it too.</td></tr><tr><td><code>multiple</code></td><td><code>boolean</code></td><td><code>false</code></td><td>Allow several files; otherwise a drop keeps the first match.</td></tr><tr><td><code>label</code></td><td><code>string</code></td><td><code>'Choose a file or drop it here'</code></td><td>Visible text; <code>children</code> replaces it.</td></tr><tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Custom content instead of <code>label</code>.</td></tr><tr><td><code>onfiles</code></td><td><code>(files: File[]) =&gt; void</code></td><td>—</td><td>Picked or dropped files (never empty). Exceptions are caught and logged.</td></tr><tr><td><code>announce</code></td><td><code>(files: File[]) =&gt; string</code></td><td>count message</td><td>Polite live-region text for a result.</td></tr><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr><tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr><tr><td><code>name</code></td><td><code>string</code></td><td>—</td><td>Native input <code>name</code>, for form submission.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLLabelAttributes</code></td><td>—</td><td>Other attributes go to the <code>&lt;label&gt;</code>.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> a <code>&lt;label&gt;</code> around a visually hidden but focusable <code>&lt;input type="file"&gt;</code>. Results are announced in a polite live region.<br/> <strong>Reduced motion:</strong> the meniscus snaps to its target and drops send no ripple.<br/> <strong>Contrast:</strong> the label keeps at least 4.5:1 in both tones.<br/> <strong>No WebGL2 / forced colours:</strong> a plain native control; system colours under <code>forced-colors</code>.</div> <h2 id="liquidcaustics">&lt;LiquidCaustics&gt;</h2> <div class="example svelte-pef63v"><!></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette. <code>'auto'</code> measures the page colour behind the control once per change.</td></tr><tr><td><code>intensity</code></td><td><code>number</code></td><td><code>0.75</code></td><td>Strength 0–1. Always clamped so body text keeps at least 4.5:1 against its measured background.</td></tr><tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>The live content. It is never resampled.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLDivElement&gt;</code></td><td>—</td><td>All other <code>div</code> attributes are forwarded.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> pointer moves and focus send a ripple. At rest nothing is drawn or scheduled. The overlay ignores pointer events.<br/> <strong>Reduced motion:</strong> no ripples and nothing drawn; the content alone.<br/> <strong>Contrast:</strong> dark tone adds light, light tone adds soft shade. Every visible native text run (including links and labels) limits the peak against its solid ancestor backgrounds, preserving passing 4.5:1 text. Authored failing text stays unchanged, with no AA claim; the whole overlay is disabled. Gradients/images, filters, blending, opacity, shadows, styled first-letter/first-line paint, generated/embedded/shadow content, animated styling, <code>display: contents</code>, out-of-flow/shifted descendants, negative margins, grid and list-item layouts also show plain content. An opaque root ancestor background is required; browser Canvas colours are not guessed. The static-solid contract is bounded to 128 text runs, 512 elements, 1024 nodes and 64 ancestors; overflow disables the overlay. Class/style, content, font, pointer/focus and resize changes remeasure; arbitrary CSSOM edits and external overlapping layers are not supported.<br/> <strong>No WebGL2 / forced colours:</strong> the content alone.</div> <h2 id="liquidtoggle">&lt;LiquidToggle&gt;</h2> <p>Supply a visible <code>children</code> label or an <code>aria-label</code>; there is no default accessible name.</p> <div class="example svelte-pef63v"><!> <p class="example-out svelte-pef63v">State: <code> </code></p></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>checked</code></td><td><code>boolean</code></td><td><code>false</code></td><td>On/off; <code>bind:checked</code>.</td></tr><tr><td><code>onchange</code></td><td><code>(checked: boolean) =&gt; void</code></td><td>—</td><td>Called with the new state after a user toggle. Exceptions are caught and logged.</td></tr><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Palette, also for the native fallback.</td></tr><tr><td><code>disabled</code></td><td><code>boolean</code></td><td><code>false</code></td><td></td></tr><tr><td><code>children</code></td><td><code>Snippet</code></td><td>—</td><td>Visible label; part of the accessible name.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLInputAttributes</code></td><td>—</td><td>Native input attributes including <code>name</code>, <code>value</code> and <code>form</code> are forwarded. <code>type</code>, <code>role</code> and <code>aria-checked</code> are fixed.</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> a native <code>&lt;input type="checkbox" role="switch"&gt;</code> inside its label; it submits and resets with its form. The hit area is the 96&times;48 CSS px track.<br/> <strong>Reduced motion:</strong> the lens snaps to the checked endpoint.<br/> <strong>Contrast:</strong> the Off/On label boxes meet the 4.5:1 contrast budget; the DOM label uses the inherited page colour. The focus ring uses the active tone palette (3:1 on its reference page).<br/> <strong>No WebGL2:</strong> CSS shows the selected endpoint. <strong>Forced colours:</strong> a plain native checkbox and label, no canvas.</div> <h2 id="enameltext">&lt;EnamelText&gt;</h2> <p>For one short headline, not body copy. Place it inside your own heading element, which supplies the role and size.</p> <div class="example svelte-pef63v"><h2 class="enamel-demo svelte-pef63v"><!></h2></div> <pre><code></code></pre> <table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>text</code></td><td><code>string</code></td><td>required</td><td>Display text: short and plain, one line or a few wrapped lines.</td></tr><tr><td><code>tone</code></td><td><code>'light' | 'dark' | 'auto'</code></td><td><code>'auto'</code></td><td>Studio lighting. <code>'auto'</code> follows the page colour behind the text.</td></tr><tr><td><code>color</code></td><td><code>string</code></td><td>inherited text colour</td><td>Enamel body colour, any CSS colour.</td></tr><tr><td><code>...rest</code></td><td><code>HTMLAttributes&lt;HTMLSpanElement&gt;</code></td><td>—</td><td>All other <code>span</code> attributes are forwarded (<code>class</code>, <code>style</code>, ...).</td></tr></tbody></table> <div class="callout"><strong>Input:</strong> pen pressure scales the dent. Not focusable; no tab stop. The text is a real <code>&lt;span&gt;</code>, so it stays selectable and findable; presses are observed, never captured or prevented.<br/> <strong>Reduced motion:</strong> the static relief is drawn and presses are ignored.<br/> <strong>Contrast:</strong> glyph pixels are clamped to at least 3:1 against the page for large text (24 px, or bold 18.66 px, and up) and at least 4.5:1 otherwise.<br/> <strong>No WebGL2 / EXT_color_buffer_float:</strong> plain text in the inherited colour; the DOM text only turns transparent once the first enamel frame is on screen.</div>`,1);function Ti(d,e){pe(e,!0);let t=I("week"),o=I(!1),s=I("none yet");var r=ii(),n=io(r);{let D=Te(()=>[xs({headline:"Components — svelte-fluid",description:"All fifteen Svelte 5 fluid components, liquid-glass and metaball buttons, and interface primitives.",path:"/docs/components"}),ys([{name:"Home",path:"/"},{name:"Docs",path:"/docs"},{name:"Components",path:"/docs/components"}])]);bs(n,{title:"Components — svelte-fluid",description:"All fifteen svelte-fluid components — Fluid, FluidButton, MetaballButton, FluidBackground, FluidReveal, FluidDistortion, FluidStick, FluidText plus InkPaper, LiquidButton, LiquidSegmented, LiquidDropZone, LiquidCaustics, LiquidToggle and EnamelText.",markdownHref:"/docs/components.md",get jsonLd(){return x(D)}})}var i=u(n,12),a=m(i);a.textContent=`<script lang="ts">
  import { Fluid } from 'svelte-fluid';
  import type { FluidHandle } from 'svelte-fluid';

  let fluidRef = $state<{ handle: FluidHandle } | undefined>();
<\/script>

<button onclick={() => fluidRef?.handle.randomSplats(8)}>Splat</button>

<div style="height: 400px">
  <Fluid bind:this={fluidRef} curl={30} bloom shading colorful />
</div>`,g(i);var c=u(i,2),h=u(m(c));z(),g(c);var p=u(c,2),l=u(m(p)),f=u(m(l),8),E=u(m(f)),y=m(E);y.textContent="Snippet<[{ reason }]>",g(E),z(2),g(f),z(5),g(l),g(p);var T=u(p,2),w=u(m(T),28);z(7),g(T);var v=u(T,4),L=u(m(v),4);z(),g(v);var S=u(v,8),b=m(S);b.textContent=`<script lang="ts">
  import { FluidBackground } from 'svelte-fluid';
<\/script>

<FluidBackground exclude=".card, .sidebar" splatOnHover colorful shading bloom>
  <!-- your page content -->
</FluidBackground>`,g(S);var F=u(S,8),B=m(F);B.textContent=`<script lang="ts">
  import { FluidBackground } from 'svelte-fluid';
<\/script>

<FluidBackground class="fluid-screen" exclude=".site-nav, .panel" splatOnHover>
  <nav class="site-nav">...</nav>
  <main class="hero-copy">...</main>
  <section class="panel">...</section>
</FluidBackground>

<style>
  :global(.fluid-screen) {
    min-height: 100vh;
    isolation: isolate;
  }

  .site-nav,
  .panel {
    position: relative;
    z-index: 2;
    pointer-events: auto;
  }

  .hero-copy {
    position: relative;
    z-index: 1;
  }
</style>`,g(F);var _=u(F,4),k=u(m(_),2);k.textContent="minContrast={4.5}",z(3),g(_);var U=u(_,2),M=u(m(U),27);z(),g(U);var G=u(U,6),$=m(G);$.textContent=`<script lang="ts">
  import { FluidReveal } from 'svelte-fluid';
<\/script>

<FluidReveal
  revealCoverImageUrl="/reveal-damask.svg"
  revealCoverFit="tile"
  revealCoverScale={0.65}
  revealSensitivity={0.24}
>
  <div>Your hidden content here</div>
</FluidReveal>`,g(G);var Q=u(G,2),N=u(m(Q)),Z=u(m(N),5),ee=u(m(Z),2),A=m(ee);A.textContent="{ r: 1, g: 1, b: 1 }",g(ee),z(),g(Z);var W=u(Z),C=u(m(W),2),O=m(C);O.textContent="{ r: 0.05, g: 0.16, b: 0.32 }",g(C),z(),g(W);var R=u(W),Y=u(m(R),2),te=m(Y);te.textContent="{ r: 0.6, g: 0.7, b: 0.85 }",g(Y),z(),g(R),z(4),g(N),g(Q);var we=u(Q,2),Oe=u(m(we),27);z(),g(we);var Ie=u(we,12),_o=m(Ie);_o.textContent=`<script lang="ts">
  import { FluidDistortion } from 'svelte-fluid';
<\/script>

<FluidDistortion src="/hero.jpg" width={640} height={360} distortionPower={0.4} intensity={24} />`,g(Ie);var Xe=u(Ie,4),Ro=u(m(Xe),27);z(),g(Xe);var je=u(Xe,10),Co=m(je);Co.textContent=`<script lang="ts">
  import { FluidStick } from 'svelte-fluid';
<\/script>

<!-- Text mode -->
<FluidStick text="FLUID" font="900 120px sans-serif" />

<!-- SVG path mode -->
<FluidStick d="M55 5 L25 45 L45 45 L20 95 L75 50 L55 50 L80 5 Z" />`,g(je);var Ve=u(je,4),Fo=u(m(Ve),27);z(),g(Ve);var Ke=u(Ve,10),Lo=m(Ke);Lo.textContent=`<script lang="ts">
  import { FluidText } from 'svelte-fluid';
<\/script>

<FluidText
  text="SVELTE"
  height={100}
  seed={42}
  splatOnHover
  shading
  colorful
/>`,g(Ke);var Ye=u(Ke,6),Ao=u(m(Ye),23);z(3),g(Ye);var $e=u(Ye,8),Mo=m($e);br(Mo,{paper:"#f4ecdc",pigments:["#2549a8","#e7b112"],brush:{size:28},style:"height: 240px; padding: 1.5rem; border-radius: 12px; color: #1d1a14",children:(D,J)=>{var q=oi();z(4),H(D,q)},$$slots:{default:!0}}),g($e);var Ze=u($e,2),Po=m(Ze);Po.textContent=`<script lang="ts">
  import { InkPaper } from 'svelte-fluid';
<\/script>

<InkPaper paper="#f4ecdc" pigments={['#2549a8', '#e7b112']} brush={{ size: 28 }} style="height: 260px; padding: 1.5rem">
  <h3 data-ink-resist>Field notes</h3>
  <button data-ink-resist data-ink-wick="0">Keep dry</button>
</InkPaper>`,g(Ze);var Je=u(Ze,10),Tt=m(Je);Ee(Tt,{variant:"primary",motion:"ambient",children:(D,J)=>{z();var q=oe("Primary");H(D,q)},$$slots:{default:!0}});var St=u(Tt,2);Ee(St,{variant:"secondary",children:(D,J)=>{z();var q=oe("Washed-out");H(D,q)},$$slots:{default:!0}});var kt=u(St,2);Ee(kt,{variant:"frosted",shape:"squircle",motion:"ambient",children:(D,J)=>{z();var q=oe("Frosted");H(D,q)},$$slots:{default:!0}});var _t=u(kt,2);Ee(_t,{variant:"prismatic",palette:"copper",motion:"ambient",children:(D,J)=>{z();var q=oe("Prismatic");H(D,q)},$$slots:{default:!0}});var Rt=u(_t,2);Ee(Rt,{fluid:!1,shape:"circle",size:"icon","aria-label":"Play",title:"Play",children:(D,J)=>{var q=si();H(D,q)},$$slots:{default:!0}});var Do=u(Rt,2);Ee(Do,{glassAlpha:.4,frostiness:4,children:(D,J)=>{z();var q=oe("Continue");H(D,q)},$$slots:{default:!0}}),g(Je);var Qe=u(Je,2),Bo=m(Qe);Bo.textContent=`<script lang="ts">
  import { FluidButton } from 'svelte-fluid';
<\/script>

<FluidButton variant="primary" motion="ambient">Get started</FluidButton>
<FluidButton variant="secondary">Washed-out secondary</FluidButton>
<FluidButton variant="frosted" shape="squircle">Frosted glass</FluidButton>

<!-- Icon glass blob: no WebGL, the icon shows what it does -->
<FluidButton fluid={false} shape="circle" size="icon" aria-label="Play">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
</FluidButton>

<!-- Text on glass: raise glassAlpha for legibility, frostiness for a softer backdrop -->
<FluidButton glassAlpha={0.4} frostiness={4}>Continue</FluidButton>`,g(Qe);var et=u(Qe,6),Ct=u(m(et),4),Uo=u(m(Ct),2);Uo.textContent="fluid={false}",z(),g(Ct),g(et);var tt=u(et,6),Ft=m(tt);Me(Ft,{look:"glass",material:"water",children:(D,J)=>{z();var q=oe("Liquid Glass");H(D,q)},$$slots:{default:!0}});var Lt=u(Ft,2);Me(Lt,{look:"mercury",material:"mercury",children:(D,J)=>{z();var q=oe("Chrome");H(D,q)},$$slots:{default:!0}});var At=u(Lt,2);Me(At,{look:"gel",material:"jelly",accent:"#2484f5",children:(D,J)=>{z();var q=oe("Tinted Gel");H(D,q)},$$slots:{default:!0}});var zo=u(At,2);Me(zo,{look:"fluid",material:"water",children:(D,J)=>{z();var q=oe("Fluid Core");H(D,q)},$$slots:{default:!0}}),g(tt);var ot=u(tt,2),qo=m(ot);qo.textContent=`<script lang="ts">
  import { MetaballButton } from 'svelte-fluid';
<\/script>

<MetaballButton look="glass" material="water">Liquid Glass</MetaballButton>
<MetaballButton look="mercury" material="mercury">Chrome</MetaballButton>
<MetaballButton look="gel" material="jelly" accent="#2484f5">Tinted Gel</MetaballButton>
<MetaballButton look="fluid" material="water" cursorMode="attract" pinchOff>Fluid Core</MetaballButton>`,g(ot);var st=u(ot,10),Wo=m(st);wr(Wo,{children:(D,J)=>{z();var q=oe("Save changes");H(D,q)},$$slots:{default:!0}}),g(st);var rt=u(st,2),Ho=m(rt);Ho.textContent=`<script lang="ts">
  import { LiquidButton } from 'svelte-fluid';
<\/script>

<LiquidButton tone="auto" onclick={save}>Save changes</LiquidButton>`,g(rt);var it=u(rt,8),Mt=m(it);kr(Mt,{name:"docs-range",legend:"Time range",options:[{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}],get value(){return x(t)},set value(D){P(t,D,!0)}});var Pt=u(Mt,2),Dt=u(m(Pt)),No=m(Dt,!0);g(Dt),g(Pt),g(it);var dt=u(it,2),Go=m(dt);Go.textContent=`<script lang="ts">
  import { LiquidSegmented } from 'svelte-fluid';
  let range = $state('week');
<\/script>

<LiquidSegmented
  name="range"
  legend="Time range"
  options={[
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' }
  ]}
  bind:value={range}
/>`,g(dt);var nt=u(dt,8),Bt=m(nt);Cr(Bt,{accept:"image/*",multiple:!0,label:"Choose images or drop them here",onfiles:D=>P(s,D.map(J=>J.name).join(", "),!0),announce:D=>D.length+(D.length===1?" image ready":" images ready")});var Ut=u(Bt,2),Oo=m(Ut);g(Ut),g(nt);var at=u(nt,2),Io=m(at);Io.textContent=`<script lang="ts">
  import { LiquidDropZone } from 'svelte-fluid';
<\/script>

<LiquidDropZone
  accept="image/*"
  multiple
  label="Choose images or drop them here"
  onfiles={(files) => upload(files)}
  announce={(files) => files.length + ' images ready'}
/>`,g(at);var ct=u(at,8),Xo=m(ct);Ar(Xo,{tone:"dark",intensity:.75,style:"padding: 1.5rem; border-radius: 12px; background: #14181f; color: #e8ecf4",children:(D,J)=>{var q=ri();z(4),H(D,q)},$$slots:{default:!0}}),g(ct);var lt=u(ct,2),jo=m(lt);jo.textContent=`<script lang="ts">
  import { LiquidCaustics } from 'svelte-fluid';
<\/script>

<LiquidCaustics tone="dark" intensity={0.75} style="padding: 1.5rem; background: #14181f; color: #e8ecf4">
  <h3>Tide tables</h3>
  <p>Move the pointer or tab into the block.</p>
</LiquidCaustics>`,g(lt);var ut=u(lt,10),zt=m(ut);Br(zt,{get checked(){return x(o)},set checked(D){P(o,D,!0)},children:(D,J)=>{z();var q=oe("Notifications");H(D,q)},$$slots:{default:!0}});var qt=u(zt,2),Wt=u(m(qt)),Vo=m(Wt,!0);g(Wt),g(qt),g(ut);var ht=u(ut,2),Ko=m(ht);Ko.textContent=`<script lang="ts">
  import { LiquidToggle } from 'svelte-fluid';
  let notifications = $state(false);
<\/script>

<LiquidToggle bind:checked={notifications} onchange={(on) => save(on)}>Notifications</LiquidToggle>`,g(ht);var pt=u(ht,10),Ht=m(pt),Yo=m(Ht);ti(Yo,{text:"Harbour"}),g(Ht),g(pt);var Nt=u(pt,2),$o=m(Nt);$o.textContent=`<script lang="ts">
  import { EnamelText } from 'svelte-fluid';
<\/script>

<h2 style="font-size: 4rem; color: #d9462b">
  <EnamelText text="Harbour" />
</h2>`,g(Nt),z(4),le(()=>{ne(h,"href",`${ue??""}/docs/configuration`),ne(w,"href",`${ue??""}/docs/configuration`),ne(L,"href",`${ue??""}/docs/api`),ne(M,"href",`${ue??""}/docs/configuration`),ne(Oe,"href",`${ue??""}/docs/configuration`),ne(Ro,"href",`${ue??""}/docs/configuration`),ne(Fo,"href",`${ue??""}/docs/configuration`),ne(Ao,"href",`${ue??""}/docs/configuration`),he(No,x(t)),he(Oo,`Last pick: ${x(s)??""}`),he(Vo,x(o)?"on":"off")}),H(d,r),fe()}export{Ti as component};
