import{a as ke,f as Ze,c as Ki}from"./Y5BV_Gz2.js";import{o as qi}from"./C4hCUQZW.js";import{p as ji,b as se,ak as pt,ab as J,g as p,t as tt,a as Ji,c as yt,an as Qi,s as Ht,r as St,al as ge,u as it,f as Vt}from"./DI41VkXD.js";import{s as Zi}from"./Bj7dDOL0.js";import{i as rt}from"./DFS-IGL1.js";import{s as $i}from"./ChNUmHzX.js";import{g as er,f as tr,b as Gt,a as zt,S as ir,s as Wt}from"./BETEkmk0.js";import{b as Xt}from"./mVhx5BHh.js";import{p as Le,r as rr}from"./Ci54cX3l.js";const Ri=null;function sr(r,e=Ri){const t=Number.isFinite(r)&&r>0?r:1;return e==null||!Number.isFinite(e)||e<=0?t:Math.min(t,e)}function Yt(r,e,t,i=Ri){const s=sr(t,i);return{width:Math.max(1,Math.floor(Math.max(0,r)*s)),height:Math.max(1,Math.floor(Math.max(0,e)*s)),pixelRatio:s}}function or(r,e,t,i,s){const o=Math.max(0,r,e),a={suppressPost:o<600};return i||(o<512?a.bloomIterations=4:o<768&&(a.bloomIterations=5)),s||(t<=64?a.pressureIterations=6:(t<=96||o<600)&&(a.pressureIterations=10)),a}function ar(r,e,t,i=new Set){const s=new Set,o=(a,n)=>{r[a]=n,s.add(a)};e.suppressPost&&(o("bloom",!1),o("sunrays",!1)),e.bloomIterations!==void 0&&o("bloomIterations",e.bloomIterations),e.pressureIterations!==void 0&&o("pressureIterations",e.pressureIterations);for(const a of i)!s.has(a)&&r[a]===void 0&&(r[a]=t[a]);return s}function Kt(r,e,t,i){const s=Math.max(1,Math.floor(r)),o=Math.max(1,Math.floor(e)),a=Number.isFinite(t)&&t>0?Math.floor(t):s,n=Number.isFinite(i)&&i>0?Math.floor(i):o,l=Math.min(1,a/s,n/o);return{width:Math.max(1,Math.floor(s*l)),height:Math.max(1,Math.floor(o*l))}}function nr(r,e){const t=Math.max(0,Math.cos(2*Math.PI*e/r.period))**(r.sharpness??12),i=r.floor??0;return i+(1-i)*t}function lr(r,e){const t=r.colors.length,i=(e%r.period+r.period)%r.period*t/r.period,s=Math.floor(i)%t,o=r.colors[s],a=r.colors[(s+1)%t],n=i-Math.floor(i);return{r:o.r+(a.r-o.r)*n,g:o.g+(a.g-o.g)*n,b:o.b+(a.b-o.b)*n}}function cr(r){const e=r.pulse;if(e){if(!Number.isFinite(e.period)||e.period<=0)throw new RangeError("svelte-fluid: pulse.period must be finite and positive");if(e.floor!==void 0&&!(e.floor>=0&&e.floor<=1))throw new RangeError("svelte-fluid: pulse.floor must be in [0, 1]");if(e.sharpness!==void 0&&!(Number.isFinite(e.sharpness)&&e.sharpness>=1))throw new RangeError("svelte-fluid: pulse.sharpness must be finite and at least 1")}const t=r.dyeCycle;if(t){if(!Number.isFinite(t.period)||t.period<=0)throw new RangeError("svelte-fluid: dyeCycle.period must be finite and positive");if(!Array.isArray(t.colors)||t.colors.length<2||!t.colors.every(i=>i&&[i.r,i.g,i.b].every(s=>Number.isFinite(s)&&s>=0)))throw new RangeError("svelte-fluid: dyeCycle.colors needs at least two finite non-negative RGB entries")}}const Ei={targetFrameMs:1e3/60,hysteresisMs:3e3,pressureStep:4,emaAlpha:.12},ur=250,bi=1.1,Ci=Object.freeze({enabled:!1,tier:"none",emaMs:0,msSinceLastChange:0,targetFrameMs:0,pressureIterations:0,substeps:0,minPressureIterations:0,minSubsteps:1,lastAction:"none"});function va(r){return{splat:(e,t,i,s,o)=>r()?.splat(e,t,i,s,o),stir:(e,t,i,s,o)=>r()?.stir(e,t,i,s,o),lockDecay:()=>r()?.lockDecay(),unlockDecay:()=>r()?.unlockDecay(),get isDecayLocked(){return r()?.isDecayLocked??!1},get effectiveDensityDissipation(){return r()?.effectiveDensityDissipation??0},reseed:()=>r()?.reseed(),randomSplats:e=>r()?.randomSplats(e),pause:()=>r()?.pause(),resume:()=>r()?.resume(),get isPaused(){return r()?.isPaused??!0},getPerformanceState:()=>r()?.getPerformanceState()??Ci}}function Ye(r,e){return Number.isFinite(r)?Math.max(e,Math.floor(r)):e}function Ai(r){return{...Ei,...r}}function hr(r,e,t=Ei.emaAlpha){if(!Number.isFinite(e)||e<=0)return r;if(!Number.isFinite(r)||r<=0)return e;const i=Math.max(0,Math.min(1,t));return r+(e-r)*i}function Di(r){return!Number.isFinite(r)||r<=0?0:Math.min(r,ur)}function fr(r,e,t,i){const s=Ai(i);if(!Number.isFinite(e)||e<=s.targetFrameMs*bi)return 0;const o=Number.isFinite(r)&&r>0?r:0,a=Di(t);return o+a}function dr(r){const e=Ai(r.thresholds),t=Ye(r.pressureIterations,0),i=Ye(r.substeps,1),s=Ye(r.floors.pressureIterations,0),o=Ye(r.floors.substeps,1),a=Math.max(3e3,e.hysteresisMs),n=(l=r.currentTier)=>({action:"none",tier:l,pressureIterations:t,substeps:i,changed:!1});return!Number.isFinite(r.emaMs)||r.emaMs<=e.targetFrameMs*bi||r.continuousOverloadMs<a||r.msSinceLastChange<a?n():t>s?{action:"shed-pressure",tier:"pressure",pressureIterations:Math.max(s,t-Ye(e.pressureStep,1)),substeps:i,changed:!0}:i>o?{action:"shed-substeps",tier:"substeps",pressureIterations:t,substeps:Math.max(o,i-1),changed:!0}:n(r.currentTier)}class Me extends Error{reason;constructor(e,t){super(t),this.name="WebGLUnavailableError",this.reason=e}}function mr(r){if(typeof document>"u")return!1;try{const e=document.createElement("canvas"),t=e.getContext("webgl2",r)??e.getContext("webgl",r)??e.getContext("experimental-webgl",r);return t?(t.getExtension("WEBGL_lose_context")?.loseContext(),!0):!1}catch{return!1}}const qt={};function vr(r){const e=r?.failIfMajorPerformanceCaveat?"hw":"any";if(qt[e])return!0;const t=mr(r);return t&&(qt[e]=!0),t}function wt(r,e={}){const t={alpha:!0,depth:!1,stencil:!1,antialias:!1,preserveDrawingBuffer:!1,failIfMajorPerformanceCaveat:e.requireHardwareAcceleration??!1};let i=r.getContext("webgl2",t);const s=!!i;if(s||(i=r.getContext("webgl",t)??r.getContext("experimental-webgl",t)),!i){const h=vr(t)?"context-limit":"no-webgl";throw new Me(h,h==="context-limit"?"svelte-fluid: could not acquire a WebGL context (the page may have reached its WebGL context limit)":"svelte-fluid: WebGL is not supported in this browser")}i.getExtension("KHR_parallel_shader_compile");let o=null,a;if(s?(i.getExtension("EXT_color_buffer_float"),i.getExtension("EXT_color_buffer_half_float"),a=i.getExtension("OES_texture_float_linear")):(o=i.getExtension("OES_texture_half_float"),a=i.getExtension("OES_texture_half_float_linear")),i.clearColor(0,0,0,1),!s&&!o)throw new Me("no-float-textures","svelte-fluid: OES_texture_half_float is not supported");const n=s?i.HALF_FLOAT:o.HALF_FLOAT_OES;let l,c,u;if(s){const h=i;l=xe(h,h.RGBA16F,h.RGBA,n),c=xe(h,h.RG16F,h.RG,n),u=xe(h,h.R16F,h.RED,n)}else l=xe(i,i.RGBA,i.RGBA,n),c=xe(i,i.RGBA,i.RGBA,n),u=xe(i,i.RGBA,i.RGBA,n);if(!l)throw new Me("no-float-textures","svelte-fluid: required half-float texture format is not supported");return{gl:i,ext:{formatRGBA:l,formatRG:c??l,formatR:u??l,halfFloatTexType:n,supportLinearFiltering:!!a,isWebGL2:s}}}function xe(r,e,t,i){if(!gr(r,e,t,i)){const s=r;switch(e){case s.R16F:return xe(r,s.RG16F,s.RG,i);case s.RG16F:return xe(r,s.RGBA16F,s.RGBA,i);default:return null}}return{internalFormat:e,format:t}}function gr(r,e,t,i){const s=r.createTexture();r.bindTexture(r.TEXTURE_2D,s),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texImage2D(r.TEXTURE_2D,0,e,4,4,0,t,i,null);const o=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,o),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,s,0);const a=r.checkFramebufferStatus(r.FRAMEBUFFER);return r.bindFramebuffer(r.FRAMEBUFFER,null),r.bindTexture(r.TEXTURE_2D,null),r.deleteFramebuffer(o),r.deleteTexture(s),a===r.FRAMEBUFFER_COMPLETE}function $(r,e,t,i){const s=r.createShader(e);if(!s)throw new Error("svelte-fluid: gl.createShader returned null");return r.shaderSource(s,pr(t,i)),r.compileShader(s),s}function pr(r,e){if(!e||e.length===0)return r;let t="";for(const i of e)t+=`#define ${i}
`;return t+r}function $e(r,e,t){const i=r.createProgram();if(!i)throw new Error("svelte-fluid: gl.createProgram returned null");return r.attachShader(i,e),r.attachShader(i,t),r.linkProgram(i),i}function et(r,e){try{if(!r.getProgramParameter(e,r.LINK_STATUS))throw yr(r,e);const t=Sr(r,e);return{program:e,uniforms:t,bind(){r.useProgram(e)}}}catch(t){throw r.deleteProgram(e),t}}function kt(r,e){const t=r.getExtension("KHR_parallel_shader_compile");return!t||r.getProgramParameter(e,t.COMPLETION_STATUS_KHR)===!0}function yr(r,e){for(const t of r.getAttachedShaders(e)??[]){if(r.getShaderParameter(t,r.COMPILE_STATUS))continue;const i=r.getShaderInfoLog(t)??"(no info log)";return new Error(`svelte-fluid: shader compile failed:
${i}

Source:
${r.getShaderSource(t)}`)}return new Error(`svelte-fluid: program link failed:
${r.getProgramInfoLog(e)??"(no info log)"}`)}function Sr(r,e){const t={},i=r.getProgramParameter(e,r.ACTIVE_UNIFORMS);for(let s=0;s<i;s++){const o=r.getActiveUniform(e,s);o&&(t[o.name]=r.getUniformLocation(e,o.name))}return t}function jt(r,e,t){return et(r,$e(r,e,t))}class st{constructor(e,t,i){this.gl=e,this.vertexShader=t,this.fragmentShaderSource=i}gl;vertexShader;fragmentShaderSource;programs=new Map;fragmentShaders=new Map;linking=new Map;activeProgram=null;uniforms={};prefetchKeywords(e){const t=[...e].sort().join(",");if(typeof this.vertexShader=="function"||this.programs.has(t)||this.linking.has(t))return;const i=$(this.gl,this.gl.FRAGMENT_SHADER,this.fragmentShaderSource,e);this.fragmentShaders.set(t,i),this.linking.set(t,$e(this.gl,this.vertexShader,i))}linked(e){const t=this.linking.get([...e].sort().join(","));return!t||kt(this.gl,t)}prepareKeywords(e){const t=[...e].sort().join(",");if(this.programs.has(t))return t;if(typeof this.vertexShader=="function")return this.programs.set(t,this.vertexShader(e)),t;this.prefetchKeywords(e);const i=this.linking.get(t);this.linking.delete(t);try{return this.programs.set(t,et(this.gl,i)),t}catch(s){throw this.gl.deleteShader(this.fragmentShaders.get(t)),this.fragmentShaders.delete(t),s}}activatePrepared(e){const t=this.programs.get(e);if(!t)throw new Error(`svelte-fluid: display material variant ${e||"(default)"} was not prepared`);t.program!==this.activeProgram&&(this.uniforms=t.uniforms,this.activeProgram=t.program)}setKeywords(e){const t=this.prepareKeywords(e);this.activatePrepared(t)}bind(){this.gl.useProgram(this.activeProgram)}dispose(){typeof this.vertexShader=="function"&&this.programs.clear();for(const[e,t]of this.linking)this.gl.deleteProgram(t),this.gl.deleteShader(this.fragmentShaders.get(e));this.linking.clear();for(const[e,t]of this.programs){const i=this.fragmentShaders.get(e);i&&(this.gl.detachShader(t.program,i),this.gl.deleteShader(i)),this.gl.deleteProgram(t.program)}this.programs.clear(),this.fragmentShaders.clear(),this.activeProgram=null}}function O(r,e,t,i,s,o,a){r.activeTexture(r.TEXTURE0);const n=r.createTexture();if(!n)throw new Error("svelte-fluid: gl.createTexture returned null");r.bindTexture(r.TEXTURE_2D,n),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,a),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,a),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texImage2D(r.TEXTURE_2D,0,i,e,t,0,s,o,null);const l=r.createFramebuffer();if(!l)throw r.deleteTexture(n),new Error("svelte-fluid: gl.createFramebuffer returned null");return r.bindFramebuffer(r.FRAMEBUFFER,l),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,n,0),r.viewport(0,0,e,t),r.clear(r.COLOR_BUFFER_BIT),{texture:n,fbo:l,width:e,height:t,texelSizeX:1/e,texelSizeY:1/t,attach(c){return r.activeTexture(r.TEXTURE0+c),r.bindTexture(r.TEXTURE_2D,n),c}}}function Se(r,e,t,i,s,o,a){let n=O(r,e,t,i,s,o,a),l=O(r,e,t,i,s,o,a);return{width:e,height:t,texelSizeX:n.texelSizeX,texelSizeY:n.texelSizeY,get read(){return n},set read(u){n=u},get write(){return l},set write(u){l=u},swap(){const u=n;n=l,l=u}}}function Tr(r,e,t,i,s,o,a,n,l,c){const u=O(r,t,i,s,o,a,n);return l.bind(),r.uniform1i(l.uniforms.uTexture,e.attach(0)),c(u),r.deleteFramebuffer(e.fbo),r.deleteTexture(e.texture),u}function Tt(r,e,t,i,s,o,a,n,l,c){return e.width===t&&e.height===i||(e.read=Tr(r,e.read,t,i,s,o,a,n,l,c),r.deleteFramebuffer(e.write.fbo),r.deleteTexture(e.write.texture),e.write=O(r,t,i,s,o,a,n),e.width=t,e.height=i,e.texelSizeX=1/t,e.texelSizeY=1/i),e}function y(r,e){e&&(r.deleteFramebuffer(e.fbo),r.deleteTexture(e.texture))}function Z(r,e){e&&(y(r,e.read),y(r,e.write))}function ga(r,e=0){const t=r.createTexture();return t?(r.activeTexture(r.TEXTURE0+e),r.bindTexture(r.TEXTURE_2D,t),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),t):null}function Mi(r,e,t){return r.bindBuffer(r.ARRAY_BUFFER,e),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),r.STATIC_DRAW),r.bindBuffer(r.ELEMENT_ARRAY_BUFFER,t),r.bufferData(r.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),r.STATIC_DRAW),r.vertexAttribPointer(0,2,r.FLOAT,!1,0,0),r.enableVertexAttribArray(0),(i,s=!1)=>{i==null?(r.viewport(0,0,r.drawingBufferWidth,r.drawingBufferHeight),r.bindFramebuffer(r.FRAMEBUFFER,null)):(r.viewport(0,0,i.width,i.height),r.bindFramebuffer(r.FRAMEBUFFER,i.fbo)),s&&(r.clearColor(0,0,0,1),r.clear(r.COLOR_BUFFER_BIT)),r.drawElements(r.TRIANGLES,6,r.UNSIGNED_SHORT,0)}}function pe(r,e,t=r.drawingBufferWidth,i=r.drawingBufferHeight){let s=t/i;s<1&&(s=1/s);let o=Math.max(1,Math.round(e)),a=Math.max(1,Math.round(e*s));const n=Number(r.getParameter(r.MAX_TEXTURE_SIZE));if(Number.isFinite(n)&&n>0&&a>n){const l=n/a;o=Math.max(1,Math.floor(o*l)),a=Math.floor(n)}return t>i?{width:a,height:o}:{width:o,height:a}}function Ke(r,e){return e>1?r*e:r}function xr(r,e,t){const i=t-e;return(r-e)%i+e}function Rr(r,e,t){return{x:e/r.width,y:t/r.height}}const Er="iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAAAAACPAi4CAAAQS0lEQVR42gFAEL/vALz/D9Vq90HZX+cKm2+9B54ut3QkYoLBdkDIJm39kHU++IMiRQFenX5SNMYC4Jm+T9qTR8Jrl7dAzS5p9Uca8IQAVJBHpyjIjrcWwkD+IYxZ102QBNua8jGuFOtY0DkevqwUULXHi+Y92A3ljE2wZRuCBK9hJenWVAJ43qIH1nnHMQDbHetgfANTMnmTZanKOex+FfNWw0ISVNOdjQt+otpZ5mqT6zFzrCTCaqUiedMw8aQ8zfp/CzKK8l6TO1WqJWafALB3Ob/cnfSt6irdThVrtCSozXgoq4nfZypFw/BOAogjN9QSYf0XVoP3QrruEYpb3m8UU52+Y7AjuxX7v4rqRAEAYswOih9DbhBbzwaF9JncRmc2mP1ruwB/+7ByILZs957BfKlJmdK1L5QHYTOeSbYkxI8u20Hmm0rSfypuEMl/9QCTT/u1WeTEiT6ccbkvVwKQu+QJTR3qO80YW+c7kyvKRFsI3SuGBW/ZS+TBc8z9CH9D9K50HIMQcOpCmddMMLMfADynK3GgMxiw+yDGRaTJf/kYXIfFo1+SUKaJBtdX434Z7LRw8ME/9aEWgKhTII5o4aJeBslZ/8Qwpwm2YuWhWuIAEITUB+2B2FN14V8M7yNrPdCrMdp8J7nhNMZ3oL8Mq2WQPR5SpWUhVMst9gzcPrwvF4jsKZ87jGPMVvggiwV40ABm8FXCRmWZADCnhNaRUOOdIXPvFEX5DG0g9kYbbkz+Ltuhx4IM6ZF5sWhCm3en7FXWv0h+3bcA7yOUfD3E7UW8AKoxlBmwJc3xt0oYOW+3DsRHj1W8aaeEypthseoymMiEA1n5NtO5ONsA7IfRKWEDlnU3qWcYUXSjTN4Np2golhoATX3hbP6HOl2N5cSi/SyHY/bYApnTNlHuPw+JwnvdIEW4eBSYcRtPoCbAWRm4+zmzIvcJy+qQxC/TbLX0UdVz+QDJA7Y+nQrAdhEoZlEE0Ko1GLA8fCLhB7N62itRBluqbOzQSrNc44n/ZDyq5kZ/zGfci1ycJz/7EYVCGDWGCbQtAIpi1ilc5lDXm/eA3Jh0TeGDa8r/Xr6RWh6l/JXM8YgNMo4e7yypCnbNlw9wlAuhTRK+ROF/aKlcveiWxuCjW+QAQyCi8n6vHjOsQ7scOvISv5tQKqYTdi/lxWNAcBk3veKjY8J/10TEGUvzKttX8yfkcTCtG8AF1yOfclUhaT4XmgD7vnAPRsqO8GcKWc2MsWUm9Qnji0DxmkiBAdW5oExqIlL6PgJrnF/ri7J8vTSrhcaU+3lR8o9K7TgP+rGB8bl6AAjTOZThYQN50pXubytJ2Hw6tVrGbNEOtvY3iif0gNub0RKtk/MctTgfYkMD02kZP1gBw5o1cLR+x43VQwHNMFAAqodZtCakPbkiN7MTn+sBks9xnRotqVgmaqTeWgqwFjWGbL5XMs554KPM5pqCS+mx1Spm4hbSKwpkTSWpW43naADdK+kT9X3ZVviFUN99wGCsTQ/7ROB67Y7PF0m/dudiw0fsJt2ITA2TUhFzJPTBDnuc8IlGpVr9rd6h6m7EIKAWAEV1wWpLxRVung7QZD4aNO8l2n6+lU8Fu0B8+ZcsQ4z/GqV7B6n3bcEu/LA9XaMuYz0cugnLhECRHDWADPQ8fMcAkQulN5yKMOBBwi2o/pbUbYikNmIYsTTaYKsHadeuDZxV1jVjyiJA54JkyZQH3If/yFZ67Gcf42/DX9KWUa5f/wC3U+/UDv1Zs5HveAeFVrELyFgR8sxv+oUl6zrDIH/fL3K8kulSmLYDp0gW1nROuxKn3y+vmTi2Akz2FLkq1wQxAOYefmMquXMAIl9HuuUmR/Y8t+KDJJpVD57MiVHpYEjJ9QpErxJy1l8n4oYyq+lAJ2qQShVX+HbYnIM/d2TuiXEAqT6WyEyi6M2Eq9gacM+heiGXaEasOda9RG0TuJkDsoojZYEq+Yw27ZbCafYfYJ6B1Abyuc+NEzSuIufQoR1JygBe3gXxhRc/VC76ljhbjwLpUNcMxewAfmPiKPx3M/NsPKTT5btLzxp9QglSuJEAxfhFo19/IkLmYsdRjgc4wJIQAC54pCVswI/fZgl2wvItu2awhC50VJH3F6SL00anH9q9D1aZAWuhWrj9qdw5d+QxcBnAMuBun7R/GP1rt1j3bNUA9LpK2jb4DZ7IsEcTpoDfOBP8o+C5JUu1N1YGZsCOSn3uLnc72yXJEGwsiBTOS7KYVe6OEcVUBO1FpDDegSasQwCDF2aQr1p6PSOF7tNWG0nGmV1DFmqe0XnmxZbwE+hgGpbI/rCG65JI2J5e9aVlDucrdq4//CzYlXLQDJlI2QGaACnD6wfSIKXq0F0zcpv3aown1HzCN/IHLmgdrjx4LNG1Q2ceUg1gMrKBHb5AfSe9hssD22eHuV46H7Bh8RZyx2AA5KM8VIDBR24Fl74MK7TNBOitC+WOWoSr/0yCzFijhOAFrYzdvXr4BOBR7QjWlPxDX6RQHZ4NecXlhji/jK/+SwAKaor6Ld8Ws/lO5IfZQHtYOW5OpR/bQc2UCuIj9QxPNnTpSCygQcqWaDN3r1o7FnTfL7z1z0rxpghO1ShXGjaUALjQHLJwm1iLJng3rmMQpv67iPIyaLoUcitduGuTssX6nBrPae8YVymlzowi56HOsguUfjttJI8wafx2m+5u2nwAWDPcTAPwO9nCoxjvUOKPLRnSEMaW91Ow7pw1yUUZZCVWuoIKksF05w//RsVvMIVJ72XmFK7iV8CWIbQEx0amJQD3n2eTyq57EGJJz3GYH8p1SZxZekAFiNIcfN4Ai+562pE99FOrN9WHsF4bmAP2Xh3DKVSbyoMX6UTOXjqG5BDDAIUN5kAZXzHnlfsBMcFEZ+uz3CrprdoxZUOoUXTTpTKtBMxyLeNmAUsvcrneT6/XmXar1QBJM3SpEYngqBxllkwAby2/gP+NzrUihLF59awPNYMCYo0dbJ7C8xPoLVweS+VfGLOGHbr5oszuPXwhjjoO/T+JZ/i+22PzMXtO+rU36wDIrFsjqE4GcFU82l0ciNFU+qnJRrX7TwmCtpDFn/a7cI79RdiYUXgjjxCdx2Dpcb1bGd60JI0NT5y4CswrddkBAIo+4XPZOeud4ccMoUnhbpsfcTDtEHot4VwjPGcVfQo3xSWiYQ/qPtZpVS37C7Us0YKiMXpUpj3RIWzoW40XoFgAHvYInxu8exQuZY/xKKgHwELagp1ZvZHPpnP+203Pld9Vfug3y4OrBr3grYdBmlIE5EbH9Qfjun3+kjaswvRH0gBplU/MZI5T86q8P3vGZDTnj10JzSHmPBVHwwaEqCdDrRq1BXO5Kl33dUUZZNd49qZqkhRgmm8qVxTHRwVrMn+xACy9ejb5KdJChR/oD1H+fq0b87hJdahniO6YNbhY53b5ZNOTTvSdFo4xoe/IJxK6OCHvvi/XRu2JrmTZh+OcDu0A2RHoqwy5mwJuzV2fth7VS20wktsz/ALVVh5l8hifAoopPesUatlKtN4Ngk+X4F6Kz1NzjasdxAjgLKNUJsZaQQCiY0eLXXXhVvyTMN2EPJcAz32vDluEuyuy4nvOPG/YUL+iecglOXvLVWrBNa9yROgOsj8C+X5RmnBB8RWy+neNACS63RzwOySzFr9LCG7vYLr4UyDtmstLbZ9BCI2qwyCX8g5Ysoul/wAp8ZEc+AvEKZ5938VlM7H1H8qBZpM3B9AAU4A0psiV1oZCeueuyiylE4kzxGU7G/QNh8b6USdf4kNtL91E5xtilax3RctZgKZo/jRaIJjSDGCMtgHXR8Fs6gCX/QBvTQ5cqvImYYkcUuVA3HWh5IGtdt81XRW26XkJh7nPgwVs0U7DNtcJnuM42VAalLvxRXjpSNw0V5/oKawWADtk18CC9zJtBM6gO/t5lWixGUoE0iZWv6HVcpE205z9FmCg9DWuiRHqXLdtIosCrtFuCIOqFbwppHv/HneMTssAuB+hPiO035e8VOEXs8gF1Sf6vJRe6kGNGS3uSaccVT2vJky/dR74Q4Ekj/tMv/B3P+tS3ThokctiDLpA0Qr1cgDiiVnukGUVQoEwcZNKYjSkWIZvNsWeCf5qsYIAym2/4nzWkA/fl1nJpOQ8DqJeMZchwZwos/xQG/CW4WuxXpUuAEoU2gbJTqbU8AvB9BLcj+tCzhLzHmy3Us4+4Vv5Ko4GaDXuX0G7K3QLYsHWc94SzWF9E9B0A9SFNk4kijTqEqgA+mmxeS//ciaPX6Y+g7UieAq2kFOA5iqLEJMdnXizSPSfFseogAXV7E2vfSpFsoj8qkXvW5VCo2e+2KsFxFHQfADAKJpEu4gTy0jjHdRtVP6paOQ61K5E2nTzwk/YORDRWrqGUCj8Zp+HM9EVkvMdVTgLvoszuvMo5RB8Wvd1nBw+AItT1B3mWaw3t3edL70IO8tPKZoXZAahOWCmLmus6IAjPeVu0he3Px/4mFbkZsV7n9xxIdMMflSwPpss3kK0Z90ApBP2bpUI32b1AlrwjOWdHIjvdsT8jcAh0wSF9xmUY6bEAplIiuhbxnEBvTqpCdQpXfZNp2TeHYz7zGkVkCfyAwB7XrQ4yE99myKIzj8ZYHm42AGoSiZU6oJJ7bdWxkYL/3Mu8bIzdgylSt+BI4tN7ZG4A47oOpnIcQFJvH3UV8Y6AOfOKIXrG78y20yzcKPaRixYbTnjtHESq2eWG3Uq4LJSjs9iD8vekvUpr1z+wG0bQXU0yXgSsi1a5CSg6wmZcK0ARo8KV55D+GGnFP0owwbzk8f5lw6B2T3FLeNC0ZqBNNgXQYKqTiBhO9J4GJwz3qLO8qogWP9I1pV6tWE5TfkvGgBi/bHZa7UEkMp7XZI6gK8UdSFTzzCgWPoIe6dfAexsn7/oJPhxo7yHCMNE1wVggA9MaeWSvIIK7TbTDY3OsoDEAKA1dxcw43YmPuQLzexoUt1Avapp8RWMb7bVMvi9JE8OeVaYxzgR8VLmaqqMTuy6KZvDEz8naq0eTqb2ciNdEeAAAFLsmtFKpfBVtqBNHbgsoYbsBIlIwt0iTY8RSoSt0PoyuANkitF2JZc0+SF0rDv3XIXdpM70V8mGaRfAlOpBiwC2ySGEXA+GwxhwMX3ZkPwNYzXYKKRhNqrvaKLiaziPXanZSeIfr0TYtw1Xxt0Rkc0AMW5LB3o6l/Au21M0qNRyAPZkQazG/Ddh3JL4wgA/c8u0UHe+/wiDyRY6vB7LCeUffxVzkv5cBoVh4n2YMmlLeOOd+ruN3Bu4BEiefvwTVywAF5TpBnEnlbMGSCVmpVrgJZjzHJJCb+NTnXv1XJd6RMCg8Du7L6LI7DqtRxu66KgjtEEaWSuiY+V01bMLa76GowBPzH8437xQ7nPMr+oYh65IEINc0BG2lSzWA0fcL6vtZitVyxGBTHAokRLQ8lyKC8peiNJ38clMJJBbPOcn0j3jAG8rsVeaE4AgoDWBT9Qz9mvH5jqo6Usa+WOoiLcRUs4FmNttp/PUGrn7ZqB1KD/+cy3tDac5En/9qRXBg5ldrAj+5PhqfIht/gAAAABJRU5ErkJggg==";function br(r,e,t=i=>i()){const i=r.createTexture();if(!i)throw new Error("svelte-fluid: gl.createTexture returned null");r.bindTexture(r.TEXTURE_2D,i),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.REPEAT),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.REPEAT),r.texImage2D(r.TEXTURE_2D,0,r.RGB,1,1,0,r.RGB,r.UNSIGNED_BYTE,new Uint8Array([255,255,255]));let s=!1;const o={texture:i,width:1,height:1,dispose(){s=!0},attach(n){return r.activeTexture(r.TEXTURE0+n),r.bindTexture(r.TEXTURE_2D,i),n}},a=new Image;return a.onload=()=>{if(!s)try{t(()=>{o.width=a.width,o.height=a.height,r.bindTexture(r.TEXTURE_2D,i),r.texImage2D(r.TEXTURE_2D,0,r.RGB,r.RGB,r.UNSIGNED_BYTE,a),e?.()})}catch{}},a.src=`data:image/png;base64,${Er}`,o}const Pi=64,Ii=16,nt=Pi,Cr=Ii,Ar=10,Ft=16,Dr=16,Jt=new Set;function Lt(r,e){Jt.has(r)||(Jt.add(r),console.warn(`svelte-fluid: ${e}`))}function Mr(r,e){return Number.isFinite(e)?Math.min(Pi,r+Math.max(0,Math.floor(e))):(Lt("randomSplats",`randomSplats(${e}) ignored; count must be finite`),r)}function Pr(r){return Math.min(Ii,r)}function Ir(r,e,t,i,s){return Number.isFinite(r)&&Number.isFinite(e)&&Number.isFinite(t)&&Number.isFinite(i)&&Number.isFinite(s?.r)&&Number.isFinite(s?.g)&&Number.isFinite(s?.b)?!0:(Lt("splat","splat() ignored; coordinates, force and color must be finite numbers"),!1)}function Or(r){return typeof r=="object"&&r!==null&&"r"in r&&"g"in r&&"b"in r}function _r(r){let e=null;for(const[t,i]of Object.entries(r))(typeof i=="number"&&!Number.isFinite(i)||Or(i)&&![i.r,i.g,i.b].every(Number.isFinite))&&(e??={...r},delete e[t],Lt(`config.${t}`,`ignoring non-finite ${t}; keeping the previous value`));return e??r}function Qt(){return{id:-1,texcoordX:0,texcoordY:0,prevTexcoordX:0,prevTexcoordY:0,deltaX:0,deltaY:0,down:!1,pressed:!1,moved:!1,color:{r:0,g:0,b:0},pressureScale:1,samples:new Float32Array(4*Ft),sampleCount:0}}function Fr(r,e,t,i,s,o,a){r.id=e,r.down=!0,r.pressed=!0,r.moved=!1,r.texcoordX=t/s,r.texcoordY=1-i/o,r.prevTexcoordX=r.texcoordX,r.prevTexcoordY=r.texcoordY,r.deltaX=0,r.deltaY=0,r.sampleCount=0,r.color=a}function Zt(r,e,t,i,s,o,a){r.id=e,r.down=!0,r.pressed=!1,r.moved=!1,r.pressureScale=1,r.texcoordX=t/s,r.texcoordY=1-i/o,r.prevTexcoordX=r.texcoordX,r.prevTexcoordY=r.texcoordY,r.deltaX=0,r.deltaY=0,r.sampleCount=0,r.color=a}function wr(r,e,t,i,s){r.prevTexcoordX=r.texcoordX,r.prevTexcoordY=r.texcoordY,r.texcoordX=e/i,r.texcoordY=1-t/s;const o=i/s;r.deltaX=kr(r.texcoordX-r.prevTexcoordX,o),r.deltaY=Lr(r.texcoordY-r.prevTexcoordY,o),r.moved=Math.abs(r.deltaX)>0||Math.abs(r.deltaY)>0}function ye(r){r.down=!1,r.pressed=!1}function kr(r,e){return e<1?r*e:r}function Lr(r,e){return e>1?r/e:r}function Nr(r,e,t,i,s){if(wr(r,e,t,i,s),r.deltaX===0&&r.deltaY===0){r.moved=r.sampleCount>0;return}const o=r.samples;let a=r.sampleCount;a<Ft?(r.sampleCount++,a*=4,o[a+2]=r.deltaX,o[a+3]=r.deltaY):(a=(Ft-1)*4,o[a+2]+=r.deltaX,o[a+3]+=r.deltaY),o[a]=r.texcoordX,o[a+1]=r.texcoordY,r.moved=!0}function Ur(r,e){const t=r.length;if(t<=e||e<1)return r;const i=[];for(let s=0;s<e;s++)i.push(r[Math.round(s*(t-1)/(e-1))]);return i}function $t(r,e){return r!=="pen"||!Number.isFinite(e)||e<=0?1:.5+Math.min(1,e)}function ei(r,e){return Number.isFinite(r)?Math.max(-.5*e,Math.min(1.5*e,r)):null}const Br=2e3,Hr=72,Qe=1/60,Vr=1/240,Gr=1/20;function ti(r,e,t,i,s,o={x:0,y:0}){const a=Number.isFinite(t)&&t>0?t:1,n=a<1?r/a:r,l=a>1?e*a:e;return o.x=n*i,o.y=l*s,o}function zr(r,e,t,i,s,o,a,n){if(e<=0||!(n>0)||!Number.isFinite(n)||!(a>0)||!Number.isFinite(a)||!(s>0)||!(o>0))return{blend:0,frameBlend:0,targetSpeed:0,totalSimLength:0};const l=Number.isFinite(i)&&i>0?i:1,c=Number.isFinite(t)&&t>=Vr?Math.min(Gr,t):Qe;let u=0,h=0;for(let x=0;x<e;x++){const C=r[4*x+2],A=r[4*x+3];if(!Number.isFinite(C)||!Number.isFinite(A))continue;const D=l<1?C/l:C,R=l>1?A*l:A;u+=Math.hypot(D*s,R*o),h+=Math.hypot(D*l,R)}if(!(u>0))return{blend:0,frameBlend:0,targetSpeed:0,totalSimLength:0};const f=n/Br,d=f<1?Math.sqrt(f):f,m=Hr*(f<1?Math.sqrt(f):1),g=1-Math.exp(-m*c);let v=g;if(e>1){const x=l>1?a/100*l:a/100;let C=e;if(x>0){const A=h/e,D=A*A/x,R=e-1>>1;C=0;for(let I=0;I<e;I++){const _=I-R;C+=Math.exp(-_*_*D)}C=Math.max(1,Math.min(e,C))}v=1-Math.pow(1-g,1/C)}const E=u/c,T=Math.min(900,Math.max(240,4.5*Math.max(s,o))),P=Math.min(T,E*d);return{blend:v,frameBlend:g,targetSpeed:P,totalSimLength:u}}class Wr{constructor(e=Ar){this.maxTouches=e}maxTouches;touches=new Map;slotFor(e,t,i){if(t!=="touch")return 0;const s=this.touches.get(e);if(s!==void 0)return s;if(!i||this.touches.size>=this.maxTouches)return-1;const o=new Set(this.touches.values());let a=1;for(;o.has(a);)a++;return this.touches.set(e,a),a}release(e){this.touches.delete(e)}clear(){this.touches.clear()}}function ii(r){let e=r>>>0;return()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function Oi(){return Math.floor(Math.random()*4294967296)>>>0}function _i(r,e,t){let i=0,s=0,o=0;const a=Math.floor(r*6),n=r*6-a,l=t*(1-e),c=t*(1-n*e),u=t*(1-(1-n)*e);switch(a%6){case 0:i=t,s=u,o=l;break;case 1:i=c,s=t,o=l;break;case 2:i=l,s=t,o=u;break;case 3:i=l,s=c,o=t;break;case 4:i=u,s=l,o=t;break;case 5:i=t,s=l,o=c;break}return{r:i,g:s,b:o}}function be(r){const e=_i(r(),1,1);return e.r*=.15,e.g*=.15,e.b*=.15,e}function Ne(r){return{r:r.r/255,g:r.g/255,b:r.b/255}}function Fi(r){const e=r?.prescribed;return e?.velocity||Object.values(e?.scalars??{}).some(i=>i!==void 0)||r?.sources?.some(i=>{const s=i.rate??60;return!Number.isFinite(s)||s<=0?!1:i.velocity&&(i.velocity.x!==0||i.velocity.y!==0)||i.dye||i.dyeCycle?!0:Object.values(i.scalars??{}).some(o=>o!==void 0&&o!==0)})?!0:!!r?.forces?.some(i=>i.kind==="disturbance"?i.acceleration>0:i.kind==="buoyancy"?i.strength!==0:i.vector.x!==0||i.vector.y!==0)}const Te=.06,ie=.24,Ae=`
    precision highp float;

    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;

    void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`,ri=`#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aPosition;
    out vec2 vUv;
    void main () {
        vUv = aPosition * 0.5 + 0.5;
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`,xt=`
    precision highp float;

    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform vec2 texelSize;

    void main () {
        vUv = aPosition * 0.5 + 0.5;
        float offset = 1.33333333;
        vL = vUv - texelSize * offset;
        vR = vUv + texelSize * offset;
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`,Xr=`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform sampler2D uTexture;

    void main () {
        vec4 sum = texture2D(uTexture, vUv) * 0.29411764;
        sum += texture2D(uTexture, vL) * 0.35294117;
        sum += texture2D(uTexture, vR) * 0.35294117;
        gl_FragColor = sum;
    }
`,wi=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;

    void main () {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`,Yr=`
    precision highp float;
    precision highp sampler2D;

    uniform sampler2D uSource;
    uniform vec2 uSourceTexel;
    uniform vec4 uChannels;
    uniform int uFlagMode;
    uniform float uFade;
    uniform float uHeightVisibility;
    uniform float uDyeVisibilityGain;
    uniform float uInertSolver;

    void main () {
        vec2 base = (floor(gl_FragCoord.xy) * 8.0 + 0.5) * uSourceTexel;
        float m = 0.0;
        vec4 flags = vec4(0.0);
        for (int y = 0; y < 8; y++) {
            for (int x = 0; x < 8; x++) {
                vec4 sampleValue = texture2D(uSource, base + vec2(float(x), float(y)) * uSourceTexel);
                vec4 raw = abs(sampleValue);
                // Validate raw channels before masking: NaN * 0 is not a validity test.
                bool valid = raw.r >= 0.0 && raw.r <= 65504.0 && raw.g >= 0.0 && raw.g <= 65504.0 && raw.b >= 0.0 && raw.b <= 65504.0 && raw.a >= 0.0 && raw.a <= 65504.0;
                bool dye = uChannels.b > 0.0 && uFlagMode != 3;
                if (dye) valid = valid && sampleValue.a >= 0.0 && sampleValue.a <= ${ie};
                // Inert transport must not change RGB through advection's ±1000 clamp.
                if (dye && uInertSolver > 0.5) valid = valid && raw.r <= 1000.0 && raw.g <= 1000.0 && raw.b <= 1000.0;
                vec4 v = raw * uChannels;
                float value = max(max(v.r, v.g), max(v.b, v.a));
                value = min(65504.0, value * uDyeVisibilityGain);
                // Same reduction targets: a sentinel/boolean blocks quietness while
                // height can expose black pigment or change an arbitrary image.
                if (uHeightVisibility != 0.0) {
                    bool heightVisible = sampleValue.a > 0.0 && (uHeightVisibility < 0.0 || value + sampleValue.a * uHeightVisibility >= (0.5 / 255.0));
                    if (heightVisible) {
                        m = 65504.0;
                        flags.rgb = vec3(1.0);
                    }
                }
                m = max(m, value);
                // Half-float source fields cannot contain finite magnitudes above 65504.
                if (!valid) m = 65504.0;
                if (uFlagMode == 1) {
                    flags.r = max(flags.r, value < 0.5 ? 0.0 : 1.0);
                    flags.g = max(flags.g, valid ? 0.0 : 1.0);
                    flags.b = max(flags.b, any(notEqual(sampleValue.xy, vec2(0.0))) ? 1.0 : 0.0);
                }
                if (uFlagMode == 2) {
                    flags.r = max(flags.r, value < (0.5 / 255.0) ? 0.0 : 1.0);
                    flags.g = max(flags.g, value * uFade < (0.5 / 255.0) ? 0.0 : 1.0);
                    flags.b = max(flags.b, value == 0.0 ? 0.0 : 1.0);
                    if (!valid || value >= 65504.0) flags.rgb = vec3(1.0);
                }
                if (uFlagMode == 3) flags = max(flags, v);
            }
        }
        gl_FragColor = uFlagMode == 0 ? vec4(m, 0.0, 0.0, 1.0) : vec4(flags.rgb, 1.0);
    }
`,Kr=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;

    void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
    }
`,ki=`
    uniform sampler2D uHeightTexture;
    uniform vec2 uHeightTexel;
    uniform float uHeightAspect;

    float dyeHeight (float thickness) {
        return max(thickness, 0.0);
    }

    vec3 dyeNormal (vec2 uv) {
        float l = dyeHeight(texture2D(uHeightTexture, uv - vec2(uHeightTexel.x, 0.0)).a);
        float r = dyeHeight(texture2D(uHeightTexture, uv + vec2(uHeightTexel.x, 0.0)).a);
        float b = dyeHeight(texture2D(uHeightTexture, uv - vec2(0.0, uHeightTexel.y)).a);
        float t = dyeHeight(texture2D(uHeightTexture, uv + vec2(0.0, uHeightTexel.y)).a);
        vec2 slope = vec2(r - l, t - b) / (2.0 * uHeightTexel * vec2(uHeightAspect, 1.0));
        return normalize(vec3(-slope, 1.0));
    }

    vec2 dyeRefraction (vec2 uv, vec3 n, float h) {
        vec3 ray = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / 1.33);
        return ray.xy / max(-ray.z, 0.001) * h * vec2(1.0 / uHeightAspect, 1.0);
    }

    float dyeSpecular (vec3 n, float h) {
        // Normalized Blinn-Phong BRDF, dielectric Schlick F0=0.02, studio key.
        vec3 l = normalize(vec3(-0.35, 0.45, 1.0));
        vec3 halfVector = normalize(l + vec3(0.0, 0.0, 1.0));
        float fresnel = 0.02 + 0.98 * pow(1.0 - halfVector.z, 5.0);
        float coverage = 1.0 - exp(-h / 0.06);
        return (130.0 / (8.0 * 3.14159265)) * pow(max(dot(n, halfVector), 0.0), 128.0)
            * fresnel * max(dot(n, l), 0.0) * coverage;
    }
`,qr=`
    vec3 srgbToLinear (vec3 c) {
        c = max(c, vec3(0.0));
        return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
    }

    vec3 dyeToLinear (vec3 c) {
        c = max(c, vec3(0.0));
        float peak = max(1.0, max(c.r, max(c.g, c.b)));
        return srgbToLinear(min(c, vec3(1.0))) * peak;
    }

    vec3 linearToSrgb (vec3 c) {
        c = max(c, vec3(0.0));
        return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
    }
`,jr=`
    // The Khronos toe subtracts up to 0.04 linear (a PBR Fresnel-F0
    // compensation). Authored dye is display-referred, so below the shoulder
    // colours must pass through unchanged (ADR-0081).
    vec3 toneMapNeutral (vec3 color) {
        const float startCompression = 0.76;
        const float desaturation = 0.15;
        float peak = max(color.r, max(color.g, color.b));
        if (peak < startCompression) return color;
        const float d = 1.0 - startCompression;
        float newPeak = 1.0 - d * d / (peak + d - startCompression);
        color *= newPeak / peak;
        float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
        return mix(color, vec3(newPeak), g);
    }

    vec3 toneMapAgx (vec3 color) {
        const mat3 inset = mat3(
            0.842479062253094, 0.0423282422610123, 0.0423756549057051,
            0.0784335999999992, 0.878468636469772, 0.0784336,
            0.0792237451477643, 0.0791661274605434, 0.879142973793104);
        const mat3 outset = mat3(
            1.19687900512017, -0.0528968517574562, -0.0529716355144438,
            -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
            -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
        const float minEv = -12.47393;
        const float maxEv = 4.026069;
        vec3 v = inset * max(color, vec3(1e-10));
        v = (clamp(log2(v), minEv, maxEv) - minEv) / (maxEv - minEv);
        vec3 v2 = v * v;
        vec3 v4 = v2 * v2;
        v = 15.5 * v4 * v2 - 40.14 * v4 * v + 31.96 * v4 - 6.868 * v2 * v + 0.4298 * v2 + 0.1191 * v - 0.00232;
        // AgX produces display-gamma values; EOTF returns linear light for our
        // one final sRGB encode, not a second encode of the polynomial output.
        return pow(clamp(outset * v, 0.0, 1.0), vec3(2.2));
    }

    vec3 toneMap (vec3 color) {
        color = max(color, vec3(0.0));
    #if defined(TONE_MAP_AGX)
        return toneMapAgx(color);
    #elif defined(TONE_MAP_NEUTRAL)
        return clamp(toneMapNeutral(color), 0.0, 1.0);
    #else
        return clamp(color, 0.0, 1.0);
    #endif
    }
`,Ue=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform sampler2D uBloom;
    uniform sampler2D uSunrays;
    uniform sampler2D uDithering;
    uniform vec2 ditherScale;
    uniform vec2 texelSize;
    uniform vec3 uBackColor;
    uniform float uCompositeBackground;
    uniform int uContainerShapeType;
    uniform vec2 uContainerCenter;
    uniform float uContainerRadius;
    uniform float uContainerAspect;
    uniform float uContainerHalfW;
    uniform float uContainerHalfH;
    uniform float uContainerInnerCornerRadius;
    uniform float uContainerInnerRadius;
    uniform float uContainerOuterHalfW;
    uniform float uContainerOuterHalfH;
    uniform float uContainerOuterCornerRadius;
    uniform sampler2D uContainerMaskTexture;

#ifdef MASK_SDF
    // Jump-flood SDFs in mask texels (negative inside); uSdfScale converts
    // container (x) / obstruction (y) texels to target pixels (ADR-0084).
    uniform sampler2D uContainerSdf;
    uniform sampler2D uObstructionSdf;
    uniform vec2 uSdfScale;
#endif

#ifdef OBSTRUCTION_MASK
    uniform sampler2D uObstructionMask;
#ifdef OBSTRUCTION_FILL
    uniform vec3 uObstructionFillColor;
#endif
#endif

#ifdef ABSORPTION
    uniform vec3 uAbsorbance0;
    uniform vec3 uAbsorbance1;
    uniform vec3 uAbsorbance2;
    uniform vec3 uBacklight;
#endif

#ifdef FLOW_VISUALIZATION
    uniform sampler2D uFlowPrimary;
    uniform sampler2D uFlowVelocity;
    uniform int uFlowVisMode;
    uniform int uFlowScalarChannel;
    uniform int uFlowTransfer;
    uniform int uFlowGlowMode;
    uniform int uFlowUseRange;
    uniform float uFlowScale;
    uniform vec2 uFlowScalarRange;
    uniform vec3 uFlowScalarColor;
#endif

#ifdef CONTRAST_FLOOR
    // x: +1 lifts failing pixels up to luminance y, -1 drops them down to y; z/w: luminance
    // <= z or >= w already passes against the reference and is left alone (ADR-0086).
    uniform vec4 uContrastFloor;
    // Reference colour (0-1): the page behind a transparent canvas, or the text colour.
    uniform vec3 uContrastRef;
#endif

#ifdef CONTRAST_OUTLINE
    // Halo colour (display sRGB, clears minContrast vs the page) and its width in target pixels (ADR-0086).
    uniform vec3 uOutlineColor;
    uniform float uOutlinePx;
#endif

#ifdef REVEAL
    uniform float uRevealSensitivity;
    uniform float uRevealCurve;
    uniform vec3 uRevealCoverColor;
    uniform vec3 uRevealAccentColor;
    uniform vec3 uRevealFringeColor;
#endif

#if defined(REVEAL) && defined(REVEAL_COVER_IMAGE)
    uniform sampler2D uRevealCoverTexture;
    uniform float uHasRevealCoverImage;
    uniform float uRevealImgRatio;
    uniform float uRevealCanvasRatio;
    uniform float uRevealCoverScale;
    uniform int uRevealCoverFit;
    uniform float uRevealUseFringe;
    uniform float uRevealUseAccent;
#endif

#ifdef DISTORTION
    uniform sampler2D uDistortionTexture;
    uniform sampler2D uVelocity;
    uniform float uDistortionPower;
    uniform float uImgRatio;
    uniform float uCanvasRatio;
    uniform float uDistortionScale;
    uniform int uDistortionFit;
    uniform vec2 uBleed;
#endif

#if defined(DISTORTION) && (defined(DISTORTION_ACCEL) || defined(DISTORTION_PGRAD))
    // Previous velocity (ACCEL) or pressure (PGRAD) on one unit.
    uniform sampler2D uDistortionAux;
    uniform vec2 uAccelTexel;
    uniform float uAccelInvDt;
    uniform float uAccelSoftness;
    uniform float uDistortionGain;
#endif

${qr}
${jr}

#if defined(DISTORTION) && defined(DISTORTION_PGRAD)
    // The pressure target is NEAREST (the solver samples texel centres), so
    // interpolate by hand or the warp would show the sim grid.
    float pressureAt(vec2 uv) {
        vec2 st = uv / uAccelTexel - 0.5;
        vec2 i = floor(st);
        vec2 f = st - i;
        vec2 c = (i + 0.5) * uAccelTexel;
        float p00 = texture2D(uDistortionAux, c).x;
        float p10 = texture2D(uDistortionAux, c + vec2(uAccelTexel.x, 0.0)).x;
        float p01 = texture2D(uDistortionAux, c + vec2(0.0, uAccelTexel.y)).x;
        float p11 = texture2D(uDistortionAux, c + uAccelTexel).x;
        return mix(mix(p00, p10, f.x), mix(p01, p11, f.x), f.y);
    }
#endif

#if defined(SHADING) || defined(SPECULAR) || defined(REFRACTION)
${ki}
#endif
#ifdef SPECULAR
    uniform float uSpecular;
#endif
#ifdef COLOR_RAMP
    uniform vec3 uColorRamp[8];
    uniform int uColorRampCount;
    uniform vec2 uColorRampRange;

    vec3 sampleColorRamp(float t) {
        float clamped = clamp(t, 0.0, 1.0);
        int maxSeg = uColorRampCount - 1;
        if (maxSeg <= 0) return uColorRamp[0];
        float scaled = clamped * float(maxSeg);
        int idx = int(floor(scaled));
        if (idx >= maxSeg) idx = maxSeg - 1;
        float frac = clamp(scaled - float(idx), 0.0, 1.0);
        vec3 c0 = uColorRamp[0];
        vec3 c1 = uColorRamp[1];
        for (int i = 0; i < 7; i++) {
            if (i == idx) {
                c0 = uColorRamp[i];
                c1 = uColorRamp[i + 1];
            }
        }
        return mix(c0, c1, frac);
    }
#endif
#ifdef REFRACTION
    uniform float uRefraction;
#endif

#ifdef CONTRAST_FLOOR
    // Linear-light WCAG luminance correction; mirrored by applyContrastFloor in contrast.ts.
    vec3 contrastLift (vec3 lin) {
        float l = dot(lin, vec3(0.2126, 0.7152, 0.0722));
        if (l <= uContrastFloor.z || l >= uContrastFloor.w) return lin;
        if (uContrastFloor.x > 0.0) {
            float peak = max(lin.r, max(lin.g, lin.b));
            // Keep hue by brightening first; mix toward white for the rest.
            float k = (l > 1e-5 && peak > 1e-5) ? min(uContrastFloor.y / l, 1.0 / peak) : 1.0;
            lin *= k;
            l = dot(lin, vec3(0.2126, 0.7152, 0.0722));
            lin += (vec3(1.0) - lin) * clamp((uContrastFloor.y - l) / max(1.0 - l, 1e-4), 0.0, 1.0);
        } else {
            lin *= uContrastFloor.y / l;
        }
        return lin;
    }
#endif

    // ±1 LSB blue noise (64² procedural void-and-cluster texture), shared by every output mode.
    vec3 ditherNoise () {
        return vec3((texture2D(uDithering, vUv * ditherScale).r * 2.0 - 1.0) / 255.0);
    }

#ifdef FLOW_VISUALIZATION
    float channel(vec4 v, int ch) {
        if (ch == 0) return v.r;
        if (ch == 1) return v.g;
        return v.b;
    }

    vec3 transfer(float value, int transferKind) {
        float t = clamp(value, 0.0, 1.0);
        if (transferKind == 1) {
            return mix(vec3(0.02, 0.07, 0.17), vec3(0.25, 0.75, 1.0), t);
        }
        if (transferKind == 2) {
            return mix(vec3(0.015, 0.018, 0.035), vec3(0.07, 0.09, 0.45), t);
        }
        if (transferKind == 3) {
            return mix(mix(vec3(0.07, 0.04, 0.25), vec3(0.0, 0.56, 0.55), smoothstep(0.0, 0.55, t)), vec3(0.98, 0.9, 0.18), smoothstep(0.45, 1.0, t));
        }
        if (transferKind == 4) {
            vec3 c0 = vec3(0.04, 0.08, 0.55);
            vec3 c1 = vec3(0.00, 0.70, 0.95);
            vec3 c2 = vec3(0.05, 0.72, 0.22);
            vec3 c3 = vec3(1.00, 0.88, 0.05);
            vec3 c4 = vec3(0.90, 0.08, 0.02);
            vec3 a = mix(c0, c1, smoothstep(0.00, 0.28, t));
            vec3 b = mix(a, c2, smoothstep(0.22, 0.52, t));
            vec3 c = mix(b, c3, smoothstep(0.48, 0.78, t));
            return mix(c, c4, smoothstep(0.72, 1.00, t));
        }
        vec3 ember = mix(vec3(0.0), vec3(0.45, 0.045, 0.004), smoothstep(0.0, 0.24, t));
        vec3 flame = mix(ember, vec3(1.15, 0.36, 0.03), smoothstep(0.18, 0.62, t));
        return mix(flame, vec3(2.8, 1.85, 0.72), smoothstep(0.54, 1.0, t));
    }

    float mapFlowValue(float rawValue) {
        if (uFlowUseRange == 1) {
            float ranged = (rawValue - uFlowScalarRange.x) / max(uFlowScalarRange.y - uFlowScalarRange.x, 0.00001);
            return ranged * uFlowScale;
        }
        return rawValue * uFlowScale;
    }
#endif

    // Inside-coverage of a signed distance measured in target pixels: exactly
    // one pixel of anti-aliasing at any DPR (ADR-0084).
    float pixelCoverage (float dPx) {
        return clamp(0.5 - dPx, 0.0, 1.0);
    }

    void main () {
        vec4 dye = texture2D(uTexture, vUv);
        vec3 c = dye.rgb;

    #ifdef COLOR_RAMP
        float rampInput = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float rampT = clamp((rampInput - uColorRampRange.x) / max(uColorRampRange.y - uColorRampRange.x, 0.0001), 0.0, 1.0);
        c = sampleColorRamp(rampT);
    #endif

    #if defined(SHADING) || defined(SPECULAR) || defined(REFRACTION)
        vec3 n = dyeNormal(vUv);
        float h = dyeHeight(dye.a);
    #endif
    #ifdef SHADING
        // Artistic ambient/key ratio, true unit normal and the same studio
        // light as specular. No legacy slope gain masquerading as geometry.
        float diffuse = 0.7 + 0.3 * max(dot(n, normalize(vec3(-0.35, 0.45, 1.0))), 0.0);
        c *= diffuse;
    #endif
    #ifdef SPECULAR
        c = linearToSrgb(dyeToLinear(c) + vec3(uSpecular * dyeSpecular(n, h)));
    #endif

    #ifdef BLOOM
        vec3 bloom = texture2D(uBloom, vUv).rgb;
    #endif

    #ifdef SUNRAYS
        // Sunrays are an artistic occlusion mask tuned against display-referred
        // dye in 0.8.0; keep applying them there so ray contrast is unchanged.
        float sunrays = texture2D(uSunrays, vUv).r;
        c *= sunrays;
    #ifdef BLOOM
        bloom *= sunrays;
    #endif
    #endif

    #ifdef BLOOM
        // Bloom is a display-space glow, composited exactly where and how 0.8.0
        // did (encoded, added to display-referred dye, inside the coverage that
        // reveal/distortion read). A linear-light add was tried and rejected: it
        // flattened wisp/gap contrast into haze on every bloom preset (ADR-0081).
    #ifdef EMISSION
        c += bloom;
    #else
        c += linearToSrgb(bloom);
    #endif
    #endif

        float a = max(c.r, max(c.g, c.b));
        float cmask = 1.0;

    #ifdef CONTAINER_MASK
        // Aspect-corrected container coordinates are in canvas-height units,
        // so dividing by texelSize.y yields pixels; raw UV x uses texelSize.x.
        if (uContainerShapeType == 0) {
            vec2 cp = vec2((vUv.x - uContainerCenter.x) * uContainerAspect,
                           vUv.y - uContainerCenter.y);
            cmask = pixelCoverage((length(cp) - uContainerRadius) / texelSize.y);
        } else if (uContainerShapeType == 1) {
            // Frame: intersection of outside-inner and inside-outer
            // Inner mask: 0 inside inner rect, 1 outside
            float icr = uContainerInnerCornerRadius;
            float innerMask;
            if (icr > 0.0) {
                vec2 ip = vec2((vUv.x - uContainerCenter.x) * uContainerAspect, vUv.y - uContainerCenter.y);
                vec2 id = abs(ip) - vec2(uContainerHalfW * uContainerAspect, uContainerHalfH) + icr;
                float iDist = length(max(id, 0.0)) + min(max(id.x, id.y), 0.0) - icr;
                innerMask = pixelCoverage(-iDist / texelSize.y);
            } else {
                float fdx = (abs(vUv.x - uContainerCenter.x) - uContainerHalfW) / texelSize.x;
                float fdy = (abs(vUv.y - uContainerCenter.y) - uContainerHalfH) / texelSize.y;
                innerMask = pixelCoverage(-max(fdx, fdy));
            }
            // Outer mask: 1 inside outer rect, 0 outside
            float ocr = uContainerOuterCornerRadius;
            float outerMask;
            if (ocr > 0.0) {
                vec2 op = vec2((vUv.x - uContainerCenter.x) * uContainerAspect, vUv.y - uContainerCenter.y);
                vec2 od = abs(op) - vec2(uContainerOuterHalfW * uContainerAspect, uContainerOuterHalfH) + ocr;
                float oDist = length(max(od, 0.0)) + min(max(od.x, od.y), 0.0) - ocr;
                outerMask = pixelCoverage(oDist / texelSize.y);
            } else {
                float odx = (abs(vUv.x - uContainerCenter.x) - uContainerOuterHalfW) / texelSize.x;
                float ody = (abs(vUv.y - uContainerCenter.y) - uContainerOuterHalfH) / texelSize.y;
                outerMask = pixelCoverage(max(odx, ody));
            }
            cmask = innerMask * outerMask;
        } else if (uContainerShapeType == 2) {
            // Rounded rect: 1 inside, 0 outside
            vec2 rp = vec2((vUv.x - uContainerCenter.x) * uContainerAspect, vUv.y - uContainerCenter.y);
            vec2 rd = abs(rp) - vec2(uContainerHalfW * uContainerAspect, uContainerHalfH) + uContainerInnerCornerRadius;
            float rdDist = length(max(rd, 0.0)) + min(max(rd.x, rd.y), 0.0) - uContainerInnerCornerRadius;
            cmask = pixelCoverage(rdDist / texelSize.y);
        } else if (uContainerShapeType == 3) {
            // Annulus: 1 in the ring between inner and outer circles, 0 elsewhere
            vec2 cp = vec2((vUv.x - uContainerCenter.x) * uContainerAspect,
                           vUv.y - uContainerCenter.y);
            float d = length(cp);
            float sdf = max(d - uContainerRadius, uContainerInnerRadius - d);
            cmask = pixelCoverage(sdf / texelSize.y);
        } else if (uContainerShapeType == 4) {
        #ifdef MASK_SDF
            cmask = pixelCoverage(texture2D(uContainerSdf, vec2(vUv.x, 1.0 - vUv.y)).r * uSdfScale.x);
        #else
            // WebGL1: bilinear coverage of the pre-rasterized mask.
            cmask = texture2D(uContainerMaskTexture, vec2(vUv.x, 1.0 - vUv.y)).r;
        #endif
        }
    #endif

    #ifdef CONTRAST_OUTLINE
        float contMask = cmask;
    #endif
    #ifdef OBSTRUCTION_MASK
        // Interior obstructions cut out of the visible region too, so the
        // display matches the masked physics. Orthogonal to CONTAINER_MASK.
        // Coverage is kept for the optional OBSTRUCTION_FILL paint below —
        // the rasterized mask is anti-aliased, so fill edges stay smooth.
    #ifdef MASK_SDF
        float obCoverage = pixelCoverage(texture2D(uObstructionSdf, vec2(vUv.x, 1.0 - vUv.y)).r * uSdfScale.y);
    #else
        float obCoverage = texture2D(uObstructionMask, vec2(vUv.x, 1.0 - vUv.y)).r;
    #endif
        cmask *= (1.0 - obCoverage);
    #endif

    #if defined(CONTAINER_MASK) || defined(OBSTRUCTION_MASK)
        c *= cmask;
        a *= cmask;
    #endif

        float flowMask = cmask;
    #if defined(CONTAINER_MASK) || defined(OBSTRUCTION_MASK)
        // Speed/pressure overlays expose projection noise at the one-cell
        // solid/fluid seam. Keep the antialiased display crop, but draw field
        // visualization only in fully open cells.
        flowMask *= smoothstep(0.75, 0.98, cmask);
    #endif

    #ifdef OBSTRUCTION_MASK
        vec2 solidUv = vec2(vUv.x, 1.0 - vUv.y);
    #ifdef MASK_SDF
        // Same guard as the 5-tap max below: the bilinear coverage ramp (one
        // mask texel) dilated by one target pixel, so overlays do not move.
        float solidEdge = clamp(0.5 - texture2D(uObstructionSdf, solidUv).r + 1.0 / uSdfScale.y, 0.0, 1.0);
    #else
        float solidEdge = texture2D(uObstructionMask, solidUv).r;
        solidEdge = max(solidEdge, texture2D(uObstructionMask, solidUv + vec2(texelSize.x, 0.0)).r);
        solidEdge = max(solidEdge, texture2D(uObstructionMask, solidUv - vec2(texelSize.x, 0.0)).r);
        solidEdge = max(solidEdge, texture2D(uObstructionMask, solidUv + vec2(0.0, texelSize.y)).r);
        solidEdge = max(solidEdge, texture2D(uObstructionMask, solidUv - vec2(0.0, texelSize.y)).r);
    #endif
        flowMask *= 1.0 - smoothstep(0.05, 0.45, solidEdge);
    #endif

    #ifdef CONTAINER_MASK
        if (uContainerShapeType == 4) {
            vec2 containerUv = vec2(vUv.x, 1.0 - vUv.y);
        #ifdef MASK_SDF
            float containerEdge = clamp(0.5 + texture2D(uContainerSdf, containerUv).r + 1.0 / uSdfScale.x, 0.0, 1.0);
        #else
            float containerEdge = 1.0 - texture2D(uContainerMaskTexture, containerUv).r;
            containerEdge = max(containerEdge, 1.0 - texture2D(uContainerMaskTexture, containerUv + vec2(texelSize.x, 0.0)).r);
            containerEdge = max(containerEdge, 1.0 - texture2D(uContainerMaskTexture, containerUv - vec2(texelSize.x, 0.0)).r);
            containerEdge = max(containerEdge, 1.0 - texture2D(uContainerMaskTexture, containerUv + vec2(0.0, texelSize.y)).r);
            containerEdge = max(containerEdge, 1.0 - texture2D(uContainerMaskTexture, containerUv - vec2(0.0, texelSize.y)).r);
        #endif
            flowMask *= 1.0 - smoothstep(0.05, 0.45, containerEdge);
        }
    #endif

    #ifdef FLOW_VISUALIZATION
        float flowValue = 0.0;
        if (uFlowVisMode == 1) {
            flowValue = mapFlowValue(length(texture2D(uFlowPrimary, vUv).xy));
        } else if (uFlowVisMode == 2) {
            flowValue = mapFlowValue(abs(texture2D(uFlowPrimary, vUv).r));
        } else {
            float rawScalar = channel(texture2D(uFlowPrimary, vUv), uFlowScalarChannel);
            flowValue = mapFlowValue(rawScalar);
        }
        vec3 flowColor = transfer(flowValue, uFlowTransfer);
        if (uFlowVisMode == 3) {
            flowColor *= uFlowScalarColor;
        }
        if (uFlowGlowMode == 1) {
            float speedGlow = length(texture2D(uFlowVelocity, vUv).xy) * uFlowScale;
            flowColor += vec3(smoothstep(0.35, 1.2, speedGlow)) * 0.25;
        } else if (uFlowGlowMode == 2) {
            flowColor += uFlowScalarColor * smoothstep(0.35, 1.0, flowValue) * 0.22;
        }
        c = max(c, flowColor * flowMask);
        a = max(a, max(c.r, max(c.g, c.b)));
    #endif

    #ifdef DISTORTION
        float offset = texture2D(uTexture, vUv).r;
        vec2 vel = texture2D(uVelocity, vUv).xy;
        vel += 0.001;

        // Remap from full canvas UV to visible sub-region UV.
        // When bleed > 0 the canvas extends beyond the visible area;
        // the image should fill only the visible portion.
        vec2 visUv = (vUv - uBleed) / max(1.0 - 2.0 * uBleed, 0.01);

        // Aspect-ratio-corrected UV (use visible UV for image mapping)
        // Compute visible-area aspect ratio (differs from canvas ratio when bleed is set)
        float visRatio = uCanvasRatio * (1.0 - 2.0 * uBleed.x) / max(1.0 - 2.0 * uBleed.y, 0.01);
        vec2 imgUv = visUv - 0.5;
        if (uDistortionFit == 0) {
            // Cover: image fills visible area, may crop
            if (visRatio > uImgRatio) {
                imgUv.y *= uImgRatio / visRatio;
            } else {
                imgUv.x *= visRatio / uImgRatio;
            }
        } else {
            // Contain: full image visible, may have borders
            if (visRatio > uImgRatio) {
                imgUv.x *= visRatio / uImgRatio;
            } else {
                imgUv.y *= uImgRatio / visRatio;
            }
        }
        imgUv /= max(uDistortionScale, 0.01);
        imgUv += 0.5;

    #if defined(DISTORTION_ACCEL) || defined(DISTORTION_PGRAD)
        // Acceleration-directed distortion; softness keeps ~0 acceleration still.
        #ifdef DISTORTION_ACCEL
        vec2 acc = (texture2D(uVelocity, vUv).xy - texture2D(uDistortionAux, vUv).xy) * uAccelInvDt;
        #else
        // Same sign as the projection step (velocity -= grad p), as a rate.
        vec2 acc = -vec2(
            pressureAt(vUv + vec2(uAccelTexel.x, 0.0)) - pressureAt(vUv - vec2(uAccelTexel.x, 0.0)),
            pressureAt(vUv + vec2(0.0, uAccelTexel.y)) - pressureAt(vUv - vec2(0.0, uAccelTexel.y))
        ) * uAccelInvDt;
        #endif
        imgUv -= uDistortionPower * uDistortionGain * offset * acc / (length(acc) + uAccelSoftness);
    #else
        // Apply velocity-directed distortion
        imgUv -= uDistortionPower * normalize(vel) * offset;
    #endif
    #ifdef REFRACTION
        // Convert a canvas-UV ray displacement into the fitted image's units.
        vec2 shift = dyeRefraction(vUv, n, h) / max(1.0 - 2.0 * uBleed, 0.01);
        if (uDistortionFit == 0) {
            if (visRatio > uImgRatio) shift.y *= uImgRatio / visRatio;
            else shift.x *= visRatio / uImgRatio;
        } else {
            if (visRatio > uImgRatio) shift.x *= visRatio / uImgRatio;
            else shift.y *= uImgRatio / visRatio;
        }
        imgUv += uRefraction * shift / max(uDistortionScale, 0.01);
    #endif

        vec3 img = texture2D(uDistortionTexture, vec2(imgUv.x, 1.0 - imgUv.y)).rgb;

        // Soft edge fade to prevent harsh clipping at image borders
        float ew = 0.004;
        float edgeAlpha = smoothstep(0.0, ew, imgUv.x) * smoothstep(1.0, 1.0 - ew, imgUv.x);
        edgeAlpha *= smoothstep(0.0, ew, imgUv.y) * smoothstep(1.0, 1.0 - ew, imgUv.y);

        float alpha = edgeAlpha * cmask;
    #ifdef SPECULAR
        img = linearToSrgb(srgbToLinear(img) + vec3(uSpecular * dyeSpecular(n, h)));
    #endif
        gl_FragColor = vec4(clamp(img + ditherNoise(), 0.0, 1.0) * alpha, alpha);
    #elif defined(REVEAL)
        float raw = clamp(a * uRevealSensitivity, 0.0, 1.0);
        // pow shapes the input; smoothstep sharpens the transition into a
        // crisp S-curve so the Gaussian tail doesn't create a long gradient.
        // Below ~0.1 shaped: solid cover. Above 0.5: fully revealed.
        float revealAmount = smoothstep(0.0, 0.5, pow(raw, uRevealCurve));
        float alpha = (1.0 - revealAmount) * cmask;
    #ifdef REVEAL_COVER_IMAGE
        vec3 baseCover = uRevealCoverColor;
        if (uHasRevealCoverImage > 0.5) {
            float coverScale = max(uRevealCoverScale, 0.01);
            vec2 coverUv;
            bool inBounds = true;
            if (uRevealCoverFit == 2) {
                // Tile: preserve image aspect ratio and wrap with fract() so non-POT
                // textures tile cleanly on both WebGL1 and WebGL2.
                vec2 centered = vUv - 0.5;
                centered.x *= uRevealCanvasRatio / max(uRevealImgRatio, 0.0001);
                coverUv = fract(centered / coverScale + 0.5);
            } else {
                vec2 centered = vUv - 0.5;
                if (uRevealCoverFit == 0) {
                    // Cover: image fills canvas, cropping excess
                    if (uRevealCanvasRatio > uRevealImgRatio) {
                        centered.y *= uRevealImgRatio / uRevealCanvasRatio;
                    } else {
                        centered.x *= uRevealCanvasRatio / uRevealImgRatio;
                    }
                } else {
                    // Contain: full image visible; uRevealCoverColor fills margins
                    if (uRevealCanvasRatio > uRevealImgRatio) {
                        centered.x *= uRevealCanvasRatio / uRevealImgRatio;
                    } else {
                        centered.y *= uRevealImgRatio / uRevealCanvasRatio;
                    }
                }
                coverUv = centered / coverScale + 0.5;
                inBounds = coverUv.x >= 0.0 && coverUv.x <= 1.0 && coverUv.y >= 0.0 && coverUv.y <= 1.0;
            }
            if (inBounds) {
                vec4 sampled = texture2D(uRevealCoverTexture, vec2(coverUv.x, 1.0 - coverUv.y));
                baseCover = mix(uRevealCoverColor, sampled.rgb, sampled.a);
            }
        }
        // Clean feathered alpha by default; only tint the cutout edge when the
        // caller explicitly supplied revealFringeColor and/or revealAccentColor.
        vec3 color = baseCover;
        if (uRevealUseFringe > 0.5 || uRevealUseAccent > 0.5) {
            float outerBlend = smoothstep(0.0, 0.15, revealAmount);
            float innerBlend = smoothstep(0.15, 0.4, revealAmount);
            vec3 fringeCol = uRevealUseFringe > 0.5 ? uRevealFringeColor : baseCover;
            vec3 accentCol = uRevealUseAccent > 0.5 ? uRevealAccentColor : fringeCol;
            color = mix(mix(baseCover, fringeCol, outerBlend), accentCol, innerBlend);
        }
    #else
        // Two-tone fringe: cover → fringeColor at the outer edge,
        // fringeColor → accentColor toward the transparent center.
        // Avoids dark intermediate values from mixing distant colors.
        float outerBlend = smoothstep(0.0, 0.15, revealAmount);
        float innerBlend = smoothstep(0.15, 0.4, revealAmount);
        vec3 color = mix(mix(uRevealCoverColor, uRevealFringeColor, outerBlend), uRevealAccentColor, innerBlend);
    #endif
        // The canvas context is premultiplied: emit colour × alpha so revealed
        // pixels composite as see-through instead of brightening the page.
        gl_FragColor = vec4(clamp(color + ditherNoise(), 0.0, 1.0) * alpha, alpha);
    #else
    #ifdef ABSORPTION
        // Concentrations are not colours: combine optical depths in linear light.
        vec3 concentration = max(dye.rgb, vec3(0.0));
        vec3 tau = concentration.r * uAbsorbance0 + concentration.g * uAbsorbance1 + concentration.b * uAbsorbance2;
        vec3 display = clamp(linearToSrgb(uBacklight * exp(-tau)), 0.0, 1.0) * cmask;
        float outAlpha = cmask;
        if (uCompositeBackground > 1.5) {
            display += uBackColor * max(cmask - outAlpha, 0.0);
        } else if (uCompositeBackground > 0.5) {
            display += uBackColor * (1.0 - outAlpha);
            outAlpha = 1.0;
        }
    #else
    #ifdef EMISSION
        vec3 display = clamp(linearToSrgb(toneMap(max(c, vec3(0.0)))), 0.0, 1.0);
    #elif defined(TONE_MAP_NEUTRAL) || defined(TONE_MAP_AGX)
        // Display-referred dye + glow: decode once, tone-map, encode once.
        vec3 display = clamp(linearToSrgb(toneMap(dyeToLinear(c))), 0.0, 1.0);
    #else
        // 'none' (default): 0.8.0 exactly. HDR dye stays unclamped through the
        // composite, so coverage above 1 darkens the backColor term and keeps
        // saturated wax over light backs (LavaLamp); the final write clips.
        vec3 display = max(c, vec3(0.0));
    #endif
        // The background/fill composite stays display-referred, exactly what
        // the browser does with the transparent canvas over a page of the same
        // colour, so opaque and transparent modes agree and light backColors
        // keep dye hue as in 0.8.0.
        float outAlpha = max(display.r, max(display.g, display.b));
        if (uCompositeBackground > 2.5) {
            // Clamped source-over during initialBackColor fade so HDR overexposure
            // (>1) stays pure white instead of subtracting backColor via (1 - outAlpha).
            display += uBackColor * max(1.0 - outAlpha, 0.0);
            outAlpha = 1.0;
        } else if (uCompositeBackground > 1.5) {
            // Container-only backdrop: paint backColor strictly inside cmask while
            // leaving exterior, holes, and obstructed zones transparent. Preserves
            // HDR dye darkening inside cmask = 1 and exact premultiplied AA on edges.
            display = clamp(display + uBackColor * (cmask - outAlpha), 0.0, cmask);
            outAlpha = cmask;
        } else if (uCompositeBackground > 0.5) {
            display += uBackColor * (1.0 - outAlpha);
            outAlpha = 1.0;
        }
        outAlpha = min(outAlpha, 1.0);
    #endif
    #ifdef OBSTRUCTION_FILL
        display = mix(display, uObstructionFillColor, obCoverage);
        outAlpha = max(outAlpha, obCoverage);
    #endif
    #ifdef CONTRAST_FLOOR
        {
            // Pixels whose composite over the reference misses minContrast become
            // opaque corrected colour; passing pixels are untouched (ADR-0086).
            vec3 comp = clamp(display + uContrastRef * (1.0 - outAlpha), 0.0, 1.0);
            vec3 fixedComp = linearToSrgb(contrastLift(srgbToLinear(comp)));
            vec3 delta = abs(fixedComp - comp);
            float need = smoothstep(0.0, 0.02, max(delta.r, max(delta.g, delta.b)));
            // Transparent canvas: undyed pixels are the page itself (nothing to correct),
            // and the fix covers only where the dye is shown. Opaque canvas: the
            // composite already includes the back colour.
        #ifdef OBSTRUCTION_FILL
            float cover = uCompositeBackground > 0.5 ? 1.0 : max(cmask, obCoverage);
        #else
            float cover = uCompositeBackground > 0.5 ? 1.0 : cmask;
        #endif
            if (uCompositeBackground < 0.5) need *= smoothstep(0.0, 0.02, outAlpha);
            display = mix(display, fixedComp * cover, need);
            outAlpha = mix(outAlpha, cover, need);
        }
    #endif
    #ifdef CONTRAST_OUTLINE
        {
            // Thin halo just outside the glyph boundary (ADR-0086). The band follows the
            // container boundary only: contMask is the pre-obstruction coverage, so glyph
            // interiors and obstruction holes inside them get no halo and stay bit-identical.
            float band;
        #ifdef MASK_SDF
            band = pixelCoverage(texture2D(uContainerSdf, vec2(vUv.x, 1.0 - vUv.y)).r * uSdfScale.x - uOutlinePx);
        #else
            // WebGL1 / no jump flood: widest coverage among taps on two rings around the pixel.
            band = 0.0;
            vec2 mUv = vec2(vUv.x, 1.0 - vUv.y);
            for (int i = 0; i < 8; i++) {
                float ang = 0.78539816 * float(i);
                vec2 dir = vec2(cos(ang), sin(ang)) * texelSize;
                band = max(band, texture2D(uContainerMaskTexture, mUv + dir * uOutlinePx).r);
                band = max(band, texture2D(uContainerMaskTexture, mUv + dir * (0.5 * uOutlinePx)).r);
            }
        #endif
        #ifndef MASK_SDF
            // The bilinear mask ramp is wider than a pixel; steepen it so the core is solid.
            band = clamp(band * 2.0, 0.0, 1.0);
        #endif
            float halo = band * (1.0 - contMask);
        #ifdef OBSTRUCTION_MASK
            halo *= 1.0 - obCoverage;
        #endif
            if (uCompositeBackground > 0.5) {
                // Opaque canvas: replace the composite, never add to it.
                display = mix(display, uOutlineColor, halo);
            } else {
                display += uOutlineColor * halo;
                outAlpha = min(outAlpha + halo, 1.0);
            }
        }
    #endif
        display = clamp(display + ditherNoise() * outAlpha, 0.0, outAlpha);
        gl_FragColor = vec4(display, outAlpha);
    #endif
    }
`,Jr=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uScene;
    uniform float uRefraction;
    ${ki}

    // Glass parameters
    uniform float uGlassThickness;
    uniform float uGlassRefraction;
    uniform float uGlassReflectivity;
    uniform float uGlassChromatic;
    uniform vec2 uLightScreenPos;
    uniform float uTransparent;
    uniform sampler2D uGlassSdf;
    uniform float uGlassHasSdf;
    uniform vec2 uGlassSdfTexel;
    uniform float uGlassMaskHeight;
    uniform float uGlassPixelWidth;

    // Container shape uniforms (shared with display shader)
    uniform int uContainerShapeType;
    uniform vec2 uContainerCenter;
    uniform float uContainerRadius;
    uniform float uContainerAspect;
    uniform float uContainerHalfW;
    uniform float uContainerHalfH;
    uniform float uContainerInnerCornerRadius;
    uniform float uContainerInnerRadius;
    uniform float uContainerOuterHalfW;
    uniform float uContainerOuterHalfH;
    uniform float uContainerOuterCornerRadius;
    uniform sampler2D uContainerMaskTexture;

    // Interior obstructions (cut out as a clean hole in the glass).
    uniform sampler2D uObstructionMask;
    uniform float uHasObstruction;

    // Rounded box SDF: negative inside, positive outside.
    // Aspect-corrected so corners are circular in physical space.
    float roundedBoxSDF(vec2 p, vec2 halfSize, float cr, float aspect) {
        vec2 pa = vec2(p.x * aspect, p.y);
        vec2 ha = vec2(halfSize.x * aspect, halfSize.y);
        vec2 d = abs(pa) - ha + cr;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - cr;
    }

    // Signed distance for non-circle shapes (rim model only)
    float containerSDF(vec2 uv) {
        if (uContainerShapeType == 1) {
            // Frame: fluid between inner and outer rects
            vec2 p = uv - uContainerCenter;
            float innerDist = roundedBoxSDF(p,
                vec2(uContainerHalfW, uContainerHalfH),
                uContainerInnerCornerRadius, uContainerAspect);
            float outerDist = roundedBoxSDF(p,
                vec2(uContainerOuterHalfW, uContainerOuterHalfH),
                uContainerOuterCornerRadius, uContainerAspect);
            return max(-innerDist, outerDist);
        } else if (uContainerShapeType == 2) {
            // Rounded rect
            vec2 p = uv - uContainerCenter;
            return roundedBoxSDF(p,
                vec2(uContainerHalfW, uContainerHalfH),
                uContainerInnerCornerRadius, uContainerAspect);
        } else if (uContainerShapeType == 3) {
            // Annulus
            vec2 p = vec2((uv.x - uContainerCenter.x) * uContainerAspect,
                           uv.y - uContainerCenter.y);
            float d = length(p);
            return max(d - uContainerRadius, uContainerInnerRadius - d);
        } else if (uContainerShapeType == 4) {
            // SVG path: narrow gradient from LINEAR filtering at boundary
            float m = texture2D(uContainerMaskTexture, vec2(uv.x, 1.0 - uv.y)).r;
            return 0.5 - m;
        }
        return 1.0;
    }

    // Normal via central differences (fallback for annulus and WebGL1 svgPath)
    vec2 containerNormal(vec2 uv) {
        float eps = 0.002;
        float dx = containerSDF(uv + vec2(eps, 0.0)) - containerSDF(uv - vec2(eps, 0.0));
        float dy = containerSDF(uv + vec2(0.0, eps)) - containerSDF(uv - vec2(0.0, eps));
        vec2 g = vec2(dx, dy);
        float len = length(g);
        return len > 0.0001 ? g / len : vec2(0.0);
    }

    // Smooth corner-turning outward normal for rounded boxes/frames: rounds corners
    // to at least the bezel width so refraction never creases along diagonals.
    vec2 smoothBoxOutNormal(vec2 p, vec2 halfSize, float cr, float bezelW, float aspect) {
        vec2 pa = vec2(p.x * aspect, p.y);
        vec2 ha = vec2(halfSize.x * aspect, halfSize.y);
        float turn = clamp(max(cr, bezelW), 0.0, min(ha.x, ha.y));
        vec2 q = abs(pa) - ha + turn;
        if (q.x > 0.0 && q.y > 0.0) {
            return sign(pa) * normalize(q);
        }
        return q.x > q.y ? vec2(sign(pa.x), 0.0) : vec2(0.0, sign(pa.y));
    }

    // No new target: refract the existing scene with the dye surface before
    // the container's glass optics. Never sample the framebuffer being written.
    vec4 layerScene (vec2 uv) {
        if (uRefraction <= 0.0) return texture2D(uScene, uv);
        float h = dyeHeight(texture2D(uHeightTexture, uv).a);
        vec2 shift = uRefraction * dyeRefraction(uv, dyeNormal(uv), h);
        return texture2D(uScene, clamp(uv + shift, 0.0, 1.0));
    }

    // 5-tap continuous spectral dispersion along a refracted displacement vector:
    // eliminates harsh 3-stripe RGB banding while staying fast in WebGL1 & WebGL2.
    vec4 sampleSpectral(vec2 uv, vec2 disp, float spread) {
        if (dot(disp, disp) < 1e-8) return layerScene(uv);
        if (spread < 0.005) return layerScene(clamp(uv + disp, 0.0, 1.0));
        vec2 s = disp * spread;
        vec4 a = layerScene(clamp(uv + disp + s, 0.0, 1.0));
        vec4 b = layerScene(clamp(uv + disp + s * 0.5, 0.0, 1.0));
        vec4 c = layerScene(clamp(uv + disp, 0.0, 1.0));
        vec4 d = layerScene(clamp(uv + disp - s * 0.5, 0.0, 1.0));
        vec4 e = layerScene(clamp(uv + disp - s, 0.0, 1.0));
        // Blue samples furthest along the refraction, red least (normal dispersion).
        return vec4(
            (d.r * 0.4 + e.r * 0.6),
            (b.g * 0.25 + c.g * 0.5 + d.g * 0.25),
            (a.b * 0.6 + b.b * 0.4),
            (a.a + b.a + c.a + d.a + e.a) * 0.2
        );
    }

    float glassSdf(vec2 uv) {
        return texture2D(uGlassSdf, vec2(uv.x, 1.0 - uv.y)).r;
    }

    vec2 glassUv(vec3 normal, float eta, float thickness) {
        vec3 transmitted = refract(vec3(0.0, 0.0, -1.0), normal, eta);
        vec2 uv = vUv + transmitted.xy * thickness * uGlassSdfTexel;
        // Refraction must never import the SVG's white walls into the channel.
        if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))) || glassSdf(uv) > 0.0) return vUv;
        return uv;
    }

    void main () {
        vec4 scene = layerScene(vUv);

        // Obstructed pixels read as a clean cutout: transparent (transparent
        // mode) or the untouched scene color. Glass rim around obstacles is
        // future work.
        if (uHasObstruction > 0.5) {
            float obstruct = texture2D(uObstructionMask, vec2(vUv.x, 1.0 - vUv.y)).r;
            if (obstruct > 0.5) {
                gl_FragColor = uTransparent > 0.5 ? vec4(0.0) : scene;
                return;
            }
        }

        if (uContainerShapeType == 4 && uGlassHasSdf > 0.5) {
            // ======== UNIFIED BEZEL MODEL (svgPath with JFA SDF) ========
            float sdf = glassSdf(vUv);
            if (sdf >= 0.0) {
                gl_FragColor = uTransparent > 0.5 ? vec4(0.0) : scene;
                return;
            }
            float d = -sdf;
            float w = max(uGlassThickness * uGlassMaskHeight, 0.001);
            float t = max(1.0 - d / w, 0.0);
            float h = sqrt(max(1.0 - t * t, 0.0001));
            // Physical slab height is w*h, so its circular bevel has slope t/h.
            float hPrime = t / h;
            vec2 gradD = -0.5 * vec2(
                glassSdf(vUv + vec2(uGlassSdfTexel.x, 0.0)) - glassSdf(vUv - vec2(uGlassSdfTexel.x, 0.0)),
                glassSdf(vUv + vec2(0.0, uGlassSdfTexel.y)) - glassSdf(vUv - vec2(0.0, uGlassSdfTexel.y))
            );
            vec3 N = normalize(vec3(-hPrime * gradD, 1.0));
            float eta = 1.0 / (1.0 + uGlassRefraction);
            float spread = uGlassChromatic * 0.04;
            // A half-bevel-radius optical slab avoids excessive boundary compression.
            float thickness = 0.5 * w;
            vec3 refracted = vec3(
                layerScene(glassUv(N, min(eta * (1.0 + spread), 1.0), thickness)).r,
                layerScene(glassUv(N, eta, thickness)).g,
                layerScene(glassUv(N, eta * (1.0 - spread), thickness)).b
            );
            float fresnel = uGlassReflectivity + (1.0 - uGlassReflectivity) * pow(1.0 - N.z, 5.0);
            vec3 light = normalize(vec3(-0.45, 0.65, 0.8));
            vec3 halfLight = normalize(light + vec3(0.0, 0.0, 1.0));
            // External skylight keeps the covering visible even above cold, dark fluid.
            float softbox = 1.0 - smoothstep(-0.5, 1.2, vUv.x - vUv.y);
            float sky = 0.65 + 1.0 * softbox;
            vec3 environment = vec3(0.86, 0.93, 1.0) * sky;
            float specular = pow(max(dot(N, halfLight), 0.0), 24.0) * fresnel * 8.0;
            float edge = exp(-d / max(uGlassPixelWidth * 0.7, 0.001));
            float edgeLight = 0.12 + 0.22 * max(dot(normalize(vec3(-gradD, 0.2)), light), 0.0);
            vec3 color = refracted * (1.0 - fresnel) + environment * fresnel + vec3(specular + edge * edgeLight);
            // Fade entirely inside the SDF: no glass band on the outer walls.
            float cover = smoothstep(0.0, max(uGlassPixelWidth, 0.001), d);
            float alpha = uTransparent > 0.5 ? cover : scene.a;
            gl_FragColor = uTransparent > 0.5
                ? vec4(clamp(color, 0.0, 1.0) * alpha, alpha)
                : vec4(clamp(mix(scene.rgb, color, cover), 0.0, 1.0), alpha);
            return;
        }

        vec3 lightDir = normalize(vec3(2.0 * (uLightScreenPos.x - 0.5), 2.0 * (uLightScreenPos.y - 0.5), 0.6));
        vec3 viewDir = vec3(0.0, 0.0, 1.0);
        vec3 halfVec = normalize(lightDir + viewDir);

        float ior = 1.0 + uGlassRefraction;
        float eta = 1.0 / ior;

        if (uContainerShapeType == 0) {
            // ======== HEMISPHERE ORB MODEL (circles) ========
            // Full-surface glass dome: Snell's law refraction, Fresnel,
            // focused specular, smooth 5-tap spectral dispersion, rim glow.
            vec2 p = vec2((vUv.x - uContainerCenter.x) * uContainerAspect,
                           vUv.y - uContainerCenter.y);
            float d = length(p);

            if (d >= uContainerRadius) {
                gl_FragColor = uTransparent > 0.5 ? vec4(0.0) : scene;
                return;
            }

            vec2 pn = p / uContainerRadius;
            float r2 = dot(pn, pn);
            float r2c = min(r2, 0.99);
            float nz = sqrt(1.0 - r2c);
            vec3 N = vec3(pn, nz);

            float cosI = nz;
            float fresnel = uGlassReflectivity
                + (1.0 - uGlassReflectivity) * pow(1.0 - cosI, 5.0);

            vec3 I = vec3(0.0, 0.0, -1.0);
            vec3 Tg = refract(I, N, eta);

            float rimFactor = 1.0 - cosI;
            float rimBoost = smoothstep(0.3, 0.95, rimFactor) * uGlassThickness * 5.0;
            float scale = uContainerRadius * 0.5 * (1.0 + rimBoost);
            vec2 afix = vec2(1.0 / uContainerAspect, 1.0);
            vec2 disp = Tg.xy * scale * afix;

            vec4 refracted = sampleSpectral(vUv, disp, uGlassChromatic * 0.34);

            float fluidLight = dot(refracted.rgb, vec3(0.299, 0.587, 0.114));
            float specFocused = pow(max(dot(N, halfVec), 0.0), 128.0);
            float thicknessFactor = 1.0 + uGlassThickness * 8.0;
            float specBroad = pow(max(dot(N, halfVec), 0.0), 8.0)
                * smoothstep(0.3, 0.9, rimFactor);

            // Key + fill rim highlight so clear liquid-glass orbs also read crisply
            float key = max(dot(pn, vec2(-0.7071, 0.7071)), 0.0);
            float fill = max(dot(pn, vec2(0.7071, -0.7071)), 0.0);
            float rimDir = 0.25 + 0.75 * max(key, 0.55 * fill);
            float rimSpec = smoothstep(0.72, 0.99, sqrt(r2)) * rimDir * fresnel * 0.55;

            float spec = (specFocused + specBroad * 0.35 * thicknessFactor)
                * fresnel * max(fluidLight, 0.18);
            float rimGlow = smoothstep(0.4, 0.95, rimFactor)
                * (0.25 + uGlassThickness * 3.0) * fresnel * fluidLight;

            vec3 glassColor = refracted.rgb * (1.0 - fresnel * 0.22)
                + vec3(spec + rimGlow + rimSpec);

            float nr = sqrt(r2);
            float edgeFade = 1.0 - smoothstep(0.985, 1.0, nr);
            if (uTransparent > 0.5) {
                float glassAlpha = clamp(refracted.a + (fresnel * 0.22 + rimSpec) * (1.0 - refracted.a), 0.0, 1.0);
                float alpha = glassAlpha * edgeFade;
                vec3 premul = clamp(glassColor * edgeFade, 0.0, alpha);
                gl_FragColor = vec4(premul, alpha);
            } else {
                gl_FragColor = vec4(clamp(mix(scene.rgb, glassColor, edgeFade), 0.0, scene.a), scene.a);
            }

        } else {
            // ======== UNIFIED LIQUID GLASS BEZEL MODEL (roundedRect, frame, annulus, WebGL1 svgPath) ========
            // Physical convex bezel (Snell's law + smooth corner-turning normals + 5-tap
            // spectral dispersion + dual-lobe directional key/fill specular rim).
            float sdf = containerSDF(vUv);
            if (sdf >= 0.0) {
                gl_FragColor = uTransparent > 0.5 ? vec4(0.0) : scene;
                return;
            }

            float d = -sdf;
            float w = max(uGlassThickness * 1.45, 0.012);
            float x = clamp(d / w, 0.0, 1.0);
            float bezelMask = 1.0 - x;
            // Circular/convex bevel pull: strongest at outer rim, smooth 0 at interior
            float pull = 1.0 - sqrt(max((2.0 - x) * x, 0.0));
            float h = sqrt(max(1.0 - bezelMask * bezelMask, 0.0004));
            float slope = min((bezelMask / h) * 0.72, 3.6);

            // Smooth corner-turning outward normal eliminates diagonal creases
            vec2 outDir;
            if (uContainerShapeType == 2) {
                outDir = smoothBoxOutNormal(
                    vUv - uContainerCenter,
                    vec2(uContainerHalfW, uContainerHalfH),
                    uContainerInnerCornerRadius,
                    w,
                    uContainerAspect
                );
            } else if (uContainerShapeType == 1) {
                vec2 p = vUv - uContainerCenter;
                float innerDist = roundedBoxSDF(p, vec2(uContainerHalfW, uContainerHalfH), uContainerInnerCornerRadius, uContainerAspect);
                float outerDist = roundedBoxSDF(p, vec2(uContainerOuterHalfW, uContainerOuterHalfH), uContainerOuterCornerRadius, uContainerAspect);
                if (-innerDist > outerDist) {
                    outDir = -smoothBoxOutNormal(p, vec2(uContainerHalfW, uContainerHalfH), uContainerInnerCornerRadius, w, uContainerAspect);
                } else {
                    outDir = smoothBoxOutNormal(p, vec2(uContainerOuterHalfW, uContainerOuterHalfH), uContainerOuterCornerRadius, w, uContainerAspect);
                }
            } else {
                outDir = containerNormal(vUv);
            }

            // True 3D curved bezel normal (flat z=1 in interior, curving smoothly toward rim)
            vec3 N = normalize(vec3(outDir * slope, 1.0));
            float fresnel = uGlassReflectivity + (1.0 - uGlassReflectivity) * pow(1.0 - N.z, 5.0);

            // Snell's-law inward refraction + continuous 5-tap chromatic dispersion
            vec3 T = refract(vec3(0.0, 0.0, -1.0), N, eta);
            vec2 afix = vec2(1.0 / uContainerAspect, 1.0);
            vec2 disp = T.xy * w * (0.65 + 1.25 * pull) * afix;
            vec4 refracted = sampleSpectral(vUv, disp, uGlassChromatic * 0.56);

            // Subtle optical thickness shading inside the bezel trough
            float innerTrough = smoothstep(0.0, 0.35, x) * (1.0 - smoothstep(0.35, 1.0, x));
            vec3 bodyRgb = refracted.rgb * (1.0 - innerTrough * 0.11 * (0.35 + uGlassRefraction));

            // Dual-lobe directional key (upper-left) + fill (lower-right) specular rim
            // (WebGL Y-up: upper-left is (-0.707, 0.707), lower-right is (0.707, -0.707))
            float key = max(dot(outDir, vec2(-0.7071, 0.7071)), 0.0);
            float fill = max(dot(outDir, vec2(0.7071, -0.7071)), 0.0);
            float pointerLean = max(dot(outDir, normalize(lightDir.xy + vec2(1e-4))), 0.0);
            float rimDir = 0.24 + 0.76 * max(max(key, 0.62 * fill), 0.82 * pointerLean);

            // Crisp razor rim line + soft inner Fresnel bloom
            float edgeLine = exp(-d / max(w * 0.16, 0.005));
            float edgeBloom = exp(-d / max(w * 0.52, 0.014)) * 0.42;
            float rimGlow = max(edgeLine, edgeBloom) * rimDir * (0.38 + fresnel * 1.15);

            // Focused 3D Blinn-Phong highlight along the curved bevel
            float spec = pow(max(dot(N, halfVec), 0.0), 36.0) * fresnel * (0.55 + 0.65 * bezelMask);

            // Cool skylight Fresnel reflection on the steep bevel edge
            vec3 skylight = vec3(0.94, 0.97, 1.0) * fresnel * pull * 0.44;
            vec3 highlight = skylight + vec3(rimGlow * 0.58 + spec * 0.9);

            // Smooth ~1px anti-aliasing fade inside the outer shape boundary
            float cover = smoothstep(0.0, 0.004, d);
            if (uTransparent > 0.5) {
                float reflAlpha = clamp(fresnel * pull * 0.28 + rimGlow * 0.42 + spec * 0.38, 0.0, 0.85);
                vec3 outRgb = bodyRgb * (1.0 - reflAlpha * 0.35) + highlight;
                float outAlpha = clamp(refracted.a + reflAlpha * (1.0 - refracted.a), 0.0, 1.0) * cover;
                gl_FragColor = vec4(clamp(outRgb * cover, 0.0, outAlpha), outAlpha);
            } else {
                vec3 outRgb = bodyRgb + highlight;
                gl_FragColor = vec4(clamp(mix(scene.rgb, outRgb, cover), 0.0, scene.a), scene.a);
            }
        }
    }
`,Qr=`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform vec3 curve;
    uniform float threshold;

    void main () {
        // Max-channel brightness as in 0.8.0: a luminance key starves saturated
        // blue/red dye of bloom. The passing energy is linear light and the
        // display pass encodes it, as 0.8.0 did (ADR-0081).
        vec3 c = max(texture2D(uTexture, vUv).rgb, vec3(0.0));
        float br = max(c.r, max(c.g, c.b));
        float rq = clamp(br - curve.x, 0.0, curve.y);
        rq = curve.z * rq * rq;
        c *= max(rq, br - threshold) / max(br, 0.0001);
        gl_FragColor = vec4(c, 0.0);
    }
`,Zr=`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float uKaris;

    // Karis average on the first downsample only: luminance-weighted taps stop
    // a single over-bright texel from flashing as a bloom firefly (ADR-0081).
    float tapWeight (vec3 c) {
        return mix(1.0, 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))), uKaris);
    }

    void main () {
        vec3 l = texture2D(uTexture, vL).rgb;
        vec3 r = texture2D(uTexture, vR).rgb;
        vec3 t = texture2D(uTexture, vT).rgb;
        vec3 b = texture2D(uTexture, vB).rgb;
        vec4 w = vec4(tapWeight(l), tapWeight(r), tapWeight(t), tapWeight(b));
        vec3 sum = l * w.x + r * w.y + t * w.z + b * w.w;
        gl_FragColor = vec4(sum / dot(w, vec4(1.0)), 0.0);
    }
`,$r=`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float intensity;

    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum * intensity;
    }
`,es=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;

    void main () {
        vec4 c = texture2D(uTexture, vUv);
        float br = max(c.r, max(c.g, c.b));
        float m = 1.0 - min(max(br * 20.0, 0.0), 0.8);
        gl_FragColor = vec4(m, m, m, m);
    }
`,ts=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float weight;

    #define ITERATIONS 16

    void main () {
        float Density = 0.3;
        float Decay = 0.95;
        float Exposure = 0.7;

        vec2 coord = vUv;
        vec2 dir = vUv - 0.5;

        dir *= 1.0 / float(ITERATIONS) * Density;
        float illuminationDecay = 1.0;

        float color = texture2D(uTexture, vUv).r;

        for (int i = 0; i < ITERATIONS; i++)
        {
            coord -= dir;
            float col = texture2D(uTexture, coord).r;
            color += col * illuminationDecay * weight;
            illuminationDecay *= Decay;
        }

        gl_FragColor = vec4(color * Exposure, 0.0, 0.0, 1.0);
    }
`,is=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform float uDose;
    uniform float uBlend;
    uniform vec2 point;
    uniform float radius;
    uniform sampler2D uStickyMask;
    uniform float uStickyAmplify;

    void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        float weight = exp(-dot(p, p) / radius);
        if (uStickyAmplify > 0.0) {
            float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
            weight *= 1.0 + stickyVal * uStickyAmplify;
        }
        vec4 base = texture2D(uTarget, vUv);
        float thickness = uDose > 0.0 ? clamp(base.a + weight * uDose, 0.0, ${ie}) : base.a;
        vec3 rgb = uBlend > 0.0
            ? mix(base.rgb, color, clamp(weight * uBlend, 0.0, 1.0))
            : base.rgb + weight * color;
        gl_FragColor = vec4(clamp(rgb, -1000.0, 1000.0), thickness);
    }
`,rs=`
    precision highp float;
    precision highp sampler2D;

    #define MAX_POINTER_BATCH 16

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform int uCount;
    uniform vec4 uSeg[MAX_POINTER_BATCH];
    uniform vec2 uVel[MAX_POINTER_BATCH];
    uniform vec3 color;
    uniform float uDose;
    uniform float uBlend;
    uniform float uMode;
    uniform float radius;
    uniform sampler2D uStickyMask;
    uniform float uStickyAmplify;

    void main () {
        float bestW = 0.0;
        vec2 bestVel = vec2(0.0);
        for (int i = 0; i < MAX_POINTER_BATCH; i++) {
            if (i >= uCount) break;
            vec2 a = uSeg[i].xy;
            vec2 b = uSeg[i].zw;
            vec2 pa = vUv - a;
            vec2 ba = b - a;
            pa.x *= aspectRatio;
            ba.x *= aspectRatio;
            float ba2 = dot(ba, ba);
            float t = ba2 > 1e-10 ? clamp(dot(pa, ba) / ba2, 0.0, 1.0) : 0.0;
            vec2 d = pa - ba * t;
            float w = exp(-dot(d, d) / radius);
            if (w > bestW) {
                bestW = w;
                bestVel = uVel[i];
            }
        }
        float weight = bestW;
        if (uStickyAmplify > 0.0) {
            float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
            weight *= 1.0 + stickyVal * uStickyAmplify;
        }
        vec4 base = texture2D(uTarget, vUv);
        float thickness = uDose > 0.0 ? clamp(base.a + weight * uDose, 0.0, ${ie}) : base.a;
        vec3 src = uMode > 0.5 ? vec3(bestVel, 0.0) : color;
        vec3 rgb = uBlend > 0.0
            ? mix(base.rgb, src, clamp(weight * uBlend, 0.0, 1.0))
            : base.rgb + weight * src;
        gl_FragColor = vec4(clamp(rgb, -1000.0, 1000.0), thickness);
    }
`,ss=`
    precision highp float;
    precision highp sampler2D;

    #define MAX_FLOW_SOURCE_BATCH 4

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform int uCount;
    uniform int uKind[MAX_FLOW_SOURCE_BATCH];
    uniform int uProfile[MAX_FLOW_SOURCE_BATCH];
    uniform vec2 uFrom[MAX_FLOW_SOURCE_BATCH];
    uniform vec2 uTo[MAX_FLOW_SOURCE_BATCH];
    uniform vec4 uRect[MAX_FLOW_SOURCE_BATCH];
    uniform vec3 uColor[MAX_FLOW_SOURCE_BATCH];
    uniform float uDose[MAX_FLOW_SOURCE_BATCH];
    uniform float uInflow[MAX_FLOW_SOURCE_BATCH];
    uniform float uRate[MAX_FLOW_SOURCE_BATCH];
    uniform vec3 uChannels[MAX_FLOW_SOURCE_BATCH];
    uniform float uRadius[MAX_FLOW_SOURCE_BATCH];
    uniform sampler2D uStickyMask;
    uniform float uStickyAmplify;

    float profileWeight(int profile, float t) {
        if (profile != 1) return 1.0;
        float centered = t * 2.0 - 1.0;
        return max(0.0, 1.0 - centered * centered);
    }

    vec2 aspectVec(vec2 p) {
        return vec2(p.x * aspectRatio, p.y);
    }

    void main () {
        vec3 splat = vec3(0.0);
        float dose = 0.0;
        vec4 base = texture2D(uTarget, vUv);

        for (int i = 0; i < MAX_FLOW_SOURCE_BATCH; i++) {
            if (i >= uCount) break;

            float d2 = 0.0;
            float t = 0.5;

            if (uKind[i] == 0) {
                vec2 d = aspectVec(vUv - uFrom[i]);
                d2 = dot(d, d);
            } else if (uKind[i] == 1) {
                vec2 pa = aspectVec(vUv - uFrom[i]);
                vec2 ba = aspectVec(uTo[i] - uFrom[i]);
                t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0.0, 1.0);
                vec2 d = pa - ba * t;
                d2 = dot(d, d);
            } else {
                vec2 mn = uRect[i].xy;
                vec2 mx = uRect[i].xy + uRect[i].zw;
                vec2 closest = clamp(vUv, mn, mx);
                vec2 d = aspectVec(vUv - closest);
                d2 = dot(d, d);
                t = clamp((vUv.y - mn.y) / max(uRect[i].w, 0.000001), 0.0, 1.0);
            }

            float amount = exp(-d2 / max(uRadius[i], 0.000001)) * profileWeight(uProfile[i], t);
            if (uInflow[i] > 0.5) {
                float sticky = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
                base.rgb += splat * (1.0 + sticky * uStickyAmplify);
                splat = vec3(0.0);
                float weight = 1.0 - exp(-uRate[i] * amount);
                base.rgb = mix(base.rgb, uColor[i], weight * uChannels[i]);
            } else {
                splat += amount * uColor[i];
            }
            dose += amount * uDose[i];
        }

        float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
        float amplify = 1.0 + stickyVal * uStickyAmplify;
        float thickness = dose > 0.0 ? clamp(base.a + dose * amplify, 0.0, ${ie}) : base.a;
        gl_FragColor = vec4(clamp(base.rgb + splat * amplify, -1000.0, 1000.0), thickness);
    }
`,os=`
    precision highp float;
    precision highp sampler2D;

    #define MAX_FLOW_OUTLET_BATCH 4

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform int uCount;
    uniform int uEdge[MAX_FLOW_OUTLET_BATCH];
    uniform float uFrom[MAX_FLOW_OUTLET_BATCH];
    uniform float uTo[MAX_FLOW_OUTLET_BATCH];
    uniform float uWidth[MAX_FLOW_OUTLET_BATCH];
    uniform float uKeep[MAX_FLOW_OUTLET_BATCH];
    uniform float uHeightCeiling;
    uniform float dt;

    void main () {
        vec4 value = texture2D(uTarget, vUv);
        float keepProduct = 1.0;

        for (int i = 0; i < MAX_FLOW_OUTLET_BATCH; i++) {
            if (i >= uCount) break;

            float along = uEdge[i] < 2 ? vUv.y : vUv.x;
            float width = max(uWidth[i], 0.0001);
            float normal = 1.0;
            if (uEdge[i] == 0) normal = 1.0 - smoothstep(0.0, width, vUv.x);
            else if (uEdge[i] == 1) normal = smoothstep(1.0 - width, 1.0, vUv.x);
            else if (uEdge[i] == 2) normal = smoothstep(1.0 - width, 1.0, vUv.y);
            else normal = 1.0 - smoothstep(0.0, width, vUv.y);

            float gate = step(uFrom[i], along) * step(along, uTo[i]) * normal;
            keepProduct *= mix(1.0, uKeep[i], gate);
        }

        float dtScale = dt * 60.0;
        float scaledKeep = dt <= 0.0
            ? 1.0
            : (abs(dtScale - 1.0) < 1e-3 ? keepProduct : (keepProduct > 0.0 ? pow(keepProduct, dtScale) : 0.0));
        gl_FragColor = value * scaledKeep;
        if (uHeightCeiling > 0.0) gl_FragColor.a = clamp(gl_FragColor.a, 0.0, uHeightCeiling);
    }
`,as=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform sampler2D uSolidMask;
    uniform float uHasSolidMask;
    uniform vec2 uSourceSize;
    uniform int uAxis;
    uniform int uFirst;
    uniform float uFrom;
    uniform float uTo;

    void main () {
        bool horizontal = uAxis == 0;
        float section = horizontal ? gl_FragCoord.x : gl_FragCoord.y;
        float group = horizontal ? gl_FragCoord.y : gl_FragCoord.x;
        float length = horizontal ? uSourceSize.y : uSourceSize.x;
        vec2 sum = vec2(0.0);
        for (int i = 0; i < 8; i++) {
            float cell = floor(group) * 8.0 + float(i) + 0.5;
            if (cell >= length) continue;
            vec2 uv = horizontal ? vec2(section, cell) / uSourceSize : vec2(cell, section) / uSourceSize;
            vec2 pair;
            if (uFirst == 1) {
                float along = horizontal ? uv.y : uv.x;
                float solid = uHasSolidMask > 0.5 ? step(0.5, texture2D(uSolidMask, vec2(uv.x, 1.0 - uv.y)).r) : 0.0;
                float fluid = (1.0 - solid) * step(uFrom, along) * step(along, uTo);
                vec2 velocity = texture2D(uTarget, uv).xy;
                pair = vec2(horizontal ? velocity.x : velocity.y, fluid);
            } else pair = texture2D(uTarget, uv).xy;
            sum += vec2(pair.x * pair.y, pair.y);
        }
        gl_FragColor = vec4(sum.y > 0.0 ? sum.x / sum.y : 0.0, sum.y * 0.125, 0.0, 1.0);
    }
`,ns=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform sampler2D uMean;
    uniform sampler2D uSolidMask;
    uniform float uHasSolidMask;
    uniform int uEdge;
    uniform float uFrom;
    uniform float uTo;
    uniform float uWidth;
    uniform float uRate;
    uniform float dt;

    void main () {
        vec4 value = texture2D(uTarget, vUv);
        float solid = uHasSolidMask > 0.5 ? step(0.5, texture2D(uSolidMask, vec2(vUv.x, 1.0 - vUv.y)).r) : 0.0;
        if (solid > 0.5) { gl_FragColor = value; return; }
        float along = uEdge < 2 ? vUv.y : vUv.x;
        float width = max(uWidth, 0.0001);
        float normal = 1.0;
        if (uEdge == 0) normal = 1.0 - smoothstep(0.0, width, vUv.x);
        else if (uEdge == 1) normal = smoothstep(1.0 - width, 1.0, vUv.x);
        else if (uEdge == 2) normal = smoothstep(1.0 - width, 1.0, vUv.y);
        else normal = 1.0 - smoothstep(0.0, width, vUv.y);
        float gate = step(uFrom, along) * step(along, uTo) * normal;
        if (gate <= 0.0) { gl_FragColor = value; return; }
        vec2 sum = texture2D(uMean, uEdge < 2 ? vec2(vUv.x, 0.5) : vec2(0.5, vUv.y)).xy;
        float mean = sum.y > 0.0 ? sum.x : 0.0;
        float a = exp(-dt * uRate * gate * gate);
        if (uEdge < 2) value.xy = vec2(mean + (value.x - mean) * a, value.y * a);
        else value.xy = vec2(value.x * a, mean + (value.y - mean) * a);
        gl_FragColor = value;
    }
`,ls=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uScalar;
    uniform sampler2D uSolidMask;
    uniform float uHasSolidMask;
    uniform vec2 uSimTexelSize;
    uniform float dt;
    uniform vec2 uGravity;
    uniform vec2 uBuoyancyDirection;
    uniform float uBuoyancyStrength;
    uniform float uBuoyancyAmbient;
    uniform int uScalarChannel;

    float channel(vec4 v, int ch) {
        if (ch == 0) return v.r;
        if (ch == 1) return v.g;
        return v.b;
    }

    void main () {
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += uGravity * dt;
        if (uBuoyancyStrength != 0.0) {
            float solid = uHasSolidMask > 0.5 ? texture2D(uSolidMask, vec2(vUv.x, 1.0 - vUv.y)).r : 0.0;
            if (solid <= 0.5) {
                // 4-tap box filter over the sim cell avoids aliasing when scalar lives at dyeResolution.
                vec2 q = uSimTexelSize * 0.25;
                float scalar = 0.25 * (
                    channel(texture2D(uScalar, vUv + vec2(-q.x, -q.y)), uScalarChannel) +
                    channel(texture2D(uScalar, vUv + vec2( q.x, -q.y)), uScalarChannel) +
                    channel(texture2D(uScalar, vUv + vec2(-q.x,  q.y)), uScalarChannel) +
                    channel(texture2D(uScalar, vUv + vec2( q.x,  q.y)), uScalarChannel)
                );
                velocity += normalize(uBuoyancyDirection + vec2(0.00001)) * (scalar - uBuoyancyAmbient) * uBuoyancyStrength * dt;
            }
        }
        gl_FragColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
    }
`,cs=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform float dt;
    uniform float uNoiseTime;
    uniform float uNoiseTau;
    uniform float uNoiseScale;
    uniform float uNoiseAcceleration;
    uniform float uSeed;
    uniform float uAspect;
    uniform vec4 uRegion;

    float random(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123) * 2.0 - 1.0;
    }
    vec2 noise(vec2 p, float t) {
        vec2 b = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = mix(mix(random(vec3(b, t)), random(vec3(b + vec2(1, 0), t)), f.x), mix(random(vec3(b + vec2(0, 1), t)), random(vec3(b + vec2(1, 1), t)), f.x), f.y);
        float c = mix(mix(random(vec3(b, t + 193.0)), random(vec3(b + vec2(1, 0), t + 193.0)), f.x), mix(random(vec3(b + vec2(0, 1), t + 193.0)), random(vec3(b + vec2(1, 1), t + 193.0)), f.x), f.y);
        return vec2(a, c) * 2.12;
    }
    void main () {
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        vec2 r = abs((vUv - uRegion.xy) / uRegion.zw * 2.0 - 1.0);
        if (r.x >= 1.0 || r.y >= 1.0) {
            gl_FragColor = vec4(velocity, 0.0, 1.0);
            return;
        }
        vec2 taper = cos(r * 1.57079632679);
        float envelope = taper.x * taper.x * taper.y * taper.y;
        float t = uNoiseTime / uNoiseTau, b = floor(t), f = fract(t);
        f = f * f * (3.0 - 2.0 * f);
        vec2 p = vUv * vec2(uAspect, 1.0) / uNoiseScale;
        vec2 kick = mix(noise(p, b + uSeed), noise(p, b + uSeed + 1.0), f);
        velocity += kick * envelope * uNoiseAcceleration * dt;
        gl_FragColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
    }
`,us=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform int uMode;
    uniform int uOutputKind;
    uniform int uUseGrid;
    uniform sampler2D uGridTexture;
    uniform float uGridScale;
    uniform int uScalarChannel;

    void main () {
        vec4 base = texture2D(uTarget, vUv);
        if (uUseGrid == 1) {
            vec4 grid = texture2D(uGridTexture, vUv);
            if (uOutputKind == 0) {
                vec2 field = (grid.rg * 2.0 - 1.0) * uGridScale;
                vec2 outV = uMode == 0 ? field : base.xy + field;
                gl_FragColor = vec4(clamp(outV, -1000.0, 1000.0), 0.0, 1.0);
            } else {
                float scalar = grid.r * uGridScale;
                vec3 scalarValue = vec3(0.0);
                if (uScalarChannel == 0) scalarValue.r = scalar;
                else if (uScalarChannel == 1) scalarValue.g = scalar;
                else scalarValue.b = scalar;
                gl_FragColor = uMode == 0 ? vec4(scalarValue, 1.0) : vec4(base.rgb + scalarValue, 1.0);
            }
        } else {
            gl_FragColor = base;
        }
    }
`,ae=`
    uniform highp float uApplyInlineMask;
    uniform int uShapeType;
    uniform highp float uCx;
    uniform highp float uCy;
    uniform highp float uRadius;
    uniform highp float uAspect;
    uniform highp float uHalfW;
    uniform highp float uHalfH;
    uniform highp float uInnerCornerRadius;
    uniform highp float uInnerRadius;
    uniform highp float uOuterHalfW;
    uniform highp float uOuterHalfH;
    uniform highp float uOuterCornerRadius;
    uniform sampler2D uMaskTexture;
    uniform sampler2D uObstructionMask;
    uniform highp float uHasObstruction;

    highp float inlineMaskValue(highp vec2 uv) {
        if (uApplyInlineMask < 0.5) return 1.0;
        highp float mask = 1.0;
        if (uShapeType == 0) {
            highp vec2 p = vec2((uv.x - uCx) * uAspect, uv.y - uCy);
            highp float d = length(p);
            mask = 1.0 - smoothstep(uRadius - 0.005, uRadius + 0.005, d);
        } else if (uShapeType == 1) {
            highp float icr = uInnerCornerRadius;
            highp float innerMask;
            if (icr > 0.0) {
                highp vec2 ip = vec2((uv.x - uCx) * uAspect, uv.y - uCy);
                highp vec2 id = abs(ip) - vec2(uHalfW * uAspect, uHalfH) + icr;
                highp float iDist = length(max(id, 0.0)) + min(max(id.x, id.y), 0.0) - icr;
                innerMask = smoothstep(-0.005, 0.005, iDist);
            } else {
                highp float dx = abs(uv.x - uCx) - uHalfW;
                highp float dy = abs(uv.y - uCy) - uHalfH;
                innerMask = smoothstep(-0.005, 0.005, max(dx, dy));
            }
            highp float ocr = uOuterCornerRadius;
            highp float outerMask;
            if (ocr > 0.0) {
                highp vec2 op = vec2((uv.x - uCx) * uAspect, uv.y - uCy);
                highp vec2 od = abs(op) - vec2(uOuterHalfW * uAspect, uOuterHalfH) + ocr;
                highp float oDist = length(max(od, 0.0)) + min(max(od.x, od.y), 0.0) - ocr;
                outerMask = 1.0 - smoothstep(-0.005, 0.005, oDist);
            } else {
                highp float odx = abs(uv.x - uCx) - uOuterHalfW;
                highp float ody = abs(uv.y - uCy) - uOuterHalfH;
                outerMask = 1.0 - smoothstep(-0.005, 0.005, max(odx, ody));
            }
            mask = innerMask * outerMask;
        } else if (uShapeType == 2) {
            highp vec2 rp = vec2((uv.x - uCx) * uAspect, uv.y - uCy);
            highp vec2 rd = abs(rp) - vec2(uHalfW * uAspect, uHalfH) + uInnerCornerRadius;
            highp float rdDist = length(max(rd, 0.0)) + min(max(rd.x, rd.y), 0.0) - uInnerCornerRadius;
            mask = 1.0 - smoothstep(-0.005, 0.005, rdDist);
        } else if (uShapeType == 3) {
            highp vec2 p = vec2((uv.x - uCx) * uAspect, uv.y - uCy);
            highp float d = length(p);
            highp float sdf = max(d - uRadius, uInnerRadius - d);
            mask = 1.0 - smoothstep(-0.005, 0.005, sdf);
        } else if (uShapeType == 4) {
            mask = texture2D(uMaskTexture, vec2(uv.x, 1.0 - uv.y)).r;
        }
        if (uHasObstruction > 0.5) {
            highp float obstruct = texture2D(uObstructionMask, vec2(uv.x, 1.0 - uv.y)).r;
            mask *= (obstruct > 0.5 ? 0.0 : 1.0);
        }
        return mask;
    }
`,Nt=`
    uniform sampler2D uSolidMask;
    uniform float uHasSolidMask;
    uniform vec4 uOpenEdges;
    uniform vec2 texelSize;
    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return step(0.5, texture2D(uSolidMask, vec2(uv.x, 1.0 - uv.y)).r);
    }
    float inside(vec2 uv) {
        return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    }
    float closedFace(vec2 uv) {
        if (uv.x < 0.0) return 1.0 - uOpenEdges.x;
        if (uv.x > 1.0) return 1.0 - uOpenEdges.y;
        if (uv.y > 1.0) return 1.0 - uOpenEdges.z;
        if (uv.y < 0.0) return 1.0 - uOpenEdges.w;
        return solidAt(uv);
    }
`,hs=wi.replaceAll("mediump","highp"),fs=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 uVelocityTexel;
    uniform vec4 uThermalChannels;
    uniform sampler2D uPhiHat;
    uniform float uCorrection;
    uniform float uHeightCeiling;
    uniform vec4 dissipationVector;
    uniform float dt;
${Nt}
${ae}
    vec4 thermalBilerp(sampler2D source, vec2 uv, vec2 size) {
        vec2 st = uv / size - 0.5;
        vec2 base = (floor(st) + 0.5) * size;
        vec2 f = fract(st);
        return mix(mix(texture2D(source,base),texture2D(source,base+vec2(size.x,0.0)),f.x),mix(texture2D(source,base+vec2(0.0,size.y)),texture2D(source,base+size),f.x),f.y);
    }
    uniform vec2 uSolidMaskSize;
    uniform sampler2D uClearanceSdf;
    uniform float uHasClearanceSdf;
    bool maskCellClear(float x, float y) {
        if (x < 0.0 || y < 0.0 || x >= uSolidMaskSize.x || y >= uSolidMaskSize.y) return true;
        return texture2D(uSolidMask, (vec2(x, y) + 0.5) / uSolidMaskSize).r < 0.5;
    }
    bool maskEndpointClear(float x, float y) {
        float cx = min(floor(x), uSolidMaskSize.x - 1.0);
        float cy = min(floor(y), uSolidMaskSize.y - 1.0);
        bool edgeX = x == floor(x) && x > 0.0 && x < uSolidMaskSize.x;
        bool edgeY = y == floor(y) && y > 0.0 && y < uSolidMaskSize.y;
        if (!maskCellClear(cx, cy)) return false;
        if (edgeX && !maskCellClear(cx - 1.0, cy)) return false;
        if (edgeY && !maskCellClear(cx, cy - 1.0)) return false;
        if (edgeX && edgeY && !maskCellClear(cx - 1.0, cy - 1.0)) return false;
        return true;
    }
    bool segmentClear(vec2 a, vec2 b) {
        if (inside(a) < 0.5 || inside(b) < 0.5) return false;
        if (uHasSolidMask < 0.5) return true;
        float x = a.x * uSolidMaskSize.x;
        float y = (1.0 - a.y) * uSolidMaskSize.y;
        float ex = b.x * uSolidMaskSize.x;
        float ey = (1.0 - b.y) * uSolidMaskSize.y;
        if (!maskEndpointClear(x, y) || !maskEndpointClear(ex, ey)) return false;
        float cx = min(floor(x), uSolidMaskSize.x - 1.0);
        float cy = min(floor(y), uSolidMaskSize.y - 1.0);
        float endX = min(floor(ex), uSolidMaskSize.x - 1.0);
        float endY = min(floor(ey), uSolidMaskSize.y - 1.0);
        float dx = ex - x;
        float dy = ey - y;
        float sx = sign(dx);
        float sy = sign(dy);
        float deltaX = 1.0 / max(abs(dx), 0.00000000000000000001);
        float deltaY = 1.0 / max(abs(dy), 0.00000000000000000001);
        float tx = dx == 0.0 ? 2.0 : (dx > 0.0 ? cx + 1.0 - x : x - cx) * deltaX;
        float ty = dy == 0.0 ? 2.0 : (dy > 0.0 ? cy + 1.0 - y : y - cy) * deltaY;
        bool lineX = dx == 0.0 && x == floor(x) && x > 0.0 && x < uSolidMaskSize.x;
        bool lineY = dy == 0.0 && y == floor(y) && y > 0.0 && y < uSolidMaskSize.y;
        // ponytail: 256 mask-cell iterations, then reject. Tile long characteristics if measured necessary.
        for (int i = 0; i < 256; i++) {
            if (!maskCellClear(cx, cy)) return false;
            if (lineX && !maskCellClear(cx - 1.0, cy)) return false;
            if (lineY && !maskCellClear(cx, cy - 1.0)) return false;
            if (cx == endX && cy == endY) return true;
            // Near-corner contacts conservatively include both side cells.
            if (abs(tx - ty) <= 0.000001) {
                if (!maskCellClear(cx + sx, cy) || !maskCellClear(cx, cy + sy)) return false;
                cx += sx;
                cy += sy;
            } else if (tx < ty) {
                cx += sx;
            } else {
                cy += sy;
            }
            // Recompute from the original point: accumulated t increments can drift past a corner.
            tx = dx == 0.0 ? 2.0 : (dx > 0.0 ? cx + 1.0 - x : x - cx) * deltaX;
            ty = dy == 0.0 ? 2.0 : (dy > 0.0 ? cy + 1.0 - y : y - cy) * deltaY;
        }
        return false;
    }
    float donorWeight(vec2 uv, vec2 departure) {
        return segmentClear(departure, uv) ? 1.0 : 0.0;
    }
    void main () {
        bool allThermal = uThermalChannels.r > 0.5 && uThermalChannels.g > 0.5 && uThermalChannels.b > 0.5 && uThermalChannels.a > 0.5;
        if (solidAt(vUv) > 0.5) {
            if (allThermal) {
                gl_FragColor = vec4(0.0);
                return;
            }
    #ifdef MANUAL_FILTERING
            vec2 sCoord = vUv - dt * thermalBilerp(uVelocity, vUv, uVelocityTexel).xy * uVelocityTexel;
            vec4 sSource = thermalBilerp(uSource, sCoord, texelSize);
    #else
            vec2 sCoord = vUv - dt * texture2D(uVelocity, vUv).xy * uVelocityTexel;
            vec4 sSource = texture2D(uSource, sCoord);
    #endif
            vec4 sLegacy = clamp(sSource / (vec4(1.0) + dt * dissipationVector), -1000.0, 1000.0) * inlineMaskValue(vUv);
            if (uHeightCeiling > 0.0) sLegacy.a = clamp(sLegacy.a, 0.0, uHeightCeiling);
            gl_FragColor = mix(sLegacy, vec4(0.0), uThermalChannels);
            return;
        }
    #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * thermalBilerp(uVelocity, vUv, uVelocityTexel).xy * uVelocityTexel;
    #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * uVelocityTexel;
    #endif
        vec4 legacy = vec4(0.0);
        if (!allThermal) {
    #ifdef MANUAL_FILTERING
            vec4 source = thermalBilerp(uSource, coord, texelSize);
    #else
            vec4 source = texture2D(uSource, coord);
    #endif
            legacy = clamp(source / (vec4(1.0) + dt * dissipationVector), -1000.0, 1000.0) * inlineMaskValue(vUv);
            if (uHeightCeiling > 0.0) legacy.a = clamp(legacy.a, 0.0, uHeightCeiling);
        }
        vec2 disp = coord - vUv;
        float cells = ceil(max(abs(disp.x / texelSize.x), abs(disp.y / texelSize.y)) * 2.0);
        // Preserve the scalar-distance cap; collision safety uses the actual mask grid.
        float probes = min(cells, 256.0);
        if (cells > 256.0) disp *= 256.0 / cells;
        bool interiorClear = false;
        if (uHasClearanceSdf > 0.5 && cells <= 256.0) {
            vec2 absDisp = abs(disp);
            vec2 marginUv = absDisp + texelSize * 1.5;
            if (vUv.x > marginUv.x && vUv.x < 1.0 - marginUv.x && vUv.y > marginUv.y && vUv.y < 1.0 - marginUv.y) {
                vec2 reachMask = (absDisp + texelSize) * uSolidMaskSize;
                float maxReach = length(reachMask) + 4.0;
                float sdfDist = -texture2D(uClearanceSdf, vec2(vUv.x, 1.0 - vUv.y)).r;
                interiorClear = sdfDist > maxReach;
            }
        }
        coord = vUv;
        bool forwardClear = cells <= 256.0;
        bool reachable = true;
        if (interiorClear) {
            coord = vUv + disp;
        } else if (uHasSolidMask > 0.5) {
            reachable = segmentClear(vUv, vUv + disp);
            forwardClear = forwardClear && reachable;
            if (reachable) coord = vUv + disp;
        } else {
            // Keep unmasked boundary truncation and floating-point evaluation unchanged.
            for (int i = 1; i <= 256; i++) {
                if (float(i) > probes) break;
                vec2 candidate = vUv + disp * (float(i) / max(probes, 1.0));
                if (inside(candidate) < 0.5 || solidAt(candidate) > 0.5) { forwardClear = false; break; }
                coord = candidate;
            }
        }
        vec2 st = coord / texelSize - 0.5;
        vec2 base = floor(st);
        vec2 f = fract(st);
        vec2 a = (base + vec2(0.5, 0.5)) * texelSize;
        vec2 b = a + vec2(texelSize.x, 0.0);
        vec2 c = a + vec2(0.0, texelSize.y);
        vec2 d = a + texelSize;
        vec4 w = vec4((1.0-f.x)*(1.0-f.y), f.x*(1.0-f.y), (1.0-f.x)*f.y, f.x*f.y);
        vec4 donors = interiorClear ? vec4(1.0) : vec4(
            w.x > 0.0 || uHasSolidMask < 0.5 ? donorWeight(a,coord) : 1.0,
            w.y > 0.0 || uHasSolidMask < 0.5 ? donorWeight(b,coord) : 1.0,
            w.z > 0.0 || uHasSolidMask < 0.5 ? donorWeight(c,coord) : 1.0,
            w.w > 0.0 || uHasSolidMask < 0.5 ? donorWeight(d,coord) : 1.0);
        w *= donors;
        float total = dot(w, vec4(1.0));
        vec4 value;
        if (uCorrection > 0.5) {
            vec2 reverseCoord = vUv - disp;
            vec2 rs = reverseCoord / texelSize - 0.5;
            vec2 rb = floor(rs);
            vec2 rf = fract(rs);
            vec2 ra = (rb + vec2(0.5)) * texelSize;
            vec2 rx = ra + vec2(texelSize.x,0.0);
            vec2 ry = ra + vec2(0.0,texelSize.y);
            vec2 rd = ra + texelSize;
            bool clear = interiorClear;
            if (!clear) {
                clear = forwardClear && all(greaterThan(donors,vec4(0.5))) && total > 0.99999;
                if (clear) {
                    if (uHasSolidMask > 0.5) {
                        clear = clear && segmentClear(vUv,reverseCoord);
                        if (clear && (1.0-rf.x)*(1.0-rf.y) > 0.0) clear = clear && donorWeight(ra,reverseCoord) > 0.5;
                        if (clear && rf.x*(1.0-rf.y) > 0.0) clear = clear && donorWeight(rx,reverseCoord) > 0.5;
                        if (clear && (1.0-rf.x)*rf.y > 0.0) clear = clear && donorWeight(ry,reverseCoord) > 0.5;
                        if (clear && rf.x*rf.y > 0.0) clear = clear && donorWeight(rd,reverseCoord) > 0.5;
                    } else {
                        clear = clear && donorWeight(ra,reverseCoord) > 0.5 && donorWeight(rx,reverseCoord) > 0.5 && donorWeight(ry,reverseCoord) > 0.5 && donorWeight(rd,reverseCoord) > 0.5;
                        float traceCells = ceil(max(abs(disp.x/texelSize.x),abs(disp.y/texelSize.y))*2.0);
                        for (int j = 1; j <= 256; j++) {
                            if (float(j) > traceCells) break;
                            vec2 probe = vUv - disp * float(j)/max(traceCells,1.0);
                            if (inside(probe) < 0.5 || solidAt(probe) > 0.5) clear = false;
                        }
                    }
                }
            }
            vec4 phiHat = texture2D(uPhiHat,vUv);
            if (clear) {
                vec4 phiBar = mix(mix(texture2D(uPhiHat,ra),texture2D(uPhiHat,rx),rf.x),mix(texture2D(uPhiHat,ry),texture2D(uPhiHat,rd),rf.x),rf.y);
                vec4 corrected = phiHat + 0.5*(texture2D(uSource,vUv)-phiBar);
                vec4 sa = texture2D(uSource,a);
                vec4 sb = texture2D(uSource,b);
                vec4 sc = texture2D(uSource,c);
                vec4 sd = texture2D(uSource,d);
                vec4 lo = min(min(sa,sb),min(sc,sd));
                vec4 hi = max(max(sa,sb),max(sc,sd));
                value = clamp(corrected,lo,hi);
            } else {
                value = phiHat;
            }
        } else {
            value = reachable && total > 0.000001
                ? (w.x*texture2D(uSource,a) + w.y*texture2D(uSource,b) + w.z*texture2D(uSource,c) + w.w*texture2D(uSource,d))/total
                : texture2D(uSource,vUv);
        }
        value /= vec4(1.0) + dt * dissipationVector;
        gl_FragColor = allThermal ? value : mix(legacy, value, uThermalChannels);
    }
`,ds=`#version 300 es
    precision highp float;
    precision highp sampler2D;

    in vec2 vUv;
    layout(location = 0) out vec4 outDye;
    layout(location = 1) out vec4 outScalar;

    uniform sampler2D uVelocity;
    uniform sampler2D uDye;
    uniform sampler2D uScalar;
    uniform sampler2D uDyePhiHat;
    uniform sampler2D uScalarPhiHat;
    uniform sampler2D uClearanceSdf;
    uniform float uHasClearanceSdf;
    uniform vec2 uSolidMaskSize;
    uniform vec2 uVelocityTexel;
    uniform float dt;
    uniform float uCorrection;
    uniform float uDyeHeightCeiling;
    uniform vec4 uDyeDissipation;
    uniform vec4 uScalarDissipation;
    uniform vec4 uDyeChannels;
    uniform vec4 uScalarChannels;
${Nt.replaceAll("texture2D(","texture(")}
${ae.replaceAll("texture2D(","texture(")}
    bool maskCellClear(float x, float y) {
        if (x < 0.0 || y < 0.0 || x >= uSolidMaskSize.x || y >= uSolidMaskSize.y) return true;
        return texture(uSolidMask, (vec2(x, y) + 0.5) / uSolidMaskSize).r < 0.5;
    }
    bool maskEndpointClear(float x, float y) {
        float cx = min(floor(x), uSolidMaskSize.x - 1.0);
        float cy = min(floor(y), uSolidMaskSize.y - 1.0);
        bool edgeX = x == floor(x) && x > 0.0 && x < uSolidMaskSize.x;
        bool edgeY = y == floor(y) && y > 0.0 && y < uSolidMaskSize.y;
        if (!maskCellClear(cx, cy)) return false;
        if (edgeX && !maskCellClear(cx - 1.0, cy)) return false;
        if (edgeY && !maskCellClear(cx, cy - 1.0)) return false;
        if (edgeX && edgeY && !maskCellClear(cx - 1.0, cy - 1.0)) return false;
        return true;
    }
    bool segmentClear(vec2 a, vec2 b) {
        if (inside(a) < 0.5 || inside(b) < 0.5) return false;
        if (uHasSolidMask < 0.5) return true;
        float x = a.x * uSolidMaskSize.x;
        float y = (1.0 - a.y) * uSolidMaskSize.y;
        float ex = b.x * uSolidMaskSize.x;
        float ey = (1.0 - b.y) * uSolidMaskSize.y;
        if (!maskEndpointClear(x, y) || !maskEndpointClear(ex, ey)) return false;
        float cx = min(floor(x), uSolidMaskSize.x - 1.0);
        float cy = min(floor(y), uSolidMaskSize.y - 1.0);
        float endX = min(floor(ex), uSolidMaskSize.x - 1.0);
        float endY = min(floor(ey), uSolidMaskSize.y - 1.0);
        float dx = ex - x;
        float dy = ey - y;
        float sx = sign(dx);
        float sy = sign(dy);
        float deltaX = 1.0 / max(abs(dx), 0.00000000000000000001);
        float deltaY = 1.0 / max(abs(dy), 0.00000000000000000001);
        float tx = dx == 0.0 ? 2.0 : (dx > 0.0 ? cx + 1.0 - x : x - cx) * deltaX;
        float ty = dy == 0.0 ? 2.0 : (dy > 0.0 ? cy + 1.0 - y : y - cy) * deltaY;
        bool lineX = dx == 0.0 && x == floor(x) && x > 0.0 && x < uSolidMaskSize.x;
        bool lineY = dy == 0.0 && y == floor(y) && y > 0.0 && y < uSolidMaskSize.y;
        for (int i = 0; i < 256; i++) {
            if (!maskCellClear(cx, cy)) return false;
            if (lineX && !maskCellClear(cx - 1.0, cy)) return false;
            if (lineY && !maskCellClear(cx, cy - 1.0)) return false;
            if (cx == endX && cy == endY) return true;
            if (abs(tx - ty) <= 0.000001) {
                if (!maskCellClear(cx + sx, cy) || !maskCellClear(cx, cy + sy)) return false;
                cx += sx;
                cy += sy;
            } else if (tx < ty) {
                cx += sx;
            } else {
                cy += sy;
            }
            tx = dx == 0.0 ? 2.0 : (dx > 0.0 ? cx + 1.0 - x : x - cx) * deltaX;
            ty = dy == 0.0 ? 2.0 : (dy > 0.0 ? cy + 1.0 - y : y - cy) * deltaY;
        }
        return false;
    }
    float donorWeight(vec2 uv, vec2 departure) {
        return segmentClear(departure, uv) ? 1.0 : 0.0;
    }

    void main () {
        vec2 backCoord = vUv - dt * texture(uVelocity, vUv).xy * uVelocityTexel;
        float im = inlineMaskValue(vUv);
        vec4 dyeLegacy = clamp(texture(uDye, backCoord) / (vec4(1.0) + dt * uDyeDissipation), -1000.0, 1000.0) * im;
        if (uDyeHeightCeiling > 0.0) dyeLegacy.a = clamp(dyeLegacy.a, 0.0, uDyeHeightCeiling);
        vec4 scalLegacy = clamp(texture(uScalar, backCoord) / (vec4(1.0) + dt * uScalarDissipation), -1000.0, 1000.0) * im;

        if (solidAt(vUv) > 0.5) {
            outDye = mix(dyeLegacy, vec4(0.0), uDyeChannels);
            outScalar = mix(scalLegacy, vec4(0.0), uScalarChannels);
            return;
        }

        vec2 disp = backCoord - vUv;
        float cells = ceil(max(abs(disp.x / texelSize.x), abs(disp.y / texelSize.y)) * 2.0);
        float probes = min(cells, 256.0);
        if (cells > 256.0) disp *= 256.0 / cells;
        bool interiorClear = false;
        if (uHasClearanceSdf > 0.5 && cells <= 256.0) {
            vec2 absDisp = abs(disp);
            vec2 marginUv = absDisp + texelSize * 1.5;
            if (vUv.x > marginUv.x && vUv.x < 1.0 - marginUv.x && vUv.y > marginUv.y && vUv.y < 1.0 - marginUv.y) {
                vec2 reachMask = (absDisp + texelSize) * uSolidMaskSize;
                float maxReach = length(reachMask) + 4.0;
                float sdfDist = -texture(uClearanceSdf, vec2(vUv.x, 1.0 - vUv.y)).r;
                interiorClear = sdfDist > maxReach;
            }
        }
        vec2 coord = vUv;
        bool forwardClear = cells <= 256.0;
        bool reachable = true;
        if (interiorClear) {
            coord = vUv + disp;
        } else if (uHasSolidMask > 0.5) {
            reachable = segmentClear(vUv, vUv + disp);
            forwardClear = forwardClear && reachable;
            if (reachable) coord = vUv + disp;
        } else {
            for (int i = 1; i <= 256; i++) {
                if (float(i) > probes) break;
                vec2 candidate = vUv + disp * (float(i) / max(probes, 1.0));
                if (inside(candidate) < 0.5 || solidAt(candidate) > 0.5) { forwardClear = false; break; }
                coord = candidate;
            }
        }
        vec2 st = coord / texelSize - 0.5;
        vec2 base = floor(st);
        vec2 f = fract(st);
        vec2 a = (base + vec2(0.5, 0.5)) * texelSize;
        vec2 b = a + vec2(texelSize.x, 0.0);
        vec2 c = a + vec2(0.0, texelSize.y);
        vec2 d = a + texelSize;
        vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
        vec4 donors = interiorClear ? vec4(1.0) : vec4(
            w.x > 0.0 || uHasSolidMask < 0.5 ? donorWeight(a, coord) : 1.0,
            w.y > 0.0 || uHasSolidMask < 0.5 ? donorWeight(b, coord) : 1.0,
            w.z > 0.0 || uHasSolidMask < 0.5 ? donorWeight(c, coord) : 1.0,
            w.w > 0.0 || uHasSolidMask < 0.5 ? donorWeight(d, coord) : 1.0);
        w *= donors;
        float total = dot(w, vec4(1.0));

        vec4 dyeVal;
        vec4 scalVal;
        if (uCorrection > 0.5) {
            vec2 reverseCoord = vUv - disp;
            vec2 rs = reverseCoord / texelSize - 0.5;
            vec2 rb = floor(rs);
            vec2 rf = fract(rs);
            vec2 ra = (rb + vec2(0.5)) * texelSize;
            vec2 rx = ra + vec2(texelSize.x, 0.0);
            vec2 ry = ra + vec2(0.0, texelSize.y);
            vec2 rd = ra + texelSize;
            bool clear = interiorClear;
            if (!clear) {
                clear = forwardClear && all(greaterThan(donors, vec4(0.5))) && total > 0.99999;
                if (clear) {
                    if (uHasSolidMask > 0.5) {
                        clear = clear && segmentClear(vUv, reverseCoord);
                        if (clear && (1.0 - rf.x) * (1.0 - rf.y) > 0.0) clear = clear && donorWeight(ra, reverseCoord) > 0.5;
                        if (clear && rf.x * (1.0 - rf.y) > 0.0) clear = clear && donorWeight(rx, reverseCoord) > 0.5;
                        if (clear && (1.0 - rf.x) * rf.y > 0.0) clear = clear && donorWeight(ry, reverseCoord) > 0.5;
                        if (clear && rf.x * rf.y > 0.0) clear = clear && donorWeight(rd, reverseCoord) > 0.5;
                    } else {
                        clear = clear && donorWeight(ra, reverseCoord) > 0.5 && donorWeight(rx, reverseCoord) > 0.5 && donorWeight(ry, reverseCoord) > 0.5 && donorWeight(rd, reverseCoord) > 0.5;
                        float traceCells = ceil(max(abs(disp.x / texelSize.x), abs(disp.y / texelSize.y)) * 2.0);
                        for (int j = 1; j <= 256; j++) {
                            if (float(j) > traceCells) break;
                            vec2 probe = vUv - disp * float(j) / max(traceCells, 1.0);
                            if (inside(probe) < 0.5 || solidAt(probe) > 0.5) clear = false;
                        }
                    }
                }
            }
            vec4 dHat = texture(uDyePhiHat, vUv);
            vec4 sHat = texture(uScalarPhiHat, vUv);
            if (clear) {
                vec4 dBar = mix(mix(texture(uDyePhiHat, ra), texture(uDyePhiHat, rx), rf.x), mix(texture(uDyePhiHat, ry), texture(uDyePhiHat, rd), rf.x), rf.y);
                vec4 dCorr = dHat + 0.5 * (texture(uDye, vUv) - dBar);
                vec4 da = texture(uDye, a);
                vec4 db = texture(uDye, b);
                vec4 dc = texture(uDye, c);
                vec4 dd = texture(uDye, d);
                dyeVal = clamp(dCorr, min(min(da, db), min(dc, dd)), max(max(da, db), max(dc, dd)));

                vec4 sBar = mix(mix(texture(uScalarPhiHat, ra), texture(uScalarPhiHat, rx), rf.x), mix(texture(uScalarPhiHat, ry), texture(uScalarPhiHat, rd), rf.x), rf.y);
                vec4 sCorr = sHat + 0.5 * (texture(uScalar, vUv) - sBar);
                vec4 sa = texture(uScalar, a);
                vec4 sb = texture(uScalar, b);
                vec4 sc = texture(uScalar, c);
                vec4 sd = texture(uScalar, d);
                scalVal = clamp(sCorr, min(min(sa, sb), min(sc, sd)), max(max(sa, sb), max(sc, sd)));
            } else {
                dyeVal = dHat;
                scalVal = sHat;
            }
        } else {
            if (reachable && total > 0.000001) {
                dyeVal = (w.x * texture(uDye, a) + w.y * texture(uDye, b) + w.z * texture(uDye, c) + w.w * texture(uDye, d)) / total;
                scalVal = (w.x * texture(uScalar, a) + w.y * texture(uScalar, b) + w.z * texture(uScalar, c) + w.w * texture(uScalar, d)) / total;
            } else {
                dyeVal = texture(uDye, vUv);
                scalVal = texture(uScalar, vUv);
            }
        }
        dyeVal /= vec4(1.0) + dt * uDyeDissipation;
        scalVal /= vec4(1.0) + dt * uScalarDissipation;
        outDye = mix(dyeLegacy, dyeVal, uDyeChannels);
        outScalar = mix(scalLegacy, scalVal, uScalarChannels);
    }
`,ms=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform sampler2D uRhs;
    uniform vec4 uAlpha;
    uniform vec4 uIsothermal;
${Nt}
    void face(vec2 uv, inout vec4 sum, inout vec4 diagonal) {
        float fluid = inside(uv) * (1.0 - solidAt(uv));
        float wall = closedFace(uv);
        sum += fluid * texture2D(uSource, uv);
        diagonal += vec4(fluid) + 2.0 * wall * uIsothermal;
    }
    void main () {
        vec4 rhs = texture2D(uRhs, vUv);
        if (solidAt(vUv) > 0.5) { gl_FragColor = mix(rhs, vec4(0.0), step(vec4(0.0000000001), uAlpha)); return; }
        vec4 sum = vec4(0.0);
        vec4 diagonal = vec4(0.0);
        face(vUv - vec2(texelSize.x,0.0),sum,diagonal);
        face(vUv + vec2(texelSize.x,0.0),sum,diagonal);
        face(vUv + vec2(0.0,texelSize.y),sum,diagonal);
        face(vUv - vec2(0.0,texelSize.y),sum,diagonal);
        gl_FragColor = (rhs + uAlpha * sum) / (vec4(1.0) + uAlpha * diagonal);
    }
`,vs=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform vec4 uChannel;
    void main () {
        gl_FragColor = vec4(dot(texture2D(uSource, vUv), uChannel), 0.0, 0.0, 1.0);
    }
`,gs=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform sampler2D uDiffused;
    uniform vec4 uChannel;
    void main () {
        vec4 source = texture2D(uSource, vUv);
        float value = texture2D(uDiffused, vUv).r;
        gl_FragColor = mix(source, vec4(value), uChannel);
    }
`,ps=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform vec4 uCoolingDt;
    uniform vec4 uTemperatureRatio;
    void main () {
        vec4 rhs = texture2D(uSource,vUv);
        vec4 lo = vec4(0.0);
        vec4 hi = max(rhs,vec4(0.0));
        vec4 inverseR = 1.0 / uTemperatureRatio;
        vec4 ambient4 = inverseR * inverseR * inverseR * inverseR;
        // Bisection is monotone and bounded for arbitrarily stiff nonnegative loss.
        for (int i = 0; i < 28; i++) {
            vec4 mid = 0.5*(lo+hi);
            vec4 t = inverseR + (vec4(1.0)-inverseR)*mid;
            vec4 t2 = t*t;
            vec4 residual = mid + uCoolingDt*(t2*t2-ambient4)/max(vec4(1.0)-ambient4,vec4(0.000001)) - max(rhs,vec4(0.0));
            vec4 positive = step(vec4(0.0),residual);
            hi = mix(hi,mid,positive);
            lo = mix(mid,lo,positive);
        }
        gl_FragColor = mix(rhs,0.5*(lo+hi),step(vec4(0.0000000001),uCoolingDt));
    }
`,ys=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uDye;
    uniform sampler2D uScalar;
    uniform vec3 uChannel;
    uniform float uIntensity;
    uniform float uExcitation;
    uniform float uTemperatureRatio;
    void main () {
        vec4 dye = texture2D(uDye,vUv);
        float theta = max(0.0,dot(texture2D(uScalar,vUv).rgb,uChannel));
        float temperature = (1.0 + (uTemperatureRatio-1.0)*theta)/uTemperatureRatio;
        float excitation = exp(clamp(-uExcitation*(1.0/temperature-1.0),-80.0,11.0));
        gl_FragColor = vec4(min(max(dye.rgb,vec3(0.0))*uIntensity*excitation,vec3(65504.0)),dye.a);
    }
`,Ss=`
    precision highp float;
    precision highp sampler2D;
    uniform float uHeightCeiling;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;
    uniform vec4 dissipationVector;
    uniform float uUseDissipationVector;
    uniform float uMultiplicative;
    uniform sampler2D uStickyMask;
    uniform float uStickyStrength;
${ae}

    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
        vec2 st = uv / tsize - 0.5;

        vec2 iuv = floor(st);
        vec2 fuv = fract(st);

        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }

    void main () {
    #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
    #endif
        float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
        // Inline container/obstruction mask replaces the post-advection
        // applyMask blit (epic 0001 Phase 1a). Identity 1.0 when inactive.
        float im = inlineMaskValue(vUv);
        if (uMultiplicative > 0.5) {
            float scalarDissipation = mix(dissipation, dissipationVector.r, uUseDissipationVector);
            float adjDissipation;
            if (uStickyStrength >= 0.0) {
                // Dye: preserve on mask (dissipation → 1.0)
                adjDissipation = mix(scalarDissipation, 1.0, stickyVal * uStickyStrength);
            } else {
                // Velocity: dampen on mask (dissipation → near-zero)
                adjDissipation = scalarDissipation * max(0.0, 1.0 + stickyVal * uStickyStrength);
            }
            float dtScale = dt * 60.0;
            float factor = dt <= 0.0
                ? 1.0
                : (abs(dtScale - 1.0) < 1e-3 ? adjDissipation : (adjDissipation > 0.0 ? pow(adjDissipation, dtScale) : 0.0));
            gl_FragColor = clamp(factor * result, -1000.0, 1000.0) * im;
        } else {
            vec4 baseDissipation = mix(vec4(dissipation), dissipationVector, uUseDissipationVector);
            vec4 adjDissipation = mix(baseDissipation, vec4(0.0), stickyVal * uStickyStrength);
            vec4 decay = vec4(1.0) + adjDissipation * dt;
            gl_FragColor = clamp(result / decay, -1000.0, 1000.0) * im;
        }
        if (uHeightCeiling > 0.0) gl_FragColor.a = clamp(gl_FragColor.a, 0.0, uHeightCeiling);
    }
`,Ts=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uPhiHat;
    uniform vec2 texelSize;
    uniform float dt;
    uniform float dissipation;
    uniform vec4 dissipationVector;
    uniform float uUseDissipationVector;
    uniform float uMultiplicative;
    uniform sampler2D uStickyMask;
    uniform float uStickyStrength;
    uniform vec4 uOpenEdges;
    uniform sampler2D uSolidClearance;
    uniform float uHasSolidClearance;
${ae}

    // uPhiHat (velocitySource) is a NEAREST-filtered scratch FBO, so the reverse
    // back-trace sample is bilinearly reconstructed by hand. uVelocity is LINEAR,
    // so its off-grid samples use hardware bilinear directly.
    vec2 bilerpPhiHat (vec2 uv) {
        vec2 st = uv / texelSize - 0.5;
        vec2 iuv = floor(st);
        vec2 fuv = fract(st);
        vec2 a = texture2D(uPhiHat, (iuv + vec2(0.5, 0.5)) * texelSize).xy;
        vec2 b = texture2D(uPhiHat, (iuv + vec2(1.5, 0.5)) * texelSize).xy;
        vec2 c = texture2D(uPhiHat, (iuv + vec2(0.5, 1.5)) * texelSize).xy;
        vec2 d = texture2D(uPhiHat, (iuv + vec2(1.5, 1.5)) * texelSize).xy;
        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }

    void main () {
        // phi^n at this cell and the symmetric forward/reverse departure offset.
        vec2 phiN = texture2D(uVelocity, vUv).xy;
        vec2 disp = dt * phiN * texelSize;
        vec2 coordFwd = vUv - disp;

        // phi_hat = forward SL advection (pass A); phi_bar = reverse advection of
        // phi_hat. The correction cancels the leading SL diffusion error.
        vec2 phiHat = texture2D(uPhiHat, vUv).xy;
        vec2 phiBar = bilerpPhiHat(vUv + disp);
        vec2 corrected = phiHat + 0.5 * (phiN - phiBar);

        // Selle 2008 limiter: clamp the correction to the value range of the four
        // phi^n texels of the bilinear stencil around the departure point. Sampling
        // at texel centers returns exact texels even under LINEAR filtering.
        vec2 st = coordFwd / texelSize - 0.5;
        vec2 iuv = floor(st);
        vec2 s00 = texture2D(uVelocity, (iuv + vec2(0.5, 0.5)) * texelSize).xy;
        vec2 s10 = texture2D(uVelocity, (iuv + vec2(1.5, 0.5)) * texelSize).xy;
        vec2 s01 = texture2D(uVelocity, (iuv + vec2(0.5, 1.5)) * texelSize).xy;
        vec2 s11 = texture2D(uVelocity, (iuv + vec2(1.5, 1.5)) * texelSize).xy;
        vec2 lo = min(min(s00, s10), min(s01, s11));
        vec2 hi = max(max(s00, s10), max(s01, s11));
        corrected = clamp(corrected, lo, hi);

        // One conservative clearance lookup proves that the Chebyshev ball
        // containing both departure segments and both 2x2 stencils is fluid.
        // The +1 covers the limiter's otherwise-unused neighbor at zero or an
        // exact-integer displacement. Long traces simply request more clearance.
        float im = inlineMaskValue(vUv);
        float traceRadius = ceil(max(abs(dt * phiN.x), abs(dt * phiN.y))) + 1.0;
        bool nearSolid = im < 0.5;
        if (uHasSolidClearance > 0.5) {
            float solidClearance = floor(texture2D(uSolidClearance, vUv).r * 255.0 + 0.5);
            nearSolid = nearSolid || solidClearance <= traceRadius;
        }
        bool nearOpenEdge =
            (uOpenEdges.x > 0.5 && vUv.x <= traceRadius * texelSize.x) ||
            (uOpenEdges.y > 0.5 && vUv.x >= 1.0 - traceRadius * texelSize.x) ||
            (uOpenEdges.z > 0.5 && vUv.y >= 1.0 - traceRadius * texelSize.y) ||
            (uOpenEdges.w > 0.5 && vUv.y <= traceRadius * texelSize.y);
        if (nearSolid || nearOpenEdge) {
            corrected = phiHat;
        }

        // Identical dissipation / sticky / inline-mask compositing to the velocity
        // branch of advectionShader, so MacCormack-on vs SL stays apples-to-apples.
        vec4 result = vec4(corrected, 0.0, 0.0);
        float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
        if (uMultiplicative > 0.5) {
            float scalarDissipation = mix(dissipation, dissipationVector.r, uUseDissipationVector);
            float adjDissipation;
            if (uStickyStrength >= 0.0) {
                adjDissipation = mix(scalarDissipation, 1.0, stickyVal * uStickyStrength);
            } else {
                adjDissipation = scalarDissipation * max(0.0, 1.0 + stickyVal * uStickyStrength);
            }
            float dtScale = dt * 60.0;
            float factor = dt <= 0.0
                ? 1.0
                : (abs(dtScale - 1.0) < 1e-3 ? adjDissipation : (adjDissipation > 0.0 ? pow(adjDissipation, dtScale) : 0.0));
            gl_FragColor = clamp(factor * result, -1000.0, 1000.0) * im;
        } else {
            vec4 baseDissipation = mix(vec4(dissipation), dissipationVector, uUseDissipationVector);
            vec4 adjDissipation = mix(baseDissipation, vec4(0.0), stickyVal * uStickyStrength);
            vec4 decay = vec4(1.0) + adjDissipation * dt;
            gl_FragColor = clamp(result / decay, -1000.0, 1000.0) * im;
        }
    }
`,xs=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    uniform vec4 uOpenEdges;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;

    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;

        vec2 C = texture2D(uVelocity, vUv).xy;
        if (uOpenEdges.x < 0.5) {
            if (vL.x < 0.0) { L = -C.x; }
        }
        if (uOpenEdges.y < 0.5) {
            if (vR.x > 1.0) { R = -C.x; }
        }
        if (uOpenEdges.z < 0.5) {
            if (vT.y > 1.0) { T = -C.y; }
        }
        if (uOpenEdges.w < 0.5) {
            if (vB.y < 0.0) { B = -C.y; }
        }

        if (uHasSolidMask >= 0.5) {
            if (solidAt(vUv) > 0.5) {
                gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                return;
            }
            vec4 nb = texture2D(uSolidNeighbors, vUv);
            if (nb.x > 0.5) { L = -C.x; }
            if (nb.y > 0.5) { R = -C.x; }
            if (nb.z > 0.5) { T = -C.y; }
            if (nb.w > 0.5) { B = -C.y; }
        }

        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
`,Rs=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;

    void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
`,Es=.02,bs=.08,Cs=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float uHasSolidMask;
    uniform float curl;
    uniform float dt;
    uniform float uAdaptiveMix;
    uniform float uVorticityScale;
    uniform sampler2D uSolidNeighbors;

    void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        float attenuation = 1.0;
        if (uHasSolidMask >= 0.5) {
            vec4 nb = texture2D(uSolidNeighbors, vUv);
            attenuation = clamp(1.0 - max(max(nb.x, nb.y), max(nb.z, nb.w)), 0.0, 1.0);
        }

        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        float omega = abs(C) * 2.0 * uVorticityScale;
        float adaptiveWeight = smoothstep(${Es}, ${bs}, omega);
        float confinement = mix(curl * C, curl * C * adaptiveWeight, clamp(uAdaptiveMix, 0.0, 1.0));
        force *= confinement * attenuation;
        force.y *= -1.0;

        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
	    }
	`,As=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;
    uniform float uAlpha;
    uniform float uNoSlip;
    uniform vec4 uOpenEdges;
${ae}
    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    vec2 neighborVelocity(vec2 uv, float neighborSolid, vec2 center) {
        if (neighborSolid > 0.5) return center;
        return texture2D(uVelocity, uv).xy;
    }

    void main () {
        float im = inlineMaskValue(vUv);
        vec4 nb = vec4(0.0);
        if (uHasSolidMask >= 0.5) {
            if (solidAt(vUv) > 0.5) {
                gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0) * im;
                return;
            }
            nb = texture2D(uSolidNeighbors, vUv);
        }
        vec2 C = texture2D(uVelocity, vUv).xy;
        vec2 source = texture2D(uSource, vUv).xy;
        if (uNoSlip > 0.5) {
            vec4 wall = nb;
            vec4 outside = vec4(vL.x < 0.0 ? 1.0 : 0.0, vR.x > 1.0 ? 1.0 : 0.0, vT.y > 1.0 ? 1.0 : 0.0, vB.y < 0.0 ? 1.0 : 0.0);
            wall = max(wall * (vec4(1.0) - outside), outside * (vec4(1.0) - uOpenEdges));
            vec4 fluid = (vec4(1.0) - outside) * (vec4(1.0) - nb);
            vec2 sum = fluid.x * texture2D(uVelocity,vL).xy + fluid.y * texture2D(uVelocity,vR).xy + fluid.z * texture2D(uVelocity,vT).xy + fluid.w * texture2D(uVelocity,vB).xy;
            float diagonal = dot(fluid + 2.0 * wall, vec4(1.0));
            vec2 velocity = (source + uAlpha * sum) / (1.0 + uAlpha * diagonal);
            gl_FragColor = vec4(clamp(velocity,-1000.0,1000.0),0.0,1.0) * im;
            return;
        }
        vec2 L = neighborVelocity(vL, nb.x, C);
        vec2 R = neighborVelocity(vR, nb.y, C);
        vec2 T = neighborVelocity(vT, nb.z, C);
        vec2 B = neighborVelocity(vB, nb.w, C);
        vec2 velocity = (source + uAlpha * (L + R + T + B)) / (1.0 + 4.0 * uAlpha);
        gl_FragColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0) * im;
    }
`,Ds=`
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform vec2 texelSize;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;
    uniform float uAlpha;
    uniform vec4 uOpenEdges;
${ae}
    float solidAt(vec2 uv) {
        return uHasSolidMask < 0.5 ? 0.0 : texture2D(uSolidMask, vec2(clamp(uv.x,0.0,1.0),1.0-clamp(uv.y,0.0,1.0))).r;
    }
    vec2 center(vec2 uv) { return clamp(uv,0.5*texelSize,vec2(1.0)-0.5*texelSize); }
    vec4 neighbors(vec2 uv) {
        return uHasSolidMask < 0.5 ? vec4(0.0) : texture2D(uSolidNeighbors,uv);
    }
    void faces(vec2 uv, out vec4 fluid, out vec4 wall) {
        vec4 nb = neighbors(uv);
        vec4 outside = vec4(uv.x-texelSize.x<0.0?1.0:0.0,uv.x+texelSize.x>1.0?1.0:0.0,uv.y+texelSize.y>1.0?1.0:0.0,uv.y-texelSize.y<0.0?1.0:0.0);
        wall = max(nb*(vec4(1.0)-outside),outside*(vec4(1.0)-uOpenEdges));
        fluid = (vec4(1.0)-outside)*(vec4(1.0)-nb);
    }
    vec2 inner(vec2 uv) {
        uv = center(uv);
        if (solidAt(uv)>0.5) return vec2(0.0);
        vec4 fluid,wall; faces(uv,fluid,wall);
        vec2 sum = fluid.x*texture2D(uVelocity,uv-vec2(texelSize.x,0.0)).xy + fluid.y*texture2D(uVelocity,uv+vec2(texelSize.x,0.0)).xy + fluid.z*texture2D(uVelocity,uv+vec2(0.0,texelSize.y)).xy + fluid.w*texture2D(uVelocity,uv-vec2(0.0,texelSize.y)).xy;
        return clamp((texture2D(uSource,uv).xy+uAlpha*sum)/(1.0+uAlpha*dot(fluid+2.0*wall,vec4(1.0))),-1000.0,1000.0);
    }
    void main () {
        float im = inlineMaskValue(vUv);
        if (solidAt(vUv)>0.5) { gl_FragColor=vec4(0.0,0.0,0.0,1.0) * im; return; }
        vec4 fluid,wall; faces(vUv,fluid,wall);
        vec2 sum = fluid.x*inner(vUv-vec2(texelSize.x,0.0)) + fluid.y*inner(vUv+vec2(texelSize.x,0.0)) + fluid.z*inner(vUv+vec2(0.0,texelSize.y)) + fluid.w*inner(vUv-vec2(0.0,texelSize.y));
        vec2 velocity = (texture2D(uSource,vUv).xy+uAlpha*sum)/(1.0+uAlpha*dot(fluid+2.0*wall,vec4(1.0)));
        gl_FragColor=vec4(clamp(velocity,-1000.0,1000.0),0.0,1.0) * im;
    }
`,Ms=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSolidMask;
    uniform vec2 texelSize;
    uniform float uHasSolidMask;
    uniform float uWallFriction;
    uniform float uWallFrictionWidth;
    uniform float dt;

    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    void main () {
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        if (uHasSolidMask < 0.5 || uWallFriction <= 0.0) {
            gl_FragColor = vec4(velocity, 0.0, 1.0);
            return;
        }
        float center = solidAt(vUv);
        if (center > 0.5) {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
            return;
        }

        float width = clamp(uWallFrictionWidth, 1.0, 2.0);
        vec2 dx = vec2(texelSize.x, 0.0);
        vec2 dy = vec2(0.0, texelSize.y);
        float edge = 0.0;
        edge = max(edge, solidAt(vUv + dx));
        edge = max(edge, solidAt(vUv - dx));
        edge = max(edge, solidAt(vUv + dy));
        edge = max(edge, solidAt(vUv - dy));
        if (width > 1.5) {
            edge = max(edge, 0.65 * solidAt(vUv + dx * 2.0));
            edge = max(edge, 0.65 * solidAt(vUv - dx * 2.0));
            edge = max(edge, 0.65 * solidAt(vUv + dy * 2.0));
            edge = max(edge, 0.65 * solidAt(vUv - dy * 2.0));
        }

        float baseDamping = clamp(1.0 - uWallFriction * edge, 0.0, 1.0);
        float dtScale = dt * 60.0;
        float damping = dt <= 0.0
            ? 1.0
            : (abs(dtScale - 1.0) < 1e-3 ? baseDamping : (baseDamping > 0.0 ? pow(baseDamping, dtScale) : 0.0));
        gl_FragColor = vec4(velocity * damping, 0.0, 1.0);
    }
`,Ps=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    uniform float uPressureScale;
    uniform sampler2D uStickyMask;
    uniform float uStickyPressure;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;

    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        if (uHasSolidMask >= 0.5) {
            if (solidAt(vUv) > 0.5) {
                gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                return;
            }
            float C = texture2D(uPressure, vUv).x;
            vec4 nb = texture2D(uSolidNeighbors, vUv);
            if (nb.x > 0.5) { L = C; }
            if (nb.y > 0.5) { R = C; }
            if (nb.z > 0.5) { T = C; }
            if (nb.w > 0.5) { B = C; }
        }
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = ((L + R + B + T) * uPressureScale - divergence) * 0.25;
        float stickyVal = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
        pressure += stickyVal * uStickyPressure;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
`,Is=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform highp vec2 texelSize;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    uniform float uScaleInner;
    uniform sampler2D uStickyMask;
    uniform float uStickyPressure;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;

    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    vec2 clampToTexelCenter(vec2 uv) {
        return clamp(uv, 0.5 * texelSize, vec2(1.0) - 0.5 * texelSize);
    }

    float innerIterate(vec2 uv) {
        float L = texture2D(uPressure, uv - vec2(texelSize.x, 0.0)).x;
        float R = texture2D(uPressure, uv + vec2(texelSize.x, 0.0)).x;
        float T = texture2D(uPressure, uv + vec2(0.0, texelSize.y)).x;
        float B = texture2D(uPressure, uv - vec2(0.0, texelSize.y)).x;
        if (uHasSolidMask >= 0.5) {
            if (solidAt(uv) > 0.5) return 0.0;
            float C = texture2D(uPressure, uv).x;
            vec4 nb = texture2D(uSolidNeighbors, uv);
            if (nb.x > 0.5) { L = C; }
            if (nb.y > 0.5) { R = C; }
            if (nb.z > 0.5) { T = C; }
            if (nb.w > 0.5) { B = C; }
        }
        float divergence = texture2D(uDivergence, uv).x;
        float p = ((L + R + B + T) * uScaleInner - divergence) * 0.25;
        p += texture2D(uStickyMask, vec2(uv.x, 1.0 - uv.y)).r * uStickyPressure;
        return p;
    }

    void main () {
        float L = innerIterate(clampToTexelCenter(vUv - vec2(texelSize.x, 0.0)));
        float R = innerIterate(clampToTexelCenter(vUv + vec2(texelSize.x, 0.0)));
        float T = innerIterate(clampToTexelCenter(vUv + vec2(0.0, texelSize.y)));
        float B = innerIterate(clampToTexelCenter(vUv - vec2(0.0, texelSize.y)));
        if (uHasSolidMask >= 0.5) {
            if (solidAt(vUv) > 0.5) {
                gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                return;
            }
            float C = innerIterate(vUv);
            vec4 nb = texture2D(uSolidNeighbors, vUv);
            if (nb.x > 0.5) { L = C; }
            if (nb.y > 0.5) { R = C; }
            if (nb.z > 0.5) { T = C; }
            if (nb.w > 0.5) { B = C; }
        }
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        pressure += texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r * uStickyPressure;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
`,Os=`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    uniform sampler2D uSolidMask;
    uniform sampler2D uSolidNeighbors;
    uniform float uHasSolidMask;
${ae}
    float solidAt(vec2 uv) {
        if (uHasSolidMask < 0.5) return 0.0;
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r;
    }

    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        float im = inlineMaskValue(vUv);
        if (uHasSolidMask >= 0.5) {
            if (solidAt(vUv) > 0.5) {
                gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0) * im;
                return;
            }
            float C = texture2D(uPressure, vUv).x;
            vec4 nb = texture2D(uSolidNeighbors, vUv);
            if (nb.x > 0.5) { L = C; }
            if (nb.y > 0.5) { R = C; }
            if (nb.z > 0.5) { T = C; }
            if (nb.w > 0.5) { B = C; }
        }
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0) * im;
    }
`,_s=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform int uShapeType;
    uniform float uCx;
    uniform float uCy;
    uniform float uRadius;
    uniform float uAspect;
    uniform float uHalfW;
    uniform float uHalfH;
    uniform float uInnerCornerRadius;
    uniform float uInnerRadius;
    uniform float uOuterHalfW;
    uniform float uOuterHalfH;
    uniform float uOuterCornerRadius;
    uniform sampler2D uMaskTexture;
    uniform sampler2D uObstructionMask;
    uniform float uHasObstruction;

    void main () {
        vec4 val = texture2D(uTarget, vUv);
        // Default mask 1.0; uShapeType with no matching branch (e.g. -1, used
        // when obstructions exist but there is no container) leaves it at 1.0.
        float mask = 1.0;

        if (uShapeType == 0) {
            // Circle: keep inside, zero outside
            vec2 p = vec2((vUv.x - uCx) * uAspect, vUv.y - uCy);
            float d = length(p);
            mask = 1.0 - smoothstep(uRadius - 0.005, uRadius + 0.005, d);
        } else if (uShapeType == 1) {
            // Frame: intersection of outside-inner and inside-outer
            float icr = uInnerCornerRadius;
            float innerMask;
            if (icr > 0.0) {
                vec2 ip = vec2((vUv.x - uCx) * uAspect, vUv.y - uCy);
                vec2 id = abs(ip) - vec2(uHalfW * uAspect, uHalfH) + icr;
                float iDist = length(max(id, 0.0)) + min(max(id.x, id.y), 0.0) - icr;
                innerMask = smoothstep(-0.005, 0.005, iDist);
            } else {
                float dx = abs(vUv.x - uCx) - uHalfW;
                float dy = abs(vUv.y - uCy) - uHalfH;
                innerMask = smoothstep(-0.005, 0.005, max(dx, dy));
            }
            float ocr = uOuterCornerRadius;
            float outerMask;
            if (ocr > 0.0) {
                vec2 op = vec2((vUv.x - uCx) * uAspect, vUv.y - uCy);
                vec2 od = abs(op) - vec2(uOuterHalfW * uAspect, uOuterHalfH) + ocr;
                float oDist = length(max(od, 0.0)) + min(max(od.x, od.y), 0.0) - ocr;
                outerMask = 1.0 - smoothstep(-0.005, 0.005, oDist);
            } else {
                float odx = abs(vUv.x - uCx) - uOuterHalfW;
                float ody = abs(vUv.y - uCy) - uOuterHalfH;
                outerMask = 1.0 - smoothstep(-0.005, 0.005, max(odx, ody));
            }
            mask = innerMask * outerMask;
        } else if (uShapeType == 2) {
            // Rounded rect: keep inside, zero outside
            vec2 rp = vec2((vUv.x - uCx) * uAspect, vUv.y - uCy);
            vec2 rd = abs(rp) - vec2(uHalfW * uAspect, uHalfH) + uInnerCornerRadius;
            float rdDist = length(max(rd, 0.0)) + min(max(rd.x, rd.y), 0.0) - uInnerCornerRadius;
            mask = 1.0 - smoothstep(-0.005, 0.005, rdDist);
        } else if (uShapeType == 3) {
            // Annulus: 1 in the ring, 0 inside inner / outside outer
            vec2 p = vec2((vUv.x - uCx) * uAspect, vUv.y - uCy);
            float d = length(p);
            float sdf = max(d - uRadius, uInnerRadius - d);
            mask = 1.0 - smoothstep(-0.005, 0.005, sdf);
        } else if (uShapeType == 4) {
            // SVG path: sample pre-rasterized mask texture
            mask = texture2D(uMaskTexture, vec2(vUv.x, 1.0 - vUv.y)).r;
        }

        // Interior obstructions subtract from the allowed region regardless of
        // container shape (orthogonal): allowed = container * (1 - obstruction).
        if (uHasObstruction > 0.5) {
            float obstruct = texture2D(uObstructionMask, vec2(vUv.x, 1.0 - vUv.y)).r;
            mask *= (obstruct > 0.5 ? 0.0 : 1.0);
        }

        gl_FragColor = val * mask;
    }
`,Fs=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uMaskTexture;

    void main () {
        float solid = texture2D(uMaskTexture, vUv).r < 0.5 ? 1.0 : 0.0;
        gl_FragColor = vec4(solid, 0.0, 0.0, 1.0);
    }
`,ws=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uSolidMask;
    uniform vec2 texelSize;

    float sampleSolid(vec2 uv) {
        return texture2D(uSolidMask, vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0))).r > 0.5 ? 1.0 : 0.0;
    }

    void main () {
        float L = sampleSolid(vUv - vec2(texelSize.x, 0.0));
        float R = sampleSolid(vUv + vec2(texelSize.x, 0.0));
        float T = sampleSolid(vUv + vec2(0.0, texelSize.y));
        float B = sampleSolid(vUv - vec2(0.0, texelSize.y));
        gl_FragColor = vec4(L, R, T, B);
    }
`,ks=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform vec2 uTexel;

    void main () {
        float c = texture2D(uSource, vUv).r;
        float l = texture2D(uSource, vUv - vec2(uTexel.x, 0.0)).r;
        float r = texture2D(uSource, vUv + vec2(uTexel.x, 0.0)).r;
        float b = texture2D(uSource, vUv - vec2(0.0, uTexel.y)).r;
        float t = texture2D(uSource, vUv + vec2(0.0, uTexel.y)).r;
        bool inside = c >= 0.5;
        bool edge = (l >= 0.5) != inside || (r >= 0.5) != inside ||
                    (b >= 0.5) != inside || (t >= 0.5) != inside;
        if (!edge) {
            gl_FragColor = vec4(1.0e4, 1.0e4, 0.0, 1.0);
            return;
        }
        // Steeper one-sided difference = the side the crossing lies on, so a
        // hard 0/1 step lands on the half-texel edge (mirror: seedOffset()).
        float gx = abs(r - c) > abs(c - l) ? r - c : c - l;
        float gy = abs(t - c) > abs(c - b) ? t - c : c - b;
        float g2 = gx * gx + gy * gy;
        vec2 o = g2 < 1.0e-6 ? vec2(0.0) : -(c - 0.5) * vec2(gx, gy) / g2;
        float len = length(o);
        if (len > 1.0) o /= len;
        gl_FragColor = vec4(o, 0.0, 1.0);
    }
`,Ls=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uSeeds;
    uniform vec2 uTexel;
    uniform float uStep;

    void main () {
        vec2 best = vec2(1.0e4);
        float bestD = 1.0e9;
        for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
                vec2 o = vec2(float(i), float(j)) * uStep;
                vec2 uv = vUv + o * uTexel;
                if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
                vec2 s = texture2D(uSeeds, uv).xy;
                if (abs(s.x) > 5000.0) continue;
                vec2 cand = s + o;
                float d = dot(cand, cand);
                if (d < bestD) {
                    bestD = d;
                    best = cand;
                }
            }
        }
        gl_FragColor = vec4(best, 0.0, 1.0);
    }
`,Ns=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uSeeds;
    uniform sampler2D uSource;

    void main () {
        vec2 s = texture2D(uSeeds, vUv).xy;
        // No seed anywhere (empty or full mask): clamp to a large finite value.
        float d = abs(s.x) > 5000.0 ? 1.0e4 : length(s);
        gl_FragColor = vec4(texture2D(uSource, vUv).r >= 0.5 ? -d : d, 0.0, 0.0, 1.0);
    }
`,Us=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform float uSeed;
    uniform float uFieldAspect;
    uniform int uOutputKind;
    uniform int uFillMode;
    uniform float uIntensity;
    uniform float uScale;
    uniform float uContrast;
    uniform float uSwirl;
    uniform vec3 uHotColor;
    uniform vec3 uPalette[6];
    uniform int uPaletteCount;
${ae}

    float fillHash(vec2 p, float s) {
        return fract(sin(dot(p, vec2(127.1, 311.7)) + s * 74.7) * 43758.5453123);
    }

    float fillNoise(vec2 p, float s) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        float a = fillHash(i, s);
        float b = fillHash(i + vec2(1.0, 0.0), s);
        float c = fillHash(i + vec2(0.0, 1.0), s);
        float d = fillHash(i + vec2(1.0, 1.0), s);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fillFbm(vec2 p, float s) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
            v += a * fillNoise(p, s + float(i) * 19.31);
            p = rot * p * 2.02 + vec2(13.7, 7.3);
            a *= 0.5;
        }
        return v;
    }

    float streamPsi(vec2 p, float s) {
        vec2 q = vec2(fillFbm(p, s), fillFbm(p + vec2(5.2, 1.3), s + 31.7));
        return fillFbm(p + 1.25 * q, s + 67.1);
    }

    vec3 sampleFillPalette(float t) {
        float clamped = clamp(t, 0.0, 1.0);
        int maxSeg = uPaletteCount - 1;
        if (maxSeg <= 0) return uPalette[0];
        float scaled = clamped * float(maxSeg);
        int idx = int(floor(scaled));
        if (idx >= maxSeg) idx = maxSeg - 1;
        float frac = clamp(scaled - float(idx), 0.0, 1.0);
        vec3 c0 = uPalette[0];
        vec3 c1 = uPalette[1];
        for (int i = 0; i < 5; i++) {
            if (i == idx) {
                c0 = uPalette[i];
                c1 = uPalette[i + 1];
            }
        }
        return mix(c0, c1, frac);
    }

    void main () {
        float im = inlineMaskValue(vUv);
        vec2 p = vec2((vUv.x - 0.5) * uFieldAspect + 0.5, vUv.y) * max(uScale, 0.1);
        float s = mod(uSeed, 4096.0);

        if (uOutputKind == 1) {
            float eps = 0.015;
            float dPsiDy = (streamPsi(p + vec2(0.0, eps), s) - streamPsi(p - vec2(0.0, eps), s)) / (2.0 * eps);
            float dPsiDx = (streamPsi(p + vec2(eps, 0.0), s) - streamPsi(p - vec2(eps, 0.0), s)) / (2.0 * eps);
            vec2 vel = vec2(dPsiDy, -dPsiDx) * uSwirl * im;
            gl_FragColor = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0);
            return;
        }

        vec2 q = vec2(fillFbm(p, s), fillFbm(p + vec2(5.2, 1.3), s + 31.7));
        float f1 = fillFbm(p + 1.25 * q, s + 67.1);
        float f2 = fillFbm(p * 1.65 + 1.9 * q, s + 113.9);
        float fold = clamp(0.62 * f1 + 0.38 * f2, 0.0, 1.0);
        float contrast = clamp(uContrast, 0.0, 1.0);
        float amp = mix(1.0 - 0.52 * contrast, 1.0 + 0.52 * contrast, fold);

        vec3 rgb;
        if (uFillMode == 1) {
            float energy = max(0.02, uIntensity * amp);
            rgb = vec3(energy);
        } else {
            vec3 pal = sampleFillPalette(clamp(0.72 * f1 + 0.28 * f2, 0.0, 1.0));
            // Subtle hot-color lift gives dark channels finite HDR headroom so high
            // intensity reads homogeneously white/hot under AgX without washing out once cooled.
            vec3 tinted = mix(pal, uHotColor, 0.14);
            rgb = max(vec3(0.0), tinted * uIntensity * amp);
        }
        float h = clamp(${ie} * (0.28 + 0.44 * fold), 0.0, ${ie});
        gl_FragColor = vec4(rgb * im, h * im);
    }
`,Bs=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform sampler2D uPhiHat;
    uniform vec2 texelSize;
    uniform vec2 uDyeTexelSize;
    uniform float dt;
    uniform float dissipation;
    uniform float uCorrection;
    uniform float uHeightCeiling;
    uniform float uMultiplicative;
    uniform sampler2D uStickyMask;
    uniform float uStickyStrength;
${ae}

    void main () {
        float im = inlineMaskValue(vUv);
        vec2 vel = texture2D(uVelocity, vUv).xy;
        vec2 disp = dt * vel * texelSize;
        vec2 coordFwd = vUv - disp;

        if (uCorrection < 0.5) {
            vec4 fwd = texture2D(uSource, coordFwd);
            gl_FragColor = fwd;
            return;
        }

        vec4 phiHat = texture2D(uPhiHat, vUv);
        vec2 coordRev = vUv + disp;
        vec4 phiN = texture2D(uSource, vUv);
        vec4 phiBar = texture2D(uPhiHat, coordRev);
        vec4 result = phiHat + 0.5 * (phiN - phiBar);

        // Selle 2008 2x2 donor limiter keeps filaments sharp with zero ringing or negative dye.
        vec2 st = coordFwd / uDyeTexelSize - 0.5;
        vec2 iuv = floor(st);
        vec4 s00 = texture2D(uSource, (iuv + vec2(0.5, 0.5)) * uDyeTexelSize);
        vec4 s10 = texture2D(uSource, (iuv + vec2(1.5, 0.5)) * uDyeTexelSize);
        vec4 s01 = texture2D(uSource, (iuv + vec2(0.5, 1.5)) * uDyeTexelSize);
        vec4 s11 = texture2D(uSource, (iuv + vec2(1.5, 1.5)) * uDyeTexelSize);
        vec4 lo = min(min(s00, s10), min(s01, s11));
        vec4 hi = max(max(s00, s10), max(s01, s11));
        result = clamp(result, lo, hi);

        if (im < 0.5 || inlineMaskValue(coordFwd) < 0.5 || inlineMaskValue(coordRev) < 0.5) {
            result = phiHat;
        }

        float m = texture2D(uStickyMask, vec2(vUv.x, 1.0 - vUv.y)).r;
        float dt60 = dt * 60.0;
        if (uMultiplicative > 0.5) {
            float effectiveDisp = mix(dissipation, 1.0, m * uStickyStrength);
            float baseMul = clamp(effectiveDisp, 0.0, 1.0);
            float mul = abs(dt60 - 1.0) < 0.001 ? baseMul : pow(baseMul, dt60);
            result *= mul;
        } else {
            float effectiveDisp = dissipation * (1.0 - m * uStickyStrength);
            float decay = 1.0 + effectiveDisp * dt;
            result /= decay;
        }
        if (uHeightCeiling > 0.0) {
            result.a = min(result.a, uHeightCeiling);
        }
        gl_FragColor = result * im;
    }
`,Hs=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform float dt;
    uniform float uTime;
    uniform float uDriftStrength;
    uniform float uSeed;
    uniform float uFieldAspect;
${ae}

    void main () {
        float im = inlineMaskValue(vUv);
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        vec2 p = vec2((vUv.x - 0.5) * uFieldAspect, vUv.y - 0.5) * 3.14159265;
        float ph = mod(uSeed, 628.3185) * 0.13;
        float t = uTime * 0.24;

        // Analytic curl of a smooth 4-wave streamfunction: (dPsi/dy, -dPsi/dx), div = 0.
        vec2 k1 = vec2(1.15, 0.85);
        vec2 k2 = vec2(-0.92, 1.38);
        vec2 k3 = vec2(1.78, -1.24);
        vec2 k4 = vec2(-1.52, -1.66);

        float g1 = cos(dot(k1, p) + t * 0.9 + ph);
        float g2 = cos(dot(k2, p) - t * 0.7 + ph * 1.7);
        float g3 = cos(dot(k3, p) + t * 1.3 + ph * 2.3) * 0.55;
        float g4 = cos(dot(k4, p) - t * 1.1 + ph * 3.1) * 0.45;

        vec2 grad = k1 * g1 + k2 * g2 + k3 * g3 + k4 * g4;
        vec2 curlForce = vec2(grad.y, -grad.x) * 0.55;

        velocity += curlForce * uDriftStrength * dt;

        // Soft speed ceiling prevents runaway kinetic energy when cursor pumps a low-damping field.
        float speed = length(velocity);
        float softCap = max(140.0, uDriftStrength * 8.0);
        if (speed > softCap) {
            float damped = softCap + (speed - softCap) * exp(-2.5 * dt);
            velocity *= damped / speed;
        }
        velocity *= im;
        gl_FragColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
    }
`,Vs=12.92*(130/(8*Math.PI))*.02001/Te;function Gs(r){return r.SUNRAYS?Math.max(1,.7*(1+Math.max(0,r.SUNRAYS_WEIGHT)*(1-.95**16)/.05)):1}function zs(r){return r.REFRACTION>0&&(r.DISTORTION||r.GLASS&&r.CONTAINER_SHAPE&&!r.REVEAL)||r.SHADING&&!r.DISTORTION&&!r.REVEAL&&(r.GLASS&&r.CONTAINER_SHAPE||r.TONE_MAPPING!=="none"||r.MIN_CONTRAST>1)?-1:r.SPECULAR<=0?0:r.REVEAL||!r.DISTORTION&&r.GLASS&&r.CONTAINER_SHAPE||r.TONE_MAPPING!=="none"||r.BLOOM||r.SUNRAYS||r.MIN_CONTRAST>1?-1:r.SPECULAR*Vs}const si=.5/255,qe=30,Ws=3,Xs=.5;function Ys(r,e){if(r.AUTO_SPLAT_RATE>0||(r.AMBIENT_DRIFT??0)>0||Fi(r.FLOW))return!0;const t=r.FLOW?.prescribed;if(t&&(t.velocity||Object.values(t.scalars??{}).some(s=>s!==void 0))||r.INITIAL_DENSITY_DISSIPATION_DURATION>0&&e<r.INITIAL_DENSITY_DISSIPATION_DURATION)return!0;const i=r.INITIAL_BACK_COLOR?r.INITIAL_BACK_COLOR_DURATION??0:0;return i>0&&e<i}function Ks(r,e,t){if(![r,e,t].every(Number.isFinite)||r<0||e<0||t<0)return!1;if(e<si)return!0;const i=e*(1-1/(1+t/60));return r<Xs&&i<si}function qs(r,e,t){return r.FLOW===null&&r.AUTO_SPLAT_RATE===0&&(r.AMBIENT_DRIFT??0)===0&&r.CONTAINER_SHAPE===null&&r.OBSTRUCTIONS===null&&r.STICKY_MASK===null&&!r.REVEAL&&!r.STICKY&&r.DENSITY_DISSIPATION===0&&r.PRESSURE===0&&r.CURL===0&&r.VISCOSITY===0&&r.WALL_FRICTION===0&&Number.isFinite(r.VELOCITY_DISSIPATION)&&r.VELOCITY_DISSIPATION>=0&&Number.isFinite(e)&&e>=0&&Number.isFinite(r.INITIAL_DENSITY_DISSIPATION_DURATION)&&r.INITIAL_DENSITY_DISSIPATION_DURATION>=0&&e>=r.INITIAL_DENSITY_DISSIPATION_DURATION&&(!r.INITIAL_BACK_COLOR||e>=(r.INITIAL_BACK_COLOR_DURATION??0))&&t.length===4&&t.every(i=>Number.isInteger(i)&&i>0&&Number.isInteger(Math.log2(i)))}function js(r,e=!1,t=!1){return r.length!==8||r[3]!==255||r[7]!==255||![r[0],r[1],r[2],r[4],r[5],r[6]].every(i=>i===0||i===255)||r[1]!==0?!1:t?r[2]===0&&r[5]===0:e?r[6]===0:r[4]===0||r[0]===0&&r[5]===0}const Js=64,Rt=3;function Qs(r,e,t,i){if(!Number.isFinite(i)||i<=0||e<=0||t<=0)return;const s=Math.min(Js,i),o=Math.max(1,Math.ceil(s/2)),a=Math.max(1,Math.round(s)),n=Math.min(Rt,o);let l=a;if(o>Rt){const h=o*a*(a+1)/Rt;l=Math.max(1,Math.round((Math.sqrt(1+4*h)-1)/2))}const c=new Uint8Array(e*t),u=new Uint32Array(Math.max(e,t)+1);for(let h=0;h<n;h++){for(let f=0;f<t;f++){const d=f*e;for(let m=0;m<e;m++)u[m+1]=u[m]+r[d+m];for(let m=0;m<e;m++){const g=Math.max(0,m-l),v=Math.min(e-1,m+l);c[d+m]=(u[v+1]-u[g])/(v-g+1)|0}}for(let f=0;f<e;f++){for(let d=0;d<t;d++)u[d+1]=u[d]+c[d*e+f];for(let d=0;d<t;d++){const m=Math.max(0,d-l),g=Math.min(t-1,d+l);r[d*e+f]=(u[g+1]-u[m])/(g-m+1)|0}}}}function Zs(r=0){let e,t=r,i=0,s=1e3/60;const o=[],a=()=>{e=void 0,i=0,o.length=0,s=1e3/60};return{reset:a,shouldSubmit(n,l){const c=l===null?0:l!==void 0&&Number.isFinite(l)&&l>=0?l:t;c!==t&&(a(),t=c);const u=e===void 0?0:n-e;if(e!==void 0&&(u<=0||u>100)&&a(),u>=1&&u<=100){o.push(u),o.length>5&&o.shift();const d=[...o].sort((m,g)=>m-g);s=d[Math.floor(d.length/2)]}const h=e===void 0;if(e=n,!c)return!0;const f=1e3/c;return h||f<=s+.001||n-i>f*3?(i=n+f,!0):n<i-s/2?!1:(i+=f*Math.max(1,Math.floor((n-i)/f)+1),!0)}}}const Pe=new Set,ut=new Map;let He=0;function Li(){He||Pe.size===0||(He=requestAnimationFrame($s))}function $s(r){He=0;try{for(const e of[...Pe])if(Pe.has(e))try{e(r)}catch(t){const i=ut.get(e);Pe.delete(e),ut.delete(e),console.error("svelte-fluid: frame callback failed",t);try{i?.(t)}catch(s){console.error("svelte-fluid: frame error handler threw",s)}}}finally{Li()}}function eo(r,e){return Pe.add(r),e&&ut.set(r,e),Li(),()=>{Pe.delete(r)&&(ut.delete(r),Pe.size===0&&He&&(cancelAnimationFrame(He),He=0))}}function Ie(r,e,...t){if(!r)return!0;try{return r(...t),!0}catch(i){return console.error(`svelte-fluid: ${e} callback threw`,i),!1}}function to(){const r={alpha:!0,depth:!1,stencil:!1,antialias:!1,preserveDrawingBuffer:!1};let e=null,t=null;if(typeof OffscreenCanvas<"u")try{e=new OffscreenCanvas(1,1),t=e.getContext("webgl2",r)}catch{}if(t||(e=document.createElement("canvas"),t=e.getContext("webgl2",r)),!t||!e)throw new Me("no-webgl","svelte-fluid: WebGL2 is not supported in this browser");try{return{surface:e,gl:t,ext:wt(e).ext}}catch(i){throw t.getExtension("WEBGL_lose_context")?.loseContext(),i}}function oi(r){const e=r.createVertexArray(),t=r.createBuffer(),i=r.createBuffer();try{if(!e||!t||!i)throw new Error("svelte-fluid: could not allocate the shared quad");r.bindVertexArray(e);const s=Mi(r,t,i);return r.bindVertexArray(null),{vao:e,buffers:[t,i],blit:s}}catch(s){throw r.deleteVertexArray(e),r.deleteBuffer(t),r.deleteBuffer(i),s}}class io{instances=new Map;gl;ext;surface;programs=new Map;pending=new Map;quad;activeWidth=1;activeHeight=1;constructor(){({surface:this.surface,gl:this.gl,ext:this.ext}=to());try{this.quad=oi(this.gl)}catch(e){throw this.gl.getExtension("WEBGL_lose_context")?.loseContext(),e}this.surface.addEventListener("webglcontextlost",this.onLost),this.surface.addEventListener("webglcontextrestored",this.onRestored)}program(e,t,i,s){const o=this.link(e,t,i,s);let a=this.programs.get(o);if(a)return a;const n=this.pending.get(o);return this.pending.delete(o),a=et(this.gl,n),this.programs.set(o,a),a}prefetch(e,t,i,s){this.link(e,t,i,s)}ready(e,t,i,s){const o=this.pending.get(this.link(e,t,i,s));return!o||kt(this.gl,o)}link(e,t,i,s){if(!this.quad||this.gl.isContextLost())throw new Error("svelte-fluid: gl-host context is lost or released");const o=[...new Set(s)].sort(),a=JSON.stringify([e,o,ai(t),ai(i)]);if(this.programs.has(a)||this.pending.has(a))return a;const n=this.gl,l=o.map(h=>`#define ${h}
`).join(""),c=h=>h.replace(/^(\s*#version[^\n]*\n)?/,f=>f+l),u=$(n,n.VERTEX_SHADER,c(t));try{const h=$(n,n.FRAGMENT_SHADER,c(i));try{this.pending.set(a,$e(n,u,h))}finally{n.deleteShader(h)}}finally{n.deleteShader(u)}return a}blit(e,t){if(!this.quad)return;const i=this.gl;if(i.bindVertexArray(this.quad.vao),e==null){i.viewport(0,0,this.activeWidth,this.activeHeight),i.bindFramebuffer(i.FRAMEBUFFER,null),t&&(i.enable(i.SCISSOR_TEST),i.scissor(0,0,this.activeWidth,this.activeHeight),i.clearColor(0,0,0,1),i.clear(i.COLOR_BUFFER_BIT),i.disable(i.SCISSOR_TEST)),i.drawElements(i.TRIANGLES,6,i.UNSIGNED_SHORT,0);return}this.quad.blit(e,t)}run(e,t){const i=this.gl;if(!this.quad||i.isContextLost()||!this.instances.has(e))return!1;const s=Math.max(1,e.canvas.width),o=Math.max(1,e.canvas.height);(this.surface.width<s||this.surface.height<o)&&this.growSurface();const a=Math.max(1,Math.min(s,i.drawingBufferWidth)),n=Math.max(1,Math.min(o,i.drawingBufferHeight));this.activeWidth=a,this.activeHeight=n,i.bindFramebuffer(i.FRAMEBUFFER,null),i.disable(i.SCISSOR_TEST),i.viewport(0,0,a,n),i.disable(i.BLEND),i.useProgram(null),i.bindVertexArray(this.quad.vao);try{t(i)}finally{i.disable(i.SCISSOR_TEST)}return!0}present(e,t){const i=this.instances.get(e);if(!i||this.gl.isContextLost())return Promise.resolve();const s=++i.seq,o=Math.max(1,e.canvas.width),a=Math.max(1,e.canvas.height),n=this.surface.width,l=this.surface.height;return(o<n||a<l?createImageBitmap(this.surface,0,Math.max(0,l-a),Math.min(o,n),Math.min(a,l)):createImageBitmap(this.surface)).then(u=>{if(s<=i.presentedFloor||this.instances.get(e)!==i||this.gl.isContextLost()){u.close();return}try{i.ctx.transferFromImageBitmap(u),i.presentedFloor=s,t?.()}finally{u.close()}},u=>{i.seq===s&&this.instances.get(e)===i&&console.error("svelte-fluid: gl-host present failed",u)})}onLost=e=>{e.preventDefault(),this.programs.clear(),this.pending.clear(),this.quad=null;for(const t of this.instances.values())t.presentedFloor=++t.seq;for(const t of[...this.instances.keys()])this.instances.has(t)&&Ie(()=>t.onContextLost?.(),"onContextLost")};onRestored=()=>{try{this.ext=wt(this.surface).ext,this.quad=oi(this.gl)}catch(e){console.error("svelte-fluid: gl-host restore failed",e);return}for(const e of[...this.instances.keys()])this.instances.has(e)&&Ie(()=>e.onContextRestored?.(),"onContextRestored")};growSurface(){let e=this.surface.width,t=this.surface.height;for(const i of this.instances.keys())e=Math.max(e,i.canvas.width),t=Math.max(t,i.canvas.height);this.surface.width!==e&&(this.surface.width=e),this.surface.height!==t&&(this.surface.height=t)}compactSurface(){if(this.gl.isContextLost()||this.instances.size===0)return;let e=1,t=1;for(const i of this.instances.keys())i.canvas.width>e&&(e=i.canvas.width),i.canvas.height>t&&(t=i.canvas.height);this.surface.width*this.surface.height>Math.max(256*256,e*t*4)&&(this.surface.width=e,this.surface.height=t)}dispose(){const e=this.gl;if(this.surface.removeEventListener("webglcontextlost",this.onLost),this.surface.removeEventListener("webglcontextrestored",this.onRestored),!e.isContextLost()){for(const t of this.programs.values())e.deleteProgram(t.program);for(const t of this.pending.values())e.deleteProgram(t);if(this.quad){e.deleteVertexArray(this.quad.vao);for(const t of this.quad.buffers)e.deleteBuffer(t)}}this.programs.clear(),this.pending.clear(),this.quad=null,e.getExtension("WEBGL_lose_context")?.loseContext()}}let oe=null;const Et=new Map;function ai(r){let e=Et.get(r);return e===void 0&&Et.set(r,e=Et.size),e}function ro(r){if(oe?.instances.has(r))return oe;const e=!oe,t=oe??=new io,i=r.canvas.getContext("bitmaprenderer");if(!i)throw e&&(t.dispose(),oe=null),new Error("svelte-fluid: canvas has no bitmaprenderer context (already used for another context type?)");return t.instances.set(r,{ctx:i,seq:0,presentedFloor:0}),t}function ni(r){if(oe?.instances.delete(r)){if(oe.instances.size>0){oe.compactSurface();return}oe.dispose(),oe=null}}function so(r,e,t=!0){const i=[],s=2**Math.ceil(Math.log2(Math.max(1,r,e)));for(let o=s/2;o>=1;o/=2)i.push(o);return t&&i.push(1),i}function bt(r){return!!r?.isWebGL2}const ht={"jfa-seed":ks,"jfa-step":Ls,"jfa-distance":Ns};function Ni(r,e){return Object.values(ht).map(t=>{const i=$(r,r.FRAGMENT_SHADER,t),s=$e(r,e,i);return r.deleteShader(i),s})}class oo{constructor(e,t,i,s){if(this.gl=e,this.ext=t,this.blit=s,this.ownsPrograms=typeof i!="function",typeof i=="function"){[this.seed,this.step,this.distance]=Object.entries(ht).map(([a,n])=>i(a,n));return}const o=Array.isArray(i)?i:Ni(e,i);[this.seed,this.step,this.distance]=o.map(a=>et(e,a))}gl;ext;blit;seed;step;distance;ownsPrograms;seeds=null;build(e,t,i,s,o=!0){const a=this.gl,n=this.ext.halfFloatTexType,l=this.ext.formatRG,c=this.ext.formatR;(!this.seeds||this.seeds.width!==t||this.seeds.height!==i)&&(Z(a,this.seeds??void 0),this.seeds=Se(a,t,i,l.internalFormat,l.format,n,a.NEAREST)),(!s||s.width!==t||s.height!==i)&&(y(a,s??void 0),s=O(a,t,i,c.internalFormat,c.format,n,a.LINEAR)),a.disable(a.BLEND);const u=this.seeds;this.seed.bind(),a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,e),a.uniform1i(this.seed.uniforms.uSource,1),a.uniform2f(this.seed.uniforms.uTexel,1/t,1/i),this.blit(u.write),u.swap(),this.step.bind(),a.uniform2f(this.step.uniforms.uTexel,1/t,1/i);for(const h of so(t,i,o))a.uniform1i(this.step.uniforms.uSeeds,u.read.attach(0)),a.uniform1f(this.step.uniforms.uStep,h),this.blit(u.write),u.swap();return this.distance.bind(),a.uniform1i(this.distance.uniforms.uSeeds,u.read.attach(0)),a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,e),a.uniform1i(this.distance.uniforms.uSource,1),this.blit(s),s}seedBytes(){return this.seeds?this.seeds.width*this.seeds.height*8:0}dispose(){const e=this.gl;if(Z(e,this.seeds??void 0),this.seeds=null,this.ownsPrograms)for(const t of[this.seed,this.step,this.distance])e.deleteProgram(t.program)}}function ao(r,e){return r===e?!0:r==null||e==null||r.type!==e.type?!1:r.type==="circle"&&e.type==="circle"?r.cx===e.cx&&r.cy===e.cy&&r.radius===e.radius:r.type==="frame"&&e.type==="frame"?r.cx===e.cx&&r.cy===e.cy&&r.halfW===e.halfW&&r.halfH===e.halfH&&(r.innerCornerRadius??0)===(e.innerCornerRadius??0)&&(r.outerHalfW??.5)===(e.outerHalfW??.5)&&(r.outerHalfH??.5)===(e.outerHalfH??.5)&&(r.outerCornerRadius??0)===(e.outerCornerRadius??0):r.type==="roundedRect"&&e.type==="roundedRect"?r.cx===e.cx&&r.cy===e.cy&&r.halfW===e.halfW&&r.halfH===e.halfH&&r.cornerRadius===e.cornerRadius:r.type==="annulus"&&e.type==="annulus"?r.cx===e.cx&&r.cy===e.cy&&r.innerRadius===e.innerRadius&&r.outerRadius===e.outerRadius:r.type==="svgPath"&&e.type==="svgPath"?r.d===e.d&&r.text===e.text&&(r.font??"")===(e.font??"")&&(r.fillRule??"nonzero")===(e.fillRule??"nonzero")&&(r.maskResolution??512)===(e.maskResolution??512)&&Ut(r.viewBox,e.viewBox):!1}function li(r,e,t,i,s){switch(r.type){case"circle":return no(e,t,r.cx,r.cy,r.radius,i);case"frame":return lo(e,t,r.cx,r.cy,r.halfW,r.halfH,r.innerCornerRadius,r.outerHalfW,r.outerHalfH,r.outerCornerRadius,i);case"roundedRect":return co(e,t,r.cx,r.cy,r.halfW,r.halfH,r.cornerRadius,i);case"annulus":return uo(e,t,r.cx,r.cy,r.innerRadius,r.outerRadius,i);case"svgPath":return ho(e,t,s)}}function no(r,e,t,i,s,o){const a=(r-t)*o,n=e-i,l=Math.sqrt(a*a+n*n);return 1-De(s-.005,s+.005,l)}function lo(r,e,t,i,s,o,a,n,l,c,u){const h=u??1,f=a??0;let d;if(f>0){const T=(r-t)*h,P=e-i,x=Math.abs(T)-s*h+f,C=Math.abs(P)-o+f,A=Math.sqrt(Math.max(x,0)**2+Math.max(C,0)**2),D=Math.min(Math.max(x,C),0),R=A+D-f;d=De(-.005,.005,R)}else{const T=Math.abs(r-t)-s,P=Math.abs(e-i)-o;d=De(-.005,.005,Math.max(T,P))}const m=n??.5,g=l??.5,v=c??0;let E;if(v>0){const T=(r-t)*h,P=e-i,x=Math.abs(T)-m*h+v,C=Math.abs(P)-g+v,A=Math.sqrt(Math.max(x,0)**2+Math.max(C,0)**2),D=Math.min(Math.max(x,C),0),R=A+D-v;E=1-De(-.005,.005,R)}else{const T=Math.abs(r-t)-m,P=Math.abs(e-i)-g;E=1-De(-.005,.005,Math.max(T,P))}return d*E}function co(r,e,t,i,s,o,a,n){const l=(r-t)*n,c=e-i,u=Math.abs(l)-s*n+a,h=Math.abs(c)-o+a,f=Math.sqrt(Math.max(u,0)**2+Math.max(h,0)**2),d=Math.min(Math.max(u,h),0),m=f+d-a;return 1-De(-.005,.005,m)}function uo(r,e,t,i,s,o,a){const n=(r-t)*a,l=e-i,c=Math.sqrt(n*n+l*l),u=Math.max(c-o,s-c);return 1-De(-.005,.005,u)}function ho(r,e,t){if(!t)return 0;const{data:i,width:s,height:o}=t,a=Math.floor(r*(s-1)),n=Math.floor((1-e)*(o-1)),l=Math.max(0,Math.min(s-1,a)),c=Math.max(0,Math.min(o-1,n));return i[c*s+l]/255}function fo(r,e){return r===e?!0:r==null||e==null?!1:r.d===e.d&&r.text===e.text&&(r.font??"")===(e.font??"")&&(r.fillRule??"nonzero")===(e.fillRule??"nonzero")&&(r.maskResolution??512)===(e.maskResolution??512)&&(r.blur??0)===(e.blur??0)&&(r.padding??.9)===(e.padding??.9)&&Ut(r.viewBox,e.viewBox)}function mo(r,e){if(r===e)return!0;const t=r?.length??0,i=e?.length??0;if(t===0&&i===0)return!0;if(t!==i)return!1;for(let s=0;s<t;s++){const o=r[s],a=e[s];if(o.d!==a.d||o.text!==a.text||(o.font??"")!==(a.font??"")||(o.fillRule??"nonzero")!==(a.fillRule??"nonzero")||(o.scale??1)!==(a.scale??1)||(o.fit??"contain")!==(a.fit??"contain")||(o.offset?.x??0)!==(a.offset?.x??0)||(o.offset?.y??0)!==(a.offset?.y??0)||!Ut(o.viewBox,a.viewBox))return!1}return!0}function Ct(r,e,t){if(!t)return 0;const{data:i,width:s,height:o}=t,a=Math.floor(r*(s-1)),n=Math.floor((1-e)*(o-1)),l=Math.max(0,Math.min(s-1,a)),c=Math.max(0,Math.min(o-1,n));return i[c*s+l]/255}function Ut(r,e){const t=r??[0,0,100,100],i=e??[0,0,100,100];return t[0]===i[0]&&t[1]===i[1]&&t[2]===i[2]&&t[3]===i[3]}function vo(r){let e=0;for(let t=0;t<r.data.length;t++)r.data[t]>127&&e++;return e/r.data.length}function De(r,e,t){const i=Math.max(0,Math.min(1,(t-r)/(e-r)));return i*i*(3-2*i)}function go(r,e,t){const i=new Uint8Array(e*t*4),s=(n,l)=>{const c=Math.min(1,Math.max(0,n)),u=1-Math.min(1,Math.max(0,l)),h=Math.min(r.width-1,Math.max(0,Math.floor(c*r.width))),f=Math.min(r.height-1,Math.max(0,Math.floor(u*r.height)));return r.data[f*r.width+h]>127?255:0},o=1/e,a=1/t;for(let n=0;n<t;n++){const l=(n+.5)/t;for(let c=0;c<e;c++){const u=(c+.5)/e,h=(n*e+c)*4;i[h]=s(u-o,l),i[h+1]=s(u+o,l),i[h+2]=s(u,l+a),i[h+3]=s(u,l-a)}}return i}function po(r,e,t){const i=new Uint8Array(e*t);i.fill(255);const s=(o,a)=>{const n=Math.min(1,Math.max(0,o)),l=1-Math.min(1,Math.max(0,a)),c=Math.min(r.width-1,Math.max(0,Math.floor(n*r.width))),u=Math.min(r.height-1,Math.max(0,Math.floor(l*r.height)));return r.data[u*r.width+c]>127};for(let o=0;o<t;o++){const a=(o+.5)/t;for(let n=0;n<e;n++){const l=(n+.5)/e;s(l,a)&&(i[o*e+n]=0)}}for(let o=0;o<t;o++)for(let a=0;a<e;a++){const n=o*e+a;let l=i[n];a>0&&(l=Math.min(l,i[n-1]+1)),o>0&&(l=Math.min(l,i[n-e]+1),a>0&&(l=Math.min(l,i[n-e-1]+1)),a+1<e&&(l=Math.min(l,i[n-e+1]+1))),i[n]=Math.min(255,l)}for(let o=t-1;o>=0;o--)for(let a=e-1;a>=0;a--){const n=o*e+a;let l=i[n];a+1<e&&(l=Math.min(l,i[n+1]+1)),o+1<t&&(l=Math.min(l,i[n+e]+1),a>0&&(l=Math.min(l,i[n+e-1]+1)),a+1<e&&(l=Math.min(l,i[n+e+1]+1))),i[n]=Math.min(255,l)}return i}const ci=`#version 300 es
out vec2 vUv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0,1);}`,Ui=`
uniform vec2 uSize;
uniform sampler2D uSolidMask;
uniform float uHasSolidMask;
uniform vec2 uMaskSize;
bool wet(vec2 uv){return all(greaterThanEqual(uv,vec2(0)))&&all(lessThan(uv,vec2(1)))&&(uHasSolidMask<.5||texture(uSolidMask,vec2(uv.x,1.-uv.y)).r<.5);}
bool segment(vec2 a,vec2 b){
 if(!wet(a)||!wet(b))return false;
 vec2 q=a*uMaskSize,r=b*uMaskSize,d=r-q,c=floor(q),end=floor(r),s=sign(d);
 vec2 delta=1./max(abs(d),vec2(1.e-20)),t=mix(q-c,c+1.-q,step(vec2(0),d))*delta;
 // ponytail: bounded traversal; reject unresolved travel, never tunnel. Increase only with measured need.
 for(int k=0;k<64;k++){
  if(!wet((c+.5)/uMaskSize))return false;
  if(all(equal(c,end)))return true;
  if(t.x==t.y){if(!wet((c+vec2(s.x,0)+.5)/uMaskSize)||!wet((c+vec2(0,s.y)+.5)/uMaskSize))return false;c+=s;t+=delta;}
  else if(t.x<t.y){c.x+=s.x;t.x+=delta.x;}else{c.y+=s.y;t.y+=delta.y;}
 }return false;
}`,yo=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${Ui}
uniform sampler2D uState;
uniform sampler2D uVelocity;
uniform int uCapacity,uStart,uCount,uSerial,uSourceCount;
uniform vec4 uSources[3];
uniform int uSpecies[3];
uniform float dt,uRate,uNewestAge;
uniform vec4 uOpenEdges;
out vec4 result;
vec2 velocity(vec2 uv){
 vec2 p=uv*uSize-.5,i=floor(p),f=fract(p);ivec2 hi=ivec2(uSize)-1;
 vec2 a=texelFetch(uVelocity,clamp(ivec2(i),ivec2(0),hi),0).xy;
 vec2 b=texelFetch(uVelocity,clamp(ivec2(i)+ivec2(1,0),ivec2(0),hi),0).xy;
 vec2 c=texelFetch(uVelocity,clamp(ivec2(i)+ivec2(0,1),ivec2(0),hi),0).xy;
 vec2 d=texelFetch(uVelocity,clamp(ivec2(i)+ivec2(1),ivec2(0),hi),0).xy;
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}
void main(){
 ivec2 ij=ivec2(gl_FragCoord.xy);int id=ij.y*512+ij.x;
 vec4 state=texelFetch(uState,ij,0);int relative=(id-uStart+uCapacity)%uCapacity;float duration=dt;
 if(relative<uCount){
  int serial=(uSerial+relative)%786432,source=serial%uSourceCount;
  vec4 line=uSources[source];float across=fract((float(serial/uSourceCount)+.5)*.61803398875);
  vec2 uv=mix(line.xy,line.zw,across),tangent=(line.zw-line.xy)*uSize;
  float incoming=abs(dot(velocity(uv),normalize(vec2(-tangent.y,tangent.x))));
  if(isnan(incoming)||isinf(incoming))incoming=0.;
  state=vec4(uv,incoming*length(tangent)*float(uSourceCount)/(uRate*uSize.x*uSize.y),float(uSpecies[source]));
  duration=min(dt,uNewestAge+float(uCount-1-relative)/uRate);
 }
 if(!(state.z>0.)||!wet(state.xy)){result=vec4(0);return;}
 int n=max(1,int(ceil(length(velocity(state.xy))*abs(duration)/.225)));
 if(n>32){result=state;return;}float h=duration/float(n);
 for(int k=0;k<32;k++){
  if(k>=n)break;
  vec2 a=state.xy,mid=a+.5*h*velocity(a)/uSize,b=a+h*velocity(mid)/uSize;
  if((b.x<0.&&uOpenEdges.x>.5)||(b.x>=1.&&uOpenEdges.y>.5)||(b.y>=1.&&uOpenEdges.z>.5)||(b.y<0.&&uOpenEdges.w>.5)){state.z=0.;break;}
  if(length((b-a)*uSize)>.45||!segment(a,mid)||!segment(a,b))break;
  state.xy=b;
 }result=state;
}`,ui=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uState;
uniform vec2 uDyeSize,uSize;
uniform float uSigma;
uniform vec3 uAbsorbance[3];
out vec2 kernel;
flat out vec2 center;
flat out vec4 amplitude;
void main(){
 vec4 state=texelFetch(uState,ivec2(gl_InstanceID%512,gl_InstanceID/512),0);center=state.xy;
 if(!(state.z>0.)){gl_Position=vec4(2,2,0,1);kernel=vec2(0);amplitude=vec4(0);return;}
 vec2 corner=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;kernel=corner*3.;
 gl_Position=vec4((state.xy+kernel*uSigma/uDyeSize)*2.-1.,0,1);
 vec2 sum=vec2(0),fraction=fract(state.xy*uDyeSize);
 for(int i=-4;i<=4;i++){vec2 q=(vec2(float(i)+.5)-fraction)/uSigma;sum+=exp(-.5*q*q)*step(abs(q),vec2(3));}
 float norm=state.z*uDyeSize.x*uDyeSize.y/max(sum.x*sum.y,1.e-30);
 amplitude=vec4(uAbsorbance[int(state.w)],1)*norm;
}`,So=`#version 300 es
precision highp float;
precision highp sampler2D;
${Ui}
uniform vec2 uDyeSize;
in vec2 kernel;
flat in vec2 center;
flat in vec4 amplitude;
out vec4 result;
void main(){if(!segment(center,gl_FragCoord.xy/uDyeSize))discard;result=amplitude*exp(-.5*dot(kernel,kernel));}`,To=`#version 300 es
precision highp float;
out vec4 result;
void main(){result=vec4(.25);}`;function hi(r,e){return e.includes("TRACERS")?r.replace("uniform sampler2D uTexture;",`uniform sampler2D uTexture;
uniform sampler2D uTracerDepth;
uniform float uTracersEnabled;`).replace("exp(-tau)","exp(-tau - uTracersEnabled * texture2D(uTracerDepth, vUv).rgb)"):r}const ue={capacity:262144,textureWidth:512,rate:2048,sigma:.75};function xo(r){const e=r?.tracers;if(!e)return;if(!r.visualization?.absorption)throw new RangeError("svelte-fluid: tracers require absorption");if(!Array.isArray(e.sources)||e.sources.length<1||e.sources.length>3)throw new RangeError("svelte-fluid: tracers.sources requires 1–3 segments");for(const o of e.sources){if(!o||!o.from||!o.to||![o.from.x,o.from.y,o.to.x,o.to.y].every(a=>Number.isFinite(a)&&a>=0&&a<=1))throw new RangeError("svelte-fluid: tracers endpoints must be finite UV in [0, 1]");if(Math.hypot(o.to.x-o.from.x,o.to.y-o.from.y)<1e-4)throw new RangeError("svelte-fluid: tracers segment is degenerate");if(![0,1,2].includes(o.species))throw new RangeError("svelte-fluid: invalid tracers species")}const t=e.capacity??ue.capacity,i=e.rate??ue.rate,s=e.sigma??ue.sigma;if(!Number.isInteger(t)||t<512||t>1048576||t%512!==0)throw new RangeError("svelte-fluid: invalid tracers.capacity");if(!Number.isFinite(i)||i<=0)throw new RangeError("svelte-fluid: tracers.rate must be finite and positive");if(!Number.isFinite(s)||s<.25||s>4/3)throw new RangeError("svelte-fluid: tracers.sigma must be between 0.25 and 4/3 dye texels")}class fi{constructor(e,t,i,s,o,a=!0){this.gl=e,this.capacity=t,this.programs=i,this.linearFiltering=a;let n;try{if(this.vao=e.createVertexArray(),!this.vao)throw new Error("tracer VAO unavailable");e.bindVertexArray(this.vao),e.disable(e.BLEND),e.clearColor(0,0,0,0),n=O(e,1,1,e.RGBA16F,e.RGBA,e.HALF_FLOAT,e.NEAREST),this.complete(),i.tracerProbe.bind(),e.enable(e.BLEND),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ONE),e.drawArrays(e.TRIANGLES,0,3),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.BLEND);const l=new Float32Array(4);if(e.bindBuffer(e.PIXEL_PACK_BUFFER,null),e.readPixels(0,0,1,1,e.RGBA,e.FLOAT,l),e.getError()!==e.NO_ERROR||l.some(u=>Math.abs(u-.5)>.001))throw new Error("RGBA16F additive blending unavailable");for(let u=0;u<2;u++){const h=O(e,512,t/512,e.RGBA32F,e.RGBA,e.FLOAT,e.NEAREST);if(this.targets.push(h),this.complete(),e.getError()!==e.NO_ERROR)throw new Error("RGBA32F state unavailable")}const c=this.targets;this.state={width:512,height:t/512,texelSizeX:1/512,texelSizeY:512/t,get read(){return c[0]},set read(u){c[0]=u},get write(){return c[1]},set write(u){c[1]=u},swap(){[c[0],c[1]]=[c[1],c[0]]}},this.resize(s,o)}catch(l){throw this.dispose(),l}finally{y(e,n),e.disable(e.BLEND),e.bindVertexArray(null),e.clearColor(0,0,0,1)}}gl;capacity;programs;linearFiltering;state;depth;serial=0;cursor=0;initializedCount=0;fraction=0;sources=new Float32Array(12);species=new Int32Array(3);absorbance=new Float32Array(9);vao=null;targets=[];complete(){if(this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER)!==this.gl.FRAMEBUFFER_COMPLETE)throw new Error("tracer floating-point framebuffer unavailable")}prepareDepth(e,t){if(this.depth?.width===e&&this.depth.height===t)return;const i=this.gl;i.clearColor(0,0,0,0);let s;try{if(s=O(i,e,t,i.RGBA16F,i.RGBA,i.HALF_FLOAT,this.linearFiltering?i.LINEAR:i.NEAREST),this.complete(),i.getError()!==i.NO_ERROR)throw new Error("tracer depth allocation failed");return s}catch(o){throw y(i,s),o}finally{i.clearColor(0,0,0,1)}}commitDepth(e){e&&(y(this.gl,this.depth),this.depth=e)}resize(e,t){this.commitDepth(this.prepareDepth(e,t))}bind(e,t,i,s,o){const a=this.gl;a.bindVertexArray(this.vao),a.disable(a.BLEND),e.bind(),a.uniform2f(e.uniforms.uSize,t.width,t.height),a.uniform1i(e.uniforms.uState,this.state.read.attach(0)),a.activeTexture(a.TEXTURE2),a.bindTexture(a.TEXTURE_2D,i),a.uniform1i(e.uniforms.uSolidMask,2),a.uniform1f(e.uniforms.uHasSolidMask,o?1:0),a.uniform2f(e.uniforms.uMaskSize,...s)}advance(e,t,i,s,o,a,n){if(!Number.isFinite(t)||t<=0)return;const l=this.gl,c=this.programs.tracerUpdate,u=i.rate??ue.rate,h=this.fraction+t*u,f=Math.floor(Math.min(h,Number.MAX_SAFE_INTEGER)),d=Math.min(f,this.capacity),m=f-d;this.fraction=Number.isFinite(h)?h-Math.floor(h):0;const g=(this.serial+m%786432)%786432;this.bind(c,e,s,o,a);for(let v=0;v<3;v++){const E=i.sources[v]??i.sources[0];this.sources.set([E.from.x,E.from.y,E.to.x,E.to.y],v*4),this.species[v]=E.species}l.uniform4fv(c.uniforms["uSources[0]"],this.sources),l.uniform1iv(c.uniforms["uSpecies[0]"],this.species),l.uniform1i(c.uniforms.uSourceCount,i.sources.length),l.uniform1f(c.uniforms.uRate,u),l.uniform1i(c.uniforms.uCapacity,this.capacity),l.uniform1i(c.uniforms.uStart,(this.cursor+m%this.capacity)%this.capacity),l.uniform1i(c.uniforms.uSerial,g),l.uniform1i(c.uniforms.uCount,d),l.uniform1f(c.uniforms.dt,t),l.uniform1f(c.uniforms.uNewestAge,this.fraction/u),l.uniform4f(c.uniforms.uOpenEdges,...n),l.uniform1i(c.uniforms.uVelocity,e.attach(1)),l.bindFramebuffer(l.FRAMEBUFFER,this.state.write.fbo),l.viewport(0,0,this.state.width,this.state.height),l.drawArrays(l.TRIANGLES,0,3),this.state.swap(),this.initializedCount=Math.min(this.capacity,this.initializedCount+d),this.serial=(this.serial+f%786432)%786432,this.cursor=(this.cursor+f%this.capacity)%this.capacity,l.bindVertexArray(null)}accumulate(e,t,i,s,o,a){const n=this.gl,l=this.programs.tracerSplat;this.bind(l,e,s,o,a),n.uniform2f(l.uniforms.uDyeSize,this.depth.width,this.depth.height),n.uniform1f(l.uniforms.uSigma,t.sigma??ue.sigma);for(let c=0;c<3;c++){const u=i[c];this.absorbance.set([u.r,u.g,u.b],c*3)}n.uniform3fv(l.uniforms["uAbsorbance[0]"],this.absorbance),n.bindFramebuffer(n.FRAMEBUFFER,this.depth.fbo),n.viewport(0,0,this.depth.width,this.depth.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.enable(n.BLEND),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ONE),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,this.initializedCount),n.disable(n.BLEND),n.bindVertexArray(null),n.clearColor(0,0,0,1)}get memoryBytes(){return this.capacity*32+this.depth.width*this.depth.height*8}dispose(){for(const e of this.targets)y(this.gl,e);this.targets=[],y(this.gl,this.depth),this.vao&&this.gl.deleteVertexArray(this.vao),this.vao=null}}const ot=["solver","bloom","sunrays","display","glass"],Ro=["contextCreate","shaderCompile","programLink","initialAllocation","reconfigure","resize","contextRestore"];function Eo(r,e=!1){if(e)return null;if(typeof WebGL2RenderingContext<"u"&&r instanceof WebGL2RenderingContext){const i=r.getExtension("EXT_disjoint_timer_query_webgl2");return i?{kind:"webgl2",create:()=>r.createQuery(),begin:s=>r.beginQuery(i.TIME_ELAPSED_EXT,s),end:()=>r.endQuery(i.TIME_ELAPSED_EXT),available:s=>!!r.getQueryParameter(s,r.QUERY_RESULT_AVAILABLE),resultNanos:s=>{const o=r.getQueryParameter(s,r.QUERY_RESULT);return typeof o=="number"?o:null},disjoint:()=>!!r.getParameter(i.GPU_DISJOINT_EXT),delete:s=>r.deleteQuery(s)}:null}const t=r.getExtension("EXT_disjoint_timer_query");return t?{kind:"webgl1",create:()=>t.createQueryEXT(),begin:i=>t.beginQueryEXT(t.TIME_ELAPSED_EXT,i),end:()=>t.endQueryEXT(t.TIME_ELAPSED_EXT),available:i=>!!t.getQueryObjectEXT(i,t.QUERY_RESULT_AVAILABLE_EXT),resultNanos:i=>{const s=t.getQueryObjectEXT(i,t.QUERY_RESULT_EXT);return typeof s=="number"?s:null},disjoint:()=>!!r.getParameter(t.GPU_DISJOINT_EXT),delete:i=>t.deleteQueryEXT(i)}:null}function bo(){return{solver:{cpuMs:0,gpuMs:null,draws:0,pixels:0},bloom:{cpuMs:0,gpuMs:null,draws:0,pixels:0},sunrays:{cpuMs:0,gpuMs:null,draws:0,pixels:0},display:{cpuMs:0,gpuMs:null,draws:0,pixels:0},glass:{cpuMs:0,gpuMs:null,draws:0,pixels:0}}}function Co(){return{contextCreate:[],shaderCompile:[],programLink:[],initialAllocation:[],reconfigure:[],resize:[],contextRestore:[]}}function Ao(){return{disjoint:0,"context-lost":0,"blank-frame":0,"timer-error":0}}class Do{timer;now;sampleLimit;nextFrame=0;activeFrame=null;activeGroup=null;frames=new Map;pending=[];samples=[];lifecycle=Co();rejected=Ao();invalidReasons=new Set;constructor(e,t=()=>performance.now(),i=240){this.timer=e,this.now=t,this.sampleLimit=i}get timerKind(){return this.timer?.kind??"cpu"}beginFrame(){this.poll(),this.activeFrame&&this.rejectFrame(this.activeFrame,"timer-error");const e={id:this.nextFrame++,startedAt:this.now(),cpuMs:0,groups:bo(),pending:0,ended:!1,invalid:null};this.frames.set(e.id,e),this.activeFrame=e}endFrame(){this.activeFrame&&(this.activeGroup&&this.endGroup(),this.activeFrame.cpuMs=Math.max(0,this.now()-this.activeFrame.startedAt),this.activeFrame.ended=!0,this.activeFrame=null,this.finalizeReady())}beginGroup(e){if(!this.activeFrame)return;if(this.activeGroup){this.rejectFrame(this.activeFrame,"timer-error");return}let t=null;if(this.timer)try{t=this.timer.create(),t&&this.timer.begin(t)}catch{t&&this.timer.delete(t),t=null,this.rejectFrame(this.activeFrame,"timer-error")}this.activeGroup={group:e,startedAt:this.now(),query:t}}endGroup(){const e=this.activeGroup,t=this.activeFrame;if(!(!e||!t)&&(this.activeGroup=null,t.groups[e.group].cpuMs+=Math.max(0,this.now()-e.startedAt),!(!e.query||!this.timer)))try{this.timer.end(),t.pending++,this.pending.push({frame:t.id,group:e.group,query:e.query})}catch{this.timer.delete(e.query),this.rejectFrame(t,"timer-error")}}recordDraw(e){if(!this.activeFrame||!this.activeGroup)return;const t=this.activeFrame.groups[this.activeGroup.group];t.draws++,t.pixels+=Math.max(0,Math.floor(e))}recordLifecycle(e,t){if(!Number.isFinite(t)||t<0)return;const i=this.lifecycle[e];for(i.push(t);i.length>this.sampleLimit;)i.shift()}rejectContextLost(){for(const e of this.frames.values())this.rejectFrame(e,"context-lost");this.dropAllPending(),this.activeFrame=null,this.activeGroup=null,this.finalizeReady()}poll(){if(!this.timer||this.pending.length===0)return;if(this.timer.disjoint()){for(const t of this.frames.values())t.pending>0&&this.rejectFrame(t,"disjoint");this.dropAllPending(),this.finalizeReady();return}const e=[];for(const t of this.pending){if(!this.timer.available(t.query)){e.push(t);continue}const i=this.frames.get(t.frame);try{const s=this.timer.resultNanos(t.query);if(!i||s==null||!Number.isFinite(s)||s<0)i&&this.rejectFrame(i,"timer-error");else{const o=i.groups[t.group];o.gpuMs=(o.gpuMs??0)+s/1e6}}finally{this.timer.delete(t.query),i&&(i.pending=Math.max(0,i.pending-1))}}this.pending=e,this.finalizeReady()}snapshot(e,t){return this.poll(),{version:1,timingSource:this.samples.some(i=>i.gpuMs!=null)?"gpu":"cpu",valid:!e.contextLost&&this.samples.length>0,invalidReasons:[...this.invalidReasons],environment:{...e},lifecycle:Object.fromEntries(Ro.map(i=>[i,[...this.lifecycle[i]]])),resources:{...t},frames:this.samples.map(i=>({...i,groups:Object.fromEntries(ot.map(s=>[s,{...i.groups[s]}]))})),rejected:{...this.rejected}}}dispose(){this.dropAllPending(),this.frames.clear(),this.activeFrame=null,this.activeGroup=null}rejectFrame(e,t){e.invalid||(e.invalid=t,this.rejected[t]++,this.invalidReasons.add(t))}dropAllPending(){if(this.timer){for(const e of this.pending){this.timer.delete(e.query);const t=this.frames.get(e.frame);t&&(t.pending=Math.max(0,t.pending-1))}this.pending=[]}}finalizeReady(){for(const[e,t]of this.frames){if(!t.ended||t.pending>0)continue;const i=ot.reduce((s,o)=>s+t.groups[o].draws,0);if(i===0&&!t.invalid&&this.rejectFrame(t,"blank-frame"),!t.invalid){const s=ot.map(o=>t.groups[o].gpuMs).filter(o=>o!=null);for(this.samples.push({id:t.id,cpuMs:t.cpuMs,gpuMs:s.length?s.reduce((o,a)=>o+a,0):null,draws:i,pixels:ot.reduce((o,a)=>o+t.groups[a].pixels,0),groups:t.groups});this.samples.length>this.sampleLimit;)this.samples.shift()}this.frames.delete(e)}}}function Mo(r,e,t,i,s,o){let a=4;i===r.RGB?a=3:i===r.LUMINANCE||i===r.ALPHA?a=1:i===r.LUMINANCE_ALPHA?a=2:"RED"in r&&i===r.RED?a=1:"RG"in r&&i===r.RG&&(a=2);let n=1;return s===r.FLOAT?n=4:s===o&&(n=2),Math.max(0,e)*Math.max(0,t)*a*n}function At(r){return r<=.04045?r/12.92:((r+.055)/1.055)**2.4}function Po(r){return r<=.0031308?r*12.92:1.055*r**(1/2.4)-.055}function Bi(r,e,t){return .2126*At(r)+.7152*At(e)+.0722*At(t)}function di(r,e){const t=Math.max(r,e),i=Math.min(r,e);return(t+.05)/(i+.05)}function Hi(r,e){const t=(r+.05)*e-.05,i=(r+.05)/e-.05,s=t<=1,o=i>=0,a=o?i:-1,n=s?t:2;return o&&(r>=.179||!s)?{dir:-1,lum:i,lo:a,hi:n}:s?{dir:1,lum:t,lo:a,hi:n}:di(0,r)>di(1,r)?{dir:-1,lum:0,lo:0,hi:2}:{dir:1,lum:1,lo:-1,hi:1}}const Vi=1.03;function Io(r,e){if(!(r>1))return[0,0,-1,2];const t=Hi(Bi(e.r/255,e.g/255,e.b/255),Math.min(r*Vi,21));return[t.dir,t.lum,t.lo,t.hi]}const Oo=1.5;function _o(r,e){if(!(r>1))return null;const t=Hi(Bi(e.r/255,e.g/255,e.b/255),Math.min(r*Vi,21)),i=Po(Math.min(1,Math.max(0,t.lum)));return[i,i,i]}const Fo=128;function wo(r,e,t=Fo){const i=Math.max(1,Math.min(r,e)),s=Math.max(1,t);return i/s}function ko(r,e){return(r==="localhost"||r==="127.0.0.1"||r==="[::1]"||r==="::1")&&new URLSearchParams(e).has("fps")}const Lo=typeof location<"u"&&typeof document<"u"&&ko(location.hostname,location.search),ft=new Set;let lt;function No(r){const e=r[0],t=r[r.length-1],i=(t.t-e.t)/1e3;return i>0?{p:(t.p-e.p)/i,s:(t.s-e.s)/i}:{p:0,s:0}}function Uo(r){for(;r;r=r.parentElement)if(getComputedStyle(r).position==="fixed")return!0;return!1}function Bo(r){if(!r.canvas.isConnected)return r.badge?.remove(),r.badge=null,null;if(r.badge?.isConnected)return r.badge;const e=document.createElement("span");return e.setAttribute("aria-hidden","true"),e.setAttribute("data-fps-debug",""),e.style.cssText=`position:${Uo(r.canvas)?"fixed":"absolute"};z-index:2147483646;pointer-events:none;box-sizing:border-box;width:13ch;padding:1px 4px;font:10px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;white-space:pre;text-align:right;color:#fff;background:rgba(0,0,0,.72);border:1px solid rgba(255,255,255,.35);border-radius:3px;transform:translateX(-100%);`,document.body.append(e),r.badge=e,e}function Ho(){const r=performance.now(),e=[...ft].map(t=>(t.history.push({t:r,p:t.p,s:t.s}),t.history.length>3&&t.history.shift(),{t,el:Bo(t),rect:t.canvas.getBoundingClientRect()}));for(const{t,el:i,rect:s}of e){if(!i)continue;if(s.width===0&&s.height===0){i.style.display="none";continue}i.style.display="";const o=i.style.position==="fixed",a=No(t.history);i.textContent=`${a.p.toFixed(0).padStart(3)} fps
${a.s.toFixed(0).padStart(3)} step/s`,i.style.top=`${s.top+(o?0:scrollY)}px`,i.style.left=`${s.right+(o?0:scrollX)}px`}}function Vo(r){if(!Lo||!(r instanceof HTMLCanvasElement))return null;const e={canvas:r,p:0,s:0,badge:null,history:[]};return ft.add(e),lt??=setInterval(Ho,500),e}function Go(r){if(!r)return;const e=r;e.badge?.remove(),ft.delete(e),!ft.size&&lt!==void 0&&(clearInterval(lt),lt=void 0)}const zo=8;let Dt=0;const Mt=new WeakMap,X=4,Ce=4,Pt=16;function mi(r,e,t){const i=t.CONTAINER_SHAPE;return r?.isWebGL2===!0&&!e&&!t.FLOW&&!(t.OBSTRUCTIONS&&t.OBSTRUCTIONS.length)&&i?.type==="svgPath"&&!!i.d}function je(r,e){return r?.isWebGL2===!0&&r?.supportLinearFiltering===!0&&q(e)&&!e.STICKY&&!(e.OBSTRUCTIONS&&e.OBSTRUCTIONS.length)&&(Be(e.FLOW)||!!e.FLOW?.visualization?.emission)}function It(r){return["fluid:display",Ae,Ue,r]}const vi=["copy","clear","splat","advection","divergence","curl","vorticity","viscosity","wallFriction","pressure","pressureJacobi2","gradientSubtract","settleMax"];function Gi(r){if(r==="velocity")return null;if(r==="acceleration")return"DISTORTION_ACCEL";if(r==="pressure")return"DISTORTION_PGRAD";throw new RangeError(`svelte-fluid: unknown distortion field ${String(r)}`)}const Wo=60,Xo={pressure:4,acceleration:3,velocity:1},he={SIM_RESOLUTION:128,DYE_RESOLUTION:1024,DENSITY_DISSIPATION:1,INITIAL_DENSITY_DISSIPATION:1,INITIAL_DENSITY_DISSIPATION_DURATION:0,INITIAL_DENSITY_DISSIPATION_CURVE:"linear",INTERACTION_DENSITY_DISSIPATION:null,DENSITY_LOCK_TARGET:null,DYE_ADVECTION:"semilagrangian",DYE_MIX_MODE:"additive",COLOR_RAMP:null,COLOR_RAMP_RANGE:[0,1],POINTER_MODE:"splat",STIR_RADIUS:null,STIR_FORCE:null,AMBIENT_DRIFT:0,INITIAL_FILL:null,VELOCITY_DISSIPATION:.2,ADVECTION_SCHEME:"semilagrangian",MAX_TIME_STEP:1/60,SUBSTEPS:1,VISCOSITY:0,VISCOSITY_ITERATIONS:8,WALL_FRICTION:0,WALL_FRICTION_WIDTH:1,PRESSURE:.8,PRESSURE_ITERATIONS:20,AUTO_PERFORMANCE:!1,AUTO_PERFORMANCE_TARGET_FRAME_MS:1e3/60,AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS:8,AUTO_PERFORMANCE_MIN_SUBSTEPS:1,CURL:30,VORTICITY_ADAPTIVE:0,SPLAT_RADIUS:.15,SPLAT_FORCE:2200,SHADING:!0,SPECULAR:0,REFRACTION:0,COLORFUL:!0,COLOR_UPDATE_SPEED:10,MAX_FPS:0,PAUSED:!1,BACK_COLOR:{r:0,g:0,b:0},INITIAL_BACK_COLOR:null,INITIAL_BACK_COLOR_DURATION:0,TRANSPARENT:!1,CLIP_BACK_COLOR:!1,MIN_CONTRAST:0,CONTRAST_MODE:"floor",CONTRAST_COLOR:null,TONE_MAPPING:"none",BLOOM:!0,BLOOM_ITERATIONS:8,BLOOM_RESOLUTION:256,BLOOM_INTENSITY:.8,BLOOM_THRESHOLD:.6,BLOOM_SOFT_KNEE:.7,SUNRAYS:!0,SUNRAYS_RESOLUTION:196,SUNRAYS_WEIGHT:1,INITIAL_SPLAT_MIN:5,INITIAL_SPLAT_MAX:25,INITIAL_SPLAT_RADIUS:null,INITIAL_SPLAT_DENSITY:null,INITIAL_SPLAT_INTENSITY:null,INITIAL_SPLAT_DISTRIBUTION:"random",POINTER_INPUT:!0,POINTER_TARGET:"canvas",SPLAT_ON_HOVER:!1,SPLAT_ON_CLICK:!1,HOVER_DWELL_DELAY:null,HOVER_DWELL_DURATION:3,SEED:0,REQUIRE_HARDWARE_ACCELERATION:!1,AUTO_SPLAT_RATE:0,AUTO_SPLAT_COUNT:1,AUTO_SPLAT_COLOR:null,AUTO_SPLAT_VELOCITY_X:0,AUTO_SPLAT_VELOCITY_Y:0,AUTO_SPLAT_CENTER_Y:.5,AUTO_SPLAT_CENTER_X:.5,AUTO_SPLAT_EVEN_X:!1,AUTO_SPLAT_SWIRL:0,AUTO_SPLAT_BAND_HEIGHT:.1,AUTO_SPLAT_BAND_WIDTH:1,CONTAINER_SHAPE:null,GLASS:!1,GLASS_THICKNESS:.04,GLASS_REFRACTION:.4,GLASS_REFLECTIVITY:.12,GLASS_CHROMATIC:.15,REVEAL:!1,REVEAL_SENSITIVITY:.1,REVEAL_CURVE:.5,REVEAL_COVER_COLOR:{r:1,g:1,b:1},REVEAL_COVER_IMAGE_URL:null,REVEAL_COVER_FIT:"cover",REVEAL_COVER_SCALE:1,REVEAL_ACCENT_COLOR:{r:.05,g:.16,b:.32},REVEAL_FRINGE_COLOR:{r:.6,g:.7,b:.85},REVEAL_HAS_ACCENT_COLOR:!1,REVEAL_HAS_FRINGE_COLOR:!1,DISTORTION:!1,DISTORTION_POWER:.4,DISTORTION_FIELD:"pressure",DISTORTION_IMAGE_URL:null,DISTORTION_FIT:"cover",DISTORTION_SCALE:1,DISTORTION_BLEED_X:0,DISTORTION_BLEED_Y:0,OPEN_BOUNDARY:!1,STICKY:!1,STICKY_MASK:null,STICKY_STRENGTH:.9,STICKY_PRESSURE:.15,STICKY_AMPLIFY:.3,OBSTRUCTIONS:null,OBSTRUCTION_COLOR:null,FLOW:null};function Yo(r,e){const t=zi(r,e);return t.ADVECTION_SCHEME=e.ADVECTION_SCHEME,t.SEED=e.SEED,t.INITIAL_SPLAT_MIN=e.INITIAL_SPLAT_MIN,t.INITIAL_SPLAT_MAX=e.INITIAL_SPLAT_MAX,t.INITIAL_SPLAT_RADIUS=e.INITIAL_SPLAT_RADIUS,t.INITIAL_SPLAT_DENSITY=e.INITIAL_SPLAT_DENSITY,t.INITIAL_SPLAT_INTENSITY=e.INITIAL_SPLAT_INTENSITY,t.INITIAL_SPLAT_DISTRIBUTION=e.INITIAL_SPLAT_DISTRIBUTION,t.REQUIRE_HARDWARE_ACCELERATION=e.REQUIRE_HARDWARE_ACCELERATION,t}function zi(r,e){const t={...e};if(!r)return t;r=_r(r);const i=(s,o)=>Math.max(0,Math.min(o,Math.floor(s)));if(r.simResolution!==void 0&&(t.SIM_RESOLUTION=r.simResolution),r.dyeResolution!==void 0&&(t.DYE_RESOLUTION=r.dyeResolution),r.densityDissipation!==void 0&&(t.DENSITY_DISSIPATION=r.densityDissipation,r.initialDensityDissipation===void 0&&(t.INITIAL_DENSITY_DISSIPATION=r.densityDissipation)),r.initialDensityDissipation!==void 0&&(t.INITIAL_DENSITY_DISSIPATION=r.initialDensityDissipation),r.initialDensityDissipationDuration!==void 0&&(t.INITIAL_DENSITY_DISSIPATION_DURATION=r.initialDensityDissipationDuration),(r.initialDensityDissipationCurve==="linear"||r.initialDensityDissipationCurve==="easeOut"||r.initialDensityDissipationCurve==="exp"||r.initialDensityDissipationCurve==="step")&&(t.INITIAL_DENSITY_DISSIPATION_CURVE=r.initialDensityDissipationCurve),r.interactionDensityDissipation!==void 0&&(t.INTERACTION_DENSITY_DISSIPATION=r.interactionDensityDissipation===null||r.interactionDensityDissipation<0?null:r.interactionDensityDissipation),r.densityLockTarget!==void 0&&(t.DENSITY_LOCK_TARGET=r.densityLockTarget===null||!(r.densityLockTarget>0)?null:r.densityLockTarget),(r.dyeAdvection==="maccormack"||r.dyeAdvection==="semilagrangian")&&(t.DYE_ADVECTION=r.dyeAdvection),(r.dyeMixMode==="additive"||r.dyeMixMode==="paint")&&(t.DYE_MIX_MODE=r.dyeMixMode),r.colorRamp!==void 0)if(r.colorRamp===null||r.colorRamp.length===0)t.COLOR_RAMP=null;else{const s=[];for(let o=0;o<Math.min(8,r.colorRamp.length);o++){const a=r.colorRamp[o];a&&Number.isFinite(a.r)&&Number.isFinite(a.g)&&Number.isFinite(a.b)&&s.push({r:Math.max(0,a.r),g:Math.max(0,a.g),b:Math.max(0,a.b)})}t.COLOR_RAMP=s.length>=2?s:null}if(r.colorRampRange!==void 0&&Array.isArray(r.colorRampRange)&&r.colorRampRange.length===2&&Number.isFinite(r.colorRampRange[0])&&Number.isFinite(r.colorRampRange[1])&&(t.COLOR_RAMP_RANGE=[r.colorRampRange[0],r.colorRampRange[1]]),(r.pointerMode==="splat"||r.pointerMode==="stir"||r.pointerMode==="hybrid")&&(t.POINTER_MODE=r.pointerMode),r.stirRadius!==void 0&&(t.STIR_RADIUS=r.stirRadius===null||!(r.stirRadius>0)?null:r.stirRadius),r.stirForce!==void 0&&(t.STIR_FORCE=r.stirForce===null||!(r.stirForce>=0)?null:r.stirForce),r.ambientDrift!==void 0&&(t.AMBIENT_DRIFT=Math.max(0,r.ambientDrift)),r.initialFill!==void 0)if(r.initialFill===null)t.INITIAL_FILL=null;else{const s=r.initialFill,o=s.colors?.slice(0,6).filter(n=>n&&Number.isFinite(n.r)&&Number.isFinite(n.g)&&Number.isFinite(n.b)).map(n=>({r:Math.max(0,n.r),g:Math.max(0,n.g),b:Math.max(0,n.b)})),a=s.hotColor&&Number.isFinite(s.hotColor.r)&&Number.isFinite(s.hotColor.g)&&Number.isFinite(s.hotColor.b)?{r:Math.max(0,s.hotColor.r),g:Math.max(0,s.hotColor.g),b:Math.max(0,s.hotColor.b)}:void 0;t.INITIAL_FILL={mode:s.mode==="energy"?"energy":"palette",hotColor:a,colors:o&&o.length>0?o:void 0,intensity:s.intensity!==void 0&&Number.isFinite(s.intensity)?Math.max(.05,s.intensity):void 0,scale:s.scale!==void 0&&Number.isFinite(s.scale)?Math.max(.1,s.scale):void 0,contrast:s.contrast!==void 0&&Number.isFinite(s.contrast)?te(s.contrast):void 0,swirl:s.swirl!==void 0&&Number.isFinite(s.swirl)?Math.max(0,s.swirl):void 0}}if(r.velocityDissipation!==void 0&&(t.VELOCITY_DISSIPATION=r.velocityDissipation),r.advectionScheme!==void 0&&(t.ADVECTION_SCHEME=r.advectionScheme==="maccormack"?"maccormack":"semilagrangian"),r.maxTimeStep!==void 0&&(t.MAX_TIME_STEP=Math.max(.001,r.maxTimeStep)),r.substeps!==void 0&&(t.SUBSTEPS=Math.max(1,Math.min(8,Math.floor(r.substeps)))),r.viscosity!==void 0&&(t.VISCOSITY=Math.max(0,r.viscosity)),r.viscosityIterations!==void 0&&(t.VISCOSITY_ITERATIONS=Math.max(0,Math.min(40,Math.floor(r.viscosityIterations)))),r.wallFriction!==void 0&&(t.WALL_FRICTION=Math.max(0,Math.min(1,r.wallFriction))),r.wallFrictionWidth!==void 0&&(t.WALL_FRICTION_WIDTH=Math.max(0,Math.min(4,r.wallFrictionWidth))),r.pressure!==void 0&&(t.PRESSURE=r.pressure),r.pressureIterations!==void 0&&(t.PRESSURE_ITERATIONS=r.pressureIterations),r.autoPerformance!==void 0&&(t.AUTO_PERFORMANCE=r.autoPerformance),r.autoPerformanceTargetFrameMs!==void 0&&Number.isFinite(r.autoPerformanceTargetFrameMs)&&(t.AUTO_PERFORMANCE_TARGET_FRAME_MS=Math.max(1,Math.min(1e3,r.autoPerformanceTargetFrameMs))),r.autoPerformanceMinPressureIterations!==void 0&&(t.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS=Math.max(0,Math.floor(r.autoPerformanceMinPressureIterations))),r.autoPerformanceMinSubsteps!==void 0&&(t.AUTO_PERFORMANCE_MIN_SUBSTEPS=Math.max(1,Math.min(8,Math.floor(r.autoPerformanceMinSubsteps)))),r.curl!==void 0&&(t.CURL=r.curl),r.vorticityAdaptive!==void 0&&(t.VORTICITY_ADAPTIVE=te(r.vorticityAdaptive)),r.splatRadius!==void 0&&(t.SPLAT_RADIUS=r.splatRadius),r.splatForce!==void 0&&(t.SPLAT_FORCE=r.splatForce),r.shading!==void 0&&(t.SHADING=r.shading),r.specular!==void 0&&(t.SPECULAR=te(r.specular)),r.refraction!==void 0&&(t.REFRACTION=te(r.refraction)),r.colorful!==void 0&&(t.COLORFUL=r.colorful),r.colorUpdateSpeed!==void 0&&(t.COLOR_UPDATE_SPEED=r.colorUpdateSpeed),r.maxFps===null?t.MAX_FPS=0:r.maxFps!==void 0&&r.maxFps>=0&&(t.MAX_FPS=r.maxFps),r.paused!==void 0&&(t.PAUSED=r.paused),r.backColor!==void 0&&(t.BACK_COLOR=r.backColor),r.initialBackColor!==void 0&&(t.INITIAL_BACK_COLOR=r.initialBackColor===null?null:r.initialBackColor),r.initialBackColorDuration!==void 0&&(t.INITIAL_BACK_COLOR_DURATION=Number.isFinite(r.initialBackColorDuration)&&r.initialBackColorDuration>0?r.initialBackColorDuration:0),r.transparent!==void 0&&(t.TRANSPARENT=r.transparent),r.clipBackColor!==void 0&&(t.CLIP_BACK_COLOR=r.clipBackColor),r.minContrast!==void 0&&(t.MIN_CONTRAST=Number.isFinite(r.minContrast)?Math.min(21,Math.max(0,r.minContrast)):0),(r.contrastMode==="floor"||r.contrastMode==="outline")&&(t.CONTRAST_MODE=r.contrastMode),r.contrastColor!==void 0&&(t.CONTRAST_COLOR=r.contrastColor??null),(r.toneMapping==="neutral"||r.toneMapping==="agx"||r.toneMapping==="none")&&(t.TONE_MAPPING=r.toneMapping),r.bloom!==void 0&&(t.BLOOM=r.bloom),r.bloomIterations!==void 0&&(t.BLOOM_ITERATIONS=r.bloomIterations),r.bloomResolution!==void 0&&(t.BLOOM_RESOLUTION=r.bloomResolution),r.bloomIntensity!==void 0&&(t.BLOOM_INTENSITY=r.bloomIntensity),r.bloomThreshold!==void 0&&(t.BLOOM_THRESHOLD=r.bloomThreshold),r.bloomSoftKnee!==void 0&&(t.BLOOM_SOFT_KNEE=r.bloomSoftKnee),r.sunrays!==void 0&&(t.SUNRAYS=r.sunrays),r.sunraysResolution!==void 0&&(t.SUNRAYS_RESOLUTION=r.sunraysResolution),r.sunraysWeight!==void 0&&(t.SUNRAYS_WEIGHT=r.sunraysWeight),r.initialSplatCountMin!==void 0&&(t.INITIAL_SPLAT_MIN=i(r.initialSplatCountMin,nt)),r.initialSplatCountMax!==void 0&&(t.INITIAL_SPLAT_MAX=i(r.initialSplatCountMax,nt)),r.initialSplatCount!==void 0&&(t.INITIAL_SPLAT_MIN=i(r.initialSplatCount,nt),t.INITIAL_SPLAT_MAX=t.INITIAL_SPLAT_MIN),r.initialSplatRadius!==void 0&&(t.INITIAL_SPLAT_RADIUS=r.initialSplatRadius===null||!(r.initialSplatRadius>0)?null:r.initialSplatRadius),r.initialSplatDensity!==void 0&&(t.INITIAL_SPLAT_DENSITY=r.initialSplatDensity===null||!(r.initialSplatDensity>0)?null:r.initialSplatDensity),r.initialSplatIntensity!==void 0&&(t.INITIAL_SPLAT_INTENSITY=r.initialSplatIntensity===null||!Number.isFinite(r.initialSplatIntensity)||r.initialSplatIntensity<=0?null:Math.min(20,Math.max(.1,r.initialSplatIntensity))),(r.initialSplatDistribution==="random"||r.initialSplatDistribution==="stratified")&&(t.INITIAL_SPLAT_DISTRIBUTION=r.initialSplatDistribution),r.pointerInput!==void 0&&(t.POINTER_INPUT=r.pointerInput),r.pointerTarget!==void 0&&(t.POINTER_TARGET=r.pointerTarget),r.splatOnHover!==void 0&&(t.SPLAT_ON_HOVER=r.splatOnHover),r.splatOnClick!==void 0&&(t.SPLAT_ON_CLICK=r.splatOnClick),r.hoverDwellDelay!==void 0&&(t.HOVER_DWELL_DELAY=r.hoverDwellDelay===null||!(r.hoverDwellDelay>0)?null:r.hoverDwellDelay),r.hoverDwellDuration!==void 0&&Number.isFinite(r.hoverDwellDuration)&&r.hoverDwellDuration>=0&&(t.HOVER_DWELL_DURATION=r.hoverDwellDuration),r.seed!==void 0&&(t.SEED=r.seed>>>0),r.requireHardwareAcceleration!==void 0&&(t.REQUIRE_HARDWARE_ACCELERATION=r.requireHardwareAcceleration),r.autoSplatRate!==void 0&&(t.AUTO_SPLAT_RATE=r.autoSplatRate),r.autoSplatCount!==void 0&&(t.AUTO_SPLAT_COUNT=i(r.autoSplatCount,Cr)),r.autoSplatColor!==void 0&&(t.AUTO_SPLAT_COLOR=r.autoSplatColor),r.autoSplatVelocityX!==void 0&&(t.AUTO_SPLAT_VELOCITY_X=r.autoSplatVelocityX),r.autoSplatVelocityY!==void 0&&(t.AUTO_SPLAT_VELOCITY_Y=r.autoSplatVelocityY),r.autoSplatCenterY!==void 0&&(t.AUTO_SPLAT_CENTER_Y=Math.max(0,Math.min(1,r.autoSplatCenterY))),r.autoSplatCenterX!==void 0&&(t.AUTO_SPLAT_CENTER_X=Math.max(0,Math.min(1,r.autoSplatCenterX))),r.autoSplatEvenX!==void 0&&(t.AUTO_SPLAT_EVEN_X=r.autoSplatEvenX),r.autoSplatSwirl!==void 0&&(t.AUTO_SPLAT_SWIRL=r.autoSplatSwirl),r.autoSplatBandHeight!==void 0&&(t.AUTO_SPLAT_BAND_HEIGHT=r.autoSplatBandHeight),r.autoSplatBandWidth!==void 0&&(t.AUTO_SPLAT_BAND_WIDTH=r.autoSplatBandWidth),r.containerShape!==void 0&&(t.CONTAINER_SHAPE=r.containerShape??null),r.glass!==void 0&&(t.GLASS=r.glass),r.glassThickness!==void 0&&(t.GLASS_THICKNESS=r.glassThickness),r.glassRefraction!==void 0&&(t.GLASS_REFRACTION=r.glassRefraction),r.glassReflectivity!==void 0&&(t.GLASS_REFLECTIVITY=r.glassReflectivity),r.glassChromatic!==void 0&&(t.GLASS_CHROMATIC=r.glassChromatic),r.reveal!==void 0&&(t.REVEAL=r.reveal),r.revealSensitivity!==void 0&&(t.REVEAL_SENSITIVITY=r.revealSensitivity),r.revealCurve!==void 0&&(t.REVEAL_CURVE=r.revealCurve),r.revealCoverColor!==void 0&&(t.REVEAL_COVER_COLOR=r.revealCoverColor),r.revealCoverImageUrl!==void 0&&(t.REVEAL_COVER_IMAGE_URL=r.revealCoverImageUrl||null),r.revealCoverFit!==void 0){if(r.revealCoverFit!=="cover"&&r.revealCoverFit!=="contain"&&r.revealCoverFit!=="tile")throw new RangeError(`svelte-fluid: unknown revealCoverFit "${String(r.revealCoverFit)}"`);t.REVEAL_COVER_FIT=r.revealCoverFit}return r.revealCoverScale!==void 0&&(t.REVEAL_COVER_SCALE=Math.max(.01,r.revealCoverScale)),r.revealAccentColor!==void 0&&(r.revealAccentColor===null?(t.REVEAL_ACCENT_COLOR=he.REVEAL_ACCENT_COLOR,t.REVEAL_HAS_ACCENT_COLOR=!1):(t.REVEAL_ACCENT_COLOR=r.revealAccentColor,t.REVEAL_HAS_ACCENT_COLOR=!0)),r.revealFringeColor!==void 0&&(r.revealFringeColor===null?(t.REVEAL_FRINGE_COLOR=he.REVEAL_FRINGE_COLOR,t.REVEAL_HAS_FRINGE_COLOR=!1):(t.REVEAL_FRINGE_COLOR=r.revealFringeColor,t.REVEAL_HAS_FRINGE_COLOR=!0)),r.distortion!==void 0&&(t.DISTORTION=r.distortion),r.distortionPower!==void 0&&(t.DISTORTION_POWER=r.distortionPower),r.distortionField!==void 0&&(Gi(r.distortionField),t.DISTORTION_FIELD=r.distortionField),r.distortionImageUrl!==void 0&&(t.DISTORTION_IMAGE_URL=r.distortionImageUrl??null),r.distortionFit!==void 0&&(t.DISTORTION_FIT=r.distortionFit),r.distortionScale!==void 0&&(t.DISTORTION_SCALE=r.distortionScale),r.distortionBleedX!==void 0&&(t.DISTORTION_BLEED_X=Math.max(0,Math.min(.5,r.distortionBleedX))),r.distortionBleedY!==void 0&&(t.DISTORTION_BLEED_Y=Math.max(0,Math.min(.5,r.distortionBleedY))),r.openBoundary!==void 0&&(t.OPEN_BOUNDARY=r.openBoundary),r.sticky!==void 0&&(t.STICKY=r.sticky),r.stickyMask!==void 0&&(t.STICKY_MASK=r.stickyMask??null),r.stickyStrength!==void 0&&(t.STICKY_STRENGTH=r.stickyStrength),r.stickyPressure!==void 0&&(t.STICKY_PRESSURE=r.stickyPressure),r.stickyAmplify!==void 0&&(t.STICKY_AMPLIFY=r.stickyAmplify),r.obstructions!==void 0&&(t.OBSTRUCTIONS=r.obstructions??null),r.obstructionColor!==void 0&&(t.OBSTRUCTION_COLOR=r.obstructionColor??null),r.flow!==void 0&&(qo(r.flow),t.FLOW=r.flow??null),xo(t.FLOW),t}function gi(r,e){return!r&&!e?!0:!r||!e?!1:r.width===e.width&&r.height===e.height&&(r.scale??null)===(e.scale??null)&&(r.version??null)===(e.version??null)&&r.data===e.data}function Ko(r,e){if(!r&&!e)return!0;if(!r||!e||r.kind!==e.kind)return!1;if(r.kind==="grid"&&e.kind==="grid"){const t=Object.keys(r.scalars??{}).sort(),i=Object.keys(e.scalars??{}).sort();return gi(r.velocity,e.velocity)&&t.length===i.length&&t.every((s,o)=>s===i[o]&&gi(r.scalars?.[s],e.scalars?.[s]))}return!1}function le(r,e){const t=r??e?.[0]?.name??"temperature";if(t==="temperature")return 0;if(t==="ink")return 1;const i=e?.findIndex(s=>s.name===t)??-1;return i>=0?Math.min(i,2):2}function Je(r){return!!r?.outlets?.some(e=>e.clearVelocity&&e.velocity==="relax")}function Ot(r){return r?!!(r.visualization?.emission||r.scalarFields&&r.scalarFields.length>0||r.visualization?.colorBy==="temperature"||r.visualization?.colorBy==="scalar"||r.sources?.some(e=>e.scalars&&Object.keys(e.scalars).length>0)||r.forces?.some(e=>e.kind==="buoyancy")||r.prescribed&&r.prescribed.kind==="grid"&&r.prescribed.scalars):!1}function qo(r){const e=(s,o)=>{if(s!==void 0&&(!Number.isFinite(s)||s<0))throw new RangeError(`svelte-fluid: ${o} must be finite and non-negative`)};if(r?.walls!==void 0&&r.walls!=="free-slip"&&r.walls!=="no-slip")throw new RangeError("svelte-fluid: invalid flow.walls");for(const s of r?.scalarFields??[]){if(e(s.diffusivity,"diffusivity"),e(s.radiativeCooling,"radiativeCooling"),s.diffusionIterations!==void 0&&(!Number.isInteger(s.diffusionIterations)||s.diffusionIterations<1))throw new RangeError("svelte-fluid: diffusionIterations must be a positive integer");if(s.temperatureRatio!==void 0&&(!Number.isFinite(s.temperatureRatio)||s.temperatureRatio<1.01))throw new RangeError("svelte-fluid: temperatureRatio must be at least 1.01");if(s.wall!==void 0&&s.wall!=="insulated"&&s.wall!=="isothermal")throw new RangeError("svelte-fluid: invalid thermal wall")}for(const s of r?.outlets??[]){if(s.velocity!==void 0&&s.velocity!=="damp"&&s.velocity!=="relax")throw new RangeError("svelte-fluid: outlet.velocity must be damp or relax");if(s.relaxRate!==void 0&&(!Number.isFinite(s.relaxRate)||s.relaxRate<=0))throw new RangeError("svelte-fluid: outlet.relaxRate must be finite and positive")}for(const s of r?.forces??[]){if(s.kind!=="disturbance")continue;if(!Number.isFinite(s.acceleration)||s.acceleration<0)throw new RangeError("svelte-fluid: disturbance.acceleration must be finite and non-negative");if(!Number.isFinite(s.correlationTime)||s.correlationTime<=0)throw new RangeError("svelte-fluid: disturbance.correlationTime must be finite and positive");if(!Number.isFinite(s.scale)||s.scale<=0)throw new RangeError("svelte-fluid: disturbance.scale must be finite and positive");if(s.seed!==void 0&&(!Number.isInteger(s.seed)||s.seed<0||s.seed>65535))throw new RangeError("svelte-fluid: disturbance.seed must be an integer in 0–65535");const o=s.region;if(o!==void 0&&(!o||![o.x,o.y,o.width,o.height].every(Number.isFinite)||o.width<=0||o.height<=0||o.x<0||o.y<0||o.x+o.width>1||o.y+o.height>1))throw new RangeError("svelte-fluid: disturbance.region must be a positive rectangle inside [0, 1]")}const t=r?.visualization?.absorption,i=r?.visualization?.emission;if(t){if(i)throw new RangeError("svelte-fluid: absorption and emission are mutually exclusive");if(!Array.isArray(t.absorbance)||t.absorbance.length!==3)throw new RangeError("svelte-fluid: absorption requires three RGB absorbance vectors");for(const s of[...t.absorbance,t.backlight??{r:1,g:1,b:1}])if(!s||![s.r,s.g,s.b].every(o=>Number.isFinite(o)&&o>=0))throw new RangeError("svelte-fluid: absorption RGB must be finite and non-negative")}if(i&&(e(i.intensity,"emission.intensity"),e(i.excitation,"emission.excitation"),!Number.isFinite(i.intensity)||!Number.isFinite(i.excitation)||!i.scalar))throw new RangeError("svelte-fluid: emission requires scalar, intensity and excitation");for(const s of r?.sources??[])if(cr(s),!!s.inflow){e(s.rate,"inflow.rate");for(const o of Object.values(s.scalars??{}))e(o,"inflow scalar");for(const o of Object.values(s.dye??{}))e(o,"inflow dye")}}function ct(r){return(r?.scalarFields??[]).filter(e=>e.diffusivity!==void 0||e.wall!==void 0||e.radiativeCooling!==void 0||e.temperatureRatio!==void 0||r?.visualization?.emission?.scalar===e.name)}function Be(r){return ct(r).length>0||!!r?.visualization?.emission}function at(r){return!!r?.scalarFields?.some(e=>e.diffusivity!==void 0)}function ce(r){return!!r.FLOW?.visualization?.emission&&!r.REVEAL&&!r.DISTORTION}function Q(r){return!!r.FLOW?.visualization?.absorption&&!r.REVEAL&&!r.DISTORTION}function q(r){return ce(r)||Q(r)}function jo(r,e){const t=r?.dissipation??e;return r?.advection==="low-dissipation"?t*.35:t}function te(r){return Math.max(0,Math.min(1,r))}function Jo(r,e,t){return Math.min(r,e*t)}function _t(r,e,t,i,s=he.SIM_RESOLUTION){const o=Math.min(t,i);return r*e*Math.max(t,i)*(o/s)}function Qo(r,e,t,i=he.SIM_RESOLUTION){const s=Math.min(e,t);return s<=0?r:r*Math.min(1,i/s)}const pi=60,yi=1/60,Si=330672,Ti=`#version 300 es
in vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }`,xi=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D source;
uniform vec2 outputSize;
out vec4 result;
void main() {
	vec2 n = vec2(textureSize(source, 0));
	vec2 lo = floor(gl_FragCoord.xy) * n / outputSize;
	vec2 hi = (floor(gl_FragCoord.xy) + 1.0) * n / outputSize;
	vec2 sum = vec2(0.0);
	// Exact area/box average of piecewise-constant texels, including fractional edges.
	// Explicit texelFetch avoids hardware linear-filter and extension dependence.
	for (int y = int(floor(lo.y)); y < int(ceil(hi.y)); y++) {
		for (int x = int(floor(lo.x)); x < int(ceil(hi.x)); x++) {
			vec2 w = max(vec2(0.0), min(hi, vec2(x + 1, y + 1)) - max(lo, vec2(x, y)));
			sum += texelFetch(source, clamp(ivec2(x, y), ivec2(0), ivec2(n) - 1), 0).xy * w.x * w.y;
		}
	}
	// Advection traces dt * velocity * simTexelSize: normalize each axis separately.
	result = vec4(sum / ((hi.x - lo.x) * (hi.y - lo.y)) / n, 0.0, 0.0);
}`;class Zo{canvas;gl;ext;host=null;hostInstance;glDepth=0;ownSlot=!1;preferSharedContext;lastPresent=Promise.resolve();failed=!1;config;rng;openingPresetSplats;vertexBuffer;indexBuffer;blit;baseVertexShader;baseVertexShader300=null;blurVertexShader;fragmentShaders=[];blurProgram;copyProgram;clearProgram;bloomPrefilterProgram;bloomBlurProgram;bloomFinalProgram;sunraysMaskProgram;sunraysProgram;splatProgram;advectionProgram;advectionMacCormackProgram;dyeAdvectionMacCormackProgram;initialFillProgram;ambientDriftProgram;divergenceProgram;curlProgram;vorticityProgram;viscosityProgram;viscosityJacobi2Program;wallFrictionProgram;pressureProgram;pressureJacobi2Program;gradientSubtractProgram;settleMaxProgram;pointerSplatProgram;pointerSplatFailed=!1;pointerSegBuf=new Float32Array(Pt*4);pointerVelBuf=new Float32Array(Pt*2);flowSourceProgram;thermalAdvectionProgram;thermalAdvectionMrtProgram;thermalCopyProgram;scalarDiffusionProgram;scalarDiffusionExtractProgram;scalarDiffusionMergeProgram;scalarRadiationProgram;emissionProgram;flowOutletProgram;flowOutletReduceProgram;flowOutletRelaxProgram;outletReduceChains=[[],[]];flowForceProgram;flowDisturbanceProgram;tracerPrograms={};tracerVertices={};tracers=null;tracerFailure=null;tracerWarned=!1;tracerDisplayMaterial=null;prescribedFieldProgram;displayMaterial;applyMaskProgram;solidMaskFromCoverageProgram;solidNeighborsFromMaskProgram;glassProgram;revealCoverTexture=null;revealCoverImgRatio=1;revealCoverLoadedUrl=null;revealCoverReady=!1;revealCoverTextureW=0;revealCoverTextureH=0;distortionTexture=null;distortionImgRatio=1;distortionLoadedUrl=null;distortionTextureW=0;distortionTextureH=0;accelPrev=null;accelValid=!1;accelSnapTime=0;lastStepDt=1/60;prescribedVelocityTexture=null;prescribedVelocityScale=1;prescribedScalarTexture=null;prescribedScalarScale=1;maskTexture=null;maskData=null;maskW=0;maskH=0;maskAreaFractionCache=1;maskCanvas=null;maskCanvasCtx=null;maskPathProbe=null;jumpFlood=null;containerSdf=null;obstructionSdf=null;stickyMaskTexture=null;stickyFallbackTexture=null;stickyMaskW=0;stickyMaskH=0;obstructionMaskTexture=null;obstructionMaskData=null;obstructionMaskW=0;obstructionMaskH=0;solidMaskTexture=null;solidMaskFBO=null;solidMaskData=null;solidMaskW=0;solidMaskH=0;solidNeighborTexture=null;solidNeighborFBO=null;solidClearanceTexture=null;dye;dyeFloat=!1;velocity;velocitySource;divergence;curlFBO;settleVelocityChain=[];settleDyeChain=[];settlePbo=null;velocitySnapshotTarget=null;velocitySnapshotProgram=null;velocitySnapshotEpoch=0;velocitySnapshotSequence=0;velocitySnapshotSlots=[];settleProbe=null;settleEpoch=0;settlePixels=new Float32Array(8);settleBytes=new Uint8Array(8);settleByteTargets=new WeakSet;lockProbe=null;lockPbo=null;lockPixels=new Float32Array(4);lockBytes=new Uint8Array(4);lockEpoch=0;lockCheckFrames=0;manualDecayLock=!1;targetDecayLock=!1;colorRampBuffer=new Float32Array(24);initialFillPaletteBuffer=new Float32Array(18);canReadSettleFloat(){return this.ext.isWebGL2&&this.gl.getExtension("EXT_color_buffer_float")!==null}pressure;scalar=null;scalarFloat=!1;scalarRhs=null;scalarDiffusionRhs=null;scalarDiffusion=null;scalarAdvected=null;dyeAdvected=null;thermalMrtFbo=null;pairThermalAdvection=!1;emission=null;bloom=null;bloomFramebuffers=[];sunrays=null;sunraysTemp=null;sceneFBO=null;ditheringTexture;pointers=[Qt()];pendingRandomSplats=0;lastUpdateTime=0;lastFrameDt=Qe;resetPointerDtOnNextFrame=!1;engineStartTime=0;simTime=0;deterministicMode=!1;colorUpdateTimer=0;autoSplatTimer=0;stopFrames=null;fps=null;disposed=!1;pointerListenersInstalled=!1;rafRunning=!1;normalizedBackColor={r:0,g:0,b:0};normalizedInitialBackColor=null;activeBackColor={r:0,g:0,b:0};contextLost=!1;dyeMayContainContent=!1;solverMayContainContent=!1;renderDirty=!0;presentationGate=Zs();flowSourceBatchKind=new Int32Array(X);flowSourceBatchProfile=new Int32Array(X);flowSourceBatchFrom=new Float32Array(X*2);flowSourceBatchTo=new Float32Array(X*2);flowSourceBatchRect=new Float32Array(X*4);flowSourceBatchColor=new Float32Array(X*3);flowSourceBatchRadius=new Float32Array(X);flowSourceBatchInflow=new Float32Array(X);flowSourceBatchRate=new Float32Array(X);flowSourceBatchChannels=new Float32Array(X*3);flowSourceBatchDose=new Float32Array(X);flowOutletBatchEdge=new Int32Array(Ce);flowOutletBatchFrom=new Float32Array(Ce);flowOutletBatchTo=new Float32Array(Ce);flowOutletBatchWidth=new Float32Array(Ce);autoStart=!0;still=!1;settled=!1;settleFrames=0;settleQuietChecks=0;settleInterval=qe;onFrameError;benchmarkInstrument=!1;benchmarkForceCpu=!1;performanceEmaMs=0;performanceTier="none";performanceMsSinceLastChange=0;performanceContinuousOverloadMs=0;performanceLastAction="none";performancePressureIterations=0;performanceSubsteps=1;useMacCormack=!1;contrastFloorFor=null;contrastFloorUniform=[0,0,-1,2];contrastRefUniform={r:0,g:0,b:0};contrastOutlineUniform=[0,0,0];contrastOutlinePx=0;contrastDevicePx=0;readbackUint8Buffer=new Uint8Array(0);readbackFloatBuffer=new Float32Array(0);profiler=null;flowOutletBatchKeep=new Float32Array(Ce);onPointerDown=e=>this.handlePointerDown(e);onPointerMove=e=>this.handlePointerMove(e);onPointerUp=e=>this.handlePointerUp(e);userPaused=!1;onPointerLeave=e=>this.handlePointerLeave(e);onLostPointerCapture=e=>this.handlePointerUp(e);onWindowBlur=()=>this.clearPressedPointers();onDocumentPointerLeave=()=>this.clearHoverPointer();onContextLost=e=>this.handleContextLost(e);onContextRestored=()=>this.handleContextRestored();tick=e=>this.update(e);constructor(e){this.canvas=e.canvas,this.hostInstance={canvas:this.canvas,onContextLost:()=>this.handleContextLost(),onContextRestored:()=>this.handleContextRestored()};const t=e.config?.seed??Oi();this.config=zi({...e.config,seed:t},he),this.resetPerformanceGovernor(),this.openingPresetSplats=(e.config?.presetSplats??[]).map(s=>({...s,color:{...s.color}})),this.benchmarkInstrument=!!e.instrument,this.benchmarkForceCpu=e.instrument==="cpu",e.advectionScheme!==void 0&&(this.config.ADVECTION_SCHEME=e.advectionScheme),this.autoStart=e.autoStart??!0,this.preferSharedContext=!!e.preferSharedContext,this.onFrameError=e.onFrameError,this.deterministicMode=!this.autoStart,this.normalizedBackColor=Ne(this.config.BACK_COLOR),this.normalizedInitialBackColor=this.config.INITIAL_BACK_COLOR?Ne(this.config.INITIAL_BACK_COLOR):null,this.rng=ii(this.config.SEED);const i=this.benchmarkInstrument?performance.now():0;try{this.acquireContext(),this.initBenchmarkProfiler(),this.profiler?.recordLifecycle("contextCreate",performance.now()-i),this.contextLost||this.withGl(()=>{this.clearGlErrors(),this.profileLifecycle("shaderCompile",()=>this.compileShaders()),this.startPrograms(),e.deferInit&&!this.programsLinked()?this.initPending=!0:this.completeInit("construction")}),this.config.POINTER_INPUT&&this.installPointerListeners(),this.host||(this.canvas.addEventListener("webglcontextlost",this.onContextLost),this.canvas.addEventListener("webglcontextrestored",this.onContextRestored)),this.autoStart&&!this.contextLost&&this.startRaf(),this.fps=Vo(this.canvas)}catch(s){const o=this.host?null:this.gl;throw this.dispose(),o?.getExtension("WEBGL_lose_context")?.loseContext(),s}}completeInit(e){this.profileLifecycle("programLink",()=>this.finishPrograms()),this.profileLifecycle("initialAllocation",()=>this.allocateResources()),this.checkGlErrors(e),this.config.DISTORTION_IMAGE_URL&&this.loadDistortionImage(this.config.DISTORTION_IMAGE_URL),this.config.REVEAL_COVER_IMAGE_URL&&this.loadRevealCoverImage(this.config.REVEAL_COVER_IMAGE_URL),this.replayOpeningScene()}ensureReady(){this.initPending&&(this.initPending=!1,this.withGl(()=>this.completeInit("construction")))}allocateResources(){this.ditheringTexture=br(this.gl,()=>this.invalidateRender(),e=>{this.withGl(e)}),this.initDistortionFallback(),this.updateKeywords(),this.initDyeFramebuffers("fresh"),this.initSimulationFramebuffers("fresh"),this.initPostprocessFramebuffers("fresh"),this.initMaskTexture(),this.initStickyMaskTexture(),this.initObstructionMaskTexture(),this.initSolidMaskTexture(),this.initSolidDerivedTextures(),this.initPrescribedGridTextures(),this.initGlassFramebuffer(),this.initTracers()}withGl(e){if(this.disposed)return;this.ensureReady();const t=this.host;if(!t||this.glDepth>0)return e();let i;this.glDepth++;try{t.run(this.hostInstance,s=>{s.clearColor(0,0,0,1),i=e()})}finally{this.glDepth--}return i}clearGlErrors(){if(!this.host)return;const e=this.gl;for(let t=0;t<16&&e.getError()!==e.NO_ERROR;t++);}checkGlErrors(e){if(!this.host)return;const t=this.gl,i=t.getError();if(!(i===t.NO_ERROR||i===t.CONTEXT_LOST_WEBGL))throw this.clearGlErrors(),new Error(`svelte-fluid: GL error 0x${i.toString(16)} during ${e}`)}failTransition(e){this.failed=!0,this.stopRaf(),Ie(this.onFrameError,"onFrameError",e)}transition(e,t){if(!this.host){t();return}try{this.withGl(()=>{this.clearGlErrors(),t(),this.checkGlErrors(e)})}catch(i){this.failTransition(i)}}present(){this.fps&&this.fps.p++,this.host&&(this.lastPresent=this.host.present(this.hostInstance))}bufferWidth(){const e=Math.max(1,this.canvas.width);return this.host?this.glDepth>0?Math.min(e,this.gl.drawingBufferWidth):e:this.gl.drawingBufferWidth}bufferHeight(){const e=Math.max(1,this.canvas.height);return this.host?this.glDepth>0?Math.min(e,this.gl.drawingBufferHeight):e:this.gl.drawingBufferHeight}get sharedContext(){return this.host!==null}presented(){return this.lastPresent}hasPressedPointer(){for(const e of this.pointers)if(e.pressed)return!0;return!1}currentDensityDissipation(){const e=this.config.REVEAL||this.config.STICKY;if(this.manualDecayLock)return e?1:0;let t;if(this.targetDecayLock)t=e?1:0;else{const i=this.config.INITIAL_DENSITY_DISSIPATION_DURATION;if(i<=0)t=this.config.DENSITY_DISSIPATION;else{const s=this.simTime;if(s>=i)t=this.config.DENSITY_DISSIPATION;else{const o=Math.max(0,Math.min(1,s/i));let a=o;if(this.config.INITIAL_DENSITY_DISSIPATION_CURVE==="easeOut")a=1-(1-o)*(1-o);else if(this.config.INITIAL_DENSITY_DISSIPATION_CURVE==="exp"){const n=Math.exp(-4.6);a=1-(Math.exp(-4.6*o)-n)/(1-n)}else this.config.INITIAL_DENSITY_DISSIPATION_CURVE==="step"&&(a=0);t=this.config.INITIAL_DENSITY_DISSIPATION*(1-a)+this.config.DENSITY_DISSIPATION*a}}}return!e&&this.config.INTERACTION_DENSITY_DISSIPATION!==null&&this.config.POINTER_MODE!=="stir"&&this.hasPressedPointer()?Math.max(t,this.config.INTERACTION_DENSITY_DISSIPATION):t}effectiveBackColor(e){if(!e)return this.activeBackColor.r=0,this.activeBackColor.g=0,this.activeBackColor.b=0,this.activeBackColor;const t=this.normalizedInitialBackColor,i=this.config.INITIAL_BACK_COLOR_DURATION;if(!t||!(i>0)||this.simTime>=i)return e;const s=Math.max(0,Math.min(1,this.simTime/i)),o=.35,a=s<=o?0:(s-o)/(1-o),n=a*a*(3-2*a);return this.activeBackColor.r=t.r+(e.r-t.r)*n,this.activeBackColor.g=t.g+(e.g-t.g)*n,this.activeBackColor.b=t.b+(e.b-t.b)*n,this.activeBackColor}splatTo(e,t,i,s,o,a=0,n=0,l=0){const c=this.gl;this.splatProgram.bind(),this.bindStickyMask(),c.uniform1i(this.splatProgram.uniforms.uStickyMask,7),c.uniform1f(this.splatProgram.uniforms.uStickyAmplify,a),c.uniform1i(this.splatProgram.uniforms.uTarget,e.read.attach(0)),c.uniform1f(this.splatProgram.uniforms.aspectRatio,this.canvas.width/this.canvas.height),c.uniform2f(this.splatProgram.uniforms.point,t,i),c.uniform3f(this.splatProgram.uniforms.color,s.r,s.g,s.b),c.uniform1f(this.splatProgram.uniforms.uDose,n),c.uniform1f(this.splatProgram.uniforms.uBlend,l),c.uniform1f(this.splatProgram.uniforms.radius,Ke(o,this.canvas.width/this.canvas.height)),this.blit(e.write),e.swap()}splat(e,t,i,s,o){const a=this.config.DYE_MIX_MODE==="paint"?.85:0;this.splatWithDose(e,t,i,s,o,Te,void 0,a)}stir(e,t,i,s,o){if(this.disposed||this.contextLost||this.failed||!Number.isFinite(e)||!Number.isFinite(t)||!Number.isFinite(i)||!Number.isFinite(s))return;const n=(o!==void 0&&Number.isFinite(o)&&o>0?o:this.config.STIR_RADIUS??this.config.SPLAT_RADIUS)/100;!Number.isFinite(n)||n<=0||(this.wake(),this.cancelSettleProbe(),this.solverMayContainContent=!0,this.withGl(()=>{this.splatTo(this.velocity,e,t,{r:i,g:s,b:0},n,0)}),this.invalidateRender())}lockDecay(){this.disposed||(this.manualDecayLock=!0,this.cancelLockProbe(),this.invalidateRender())}unlockDecay(){this.disposed||(this.manualDecayLock=!1,this.targetDecayLock=!1,this.cancelLockProbe(),this.cancelSettleProbe(),this.wake(),this.invalidateRender())}get effectiveDensityDissipation(){return this.currentDensityDissipation()}get isDecayLocked(){const e=this.config.REVEAL||this.config.STICKY?1:0;return this.currentDensityDissipation()===e}reseed(){this.disposed||this.contextLost||this.failed||(this.cancelSettleProbe(),this.cancelLockProbe(),this.manualDecayLock=!1,this.targetDecayLock=!1,this.wake(),this.withGl(()=>{const e=this.gl;e.disable(e.BLEND);const t=i=>{i&&(this.clearProgram.bind(),e.uniform1i(this.clearProgram.uniforms.uTexture,i.read.attach(0)),e.uniform1f(this.clearProgram.uniforms.value,0),this.blit(i.write),i.swap(),e.uniform1i(this.clearProgram.uniforms.uTexture,i.read.attach(0)),e.uniform1f(this.clearProgram.uniforms.value,0),this.blit(i.write),i.swap())};t(this.velocity),t(this.pressure),t(this.dye),t(this.scalar),this.replayOpeningScene()}),this.still&&this.withGl(()=>{this.settleSteps(),this.renderOnce()}))}splatWithDose(e,t,i,s,o,a,n,l=0){if(this.disposed||this.contextLost||this.failed||!Ir(e,t,i,s,o))return;this.wake(),this.cancelSettleProbe();const c=(n??this.config.SPLAT_RADIUS)/100;!Number.isFinite(c)||c<=0||(this.solverMayContainContent=!0,this.withGl(()=>{this.splatTo(this.velocity,e,t,{r:i,g:s,b:0},c,0),this.dyeMayContainContent=!0,this.splatTo(this.dye,e,t,o,c,this.config.STICKY?this.config.STICKY_AMPLIFY:0,a,l)}),this.invalidateRender())}randomSplats(e){this.disposed||(this.wake(),this.pendingRandomSplats=Mr(this.pendingRandomSplats,e))}pause(){this.cancelSettleProbe(),this.settled=!1,this.userPaused=!0,!(!this.rafRunning||this.disposed)&&(this.stopRaf(),this.resetPerformanceGovernor())}resume(){this.cancelSettleProbe(),this.settled=!1,this.userPaused=!1,this.settleFrames=0,this.settleQuietChecks=0,!(this.rafRunning||this.disposed||this.contextLost||this.still||this.failed)&&(this.lastUpdateTime=performance.now(),this.resetPointerDtOnNextFrame=!0,this.startRaf())}settleStill(){this.ensureReady(),!this.disposed&&(this.stopRaf(),this.resetPerformanceGovernor(),this.still=!0,!(this.contextLost||this.failed)&&this.withGl(()=>{this.settleSteps(),this.renderOnce()}))}endStill(){this.still&&(this.still=!1,this.resume())}settleSteps(){const e=this.deterministicMode;this.deterministicMode=!0,this.simTime=0;const t=this.config.INITIAL_BACK_COLOR?this.config.INITIAL_BACK_COLOR_DURATION:0,i=Math.max(this.config.INITIAL_FILL||(this.config.INITIAL_SPLAT_INTENSITY??1)>1?this.config.INITIAL_DENSITY_DISSIPATION_DURATION:0,t),s=i>0?Math.min(240,Math.max(pi,Math.ceil((i+.15)/yi))):pi;try{this.advance(s,yi)}finally{this.deterministicMode=e}}renderOnce(){this.ensureReady(),!(this.disposed||this.contextLost||this.failed||this.rafRunning||!this.renderDirty)&&(this.renderCore(null),this.renderDirty=!1)}resize(e,t){if(this.ensureReady(),this.disposed||!Number.isFinite(e)||!Number.isFinite(t))return!1;const i=this.contextLost?null:this.gl.getParameter(this.gl.MAX_VIEWPORT_DIMS),s=Kt(e,t,i?Number(i[0]):e,i?Number(i[1]):t),o=s.width,a=s.height,n=this.canvas.width,l=this.canvas.height;if(n===o&&l===a)return!1;const c=n*a!==o*l,u=!this.contextLost&&c&&this.tracers?this.withGl(()=>{const h=pe(this.gl,this.config.DYE_RESOLUTION,o,a);return this.tracers.prepareDepth(h.width,h.height)}):void 0;return this.cancelSettleProbe(),this.invalidateVelocitySnapshots(),this.canvas.width=o,this.canvas.height=a,this.presentationGate.reset(),this.invalidateRender(),this.wake(),this.contextLost||(this.transition("resize",()=>this.profileLifecycle("resize",()=>{try{c&&(this.initDyeFramebuffers("preserve"),this.initSimulationFramebuffers("preserve"),this.initPostprocessFramebuffers("preserve"),this.initMaskTexture(),this.initObstructionMaskTexture(),this.initSolidMaskTexture(),this.initSolidDerivedTextures(),this.initStickyMaskTexture()),this.initGlassFramebuffer(),this.tracers?.commitDepth(u)}finally{u&&this.tracers?.depth!==u&&y(this.gl,u)}})),this.still&&this.renderOnce()),!0}advance(e,t){if(this.ensureReady(),this.disposed||this.contextLost||this.failed||!Number.isFinite(e)||e<=0||t<=0)return;const i=Math.max(0,Math.floor(e));this.withGl(()=>{for(let s=0;s<i;s++){if(!this.profiler){this.step(t),this.shouldSimulateDye()&&this.checkDensityLockTarget();continue}this.profiler.beginFrame();try{this.profileGroup("solver",()=>{this.step(t),this.shouldSimulateDye()&&this.checkDensityLockTarget()})}finally{this.profiler.endFrame()}}}),this.invalidateRender()}readField(e,t={}){if(this.ensureReady(),this.disposed||this.contextLost)throw new Error("svelte-fluid: cannot readField while context is unavailable");const i=this.withGl(()=>this.readFieldInner(e,t));if(!i)throw new Error("svelte-fluid: cannot readField while context is unavailable");return i}queueVelocitySnapshot(e,t,i){if(this.ensureReady(),this.disposed||this.contextLost||this.failed)return!1;if(!Number.isSafeInteger(e)||e<0||!Number.isInteger(t)||t<1||t>96||!Number.isInteger(i)||i<1||i>60)throw new RangeError("svelte-fluid: snapshot needs a nonnegative integer tick and size 1..96 by 1..60");return this.withGl(()=>{if(!this.canReadSettleFloat())return!1;const s=this.gl;if(this.velocitySnapshotSlots.length===3&&this.velocitySnapshotSlots.every(l=>l.sync))return!1;const o=this.velocitySnapshotTarget;if((!o||o.width!==t||o.height!==i)&&(this.invalidateVelocitySnapshots(!0),this.velocitySnapshotTarget=O(s,t,i,s.RGBA32F,s.RGBA,s.FLOAT,s.NEAREST),s.checkFramebufferStatus(s.FRAMEBUFFER)!==s.FRAMEBUFFER_COMPLETE))return this.invalidateVelocitySnapshots(!0),!1;let a=this.velocitySnapshotSlots.find(l=>!l.sync);if(!a&&this.velocitySnapshotSlots.length===3)return!1;if(!a){const l=s.createBuffer();if(!l)throw new Error("svelte-fluid: velocity snapshot PBO allocation failed");a={buffer:l,sync:null,tick:0,sequence:0},this.velocitySnapshotSlots.push(a)}if(!this.velocitySnapshotProgram)if(this.host)this.velocitySnapshotProgram=this.host.program("fluid:velocitySnapshot",Ti,xi);else{const l=$(s,s.VERTEX_SHADER,Ti);let c=null;try{c=$(s,s.FRAGMENT_SHADER,xi),this.velocitySnapshotProgram=jt(s,l,c)}finally{s.deleteShader(l),c&&s.deleteShader(c)}}const n=this.velocitySnapshotProgram;s.disable(s.BLEND),s.disable(s.SCISSOR_TEST),s.colorMask(!0,!0,!0,!0),n.bind(),s.uniform1i(n.uniforms.source,this.velocity.read.attach(0)),s.uniform2f(n.uniforms.outputSize,t,i),this.blit(this.velocitySnapshotTarget);try{if(s.bindBuffer(s.PIXEL_PACK_BUFFER,a.buffer),s.bufferData(s.PIXEL_PACK_BUFFER,t*i*16,s.STREAM_READ),s.readBuffer(s.COLOR_ATTACHMENT0),s.readPixels(0,0,t,i,s.RGBA,s.FLOAT,0),a.sync=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0),!a.sync)throw new Error("svelte-fluid: velocity snapshot fence allocation failed");a.tick=e,a.sequence=this.velocitySnapshotSequence++,s.flush()}finally{s.bindBuffer(s.PIXEL_PACK_BUFFER,null),s.bindFramebuffer(s.FRAMEBUFFER,null)}return!0})??!1}pollVelocitySnapshot(){return this.disposed||this.contextLost||this.failed||!this.velocitySnapshotTarget?null:this.withGl(()=>{const e=this.gl,t=this.velocitySnapshotSlots.filter(n=>n.sync).sort((n,l)=>n.sequence-l.sequence)[0];if(!t||e.getSyncParameter(t.sync,e.SYNC_STATUS)!==e.SIGNALED)return null;const{width:i,height:s}=this.velocitySnapshotTarget,o=new Float32Array(i*s*4);try{e.bindBuffer(e.PIXEL_PACK_BUFFER,t.buffer),e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,o)}finally{e.bindBuffer(e.PIXEL_PACK_BUFFER,null)}e.deleteSync(t.sync),t.sync=null;const a=new Float32Array(i*s*2);for(let n=0;n<i*s;n++)a[n*2]=o[n*4],a[n*2+1]=o[n*4+1];return{tick:t.tick,epoch:this.velocitySnapshotEpoch,width:i,height:s,data:a}})??null}invalidateVelocitySnapshots(e=!1){this.velocitySnapshotEpoch++,this.contextLost||this.withGl(()=>{const t=this.gl;for(const i of this.velocitySnapshotSlots)i.sync&&t.deleteSync(i.sync),i.sync=null,e&&t.deleteBuffer(i.buffer);e&&this.velocitySnapshotTarget&&y(t,this.velocitySnapshotTarget)}),(e||this.contextLost)&&(this.velocitySnapshotSlots=[],this.velocitySnapshotTarget=null)}readFieldInner(e,t){let i;if(e==="velocity")i={fbo:this.velocity.read,components:2};else if(e==="dye")i={fbo:this.dye.read,components:4};else if(e==="pressure")i={fbo:this.pressure.read,components:1};else if(e==="divergence")i={fbo:this.divergence,components:1};else if(e==="curl")i={fbo:this.curlFBO,components:1};else if(e==="scalar"){if(!this.scalar)throw new Error("svelte-fluid: scalar field is not allocated for this engine");i={fbo:this.scalar.read,components:4}}else if(e==="emission")this.prepareEmission(),i={fbo:this.requireOptionalFBO(this.emission,"emission"),components:4};else throw new Error(`svelte-fluid: unknown readField target "${e}"`);let s=t.components??i.components;s>i.components&&(s=i.components);const o=i.fbo.width,a=i.fbo.height,n=4,l=o*a,c=l*n;this.ensureReadFieldBuffers(c);const u=this.gl;u.bindFramebuffer(u.FRAMEBUFFER,i.fbo.fbo);const h=this.ext.isWebGL2&&u.getExtension("EXT_color_buffer_float")!==null;if(h){const d=u,m=d.RGBA;d.readPixels(0,0,o,a,m,u.FLOAT,this.readbackFloatBuffer)}else{if(e!=="dye")throw new Error(`svelte-fluid: readField('${e}') requires EXT_color_buffer_float; only dye is byte-readable`);const d=u,m=this.ext.isWebGL2?d.RGBA:u.RGBA;u.readPixels(0,0,o,a,m,u.UNSIGNED_BYTE,this.readbackUint8Buffer)}u.bindFramebuffer(u.FRAMEBUFFER,null);const f=new Float32Array(o*a*s);if(h)for(let d=0;d<l;d++){const m=d*n,g=d*s;for(let v=0;v<s;v++)f[g+v]=this.readbackFloatBuffer[m+v]}else for(let d=0;d<l;d++){const m=d*n,g=d*s;for(let v=0;v<s;v++)f[g+v]=this.readbackUint8Buffer[m+v]/255}return{data:f,width:o,height:a,components:s}}ensureReadFieldBuffers(e){this.readbackFloatBuffer.length<e&&(this.readbackFloatBuffer=new Float32Array(e)),this.readbackUint8Buffer.length<e&&(this.readbackUint8Buffer=new Uint8Array(e))}get isPaused(){return!this.rafRunning}get isSettled(){return this.settled}getPerformanceState(){const e=this.config.AUTO_PERFORMANCE;return{enabled:e,tier:e?this.performanceTier:"none",emaMs:e?this.performanceEmaMs:0,msSinceLastChange:e?this.performanceMsSinceLastChange:0,targetFrameMs:this.config.AUTO_PERFORMANCE_TARGET_FRAME_MS,pressureIterations:this.performancePressureIterations,substeps:this.performanceSubsteps,minPressureIterations:this.config.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS,minSubsteps:this.config.AUTO_PERFORMANCE_MIN_SUBSTEPS,lastAction:e?this.performanceLastAction:"none"}}setConfig(e){if(this.ensureReady(),this.disposed||this.contextLost||this.failed)return;const t=Yo(e,this.config);this.applyHardwareLimits(t);const i=this.config,s=t,o=Je(i.FLOW)!==Je(s.FLOW),a=i.SIM_RESOLUTION!==s.SIM_RESOLUTION,n=i.DYE_RESOLUTION!==s.DYE_RESOLUTION,l=i.BLOOM_RESOLUTION!==s.BLOOM_RESOLUTION||i.BLOOM_ITERATIONS!==s.BLOOM_ITERATIONS,c=i.SUNRAYS_RESOLUTION!==s.SUNRAYS_RESOLUTION,u=l||i.BLOOM!==s.BLOOM,h=c||i.SUNRAYS!==s.SUNRAYS,f=i.SHADING!==s.SHADING||i.BLOOM!==s.BLOOM||i.SUNRAYS!==s.SUNRAYS||i.TONE_MAPPING!==s.TONE_MAPPING||i.SPECULAR>0!=s.SPECULAR>0||i.REFRACTION>0!=s.REFRACTION>0||i.MIN_CONTRAST>1!=s.MIN_CONTRAST>1||i.CONTRAST_MODE!==s.CONTRAST_MODE||i.CONTRAST_COLOR===null!=(s.CONTRAST_COLOR===null)||i.TRANSPARENT!==s.TRANSPARENT,d=!ao(i.CONTAINER_SHAPE,s.CONTAINER_SHAPE),m=(i.GLASS&&!!i.CONTAINER_SHAPE)!==(s.GLASS&&!!s.CONTAINER_SHAPE),g=i.REVEAL!==s.REVEAL,v=i.REVEAL_COVER_IMAGE_URL!==s.REVEAL_COVER_IMAGE_URL,E=i.DISTORTION!==s.DISTORTION,T=i.DISTORTION_FIELD!==s.DISTORTION_FIELD,P=i.DISTORTION_IMAGE_URL!==s.DISTORTION_IMAGE_URL,x=i.STICKY!==s.STICKY,C=!fo(i.STICKY_MASK,s.STICKY_MASK),A=i.OPEN_BOUNDARY!==s.OPEN_BOUNDARY,D=!mo(i.OBSTRUCTIONS,s.OBSTRUCTIONS),R=!!i.OBSTRUCTION_COLOR!=!!s.OBSTRUCTION_COLOR,I=!!i.FLOW?.tracers!=!!s.FLOW?.tracers||(i.FLOW?.tracers?.capacity??ue.capacity)!==(s.FLOW?.tracers?.capacity??ue.capacity),_=Ot(i.FLOW)!==Ot(s.FLOW)||at(i.FLOW)!==at(s.FLOW)||ce(i)!==ce(s)||q(i)!==q(s)||Be(i.FLOW)!==Be(s.FLOW)||je(this.ext,i)!==je(this.ext,s)||this.useMacCormackDye(i)!==this.useMacCormackDye(s),G=!Ko(i.FLOW?.prescribed,s.FLOW?.prescribed)||(i.FLOW?.visualization?.scalar??i.FLOW?.scalarFields?.[0]?.name)!==(s.FLOW?.visualization?.scalar??s.FLOW?.scalarFields?.[0]?.name),B=this.displayKeywords(i).join(",")!==this.displayKeywords(s).join(","),F=d||D||A,N=i.POINTER_INPUT!==s.POINTER_INPUT,Y=i.POINTER_TARGET!==s.POINTER_TARGET,K=i.AUTO_PERFORMANCE!==s.AUTO_PERFORMANCE||i.PAUSED!==s.PAUSED||i.AUTO_PERFORMANCE_TARGET_FRAME_MS!==s.AUTO_PERFORMANCE_TARGET_FRAME_MS||i.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS!==s.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS||i.AUTO_PERFORMANCE_MIN_SUBSTEPS!==s.AUTO_PERFORMANCE_MIN_SUBSTEPS||e.pressureIterations!==void 0||e.substeps!==void 0,Ve=Object.keys(s).some(de=>i[de]!==s[de]);let j,z,w;const H=this.withGl(()=>{this.ensureProgramsFor(s),s.FLOW?.tracers&&!this.tracerFailure&&this.ext.isWebGL2&&this.prepareTracerDisplay(s);const de=this.displayMaterial.prepareKeywords(this.displayKeywords(s));if(o||a&&Je(s.FLOW)){const re=pe(this.gl,s.SIM_RESOLUTION,this.bufferWidth(),this.bufferHeight());j=this.createOutletRelaxChains(s,re.width,re.height)}if(I||n||a){const re=s.FLOW?.tracers;if(!re)z=null;else if(!this.tracerFailure)try{if(!this.ext.isWebGL2||!this.gl.getExtension("EXT_color_buffer_float"))throw new Error("RGBA32F state requires WebGL2/EXT_color_buffer_float");const W=pe(this.gl,s.DYE_RESOLUTION,this.bufferWidth(),this.bufferHeight());I?z=new fi(this.gl,re.capacity??ue.capacity,this.tracerPrograms,W.width,W.height,this.ext.supportLinearFiltering):w=this.tracers?.prepareDepth(W.width,W.height)}catch(W){if(this.tracers){for(const dt of j??[])for(const mt of dt)y(this.gl,mt);throw W}this.warnTracers(W)}}return de});if(H===void 0)return;this.config=s,s.FLOW?.tracers||(this.tracerFailure=null),this.withGl(()=>{z!==void 0&&(this.tracers?.dispose(),this.tracers=z),this.tracers?.commitDepth(w)}),i.PAUSED&&!s.PAUSED&&this.presentationGate.reset(),i.DENSITY_LOCK_TARGET!==s.DENSITY_LOCK_TARGET&&(this.targetDecayLock=!1,this.cancelLockProbe()),this.cancelSettleProbe(),this.wake(),K&&this.resetPerformanceGovernor(),i.BACK_COLOR!==s.BACK_COLOR&&(this.normalizedBackColor=Ne(s.BACK_COLOR)),i.INITIAL_BACK_COLOR!==s.INITIAL_BACK_COLOR&&(this.normalizedInitialBackColor=s.INITIAL_BACK_COLOR?Ne(s.INITIAL_BACK_COLOR):null),(s.SPLAT_ON_HOVER||!s.POINTER_INPUT||s.HOVER_DWELL_DELAY===null||i.HOVER_DWELL_DELAY!==s.HOVER_DWELL_DELAY)&&this.clearHoverDwell();const fe=()=>{try{n||q(i)!==q(s)?this.initDyeFramebuffers("preserve"):_&&this.syncScalarFramebuffer("preserve"),a?this.initSimulationFramebuffers("preserve",j):j&&this.replaceOutletRelaxChains(j),u&&this.initBloomFramebuffers("preserve"),h&&this.initSunraysFramebuffers("preserve"),d&&this.initMaskTexture(),D&&this.initObstructionMaskTexture(),F&&this.initSolidMaskTexture(),(a||F)&&this.initSolidDerivedTextures(),G&&this.initPrescribedGridTextures(),m&&this.initGlassFramebuffer(),B&&this.updateKeywords(H),(E||T)&&this.syncAccelTarget(),(x||C)&&this.initStickyMaskTexture(),P&&this.loadDistortionImage(s.DISTORTION_IMAGE_URL),v&&this.loadRevealCoverImage(s.REVEAL_COVER_IMAGE_URL)}finally{if(j&&this.outletReduceChains!==j)for(const de of j)for(const re of de)y(this.gl,re)}},Ge=o||I||a||n||_||u||h||D||A||G||B||m||f||g||v||E||T||R||x||C||P,ze=d||Ge,Oe=d&&!Ge&&this.canUseGpuSvgMask(s)&&this.maskTexture!==null&&this.solidMaskFBO!==null&&this.solidNeighborFBO!==null&&i.CONTAINER_SHAPE?.type==="svgPath"&&(i.CONTAINER_SHAPE.maskResolution??512)===(s.CONTAINER_SHAPE?.type==="svgPath"?s.CONTAINER_SHAPE.maskResolution??512:-1);ze&&(Oe?this.withGl(()=>this.profileLifecycle("reconfigure",fe)):this.transition("reconfigure",()=>this.profileLifecycle("reconfigure",fe))),(N||Y)&&(this.removePointerListeners(),s.POINTER_INPUT&&this.installPointerListeners()),Ve&&this.invalidateRender(),this.still&&this.renderOnce()}startRaf(){this.rafRunning||(this.presentationGate.reset(),this.rafRunning=!0,this.stopFrames=eo(this.tick,e=>{this.stopFrames=null,this.rafRunning=!1,Ie(this.onFrameError,"onFrameError",e)}))}stopRaf(){this.stopFrames?.(),this.stopFrames=null,this.rafRunning=!1}handleContextLost(e){e?.preventDefault(),this.contextLost=!0,this.startedPrograms=null,this.startedJumpFlood=null,this.initPending=!1,this.invalidateVelocitySnapshots(),this.velocitySnapshotProgram=null,this.cancelSettleProbe(),this.profiler?.rejectContextLost(),this.stopRaf()}handleContextRestored(){if(this.disposed||this.failed)return;const e=this.benchmarkInstrument?performance.now():0;this.contextLost=!1,this.disposeBenchmarkProfiler(),this.invalidateLostContextHandles();try{this.initContext(),this.initBenchmarkProfiler(),this.withGl(()=>{this.clearGlErrors(),this.profileLifecycle("shaderCompile",()=>this.compileShaders()),this.startPrograms(),this.completeInit("context restore")})}catch(t){this.failTransition(t);return}this.profiler?.recordLifecycle("contextRestore",performance.now()-e),this.config.POINTER_INPUT&&!this.pointerListenersInstalled&&this.installPointerListeners(),this.still?this.withGl(()=>{this.settleSteps(),this.renderOnce()}):this.autoStart&&!this.userPaused&&(this.settled=!1,this.settleFrames=0,this.settleQuietChecks=0,this.startRaf())}invalidateLostContextHandles(){this.displayMaterial=void 0,this.resetOptionalProgramHandles(),this.blurVertexShader=void 0,this.ditheringTexture?.dispose(),this.distortionTexture=null,this.distortionLoadedUrl=null,this.distortionTextureW=0,this.distortionTextureH=0,this.revealCoverTexture=null,this.revealCoverLoadedUrl=null,this.revealCoverReady=!1,this.revealCoverTextureW=0,this.revealCoverTextureH=0,this.accelPrev=null,this.accelValid=!1,this.maskTexture=null,this.maskData=null,this.maskPathProbe=null,this.maskW=0,this.maskH=0,this.jumpFlood=null,this.containerSdf=null,this.obstructionSdf=null,this.stickyMaskTexture=null,this.stickyMaskW=0,this.stickyMaskH=0,this.stickyFallbackTexture=null,this.obstructionMaskTexture=null,this.obstructionMaskData=null,this.obstructionMaskW=0,this.obstructionMaskH=0,this.solidMaskTexture=null,this.solidMaskFBO=null,this.solidMaskData=null,this.solidMaskW=0,this.solidMaskH=0,this.solidNeighborTexture=null,this.solidNeighborFBO=null,this.solidClearanceTexture=null,this.prescribedVelocityTexture=null,this.prescribedScalarTexture=null,this.scalar=null,this.scalarRhs=null,this.scalarDiffusionRhs=null,this.scalarDiffusion=null,this.scalarAdvected=null,this.dyeAdvected=null,this.thermalMrtFbo=null,this.baseVertexShader300=null,this.emission=null,this.tracers=null,this.tracerFailure=null,this.tracerVertices={},this.tracerDisplayMaterial=null,this.bloom=null,this.bloomFramebuffers=[],this.sunrays=null,this.sunraysTemp=null,this.sceneFBO=null,this.outletReduceChains=[[],[]],this.settleVelocityChain=[],this.settleDyeChain=[],this.settlePbo=null,this.settleProbe=null,this.lockPbo=null,this.lockProbe=null}replayOpeningScene(){this.invalidateVelocitySnapshots(),this.cancelLockProbe(),this.manualDecayLock=!1,this.targetDecayLock=!1,this.rng=ii(this.config.SEED),this.colorUpdateTimer=0,this.autoSplatTimer=0,this.dyeMayContainContent=!1,this.solverMayContainContent=!1,this.config.INITIAL_FILL&&this.applyInitialFill(this.config.INITIAL_FILL),this.multipleSplats(this.initialRandomSplatCount(),!0);const e=this.config.INITIAL_SPLAT_RADIUS??void 0;for(const t of this.openingPresetSplats)this.splatWithDose(t.x,t.y,t.dx,t.dy,t.color,Te,e);this.lastUpdateTime=performance.now(),this.resetPointerDtOnNextFrame=!0,this.engineStartTime=this.lastUpdateTime,this.simTime=0,this.invalidateRender()}dispose(){if(this.disposed)return;if(this.initPending){if(this.initPending=!1,!this.host)for(const s of this.startedPrograms?.programs.values()??[])s&&this.gl.deleteProgram(s);this.startedPrograms=null}this.clearHoverDwell(),this.cancelSettleProbe(),this.cancelLockProbe(),this.invalidateVelocitySnapshots(!0),this.withGl(()=>{!this.host&&this.velocitySnapshotProgram&&this.gl.deleteProgram(this.velocitySnapshotProgram.program)}),this.velocitySnapshotProgram=null,this.disposed=!0,this.stopRaf(),Go(this.fps),this.fps=null,this.disposeBenchmarkProfiler(),this.host||(this.canvas.removeEventListener("webglcontextlost",this.onContextLost),this.canvas.removeEventListener("webglcontextrestored",this.onContextRestored)),this.releaseOwnSlot(),this.pointerListenersInstalled&&this.removePointerListeners();const e=this.gl;if(!e){this.host&&(ni(this.hostInstance),this.host=null);return}const t=()=>{if(this.tracers?.dispose(),this.tracers=null,this.tracerDisplayMaterial?.dispose(),!this.host)for(const s of Object.values(this.tracerPrograms))e.deleteProgram(s.program);for(const s of Object.values(this.tracerVertices))e.deleteShader(s)};this.host&&!this.contextLost?this.host.run(this.hostInstance,t):this.contextLost||t(),Z(e,this.dye),Z(e,this.velocity),y(e,this.accelPrev??void 0),this.accelPrev=null,this.accelValid=!1,y(e,this.velocitySource),y(e,this.divergence),y(e,this.curlFBO);for(const s of this.outletReduceChains)for(const o of s)y(e,o);for(const s of[...this.settleVelocityChain,...this.settleDyeChain])y(e,s);this.outletReduceChains=[[],[]],this.settleVelocityChain=[],this.settleDyeChain=[],this.settlePbo&&e.deleteBuffer(this.settlePbo),this.settleProbe=null,this.settlePbo=null,this.lockPbo&&e.deleteBuffer(this.lockPbo),this.lockProbe=null,this.lockPbo=null,Z(e,this.pressure),this.scalar&&(Z(e,this.scalar),this.scalar=null),y(e,this.scalarDiffusionRhs??void 0),this.scalarDiffusion&&Z(e,this.scalarDiffusion),y(e,this.scalarRhs??void 0),y(e,this.scalarAdvected??void 0),y(e,this.dyeAdvected??void 0),this.thermalMrtFbo&&e.deleteFramebuffer(this.thermalMrtFbo),y(e,this.emission??void 0),this.scalarRhs=null,this.scalarAdvected=null,this.dyeAdvected=null,this.thermalMrtFbo=null,this.emission=null,y(e,this.bloom??void 0),this.bloom=null;for(const s of this.bloomFramebuffers)y(e,s);this.bloomFramebuffers=[],y(e,this.sunrays??void 0),y(e,this.sunraysTemp??void 0),this.sunrays=null,this.sunraysTemp=null,this.sceneFBO&&(y(e,this.sceneFBO),this.sceneFBO=null),this.ditheringTexture&&(this.ditheringTexture.dispose(),e.deleteTexture(this.ditheringTexture.texture)),this.distortionTexture&&(e.deleteTexture(this.distortionTexture),this.distortionTexture=null,this.distortionLoadedUrl=null),this.distortionTextureW=0,this.distortionTextureH=0,this.revealCoverTexture&&(e.deleteTexture(this.revealCoverTexture),this.revealCoverTexture=null,this.revealCoverLoadedUrl=null),this.revealCoverReady=!1,this.revealCoverTextureW=0,this.revealCoverTextureH=0,this.maskTexture&&(e.deleteTexture(this.maskTexture),this.maskTexture=null,this.maskData=null),this.maskPathProbe=null,this.maskCanvas=null,this.maskCanvasCtx=null,y(e,this.containerSdf??void 0),y(e,this.obstructionSdf??void 0),this.containerSdf=null,this.obstructionSdf=null,this.jumpFlood?.dispose(),this.jumpFlood=null;for(const s of this.takeStartedJumpFlood()??[])e.deleteProgram(s);this.stickyMaskTexture&&(e.deleteTexture(this.stickyMaskTexture),this.stickyMaskTexture=null),this.stickyMaskW=0,this.stickyMaskH=0,this.stickyFallbackTexture&&(e.deleteTexture(this.stickyFallbackTexture),this.stickyFallbackTexture=null),this.obstructionMaskTexture&&(e.deleteTexture(this.obstructionMaskTexture),this.obstructionMaskTexture=null,this.obstructionMaskData=null),this.disposeSolidMask(),this.disposeSolidNeighbors(),this.solidClearanceTexture&&(e.deleteTexture(this.solidClearanceTexture),this.solidClearanceTexture=null),this.prescribedVelocityTexture&&(e.deleteTexture(this.prescribedVelocityTexture),this.prescribedVelocityTexture=null),this.prescribedScalarTexture&&(e.deleteTexture(this.prescribedScalarTexture),this.prescribedScalarTexture=null);const i=[this.blurProgram,this.copyProgram,this.clearProgram,this.bloomPrefilterProgram,this.bloomBlurProgram,this.bloomFinalProgram,this.sunraysMaskProgram,this.sunraysProgram,this.splatProgram,this.advectionProgram,this.advectionMacCormackProgram,this.dyeAdvectionMacCormackProgram,this.initialFillProgram,this.ambientDriftProgram,this.divergenceProgram,this.curlProgram,this.vorticityProgram,this.viscosityProgram,this.viscosityJacobi2Program,this.wallFrictionProgram,this.pressureProgram,this.pressureJacobi2Program,this.gradientSubtractProgram,this.settleMaxProgram,this.pointerSplatProgram,this.flowSourceProgram,this.thermalAdvectionProgram,this.thermalAdvectionMrtProgram,this.thermalCopyProgram,this.scalarDiffusionProgram,this.scalarDiffusionExtractProgram,this.scalarDiffusionMergeProgram,this.scalarRadiationProgram,this.emissionProgram,this.flowOutletProgram,this.flowOutletReduceProgram,this.flowOutletRelaxProgram,this.flowForceProgram,this.flowDisturbanceProgram,this.prescribedFieldProgram,this.applyMaskProgram,this.solidMaskFromCoverageProgram,this.solidNeighborsFromMaskProgram,this.glassProgram].filter(s=>s!=null);if(this.displayMaterial?.dispose(),this.host){this.resetOptionalProgramHandles(),ni(this.hostInstance),this.host=null;return}for(const s of i)e.deleteProgram(s.program);this.baseVertexShader&&e.deleteShader(this.baseVertexShader),this.baseVertexShader300&&e.deleteShader(this.baseVertexShader300),this.baseVertexShader300=null,this.blurVertexShader&&e.deleteShader(this.blurVertexShader);for(const s of this.fragmentShaders)e.deleteShader(s);this.fragmentShaders=[],this.vertexBuffer&&e.deleteBuffer(this.vertexBuffer),this.indexBuffer&&e.deleteBuffer(this.indexBuffer)}acquireContext(){const e=Mt.get(this.canvas);if((e?e==="shared":this.preferSharedContext||Dt>=zo)&&!this.config.REQUIRE_HARDWARE_ACCELERATION)try{this.host=ro(this.hostInstance)}catch(i){if(!(i instanceof Me)&&!/bitmaprenderer/.test(String(i)))throw i;this.host=null}this.host&&Mt.set(this.canvas,"shared"),this.host?.gl.isContextLost()?(this.gl=this.host.gl,this.ext=this.host.ext,this.contextLost=!0):this.initContext(),this.host||(Mt.set(this.canvas,"own"),this.ownSlot=!0,Dt++)}releaseOwnSlot(){this.ownSlot&&(this.ownSlot=!1,Dt--)}initContext(){let e,t;this.host?{gl:e,ext:t}=this.host:{gl:e,ext:t}=wt(this.canvas,{requireHardwareAcceleration:this.config.REQUIRE_HARDWARE_ACCELERATION}),this.gl=e,this.ext=t;const i=e.getParameter(e.MAX_VIEWPORT_DIMS),s=Kt(this.canvas.width,this.canvas.height,i?Number(i[0]):this.canvas.width,i?Number(i[1]):this.canvas.height);this.canvas.width!==s.width&&(this.canvas.width=s.width),this.canvas.height!==s.height&&(this.canvas.height=s.height),this.applyHardwareLimits(this.config)}applyHardwareLimits(e){!this.ext||this.ext.supportLinearFiltering!==!1||(e.SHADING=!1,e.BLOOM=!1,e.SUNRAYS=!1,e.GLASS=!1,e.DYE_RESOLUTION=Math.min(e.DYE_RESOLUTION,512))}initBenchmarkProfiler(){this.profiler=this.benchmarkInstrument?new Do(Eo(this.gl,this.benchmarkForceCpu)):null}disposeBenchmarkProfiler(){this.profiler?.dispose(),this.profiler=null}isBenchmarkTimed(){return!!this.profiler&&this.profiler.timerKind!=="cpu"}profileLifecycle(e,t){if(!this.profiler)return t();const i=performance.now();try{return t()}finally{this.profiler.recordLifecycle(e,performance.now()-i)}}getBenchProfile(){return this.profiler?this.profiler.snapshot(this.profileEnvironment(),this.profileResources()):null}profileEnvironment(){const e=this.gl,t=e.getExtension("WEBGL_debug_renderer_info"),i=this.canvas.getBoundingClientRect(),s=i.width||this.canvas.clientWidth||this.canvas.width,o=i.height||this.canvas.clientHeight||this.canvas.height;return{browser:typeof navigator>"u"?"unknown":navigator.userAgent,webglVersion:this.ext.isWebGL2?"WebGL2":"WebGL1",renderer:String(t?e.getParameter(t.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER)),vendor:String(t?e.getParameter(t.UNMASKED_VENDOR_WEBGL):e.getParameter(e.VENDOR)),devicePixelRatio:typeof window>"u"?1:window.devicePixelRatio||1,effectivePixelRatioX:s>0?this.bufferWidth()/s:0,effectivePixelRatioY:o>0?this.bufferHeight()/o:0,cssWidth:s,cssHeight:o,drawingBufferWidth:this.bufferWidth(),drawingBufferHeight:this.bufferHeight(),canvasPixels:this.bufferWidth()*this.bufferHeight(),simWidth:this.velocity.width,simHeight:this.velocity.height,dyeWidth:this.dye.width,dyeHeight:this.dye.height,linearFiltering:this.ext.supportLinearFiltering,timerQuery:this.profiler?.timerKind??"cpu",contextLost:this.contextLost}}profileResources(){const e=this.gl,t=this.ext.halfFloatTexType;let i=0;const s=(c,u,h=t)=>{c&&(i+=Mo(e,c.width,c.height,u,h,t))},o=(c,u,h=t)=>{c&&(s(c.read,u,h),s(c.write,u,h))};o(this.dye,this.ext.formatRGBA.format,this.dyeFloat?e.FLOAT:t);const a=this.scalarFloat?e.FLOAT:t;o(this.scalar,this.ext.formatRGBA.format,a),s(this.scalarRhs,this.ext.formatRGBA.format,a),s(this.scalarDiffusionRhs,e.RED,e.FLOAT),o(this.scalarDiffusion,e.RED,e.FLOAT),s(this.scalarAdvected,this.ext.formatRGBA.format,a),s(this.dyeAdvected,this.ext.formatRGBA.format,a),s(this.emission,this.ext.formatRGBA.format),o(this.velocity,this.ext.formatRG.format),s(this.velocitySource,this.ext.formatRG.format);for(const c of this.outletReduceChains)for(const u of c)s(u,this.ext.formatRG.format);s(this.divergence,this.ext.formatR.format),s(this.curlFBO,this.ext.formatR.format),o(this.pressure,this.ext.formatR.format),s(this.bloom,this.ext.formatRGBA.format);for(const c of this.bloomFramebuffers)s(c,this.ext.formatRGBA.format);s(this.sunrays,this.ext.formatR.format),s(this.sunraysTemp,this.ext.formatR.format),s(this.sceneFBO,e.RGBA,e.UNSIGNED_BYTE);const n=(c,u,h,f)=>{c&&(i+=Math.max(0,u)*Math.max(0,h)*f)};n(this.maskTexture,this.maskW,this.maskH,1);for(const c of[this.containerSdf,this.obstructionSdf])n(c,c?.width??0,c?.height??0,2);i+=this.jumpFlood?.seedBytes()??0,n(this.stickyMaskTexture,this.stickyMaskW,this.stickyMaskH,1),n(this.stickyFallbackTexture,1,1,1),n(this.obstructionMaskTexture,this.obstructionMaskW,this.obstructionMaskH,1),n(this.solidMaskTexture,this.solidMaskW,this.solidMaskH,1),n(this.solidNeighborTexture,this.velocity.width,this.velocity.height,4),n(this.solidClearanceTexture,this.velocity.width,this.velocity.height,1),n(this.distortionTexture,this.distortionTextureW,this.distortionTextureH,4),n(this.revealCoverTexture,this.revealCoverTextureW,this.revealCoverTextureH,4),n(this.ditheringTexture?.texture,this.ditheringTexture?.width??0,this.ditheringTexture?.height??0,3);const l=this.config.FLOW?.prescribed;if(l?.kind==="grid"){n(this.prescribedVelocityTexture,l.velocity?.width??0,l.velocity?.height??0,4);const c=Object.values(l.scalars??{})[0];n(this.prescribedScalarTexture,c?.width??0,c?.height??0,4)}return i+=this.tracers?.memoryBytes??0,{estimatedTextureBytes:i,canvasPixels:this.bufferWidth()*this.bufferHeight()}}compileShaders(){if(this.fragmentShaders=[],this._fragmentShadersByName={},this.blurVertexShader=void 0,this.resetOptionalProgramHandles(),this.useMacCormack=this.config.ADVECTION_SCHEME==="maccormack"&&this.ext.supportLinearFiltering,this.host)return;const e=this.gl;this.baseVertexShader=$(e,e.VERTEX_SHADER,Ae);const t=this.selectedOptionalPrograms(this.config);t.has("blur")&&(this.blurVertexShader=$(e,e.VERTEX_SHADER,xt));for(const i of[...vi,...t])if(!(i.startsWith("tracer")&&this.tracerFailure))try{const s=this.compileFragmentShader(i);this._fragmentShadersByName[i]=s,this.fragmentShaders.push(s)}catch(s){if(!i.startsWith("tracer"))throw s;this.warnTracers(s)}}_fragmentShadersByName={};startedPrograms=null;initPending=!1;startedJumpFlood=null;startPrograms(){const e=this.gl,t=this.host;let i;t?i=(l,c)=>t.blit(l,c):(this.vertexBuffer=e.createBuffer(),this.indexBuffer=e.createBuffer(),i=Mi(e,this.vertexBuffer,this.indexBuffer)),this.profiler?this.blit=(l,c)=>{const u=l?l.width*l.height:this.bufferWidth()*this.bufferHeight();this.profiler?.recordDraw(u),i(l,c)}:this.blit=i,this.displayMaterial&&this.displayMaterial.dispose(),this.displayMaterial=t?new st(e,l=>t.program(...It(l)),Ue):new st(e,this.baseVertexShader,Ue);const s=[...vi,...this.selectedOptionalPrograms(this.config)].filter(l=>!(l.startsWith("tracer")&&this.tracerFailure)),o=this.displayKeywords(this.config),a=this.config,n=!this.jumpFlood&&bt(this.ext)&&(a.CONTAINER_SHAPE?.type==="svgPath"||!!a.OBSTRUCTIONS?.length);if(this.startedPrograms={names:s,programs:new Map(s.map(l=>[l,this.startProgram(l)])),display:o,jumpFlood:n},t?t.prefetch(...It(o)):this.displayMaterial.prefetchKeywords(o),n)if(t)for(const[l,c]of Object.entries(ht))t.prefetch(l,Ae,c);else this.startedJumpFlood??=Ni(e,this.baseVertexShader);e.flush()}programsLinked(){const e=this.startedPrograms;if(!e)return!0;const t=this.host;if(t)return e.names.every(i=>t.ready(...this.hostProgramArgs(i)))&&t.ready(...It(e.display))&&(!e.jumpFlood||Object.entries(ht).every(([i,s])=>t.ready(i,Ae,s)));for(const i of[...e.programs.values(),...this.startedJumpFlood??[]])if(i&&!kt(this.gl,i))return!1;return this.displayMaterial.linked(e.display)}finishPrograms(){const e=this.gl,t=this.startedPrograms;this.startedPrograms=null;for(const i of t.names)try{this.assignProgram(i,this.host?this.cachedProgram(i):et(e,t.programs.get(i)))}catch(s){if(!i.startsWith("tracer"))throw s;this.warnTracers(s)}this.stickyFallbackTexture&&e.deleteTexture(this.stickyFallbackTexture),this.stickyFallbackTexture=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.stickyFallbackTexture),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,1,1,0,e.LUMINANCE,e.UNSIGNED_BYTE,new Uint8Array([0]))}selectedOptionalPrograms(e){const t=new Set;e.BLOOM&&(t.add("blur"),t.add("bloomPrefilter"),t.add("bloomBlur"),t.add("bloomFinal")),e.SUNRAYS&&(t.add("blur"),t.add("sunraysMask"),t.add("sunrays")),this.useMacCormack&&t.add("advectionMacCormack"),e.DYE_ADVECTION==="maccormack"&&this.ext.supportLinearFiltering&&t.add("dyeAdvectionMacCormack"),e.INITIAL_FILL&&t.add("initialFill"),e.AMBIENT_DRIFT>0&&t.add("ambientDrift"),e.GLASS&&e.CONTAINER_SHAPE&&t.add("glass");const i=e.FLOW;i?.walls==="no-slip"&&t.add("viscosityJacobi2"),i?.sources?.length&&t.add("flowSource"),(Be(i)||q(e))&&(t.add("thermalAdvection"),t.add("thermalCopy"),je(this.ext,e)&&t.add("thermalAdvectionMrt")),at(i)&&(t.add("scalarDiffusion"),this.supportsThermalFloat()&&(t.add("scalarDiffusionExtract"),t.add("scalarDiffusionMerge"))),i?.scalarFields?.some(s=>s.radiativeCooling!==void 0)&&t.add("scalarRadiation"),ce(e)&&t.add("emission"),i?.tracers&&this.ext.isWebGL2&&!this.tracerFailure&&(t.add("tracerUpdate"),t.add("tracerSplat"),t.add("tracerProbe")),i?.outlets?.length&&t.add("flowOutlet"),Je(i)&&(t.add("flowOutletReduce"),t.add("flowOutletRelax"));for(const s of i?.forces??[])t.add(s.kind==="disturbance"?"flowDisturbance":"flowForce");return i?.prescribed&&(i.mode??"live")!=="live"&&(t.add("prescribedField"),(e.OBSTRUCTIONS&&e.OBSTRUCTIONS.length||e.CONTAINER_SHAPE&&!e.OPEN_BOUNDARY)&&t.add("applyMask")),mi(this.ext,this.useMacCormack,e)&&(t.add("solidMaskFromCoverage"),t.add("solidNeighborsFromMask")),t}useMacCormackDye(e=this.config){return e.DYE_ADVECTION==="maccormack"&&this.ext.supportLinearFiltering}canUseGpuSvgMask(e=this.config){return mi(this.ext,this.useMacCormack,e)}disposeSolidMask(){this.solidMaskFBO?(y(this.gl,this.solidMaskFBO),this.solidMaskFBO=null,this.solidMaskTexture=null):this.solidMaskTexture&&(this.gl.deleteTexture(this.solidMaskTexture),this.solidMaskTexture=null),this.solidMaskData=null}disposeSolidNeighbors(){this.solidNeighborFBO?(y(this.gl,this.solidNeighborFBO),this.solidNeighborFBO=null,this.solidNeighborTexture=null):this.solidNeighborTexture&&(this.gl.deleteTexture(this.solidNeighborTexture),this.solidNeighborTexture=null)}ensureOptionalProgram(e){const t=this.optionalProgram(e);if(t)return t;if(this.host){const s=this.profileLifecycle("programLink",()=>this.cachedProgram(e));return this.assignProgram(e,s),s}let i;this.profileLifecycle("shaderCompile",()=>{e==="blur"&&!this.blurVertexShader&&(this.blurVertexShader=$(this.gl,this.gl.VERTEX_SHADER,xt)),i=this.compileFragmentShader(e)});try{const s=this.profileLifecycle("programLink",()=>jt(this.gl,this.programVertex(e),i));return this.fragmentShaders.push(i),this.assignProgram(e,s),s}catch(s){throw this.gl.deleteShader(i),s}}ensureProgramsFor(e){for(const t of this.selectedOptionalPrograms(e))if(!(t.startsWith("tracer")&&this.tracerFailure))try{this.ensureOptionalProgram(t)}catch(i){if(!t.startsWith("tracer"))throw i;this.warnTracers(i)}}compileFragmentShader(e){const t=(e==="advection"||e==="thermalAdvection")&&!this.ext.supportLinearFiltering?["MANUAL_FILTERING"]:null;return $(this.gl,this.gl.FRAGMENT_SHADER,this.fragmentSource(e),t)}fragmentSource(e){switch(e){case"blur":return Xr;case"copy":return wi;case"clear":return Kr;case"bloomPrefilter":return Qr;case"bloomBlur":return Zr;case"bloomFinal":return $r;case"sunraysMask":return es;case"sunrays":return ts;case"splat":return is;case"advection":return Ss;case"advectionMacCormack":return Ts;case"dyeAdvectionMacCormack":return Bs;case"initialFill":return Us;case"ambientDrift":return Hs;case"divergence":return xs;case"curl":return Rs;case"vorticity":return Cs;case"viscosity":return As;case"wallFriction":return Ms;case"pressure":return Ps;case"pressureJacobi2":return Is;case"gradientSubtract":return Os;case"settleMax":return Yr;case"thermalAdvection":return fs;case"thermalAdvectionMrt":return ds;case"thermalCopy":return hs;case"scalarDiffusion":return ms;case"scalarDiffusionExtract":return vs;case"scalarDiffusionMerge":return gs;case"viscosityJacobi2":return Ds;case"scalarRadiation":return ps;case"emission":return ys;case"pointerSplat":return rs;case"flowSource":return ss;case"flowOutlet":return os;case"flowOutletReduce":return as;case"flowOutletRelax":return ns;case"flowForce":return ls;case"flowDisturbance":return cs;case"tracerUpdate":return yo;case"tracerSplat":return So;case"tracerProbe":return To;case"prescribedField":return us;case"applyMask":return _s;case"solidMaskFromCoverage":return Fs;case"solidNeighborsFromMask":return ws;case"glass":return Jr}}cachedProgram(e){return this.host.program(...this.hostProgramArgs(e))}hostProgramArgs(e){const t=e==="tracerSplat"?ui:e.startsWith("tracer")?ci:e==="thermalAdvectionMrt"?ri:e==="blur"?xt:Ae,i=(e==="advection"||e==="thermalAdvection")&&!this.ext.supportLinearFiltering?["MANUAL_FILTERING"]:void 0;return[`fluid:${e}`,t,this.fragmentSource(e),i]}startProgram(e){if(this.host)return this.host.prefetch(...this.hostProgramArgs(e)),null;const t=this._fragmentShadersByName[e];if(!t)throw new Error(`svelte-fluid: selected shader ${e} was not compiled`);const i=this.programVertex(e);if(!i)throw new Error(`svelte-fluid: selected vertex shader for ${e} was not compiled`);return $e(this.gl,i,t)}programVertex(e){return e==="tracerUpdate"||e==="tracerSplat"||e==="tracerProbe"?this.tracerVertices[e]??=$(this.gl,this.gl.VERTEX_SHADER,e==="tracerSplat"?ui:ci):e==="thermalAdvectionMrt"?this.baseVertexShader300??=$(this.gl,this.gl.VERTEX_SHADER,ri):e==="blur"?this.blurVertexShader:this.baseVertexShader}optionalProgram(e){if(e==="tracerUpdate"||e==="tracerSplat"||e==="tracerProbe")return this.tracerPrograms[e]??null;switch(e){case"blur":return this.blurProgram;case"bloomPrefilter":return this.bloomPrefilterProgram;case"bloomBlur":return this.bloomBlurProgram;case"bloomFinal":return this.bloomFinalProgram;case"sunraysMask":return this.sunraysMaskProgram;case"sunrays":return this.sunraysProgram;case"advectionMacCormack":return this.advectionMacCormackProgram;case"dyeAdvectionMacCormack":return this.dyeAdvectionMacCormackProgram;case"initialFill":return this.initialFillProgram;case"ambientDrift":return this.ambientDriftProgram;case"thermalAdvection":return this.thermalAdvectionProgram;case"thermalAdvectionMrt":return this.thermalAdvectionMrtProgram;case"thermalCopy":return this.thermalCopyProgram;case"scalarDiffusion":return this.scalarDiffusionProgram;case"scalarDiffusionExtract":return this.scalarDiffusionExtractProgram;case"scalarDiffusionMerge":return this.scalarDiffusionMergeProgram;case"viscosityJacobi2":return this.viscosityJacobi2Program;case"scalarRadiation":return this.scalarRadiationProgram;case"emission":return this.emissionProgram;case"pointerSplat":return this.pointerSplatProgram;case"flowSource":return this.flowSourceProgram;case"flowOutlet":return this.flowOutletProgram;case"flowOutletReduce":return this.flowOutletReduceProgram;case"flowOutletRelax":return this.flowOutletRelaxProgram;case"flowForce":return this.flowForceProgram;case"flowDisturbance":return this.flowDisturbanceProgram;case"prescribedField":return this.prescribedFieldProgram;case"applyMask":return this.applyMaskProgram;case"solidMaskFromCoverage":return this.solidMaskFromCoverageProgram;case"solidNeighborsFromMask":return this.solidNeighborsFromMaskProgram;case"glass":return this.glassProgram}}assignProgram(e,t){if(e==="tracerUpdate"||e==="tracerSplat"||e==="tracerProbe"){this.tracerPrograms[e]=t;return}switch(e){case"blur":this.blurProgram=t;break;case"copy":this.copyProgram=t;break;case"clear":this.clearProgram=t;break;case"bloomPrefilter":this.bloomPrefilterProgram=t;break;case"bloomBlur":this.bloomBlurProgram=t;break;case"bloomFinal":this.bloomFinalProgram=t;break;case"sunraysMask":this.sunraysMaskProgram=t;break;case"sunrays":this.sunraysProgram=t;break;case"splat":this.splatProgram=t;break;case"advection":this.advectionProgram=t;break;case"advectionMacCormack":this.advectionMacCormackProgram=t;break;case"dyeAdvectionMacCormack":this.dyeAdvectionMacCormackProgram=t;break;case"initialFill":this.initialFillProgram=t;break;case"ambientDrift":this.ambientDriftProgram=t;break;case"divergence":this.divergenceProgram=t;break;case"curl":this.curlProgram=t;break;case"vorticity":this.vorticityProgram=t;break;case"viscosity":this.viscosityProgram=t;break;case"wallFriction":this.wallFrictionProgram=t;break;case"pressure":this.pressureProgram=t;break;case"pressureJacobi2":this.pressureJacobi2Program=t;break;case"gradientSubtract":this.gradientSubtractProgram=t;break;case"settleMax":this.settleMaxProgram=t;break;case"thermalAdvection":this.thermalAdvectionProgram=t;break;case"thermalAdvectionMrt":this.thermalAdvectionMrtProgram=t;break;case"thermalCopy":this.thermalCopyProgram=t;break;case"scalarDiffusion":this.scalarDiffusionProgram=t;break;case"scalarDiffusionExtract":this.scalarDiffusionExtractProgram=t;break;case"scalarDiffusionMerge":this.scalarDiffusionMergeProgram=t;break;case"viscosityJacobi2":this.viscosityJacobi2Program=t;break;case"scalarRadiation":this.scalarRadiationProgram=t;break;case"emission":this.emissionProgram=t;break;case"pointerSplat":this.pointerSplatProgram=t;break;case"flowSource":this.flowSourceProgram=t;break;case"flowOutlet":this.flowOutletProgram=t;break;case"flowOutletReduce":this.flowOutletReduceProgram=t;break;case"flowOutletRelax":this.flowOutletRelaxProgram=t;break;case"flowForce":this.flowForceProgram=t;break;case"flowDisturbance":this.flowDisturbanceProgram=t;break;case"prescribedField":this.prescribedFieldProgram=t;break;case"applyMask":this.applyMaskProgram=t;break;case"solidMaskFromCoverage":this.solidMaskFromCoverageProgram=t;break;case"solidNeighborsFromMask":this.solidNeighborsFromMaskProgram=t;break;case"glass":this.glassProgram=t;break}}resetOptionalProgramHandles(){this.tracerPrograms={},this.blurProgram=void 0,this.bloomPrefilterProgram=void 0,this.bloomBlurProgram=void 0,this.bloomFinalProgram=void 0,this.sunraysMaskProgram=void 0,this.sunraysProgram=void 0,this.advectionMacCormackProgram=void 0,this.dyeAdvectionMacCormackProgram=void 0,this.initialFillProgram=void 0,this.ambientDriftProgram=void 0,this.thermalAdvectionProgram=void 0,this.thermalAdvectionMrtProgram=void 0,this.thermalCopyProgram=void 0,this.scalarDiffusionProgram=void 0,this.scalarDiffusionExtractProgram=void 0,this.scalarDiffusionMergeProgram=void 0,this.viscosityJacobi2Program=void 0,this.scalarRadiationProgram=void 0,this.emissionProgram=void 0,this.pointerSplatProgram=void 0,this.pointerSplatFailed=!1,this.flowSourceProgram=void 0,this.flowOutletProgram=void 0,this.flowOutletReduceProgram=void 0,this.flowOutletRelaxProgram=void 0,this.flowForceProgram=void 0,this.flowDisturbanceProgram=void 0,this.prescribedFieldProgram=void 0,this.applyMaskProgram=void 0,this.solidMaskFromCoverageProgram=void 0,this.solidNeighborsFromMaskProgram=void 0,this.glassProgram=void 0}warnTracers(e){this.tracerFailure=e instanceof Error?e.message:String(e),this.tracerWarned||(console.warn("svelte-fluid: tracers disabled: "+this.tracerFailure),this.tracerWarned=!0)}prepareTracerDisplay(e){const t=[...this.displayKeywords(e),"TRACERS"];this.tracerDisplayMaterial||(this.tracerDisplayMaterial=this.host?new st(this.gl,i=>this.host.program("fluid:tracerDisplay",Ae,hi(Ue,i),i),Ue):new st(this.gl,this.baseVertexShader,hi(Ue,t)));try{return this.tracerDisplayMaterial.prepareKeywords(t)}catch(i){if(this.tracers)throw i;this.tracerDisplayMaterial.dispose(),this.tracerDisplayMaterial=null,this.warnTracers(i)}}initTracers(){const e=this.config.FLOW?.tracers;if(!e){this.tracers?.dispose(),this.tracers=null;return}if(!this.tracerFailure)try{if(!this.ext.isWebGL2||!this.gl.getExtension("EXT_color_buffer_float"))throw new Error("RGBA32F state requires WebGL2/EXT_color_buffer_float");if(this.prepareTracerDisplay(this.config),this.tracerFailure)return;const t=e.capacity??ue.capacity;if(this.tracers?.capacity!==t){const i=new fi(this.gl,t,this.tracerPrograms,this.dye.width,this.dye.height,this.ext.supportLinearFiltering);this.tracers?.dispose(),this.tracers=i}else this.tracers.resize(this.dye.width,this.dye.height)}catch(t){if(this.tracers)throw t;this.warnTracers(t)}}advanceTracers(e){this.tracers&&this.tracers.advance(this.velocity.read,e,this.config.FLOW.tracers,this.solidMaskTexture??this.stickyFallbackTexture,[this.solidMaskW||1,this.solidMaskH||1],!!this.solidMaskTexture,this.flowOpenEdges())}supportsThermalFloat(){return this.ext.isWebGL2&&this.ext.supportLinearFiltering&&!!this.gl.getExtension("EXT_color_buffer_float")}initDyeFramebuffers(e){const t=this.gl,i=pe(t,this.config.DYE_RESOLUTION,this.bufferWidth(),this.bufferHeight()),s=q(this.config)&&this.supportsThermalFloat(),o=s!==this.dyeFloat,a=s?t.FLOAT:this.ext.halfFloatTexType,n=this.ext.formatRGBA,l=s?t.RGBA32F:n.internalFormat,c=s||this.dyeFloat?this.thermalCopyProgram:this.copyProgram,u=this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST;t.disable(t.BLEND),t.clearColor(0,0,0,0);try{if(e==="fresh"||this.dye==null)this.dye=Se(t,i.width,i.height,l,n.format,a,u);else if(o){const h=this.dye;this.dye=Se(t,i.width,i.height,l,n.format,a,u),c.bind(),t.uniform1i(c.uniforms.uTexture,h.read.attach(0)),this.blit(this.dye.read),Z(t,h)}else this.dye=Tt(t,this.dye,i.width,i.height,l,n.format,a,u,c,this.blit)}finally{t.clearColor(0,0,0,1)}this.dyeFloat=s,this.syncScalarFramebuffer(e)}syncScalarFramebuffer(e){const t=this.gl,i=(Be(this.config.FLOW)||q(this.config))&&this.supportsThermalFloat(),s=this.scalarFloat!==i,o=this.ext.formatRGBA,a=i?t.RGBA32F:o.internalFormat,n=i?t.FLOAT:this.ext.halfFloatTexType;if(this.needsScalarFBO()){const d=pe(t,this.config.DYE_RESOLUTION,this.bufferWidth(),this.bufferHeight()),m=this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST;if(e==="fresh"||this.scalar==null)this.scalar=Se(t,d.width,d.height,a,o.format,n,m);else if(s){const g=this.scalar;this.scalar=Se(t,d.width,d.height,a,o.format,n,m);const v=this.thermalCopyProgram;v.bind(),t.uniform1i(v.uniforms.uTexture,g.read.attach(0)),this.blit(this.scalar.read),Z(t,g)}else this.scalar=Tt(t,this.scalar,d.width,d.height,a,o.format,n,m,i?this.thermalCopyProgram:this.copyProgram,this.blit)}else this.scalar&&(Z(t,this.scalar),this.scalar=null);const l=(d,m,g=!0)=>{if(!m)return y(t,d??void 0),null;if(d&&!(g&&s)&&d.width===this.dye.width&&d.height===this.dye.height)return d;const v=O(t,this.dye.width,this.dye.height,g?a:o.internalFormat,o.format,g?n:this.ext.halfFloatTexType,!g&&this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST);return y(t,d??void 0),v};this.scalarRhs=l(this.scalarRhs,at(this.config.FLOW));const c=!!this.scalarRhs&&i;if((!c||this.scalarDiffusion?.width!==this.dye.width||this.scalarDiffusion?.height!==this.dye.height)&&(y(t,this.scalarDiffusionRhs??void 0),this.scalarDiffusion&&Z(t,this.scalarDiffusion),this.scalarDiffusionRhs=null,this.scalarDiffusion=null,c)){const d=t;this.scalarDiffusionRhs=O(t,this.dye.width,this.dye.height,d.R32F,d.RED,t.FLOAT,t.NEAREST),this.scalarDiffusion=Se(t,this.dye.width,this.dye.height,d.R32F,d.RED,t.FLOAT,t.NEAREST)}this.scalarAdvected=l(this.scalarAdvected,this.useMacCormack&&(Be(this.config.FLOW)||q(this.config)));const u=je(this.ext,this.config),h=this.useMacCormack&&u,f=this.useMacCormackDye();this.dyeAdvected=l(this.dyeAdvected,h||f,h),!u&&this.thermalMrtFbo&&(t.deleteFramebuffer(this.thermalMrtFbo),this.thermalMrtFbo=null),this.emission=l(this.emission,ce(this.config),!1),this.scalarFloat=i}initSimulationFramebuffers(e,t){this.invalidateVelocitySnapshots();const i=this.gl,s=pe(i,this.config.SIM_RESOLUTION,this.bufferWidth(),this.bufferHeight()),o=this.ext.halfFloatTexType,a=this.ext.formatRG,n=this.ext.formatR,l=this.ext.supportLinearFiltering?i.LINEAR:i.NEAREST,c=t??this.createOutletRelaxChains(this.config,s.width,s.height);i.disable(i.BLEND);try{e==="fresh"||this.velocity==null?this.velocity=Se(i,s.width,s.height,a.internalFormat,a.format,o,l):this.velocity=Tt(i,this.velocity,s.width,s.height,a.internalFormat,a.format,o,l,this.copyProgram,this.blit),e==="preserve"&&(y(i,this.velocitySource),y(i,this.divergence),y(i,this.curlFBO),Z(i,this.pressure)),this.velocitySource=O(i,s.width,s.height,a.internalFormat,a.format,o,i.NEAREST),this.divergence=O(i,s.width,s.height,n.internalFormat,n.format,o,i.NEAREST),this.curlFBO=O(i,s.width,s.height,n.internalFormat,n.format,o,i.NEAREST),this.pressure=Se(i,s.width,s.height,n.internalFormat,n.format,o,i.NEAREST),this.replaceOutletRelaxChains(c),this.syncAccelTarget(!0)}catch(u){if(!t)for(const h of c)for(const f of h)y(i,f);throw u}}syncAccelTarget(e=!1){const t=this.gl,i=this.config.DISTORTION_FIELD==="acceleration"&&this.config.DISTORTION;if(this.accelPrev&&(!i||e)&&(y(t,this.accelPrev),this.accelPrev=null),!i){this.accelValid=!1;return}if(this.accelPrev)return;const s=this.ext.formatRG;this.accelPrev=O(t,this.velocity.width,this.velocity.height,s.internalFormat,s.format,this.ext.halfFloatTexType,this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST),this.accelValid=!1}replaceOutletRelaxChains(e){for(const t of this.outletReduceChains)for(const i of t)y(this.gl,i);this.outletReduceChains=e}createOutletRelaxChains(e,t,i){const s=[[],[]];if(!Je(e.FLOW))return s;const o=this.gl,a=this.ext.formatRG;try{for(let n=0;n<2;n++){let l=t,c=i;do n===0?c=Math.ceil(c/8):l=Math.ceil(l/8),s[n].push(O(o,l,c,a.internalFormat,a.format,this.ext.halfFloatTexType,o.NEAREST));while((n===0?c:l)>1)}return s}catch(n){for(const l of s)for(const c of l)y(o,c);throw n}}initPostprocessFramebuffers(e){this.initBloomFramebuffers(e),this.initSunraysFramebuffers(e)}initBloomFramebuffers(e){const t=this.gl;if(!this.config.BLOOM){y(t,this.bloom??void 0);for(const c of this.bloomFramebuffers)y(t,c);this.bloom=null,this.bloomFramebuffers=[];return}const i=pe(t,this.config.BLOOM_RESOLUTION,this.bufferWidth(),this.bufferHeight()),s=this.ext.halfFloatTexType,o=this.ext.formatRGBA,a=this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST;let n=null;const l=[];try{n=O(t,i.width,i.height,o.internalFormat,o.format,s,a);for(let c=0;c<this.config.BLOOM_ITERATIONS;c++){const u=i.width>>c+1,h=i.height>>c+1;if(u<2||h<2)break;l.push(O(t,u,h,o.internalFormat,o.format,s,a))}}catch(c){y(t,n??void 0);for(const u of l)y(t,u);throw c}if(e==="preserve"){y(t,this.bloom??void 0);for(const c of this.bloomFramebuffers)y(t,c)}this.bloom=n,this.bloomFramebuffers=l}initSunraysFramebuffers(e){const t=this.gl;if(!this.config.SUNRAYS){y(t,this.sunrays??void 0),y(t,this.sunraysTemp??void 0),this.sunrays=null,this.sunraysTemp=null;return}const i=pe(t,this.config.SUNRAYS_RESOLUTION,this.bufferWidth(),this.bufferHeight()),s=this.ext.halfFloatTexType,o=this.ext.formatR,a=this.ext.supportLinearFiltering?t.LINEAR:t.NEAREST;let n=null,l=null;try{n=O(t,i.width,i.height,o.internalFormat,o.format,s,a),l=O(t,i.width,i.height,o.internalFormat,o.format,s,a)}catch(c){throw y(t,n??void 0),y(t,l??void 0),c}e==="preserve"&&(y(t,this.sunrays??void 0),y(t,this.sunraysTemp??void 0)),this.sunrays=n,this.sunraysTemp=l}initGlassFramebuffer(){const e=this.gl;this.sceneFBO&&(y(e,this.sceneFBO),this.sceneFBO=null),!(!this.config.GLASS||!this.config.CONTAINER_SHAPE)&&(this.sceneFBO=O(e,this.bufferWidth(),this.bufferHeight(),e.RGBA,e.RGBA,e.UNSIGNED_BYTE,e.LINEAR))}initDistortionFallback(){const e=this.gl;this.distortionTexture||(this.distortionTexture=e.createTexture()),e.bindTexture(e.TEXTURE_2D,this.distortionTexture),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([255,255,255,255])),this.distortionTextureW=1,this.distortionTextureH=1,this.distortionImgRatio=1}loadDistortionImage(e){const t=this.gl;if(!e){this.distortionTexture&&(t.deleteTexture(this.distortionTexture),this.distortionTexture=null,this.distortionLoadedUrl=null,this.distortionTextureW=0,this.distortionTextureH=0),this.config.DISTORTION&&this.initDistortionFallback(),this.invalidateRender();return}if(e===this.distortionLoadedUrl)return;const i=new Image;i.crossOrigin="anonymous",i.onload=()=>{if(!(this.disposed||this.contextLost)&&this.config.DISTORTION_IMAGE_URL===e)try{this.withGl(()=>this.uploadDistortionImage(t,i,e))}catch{}},i.onerror=()=>{this.disposed||this.contextLost||this.config.DISTORTION_IMAGE_URL===e&&(this.withGl(()=>{this.distortionTexture&&(t.deleteTexture(this.distortionTexture),this.distortionTexture=null,this.distortionTextureW=0,this.distortionTextureH=0),this.distortionLoadedUrl=null,this.initDistortionFallback()}),this.invalidateRender())},i.src=e}uploadDistortionImage(e,t,i){t.naturalWidth>0&&t.naturalHeight>0&&(this.distortionTexture||(this.distortionTexture=e.createTexture()),e.bindTexture(e.TEXTURE_2D,this.distortionTexture),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),this.distortionImgRatio=t.naturalWidth/t.naturalHeight,this.distortionLoadedUrl=i,this.distortionTextureW=t.naturalWidth,this.distortionTextureH=t.naturalHeight,this.invalidateRender())}loadRevealCoverImage(e){if(!e){this.revealCoverTexture&&(this.gl.deleteTexture(this.revealCoverTexture),this.revealCoverTexture=null),this.revealCoverLoadedUrl=null,this.revealCoverReady=!1,this.revealCoverTextureW=0,this.revealCoverTextureH=0,this.revealCoverImgRatio=1,this.invalidateRender();return}if(e===this.revealCoverLoadedUrl&&this.revealCoverReady)return;const t=new Image;t.crossOrigin="anonymous",t.onload=()=>{if(!(this.disposed||this.contextLost)&&this.config.REVEAL_COVER_IMAGE_URL===e)try{this.withGl(()=>this.uploadRevealCoverImage(this.gl,t,e))}catch{}},t.onerror=()=>{this.disposed||this.contextLost||this.config.REVEAL_COVER_IMAGE_URL===e&&(this.withGl(()=>{this.revealCoverTexture&&(this.gl.deleteTexture(this.revealCoverTexture),this.revealCoverTexture=null)}),this.revealCoverLoadedUrl=null,this.revealCoverReady=!1,this.revealCoverTextureW=0,this.revealCoverTextureH=0,this.revealCoverImgRatio=1,this.invalidateRender())},t.src=e}uploadRevealCoverImage(e,t,i){t.naturalWidth>0&&t.naturalHeight>0&&(this.revealCoverTexture||(this.revealCoverTexture=e.createTexture()),e.bindTexture(e.TEXTURE_2D,this.revealCoverTexture),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),this.revealCoverImgRatio=t.naturalWidth/t.naturalHeight,this.revealCoverLoadedUrl=i,this.revealCoverReady=!0,this.revealCoverTextureW=t.naturalWidth,this.revealCoverTextureH=t.naturalHeight,this.invalidateRender())}createMaskCanvas(e,t=!1){const i=Math.max(1e-4,this.bufferWidth()/Math.max(1,this.bufferHeight())),s=Math.max(1,i>=1?e:Math.round(e*i)),o=Math.max(1,i>=1?Math.round(e/i):e);if(t&&this.maskCanvas&&this.maskCanvasCtx)return this.maskCanvas.width!==s||this.maskCanvas.height!==o?(this.maskCanvas.width=s,this.maskCanvas.height=o):(this.maskCanvasCtx.setTransform(1,0,0,1,0,0),this.maskCanvasCtx.clearRect(0,0,s,o)),this.maskCanvasCtx.fillStyle="white",{ctx:this.maskCanvasCtx,canvas:this.maskCanvas,width:s,height:o};let a,n;if(typeof OffscreenCanvas<"u")a=new OffscreenCanvas(s,o),n=a.getContext("2d");else{const l=document.createElement("canvas");l.width=s,l.height=o,a=l,n=l.getContext("2d")}return n.fillStyle="white",t&&(this.maskCanvas=a,this.maskCanvasCtx=n),{ctx:n,canvas:a,width:s,height:o}}drawMaskItem(e,t,i,s){const o=s.scale??1,a=(s.offset?.x??0)*t,n=-(s.offset?.y??0)*i;if(s.d){const[l,c,u,h]=s.viewBox??[0,0,100,100];if(!(u>0&&h>0))return null;if(e.translate(a,n),s.fit==="fill")e.scale(t/u*o,i/h*o),e.translate(-l,-c);else{const d=Math.min(t/u,i/h)*o;e.translate((t-u*d)/2,(i-h*d)/2),e.scale(d,d),e.translate(-l,-c)}const f=new Path2D(s.d);return e.fill(f,s.fillRule??"nonzero"),f}else if(s.text){e.font=s.font??"bold 72px sans-serif",e.textAlign="center",e.textBaseline="alphabetic";const l=e.measureText(s.text),c=l.width,u=l.actualBoundingBoxAscent,h=l.actualBoundingBoxDescent,f=u+h;if(!(c>0&&f>0))return null;const d=s.padding??.9,m=Math.min(t*d/c,i*d/f)*o;e.setTransform(m,0,0,m,t/2+a,i/2+n),e.fillText(s.text,0,(u-h)/2)}return null}uploadAlphaMaskDirect(e,t,i){const s=this.gl,o=this.maskTexture!==null&&this.maskW===t&&this.maskH===i,a=o?this.maskTexture:s.createTexture();return!o&&this.maskTexture&&s.deleteTexture(this.maskTexture),s.bindTexture(s.TEXTURE_2D,a),o||(s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),s.pixelStorei(s.UNPACK_ALIGNMENT,1),o?s.texSubImage2D(s.TEXTURE_2D,0,0,0,s.RED,s.UNSIGNED_BYTE,e):s.texImage2D(s.TEXTURE_2D,0,s.R8,s.RED,s.UNSIGNED_BYTE,e),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_ALIGNMENT,4),a}estimatePathAreaFraction(e,t,i,s,o){let n=0;for(let l=0;l<16;l++){const c=(l+.5)/16*o;for(let u=0;u<16;u++)e.isPointInPath(t,(u+.5)/16*s,c,i)&&n++}return n/256}uploadAlphaMask(e,t,i,s){const o=e.getImageData(0,0,t,i),a=new Uint8Array(t*i);for(let c=0;c<a.length;c++)a[c]=o.data[c*4+3];s?.blur&&s.blur>0&&Qs(a,t,i,s.blur);const n=this.gl;s?.textureUnit!==void 0&&n.activeTexture(s.textureUnit);const l=n.createTexture();if(n.bindTexture(n.TEXTURE_2D,l),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_ALIGNMENT,1),this.ext.isWebGL2){const c=n;c.texImage2D(c.TEXTURE_2D,0,c.R8,t,i,0,c.RED,c.UNSIGNED_BYTE,a)}else n.texImage2D(n.TEXTURE_2D,0,n.LUMINANCE,t,i,0,n.LUMINANCE,n.UNSIGNED_BYTE,a);return n.pixelStorei(n.UNPACK_ALIGNMENT,4),{data:a,texture:l}}initMaskTexture(){const e=this.gl,t=this.config.CONTAINER_SHAPE;if(!t||t.type!=="svgPath"){this.maskTexture&&(e.deleteTexture(this.maskTexture),this.maskTexture=null,this.maskData=null),this.maskPathProbe=null,y(e,this.containerSdf??void 0),this.containerSdf=null;return}if(this.canUseGpuSvgMask()){const{ctx:l,canvas:c,width:u,height:h}=this.createMaskCanvas(t.maskResolution??512,!0),f=this.drawMaskItem(l,u,h,t),d=t.fillRule??"nonzero";this.maskTexture=this.uploadAlphaMaskDirect(c,u,h),this.maskData=null,this.maskW=u,this.maskH=h,this.maskPathProbe=f?{path:f,fillRule:d,width:u,height:h}:null,this.maskAreaFractionCache=f?this.estimatePathAreaFraction(l,f,d,u,h):1,this.containerSdf=this.buildMaskSdf(this.maskTexture,u,h,this.containerSdf);return}this.maskTexture&&(e.deleteTexture(this.maskTexture),this.maskTexture=null,this.maskData=null),this.maskPathProbe=null;const{ctx:i,width:s,height:o}=this.createMaskCanvas(t.maskResolution??512);this.drawMaskItem(i,s,o,t);const{data:a,texture:n}=this.uploadAlphaMask(i,s,o);this.maskData=a,this.maskW=s,this.maskH=o,this.maskAreaFractionCache=vo({data:a}),this.maskTexture=n,this.containerSdf=this.buildMaskSdf(n,s,o,this.containerSdf)}takeStartedJumpFlood(){const e=this.startedJumpFlood;return this.startedJumpFlood=null,e}buildMaskSdf(e,t,i,s){if(!bt(this.ext))return null;const o=this.host;return this.jumpFlood??=new oo(this.gl,this.ext,o?(a,n)=>o.program(a,Ae,n):this.takeStartedJumpFlood()??this.baseVertexShader,this.blit),this.jumpFlood.build(e,t,i,s)}getMaskSdf(e){const t=e==="container"?this.containerSdf:this.obstructionSdf;return t?{texture:t.texture,width:t.width,height:t.height}:null}initObstructionMaskTexture(){const e=this.gl,t=this.config.OBSTRUCTIONS;if(this.obstructionMaskTexture&&(e.deleteTexture(this.obstructionMaskTexture),this.obstructionMaskTexture=null,this.obstructionMaskData=null),!t||t.length===0){y(e,this.obstructionSdf??void 0),this.obstructionSdf=null;return}const{ctx:i,width:s,height:o}=this.createMaskCanvas(512);for(const l of t)i.save(),this.drawMaskItem(i,s,o,l),i.restore();const{data:a,texture:n}=this.uploadAlphaMask(i,s,o);this.obstructionMaskData=a,this.obstructionMaskW=s,this.obstructionMaskH=o,this.obstructionMaskTexture=n,this.obstructionSdf=this.buildMaskSdf(n,s,o,this.obstructionSdf)}initSolidMaskTexture(){const e=this.gl,t=this.config.OPEN_BOUNDARY?null:this.config.CONTAINER_SHAPE,i=!!this.obstructionMaskData;if(!t&&!i){this.disposeSolidMask(),this.solidMaskW=0,this.solidMaskH=0;return}if(this.canUseGpuSvgMask()&&!this.config.OPEN_BOUNDARY&&this.maskTexture&&this.solidMaskFromCoverageProgram){const f=e,d=this.maskW,m=this.maskH;(!this.solidMaskFBO||this.solidMaskFBO.width!==d||this.solidMaskFBO.height!==m)&&(this.disposeSolidMask(),this.solidMaskFBO=O(f,d,m,f.R8,f.RED,f.UNSIGNED_BYTE,f.NEAREST)),e.disable(e.BLEND),this.solidMaskFromCoverageProgram.bind(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.maskTexture),e.uniform1i(this.solidMaskFromCoverageProgram.uniforms.uMaskTexture,0),this.blit(this.solidMaskFBO),this.solidMaskTexture=this.solidMaskFBO.texture,this.solidMaskData=null,this.solidMaskW=d,this.solidMaskH=m;return}this.disposeSolidMask();const s=Math.max(t?.type==="svgPath"?t.maskResolution??512:512,i?512:0),o=this.bufferWidth()/this.bufferHeight(),a=o>=1?s:Math.round(s*o),n=o>=1?Math.round(s/o):s,l=this.getMaskCtx(),c=this.getObstructionCtx(),u=new Uint8Array(a*n);for(let f=0;f<n;f++){const d=1-(f+.5)/n;for(let m=0;m<a;m++){const g=(m+.5)/a,v=t?li(t,g,d,o,l)<.5:!1,E=Ct(g,d,c)>=.5;u[f*a+m]=v||E?255:0}}this.solidMaskData=u,this.solidMaskW=a,this.solidMaskH=n;const h=e.createTexture();if(e.bindTexture(e.TEXTURE_2D,h),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_ALIGNMENT,1),this.ext.isWebGL2){const f=e;f.texImage2D(f.TEXTURE_2D,0,f.R8,a,n,0,f.RED,f.UNSIGNED_BYTE,u)}else e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,a,n,0,e.LUMINANCE,e.UNSIGNED_BYTE,u);e.pixelStorei(e.UNPACK_ALIGNMENT,4),this.solidMaskTexture=h}initSolidDerivedTextures(){this.initSolidNeighborTexture(),this.initSolidClearanceTexture()}initSolidNeighborTexture(){const e=this.gl;if(!this.velocity||!this.solidMaskData&&!this.solidMaskFBO){this.disposeSolidNeighbors();return}const t=this.velocity.width,i=this.velocity.height;if(this.solidMaskFBO&&this.solidMaskTexture&&this.solidNeighborsFromMaskProgram){const a=e;(!this.solidNeighborFBO||this.solidNeighborFBO.width!==t||this.solidNeighborFBO.height!==i)&&(this.disposeSolidNeighbors(),this.solidNeighborFBO=O(a,t,i,a.RGBA8,a.RGBA,a.UNSIGNED_BYTE,a.NEAREST)),e.disable(e.BLEND),this.solidNeighborsFromMaskProgram.bind(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.solidMaskTexture),e.uniform1i(this.solidNeighborsFromMaskProgram.uniforms.uSolidMask,0),e.uniform2f(this.solidNeighborsFromMaskProgram.uniforms.texelSize,1/t,1/i),this.blit(this.solidNeighborFBO),this.solidNeighborTexture=this.solidNeighborFBO.texture;return}if(this.disposeSolidNeighbors(),!this.solidMaskData)return;const s=go({data:this.solidMaskData,width:this.solidMaskW,height:this.solidMaskH},t,i),o=e.createTexture();e.bindTexture(e.TEXTURE_2D,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,i,0,e.RGBA,e.UNSIGNED_BYTE,s),this.solidNeighborTexture=o}initSolidClearanceTexture(){const e=this.gl;if(this.solidClearanceTexture&&(e.deleteTexture(this.solidClearanceTexture),this.solidClearanceTexture=null),!this.useMacCormack||!this.solidMaskData||!this.velocity)return;const t=this.velocity.width,i=this.velocity.height,s=po({data:this.solidMaskData,width:this.solidMaskW,height:this.solidMaskH},t,i),o=e.createTexture();if(e.bindTexture(e.TEXTURE_2D,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_ALIGNMENT,1),this.ext.isWebGL2){const a=e;a.texImage2D(a.TEXTURE_2D,0,a.R8,t,i,0,a.RED,a.UNSIGNED_BYTE,s)}else e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,t,i,0,e.LUMINANCE,e.UNSIGNED_BYTE,s);e.pixelStorei(e.UNPACK_ALIGNMENT,4),this.solidClearanceTexture=o}initPrescribedGridTextures(){const e=this.gl,t=this.config.FLOW?.prescribed;if(this.prescribedVelocityTexture&&(e.deleteTexture(this.prescribedVelocityTexture),this.prescribedVelocityTexture=null),this.prescribedScalarTexture&&(e.deleteTexture(this.prescribedScalarTexture),this.prescribedScalarTexture=null),this.prescribedVelocityScale=1,this.prescribedScalarScale=1,!t||t.kind!=="grid")return;t.velocity&&(this.prescribedVelocityScale=t.velocity.scale??1e3,this.prescribedVelocityTexture=this.createPrescribedTexture(t.velocity,2,this.prescribedVelocityScale,!0));const i=this.config.FLOW?.visualization?.scalar??this.config.FLOW?.scalarFields?.[0]?.name??"temperature",s=t.scalars?.[i]??Object.values(t.scalars??{})[0];s&&(this.prescribedScalarScale=s.scale??1,this.prescribedScalarTexture=this.createPrescribedTexture(s,1,this.prescribedScalarScale,!1))}createPrescribedTexture(e,t,i,s){const o=this.gl,a=new Uint8Array(e.width*e.height*4);for(let l=0;l<e.width*e.height;l++){if(t===2){const c=Number(e.data[l*2]??0),u=Number(e.data[l*2+1]??0);a[l*4]=Math.round(te(c/i*.5+.5)*255),a[l*4+1]=Math.round(te(u/i*.5+.5)*255)}else{const c=Number(e.data[l]??0);a[l*4]=Math.round(te(s?c/i*.5+.5:c/i)*255),a[l*4+1]=a[l*4],a[l*4+2]=a[l*4]}a[l*4+3]=255}const n=o.createTexture();return o.bindTexture(o.TEXTURE_2D,n),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,this.ext.supportLinearFiltering?o.LINEAR:o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,this.ext.supportLinearFiltering?o.LINEAR:o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.pixelStorei(o.UNPACK_ALIGNMENT,1),o.texImage2D(o.TEXTURE_2D,0,o.RGBA,e.width,e.height,0,o.RGBA,o.UNSIGNED_BYTE,a),o.pixelStorei(o.UNPACK_ALIGNMENT,4),n}hasMaskWork(){return!!(this.config.CONTAINER_SHAPE||this.config.OBSTRUCTIONS&&this.config.OBSTRUCTIONS.length)}needsScalarFBO(){return Ot(this.config.FLOW)}shouldMaskPhysics(){return!!(this.config.OBSTRUCTIONS&&this.config.OBSTRUCTIONS.length)||!!this.config.CONTAINER_SHAPE&&!this.config.OPEN_BOUNDARY}initStickyMaskTexture(){const e=this.gl,t=this.config.STICKY_MASK;if(this.stickyMaskTexture&&(e.deleteTexture(this.stickyMaskTexture),this.stickyMaskTexture=null),this.stickyMaskW=0,this.stickyMaskH=0,!this.config.STICKY||!t||!t.text&&!t.d)return;const{ctx:i,width:s,height:o}=this.createMaskCanvas(t.maskResolution??512);this.drawMaskItem(i,s,o,t);const{texture:a}=this.uploadAlphaMask(i,s,o,{blur:t.blur,textureUnit:e.TEXTURE7});this.stickyMaskTexture=a,this.stickyMaskW=s,this.stickyMaskH=o}bindStickyMask(){const e=this.gl;e.activeTexture(e.TEXTURE7),e.bindTexture(e.TEXTURE_2D,this.stickyMaskTexture??this.stickyFallbackTexture)}applyMask(e){const t=this.config.OPEN_BOUNDARY?null:this.config.CONTAINER_SHAPE,i=!!this.obstructionMaskTexture;if(!t&&!i)return;const s=this.gl;if(this.applyMaskProgram.bind(),s.uniform1i(this.applyMaskProgram.uniforms.uTarget,e.read.attach(0)),s.uniform1f(this.applyMaskProgram.uniforms.uHasObstruction,i?1:0),s.activeTexture(s.TEXTURE2),s.bindTexture(s.TEXTURE_2D,this.obstructionMaskTexture??this.stickyFallbackTexture),s.uniform1i(this.applyMaskProgram.uniforms.uObstructionMask,2),!t){s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,-1),this.blit(e.write),e.swap();return}if(t.type==="svgPath"){if(!this.maskTexture)return;s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,4),s.activeTexture(s.TEXTURE1),s.bindTexture(s.TEXTURE_2D,this.maskTexture),s.uniform1i(this.applyMaskProgram.uniforms.uMaskTexture,1),this.blit(e.write),e.swap();return}s.uniform1f(this.applyMaskProgram.uniforms.uCx,t.cx),s.uniform1f(this.applyMaskProgram.uniforms.uCy,t.cy),t.type==="circle"?(s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,0),s.uniform1f(this.applyMaskProgram.uniforms.uRadius,t.radius),s.uniform1f(this.applyMaskProgram.uniforms.uAspect,this.bufferWidth()/this.bufferHeight())):t.type==="frame"?(s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,1),s.uniform1f(this.applyMaskProgram.uniforms.uAspect,this.bufferWidth()/this.bufferHeight()),s.uniform1f(this.applyMaskProgram.uniforms.uHalfW,t.halfW),s.uniform1f(this.applyMaskProgram.uniforms.uHalfH,t.halfH),s.uniform1f(this.applyMaskProgram.uniforms.uInnerCornerRadius,t.innerCornerRadius??0),s.uniform1f(this.applyMaskProgram.uniforms.uOuterHalfW,t.outerHalfW??.5),s.uniform1f(this.applyMaskProgram.uniforms.uOuterHalfH,t.outerHalfH??.5),s.uniform1f(this.applyMaskProgram.uniforms.uOuterCornerRadius,t.outerCornerRadius??0)):t.type==="roundedRect"?(s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,2),s.uniform1f(this.applyMaskProgram.uniforms.uAspect,this.bufferWidth()/this.bufferHeight()),s.uniform1f(this.applyMaskProgram.uniforms.uHalfW,t.halfW),s.uniform1f(this.applyMaskProgram.uniforms.uHalfH,t.halfH),s.uniform1f(this.applyMaskProgram.uniforms.uInnerCornerRadius,t.cornerRadius)):t.type==="annulus"&&(s.uniform1i(this.applyMaskProgram.uniforms.uShapeType,3),s.uniform1f(this.applyMaskProgram.uniforms.uRadius,t.outerRadius),s.uniform1f(this.applyMaskProgram.uniforms.uInnerRadius,t.innerRadius),s.uniform1f(this.applyMaskProgram.uniforms.uAspect,this.bufferWidth()/this.bufferHeight())),this.blit(e.write),e.swap()}contrastRef(e){return!e.TRANSPARENT&&this.contrastOutlineFor(e)?e.BACK_COLOR:e.CONTRAST_COLOR}contrastOutlineFor(e){return e.CONTRAST_MODE==="outline"&&!e.DISTORTION&&!e.REVEAL&&e.CONTAINER_SHAPE?.type==="svgPath"}colorRampActive(e=this.config){return!!e.COLOR_RAMP&&e.COLOR_RAMP.length>=2&&!e.REVEAL&&!e.DISTORTION&&!Q(e)&&!ce(e)}displayKeywords(e){const t=[];if(ce(e)&&t.push("EMISSION"),Q(e)&&t.push("ABSORPTION"),e.COLOR_RAMP&&e.COLOR_RAMP.length>=2&&!e.REVEAL&&!e.DISTORTION&&!Q(e)&&!ce(e)&&t.push("COLOR_RAMP"),e.SHADING&&!q(e)&&t.push("SHADING"),e.SPECULAR>0&&!e.REVEAL&&!q(e)&&t.push("SPECULAR"),e.REFRACTION>0&&e.DISTORTION&&t.push("REFRACTION"),e.BLOOM&&!Q(e)&&t.push("BLOOM"),e.SUNRAYS&&!Q(e)&&t.push("SUNRAYS"),e.TONE_MAPPING==="agx"?t.push("TONE_MAP_AGX"):e.TONE_MAPPING==="neutral"&&t.push("TONE_MAP_NEUTRAL"),e.CONTAINER_SHAPE&&t.push("CONTAINER_MASK"),e.MIN_CONTRAST>1&&this.contrastRef(e)&&t.push(this.contrastOutlineFor(e)?"CONTRAST_OUTLINE":"CONTRAST_FLOOR"),!e.DISTORTION&&e.OBSTRUCTIONS&&e.OBSTRUCTIONS.length&&(t.push("OBSTRUCTION_MASK"),e.OBSTRUCTION_COLOR&&t.push("OBSTRUCTION_FILL")),bt(this.ext)&&(e.CONTAINER_SHAPE?.type==="svgPath"||t.includes("OBSTRUCTION_MASK"))&&t.push("MASK_SDF"),this.flowVisualizationActiveFor(e)&&t.push("FLOW_VISUALIZATION"),e.DISTORTION){t.push("DISTORTION");const i=Gi(e.DISTORTION_FIELD);i&&t.push(i)}else e.REVEAL&&t.push("REVEAL");return e.REVEAL&&!e.DISTORTION&&e.REVEAL_COVER_IMAGE_URL&&t.push("REVEAL_COVER_IMAGE"),t}updateKeywords(e){const t=e??this.displayMaterial.prepareKeywords(this.displayKeywords(this.config));this.displayMaterial.activatePrepared(t)}invalidateRender(){this.renderDirty=!0,this.wake()}hasPendingFrameInput(){return this.pendingRandomSplats>0||this.pointers.some(e=>e.moved)}elapsedSeconds(){return this.simTime}wake(){this.settled&&(this.settled=!1,this.settleFrames=0,this.settleQuietChecks=0,this.settleInterval=qe,this.resetPointerDtOnNextFrame=!0,this.resume())}trackSettle(){if(!this.autoStart||this.deterministicMode||this.config.PAUSED||this.hasPendingFrameInput()||this.lockProbe!==null||this.config.DENSITY_LOCK_TARGET!==null&&this.config.DENSITY_LOCK_TARGET>0&&!this.manualDecayLock&&!this.targetDecayLock&&this.currentDensityDissipation()>0&&!this.config.REVEAL&&!this.config.STICKY||this.pointers.some(t=>t.pressed||t.moved)||Ys(this.config,this.elapsedSeconds())||this.tracers||this.flowVisualizationActive()&&this.solverMayContainContent){this.settleFrames=0,this.settleQuietChecks=0,this.settleInterval=qe,this.cancelSettleProbe();return}const e=this.pollSettleProbe();if(!this.failed){if(e===!1){this.settleQuietChecks=0;const i=this.config.DENSITY_DISSIPATION===0&&this.config.VELOCITY_DISSIPATION===0&&this.config.VISCOSITY===0&&this.config.WALL_FRICTION===0?480:90;this.settleInterval=Math.min(i,this.settleInterval*2)}else if(e===!0&&(this.settleInterval=qe,++this.settleQuietChecks>=Ws)){this.renderDirty&&(this.renderCore(null),this.renderDirty=!1),this.settled=!0,this.stopRaf(),this.resetPerformanceGovernor();return}this.advanceSettleProbe(),!this.failed&&++this.settleFrames>=this.settleInterval&&!this.settleProbe&&(this.settleFrames=0,this.issueSettleProbe())}}settleCheckMs=0;settleCheckCount=0;settleReadbackMs=0;get settleCheckStats(){return{checks:this.settleCheckCount,totalMs:this.settleCheckMs,stageMs:this.settleCheckMs-this.settleReadbackMs,readbackMs:this.settleReadbackMs}}cancelLockProbe(){this.lockEpoch++,this.lockCheckFrames=0,this.lockProbe?.sync&&!this.contextLost&&this.withGl(()=>this.gl.deleteSync(this.lockProbe.sync)),this.lockProbe=null}checkDensityLockTarget(){const e=this.config.DENSITY_LOCK_TARGET;if(e===null||!(e>0)||this.manualDecayLock||this.targetDecayLock||!this.dyeMayContainContent||this.config.REVEAL||this.config.STICKY||this.currentDensityDissipation()<=0||this.disposed||this.contextLost||this.failed||this.settleProbe)return;const t=this.gl,i=!this.canReadSettleFloat(),s=i?Math.max(1,e*2):1;if(this.deterministicMode){this.cancelLockProbe(),this.prepareSettleChain(this.dye.read,this.settleDyeChain,i),this.settleReducePass(this.dye.read,this.settleDyeChain[0],1,1,1,0,0,1/s,!1);for(let l=1;l<this.settleDyeChain.length;l++)this.settleReducePass(this.settleDyeChain[l-1],this.settleDyeChain[l],1,0,0,0);const a=this.settleDyeChain[this.settleDyeChain.length-1];this.ext.isWebGL2&&t.bindBuffer(t.PIXEL_PACK_BUFFER,null),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo);let n;i?(t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,this.lockBytes),n=this.lockBytes[0]/255*s):(t.readPixels(0,0,1,1,t.RGBA,t.FLOAT,this.lockPixels),n=this.lockPixels[0]),t.bindFramebuffer(t.FRAMEBUFFER,null),Number.isFinite(n)&&n<=e&&(this.targetDecayLock=!0);return}const o=this.lockProbe;if(o){if(o.epoch!==this.lockEpoch){this.cancelLockProbe();return}if(o.ready&&o.bytes){this.lockProbe=null;const c=this.lockBytes[0]/255*o.scale;Number.isFinite(c)&&c<=e&&(this.targetDecayLock=!0);return}if(o.sync){const c=t,u=c.getSyncParameter(o.sync,c.SYNC_STATUS);if(u===c.UNSIGNALED||(c.deleteSync(o.sync),this.lockProbe=null,u!==c.SIGNALED||o.epoch!==this.lockEpoch))return;this.lockPixels.fill(NaN),c.bindBuffer(c.PIXEL_PACK_BUFFER,this.lockPbo),c.getBufferSubData(c.PIXEL_PACK_BUFFER,0,this.lockPixels),c.bindBuffer(c.PIXEL_PACK_BUFFER,null);const h=this.lockPixels[0];Number.isFinite(h)&&h<=e&&(this.targetDecayLock=!0);return}if(o.dyeLevel<this.settleDyeChain.length){const c=o.dyeLevel++;this.settleReducePass(this.settleDyeChain[c-1],this.settleDyeChain[c],1,0,0,0);return}const a=this.settleDyeChain[this.settleDyeChain.length-1];if(o.bytes){this.ext.isWebGL2&&t.bindBuffer(t.PIXEL_PACK_BUFFER,null),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo),t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,this.lockBytes),t.bindFramebuffer(t.FRAMEBUFFER,null),this.lockProbe=null;const c=this.lockBytes[0]/255*o.scale;Number.isFinite(c)&&c<=e&&(this.targetDecayLock=!0);return}const n=t;if(!this.lockPbo){if(this.lockPbo=n.createBuffer(),!this.lockPbo){this.cancelLockProbe();return}n.bindBuffer(n.PIXEL_PACK_BUFFER,this.lockPbo),n.bufferData(n.PIXEL_PACK_BUFFER,this.lockPixels.byteLength,n.STREAM_READ)}n.bindBuffer(n.PIXEL_PACK_BUFFER,this.lockPbo),n.bindFramebuffer(n.FRAMEBUFFER,a.fbo),n.readPixels(0,0,1,1,n.RGBA,n.FLOAT,0),n.bindBuffer(n.PIXEL_PACK_BUFFER,null),n.bindFramebuffer(n.FRAMEBUFFER,null);const l=n.fenceSync(n.SYNC_GPU_COMMANDS_COMPLETE,0);if(!l){this.cancelLockProbe();return}o.sync=l,n.flush();return}++this.lockCheckFrames<4||(this.lockCheckFrames=0,this.prepareSettleChain(this.dye.read,this.settleDyeChain,i),this.settleReducePass(this.dye.read,this.settleDyeChain[0],1,1,1,0,0,1/s,!1),this.lockProbe={sync:null,epoch:this.lockEpoch,dyeLevel:1,bytes:i,scale:s})}cancelSettleProbe(){this.settleEpoch++,this.settleQuietChecks=0,this.settleInterval=qe,this.settleProbe?.sync&&!this.contextLost&&this.withGl(()=>this.gl.deleteSync(this.settleProbe.sync)),this.settleProbe=null}issueSettleProbe(){if(this.settleProbe||this.disposed||this.contextLost||this.failed)return;const e=performance.now();try{this.withGl(()=>{const t=!this.canReadSettleFloat(),i=qs(this.config,this.elapsedSeconds(),[this.velocity.width,this.velocity.height,this.dye.width,this.dye.height])&&!this.maskTexture&&!this.obstructionMaskTexture&&!this.solidMaskTexture&&!this.stickyMaskTexture&&!this.scalar,s=this.gl,o=this.settleVelocityChain.length===0||this.settleDyeChain.length===0;if(o)for(let a=0;a<16&&s.getError()!==s.NO_ERROR;a++);this.prepareSettleChain(this.velocity.read,this.settleVelocityChain,t),this.prepareSettleChain(this.dye.read,this.settleDyeChain,t),this.settleReducePass(this.velocity.read,this.settleVelocityChain[0],1,1,0,t?1:0),this.settleReducePass(this.dye.read,this.settleDyeChain[0],1,1,1,t?2:0,i?0:zs(this.config),i?1:Gs(this.config),i),o&&this.checkSettleGl(),this.settleProbe={sync:null,epoch:this.settleEpoch,velocityLevel:1,dyeLevel:1,bytes:t,inert:i}})}catch(t){this.cancelSettleProbe(),this.failTransition(t)}this.settleCheckMs+=performance.now()-e}advanceSettleProbe(){const e=this.settleProbe;if(!e||e.sync||e.ready||this.disposed||this.contextLost||this.failed)return;if(e.epoch!==this.settleEpoch){this.cancelSettleProbe();return}const t=performance.now();try{this.withGl(()=>{const i=this.gl;if(e.velocityLevel<this.settleVelocityChain.length){const n=e.velocityLevel++;this.settleReducePass(this.settleVelocityChain[n-1],this.settleVelocityChain[n],1,e.bytes?1:0,e.bytes?1:0,e.bytes?3:0);return}if(e.dyeLevel<this.settleDyeChain.length){const n=e.dyeLevel++;this.settleReducePass(this.settleDyeChain[n-1],this.settleDyeChain[n],1,e.bytes?1:0,e.bytes?1:0,e.bytes?3:0);return}for(let n=0;n<16&&i.getError()!==i.NO_ERROR;n++);const s=this.settleVelocityChain[this.settleVelocityChain.length-1],o=this.settleDyeChain[this.settleDyeChain.length-1];if(e.bytes){this.settleBytes.fill(127);const n=performance.now();this.ext.isWebGL2&&i.bindBuffer(i.PIXEL_PACK_BUFFER,null),i.bindFramebuffer(i.FRAMEBUFFER,s.fbo),i.readPixels(0,0,1,1,i.RGBA,i.UNSIGNED_BYTE,this.settleBytes.subarray(0,4)),i.bindFramebuffer(i.FRAMEBUFFER,o.fbo),i.readPixels(0,0,1,1,i.RGBA,i.UNSIGNED_BYTE,this.settleBytes.subarray(4,8)),i.bindFramebuffer(i.FRAMEBUFFER,null),this.checkSettleGl(),this.settleReadbackMs+=performance.now()-n,e.ready=!0;return}if(!this.settlePbo){if(this.settlePbo=i.createBuffer(),!this.settlePbo)throw new Error("svelte-fluid: settle PBO allocation failed");i.bindBuffer(i.PIXEL_PACK_BUFFER,this.settlePbo),i.bufferData(i.PIXEL_PACK_BUFFER,this.settlePixels.byteLength,i.STREAM_READ)}i.bindBuffer(i.PIXEL_PACK_BUFFER,this.settlePbo),i.bindFramebuffer(i.FRAMEBUFFER,s.fbo),i.readPixels(0,0,1,1,i.RGBA,i.FLOAT,0),i.bindFramebuffer(i.FRAMEBUFFER,o.fbo),i.readPixels(0,0,1,1,i.RGBA,i.FLOAT,16),i.bindBuffer(i.PIXEL_PACK_BUFFER,null),i.bindFramebuffer(i.FRAMEBUFFER,null),this.checkSettleGl();const a=i.fenceSync(i.SYNC_GPU_COMMANDS_COMPLETE,0);if(!a){if(i.isContextLost()){this.cancelSettleProbe();return}throw new Error("svelte-fluid: settle fence allocation failed")}e.sync=a,i.flush()})}catch(i){this.withGl(()=>{const s=this.gl;this.ext.isWebGL2&&s.bindBuffer(s.PIXEL_PACK_BUFFER,null)}),this.cancelSettleProbe(),this.failTransition(i)}this.settleCheckMs+=performance.now()-t}pollSettleProbe(){const e=this.settleProbe;if(!e||!e.sync&&!e.ready||this.disposed||this.contextLost||this.failed)return null;if(e.bytes&&e.ready)return this.settleProbe=null,e.epoch!==this.settleEpoch?null:(this.settleCheckCount++,!Number.isFinite(this.config.DENSITY_DISSIPATION)||this.config.DENSITY_DISSIPATION<0?!1:js(this.settleBytes,this.config.DISTORTION||this.config.REVEAL,e.inert));if(e.epoch!==this.settleEpoch)return this.cancelSettleProbe(),null;const t=e.sync,i=performance.now();let s=null;try{s=this.withGl(()=>{const a=this.gl,n=a.getSyncParameter(t,a.SYNC_STATUS);if(n===a.UNSIGNALED)return null;if(n!==a.SIGNALED)throw this.checkSettleGl(),new Error("svelte-fluid: settle fence status check failed");for(let l=0;l<16&&a.getError()!==a.NO_ERROR;l++);return a.deleteSync(t),this.settleProbe=null,e.epoch!==this.settleEpoch?(this.settleQuietChecks=0,null):(this.settlePixels.fill(NaN),a.bindBuffer(a.PIXEL_PACK_BUFFER,this.settlePbo),a.getBufferSubData(a.PIXEL_PACK_BUFFER,0,this.settlePixels),a.bindBuffer(a.PIXEL_PACK_BUFFER,null),this.checkSettleGl(),!Number.isFinite(this.settlePixels[0])||!Number.isFinite(this.settlePixels[4])||this.settlePixels[0]===65504||this.settlePixels[4]===65504||(this.settleCheckCount++,!Number.isFinite(this.config.DENSITY_DISSIPATION)||this.config.DENSITY_DISSIPATION<0)?!1:e.inert?this.settlePixels[0]===0:this.config.DISTORTION||this.config.REVEAL?this.settlePixels[4]===0:Ks(this.settlePixels[0],this.settlePixels[4],this.currentDensityDissipation()))})}catch(a){this.withGl(()=>{const n=this.gl;this.ext.isWebGL2&&n.bindBuffer(n.PIXEL_PACK_BUFFER,null)}),this.cancelSettleProbe(),this.failTransition(a)}const o=performance.now()-i;return this.settleReadbackMs+=o,this.settleCheckMs+=o,s??null}prepareSettleChain(e,t,i=!1){const s=this.gl,o=Math.ceil(e.width/8),a=Math.ceil(e.height/8);if(t[0]?.width!==o||t[0]?.height!==a||this.settleByteTargets.has(t[0])!==i){const n=[],l=this.ext.formatR;try{for(let c=o,u=a;;c=Math.ceil(c/8),u=Math.ceil(u/8)){const h=O(s,c,u,i?this.ext.isWebGL2?s.RGBA8:s.RGBA:l.internalFormat,i?s.RGBA:l.format,i?s.UNSIGNED_BYTE:this.ext.halfFloatTexType,s.NEAREST);if(n.push(h),i&&this.settleByteTargets.add(h),s.checkFramebufferStatus(s.FRAMEBUFFER)!==s.FRAMEBUFFER_COMPLETE)throw new Error("svelte-fluid: incomplete settle framebuffer");if(this.checkSettleGl(),c===1&&u===1)break}}catch(c){for(const u of n)y(s,u);throw c}for(const c of t)y(s,c);t.splice(0,t.length,...n)}}settleReducePass(e,t,i,s,o,a=0,n=0,l=1,c=!1){const u=this.gl,h=this.settleMaxProgram;u.disable(u.BLEND),h.bind(),u.uniform1i(h.uniforms.uSource,e.attach(0)),u.uniform2f(h.uniforms.uSourceTexel,e.texelSizeX,e.texelSizeY),u.uniform4f(h.uniforms.uChannels,i,s,o,0),u.uniform1i(h.uniforms.uFlagMode,a),u.uniform1f(h.uniforms.uHeightVisibility,n),u.uniform1f(h.uniforms.uDyeVisibilityGain,l),u.uniform1f(h.uniforms.uInertSolver,c?1:0),u.uniform1f(h.uniforms.uFade,1-1/(1+this.config.DENSITY_DISSIPATION/60)),this.blit(t)}checkSettleGl(){const e=this.gl.getError();if(e!==this.gl.NO_ERROR&&e!==this.gl.CONTEXT_LOST_WEBGL)throw new Error(`svelte-fluid: GL error 0x${e.toString(16)} during settle probe`)}update(e){if(this.disposed||this.contextLost||this.failed||!this.rafRunning)return;if(this.initPending){if(!this.programsLinked())return;this.ensureReady()}const t=this.calcDeltaTime(),i=e===void 0||this.presentationGate.shouldSubmit(e,this.config.MAX_FPS);if(this.config.PAUSED&&!this.renderDirty&&!this.hasPendingFrameInput()){this.updateColors(t);return}this.withGl(()=>{if(this.profiler){this.profiler.beginFrame();try{this.profileGroup("solver",()=>this.simulateFrame(t,this.lastFrameDt)),this.config.PAUSED||(this.renderDirty=!0),this.renderDirty&&(this.config.PAUSED||i)&&(this.renderProfiled(null),this.renderDirty=!1)}finally{this.profiler.endFrame()}}else this.simulateFrame(t,this.lastFrameDt),this.config.PAUSED||(this.renderDirty=!0),this.renderDirty&&(this.config.PAUSED||i)&&(this.renderCore(null),this.renderDirty=!1)}),this.trackSettle()}simulateFrame(e,t=e){if(this.updateColors(e),this.applyInputs(t),!this.config.PAUSED){this.accumulateAutoSplatTimer(e);const i=this.simulationSubsteps(e),s=e/i;for(let o=0;o<i;o++)this.step(s);this.shouldSimulateDye()&&this.checkDensityLockTarget()}}profileGroup(e,t){const i=this.profiler;if(!i)return t();i.beginGroup(e);try{return t()}finally{i.endGroup()}}calcDeltaTime(){const e=performance.now(),t=Math.max(0,e-this.lastUpdateTime);this.recordPerformanceFrameTime(t);let i=t/1e3;this.resetPointerDtOnNextFrame?(this.resetPointerDtOnNextFrame=!1,this.lastFrameDt=Qe):this.lastFrameDt=i;const s=this.config.AUTO_PERFORMANCE?this.performanceSubsteps:this.config.SUBSTEPS;return i=Jo(i,this.config.MAX_TIME_STEP,s),this.lastUpdateTime=e,i}resetPerformanceGovernor(){this.performanceEmaMs=0,this.performanceTier="none",this.performanceMsSinceLastChange=0,this.performanceContinuousOverloadMs=0,this.performanceLastAction="none",this.performancePressureIterations=this.config.PRESSURE_ITERATIONS,this.performanceSubsteps=this.config.SUBSTEPS}recordPerformanceFrameTime(e){if(!this.config.AUTO_PERFORMANCE||this.deterministicMode||this.config.PAUSED)return"none";const t=Di(e),i={targetFrameMs:this.config.AUTO_PERFORMANCE_TARGET_FRAME_MS};this.performanceEmaMs=hr(this.performanceEmaMs,t),this.performanceContinuousOverloadMs=fr(this.performanceContinuousOverloadMs,this.performanceEmaMs,t,i),this.performanceMsSinceLastChange+=t;const s=dr({emaMs:this.performanceEmaMs,currentTier:this.performanceTier,msSinceLastChange:this.performanceMsSinceLastChange,continuousOverloadMs:this.performanceContinuousOverloadMs,pressureIterations:this.performancePressureIterations,substeps:this.performanceSubsteps,floors:{pressureIterations:this.config.AUTO_PERFORMANCE_MIN_PRESSURE_ITERATIONS,substeps:this.config.AUTO_PERFORMANCE_MIN_SUBSTEPS},thresholds:i});return s.changed?(this.performancePressureIterations=s.pressureIterations,this.performanceSubsteps=s.substeps,this.performanceTier=s.tier,this.performanceMsSinceLastChange=0,this.performanceContinuousOverloadMs=0,this.performanceLastAction=s.action,s.action):"none"}simulationSubsteps(e){const t=Math.max(1,Math.min(8,Math.floor(this.performanceSubsteps))),i=Math.max(1,Math.ceil(e/this.config.MAX_TIME_STEP-1e-6));return Math.max(t,i)}updateColors(e){if(this.config.COLORFUL&&(this.colorUpdateTimer+=e*this.config.COLOR_UPDATE_SPEED,this.colorUpdateTimer>=1)){this.colorUpdateTimer=xr(this.colorUpdateTimer,0,1);for(const t of this.pointers)t.color=be(this.rng)}}applyInputs(e){if(this.pendingRandomSplats>0){const t=Pr(this.pendingRandomSplats);this.pendingRandomSplats-=t,this.multipleSplats(t)}for(const t of this.pointers)t.moved&&(t.moved=!1,this.splatPointer(t,e))}accumulateAutoSplatTimer(e){const t=this.config.AUTO_SPLAT_RATE;if(t<=0){this.autoSplatTimer=0;return}this.autoSplatTimer+=e;const i=1/t,s=i*3;this.autoSplatTimer>s&&(this.autoSplatTimer=s);const o=this.hdrMultiplier(),a=this.config.CONTAINER_SHAPE,n=this.bufferWidth()/this.bufferHeight();for(;;){const l=i*(.3+this.rng()*1.7);if(this.autoSplatTimer<l)break;this.autoSplatTimer-=l;const c=this.config.AUTO_SPLAT_COUNT,u=this.config.AUTO_SPLAT_EVEN_X;for(let h=0;h<c;h++){let f;this.config.AUTO_SPLAT_COLOR?(f={...this.config.AUTO_SPLAT_COLOR},f.r*=o,f.g*=o,f.b*=o):(f=be(this.rng),f.r*=o,f.g*=o,f.b*=o);const d=this.config.AUTO_SPLAT_CENTER_X,m=this.config.AUTO_SPLAT_CENTER_Y,g=this.config.AUTO_SPLAT_BAND_WIDTH,v=this.config.AUTO_SPLAT_BAND_HEIGHT;let E=u?(h+.5)/c:Math.max(0,Math.min(1,d+(this.rng()-.5)*g)),T=Math.max(0,Math.min(1,m+(this.rng()-.5)*v));if(a||this.config.OBSTRUCTIONS){const A=this.getMaskCtx(),D=this.getObstructionCtx(),R=(_,G)=>(a?this.isOutsideContainer(a,_,G,n,A):!1)||Ct(_,G,D)>=.5;let I=10;for(;I>0&&R(E,T);)u||(E=Math.max(0,Math.min(1,d+(this.rng()-.5)*g))),T=Math.max(0,Math.min(1,m+(this.rng()-.5)*v)),I--;if(I===0)continue}let P=this.config.AUTO_SPLAT_VELOCITY_X,x=this.config.AUTO_SPLAT_VELOCITY_Y;const C=this.config.AUTO_SPLAT_SWIRL;if(C!==0){const A=this.config.CONTAINER_SHAPE,D=A&&A.type!=="svgPath"?A.cx:.5,R=A&&A.type!=="svgPath"?A.cy:.5;P=-(T-R)*C,x=(E-D)*n*C}this.splat(E,T,P,x,f)}}}flowMode(){return this.config.FLOW?.mode??"live"}applyFlowSources(e,t){const i=this.config.FLOW;if(!i?.sources?.length)return;const s=[],o=[],a=[],n=this.simTime-e;for(const l of i.sources){const c=l.kind==="line"?l.thickness:void 0,u=(l.radius??c??this.config.SPLAT_RADIUS)/100,h=l.rate??60;if(!Number.isFinite(h)||h<=0||!Number.isFinite(u)||u<=0)continue;const f=h*e;if(!Number.isFinite(f)||f<=0)continue;if(t&&l.velocity){const m=l.pulse?nr(l.pulse,n):1;s.push(this.flowSourceBatchEntry(l,{r:l.velocity.x*f*m,g:l.velocity.y*f*m,b:0},u))}const d=l.dyeCycle?lr(l.dyeCycle,n):l.dye;if(d&&(this.dyeMayContainContent=!0,o.push(this.flowSourceBatchEntry(l,{r:d.r*(l.inflow?1:f),g:d.g*(l.inflow?1:f),b:d.b*(l.inflow?1:f)},u,Te*f,l.inflow?f:0,{r:1,g:1,b:1}))),l.scalars&&this.scalar){const m=this.scalarColor(Object.fromEntries(Object.keys(l.scalars).filter(g=>l.scalars?.[g]!==void 0).map(g=>[g,1])),1);a.push(this.flowSourceBatchEntry(l,this.scalarColor(l.scalars,l.inflow?1:f),u,0,l.inflow?f:0,m))}}this.applyFlowSourceBatches(this.velocity,s,0),this.applyFlowSourceBatches(this.dye,o,this.config.STICKY?this.config.STICKY_AMPLIFY:0),this.scalar&&this.applyFlowSourceBatches(this.scalar,a,0)}flowSourceBatchEntry(e,t,i,s=0,o=0,a={r:0,g:0,b:0}){const n=this.canvas.width/this.canvas.height;return e.kind==="point"?{kind:0,profile:e.profile==="parabolic"?1:0,fromX:e.x,fromY:e.y,toX:e.x,toY:e.y,rectX:0,rectY:0,rectW:0,rectH:0,color:t,radius:Ke(i,n),dose:s,inflow:o>0?1:0,rate:o,channels:a}:e.kind==="line"?{kind:1,profile:e.profile==="parabolic"?1:0,fromX:e.from.x,fromY:e.from.y,toX:e.to.x,toY:e.to.y,rectX:0,rectY:0,rectW:0,rectH:0,color:t,radius:Ke(i,n),dose:s,inflow:o>0?1:0,rate:o,channels:a}:{kind:2,profile:e.profile==="parabolic"?1:0,fromX:0,fromY:0,toX:0,toY:0,rectX:e.x,rectY:e.y,rectW:e.width,rectH:e.height,color:t,radius:Ke(i,n),dose:s,inflow:o>0?1:0,rate:o,channels:a}}applyFlowSourceBatches(e,t,i){for(let s=0;s<t.length;s+=X)this.applyFlowSourceBatch(e,t,s,Math.min(X,t.length-s),i)}applyFlowSourceBatch(e,t,i,s,o){if(s<=0)return;const a=this.gl;this.flowSourceProgram.bind(),this.bindStickyMask(),a.uniform1i(this.flowSourceProgram.uniforms.uStickyMask,7),a.uniform1f(this.flowSourceProgram.uniforms.uStickyAmplify,o),a.uniform1i(this.flowSourceProgram.uniforms.uTarget,e.read.attach(0)),a.uniform1f(this.flowSourceProgram.uniforms.aspectRatio,this.canvas.width/this.canvas.height),a.uniform1i(this.flowSourceProgram.uniforms.uCount,s);for(let n=0;n<X;n++){const l=n<s?t[i+n]:void 0;this.flowSourceBatchKind[n]=l?.kind??0,this.flowSourceBatchProfile[n]=l?.profile??0,this.flowSourceBatchFrom[n*2]=l?.fromX??0,this.flowSourceBatchFrom[n*2+1]=l?.fromY??0,this.flowSourceBatchTo[n*2]=l?.toX??0,this.flowSourceBatchTo[n*2+1]=l?.toY??0,this.flowSourceBatchRect[n*4]=l?.rectX??0,this.flowSourceBatchRect[n*4+1]=l?.rectY??0,this.flowSourceBatchRect[n*4+2]=l?.rectW??0,this.flowSourceBatchRect[n*4+3]=l?.rectH??0,this.flowSourceBatchColor[n*3]=l?.color.r??0,this.flowSourceBatchColor[n*3+1]=l?.color.g??0,this.flowSourceBatchColor[n*3+2]=l?.color.b??0,this.flowSourceBatchRadius[n]=l?.radius??0,this.flowSourceBatchDose[n]=l?.dose??0,this.flowSourceBatchInflow[n]=l?.inflow??0,this.flowSourceBatchRate[n]=l?.rate??0,this.flowSourceBatchChannels[n*3]=Math.min(1,l?.channels?.r??0),this.flowSourceBatchChannels[n*3+1]=Math.min(1,l?.channels?.g??0),this.flowSourceBatchChannels[n*3+2]=Math.min(1,l?.channels?.b??0)}a.uniform1iv(this.arrayUniform(this.flowSourceProgram.uniforms,"uKind"),this.flowSourceBatchKind),a.uniform1iv(this.arrayUniform(this.flowSourceProgram.uniforms,"uProfile"),this.flowSourceBatchProfile),a.uniform2fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uFrom"),this.flowSourceBatchFrom),a.uniform2fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uTo"),this.flowSourceBatchTo),a.uniform4fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uRect"),this.flowSourceBatchRect),a.uniform3fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uColor"),this.flowSourceBatchColor),a.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uRadius"),this.flowSourceBatchRadius),a.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uDose"),this.flowSourceBatchDose),a.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uInflow"),this.flowSourceBatchInflow),a.uniform1fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uRate"),this.flowSourceBatchRate),a.uniform3fv(this.arrayUniform(this.flowSourceProgram.uniforms,"uChannels"),this.flowSourceBatchChannels),this.blit(e.write),e.swap()}scalarColor(e,t){const i=this.config.FLOW?.scalarFields;let s=0,o=0,a=0;for(const[n,l]of Object.entries(e)){const c=(l??0)*t,u=le(n,i);u===0?s+=c:u===1?o+=c:a+=c}return{r:s,g:o,b:a}}applyFlowForces(e){const t=this.config.FLOW?.forces;if(t?.length)for(const i of t)this.applyFlowForce(i,e)}applyFlowForce(e,t){const i=this.gl;if(e.kind==="disturbance"){if(e.acceleration===0)return;const s=this.flowDisturbanceProgram,o=e.region;s.bind(),i.uniform1i(s.uniforms.uVelocity,this.velocity.read.attach(0)),i.uniform1f(s.uniforms.dt,t),i.uniform1f(s.uniforms.uNoiseTime,this.simTime),i.uniform1f(s.uniforms.uNoiseTau,e.correlationTime),i.uniform1f(s.uniforms.uNoiseScale,e.scale),i.uniform1f(s.uniforms.uNoiseAcceleration,e.acceleration),i.uniform1f(s.uniforms.uSeed,e.seed??704),i.uniform1f(s.uniforms.uAspect,this.bufferWidth()/this.bufferHeight()),i.uniform4f(s.uniforms.uRegion,o?.x??0,o?.y??0,o?.width??1,o?.height??1),this.blit(this.velocity.write),this.velocity.swap();return}if(this.flowForceProgram.bind(),i.uniform1i(this.flowForceProgram.uniforms.uVelocity,this.velocity.read.attach(0)),this.scalar?i.uniform1i(this.flowForceProgram.uniforms.uScalar,this.scalar.read.attach(1)):(this.bindStickyMask(),i.uniform1i(this.flowForceProgram.uniforms.uScalar,7)),this.bindSolidMaskUniforms(this.flowForceProgram.uniforms,2,3),i.uniform2f(this.flowForceProgram.uniforms.uSimTexelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),i.uniform1f(this.flowForceProgram.uniforms.dt,t),e.kind==="gravity"||e.kind==="pressureGradient")i.uniform2f(this.flowForceProgram.uniforms.uGravity,e.vector.x,e.vector.y),i.uniform2f(this.flowForceProgram.uniforms.uBuoyancyDirection,0,1),i.uniform1f(this.flowForceProgram.uniforms.uBuoyancyStrength,0),i.uniform1f(this.flowForceProgram.uniforms.uBuoyancyAmbient,0),i.uniform1i(this.flowForceProgram.uniforms.uScalarChannel,0);else{const s=e.direction??{x:0,y:1};i.uniform2f(this.flowForceProgram.uniforms.uGravity,0,0),i.uniform2f(this.flowForceProgram.uniforms.uBuoyancyDirection,s.x,s.y),i.uniform1f(this.flowForceProgram.uniforms.uBuoyancyStrength,e.strength),i.uniform1f(this.flowForceProgram.uniforms.uBuoyancyAmbient,e.ambient??0),i.uniform1i(this.flowForceProgram.uniforms.uScalarChannel,le(e.scalar,this.config.FLOW?.scalarFields))}this.blit(this.velocity.write),this.velocity.swap()}applyFlowOutlets(e,t=1/60){const i=this.config.FLOW?.outlets;if(i?.length)for(const s of e){if(s==="scalar"&&!this.scalar)continue;const o=s==="velocity"?this.velocity:s==="dye"?this.dye:this.scalar,a=[];for(const n of i)if(!(s==="velocity"&&!n.clearVelocity)){if(s==="velocity"&&n.velocity==="relax"){this.applyFlowOutletBatch(o,a,t),a.length=0,this.applyFlowOutletRelax(n,t);continue}s==="scalar"&&(!this.scalar||n.clearScalars===!1)||(a.push({edge:this.flowOutletEdgeCode(n.edge),from:te(n.from??0),to:te(n.to??1),width:Math.max(.001,n.width??.035),keep:s==="dye"?n.clearDye??0:s==="scalar"?0:.25}),a.length===Ce&&(this.applyFlowOutletBatch(o,a,t),a.length=0))}this.applyFlowOutletBatch(o,a,t)}}applyFlowOutletRelax(e,t){const i=this.gl,s=this.flowOutletEdgeCode(e.edge),o=s<2?0:1,a=te(e.from??0),n=te(e.to??1),l=this.flowOutletReduceProgram;let c=this.velocity.read;l.bind(),this.bindSolidMaskUniforms(l.uniforms,1,2),i.uniform1i(l.uniforms.uAxis,o),i.uniform1f(l.uniforms.uFrom,a),i.uniform1f(l.uniforms.uTo,n);for(const[h,f]of this.outletReduceChains[o].entries())i.uniform1i(l.uniforms.uFirst,h===0?1:0),i.uniform2f(l.uniforms.uSourceSize,c.width,c.height),i.uniform1i(l.uniforms.uTarget,c.attach(0)),this.blit(f),c=f;const u=this.flowOutletRelaxProgram;u.bind(),this.bindSolidMaskUniforms(u.uniforms,2,3),i.uniform1i(u.uniforms.uTarget,this.velocity.read.attach(0)),i.uniform1i(u.uniforms.uMean,c.attach(1)),i.uniform1i(u.uniforms.uEdge,s),i.uniform1f(u.uniforms.uFrom,a),i.uniform1f(u.uniforms.uTo,n),i.uniform1f(u.uniforms.uWidth,Math.max(.001,e.width??.035)),i.uniform1f(u.uniforms.uRate,e.relaxRate??10),i.uniform1f(u.uniforms.dt,t),this.blit(this.velocity.write),this.velocity.swap()}flowOutletEdgeCode(e){return e==="left"?0:e==="right"?1:e==="top"?2:3}applyFlowOutletBatch(e,t,i=1/60){if(t.length===0)return;const s=this.gl;this.flowOutletProgram.bind(),s.uniform1f(this.flowOutletProgram.uniforms.uHeightCeiling,e===this.dye?ie:0),s.uniform1f(this.flowOutletProgram.uniforms.dt,Number.isFinite(i)?i:1/60),s.uniform1i(this.flowOutletProgram.uniforms.uTarget,e.read.attach(0)),s.uniform1i(this.flowOutletProgram.uniforms.uCount,t.length);for(let o=0;o<Ce;o++){const a=t[o];this.flowOutletBatchEdge[o]=a?.edge??0,this.flowOutletBatchFrom[o]=a?.from??0,this.flowOutletBatchTo[o]=a?.to??0,this.flowOutletBatchWidth[o]=a?.width??.001,this.flowOutletBatchKeep[o]=a?.keep??1}s.uniform1iv(this.arrayUniform(this.flowOutletProgram.uniforms,"uEdge"),this.flowOutletBatchEdge),s.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms,"uFrom"),this.flowOutletBatchFrom),s.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms,"uTo"),this.flowOutletBatchTo),s.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms,"uWidth"),this.flowOutletBatchWidth),s.uniform1fv(this.arrayUniform(this.flowOutletProgram.uniforms,"uKeep"),this.flowOutletBatchKeep),this.blit(e.write),e.swap()}applyPrescribedFields(){const e=this.config.FLOW?.prescribed;if(!e)return;const t=this.flowMode()==="hybrid"?1:0;e.kind==="grid"&&(this.prescribedVelocityTexture&&this.applyPrescribedGridField(this.velocity,this.prescribedVelocityTexture,this.prescribedVelocityScale,0,t),this.scalar&&this.prescribedScalarTexture&&this.applyPrescribedGridField(this.scalar,this.prescribedScalarTexture,this.prescribedScalarScale,1,t))}applyPrescribedGridField(e,t,i,s,o){const a=this.gl;this.prescribedFieldProgram.bind(),a.uniform1i(this.prescribedFieldProgram.uniforms.uTarget,e.read.attach(0)),a.uniform1i(this.prescribedFieldProgram.uniforms.uMode,o),a.uniform1i(this.prescribedFieldProgram.uniforms.uOutputKind,s),a.uniform1i(this.prescribedFieldProgram.uniforms.uUseGrid,1),a.uniform1i(this.prescribedFieldProgram.uniforms.uScalarChannel,le(this.config.FLOW?.visualization?.scalar,this.config.FLOW?.scalarFields)),a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,t),a.uniform1i(this.prescribedFieldProgram.uniforms.uGridTexture,1),a.uniform1f(this.prescribedFieldProgram.uniforms.uGridScale,i),this.blit(e.write),e.swap()}scalarDissipationVector(){const e=this.config.FLOW?.scalarFields,t=this.currentDensityDissipation(),i={r:t,g:t,b:t};for(const s of e??[]){const o=jo(s,t),a=le(s.name,e);a===0?i.r=o:a===1?i.g=o:i.b=o}return i}flowScalarField(e){const t=this.config.FLOW?.scalarFields,i=e??t?.[0]?.name??"temperature";return t?.find(s=>s.name===i)??t?.[0]}advectVelocity(e){if(this.useMacCormack){this.advectVelocityMacCormack(e);return}const t=this.gl;this.advectionProgram.bind(),t.uniform1f(this.advectionProgram.uniforms.uHeightCeiling,0),this.bindInlineMaskUniforms(this.advectionProgram.uniforms,2,3),t.uniform1f(this.advectionProgram.uniforms.uMultiplicative,this.config.REVEAL||this.config.STICKY?1:0),this.bindStickyMask(),t.uniform1i(this.advectionProgram.uniforms.uStickyMask,7),t.uniform1f(this.advectionProgram.uniforms.uStickyStrength,this.config.STICKY?-(this.config.STICKY_STRENGTH*.8):0),t.uniform2f(this.advectionProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),this.ext.supportLinearFiltering||t.uniform2f(this.advectionProgram.uniforms.dyeTexelSize,this.velocity.texelSizeX,this.velocity.texelSizeY);const i=this.velocity.read.attach(0);t.uniform1i(this.advectionProgram.uniforms.uVelocity,i),t.uniform1i(this.advectionProgram.uniforms.uSource,i),t.uniform1f(this.advectionProgram.uniforms.dt,e),t.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector,0),t.uniform4f(this.advectionProgram.uniforms.dissipationVector,0,0,0,0),t.uniform1f(this.advectionProgram.uniforms.dissipation,this.config.REVEAL||this.config.STICKY?this.config.VELOCITY_DISSIPATION>.5?this.config.VELOCITY_DISSIPATION:.98:this.config.VELOCITY_DISSIPATION),this.blit(this.velocity.write),this.velocity.swap()}advectVelocityMacCormack(e){const t=this.gl,i=this.config.REVEAL||this.config.STICKY?this.config.VELOCITY_DISSIPATION>.5?this.config.VELOCITY_DISSIPATION:.98:this.config.VELOCITY_DISSIPATION;this.advectionProgram.bind(),t.uniform1f(this.advectionProgram.uniforms.uHeightCeiling,0),this.bindInlineMaskUniforms(this.advectionProgram.uniforms,2,3),t.uniform1f(this.advectionProgram.uniforms.uApplyInlineMask,0),t.uniform1f(this.advectionProgram.uniforms.uMultiplicative,0),this.bindStickyMask(),t.uniform1i(this.advectionProgram.uniforms.uStickyMask,7),t.uniform1f(this.advectionProgram.uniforms.uStickyStrength,0),t.uniform2f(this.advectionProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY);const s=this.velocity.read.attach(0);t.uniform1i(this.advectionProgram.uniforms.uVelocity,s),t.uniform1i(this.advectionProgram.uniforms.uSource,s),t.uniform1f(this.advectionProgram.uniforms.dt,e),t.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector,0),t.uniform4f(this.advectionProgram.uniforms.dissipationVector,0,0,0,0),t.uniform1f(this.advectionProgram.uniforms.dissipation,0),this.blit(this.velocitySource),this.advectionMacCormackProgram.bind(),this.bindInlineMaskUniforms(this.advectionMacCormackProgram.uniforms,2,3),this.bindMacCormackClearanceUniforms(this.advectionMacCormackProgram.uniforms,4),t.uniform1f(this.advectionMacCormackProgram.uniforms.uMultiplicative,this.config.REVEAL||this.config.STICKY?1:0),this.bindStickyMask(),t.uniform1i(this.advectionMacCormackProgram.uniforms.uStickyMask,7),t.uniform1f(this.advectionMacCormackProgram.uniforms.uStickyStrength,this.config.STICKY?-(this.config.STICKY_STRENGTH*.8):0),t.uniform2f(this.advectionMacCormackProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY);const o=this.flowOpenEdges();t.uniform4f(this.advectionMacCormackProgram.uniforms.uOpenEdges,o[0],o[1],o[2],o[3]),t.uniform1i(this.advectionMacCormackProgram.uniforms.uVelocity,this.velocity.read.attach(0)),t.uniform1i(this.advectionMacCormackProgram.uniforms.uPhiHat,this.velocitySource.attach(1)),t.uniform1f(this.advectionMacCormackProgram.uniforms.dt,e),t.uniform1f(this.advectionMacCormackProgram.uniforms.uUseDissipationVector,0),t.uniform4f(this.advectionMacCormackProgram.uniforms.dissipationVector,0,0,0,0),t.uniform1f(this.advectionMacCormackProgram.uniforms.dissipation,i),this.blit(this.velocity.write),this.velocity.swap()}applyInitialFill(e){const t=this.gl;this.initialFillProgram||this.ensureProgramsFor(this.config);const i=this.initialFillProgram;if(!i)return;const s=[{r:.08,g:.14,b:.48},{r:.1,g:.56,b:.86},{r:.68,g:.22,b:.66},{r:.96,g:.54,b:.22},{r:1,g:.92,b:.78}],o=e.colors&&e.colors.length>0?e.colors:s,a=Math.min(6,o.length),n=this.initialFillPaletteBuffer;n.fill(0);for(let m=0;m<a;m++)n[3*m]=o[m].r,n[3*m+1]=o[m].g,n[3*m+2]=o[m].b;const l=e.hotColor??{r:1,g:1,b:1},c=e.intensity??2.6,u=e.scale??2.2,h=e.contrast??.45,f=e.swirl??18,d=this.bufferWidth()/Math.max(1,this.bufferHeight());t.disable(t.BLEND),i.bind(),this.bindInlineMaskUniforms(i.uniforms,2,3),t.uniform1f(i.uniforms.uSeed,this.config.SEED%65536),t.uniform1f(i.uniforms.uFieldAspect,d),t.uniform1i(i.uniforms.uFillMode,e.mode==="energy"?1:0),t.uniform1f(i.uniforms.uIntensity,c),t.uniform1f(i.uniforms.uScale,u),t.uniform1f(i.uniforms.uContrast,h),t.uniform1f(i.uniforms.uSwirl,f),t.uniform3f(i.uniforms.uHotColor,l.r,l.g,l.b),t.uniform3fv(this.arrayUniform(i.uniforms,"uPalette"),n),t.uniform1i(i.uniforms.uPaletteCount,a),t.uniform1i(i.uniforms.uOutputKind,0),this.blit(this.dye.write),this.dye.swap(),f>0&&(t.uniform1i(i.uniforms.uOutputKind,1),this.blit(this.velocity.write),this.velocity.swap()),this.dyeMayContainContent=!0,this.solverMayContainContent=!0}applyAmbientDrift(e){const t=this.config.AMBIENT_DRIFT;if(!(t>0))return;this.ambientDriftProgram||this.ensureProgramsFor(this.config);const i=this.ambientDriftProgram;if(!i)return;const s=this.gl;i.bind(),this.bindInlineMaskUniforms(i.uniforms,2,3),s.uniform1i(i.uniforms.uVelocity,this.velocity.read.attach(0)),s.uniform1f(i.uniforms.dt,e),s.uniform1f(i.uniforms.uTime,this.simTime),s.uniform1f(i.uniforms.uDriftStrength,t),s.uniform1f(i.uniforms.uSeed,this.config.SEED%65536),s.uniform1f(i.uniforms.uFieldAspect,this.bufferWidth()/Math.max(1,this.bufferHeight())),this.blit(this.velocity.write),this.velocity.swap()}advectDye(e){if(q(this.config)&&!this.config.STICKY){this.advectThermalScalar(e,this.dye);return}const t=this.gl;if(this.useMacCormackDye()&&this.dyeAdvected&&this.dyeAdvectionMacCormackProgram){const i=this.dyeAdvectionMacCormackProgram;i.bind(),this.bindInlineMaskUniforms(i.uniforms,2,3),this.bindStickyMask(),t.uniform1i(i.uniforms.uStickyMask,7),t.uniform1f(i.uniforms.uStickyStrength,this.config.STICKY?this.config.STICKY_STRENGTH:0),t.uniform1f(i.uniforms.uMultiplicative,this.config.REVEAL||this.config.STICKY?1:0),t.uniform1f(i.uniforms.uHeightCeiling,ie),t.uniform2f(i.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform2f(i.uniforms.uDyeTexelSize,this.dye.texelSizeX,this.dye.texelSizeY),t.uniform1i(i.uniforms.uVelocity,this.velocity.read.attach(0)),t.uniform1i(i.uniforms.uSource,this.dye.read.attach(1)),t.uniform1f(i.uniforms.dt,e),t.uniform1f(i.uniforms.dissipation,this.currentDensityDissipation()),t.uniform1i(i.uniforms.uPhiHat,1),t.uniform1f(i.uniforms.uCorrection,0),this.blit(this.dyeAdvected),t.uniform1i(i.uniforms.uPhiHat,this.dyeAdvected.attach(4)),t.uniform1f(i.uniforms.uCorrection,1),this.blit(this.dye.write),this.dye.swap();return}this.advectionProgram.bind(),t.uniform1f(this.advectionProgram.uniforms.uHeightCeiling,ie),this.bindInlineMaskUniforms(this.advectionProgram.uniforms,2,3),t.uniform1f(this.advectionProgram.uniforms.uMultiplicative,this.config.REVEAL||this.config.STICKY?1:0),this.bindStickyMask(),t.uniform1i(this.advectionProgram.uniforms.uStickyMask,7),t.uniform1f(this.advectionProgram.uniforms.uStickyStrength,this.config.STICKY?this.config.STICKY_STRENGTH:0),t.uniform2f(this.advectionProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),this.ext.supportLinearFiltering||t.uniform2f(this.advectionProgram.uniforms.dyeTexelSize,this.dye.texelSizeX,this.dye.texelSizeY),t.uniform1i(this.advectionProgram.uniforms.uVelocity,this.velocity.read.attach(0)),t.uniform1i(this.advectionProgram.uniforms.uSource,this.dye.read.attach(1)),t.uniform1f(this.advectionProgram.uniforms.dt,e),t.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector,0),t.uniform4f(this.advectionProgram.uniforms.dissipationVector,0,0,0,0),t.uniform1f(this.advectionProgram.uniforms.dissipation,this.currentDensityDissipation()),this.blit(this.dye.write),this.dye.swap()}advectScalar(e){const t=this.pairThermalAdvection;if(this.pairThermalAdvection=!1,!this.scalar)return;if(t&&this.canUseThermalMrtNow()){this.advectThermalPair(e);return}if(ct(this.config.FLOW).length||this.config.FLOW?.visualization?.emission){this.advectThermalScalar(e);return}const i=this.gl;this.advectionProgram.bind(),i.uniform1f(this.advectionProgram.uniforms.uHeightCeiling,0),this.bindInlineMaskUniforms(this.advectionProgram.uniforms,2,3),i.uniform1f(this.advectionProgram.uniforms.uMultiplicative,0),this.bindStickyMask(),i.uniform1i(this.advectionProgram.uniforms.uStickyMask,7),i.uniform1f(this.advectionProgram.uniforms.uStickyStrength,0),i.uniform2f(this.advectionProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),this.ext.supportLinearFiltering||i.uniform2f(this.advectionProgram.uniforms.dyeTexelSize,this.scalar.texelSizeX,this.scalar.texelSizeY),i.uniform1i(this.advectionProgram.uniforms.uVelocity,this.velocity.read.attach(0)),i.uniform1i(this.advectionProgram.uniforms.uSource,this.scalar.read.attach(1)),i.uniform1f(this.advectionProgram.uniforms.dt,e);const s=this.scalarDissipationVector();i.uniform1f(this.advectionProgram.uniforms.uUseDissipationVector,1),i.uniform4f(this.advectionProgram.uniforms.dissipationVector,s.r,s.g,s.b,this.currentDensityDissipation()),i.uniform1f(this.advectionProgram.uniforms.dissipation,this.currentDensityDissipation()),this.blit(this.scalar.write),this.scalar.swap()}thermalChannelVector(e){const t=[0,0,0,0];for(const i of ct(this.config.FLOW))t[le(i.name,this.config.FLOW?.scalarFields)]=e(i);return t}advectThermalScalar(e,t=this.scalar){const i=t===this.dye,s=this.gl,o=this.thermalAdvectionProgram;o.bind(),this.bindInlineMaskUniforms(o.uniforms,2,3),this.bindSolidMaskUniforms(o.uniforms,4,5),s.uniform2f(o.uniforms.uSolidMaskSize,this.solidMaskW||1,this.solidMaskH||1);const a=this.containerSdf&&this.config.CONTAINER_SHAPE?.type==="svgPath"&&!this.config.OPEN_BOUNDARY&&!this.obstructionMaskTexture&&this.containerSdf.width===this.solidMaskW&&this.containerSdf.height===this.solidMaskH?this.containerSdf:null;s.activeTexture(s.TEXTURE7),s.bindTexture(s.TEXTURE_2D,a?.texture??this.stickyFallbackTexture),s.uniform1i(o.uniforms.uClearanceSdf,7),s.uniform1f(o.uniforms.uHasClearanceSdf,a?1:0),s.uniform1i(o.uniforms.uVelocity,this.velocity.read.attach(0)),s.uniform1i(o.uniforms.uSource,t.read.attach(1)),s.uniform2f(o.uniforms.texelSize,t.texelSizeX,t.texelSizeY),s.uniform2f(o.uniforms.uVelocityTexel,this.velocity.texelSizeX,this.velocity.texelSizeY);const n=i?[1,1,1,0]:this.thermalChannelVector(()=>1),l=this.config.FLOW?.visualization?.emission;l&&!i&&(n[le(l.scalar,this.config.FLOW?.scalarFields)]=1),s.uniform4f(o.uniforms.uThermalChannels,...n),s.uniform1f(o.uniforms.uHeightCeiling,i?ie:0);const c=this.currentDensityDissipation(),u=i?{r:c,g:c,b:c}:this.scalarDissipationVector();s.uniform4f(o.uniforms.dissipationVector,u.r,u.g,u.b,this.currentDensityDissipation()),s.uniform4f(o.uniforms.uOpenEdges,...this.flowOpenEdges()),s.uniform1f(o.uniforms.dt,e),s.uniform1f(o.uniforms.uCorrection,0),s.activeTexture(s.TEXTURE6),s.bindTexture(s.TEXTURE_2D,this.stickyFallbackTexture),s.uniform1i(o.uniforms.uPhiHat,6),this.scalarAdvected&&(s.uniform4f(o.uniforms.dissipationVector,0,0,0,0),this.blit(this.scalarAdvected),s.uniform1i(o.uniforms.uPhiHat,this.scalarAdvected.attach(6)),s.uniform1f(o.uniforms.uCorrection,1),s.uniform4f(o.uniforms.dissipationVector,u.r,u.g,u.b,this.currentDensityDissipation())),this.blit(t.write),t.swap()}blitMrt(e,t){const i=this.gl,s=this.thermalMrtFbo??=i.createFramebuffer();i.bindFramebuffer(i.FRAMEBUFFER,s),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,e.texture,0),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT1,i.TEXTURE_2D,t.texture,0),i.drawBuffers([i.COLOR_ATTACHMENT0,i.COLOR_ATTACHMENT1]),i.viewport(0,0,e.width,e.height),i.drawElements(i.TRIANGLES,6,i.UNSIGNED_SHORT,0),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,null,0),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT1,i.TEXTURE_2D,null,0),i.bindFramebuffer(i.FRAMEBUFFER,null)}canUseThermalMrtNow(){return je(this.ext,this.config)&&this.thermalAdvectionMrtProgram!=null&&this.scalar!=null&&this.dye.width===this.scalar.width&&this.dye.height===this.scalar.height&&(!this.scalarAdvected||this.dyeAdvected!=null)}advectThermalPair(e){const t=this.scalar,i=this.gl,s=this.thermalAdvectionMrtProgram;s.bind(),this.bindInlineMaskUniforms(s.uniforms,7,5);const o=!!this.solidMaskTexture&&!!this.solidNeighborTexture;i.uniform1f(s.uniforms.uHasSolidMask,o?1:0),i.activeTexture(i.TEXTURE5),i.bindTexture(i.TEXTURE_2D,o?this.solidMaskTexture:this.stickyFallbackTexture),i.uniform1i(s.uniforms.uSolidMask,5),i.uniform2f(s.uniforms.uSolidMaskSize,this.solidMaskW||1,this.solidMaskH||1);const a=this.containerSdf&&this.config.CONTAINER_SHAPE?.type==="svgPath"&&!this.config.OPEN_BOUNDARY&&!this.obstructionMaskTexture&&this.containerSdf.width===this.solidMaskW&&this.containerSdf.height===this.solidMaskH?this.containerSdf:null;i.activeTexture(i.TEXTURE6),i.bindTexture(i.TEXTURE_2D,a?.texture??this.stickyFallbackTexture),i.uniform1i(s.uniforms.uClearanceSdf,6),i.uniform1f(s.uniforms.uHasClearanceSdf,a?1:0),i.uniform1i(s.uniforms.uVelocity,this.velocity.read.attach(0)),i.uniform1i(s.uniforms.uDye,this.dye.read.attach(1)),i.uniform1i(s.uniforms.uScalar,t.read.attach(2)),i.uniform2f(s.uniforms.texelSize,this.dye.texelSizeX,this.dye.texelSizeY),i.uniform2f(s.uniforms.uVelocityTexel,this.velocity.texelSizeX,this.velocity.texelSizeY);const n=this.thermalChannelVector(()=>1),l=this.config.FLOW?.visualization?.emission;l&&(n[le(l.scalar,this.config.FLOW?.scalarFields)]=1),i.uniform4f(s.uniforms.uDyeChannels,1,1,1,0),i.uniform4f(s.uniforms.uScalarChannels,...n),i.uniform1f(s.uniforms.uDyeHeightCeiling,ie);const c=this.currentDensityDissipation(),u=this.scalarDissipationVector();i.uniform4f(s.uniforms.uOpenEdges,...this.flowOpenEdges()),i.uniform1f(s.uniforms.dt,e),i.uniform1f(s.uniforms.uCorrection,0),i.activeTexture(i.TEXTURE3),i.bindTexture(i.TEXTURE_2D,this.stickyFallbackTexture),i.uniform1i(s.uniforms.uDyePhiHat,3),i.activeTexture(i.TEXTURE4),i.bindTexture(i.TEXTURE_2D,this.stickyFallbackTexture),i.uniform1i(s.uniforms.uScalarPhiHat,4),this.scalarAdvected&&this.dyeAdvected&&(i.uniform4f(s.uniforms.uDyeDissipation,0,0,0,0),i.uniform4f(s.uniforms.uScalarDissipation,0,0,0,0),this.blitMrt(this.dyeAdvected,this.scalarAdvected),i.uniform1i(s.uniforms.uDyePhiHat,this.dyeAdvected.attach(3)),i.uniform1i(s.uniforms.uScalarPhiHat,this.scalarAdvected.attach(4)),i.uniform1f(s.uniforms.uCorrection,1)),i.uniform4f(s.uniforms.uDyeDissipation,c,c,c,c),i.uniform4f(s.uniforms.uScalarDissipation,u.r,u.g,u.b,c),this.blitMrt(this.dye.write,t.write),this.dye.swap(),t.swap()}applyScalarTransport(e){const t=this.scalar;if(!t)return;const i=ct(this.config.FLOW),s=this.gl,o=Math.max(0,...i.filter(a=>(a.diffusivity??0)>0).map(a=>a.diffusionIterations??40));if(o>0){const a=this.thermalChannelVector(v=>_t(v.diffusivity??0,e,t.width,t.height)),n=this.thermalChannelVector(v=>v.wall==="isothermal"?1:0),l=a.findIndex(v=>v>0),c=this.scalarDiffusion&&this.scalarDiffusionRhs&&a.filter(v=>v>0).length===1,u=c?this.scalarDiffusionRhs:this.requireOptionalFBO(this.scalarRhs,"thermal RHS"),h=c?this.scalarDiffusion:t,f=[0,0,0,0];if(c){f[l]=1;const v=this.scalarDiffusionExtractProgram;v.bind(),s.uniform1i(v.uniforms.uSource,t.read.attach(0)),s.uniform4f(v.uniforms.uChannel,...f)}else this.thermalCopyProgram.bind(),s.uniform1i(this.thermalCopyProgram.uniforms.uTexture,t.read.attach(0));this.blit(u);const d=this.scalarDiffusionProgram;d.bind(),s.uniform1i(d.uniforms.uRhs,u.attach(1)),s.uniform2f(d.uniforms.texelSize,t.texelSizeX,t.texelSizeY);const m=c?[a[l],0,0,0]:a,g=c?[n[l],0,0,0]:n;s.uniform4f(d.uniforms.uAlpha,...m),s.uniform4f(d.uniforms.uIsothermal,...g),s.uniform4f(d.uniforms.uOpenEdges,...this.flowOpenEdges()),this.bindSolidMaskUniforms(d.uniforms,2,3);for(let v=0;v<o;v++)s.uniform1i(d.uniforms.uSource,(c&&v===0?u:h.read).attach(0)),this.blit(h.write),h.swap();if(c){const v=this.scalarDiffusionMergeProgram;v.bind(),s.uniform1i(v.uniforms.uSource,t.read.attach(0)),s.uniform1i(v.uniforms.uDiffused,h.read.attach(1)),s.uniform4f(v.uniforms.uChannel,...f),this.blit(t.write),t.swap()}}if(i.some(a=>(a.radiativeCooling??0)>0)){const a=this.scalarRadiationProgram;a.bind(),s.uniform1i(a.uniforms.uSource,t.read.attach(0)),s.uniform4f(a.uniforms.uCoolingDt,...this.thermalChannelVector(l=>(l.radiativeCooling??0)*e));const n=this.thermalChannelVector(l=>l.temperatureRatio??6).map(l=>l||6);s.uniform4f(a.uniforms.uTemperatureRatio,...n),this.blit(t.write),t.swap()}}prepareEmission(){if(!ce(this.config))return;const e=this.config.FLOW.visualization.emission,t=this.requireOptionalFBO(this.emission,"emission"),i=this.scalar,s=this.gl;s.disable(s.BLEND);const o=this.emissionProgram;o.bind(),s.uniform1i(o.uniforms.uDye,this.dye.read.attach(0)),s.uniform1i(o.uniforms.uScalar,i.read.attach(1));const a=le(e.scalar,this.config.FLOW?.scalarFields);s.uniform3f(o.uniforms.uChannel,a===0?1:0,a===1?1:0,a===2?1:0),s.uniform1f(o.uniforms.uIntensity,e.intensity),s.uniform1f(o.uniforms.uExcitation,e.excitation),s.uniform1f(o.uniforms.uTemperatureRatio,this.flowScalarField(e.scalar)?.temperatureRatio??6),this.blit(t)}flowOpenEdges(){const e=this.config.FLOW?.boundary,t=this.config.OPEN_BOUNDARY?1:0,i=s=>s==="open"?1:s==="wall"?0:t;return[i(e?.left),i(e?.right),i(e?.top),i(e?.bottom)]}flowVisualizationActive(){return this.flowVisualizationActiveFor(this.config)}flowVisualizationActiveFor(e){const t=e.FLOW?.visualization?.colorBy;return!!t&&t!=="dye"&&!e.REVEAL&&!e.DISTORTION&&!q(e)}flowVisualizationMode(){const e=this.config.FLOW?.visualization?.colorBy??"dye";return e==="speed"?1:e==="pressure"?2:e==="temperature"||e==="scalar"?3:0}shouldSimulateDye(){return this.dyeMayContainContent}flowTransferKind(){const e=this.config.FLOW?.visualization?.transfer;return e==="water"?1:e==="ink"?2:e==="viridis"?3:e==="cfd"?4:0}arrayUniform(e,t){return e[`${t}[0]`]??e[t]??null}bindSolidMaskUniforms(e,t,i){const s=this.gl,o=!!this.solidMaskTexture&&!!this.solidNeighborTexture;s.uniform1f(e.uHasSolidMask,o?1:0),s.activeTexture(s.TEXTURE0+t),s.bindTexture(s.TEXTURE_2D,o?this.solidMaskTexture:this.stickyFallbackTexture),s.uniform1i(e.uSolidMask,t),s.activeTexture(s.TEXTURE0+i),s.bindTexture(s.TEXTURE_2D,o?this.solidNeighborTexture:this.stickyFallbackTexture),s.uniform1i(e.uSolidNeighbors,i)}bindMacCormackClearanceUniforms(e,t){const i=this.gl,s=!!this.solidClearanceTexture;i.uniform1f(e.uHasSolidClearance,s?1:0),i.activeTexture(i.TEXTURE0+t),i.bindTexture(i.TEXTURE_2D,this.solidClearanceTexture??this.stickyFallbackTexture),i.uniform1i(e.uSolidClearance,t)}bindInlineMaskUniforms(e,t,i){const s=this.gl,o=this.config.OPEN_BOUNDARY?null:this.config.CONTAINER_SHAPE,a=!!this.obstructionMaskTexture,n=o?.type==="svgPath"&&!this.maskTexture,l=(!!o||a)&&!n;s.uniform1f(e.uApplyInlineMask,l?1:0);const c=l&&o?.type==="svgPath"?this.maskTexture:null;if(s.activeTexture(s.TEXTURE0+t),s.bindTexture(s.TEXTURE_2D,c??this.stickyFallbackTexture),s.uniform1i(e.uMaskTexture,t),s.activeTexture(s.TEXTURE0+i),s.bindTexture(s.TEXTURE_2D,(l?this.obstructionMaskTexture:null)??this.stickyFallbackTexture),s.uniform1i(e.uObstructionMask,i),!l)return!1;if(s.uniform1f(e.uHasObstruction,a?1:0),!o)return s.uniform1i(e.uShapeType,-1),!0;if(o.type==="svgPath")return s.uniform1i(e.uShapeType,4),!0;s.uniform1f(e.uCx,o.cx),s.uniform1f(e.uCy,o.cy);const u=this.bufferWidth()/this.bufferHeight();return o.type==="circle"?(s.uniform1i(e.uShapeType,0),s.uniform1f(e.uRadius,o.radius),s.uniform1f(e.uAspect,u)):o.type==="frame"?(s.uniform1i(e.uShapeType,1),s.uniform1f(e.uAspect,u),s.uniform1f(e.uHalfW,o.halfW),s.uniform1f(e.uHalfH,o.halfH),s.uniform1f(e.uInnerCornerRadius,o.innerCornerRadius??0),s.uniform1f(e.uOuterHalfW,o.outerHalfW??.5),s.uniform1f(e.uOuterHalfH,o.outerHalfH??.5),s.uniform1f(e.uOuterCornerRadius,o.outerCornerRadius??0)):o.type==="roundedRect"?(s.uniform1i(e.uShapeType,2),s.uniform1f(e.uAspect,u),s.uniform1f(e.uHalfW,o.halfW),s.uniform1f(e.uHalfH,o.halfH),s.uniform1f(e.uInnerCornerRadius,o.cornerRadius)):o.type==="annulus"&&(s.uniform1i(e.uShapeType,3),s.uniform1f(e.uRadius,o.outerRadius),s.uniform1f(e.uInnerRadius,o.innerRadius),s.uniform1f(e.uAspect,u)),!0}applyViscosity(e){const t=this.config.VISCOSITY_ITERATIONS;if(this.config.VISCOSITY<=0||t<=0)return;const i=this.gl;this.copyProgram.bind(),i.uniform1i(this.copyProgram.uniforms.uTexture,this.velocity.read.attach(0)),this.blit(this.velocitySource);const s=this.config.FLOW?.walls==="no-slip"&&this.velocity.width*this.velocity.height<=Si?Math.floor(t/2):0;if(s>0){const a=this.viscosityJacobi2Program;a.bind(),i.uniform2f(a.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),i.uniform1i(a.uniforms.uSource,this.velocitySource.attach(1)),i.uniform1f(a.uniforms.uAlpha,_t(this.config.VISCOSITY,e,this.velocity.width,this.velocity.height)),i.uniform4f(a.uniforms.uOpenEdges,...this.flowOpenEdges()),this.bindSolidMaskUniforms(a.uniforms,2,3);const n=this.bindInlineMaskUniforms(a.uniforms,4,5);i.uniform1f(a.uniforms.uApplyInlineMask,0);for(let l=0;l<s;l++)l===s-1&&s*2===t&&n&&i.uniform1f(a.uniforms.uApplyInlineMask,1),i.uniform1i(a.uniforms.uVelocity,this.velocity.read.attach(0)),this.blit(this.velocity.write),this.velocity.swap();if(s*2===t)return}this.viscosityProgram.bind(),i.uniform1f(this.viscosityProgram.uniforms.uNoSlip,this.config.FLOW?.walls==="no-slip"?1:0),i.uniform4f(this.viscosityProgram.uniforms.uOpenEdges,...this.flowOpenEdges()),i.uniform2f(this.viscosityProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),i.uniform1i(this.viscosityProgram.uniforms.uSource,this.velocitySource.attach(1)),this.bindSolidMaskUniforms(this.viscosityProgram.uniforms,2,3),i.uniform1f(this.viscosityProgram.uniforms.uAlpha,_t(this.config.VISCOSITY,e,this.velocity.width,this.velocity.height));const o=this.bindInlineMaskUniforms(this.viscosityProgram.uniforms,4,5);i.uniform1f(this.viscosityProgram.uniforms.uApplyInlineMask,0);for(let a=s*2;a<t;a++)a===t-1&&o&&i.uniform1f(this.viscosityProgram.uniforms.uApplyInlineMask,1),i.uniform1i(this.viscosityProgram.uniforms.uVelocity,this.velocity.read.attach(0)),this.blit(this.velocity.write),this.velocity.swap()}applyWallFriction(e=1/60){if(this.config.WALL_FRICTION<=0||!this.solidMaskTexture)return;const t=this.gl;this.wallFrictionProgram.bind(),t.uniform2f(this.wallFrictionProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.wallFrictionProgram.uniforms.uVelocity,this.velocity.read.attach(0)),this.bindSolidMaskUniforms(this.wallFrictionProgram.uniforms,1,2),t.uniform1f(this.wallFrictionProgram.uniforms.uWallFriction,this.config.WALL_FRICTION),t.uniform1f(this.wallFrictionProgram.uniforms.uWallFrictionWidth,this.config.WALL_FRICTION_WIDTH),t.uniform1f(this.wallFrictionProgram.uniforms.dt,Number.isFinite(e)?e:1/60),this.blit(this.velocity.write),this.velocity.swap()}projectVelocity(e=1/60){const t=this.gl;this.divergenceProgram.bind(),t.uniform2f(this.divergenceProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.divergenceProgram.uniforms.uVelocity,this.velocity.read.attach(0));const i=this.flowOpenEdges();t.uniform4f(this.divergenceProgram.uniforms.uOpenEdges,i[0],i[1],i[2],i[3]),this.bindSolidMaskUniforms(this.divergenceProgram.uniforms,2,3),this.blit(this.divergence);const s=Number.isFinite(e)?e:1/60,o=s*60,a=this.config.PRESSURE,n=s<=0?1:Math.abs(o-1)<.001?a:a>0?Math.pow(a,o):0,l=this.performancePressureIterations;l<=0&&(this.clearProgram.bind(),t.uniform1i(this.clearProgram.uniforms.uTexture,this.pressure.read.attach(0)),t.uniform1f(this.clearProgram.uniforms.value,n),this.blit(this.pressure.write),this.pressure.swap());const c=this.config.STICKY?this.config.STICKY_PRESSURE:0,h=this.velocity.width*this.velocity.height<=Si?Math.floor(l/2):0,f=l-h*2;if(h>0){this.pressureJacobi2Program.bind(),t.uniform2f(this.pressureJacobi2Program.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.pressureJacobi2Program.uniforms.uDivergence,this.divergence.attach(1)),this.bindStickyMask(),t.uniform1i(this.pressureJacobi2Program.uniforms.uStickyMask,7),this.bindSolidMaskUniforms(this.pressureJacobi2Program.uniforms,2,3),t.uniform1f(this.pressureJacobi2Program.uniforms.uStickyPressure,c);for(let d=0;d<h;d++)t.uniform1f(this.pressureJacobi2Program.uniforms.uScaleInner,d===0?n:1),t.uniform1i(this.pressureJacobi2Program.uniforms.uPressure,this.pressure.read.attach(0)),this.blit(this.pressure.write),this.pressure.swap()}if(f>0){this.pressureProgram.bind(),t.uniform2f(this.pressureProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.pressureProgram.uniforms.uDivergence,this.divergence.attach(1)),this.bindStickyMask(),t.uniform1i(this.pressureProgram.uniforms.uStickyMask,7),this.bindSolidMaskUniforms(this.pressureProgram.uniforms,2,3),t.uniform1f(this.pressureProgram.uniforms.uStickyPressure,c);for(let d=0;d<f;d++)t.uniform1f(this.pressureProgram.uniforms.uPressureScale,h===0&&d===0?n:1),t.uniform1i(this.pressureProgram.uniforms.uPressure,this.pressure.read.attach(0)),this.blit(this.pressure.write),this.pressure.swap()}this.gradientSubtractProgram.bind(),t.uniform2f(this.gradientSubtractProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.gradientSubtractProgram.uniforms.uPressure,this.pressure.read.attach(0)),t.uniform1i(this.gradientSubtractProgram.uniforms.uVelocity,this.velocity.read.attach(1)),this.bindSolidMaskUniforms(this.gradientSubtractProgram.uniforms,2,3),this.bindInlineMaskUniforms(this.gradientSubtractProgram.uniforms,4,5),this.blit(this.velocity.write),this.velocity.swap()}step(e){if(this.simTime+=e,this.lastStepDt=e,!this.solverMayContainContent){if(!Fi(this.config.FLOW)&&!(this.config.AMBIENT_DRIFT>0)){this.advanceTracers(e);return}this.solverMayContainContent=!0}this.fps&&this.fps.s++;const t=this.gl;t.disable(t.BLEND);const i=this.flowMode()==="prescribed";if(this.config.FLOW?.prescribed&&this.flowMode()!=="live"&&(this.applyPrescribedFields(),this.shouldMaskPhysics()&&this.applyMask(this.velocity)),this.applyFlowSources(e,!i),i||this.applyFlowForces(e),!i&&this.config.AMBIENT_DRIFT>0&&this.applyAmbientDrift(e),i||this.applyFlowOutlets(["velocity"],e),i){this.advanceTracers(e);const o=this.shouldSimulateDye();o&&(this.canUseThermalMrtNow()?this.pairThermalAdvection=!0:this.advectDye(e)),this.advectScalar(e),this.applyScalarTransport(e),this.applyFlowOutlets(o?["dye","scalar"]:["scalar"],e);return}this.config.CURL>0&&(this.curlProgram.bind(),t.uniform2f(this.curlProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.curlProgram.uniforms.uVelocity,this.velocity.read.attach(0)),this.blit(this.curlFBO),this.vorticityProgram.bind(),t.uniform2f(this.vorticityProgram.uniforms.texelSize,this.velocity.texelSizeX,this.velocity.texelSizeY),t.uniform1i(this.vorticityProgram.uniforms.uVelocity,this.velocity.read.attach(0)),t.uniform1i(this.vorticityProgram.uniforms.uCurl,this.curlFBO.attach(1)),t.uniform1f(this.vorticityProgram.uniforms.curl,Qo(this.config.CURL,this.velocity.width,this.velocity.height)),t.uniform1f(this.vorticityProgram.uniforms.dt,e),t.uniform1f(this.vorticityProgram.uniforms.uAdaptiveMix,this.config.VORTICITY_ADAPTIVE),t.uniform1f(this.vorticityProgram.uniforms.uVorticityScale,wo(this.velocity.width,this.velocity.height)),this.bindSolidMaskUniforms(this.vorticityProgram.uniforms,2,3),this.blit(this.velocity.write),this.velocity.swap()),this.advectVelocity(e),this.applyViscosity(e),this.applyWallFriction(e),this.projectVelocity(e),this.advanceTracers(e);const s=this.shouldSimulateDye();s&&(this.canUseThermalMrtNow()?this.pairThermalAdvection=!0:this.advectDye(e)),this.advectScalar(e),this.applyScalarTransport(e),this.applyFlowOutlets(s?["dye","scalar"]:["scalar"],e)}renderProfiled(e){this.withGl(()=>{this.renderProfiledInner(e),e===null&&this.present()})}renderProfiledInner(e){const t=this.gl;this.prepareEmission();const i=this.emission??this.dye.read,s=this.shouldSimulateDye();if(this.config.BLOOM&&s&&!Q(this.config)){const n=this.requireOptionalFBO(this.bloom,"bloom");this.profileGroup("bloom",()=>this.applyBloom(i,n))}if(this.config.SUNRAYS&&s&&!Q(this.config)){const n=this.requireOptionalFBO(this.sunrays,"sunrays"),l=this.requireOptionalFBO(this.sunraysTemp,"sunrays temporary");this.profileGroup("sunrays",()=>{this.applySunrays(i,l,n),this.blur(n,l,1)})}if(this.config.DISTORTION||this.config.REVEAL){t.disable(t.BLEND),this.profileGroup("display",()=>this.drawDisplay(e));return}const o=this.config.GLASS&&this.config.CONTAINER_SHAPE&&this.sceneFBO,a=o?this.sceneFBO:e;t.disable(t.BLEND),this.config.TRANSPARENT&&this.clearRenderTarget(a,0,0,0,0),this.profileGroup("display",()=>this.drawDisplay(a,this.config.TRANSPARENT?null:this.normalizedBackColor)),o&&this.profileGroup("glass",()=>this.drawGlass(e))}renderCore(e){this.withGl(()=>{this.renderCoreInner(e),e===null&&this.present()})}renderCoreInner(e){const t=this.gl;this.prepareEmission();const i=this.emission??this.dye.read,s=this.shouldSimulateDye();if(this.config.BLOOM&&s&&!Q(this.config)&&this.applyBloom(i,this.requireOptionalFBO(this.bloom,"bloom")),this.config.SUNRAYS&&s&&!Q(this.config)){const n=this.requireOptionalFBO(this.sunrays,"sunrays"),l=this.requireOptionalFBO(this.sunraysTemp,"sunrays temporary");this.applySunrays(i,l,n),this.blur(n,l,1)}if(this.config.DISTORTION){t.disable(t.BLEND),this.drawDisplay(e);return}if(this.config.REVEAL){t.disable(t.BLEND),this.drawDisplay(e);return}const o=this.config.GLASS&&this.config.CONTAINER_SHAPE&&this.sceneFBO,a=o?this.sceneFBO:e;t.disable(t.BLEND),this.config.TRANSPARENT&&this.clearRenderTarget(a,0,0,0,0),this.drawDisplay(a,this.config.TRANSPARENT?null:this.normalizedBackColor),o&&this.drawGlass(e)}clearRenderTarget(e,t,i,s,o){const a=this.gl;if(e==null){const n=this.bufferWidth(),l=this.bufferHeight();if(a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,n,l),this.host){a.enable(a.SCISSOR_TEST),a.scissor(0,0,n,l),a.clearColor(t,i,s,o),a.clear(a.COLOR_BUFFER_BIT),a.disable(a.SCISSOR_TEST);return}}else a.bindFramebuffer(a.FRAMEBUFFER,e.fbo),a.viewport(0,0,e.width,e.height);a.clearColor(t,i,s,o),a.clear(a.COLOR_BUFFER_BIT)}requireOptionalFBO(e,t){if(!e)throw new Error(`svelte-fluid: ${t} framebuffer invariant violated`);return e}drawDisplay(e,t=null){const i=this.displayMaterial;try{if(this.tracers&&Q(this.config)){const s=this.config.FLOW.tracers,o=this.config.FLOW.visualization.absorption;this.tracers.accumulate(this.velocity.read,s,o.absorbance,this.solidMaskTexture??this.stickyFallbackTexture,[this.solidMaskW||1,this.solidMaskH||1],!!this.solidMaskTexture);const a=this.prepareTracerDisplay(this.config);this.tracerDisplayMaterial&&a!==void 0&&(this.displayMaterial=this.tracerDisplayMaterial,this.displayMaterial.activatePrepared(a),this.displayMaterial.bind(),this.gl.uniform1i(this.displayMaterial.uniforms.uTracerDepth,this.tracers.depth.attach(5)),this.gl.uniform1f(this.displayMaterial.uniforms.uTracersEnabled,1))}this.drawDisplayInner(e,t)}finally{this.displayMaterial=i}}drawDisplayInner(e,t=null){const i=this.gl,s=e==null?this.bufferWidth():e.width,o=e==null?this.bufferHeight():e.height;this.displayMaterial.bind(),i.uniform2f(this.displayMaterial.uniforms.texelSize,1/s,1/o);const a=!t&&this.config.TRANSPARENT&&this.config.CLIP_BACK_COLOR&&(this.config.CONTAINER_SHAPE!=null||(this.config.OBSTRUCTIONS?.length??0)>0),n=!!t&&this.normalizedInitialBackColor!==null&&this.config.INITIAL_BACK_COLOR_DURATION>0&&this.simTime<this.config.INITIAL_BACK_COLOR_DURATION;i.uniform1f(this.displayMaterial.uniforms.uCompositeBackground,n?3:t?1:a?2:0);const l=this.effectiveBackColor(t??(a?this.normalizedBackColor:null));if(i.uniform3f(this.displayMaterial.uniforms.uBackColor,l.r,l.g,l.b),i.uniform1i(this.displayMaterial.uniforms.uTexture,(this.emission??this.dye.read).attach(0)),this.colorRampActive()){const h=this.config.COLOR_RAMP,f=Math.min(8,h.length),d=this.colorRampBuffer;d.fill(0);for(let m=0;m<f;m++)d[3*m]=h[m].r,d[3*m+1]=h[m].g,d[3*m+2]=h[m].b;i.uniform3fv(this.arrayUniform(this.displayMaterial.uniforms,"uColorRamp"),d),i.uniform1i(this.displayMaterial.uniforms.uColorRampCount,f),i.uniform2f(this.displayMaterial.uniforms.uColorRampRange,this.config.COLOR_RAMP_RANGE[0],this.config.COLOR_RAMP_RANGE[1])}if(Q(this.config)){const h=this.config.FLOW.visualization.absorption,[f,d,m]=h.absorbance;i.uniform3f(this.displayMaterial.uniforms.uAbsorbance0,f.r,f.g,f.b),i.uniform3f(this.displayMaterial.uniforms.uAbsorbance1,d.r,d.g,d.b),i.uniform3f(this.displayMaterial.uniforms.uAbsorbance2,m.r,m.g,m.b);const g=h.backlight??{r:1,g:1,b:1};i.uniform3f(this.displayMaterial.uniforms.uBacklight,g.r,g.g,g.b)}i.uniform1i(this.displayMaterial.uniforms.uHeightTexture,0),i.uniform2f(this.displayMaterial.uniforms.uHeightTexel,this.dye.texelSizeX,this.dye.texelSizeY),i.uniform1f(this.displayMaterial.uniforms.uHeightAspect,this.canvas.width/this.canvas.height),i.uniform1f(this.displayMaterial.uniforms.uSpecular,this.config.SPECULAR),i.uniform1f(this.displayMaterial.uniforms.uRefraction,this.config.REFRACTION);const c=this.contrastRef(this.config);if(this.config.MIN_CONTRAST>1&&c&&!this.config.DISTORTION&&!this.config.REVEAL){if(this.contrastFloorFor!==this.config||this.contrastDevicePx!==s){const h=c;this.contrastFloorUniform=Io(this.config.MIN_CONTRAST,h),this.contrastRefUniform=Ne(h),this.contrastOutlineUniform=_o(this.config.MIN_CONTRAST,h)??[0,0,0];const f=this.canvas.getBoundingClientRect().width;this.contrastOutlinePx=Oo*(f>0?s/f:typeof window>"u"?1:window.devicePixelRatio||1),this.contrastDevicePx=s,this.contrastFloorFor=this.config}if(this.contrastOutlineFor(this.config)){const h=this.contrastOutlineUniform;i.uniform3f(this.displayMaterial.uniforms.uOutlineColor,h[0],h[1],h[2]),i.uniform1f(this.displayMaterial.uniforms.uOutlinePx,this.contrastOutlinePx)}else i.uniform4f(this.displayMaterial.uniforms.uContrastFloor,...this.contrastFloorUniform),i.uniform3f(this.displayMaterial.uniforms.uContrastRef,this.contrastRefUniform.r,this.contrastRefUniform.g,this.contrastRefUniform.b)}i.uniform1i(this.displayMaterial.uniforms.uDithering,this.ditheringTexture.attach(2));const u=Rr(this.ditheringTexture,s,o);if(i.uniform2f(this.displayMaterial.uniforms.ditherScale,u.x,u.y),this.config.BLOOM&&i.uniform1i(this.displayMaterial.uniforms.uBloom,this.requireOptionalFBO(this.bloom,"bloom").attach(1)),this.config.SUNRAYS&&i.uniform1i(this.displayMaterial.uniforms.uSunrays,this.requireOptionalFBO(this.sunrays,"sunrays").attach(3)),this.config.CONTAINER_SHAPE&&this.setContainerShapeUniforms(this.displayMaterial.uniforms,s,o,4),!this.config.DISTORTION&&this.obstructionMaskTexture&&(i.activeTexture(i.TEXTURE6),i.bindTexture(i.TEXTURE_2D,this.obstructionMaskTexture),i.uniform1i(this.displayMaterial.uniforms.uObstructionMask,6),this.config.OBSTRUCTION_COLOR)){const h=Ne(this.config.OBSTRUCTION_COLOR);i.uniform3f(this.displayMaterial.uniforms.uObstructionFillColor,h.r,h.g,h.b)}if(this.containerSdf&&this.config.CONTAINER_SHAPE?.type==="svgPath"&&i.uniform1i(this.displayMaterial.uniforms.uContainerSdf,this.containerSdf.attach(4)),!this.config.DISTORTION&&this.obstructionSdf&&i.uniform1i(this.displayMaterial.uniforms.uObstructionSdf,this.obstructionSdf.attach(6)),i.uniform2f(this.displayMaterial.uniforms.uSdfScale,this.containerSdf?s/this.containerSdf.width:1,this.obstructionSdf?s/this.obstructionSdf.width:1),this.flowVisualizationActive()){const h=this.flowVisualizationMode(),f=h===1?this.velocity.read:h===2?this.pressure.read:this.scalar?.read??this.dye.read;i.uniform1i(this.displayMaterial.uniforms.uFlowPrimary,f.attach(5)),i.uniform1i(this.displayMaterial.uniforms.uFlowVelocity,this.velocity.read.attach(7)),i.uniform1i(this.displayMaterial.uniforms.uFlowVisMode,h),i.uniform1i(this.displayMaterial.uniforms.uFlowScalarChannel,le(this.config.FLOW?.visualization?.scalar,this.config.FLOW?.scalarFields)),i.uniform1i(this.displayMaterial.uniforms.uFlowTransfer,this.flowTransferKind());const d=this.config.FLOW?.visualization?.glowBy;i.uniform1i(this.displayMaterial.uniforms.uFlowGlowMode,d==="speed"?1:d==="scalar"?2:0);const m=this.config.FLOW?.visualization?.range;i.uniform1i(this.displayMaterial.uniforms.uFlowUseRange,m||h===3?1:0),i.uniform1f(this.displayMaterial.uniforms.uFlowScale,this.config.FLOW?.visualization?.scale??(m?1:h===1?.002:1));const g=this.flowScalarField(this.config.FLOW?.visualization?.scalar),v=m??g?.range??[0,1],E=g?.color??{r:1,g:1,b:1};i.uniform2f(this.displayMaterial.uniforms.uFlowScalarRange,v[0],v[1]),i.uniform3f(this.displayMaterial.uniforms.uFlowScalarColor,E.r,E.g,E.b)}if(this.config.DISTORTION)i.activeTexture(i.TEXTURE5),i.bindTexture(i.TEXTURE_2D,this.distortionTexture),i.uniform1i(this.displayMaterial.uniforms.uDistortionTexture,5),i.uniform1i(this.displayMaterial.uniforms.uVelocity,this.velocity.read.attach(6)),i.uniform1f(this.displayMaterial.uniforms.uDistortionPower,this.config.DISTORTION_POWER),i.uniform1f(this.displayMaterial.uniforms.uImgRatio,this.distortionImgRatio),i.uniform1f(this.displayMaterial.uniforms.uCanvasRatio,this.canvas.width/this.canvas.height),i.uniform1f(this.displayMaterial.uniforms.uDistortionScale,this.config.DISTORTION_SCALE),i.uniform1i(this.displayMaterial.uniforms.uDistortionFit,this.config.DISTORTION_FIT==="cover"?0:1),i.uniform2f(this.displayMaterial.uniforms.uBleed,this.config.DISTORTION_BLEED_X,this.config.DISTORTION_BLEED_Y),this.config.DISTORTION_FIELD!=="velocity"&&this.bindDistortionField();else if(this.config.REVEAL){i.uniform1f(this.displayMaterial.uniforms.uRevealSensitivity,this.config.REVEAL_SENSITIVITY),i.uniform1f(this.displayMaterial.uniforms.uRevealCurve,this.config.REVEAL_CURVE);const h=this.config.REVEAL_COVER_COLOR;i.uniform3f(this.displayMaterial.uniforms.uRevealCoverColor,h.r,h.g,h.b);const f=this.config.REVEAL_ACCENT_COLOR;i.uniform3f(this.displayMaterial.uniforms.uRevealAccentColor,f.r,f.g,f.b);const d=this.config.REVEAL_FRINGE_COLOR;if(i.uniform3f(this.displayMaterial.uniforms.uRevealFringeColor,d.r,d.g,d.b),this.config.REVEAL_COVER_IMAGE_URL){const m=this.revealCoverReady&&this.revealCoverTexture!=null;i.activeTexture(i.TEXTURE5),i.bindTexture(i.TEXTURE_2D,m?this.revealCoverTexture:this.stickyFallbackTexture),i.uniform1i(this.displayMaterial.uniforms.uRevealCoverTexture,5),i.uniform1f(this.displayMaterial.uniforms.uHasRevealCoverImage,m?1:0),i.uniform1f(this.displayMaterial.uniforms.uRevealImgRatio,this.revealCoverImgRatio),i.uniform1f(this.displayMaterial.uniforms.uRevealCanvasRatio,s/Math.max(o,1)),i.uniform1f(this.displayMaterial.uniforms.uRevealCoverScale,this.config.REVEAL_COVER_SCALE);const g=this.config.REVEAL_COVER_FIT==="tile"?2:this.config.REVEAL_COVER_FIT==="contain"?1:0;i.uniform1i(this.displayMaterial.uniforms.uRevealCoverFit,g),i.uniform1f(this.displayMaterial.uniforms.uRevealUseFringe,this.config.REVEAL_HAS_FRINGE_COLOR?1:0),i.uniform1f(this.displayMaterial.uniforms.uRevealUseAccent,this.config.REVEAL_HAS_ACCENT_COLOR?1:0)}}this.blit(e),this.config.DISTORTION&&this.config.DISTORTION_FIELD==="acceleration"&&this.snapshotAccelVelocity()}bindDistortionField(){const e=this.gl,t=this.displayMaterial.uniforms,i=this.config.DISTORTION_FIELD;if(e.uniform1f(t.uAccelSoftness,Wo),e.uniform1f(t.uDistortionGain,Xo[i]),i==="pressure"){e.uniform1i(t.uDistortionAux,this.pressure.read.attach(7)),e.uniform2f(t.uAccelTexel,this.pressure.texelSizeX,this.pressure.texelSizeY),e.uniform1f(t.uAccelInvDt,1/Math.max(this.lastStepDt,1e-6));return}const s=this.requireOptionalFBO(this.accelPrev,"acceleration previous-velocity"),o=this.accelValid?this.simTime-this.accelSnapTime:0;e.uniform1i(t.uDistortionAux,s.attach(7)),e.uniform1f(t.uAccelInvDt,o>1e-9?1/o:0)}snapshotAccelVelocity(){const e=this.accelPrev;if(!e)return;const t=this.simTime-this.accelSnapTime;if(this.accelValid&&t>=-1e-9&&t<=1e-9)return;const i=this.gl;this.copyProgram.bind(),i.uniform1i(this.copyProgram.uniforms.uTexture,this.velocity.read.attach(0)),this.blit(e),this.accelSnapTime=this.simTime,this.accelValid=!0}setContainerShapeUniforms(e,t,i,s){const o=this.gl,a=this.config.CONTAINER_SHAPE;a&&(a.type==="svgPath"?(o.uniform1i(e.uContainerShapeType,4),this.maskTexture&&(o.activeTexture(o.TEXTURE0+s),o.bindTexture(o.TEXTURE_2D,this.maskTexture),o.uniform1i(e.uContainerMaskTexture,s))):(o.uniform2f(e.uContainerCenter,a.cx,a.cy),a.type==="circle"?(o.uniform1i(e.uContainerShapeType,0),o.uniform1f(e.uContainerRadius,a.radius),o.uniform1f(e.uContainerAspect,t/i)):a.type==="frame"?(o.uniform1i(e.uContainerShapeType,1),o.uniform1f(e.uContainerAspect,t/i),o.uniform1f(e.uContainerHalfW,a.halfW),o.uniform1f(e.uContainerHalfH,a.halfH),o.uniform1f(e.uContainerInnerCornerRadius,a.innerCornerRadius??0),o.uniform1f(e.uContainerOuterHalfW,a.outerHalfW??.5),o.uniform1f(e.uContainerOuterHalfH,a.outerHalfH??.5),o.uniform1f(e.uContainerOuterCornerRadius,a.outerCornerRadius??0)):a.type==="roundedRect"?(o.uniform1i(e.uContainerShapeType,2),o.uniform1f(e.uContainerAspect,t/i),o.uniform1f(e.uContainerHalfW,a.halfW),o.uniform1f(e.uContainerHalfH,a.halfH),o.uniform1f(e.uContainerInnerCornerRadius,a.cornerRadius)):a.type==="annulus"&&(o.uniform1i(e.uContainerShapeType,3),o.uniform1f(e.uContainerRadius,a.outerRadius),o.uniform1f(e.uContainerInnerRadius,a.innerRadius),o.uniform1f(e.uContainerAspect,t/i))))}drawGlass(e){const t=this.gl,i=e==null?this.bufferWidth():e.width,s=e==null?this.bufferHeight():e.height;t.disable(t.BLEND),this.glassProgram.bind(),t.uniform1i(this.glassProgram.uniforms.uScene,this.sceneFBO.attach(0)),t.uniform1i(this.glassProgram.uniforms.uHeightTexture,this.dye.read.attach(3)),t.uniform2f(this.glassProgram.uniforms.uHeightTexel,this.dye.texelSizeX,this.dye.texelSizeY),t.uniform1f(this.glassProgram.uniforms.uHeightAspect,this.canvas.width/this.canvas.height),t.uniform1f(this.glassProgram.uniforms.uRefraction,this.config.REFRACTION),t.uniform1f(this.glassProgram.uniforms.uGlassThickness,this.config.GLASS_THICKNESS),t.uniform1f(this.glassProgram.uniforms.uGlassRefraction,this.config.GLASS_REFRACTION),t.uniform1f(this.glassProgram.uniforms.uGlassReflectivity,this.config.GLASS_REFLECTIVITY),t.uniform1f(this.glassProgram.uniforms.uGlassChromatic,this.config.GLASS_CHROMATIC),t.uniform1f(this.glassProgram.uniforms.uTransparent,this.config.TRANSPARENT?1:0);const o=this.pointers[0];t.uniform2f(this.glassProgram.uniforms.uLightScreenPos,o.texcoordX,o.texcoordY),this.setContainerShapeUniforms(this.glassProgram.uniforms,i,s,1);const a=this.config.CONTAINER_SHAPE?.type==="svgPath"?this.containerSdf:null;t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,a?.texture??this.stickyFallbackTexture),t.uniform1i(this.glassProgram.uniforms.uGlassSdf,4),t.uniform1f(this.glassProgram.uniforms.uGlassHasSdf,a?1:0),t.uniform2f(this.glassProgram.uniforms.uGlassSdfTexel,a?1/a.width:1,a?1/a.height:1),t.uniform1f(this.glassProgram.uniforms.uGlassMaskHeight,a?.height??1),t.uniform1f(this.glassProgram.uniforms.uGlassPixelWidth,a?a.height/s:1);const n=!!this.obstructionMaskTexture;t.uniform1f(this.glassProgram.uniforms.uHasObstruction,n?1:0),n&&(t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,this.obstructionMaskTexture),t.uniform1i(this.glassProgram.uniforms.uObstructionMask,2)),this.blit(e)}applyBloom(e,t){if(this.bloomFramebuffers.length<2)return;const i=this.gl;let s=t;i.disable(i.BLEND),this.bloomPrefilterProgram.bind();const o=this.config.BLOOM_THRESHOLD*this.config.BLOOM_SOFT_KNEE+1e-4,a=this.config.BLOOM_THRESHOLD-o,n=o*2,l=.25/o;i.uniform3f(this.bloomPrefilterProgram.uniforms.curve,a,n,l),i.uniform1f(this.bloomPrefilterProgram.uniforms.threshold,this.config.BLOOM_THRESHOLD),i.uniform1i(this.bloomPrefilterProgram.uniforms.uTexture,e.attach(0)),this.blit(s),this.bloomBlurProgram.bind();for(let c=0;c<this.bloomFramebuffers.length;c++){const u=this.bloomFramebuffers[c];i.uniform2f(this.bloomBlurProgram.uniforms.texelSize,s.texelSizeX,s.texelSizeY),i.uniform1f(this.bloomBlurProgram.uniforms.uKaris,c===0?1:0),i.uniform1i(this.bloomBlurProgram.uniforms.uTexture,s.attach(0)),this.blit(u),s=u}i.uniform1f(this.bloomBlurProgram.uniforms.uKaris,0),i.blendFunc(i.ONE,i.ONE),i.enable(i.BLEND);for(let c=this.bloomFramebuffers.length-2;c>=0;c--){const u=this.bloomFramebuffers[c];i.uniform2f(this.bloomBlurProgram.uniforms.texelSize,s.texelSizeX,s.texelSizeY),i.uniform1i(this.bloomBlurProgram.uniforms.uTexture,s.attach(0)),i.viewport(0,0,u.width,u.height),this.blit(u),s=u}i.disable(i.BLEND),this.bloomFinalProgram.bind(),i.uniform2f(this.bloomFinalProgram.uniforms.texelSize,s.texelSizeX,s.texelSizeY),i.uniform1i(this.bloomFinalProgram.uniforms.uTexture,s.attach(0)),i.uniform1f(this.bloomFinalProgram.uniforms.intensity,this.config.BLOOM_INTENSITY),this.blit(t)}applySunrays(e,t,i){const s=this.gl;s.disable(s.BLEND),this.sunraysMaskProgram.bind(),s.uniform1i(this.sunraysMaskProgram.uniforms.uTexture,e.attach(0)),this.blit(t),this.sunraysProgram.bind(),s.uniform1f(this.sunraysProgram.uniforms.weight,this.config.SUNRAYS_WEIGHT),s.uniform1i(this.sunraysProgram.uniforms.uTexture,t.attach(0)),this.blit(i)}blur(e,t,i){const s=this.gl;this.blurProgram.bind();for(let o=0;o<i;o++)s.uniform2f(this.blurProgram.uniforms.texelSize,e.texelSizeX,0),s.uniform1i(this.blurProgram.uniforms.uTexture,e.attach(0)),this.blit(t),s.uniform2f(this.blurProgram.uniforms.texelSize,0,e.texelSizeY),s.uniform1i(this.blurProgram.uniforms.uTexture,t.attach(0)),this.blit(e)}splatPointerBatch(e,t,i,s,o,a,n,l){const c=this.gl,u=this.pointerSplatProgram;u.bind(),this.bindStickyMask(),c.uniform1i(u.uniforms.uStickyMask,7),c.uniform1f(u.uniforms.uStickyAmplify,o);const h=this.canvas.width/Math.max(1,this.canvas.height),f=Ke(s,h);c.uniform1f(u.uniforms.aspectRatio,h),c.uniform1i(u.uniforms.uCount,t),c.uniform4fv(this.arrayUniform(u.uniforms,"uSeg"),this.pointerSegBuf),c.uniform2fv(this.arrayUniform(u.uniforms,"uVel"),this.pointerVelBuf),c.uniform3f(u.uniforms.color,i.r,i.g,i.b),c.uniform1f(u.uniforms.uDose,a),c.uniform1f(u.uniforms.uBlend,n),c.uniform1f(u.uniforms.radius,f),c.uniform1i(u.uniforms.uTarget,e.read.attach(0)),c.uniform1f(u.uniforms.uMode,l?1:0),this.blit(e.write),e.swap()}splatPointer(e,t){const i=e.sampleCount;if(e.sampleCount=0,i<=0||this.disposed||this.contextLost||this.failed)return;const s=e.samples,o=this.config.POINTER_MODE==="stir"||this.config.POINTER_MODE==="hybrid"&&!e.pressed,a=o?this.config.STIR_RADIUS??this.config.SPLAT_RADIUS:this.config.SPLAT_RADIUS,n=a/100;if(!Number.isFinite(n)||n<=0)return;const l=(o?this.config.STIR_FORCE??this.config.SPLAT_FORCE:this.config.SPLAT_FORCE)*e.pressureScale,c=this.canvas.width/Math.max(1,this.canvas.height),u=this.velocity.width,h=this.velocity.height,f=zr(s,i,t,c,u,h,a,l),d=f.frameBlend>0&&f.targetSpeed>0;if(o&&!d)return;this.wake(),this.cancelSettleProbe(),this.solverMayContainContent=!0;const m=this.config.STICKY?this.config.STICKY_AMPLIFY:0,g=Number.isFinite(c)&&c>0?c:1,v={x:0,y:0},E=!o&&Number.isFinite(e.color.r)&&Number.isFinite(e.color.g)&&Number.isFinite(e.color.b);if(!this.pointerSplatProgram&&!this.pointerSplatFailed)try{this.withGl(()=>{this.ensureOptionalProgram("pointerSplat")})}catch{this.pointerSplatFailed=!0}if(this.pointerSplatProgram){const R=this.pointerSegBuf,I=this.pointerVelBuf;let _=0;const G=Math.min(i,Pt);for(let B=0;B<G;B++){const F=s[4*B],N=s[4*B+1],Y=s[4*B+2],K=s[4*B+3];if(!Number.isFinite(F)||!Number.isFinite(N)||!Number.isFinite(Y)||!Number.isFinite(K))continue;const Ve=g<1?Y/g:Y,j=g>1?K*g:K,z=_*4;R[z]=F-Ve,R[z+1]=N-j,R[z+2]=F,R[z+3]=N;const w=_*2;if(d){ti(Y,K,g,u,h,v);const H=Math.hypot(v.x,v.y);if(H>0){const fe=f.targetSpeed/H;I[w]=v.x*fe,I[w+1]=v.y*fe}else I[w]=0,I[w+1]=0}else I[w]=0,I[w+1]=0;_++}_>0&&this.withGl(()=>{if(d&&this.splatPointerBatch(this.velocity,_,e.color,n,0,0,f.frameBlend,!0),E){this.dyeMayContainContent=!0;const B=this.config.DYE_MIX_MODE==="paint",F=B?{r:e.color.r*6,g:e.color.g*6,b:e.color.b*6}:e.color,N=Number.isFinite(t)&&t>0?Math.min(1/20,Math.max(1/240,t)):Qe,Y=B?1-Math.exp(-36*N):0;this.splatPointerBatch(this.dye,_,F,n,m,Te,Y,!1)}}),this.invalidateRender();return}const T=this.config.DYE_MIX_MODE==="paint",P=Number.isFinite(t)&&t>0?Math.min(1/20,Math.max(1/240,t)):Qe,x=T?1-Math.exp(-36*P/Math.max(1,i)):0,C=o?e.color:T?{r:e.color.r*6,g:e.color.g*6,b:e.color.b*6}:i>1?{r:e.color.r/i,g:e.color.g/i,b:e.color.b/i}:e.color,A=Te/i,D={r:0,g:0,b:0};this.withGl(()=>{for(let R=0;R<i;R++){const I=s[4*R],_=s[4*R+1];if(!(!Number.isFinite(I)||!Number.isFinite(_))){if(d){const G=s[4*R+2],B=s[4*R+3];if(Number.isFinite(G)&&Number.isFinite(B)){ti(G,B,g,u,h,v);const F=Math.hypot(v.x,v.y);if(F>0){const N=f.targetSpeed/F;D.r=v.x*N,D.g=v.y*N,this.splatTo(this.velocity,I,_,D,n,0,0,f.blend)}}}E&&(this.dyeMayContainContent=!0,this.splatTo(this.dye,I,_,C,n,m,A,x))}}}),this.invalidateRender()}getMaskCtx(){if(this.maskData)return{data:this.maskData,width:this.maskW,height:this.maskH}}isOutsideContainer(e,t,i,s,o){return e.type==="svgPath"&&!o&&this.maskPathProbe&&this.maskCanvasCtx?!this.maskCanvasCtx.isPointInPath(this.maskPathProbe.path,t*this.maskPathProbe.width,(1-i)*this.maskPathProbe.height,this.maskPathProbe.fillRule):li(e,t,i,s,o)<.5}getObstructionCtx(){if(this.obstructionMaskData)return{data:this.obstructionMaskData,width:this.obstructionMaskW,height:this.obstructionMaskH}}hdrMultiplier(){const e=this.config.CONTAINER_SHAPE;if(!e)return 10;const t=this.bufferWidth()/this.bufferHeight();let i=1;if(e.type==="circle")i=Math.PI*e.radius*e.radius/t;else if(e.type==="frame"){const s=2*(e.outerHalfW??.5)*(2*(e.outerHalfH??.5)),o=2*e.halfW*(2*e.halfH);i=Math.max(0,s-o)}else e.type==="roundedRect"?i=2*e.halfW*(2*e.halfH):e.type==="annulus"?i=Math.PI*Math.max(0,e.outerRadius**2-e.innerRadius**2)/t:e.type==="svgPath"&&(i=this.maskAreaFractionCache);return Math.max(3,10*Math.sqrt(i))}multipleSplats(e,t=!1){const i=this.hdrMultiplier(),s=this.config.CONTAINER_SHAPE,o=this.bufferWidth()/this.bufferHeight(),a=t&&this.config.INITIAL_SPLAT_RADIUS!==null?this.config.INITIAL_SPLAT_RADIUS:void 0,n=t&&this.config.INITIAL_SPLAT_INTENSITY!==null?this.config.INITIAL_SPLAT_INTENSITY:1,l=n>1?1-.14*Math.min(1,(n-1)/4):1,c=t&&this.config.INITIAL_SPLAT_DISTRIBUTION==="stratified",u=c?this.rng():0,h=c?this.rng():0;for(let f=0;f<e;f++){let d;if(l<1){d=_i(this.rng(),l,1);const T=.15*i*n;d.r*=T,d.g*=T,d.b*=T}else{d=be(this.rng);const T=i*n;d.r*=T,d.g*=T,d.b*=T}let m,g;if(c)if(!s&&e>=8&&f<4){const T=f%2===0?.05:.95,P=f<2?.05:.95;m=Math.max(.01,Math.min(.99,T+(this.rng()-.5)*.06)),g=Math.max(.01,Math.min(.99,P+(this.rng()-.5)*.06))}else{const T=!s&&e>=8?f-3:f+1,P=(u+T*.7548776662466927)%1,x=(h+T*.5698402909980532)%1;m=((P+(this.rng()-.5)*.06)%1+1)%1,g=((x+(this.rng()-.5)*.06)%1+1)%1}else m=this.rng(),g=this.rng();if(s||this.config.OBSTRUCTIONS){const T=this.getMaskCtx(),P=this.getObstructionCtx(),x=(A,D)=>(s?this.isOutsideContainer(s,A,D,o,T):!1)||Ct(A,D,P)>=.5;let C=64;for(;C>0&&x(m,g);)m=this.rng(),g=this.rng(),C--;if(C===0)continue}const v=1e3*(this.rng()-.5),E=1e3*(this.rng()-.5);this.splatWithDose(m,g,v,E,d,Te,a)}}initialRandomSplatCount(){if(this.config.INITIAL_SPLAT_DENSITY!==null&&this.config.INITIAL_SPLAT_DENSITY>0){const i=Math.max(.25,this.bufferWidth()/Math.max(1,this.bufferHeight())),s=i<1?Math.max(.5,i):1;return Math.max(4,Math.min(nt,Math.round(this.config.INITIAL_SPLAT_DENSITY*s)))}const e=this.config.INITIAL_SPLAT_MIN,t=this.config.INITIAL_SPLAT_MAX;return e===t?e:Math.floor(this.rng()*(t-e+1))+e}installedPointerTarget=null;installedTouchAction=null;pointerSlots=new Wr;capturedPointers=new Set;hoverDwellState="idle";hoverDwellAnchorX=0;hoverDwellAnchorY=0;hoverDwellPointerId=0;hoverDwellTimer=null;hoverDwellPulseTimer=null;hoverTrailTimer=null;hoverTrailUntil=0;installPointerListeners(){if(this.pointerListenersInstalled)return;const e=this.config.POINTER_TARGET==="window",t=e?window:this.canvas;this.installedPointerTarget=t,t.addEventListener("pointerdown",this.onPointerDown),t.addEventListener("pointermove",this.onPointerMove),e?typeof document<"u"&&document.documentElement.addEventListener("pointerleave",this.onDocumentPointerLeave):(this.canvas.addEventListener("pointerleave",this.onPointerLeave),this.canvas.addEventListener("lostpointercapture",this.onLostPointerCapture)),window.addEventListener("pointerup",this.onPointerUp),window.addEventListener("pointercancel",this.onPointerUp),window.addEventListener("blur",this.onWindowBlur),!e&&this.canvas.style&&(this.installedTouchAction=this.canvas.style.touchAction,this.canvas.style.touchAction="none"),this.pointerListenersInstalled=!0}removePointerListeners(){if(this.clearHoverDwell(),!this.pointerListenersInstalled)return;const e=this.installedPointerTarget??this.canvas;e.removeEventListener("pointerdown",this.onPointerDown),e.removeEventListener("pointermove",this.onPointerMove),this.canvas.removeEventListener("pointerleave",this.onPointerLeave),this.canvas.removeEventListener("lostpointercapture",this.onLostPointerCapture),typeof document<"u"&&document.documentElement.removeEventListener("pointerleave",this.onDocumentPointerLeave),window.removeEventListener("pointerup",this.onPointerUp),window.removeEventListener("pointercancel",this.onPointerUp),window.removeEventListener("blur",this.onWindowBlur),this.installedTouchAction!==null&&(this.canvas.style.touchAction=this.installedTouchAction,this.installedTouchAction=null);for(const t of this.capturedPointers)try{this.canvas.releasePointerCapture(t)}catch{}this.capturedPointers.clear(),this.pointerSlots.clear();for(const t of this.pointers)t.down=!1,t.pressed=!1,t.moved=!1,t.sampleCount=0;this.installedPointerTarget=null,this.pointerListenersInstalled=!1}getCanvasOffset(e,t,i){const s=i??this.canvas.getBoundingClientRect(),o=s.width>0?this.canvas.width/s.width:1,a=s.height>0?this.canvas.height/s.height:1;return{x:Math.floor((e-s.left)*o),y:Math.floor((t-s.top)*a)}}pointerCanvasPos(e,t,i){const{x:s,y:o}=this.getCanvasOffset(e,t,i),a=ei(s,this.canvas.width),n=ei(o,this.canvas.height);return a===null||n===null?null:{x:a,y:n}}pointerFor(e){for(;this.pointers.length<=e;)this.pointers.push(Qt());return this.pointers[e]}clearPressedPointers(){this.clearHoverDwell(),this.capturedPointers.clear(),this.pointerSlots.clear();for(const e of this.pointers)e.down=!1,e.pressed=!1}clearHoverPointer(){this.clearHoverDwell();const e=this.pointers[0];e&&!e.pressed&&ye(e)}clearHoverDwell(){this.hoverDwellTimer!==null&&(clearTimeout(this.hoverDwellTimer),this.hoverDwellTimer=null),this.hoverDwellPulseTimer!==null&&(clearInterval(this.hoverDwellPulseTimer),this.hoverDwellPulseTimer=null),this.hoverTrailTimer!==null&&(clearTimeout(this.hoverTrailTimer),this.hoverTrailTimer=null),this.hoverDwellState="idle",this.hoverTrailUntil=0}scheduleHoverDwell(e,t,i){const s=this.config.HOVER_DWELL_DELAY;this.hoverDwellTimer!==null&&(clearTimeout(this.hoverDwellTimer),this.hoverDwellTimer=null),!(!(s&&s>0)||this.config.SPLAT_ON_HOVER||!this.config.POINTER_INPUT)&&(this.hoverDwellAnchorX=e,this.hoverDwellAnchorY=t,this.hoverDwellPointerId=i,this.hoverDwellTimer=setTimeout(()=>{this.hoverDwellTimer=null,this.activateHoverDwell()},s*1e3))}emitAmbientPointerBloom(e,t,i){if(this.disposed||this.contextLost||this.failed||this.config.PAUSED)return;const s=this.config.POINTER_MODE==="stir"||this.config.POINTER_MODE==="hybrid"&&!i,o=s?this.config.STIR_RADIUS??this.config.SPLAT_RADIUS:this.config.SPLAT_RADIUS,a=this.rng()*Math.PI*2,n=i?120:95,l=Math.cos(a)*n,c=Math.sin(a)*n;if(s){this.stir(e,t,l,c,o);return}const u=be(this.rng),h=this.config.DYE_MIX_MODE==="paint",f=h?6:i?2.2:1.6,d={r:u.r*f,g:u.g*f,b:u.b*f};this.splatWithDose(e,t,l,c,d,Te,o,h?.7:0)}activateHoverDwell(){if(this.disposed||this.contextLost||this.failed||this.config.PAUSED||!this.config.POINTER_INPUT||this.config.SPLAT_ON_HOVER||!(this.config.HOVER_DWELL_DELAY&&this.config.HOVER_DWELL_DELAY>0)||this.hasPressedPointer())return;const e=this.canvas.getBoundingClientRect();if(this.hoverDwellAnchorX<e.left||this.hoverDwellAnchorX>e.right||this.hoverDwellAnchorY<e.top||this.hoverDwellAnchorY>e.bottom)return;const t=this.pointerCanvasPos(this.hoverDwellAnchorX,this.hoverDwellAnchorY,e);if(!t)return;this.hoverDwellState="armed",this.wake();const i=this.pointers[0];i&&!i.pressed&&Zt(i,this.hoverDwellPointerId,t.x,t.y,this.canvas.width,this.canvas.height,be(this.rng));const s=t.x/Math.max(1,this.canvas.width),o=1-t.y/Math.max(1,this.canvas.height);this.emitAmbientPointerBloom(s,o,!1),this.hoverDwellPulseTimer!==null&&clearInterval(this.hoverDwellPulseTimer),this.hoverDwellPulseTimer=setInterval(()=>{if(this.hoverDwellState!=="armed"||this.disposed||this.contextLost||this.failed||this.config.PAUSED){this.hoverDwellPulseTimer!==null&&(clearInterval(this.hoverDwellPulseTimer),this.hoverDwellPulseTimer=null);return}this.emitAmbientPointerBloom(s,o,!1)},650)}endHoverDwellTrail(){this.hoverTrailTimer!==null&&(clearTimeout(this.hoverTrailTimer),this.hoverTrailTimer=null),this.hoverDwellPulseTimer!==null&&(clearInterval(this.hoverDwellPulseTimer),this.hoverDwellPulseTimer=null),this.hoverDwellState="idle",this.hoverTrailUntil=0;const e=this.pointers[0];e&&!e.pressed&&!this.config.SPLAT_ON_HOVER&&ye(e)}isIgnoredWindowTarget(e){return e?typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement&&e!==this.canvas?!0:typeof e.closest!="function"?!1:!!e.closest("button, input, select, textarea, a, label, [data-fluid-ignore]"):!1}handlePointerDown(e){if(e.pointerType==="mouse"&&e.button!==0||this.config.POINTER_TARGET==="window"&&this.isIgnoredWindowTarget(e.target))return;const t=this.pointerSlots.slotFor(e.pointerId,e.pointerType,!0);if(t<0)return;this.clearHoverDwell(),this.wake();const i=this.pointerCanvasPos(e.clientX,e.clientY);if(!i)return;const{x:s,y:o}=i,a=this.pointerFor(t);if(Fr(a,e.pointerId,s,o,this.canvas.width,this.canvas.height,be(this.rng)),a.pressureScale=$t(e.pointerType,e.pressure),this.config.SPLAT_ON_CLICK&&this.emitAmbientPointerBloom(a.texcoordX,a.texcoordY,!0),this.config.POINTER_TARGET!=="window")try{this.canvas.setPointerCapture(e.pointerId),this.capturedPointers.add(e.pointerId)}catch{}}handlePointerMove(e){const t=this.pointerSlots.slotFor(e.pointerId,e.pointerType,!1);if(t<0)return;const i=this.pointers[t];if(!i)return;i.pressed&&e.pointerType!=="touch"&&typeof e.buttons=="number"&&(e.buttons&1)===0&&(i.pressed=!1);let s=this.config.SPLAT_ON_HOVER;if(!i.pressed&&!s){const l=this.config.HOVER_DWELL_DELAY;if(e.pointerType==="touch"||!(l&&l>0)){this.clearHoverDwell(),i.down&&ye(i);return}if(this.config.POINTER_TARGET==="window"&&this.isIgnoredWindowTarget(e.target)){this.clearHoverDwell(),i.down&&ye(i);return}const c=6;if(this.hoverDwellState==="idle"){(this.hoverDwellTimer===null||Math.hypot(e.clientX-this.hoverDwellAnchorX,e.clientY-this.hoverDwellAnchorY)>c)&&this.scheduleHoverDwell(e.clientX,e.clientY,e.pointerId),i.down&&ye(i);return}if(this.hoverDwellState==="armed"){if(Math.hypot(e.clientX-this.hoverDwellAnchorX,e.clientY-this.hoverDwellAnchorY)<=c)return;this.hoverDwellPulseTimer!==null&&(clearInterval(this.hoverDwellPulseTimer),this.hoverDwellPulseTimer=null);const h=Math.max(0,this.config.HOVER_DWELL_DURATION*1e3);if(h<=0){this.endHoverDwellTrail();return}this.hoverDwellState="trailing",this.hoverDwellAnchorX=e.clientX,this.hoverDwellAnchorY=e.clientY,this.hoverDwellPointerId=e.pointerId,this.hoverTrailUntil=performance.now()+h,this.hoverTrailTimer!==null&&clearTimeout(this.hoverTrailTimer),this.hoverTrailTimer=setTimeout(()=>{this.hoverTrailTimer=null,this.endHoverDwellTrail()},h),s=!0}else if(this.hoverDwellState==="trailing"){if(this.hoverDwellAnchorX=e.clientX,this.hoverDwellAnchorY=e.clientY,this.hoverDwellPointerId=e.pointerId,performance.now()>=this.hoverTrailUntil){this.endHoverDwellTrail();return}s=!0}}if(!i.down){if(!s||e.pointerType==="touch")return;this.wake();const l=this.pointerCanvasPos(e.clientX,e.clientY);if(!l)return;const{x:c,y:u}=l;Zt(i,e.pointerId,c,u,this.canvas.width,this.canvas.height,be(this.rng));return}i.pressureScale=i.pressed?$t(e.pointerType,e.pressure):1;const o=typeof e.getCoalescedEvents=="function"?e.getCoalescedEvents():[],a=o.length?Ur(o,Dr):[e],n=this.canvas.getBoundingClientRect();for(const l of a){const c=this.pointerCanvasPos(l.clientX,l.clientY,n);c&&Nr(i,c.x,c.y,this.canvas.width,this.canvas.height)}i.moved&&this.wake()}handlePointerUp(e){const t=this.pointerSlots.slotFor(e.pointerId,e.pointerType,!1);if(this.pointerSlots.release(e.pointerId),this.capturedPointers.delete(e.pointerId),t<0)return;const i=this.pointers[t];i&&ye(i)}handlePointerLeave(e){if(e.pointerType==="touch"||this.capturedPointers.has(e.pointerId))return;if(this.clearHoverDwell(),!this.config.SPLAT_ON_HOVER){const i=this.pointers[0];i&&!i.pressed&&ye(i);return}const t=this.pointers[0];t&&ye(t)}}const Wi="(prefers-reduced-motion: reduce)";function pa(){return typeof matchMedia=="function"&&matchMedia(Wi).matches}function $o(r){if(typeof matchMedia!="function")return r(!1),()=>{};const e=matchMedia(Wi),t=()=>r(e.matches);return t(),e.addEventListener("change",t),()=>e.removeEventListener("change",t)}var ea=new Set(["$$slots","$$events","$$legacy","width","height","maxPixelRatio","class","style","seed","simResolution","dyeResolution","densityDissipation","initialDensityDissipation","initialDensityDissipationDuration","initialDensityDissipationCurve","interactionDensityDissipation","densityLockTarget","dyeAdvection","dyeMixMode","colorRamp","colorRampRange","pointerMode","stirRadius","stirForce","ambientDrift","initialFill","velocityDissipation","advectionScheme","maxTimeStep","substeps","viscosity","viscosityIterations","wallFriction","wallFrictionWidth","pressure","pressureIterations","autoPerformance","autoPerformanceTargetFrameMs","autoPerformanceMinPressureIterations","autoPerformanceMinSubsteps","curl","vorticityAdaptive","splatRadius","splatForce","shading","specular","refraction","colorful","colorUpdateSpeed","maxFps","paused","backColor","initialBackColor","initialBackColorDuration","transparent","clipBackColor","minContrast","contrastColor","contrastMode","toneMapping","bloom","bloomIterations","bloomResolution","bloomIntensity","bloomThreshold","bloomSoftKnee","sunrays","sunraysResolution","sunraysWeight","initialSplatCount","initialSplatCountMin","initialSplatCountMax","initialSplatRadius","initialSplatDensity","initialSplatIntensity","initialSplatDistribution","pointerInput","pointerTarget","splatOnHover","splatOnClick","hoverDwellDelay","hoverDwellDuration","presetSplats","autoSplatRate","autoSplatCount","autoSplatColor","autoSplatVelocityX","autoSplatVelocityY","autoSplatCenterX","autoSplatCenterY","autoSplatEvenX","autoSplatSwirl","autoSplatBandHeight","autoSplatBandWidth","containerShape","obstructions","obstructionColor","flow","glass","glassThickness","glassRefraction","glassReflectivity","glassChromatic","reveal","revealSensitivity","revealCurve","revealCoverColor","revealCoverImageUrl","revealCoverFit","revealCoverScale","revealAccentColor","revealFringeColor","distortion","distortionPower","distortionField","distortionImageUrl","distortionFit","distortionScale","distortionBleedX","distortionBleedY","openBoundary","sticky","stickyMask","stickyStrength","stickyPressure","stickyAmplify","requireHardwareAcceleration","preferSharedContext","lazy","autoPause","fallback","poster","posterAlt","fallbackText","onReady","onError","aria-hidden"]),ta=Ze('<img class="svelte-fluid-poster svelte-1gcaqe3"/>'),ia=Ze('<span class="svelte-fluid-fallback-text svelte-1gcaqe3"> </span>'),ra=Ze("<!> <!>",1),sa=Ze("<div><!></div>"),oa=Ze("<div><canvas></canvas> <!></div>");function ya(r,e){ji(e,!0);let t=Le(e,"maxPixelRatio",3,null),i=Le(e,"pointerInput",3,!0),s=Le(e,"preferSharedContext",3,!1),o=Le(e,"lazy",3,!1),a=Le(e,"autoPause",3,!0),n=Le(e,"fallbackText",3,"This animation requires WebGL, which isn't available in your browser."),l=rr(e,ea);const c=it(()=>l["aria-label"]||l["aria-labelledby"]||e.role?void 0:"true");let u=ge(void 0),h=ge(void 0),f;const d=se(()=>o()),m=d===!0,g=d==="once",v=se(()=>a()),E=se(()=>e.requireHardwareAcceleration),T=se(()=>s()),P=se(()=>t());let x=d===!1,C=d===!1,A=!0,D=ge(null);const R=it(()=>p(D)&&(p(D).reason!=="context-limit"||e.reveal)?p(D).reason:null),I=it(()=>{if(e.reveal){const S=e.revealCoverColor??{r:1,g:1,b:1};return`rgb(${Math.round(S.r*255)}, ${Math.round(S.g*255)}, ${Math.round(S.b*255)})`}return e.transparent?"transparent":e.backColor?`rgb(${e.backColor.r}, ${e.backColor.g}, ${e.backColor.b})`:"#000"});let _=ge(0),G=ge(!1);pt(()=>{p(_);const S=e.initialBackColor,M=e.initialBackColorDuration??0;if(!S||!(M>0)){J(G,!1);return}if(J(G,!1),typeof window>"u")return;const b=window.setTimeout(()=>{J(G,!0)},Math.ceil(M*1e3));return()=>window.clearTimeout(b)});const B=it(()=>e.transparent||e.reveal?"transparent":e.initialBackColor&&!p(G)?`rgb(${e.initialBackColor.r}, ${e.initialBackColor.g}, ${e.initialBackColor.b})`:e.backColor?`rgb(${e.backColor.r}, ${e.backColor.g}, ${e.backColor.b})`:void 0);let F,N,Y=!1,K;const Ve=(se(()=>e.seed)??Oi())>>>0,j=se(()=>e.presetSplats);let z=ge(!1),w=ge(0),H=ge(0);function fe(){return{simResolution:e.simResolution,dyeResolution:e.dyeResolution,densityDissipation:e.densityDissipation,initialDensityDissipation:e.initialDensityDissipation,initialDensityDissipationDuration:e.initialDensityDissipationDuration,initialDensityDissipationCurve:e.initialDensityDissipationCurve,interactionDensityDissipation:e.interactionDensityDissipation,densityLockTarget:e.densityLockTarget,dyeAdvection:e.dyeAdvection,dyeMixMode:e.dyeMixMode,colorRamp:e.colorRamp,colorRampRange:e.colorRampRange,pointerMode:e.pointerMode,stirRadius:e.stirRadius,stirForce:e.stirForce,ambientDrift:e.ambientDrift,initialFill:e.initialFill,velocityDissipation:e.velocityDissipation,advectionScheme:e.advectionScheme,maxTimeStep:e.maxTimeStep,substeps:e.substeps,viscosity:e.viscosity,viscosityIterations:e.viscosityIterations,wallFriction:e.wallFriction,wallFrictionWidth:e.wallFrictionWidth,pressure:e.pressure,pressureIterations:e.pressureIterations,autoPerformance:e.autoPerformance,autoPerformanceTargetFrameMs:e.autoPerformanceTargetFrameMs,autoPerformanceMinPressureIterations:e.autoPerformanceMinPressureIterations,autoPerformanceMinSubsteps:e.autoPerformanceMinSubsteps,curl:e.curl,vorticityAdaptive:e.vorticityAdaptive,splatRadius:e.splatRadius,splatForce:e.splatForce,shading:e.shading,specular:e.specular,refraction:e.refraction,colorful:e.colorful,colorUpdateSpeed:e.colorUpdateSpeed,maxFps:e.maxFps,paused:e.paused,backColor:e.backColor,initialBackColor:e.initialBackColor,initialBackColorDuration:e.initialBackColorDuration,transparent:e.transparent,clipBackColor:e.clipBackColor,minContrast:e.minContrast,contrastColor:e.contrastColor,contrastMode:e.contrastMode,toneMapping:e.toneMapping,bloom:e.bloom,bloomIterations:e.bloomIterations,bloomResolution:e.bloomResolution,bloomIntensity:e.bloomIntensity,bloomThreshold:e.bloomThreshold,bloomSoftKnee:e.bloomSoftKnee,sunrays:e.sunrays,sunraysResolution:e.sunraysResolution,sunraysWeight:e.sunraysWeight,initialSplatCount:e.initialSplatCount,initialSplatCountMin:e.initialSplatCountMin,initialSplatCountMax:e.initialSplatCountMax,initialSplatRadius:e.initialSplatRadius,initialSplatDensity:e.initialSplatDensity,initialSplatIntensity:e.initialSplatIntensity,initialSplatDistribution:e.initialSplatDistribution,autoSplatRate:e.autoSplatRate,autoSplatCount:e.autoSplatCount,autoSplatColor:e.autoSplatColor,autoSplatVelocityX:e.autoSplatVelocityX,autoSplatVelocityY:e.autoSplatVelocityY,autoSplatCenterX:e.autoSplatCenterX,autoSplatCenterY:e.autoSplatCenterY,autoSplatEvenX:e.autoSplatEvenX,autoSplatSwirl:e.autoSplatSwirl,autoSplatBandHeight:e.autoSplatBandHeight,autoSplatBandWidth:e.autoSplatBandWidth,containerShape:e.containerShape,obstructions:e.obstructions,obstructionColor:e.obstructionColor,flow:e.flow,glass:e.glass,glassThickness:e.glassThickness,glassRefraction:e.glassRefraction,glassReflectivity:e.glassReflectivity,glassChromatic:e.glassChromatic,reveal:e.reveal,revealSensitivity:e.revealSensitivity,revealCurve:e.revealCurve,revealCoverColor:e.revealCoverColor,revealCoverImageUrl:e.revealCoverImageUrl,revealCoverFit:e.revealCoverFit,revealCoverScale:e.revealCoverScale,revealAccentColor:e.revealAccentColor,revealFringeColor:e.revealFringeColor,distortion:e.distortion,distortionPower:e.distortionPower,distortionField:e.distortionField,distortionImageUrl:e.distortionImageUrl,distortionFit:e.distortionFit,distortionScale:e.distortionScale,distortionBleedX:e.distortionBleedX,distortionBleedY:e.distortionBleedY,openBoundary:e.openBoundary,sticky:e.sticky,stickyMask:e.stickyMask,stickyStrength:e.stickyStrength,stickyPressure:e.stickyPressure,stickyAmplify:e.stickyAmplify,pointerInput:p(z)?!1:i(),pointerTarget:e.pointerTarget,splatOnHover:e.splatOnHover,splatOnClick:e.splatOnClick,hoverDwellDelay:e.hoverDwellDelay,hoverDwellDuration:e.hoverDwellDuration,requireHardwareAcceleration:E,seed:Ve,presetSplats:j}}let Ge=new Set;function ze(S,M,b,V,k=fe()){const me=Math.max(b,V),Fe=or(S,M,k.simResolution??128,e.bloomIterations!==void 0,e.pressureIterations!==void 0);return k.dyeResolution=Math.min(k.dyeResolution??1024,me),k.bloomResolution=Math.min(k.bloomResolution??256,me),k.sunraysResolution=Math.min(k.sunraysResolution??196,me),Ge=ar(k,Fe,{bloom:he.BLOOM,sunrays:he.SUNRAYS,bloomIterations:he.BLOOM_ITERATIONS,pressureIterations:he.PRESSURE_ITERATIONS},Ge),k}function Oe(){if(m&&p(u)&&f&&!f.sharedContext&&!F){const S=p(u).getContext("webgl2")??p(u).getContext("webgl");S&&!S.isContextLost()&&(F=S.getExtension("WEBGL_lose_context")??void 0,N=F?S:void 0)}f?.dispose(),f=void 0,m&&F&&N&&!N.isContextLost()&&p(u)?(p(u).addEventListener("webglcontextlost",S=>S.preventDefault(),{once:!0}),F.loseContext()):N?.isContextLost()&&(F=void 0,N=void 0)}function de(S,M){if(f!==S)return;const b=M instanceof Error?M:new Error(String(M));J(D,new Me("render-failed",b.message),!0),Oe(),Ie(e.onError,"onError",b)}function re(){if(!p(u)||p(w)===0||p(H)===0||!x||Y||p(R)==="no-webgl"||p(R)==="no-float-textures"||p(R)==="render-failed")return;if(F){Y=!0;const b=F,V=N;F=void 0,N=void 0,K?.abort(),K=new AbortController,p(u).addEventListener("webglcontextrestored",()=>{if(Y=!1,K=void 0,!x&&p(u)&&V&&!V.isContextLost()){F=b,N=V,p(u).addEventListener("webglcontextlost",k=>k.preventDefault(),{once:!0}),b.loseContext();return}W()},{once:!0,signal:K.signal}),b.restoreContext();return}const S=Yt(p(w),p(H),window.devicePixelRatio||1,P);p(u).width=S.width,p(u).height=S.height;const M=ze(p(w),p(H),p(u).width,p(u).height);try{const b=new Zo({canvas:p(u),config:M,preferSharedContext:T,deferInit:!0,onFrameError:V=>de(b,V)});f=b,J(D,null),p(z)&&b.settleStill(),v&&typeof document<"u"&&document.hidden&&f.pause(),v&&!A&&f.pause(),Ie(e.onReady,"onReady")}catch(b){f=void 0,b instanceof Me?J(D,b,!0):(J(D,null),console.error("svelte-fluid: engine initialization failed",b)),Ie(e.onError,"onError",b instanceof Error?b:new Error(String(b)))}}function W(){const S=x&&p(w)>0&&p(H)>0;S&&!f?re():!S&&f&&Oe()}const dt={splat:(S,M,b,V,k)=>f?.splat(S,M,b,V,k),stir:(S,M,b,V,k)=>f?.stir(S,M,b,V,k),lockDecay:()=>f?.lockDecay(),unlockDecay:()=>f?.unlockDecay(),get isDecayLocked(){return f?f.isDecayLocked:!1},get effectiveDensityDissipation(){return f?f.effectiveDensityDissipation:0},reseed:()=>{Qi(_),f?.reseed()},randomSplats:S=>f?.randomSplats(S),pause:()=>f?.pause(),resume:()=>f?.resume(),get isPaused(){return f?f.isPaused&&!f.isSettled:!0},getPerformanceState:()=>f?.getPerformanceState()??Ci};qi(()=>{const S=$o(U=>J(z,U,!0));if(!p(h))return S;let M=0,b=!1;const V=()=>{if(M=0,!p(u)||!f||!x||p(w)<=0||p(H)<=0){W();return}const U=Yt(p(w),p(H),window.devicePixelRatio||1,P),L=U.width,ve=U.height;try{f.resize(L,ve),f&&f.setConfig(ze(p(w),p(H),p(u).width,p(u).height)),b=!1}catch(Xe){if(console.error("svelte-fluid: in-place resize failed; rebuilding once",Xe),b)return;b=!0,Oe(),re()}},k=()=>{M||(M=requestAnimationFrame(V))},me=new ResizeObserver(U=>{for(const L of U){const ve=L.contentBoxSize?.[0],Xe=ve?ve.inlineSize:L.contentRect.width,gt=ve?ve.blockSize:L.contentRect.height;Xe===p(w)&&gt===p(H)||(J(w,Xe,!0),J(H,gt,!0),Xe<=0||gt<=0?(M&&cancelAnimationFrame(M),M=0,W()):f?k():W())}});me.observe(p(h));let Fe=!0,ee;const ne=()=>{Fe&&(Re(),k())},Re=()=>{ee?.removeEventListener?.("change",ne),typeof window.matchMedia=="function"&&(ee=window.matchMedia(`(resolution: ${window.devicePixelRatio||1}dppx)`),ee.addEventListener?.("change",ne))};Re();let We,Ee;g&&(Ee=new IntersectionObserver(U=>{C||U.some(L=>L.isIntersecting)&&(C=!0,x=!0,W(),Ee?.disconnect(),Ee=void 0)},{rootMargin:"240px"}),Ee.observe(p(h))),(m||v)&&(We=new IntersectionObserver(U=>{for(const L of U)if(A=L.isIntersecting,m){if(L.isIntersecting===x)continue;x=L.isIntersecting,W()}else v&&(L.isIntersecting?f?.resume():f?.pause())},{rootMargin:m?"50px":"0px"}),We.observe(p(h)));let we;return v&&(we=()=>{document.hidden?f?.pause():A&&f?.resume()},document.addEventListener("visibilitychange",we)),()=>{Fe=!1,ee?.removeEventListener?.("change",ne),S(),me.disconnect(),We?.disconnect(),Ee?.disconnect(),we&&document.removeEventListener("visibilitychange",we),M&&cancelAnimationFrame(M),M=0,K?.abort(),K=void 0,Y=!1,Oe()}}),pt(()=>{const S=p(z);se(()=>{f&&(S?f.settleStill():f.endStill())})}),pt(()=>{const S=fe();f&&p(u)&&f.setConfig(ze(se(()=>p(w)),se(()=>p(H)),p(u).width,p(u).height,S))});var mt={handle:dt},_e=oa();let Bt;var vt=yt(_e);er(vt,()=>({...l,"aria-hidden":p(R)?"true":e["aria-hidden"]??p(c),[ir]:{background:p(B)}}),void 0,void 0,void 0,"svelte-1gcaqe3"),Xt(vt,S=>J(u,S),()=>p(u));var Xi=Ht(vt,2);{var Yi=S=>{var M=sa();let b,V;var k=yt(M);{var me=ee=>{var ne=Ki(),Re=Vt(ne);$i(Re,()=>e.fallback,()=>({reason:p(R)})),ke(ee,ne)},Fe=ee=>{var ne=ra(),Re=Vt(ne);{var We=U=>{var L=ta();tt(()=>{Wt(L,"src",e.poster),Wt(L,"alt",e.posterAlt??"")}),ke(U,L)};rt(Re,U=>{e.poster&&U(We)})}var Ee=Ht(Re,2);{var we=U=>{var L=ia(),ve=yt(L,!0);St(L),tt(()=>Zi(ve,n())),ke(U,L)};rt(Ee,U=>{n()&&U(we)})}ke(ee,ne)};rt(k,ee=>{e.fallback?ee(me):ee(Fe,-1)})}St(M),tt(()=>{b=Gt(M,1,"svelte-fluid-fallback svelte-1gcaqe3",null,b,{inert:!e.fallback}),V=zt(M,"",V,{background:e.fallback?void 0:p(I)})}),ke(S,M)};rt(Xi,S=>{p(R)&&S(Yi)})}return St(_e),Xt(_e,S=>J(h,S),()=>p(h)),tt(S=>{Gt(_e,1,S,"svelte-1gcaqe3"),Bt=zt(_e,e.style,Bt,{width:e.width!=null?`${e.width}px`:void 0,height:e.height!=null?`${e.height}px`:void 0})},[()=>tr(`svelte-fluid-container ${e.class??""}`.trim())]),ke(r,_e),Ji(mt)}export{ya as F,oo as J,Ar as M,qr as S,jr as T,Me as W,Zo as a,ro as b,di as c,eo as d,ni as e,va as f,Yt as g,ga as h,Zs as i,O as j,y as k,gr as l,ii as m,Ie as n,br as o,Ae as p,Oi as q,Bi as r,At as s,Vo as t,Go as u,pa as v,$o as w,Ur as x,Dr as y,Kt as z};
