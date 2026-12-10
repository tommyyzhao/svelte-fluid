import{c as Qe,a as Ut,f as ke}from"./CHZSxb4J.js";import{o as $e}from"./CEyJ4v2W.js";import{p as ti,ak as he,f as ei,a as ii,g as c,ab as q,al as dt,u as Ft,c as Pt,s as ce,am as ue,r as zt}from"./CQcXs6Ru.js";import{i as si}from"./BMWn2iTz.js";import{s as de}from"./CQxtHUOw.js";import{g as fe,S as pe,C as me}from"./DYqNFeEo.js";import{b as bt}from"./Bua3rMp2.js";import{p as _,r as oi}from"./BDkks6oX.js";import{a as Qt,b as $t,d as te,e as ee,g as jt,h as ai,t as Pe,u as ze,n as $,S as ri,m as ni,i as Lt,j as ot,k as li,W as hi,l as ci,J as ui,o as di,r as fi,w as Ie,p as pi}from"./Bi_Yfr52.js";import{l as mi,h as ve,a as vi,b as xi,C as gi,m as yi}from"./BGMiNDqt.js";const ft={mercury:{label:"Mercury",summary:"High surface tension, fast crisp capillary ringing, and a clean snap-off recoil.",omega0:25,zeta:.14,modeDecayPow:1.5,centroidOmega:22,centroidZeta:.36,pullStrength:.72,pullRadius:.5,repelStrength:.54,pinchThreshold:1.45,recoilGain:1.25,satelliteSize:.34,maxAmp:.22,fillRate:7.5,splatterGain:.74,splatterSpeedMul:1.22,splatterMax:5},water:{label:"Water",summary:"Responsive travelling ripples, supple cursor meniscus, and lively surface tension.",omega0:19,zeta:.18,modeDecayPow:1.6,centroidOmega:17,centroidZeta:.42,pullStrength:.84,pullRadius:.58,repelStrength:.58,pinchThreshold:1.65,recoilGain:1.08,satelliteSize:.38,maxAmp:.25,fillRate:6.2,splatterGain:1,splatterSpeedMul:1,splatterMax:7},jelly:{label:"Jelly",summary:"Elastic low-frequency wobble with generous stretch and bouncy recoil.",omega0:13.5,zeta:.095,modeDecayPow:1.35,centroidOmega:12.5,centroidZeta:.24,pullStrength:.92,pullRadius:.66,repelStrength:.64,pinchThreshold:1.9,recoilGain:1.42,satelliteSize:.42,maxAmp:.27,fillRate:4.6,splatterGain:0,splatterSpeedMul:1.15,splatterMax:0},honey:{label:"Honey",summary:"Thick viscous oozing, long sticky bridge, and syrupy overdamped settling.",omega0:9,zeta:.72,modeDecayPow:1.65,centroidOmega:8.5,centroidZeta:.84,pullStrength:.96,pullRadius:.74,repelStrength:.46,pinchThreshold:2.1,recoilGain:.7,satelliteSize:.36,maxAmp:.21,fillRate:2.8,splatterGain:.14,splatterSpeedMul:1.75,splatterMax:1}},Is=["mercury","water","jelly","honey"],Oe={glass:0,mercury:1,gel:2,fluid:3},Os=["pill","circle","squircle","rounded"],xe=[2,3,4,5];function bi(o,t){return t*Math.sqrt(o*(o-1)*(o+2)/8)}function Si(o,t,e,i=1.6){return e*t*Math.pow(o/2,i)}function lt(o,t,e,i,s){const a=Math.min(Math.max(0,s),Math.min(e,i)),n=Math.abs(o)-e+a,h=Math.abs(t)-i+a,l=Math.max(n,0),u=Math.max(h,0);return Math.hypot(l,u)+Math.min(Math.max(n,h),0)-a}function wi(o,t,e,i){const s=Math.min(t,e);if(i!==void 0&&Number.isFinite(i)&&i>=0)return Math.min(i,s);switch(o){case"pill":case"circle":return s;case"squircle":return Math.min(18,s*.72);case"rounded":return Math.min(10,s*.48)}}function Et(o,t,e,i){const s=o*(i/Math.max(e,1));return Math.atan2(t,s)}function St(o,t,e){const i=y((e-o)/Math.max(1e-6,t-o),0,1);return i*i*(3-2*i)}function y(o,t,e){return o<t?t:o>e?e:o}function It(o,t,e,i,s){if(s<=0||e<=0)return[o,t];const a=e*e,n=i*i,h=a-n;if(h>1e-6){const d=Math.sqrt(h),f=Math.exp(-i*s),r=Math.cos(d*s),x=Math.sin(d*s),m=o,S=(t+i*o)/d,w=f*(m*r+S*x),R=f*((S*d-m*i)*r-(m*d+S*i)*x);return[w,R]}if(h<-1e-6){const d=Math.sqrt(-h),f=-i+d,r=-i-d,x=(t-r*o)/(2*d),m=(f*o-t)/(2*d),S=Math.exp(f*s),w=Math.exp(r*s);return[x*S+m*w,x*f*S+m*r*w]}const l=Math.exp(-i*s),u=t+i*o,p=l*(o+u*s),b=l*(t-i*u*s);return[p,b]}const _e=520,Mi=96,Ci=3.72076,Kt=Math.round(Ci*.5*(Mi/.0254)),Ti=.0047,Ri=16,Ai=44,Fi=3.2,Li=Math.round(Kt*2.15);function Jt(o,t){return t>0?o*Math.sqrt(t):0}function Ei(o,t,e,i,s){const a=y(i,0,1.5);if(e<=.001||a<=.001){s.ax=0,s.ay=0,s.prox=0;return}const n=Math.hypot(o,t);if(n<=.001){s.ax=0,s.ay=0,s.prox=Math.min(1,a);return}const h=1/(1+Math.pow(n/Ai,Fi)),u=Li*y(.45+.55*e,.25,1.8)*a*h,p=n/Math.hypot(n,Ri);s.ax=o/n*u*p,s.ay=t/n*u*p,s.prox=h*Math.min(1,a)}const Ot={ax:0,ay:0,prox:0};function He(o,t,e,i,s,a,n,h,l){if(o.mass=Math.max(0,o.mass-t/o.lifetime),o.mass<=0)return!1;const u=4,p=t/u,b=y(o.dragScale,.5,4),d=Ti*b,f=(1.1+.9*l)*Math.sqrt(b);for(let x=0;x<u;x++){let m=e,S=i,w=0;s&&h>.001&&o.magneticScale>.001&&(Ei(a-o.x,n-o.y,h,o.magneticScale,Ot),m+=Ot.ax,S+=Ot.ay,w=15*Ot.prox);const R=Math.hypot(o.vx,o.vy),k=Math.exp(-p*(f+w+d*R));o.vx=(o.vx+m*p)*k,o.vy=(o.vy+S*p)*k,o.x+=o.vx*p,o.y+=o.vy*p}const r=1-Math.exp(-t*16);return o.aeroVx+=(o.vx-o.aeroVx)*r,o.aeroVy+=(o.vy-o.aeroVy)*r,!0}function Zt(o){if(!o)return{gx:0,gy:0};if(o===!0)return{gx:0,gy:-Kt};if(typeof o=="number")return Number.isFinite(o)?{gx:0,gy:-Kt*o}:{gx:0,gy:0};const t=Number.isFinite(o.x)?o.x:0,e=Number.isFinite(o.y)?-o.y:0;return{gx:t,gy:e}}const Bi=[1,.72,.46,.28],_t=3.5,ge=.024,ye=25e-6,Di=2,Gt=.34,ki=.095;class Pi{material="water";cursorMode="attract";shape="pill";pinchOff=!0;splatter=!0;pinchSpeedThreshold=_e;gravityX=0;gravityY=0;stiffness=1;damping=1;pull=1;reducedMotion=!1;halfW=72;halfH=24;radius=24;bleed=128;a=[0,0,0,0];b=[0,0,0,0];va=[0,0,0,0];vb=[0,0,0,0];cx=0;cy=0;vcx=0;vcy=0;pointerActive=!1;pointerX=0;pointerY=0;ptrVx=0;ptrVy=0;peakSwipeSpeed=0;simTime=0;lastPtrTsMs=null;lastPtrSimTime=0;hoverWeight=0;tetherState="idle";satX=0;satY=0;satRadius=0;satBlendK=0;stretch=0;drawnVolume=0;repelWeight=0;massDeficit=0;splatterCooldown=0;rngState=2654435769;localDrops=[];pendingSpawns=[];externalBeadPortal=!1;pinchCount=0;splatterCount=0;lastPinchEvent=null;areaOffset=0;settled=!0;geomBuf={halfW:72,halfH:24,radius:24};renderSatBuf=[{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0}];renderSatVelBuf=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];renderLabelBuf={tx:0,ty:0,sx:1,sy:1};renderSnapBuf={modesA:[0,0,0,0],modesB:[0,0,0,0],centroidX:0,centroidY:0,areaOffset:0,satellites:[],satelliteVelocities:[],label:{tx:0,ty:0,sx:1,sy:1},stretch:0,drawnVolume:0,massDeficit:0,hoverWeight:0,pointerX:0,pointerY:0,pinchCount:0,splatterCount:0,beadMass:0,beadVelX:0,beadVelY:0,settled:!0};constructor(){this.renderSnapBuf.satellites=this.renderSatBuf,this.renderSnapBuf.satelliteVelocities=this.renderSatVelBuf,this.renderSnapBuf.label=this.renderLabelBuf}configure(t,e,i){if(t.material!==void 0&&t.material in ft&&(this.material=t.material),(t.cursorMode==="attract"||t.cursorMode==="repel")&&(t.cursorMode!==this.cursorMode&&(this.tetherState="idle",this.stretch=0,this.drawnVolume=0,this.repelWeight=0),this.cursorMode=t.cursorMode),t.shape!==void 0&&(this.shape=t.shape),t.pinchOff!==void 0&&(this.pinchOff=!!t.pinchOff),t.splatter!==void 0&&(this.splatter=!!t.splatter),t.pinchSpeedThreshold!==void 0&&Number.isFinite(t.pinchSpeedThreshold)&&(this.pinchSpeedThreshold=y(t.pinchSpeedThreshold,120,2600)),t.gravity!==void 0){const s=Zt(t.gravity);this.gravityX=s.gx,this.gravityY=s.gy}t.stiffness!==void 0&&Number.isFinite(t.stiffness)&&(this.stiffness=y(t.stiffness,.3,2.5)),t.damping!==void 0&&Number.isFinite(t.damping)&&(this.damping=y(t.damping,.25,3)),t.pull!==void 0&&Number.isFinite(t.pull)&&(this.pull=y(t.pull,0,2)),t.bleed!==void 0&&Number.isFinite(t.bleed)&&(this.bleed=Math.max(8,t.bleed)),e!==void 0&&e>0&&(this.halfW=e),i!==void 0&&i>0&&(this.halfH=i),this.radius=wi(this.shape,this.halfW,this.halfH,t.radius),t.reducedMotion!==void 0&&(this.reducedMotion=!!t.reducedMotion,this.reducedMotion&&this.resetStill())}resetStill(){for(let t=0;t<4;t++)this.a[t]=0,this.b[t]=0,this.va[t]=0,this.vb[t]=0;this.cx=0,this.cy=0,this.vcx=0,this.vcy=0,this.satRadius=0,this.satBlendK=0,this.stretch=0,this.drawnVolume=0,this.repelWeight=0,this.massDeficit=0,this.splatterCooldown=0,this.localDrops.length=0,this.pendingSpawns.length=0,this.ptrVx=0,this.ptrVy=0,this.peakSwipeSpeed=0,this.tetherState="idle",this.areaOffset=0,this.settled=!0}impulse(t,e,i=1){if(this.reducedMotion||!Number.isFinite(t)||!Number.isFinite(e))return;const s=y(Number.isFinite(i)?i:1,.15,2.5),a=ft[this.material],n=a.omega0*this.stiffness,h=Math.min(1,Math.hypot(t/Math.max(this.halfW,1),e/Math.max(this.halfH,1)));if(h<=.14)this.va[0]+=.16*s*n,this.va[2]-=.06*s*n;else{const l=Et(t,e,this.halfW,this.halfH),u=-.17*s*n*(.55+.45*h);this.addModeImpulse(l,u);const p=Math.hypot(t,e)||1,d=-.26*Math.min(this.halfW,this.halfH)*s*a.centroidOmega*.35;this.vcx+=t/p*d,this.vcy+=e/p*d}this.settled=!1}setPointer(t,e,i){if(!Number.isFinite(t)||!Number.isFinite(e))return;const s=this.pointerX,a=this.pointerY;if(this.pointerActive&&!this.reducedMotion){const n=t-s,h=e-a,l=Math.hypot(n,h);let u;i!==void 0&&Number.isFinite(i)&&this.lastPtrTsMs!==null?u=(i-this.lastPtrTsMs)/1e3:u=this.simTime-this.lastPtrSimTime;const p=u>1e-4?y(u,1/240,.08):1/60,b=y(n/p,-3400,3400),d=y(h/p,-3400,3400),f=1-Math.exp(-p/.028);this.ptrVx=y(this.ptrVx+(b-this.ptrVx)*f,-3200,3200),this.ptrVy=y(this.ptrVy+(d-this.ptrVy)*f,-3200,3200);const r=Math.hypot(b,d),x=Math.hypot(this.ptrVx,this.ptrVy),m=Math.max(r*.85,x);if(this.peakSwipeSpeed=Math.max(this.peakSwipeSpeed,m),l>.5){const S=Math.min(this.halfW,this.halfH),w=ft[this.material];let R=Number.POSITIVE_INFINITY,k=1;for(let z=1;z<=4;z++){const W=z*.25,M=s+n*W,B=a+h*W,L=lt(M,B,this.halfW,this.halfH,this.radius);L<R&&(R=L,k=W)}const G=lt(t,e,this.halfW,this.halfH,this.radius);if(R<S*.9){const z=s+n*k,W=a+h*k,M=y(l/Math.max(S,12),0,1.3)*.028*w.omega0*this.stiffness*this.pull,B=Et(z,W,this.halfW,this.halfH),L=this.cursorMode==="repel"?-1:1;this.va[0]+=L*M*Math.cos(2*B),this.vb[0]+=L*M*Math.sin(2*B),this.va[1]+=L*M*.65*Math.cos(3*B),this.vb[1]+=L*M*.65*Math.sin(3*B)}const A=this.pinchSpeedThreshold*w.splatterSpeedMul,O=R<=S*.42&&G>R+2&&G>-S*.15;if(this.cursorMode==="attract"&&this.pinchOff&&this.splatter&&this.pull>.05&&O&&m>=A&&this.drawnVolume<Gt&&this.splatterCooldown<=0){const z=y(k+.22,.25,1),W=s+n*z,M=a+h*z;this.emitRimSplatter(W,M,b,d,m),this.tetherState="pinched",this.drawnVolume=0,this.stretch=0}}}this.pointerX=t,this.pointerY=e,this.pointerActive=!0,this.lastPtrSimTime=this.simTime,i!==void 0&&Number.isFinite(i)&&(this.lastPtrTsMs=i),(!this.settled||this.isPointerWithinReach(t,e))&&(this.settled=!1)}isPointerWithinReach(t,e){const i=ft[this.material],s=Math.max(8,Math.min(this.halfW,this.halfH)),a=Math.min(s*i.pinchThreshold,Math.max(16,this.bleed-6)),n=this.cursorMode==="repel"?s*1.2:a*1.18;return lt(t,e,this.halfW,this.halfH,this.radius)<n}setExternalBeadPortal(t){this.externalBeadPortal=t,t&&this.localDrops.length>0&&(this.localDrops.length=0)}leavePointer(){this.pointerActive&&this.tetherState==="attached"&&this.stretch>.18&&!this.reducedMotion&&this.injectSnapRecoil(this.pointerX,this.pointerY,this.stretch*.72,!1,0),this.pointerActive=!1,this.lastPtrTsMs=null,this.tetherState="idle",this.stretch=0,this.drawnVolume=0,this.settled=!1}consumePinchOff(){const t=this.lastPinchEvent;return this.lastPinchEvent=null,t}consumeDropletSpawns(){if(this.pendingSpawns.length===0)return[];const t=this.pendingSpawns.slice();return this.pendingSpawns.length=0,t}step(t){const e=y(Number.isFinite(t)?t:0,0,.05);if(e<=0)return;if(this.reducedMotion){this.resetStill();return}this.simTime+=e,this.splatterCooldown>0&&(this.splatterCooldown=Math.max(0,this.splatterCooldown-e));const i=ft[this.material],s=Math.max(8,Math.min(this.halfW,this.halfH)),a=i.omega0*this.stiffness,n=i.zeta*this.damping,h=Math.hypot(this.ptrVx,this.ptrVy),l=Math.min(s*i.pinchThreshold,Math.max(16,this.bleed-6)),u=this.pointerActive?lt(this.pointerX,this.pointerY,this.halfW,this.halfH,this.radius):Number.POSITIVE_INFINITY,p=this.pointerActive&&u<l*1.15?1:0,b=1-Math.exp(-e*12);this.hoverWeight+=(p-this.hoverWeight)*b;let d=this.satX,f=this.satY,r=0,x=0,m=0,S=0,w=0;if(this.pointerActive&&this.pull>.001)if(this.cursorMode==="attract"){const T=l*.42;if(this.tetherState==="pinched"&&u<=T&&(this.tetherState="idle"),this.tetherState!=="pinched"){if(u<=l)this.tetherState="attached";else if(this.tetherState==="attached")if(this.pinchOff){if(this.drawnVolume>=Gt&&h<=this.pinchSpeedThreshold*1.35)this.injectSnapRecoil(this.pointerX,this.pointerY,.72+.35*this.drawnVolume,!0,this.drawnVolume),this.tetherState="pinched";else{const D=Math.max(h,this.peakSwipeSpeed),U=this.pinchSpeedThreshold*i.splatterSpeedMul;this.splatter&&D>=U&&this.splatterCooldown<=0?this.emitRimSplatter(this.pointerX,this.pointerY,this.ptrVx,this.ptrVy,D):this.injectSnapRecoil(this.pointerX,this.pointerY,.42,!1,0),this.tetherState="idle"}this.drawnVolume=0,this.stretch=0}else this.tetherState="idle",this.drawnVolume=0,this.stretch=0}if(this.tetherState==="attached"){const P=Math.max(0,u)/Math.max(1,l);this.stretch=y(P,0,1);const D=1/(1+Math.pow(h/Math.max(120,this.pinchSpeedThreshold*.85),2.4));if(u>-s*.55){const nt=i.fillRate*D*(.48+.52*this.stretch);this.drawnVolume=y(this.drawnVolume+e*nt,0,1)}else this.drawnVolume*=Math.exp(-e*4);const U=s*i.satelliteSize*y(.65+.35*this.pull,.3,1.35),Z=St(-s*.65,s*.15,u),ht=this.pinchOff?.54+.46*Math.sqrt(this.drawnVolume):1;let at=this.pointerX,st=this.pointerY,Y=Math.max(0,u);if(u>0){const{nx:nt,ny:vt,edgeX:xt,edgeY:ct}=this.closestBoundary(this.pointerX,this.pointerY,u);if(this.pinchOff){const ut=Math.min(l*.86,Math.max(10,this.bleed-12));Y=Math.min(u,ut)}else{const ut=Math.min(s*.72*y(this.pull,.25,1.5),Math.max(8,this.bleed-14));Y=ut*(1-Math.exp(-u/Math.max(10,ut)))}at=xt+nt*Y,st=ct+vt*Y}if(d=at,f=st,this.pinchOff){r=U*ht*(.58+.42*Z)*(1-.16*St(.75,1,this.stretch));const nt=4.6*(1-.86*St(.6,1,this.stretch)),vt=Math.max(0,Y-r+nt)*3.05,xt=s*i.pullRadius*y(this.pull,.2,1.6)*Z*(1-.35*St(.68,1,this.stretch));x=Math.max(xt,vt)}else{r=U*(.6+.4*Z);const nt=Math.max(0,Y-r+5.5)*3.15;x=Math.max(s*i.pullRadius*y(this.pull,.2,1.6)*Z,nt)}const yt=i.pullStrength*this.pull*.22*(1-.35*this.stretch),et=Math.hypot(this.pointerX,this.pointerY)||1,rt=Math.min(s*.34,et*yt);m=this.pointerX/et*rt,S=this.pointerY/et*rt;const pt=Et(this.pointerX,this.pointerY,this.halfW,this.halfH),mt=.055*this.stretch*this.pull*a*a*e;this.va[0]+=mt*Math.cos(2*pt),this.vb[0]+=mt*Math.sin(2*pt),this.va[1]+=mt*.5*Math.cos(3*pt),this.vb[1]+=mt*.5*Math.sin(3*pt)}else this.stretch=0,this.drawnVolume*=Math.exp(-e*9),this.drawnVolume<1e-4&&(this.drawnVolume=0),d=0,f=0}else{const T=s*1.15;if(u<T){const P=1-St(-s*.35,T,u);if(P>.002){w=P*y(this.pull,0,1.8),d=this.pointerX,f=this.pointerY,r=s*(.48+.26*i.repelStrength)*y(.7+.3*this.pull,.3,1.5)*St(0,.14,P),x=-Math.max(.15,s*.42*P*y(this.pull,.2,1.6));const D=Math.hypot(this.pointerX,this.pointerY)||1,U=Math.min(s*.26,s*.28*P*i.repelStrength*this.pull);m=-(this.pointerX/D)*U,S=-(this.pointerY/D)*U}}this.stretch=0,this.drawnVolume=0}else this.stretch=0,this.drawnVolume*=Math.exp(-e*9),this.drawnVolume<1e-4&&(this.drawnVolume=0),this.cursorMode==="attract"&&(d=0,f=0);const R=this.tetherState==="pinched"?1-Math.exp(-e*42):1-Math.exp(-e*24);r>.01&&this.satRadius<=.01?(this.satX=d,this.satY=f):(this.satX+=(d-this.satX)*R,this.satY+=(f-this.satY)*R),this.satRadius+=(r-this.satRadius)*R,this.satBlendK+=(x-this.satBlendK)*R,this.repelWeight+=(w-this.repelWeight)*R;let k=0,G=0;for(let T=0;T<4;T++){const P=xe[T],D=bi(P,a),U=Si(P,a,n,i.modeDecayPow),[Z,ht]=It(this.a[T],this.va[T],D,U,e),[at,st]=It(this.b[T],this.vb[T],D,U,e),Y=i.maxAmp/(1+.28*T);this.a[T]=y(Z,-Y,Y),this.b[T]=y(at,-Y,Y),this.va[T]=y(ht,-Y*D*2.4,Y*D*2.4),this.vb[T]=y(st,-Y*D*2.4,Y*D*2.4);const yt=this.a[T]*this.a[T]+this.b[T]*this.b[T],et=(this.va[T]*this.va[T]+this.vb[T]*this.vb[T])/Math.max(1,D*D);G+=yt,k+=yt+et}const A=i.centroidOmega*Math.sqrt(this.stiffness),O=i.centroidZeta*this.damping*A,[z,W]=It(this.cx-m,this.vcx,A,O,e),[M,B]=It(this.cy-S,this.vcy,A,O,e),L=Math.min(s*.45,Math.max(4,this.bleed*.3));this.cx=y(m+z,-L,L),this.cy=y(S+M,-L,L),this.vcx=W,this.vcy=B;let j=0;for(let T=this.localDrops.length-1;T>=0;T--){const P=this.localDrops[T];if(!He(P,e,this.gravityX,this.gravityY,this.pointerActive,this.pointerX,this.pointerY,this.pull,i.zeta)){this.localDrops.splice(T,1);continue}j+=P.mass}this.massDeficit>0&&(this.massDeficit*=Math.exp(-e*4.8),this.massDeficit<1e-4&&(this.massDeficit=0));const K=Math.exp(-e*14);this.ptrVx*=K,this.ptrVy*=K,this.peakSwipeSpeed*=Math.exp(-e*18);const X=-.25*s*G,Q=.11*s*this.repelWeight*i.repelStrength,J=-s*.52*this.massDeficit;this.areaOffset=X+Q+J;const tt=(this.cx*this.cx+this.cy*this.cy)/(s*s)+(this.vcx*this.vcx+this.vcy*this.vcy)/Math.max(1,s*s*A*A),C=Math.abs(this.satRadius-r)/s+Math.abs(this.satBlendK-x)/s+Math.abs(this.hoverWeight-p),V=k+tt+C+j+this.massDeficit;V<ye&&!this.pointerActive&&this.satRadius<.05&&this.localDrops.length===0&&this.massDeficit===0?this.resetStill():this.settled=V<ye&&Math.abs(this.hoverWeight-p)<.001&&this.localDrops.length===0&&this.massDeficit===0}closestBoundary(t,e,i){const a=lt(t+.5,e,this.halfW,this.halfH,this.radius)-lt(t-.5,e,this.halfW,this.halfH,this.radius),n=lt(t,e+.5,this.halfW,this.halfH,this.radius)-lt(t,e-.5,this.halfW,this.halfH,this.radius),h=Math.hypot(a,n)||1,l=a/h,u=n/h;return{nx:l,ny:u,edgeX:t-l*i,edgeY:e-u*i}}nextRand(){let t=this.rngState|0;return t^=t<<13,t^=t>>>17,t^=t<<5,this.rngState=t,(t>>>0)/4294967296}recordDroplet(t){if(this.pendingSpawns.push(t),!this.externalBeadPortal){if(this.localDrops.length>=3){const e=this.localDrops.findIndex(i=>i.kind!=="bead");this.localDrops.splice(e>=0?e:0,1)}this.localDrops.push({kind:t.kind,x:t.x,y:t.y,vx:t.vx,vy:t.vy,aeroVx:t.vx,aeroVy:t.vy,baseRadius:t.radius,mass:1,lifetime:t.lifetime,magneticScale:t.magneticScale,dragScale:t.dragScale})}}emitRimSplatter(t,e,i,s,a){const n=ft[this.material],h=n.omega0*this.stiffness,l=Math.max(8,Math.min(this.halfW,this.halfH)),u=Et(t,e,this.halfW,this.halfH),p=lt(t,e,this.halfW,this.halfH,this.radius),{nx:b,ny:d,edgeX:f,edgeY:r}=this.closestBoundary(t,e,p);this.splatterCooldown=ki,this.satBlendK=0,this.satRadius=0;const x=Math.hypot(i,s)||1,m=i/x,S=s/x,w=m*.78+b*.36,R=S*.78+d*.36,k=Math.hypot(w,R)||1,G=w/k,A=R/k,O=-A,z=G,W=this.pinchSpeedThreshold*n.splatterSpeedMul,M=y((a-W)/Math.max(220,this.pinchSpeedThreshold),0,2.2);if(n.splatterGain<=.01||n.splatterMax<=0){this.addModeImpulse(u,-.26*n.recoilGain*h*(.75+.35*M));const K=.24*l*n.centroidOmega*.35;this.vcx+=G*K,this.vcy+=A*K,this.settled=!1;return}this.addModeImpulse(u,-.18*n.recoilGain*h*(.65+.3*M));const B=Math.round((1.6+M*2.6)*n.splatterGain),L=y(B,1,n.splatterMax),j=y(a*.42,240,1150);for(let K=0;K<L;K++){const X=this.nextRand(),Q=this.nextRand(),J=this.nextRand(),tt=(L>1?K/(L-1)-.5:0)*.62+(X-.5)*.24,C=Math.cos(tt),V=Math.sin(tt),T=G*C-A*V,P=G*V+A*C,D=y(2.1+Q*2.2*(this.material==="honey"?1.15:1),1.9,4.8),U=.72+(1-(D-1.9)/3)*.52+J*.22,Z=j*U,ht=(X-.5)*Math.min(12,l*.45),at=f+b*(D+2.5)+O*ht,st=r+d*(D+2.5)+z*ht;this.recordDroplet({kind:"splatter",x:at,y:st,vx:T*Z,vy:P*Z,radius:D,lifetime:.68+J*.48,magneticScale:.22,dragScale:y(7.2/D,1.1,3)}),this.splatterCount++}this.massDeficit=y(this.massDeficit+L*.011,0,.16),this.settled=!1}injectSnapRecoil(t,e,i,s,a=1){const n=ft[this.material],h=n.omega0*this.stiffness,l=Et(t,e,this.halfW,this.halfH),u=n.recoilGain*y(i,.2,1.5)*y(.6+.4*this.pull,.3,1.6);this.addModeImpulse(l,-.24*u*h);const p=Math.hypot(t,e)||1,b=Math.min(this.halfW,this.halfH),d=-.45*b*u*n.centroidOmega*.45;if(this.vcx+=t/p*d,this.vcy+=e/p*d,this.satBlendK=0,this.satRadius=0,s){const f=this.satX||t*.85,r=this.satY||e*.85,x=t/p*b*1.9+this.ptrVx*.38,m=e/p*b*1.9+this.ptrVy*.38,S=Math.sqrt(y(a,Gt,1)),w=Math.max(4.5,b*n.satelliteSize*.86*S);this.recordDroplet({kind:"bead",x:f,y:r,vx:x,vy:m,radius:w,lifetime:Di,magneticScale:1,dragScale:1});const R=lt(f,r,this.halfW,this.halfH,this.radius),{nx:k,ny:G,edgeX:A,edgeY:O}=this.closestBoundary(f,r,Math.max(0,R)),z=f-A,W=r-O;if(Math.hypot(z,W)>4){const L=-G,j=k,K=a>=.58?2:1;for(let X=0;X<K;X++){const Q=K===2?X===0?.36:.64:.48,J=(this.nextRand()-.5)*3,tt=y(w*(X===0?.34:.25),2,3.8);this.recordDroplet({kind:"satellite",x:A+z*Q+L*J,y:O+W*Q+j*J,vx:x*(.28+.14*Q)+L*J*18,vy:m*(.28+.14*Q)+j*J*18,radius:tt,lifetime:1.05+.25*X,magneticScale:.45,dragScale:y(7.2/tt,1.3,2.8)})}}const B=w*w/Math.max(120,this.halfW*this.halfH);this.massDeficit=y(this.massDeficit+B*1.15,0,.16),this.pinchCount++,this.lastPinchEvent={angle:l,count:this.pinchCount,x:f,y:r,vx:x,vy:m,radius:w}}this.settled=!1}addModeImpulse(t,e){for(let i=0;i<4;i++){const s=xe[i],a=Bi[i];this.va[i]+=e*a*Math.cos(s*t),this.vb[i]+=e*a*Math.sin(s*t)}}readRenderState(){const t=this.renderSnapBuf;for(let n=0;n<4;n++)t.modesA[n]=this.a[n],t.modesB[n]=this.b[n];t.centroidX=this.cx,t.centroidY=this.cy,t.areaOffset=this.areaOffset,this.renderSatBuf[0].x=this.satX,this.renderSatBuf[0].y=this.satY,this.renderSatBuf[0].radius=this.satRadius,this.renderSatBuf[0].blendK=this.satBlendK,this.renderSatVelBuf[0].x=0,this.renderSatVelBuf[0].y=0;for(let n=0;n<3;n++){const h=this.localDrops[n],l=this.renderSatBuf[n+1],u=this.renderSatVelBuf[n+1];l.x=h?.x??0,l.y=h?.y??0,l.radius=h?Jt(h.baseRadius,h.mass):0,l.blendK=0,u.x=h?.aeroVx??0,u.y=h?.aeroVy??0}const e=this.reducedMotion?0:y(this.cx*.28,-_t,_t),i=this.reducedMotion?0:y(-this.cy*.28,-_t,_t),s=this.reducedMotion?0:y(this.a[0]*.14,-ge,ge);this.renderLabelBuf.tx=Math.abs(e)<.02?0:e,this.renderLabelBuf.ty=Math.abs(i)<.02?0:i,this.renderLabelBuf.sx=Math.abs(s)<5e-4?1:1+s,this.renderLabelBuf.sy=Math.abs(s)<5e-4?1:1-s;const a=this.localDrops[0];return t.stretch=this.stretch,t.drawnVolume=this.drawnVolume,t.massDeficit=this.massDeficit,t.hoverWeight=this.hoverWeight,t.pointerX=this.pointerX,t.pointerY=this.pointerY,t.pinchCount=this.pinchCount,t.splatterCount=this.splatterCount,t.beadMass=a?.mass??0,t.beadVelX=a?.aeroVx??0,t.beadVelY=a?.aeroVy??0,t.settled=this.settled,t}snapshot(){const t=this.readRenderState();return{modesA:[t.modesA[0],t.modesA[1],t.modesA[2],t.modesA[3]],modesB:[t.modesB[0],t.modesB[1],t.modesB[2],t.modesB[3]],centroidX:t.centroidX,centroidY:t.centroidY,areaOffset:t.areaOffset,satellites:[{...t.satellites[0]},{...t.satellites[1]},{...t.satellites[2]},{...t.satellites[3]}],satelliteVelocities:[{...t.satelliteVelocities[0]},{...t.satelliteVelocities[1]},{...t.satelliteVelocities[2]},{...t.satelliteVelocities[3]}],label:{...t.label},stretch:t.stretch,drawnVolume:t.drawnVolume,massDeficit:t.massDeficit,hoverWeight:t.hoverWeight,pointerX:t.pointerX,pointerY:t.pointerY,pinchCount:t.pinchCount,splatterCount:t.splatterCount,beadMass:t.beadMass,beadVelX:t.beadVelX,beadVelY:t.beadVelY,settled:t.settled}}getGeometry(){return this.geomBuf.halfW=this.halfW,this.geomBuf.halfH=this.halfH,this.geomBuf.radius=this.radius,this.geomBuf}getPinchCount(){return this.pinchCount}get hasActiveBead(){return this.localDrops.length>0}get isSettled(){return this.settled}}const Ct=24,Ne=`
// Exact 2D uneven capsule SDF (r1 at origin, r2 at (0, h), |grad| == 1 everywhere).
float sdUnevenCapsule (vec2 p, float r1, float r2, float h) {
	p.x = abs(p.x);
	float b = (r1 - r2) / max(h, 1e-4);
	float a = sqrt(max(1.0 - b * b, 0.0));
	float k = dot(p, vec2(-b, a));
	if (k < 0.0) return length(p) - r1;
	if (k > a * h) return length(p - vec2(0.0, h)) - r2;
	return dot(p, vec2(a, b)) - r1;
}

// Velocity-aligned aerodynamic teardrop SDF: blunted nose leading into +vel, tapered wake tail along -vel.
// Relaxes smoothly to an exact circle as speed -> 0; ramp tuned (~0.7x default terminal speed).
float sdDroplet (vec2 q, float r, vec2 vel) {
	float speed = length(vel);
	float s = smoothstep(24.0, 760.0, speed);
	if (s <= 0.005) return length(q) - r;
	vec2 dir = vel / max(speed, 1e-4);
	// Local +y points along the trailing wake (-dir); local x is perpendicular.
	vec2 localP = vec2(dot(q, vec2(-dir.y, dir.x)), dot(q, -dir));
	float rFront = r * (1.0 - 0.14 * s);
	float rTail = r * mix(1.0, 0.22, s);
	float h = max(r * 1.62 * s, (rFront - rTail) * 1.25);
	// Shift so center of mass sits cleanly between nose and wake.
	localP.y += h * 0.32;
	return sdUnevenCapsule(localP, rFront, rTail, h);
}
`,Ve=`
// Procedural HDR studio reflection environment for liquid mercury & specular glass.
vec3 sampleStudioEnv (vec3 R, float tone, vec2 ptrBias) {
	float y = clamp(R.y, -1.0, 1.0);
	float x = R.x;

	// Clean studio dome: cool skylight overhead, crisp contrast horizon, warm bounced floor.
	vec3 skyTop = mix(vec3(0.97, 0.985, 1.02), vec3(0.78, 0.85, 0.96), tone);
	vec3 skyMid = mix(vec3(0.74, 0.78, 0.84), vec3(0.26, 0.30, 0.38), tone);
	vec3 horizonDark = mix(vec3(0.11, 0.13, 0.17), vec3(0.04, 0.05, 0.08), tone);
	vec3 floorBounce = mix(vec3(0.86, 0.83, 0.78), vec3(0.32, 0.35, 0.42), tone);

	vec3 env = y > 0.0
		? mix(skyMid, skyTop, pow(y, 0.65))
		: mix(skyMid * 0.56, floorBounce, pow(-y, 0.75));

	// Razor-crisp dark studio horizon band that gives liquid mercury its unmistakable chrome ribbon.
	float horizonBand = exp(-pow((y + 0.06) / 0.17, 2.0));
	env = mix(env, horizonDark, horizonBand * 0.86);

	// Overhead elongated softbox strip + secondary rim softbox + pinpoint skylight key.
	float box1 = smoothstep(0.16, 0.62, y) * exp(-pow((x + 0.26 - ptrBias.x * 0.22) * 1.45, 2.0));
	float box2 = smoothstep(-0.55, -0.18, y) * exp(-pow((x - 0.52) * 2.1, 2.0));
	vec3 keyDir = normalize(vec3(-0.34 + ptrBias.x * 0.28, 0.68 + ptrBias.y * 0.18, 0.65));
	float keySpec = pow(max(dot(R, keyDir), 0.0), 22.0);

	env += vec3(1.06, 1.05, 1.03) * (box1 * 0.62 + keySpec * 0.85);
	env += vec3(0.82, 0.90, 1.02) * (box2 * 0.28);

	return env;
}

// Porter-Duff source-over for premultiplied RGBA colors.
vec4 overPremul (vec4 src, vec4 dst) {
	return src + dst * (1.0 - src.a);
}
`;function qe(o){const t=o.imprintText?`
		vec3 Nsurf = N;
		float cavity = 0.0;
		float lip = 0.0;

		if (uHasTextTex > 0.5) {
			// Anchor imprinted text to the moving centroid + subtle Rayleigh-Lamb wave shimmer.
			vec2 pb = p - uCentroid;
			vec2 waveTilt = vec2(uModesA.x * 0.8 + uModesB.y * 0.6, uModesB.x * 0.8 - uModesA.y * 0.6) * 2.4;
			vec2 textUv = (pb - waveTilt * 0.35) / max(2.0 * uBodyHalf, vec2(4.0)) + 0.5;

			if (textUv.x > 0.01 && textUv.x < 0.99 && textUv.y > 0.01 && textUv.y < 0.99) {
				// Flip v because texImage2D uploads 2D canvas top-to-bottom without mutating UNPACK_FLIP_Y.
				vec2 suv = vec2(textUv.x, 1.0 - textUv.y);
				vec2 texel = 1.0 / max(uTextTexSize, vec2(16.0));
				vec3 c0 = texture(uTextTex, suv).rgb;
				vec3 cR = texture(uTextTex, suv + vec2(texel.x * 1.4, 0.0)).rgb;
				vec3 cL = texture(uTextTex, suv - vec2(texel.x * 1.4, 0.0)).rgb;
				vec3 cU = texture(uTextTex, suv - vec2(0.0, texel.y * 1.4)).rgb;
				vec3 cD = texture(uTextTex, suv + vec2(0.0, texel.y * 1.4)).rgb;

				float hR = -cR.r + 0.34 * max(cR.b - cR.r, 0.0);
				float hL = -cL.r + 0.34 * max(cL.b - cL.r, 0.0);
				float hU = -cU.r + 0.34 * max(cU.b - cU.r, 0.0);
				float hD = -cD.r + 0.34 * max(cD.b - cD.r, 0.0);

				vec2 gradH = vec2(hR - hL, hU - hD);
				Nsurf = normalize(N + vec3(-gradH * 2.6, 0.0));
				cavity = c0.g;
				lip = clamp((c0.b - c0.r) * 2.2, 0.0, 1.0);
			}
		}

		vec3 Rsurf = reflect(-V, Nsurf);
		vec3 chrome = sampleStudioEnv(Rsurf, uTone * 0.55, ptrBias);
		vec3 metalTint = mix(vec3(0.95, 0.97, 1.0), mix(vec3(0.95, 0.97, 1.0), uAccent, 0.16), 0.35);

		float surfKeySpec = pow(max(dot(Nsurf, Hkey), 0.0), 34.0);
		float surfFillSpec = pow(max(dot(Nsurf, Hfill), 0.0), 14.0);
		float graze = pow(1.0 - max(N.z, 0.0), 2.4);
		vec3 darkEdge = vec3(0.09, 0.10, 0.13);
		float rimGlint = pow(rimBand, 2.6) * smoothstep(0.0, 0.9, dot(gDir, vec2(-0.38, 0.88)));

		bodyColor = chrome * metalTint;
		if (cavity > 0.001) {
			vec3 recessMetal = bodyColor * 0.36 + vec3(0.06, 0.075, 0.10);
			bodyColor = mix(bodyColor, recessMetal, cavity * 0.78);
		}
		bodyColor += vec3(1.0, 0.99, 0.98) * (lip * 0.24 * (0.4 + 0.6 * max(Nsurf.y, 0.0)));
		bodyColor = mix(bodyColor, darkEdge, graze * 0.46 * (1.0 - rimGlint));
		bodyColor += vec3(1.0) * (surfKeySpec * 0.92 + rimGlint * 0.72 + surfFillSpec * 0.24);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyColor = mix(bodyColor, bodyColor * bodyColor * (3.0 - 2.0 * bodyColor), 0.24);
		bodyAlpha = 1.0;
	`:`
		vec3 chrome = sampleStudioEnv(R, uTone * 0.55, ptrBias);
		vec3 metalTint = mix(vec3(0.95, 0.97, 1.0), mix(vec3(0.95, 0.97, 1.0), uAccent, 0.16), 0.35);
		float graze = pow(1.0 - max(N.z, 0.0), 2.4);
		vec3 darkEdge = vec3(0.09, 0.10, 0.13);
		float rimGlint = pow(rimBand, 2.6) * smoothstep(0.0, 0.9, dot(gDir, vec2(-0.38, 0.88)));

		bodyColor = chrome * metalTint;
		bodyColor = mix(bodyColor, darkEdge, graze * 0.46 * (1.0 - rimGlint));
		bodyColor += vec3(1.0) * (keySpec * 0.92 + rimGlint * 0.72 + fillSpec * 0.24);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyColor = mix(bodyColor, bodyColor * bodyColor * (3.0 - 2.0 * bodyColor), 0.24);
		bodyAlpha = 1.0;
	`;return`
	vec3 bodyColor = vec3(1.0);
	float bodyAlpha = 1.0;

	if (uLook == 0) {
		// 0: OPTICAL LIQUID GLASS
		vec3 envRefl = sampleStudioEnv(R, uTone, ptrBias);
		float dispAxis = dot(gDir, normalize(vec2(0.75, 0.66)));
		vec3 chroma = vec3(
			smoothstep(-0.2, 0.85, dispAxis),
			0.35 * (1.0 - abs(dispAxis)),
			smoothstep(-0.2, 0.85, -dispAxis)
		) * pow(rimBand, 1.55) * 0.44;

		vec3 baseWash = mix(
			mix(vec3(0.99, 0.985, 0.975), uAccent, 0.14),
			mix(vec3(0.18, 0.22, 0.30), uAccent, 0.22),
			uTone
		);
		float caustic = pow(rimBand, 1.4) * smoothstep(-0.2, 0.85, dot(gDir, vec2(0.45, -0.82))) * 0.55;
		float topLip = pow(rimBand, 2.2) * smoothstep(-0.15, 0.88, dot(gDir, vec2(-0.42, 0.86)));
		float edgeHairline = smoothstep(${o.edgeHairlinePx}, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.28, 0.25, 0.22), vec3(0.88, 0.93, 1.0), uTone);

		bodyColor = baseWash * (0.62 + 0.38 * keyBroad)
			+ envRefl * (0.28 + 0.58 * fresnel)
			+ chroma
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.95 + topLip * 0.82 + caustic * 0.52 + fillSpec * 0.22);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * mix(0.28, 0.36, uTone));

		float centerAlpha = mix(${o.glassCenterAlphaLight}, ${o.glassCenterAlphaDark}, uTone);
		float rimAlpha = mix(0.84, 0.88, uTone);
		bodyAlpha = clamp(
			centerAlpha + (rimAlpha - centerAlpha) * pow(rimBand, 1.45) + keySpec * 0.52 + topLip * 0.42 + edgeHairline * 0.35,
			0.0,
			0.96
		);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
	} else if (uLook == 1) {
		// 1: LIQUID MERCURY
		${t}
	} else if (uLook == 2) {
		// 2: TRANSLUCENT GLOSSY GEL (Beer-Lambert depth absorption + subsurface caustic)
		vec3 gelBase = max(uAccent, vec3(0.06));
		vec3 absorb = (vec3(1.0) - gelBase) * 1.45 + vec3(0.18);
		vec3 transmitted = exp(-absorb * (0.45 + 1.15 * domeThick));
		vec3 interior = mix(gelBase * 1.18, gelBase * 0.52 + transmitted * 0.55, domeThick);

		float sssCaustic = pow(rimBand, 1.15) * smoothstep(-0.3, 0.9, dot(gDir, vec2(0.42, -0.84)));
		vec3 causticCol = mix(gelBase, vec3(1.0), 0.55);
		vec3 envRefl = sampleStudioEnv(R, uTone, ptrBias);
		float topLip = pow(rimBand, 2.3) * smoothstep(-0.1, 0.9, dot(gDir, vec2(-0.4, 0.88)));

		bodyColor = interior * (0.86 + 0.22 * keyBroad)
			+ causticCol * sssCaustic * 0.62
			+ envRefl * fresnel * 0.55
			+ vec3(1.0) * (keySpec * 0.92 + topLip * 0.65 + fillSpec * 0.18);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyAlpha = clamp(0.76 + 0.16 * domeThick + keySpec * 0.12 + fresnel * 0.1, 0.0, 0.96);
	} else {
		// 3: LIVE NAVIER-STOKES FLUID CORE INSIDE DEFORMING METABALL
		vec2 refractedUv = ${o.fluidUvExpr};
		vec3 fluidRgb;
		if (uHasFluidTex > 0.5) {
			vec4 texSample = texture(uFluidTex, vec2(refractedUv.x, 1.0 - refractedUv.y));
			vec3 glassBack = mix(
				mix(vec3(0.95, 0.93, 0.90), uAccent, 0.18),
				mix(vec3(0.09, 0.11, 0.16), uAccent, 0.22),
				uTone
			);
			fluidRgb = mix(glassBack, texSample.rgb, clamp(texSample.a, 0.0, 1.0));
		} else {
			float swirl = 0.5 + 0.5 * sin(refractedUv.x * 7.0 + uTime * 0.9 + sin(refractedUv.y * 5.0 - uTime * 0.6));
			fluidRgb = mix(uAccent * 0.55 + vec3(0.15), uAccent * 1.15 + vec3(0.18, 0.24, 0.3), swirl);
		}

		vec3 envRefl = sampleStudioEnv(R, uTone, ptrBias);
		float topLip = pow(rimBand, 2.2) * smoothstep(-0.1, 0.9, dot(gDir, vec2(-0.4, 0.88)));
		float edgeHairline = smoothstep(${o.edgeHairlinePx}, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.24, 0.22, 0.20), vec3(0.88, 0.94, 1.0), uTone);

		bodyColor = mix(fluidRgb, envRefl, fresnel * 0.42)
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.82 + topLip * 0.72 + fillSpec * 0.20);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * 0.28);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyAlpha = clamp(0.84 + 0.14 * rimBand + keySpec * 0.12, 0.0, 0.98);
	}
`}const zi=`#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main () {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,Ii=`#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uCanvasSize;       // full canvas size in CSS px
uniform vec2 uBodyCenter;       // button rest center in CSS px (y UP)
uniform vec2 uBodyHalf;         // button half extents (halfW, halfH) in CSS px
uniform float uBodyRadius;      // corner radius in CSS px
uniform float uMinorR;          // min(halfW, halfH) in CSS px
uniform float uDpr;             // devicePixelRatio
uniform int uShape;             // 0=pill, 1=circle, 2=squircle, 3=rounded
uniform int uLook;              // 0=glass, 1=mercury, 2=gel, 3=fluid
uniform float uTone;            // 0.0=light page, 1.0=dark page
uniform float uFocus;           // 0.0 or 1.0 (focus-visible ring)

// Rayleigh-Lamb capillary harmonic state (m = 2, 3, 4, 5)
uniform vec4 uModesA;           // cos(m*theta) amplitudes
uniform vec4 uModesB;           // sin(m*theta) amplitudes
uniform vec2 uCentroid;         // centroid offset in CSS px (y UP)
uniform float uAreaOffset;      // area-conservation radial correction in CSS px

// Bounded smooth-min / smooth-max satellite list (0: cursor tether/repel; 1-3: local droplets / future group bridges)
uniform vec4 uSatellites[4];    // (x, y, radius, blendK) relative to uBodyCenter
uniform vec2 uSatVel[4];        // aerodynamic velocity (CSS px/s, y UP) for teardrop deformation

// Appearance & lighting
uniform vec3 uAccent;           // linear/sRGB tint (0-1)
uniform vec2 uPointer;          // pointer relative to uBodyCenter (CSS px, y UP)
uniform float uHover;           // 0-1 smoothed hover weight
uniform float uTime;            // seconds (used for subtle fluid sheen fallback)

// Optional live Navier-Stokes fluid source texture (look == 3)
uniform sampler2D uFluidTex;
uniform float uHasFluidTex;

// Optional imprinted label relief map (look == 1 mercury: R=bevel depth, G=inner mask, B=capillary shoulder)
uniform sampler2D uTextTex;
uniform vec2 uTextTexSize;
uniform float uHasTextTex;

float sdRoundRect (vec2 p, vec2 b, float r) {
	r = min(r, min(b.x, b.y));
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

${Ne}

// Smooth cubic polynomial minimum (C2-continuous liquid bridge union).
float sminCubic (float a, float b, float k) {
	float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
	return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

// Smooth cubic polynomial maximum (C2-continuous repulsion dent).
float smaxCubic (float a, float b, float k) {
	return -sminCubic(-a, -b, k);
}

// Evaluate primary body SDF + trig-free Rayleigh-Lamb capillary modes + satellite field.
float evalField (vec2 p) {
	vec2 pb = p - uCentroid;
	float dBase;
	if (uShape == 1) {
		dBase = length(pb) - uMinorR;
	} else if (uShape == 2) {
		// Squircle: subtly fuller corner curvature via superellipse blend.
		float r = min(uBodyRadius, uMinorR);
		vec2 q = abs(pb) - uBodyHalf + r;
		vec2 qPos = max(q, 0.0);
		float superCorner = pow(pow(qPos.x, 3.0) + pow(qPos.y, 3.0), 1.0 / 3.0);
		dBase = superCorner + min(max(q.x, q.y), 0.0) - r;
	} else {
		dBase = sdRoundRect(pb, uBodyHalf, uBodyRadius);
	}

	// Aspect-normalized unit vector z = (cos theta, sin theta) -> exact complex powers z^2..z^5 (zero trig!).
	float aspect = uBodyHalf.y / max(uBodyHalf.x, 1.0);
	vec2 pNorm = vec2(pb.x * aspect, pb.y);
	float rNorm = length(pNorm);
	float radialFade = smoothstep(0.0, max(uMinorR * 0.32, 4.0), rNorm);

	vec2 z1 = rNorm > 1e-4 ? (pNorm / rNorm) : vec2(1.0, 0.0);
	vec2 z2 = vec2(z1.x * z1.x - z1.y * z1.y, 2.0 * z1.x * z1.y);
	vec2 z3 = vec2(z2.x * z1.x - z2.y * z1.y, z2.x * z1.y + z2.y * z1.x);
	vec2 z4 = vec2(z2.x * z2.x - z2.y * z2.y, 2.0 * z2.x * z2.y);
	vec2 z5 = vec2(z4.x * z1.x - z4.y * z1.y, z4.x * z1.y + z4.y * z1.x);

	float dr = radialFade * uMinorR * (
		uModesA.x * z2.x + uModesB.x * z2.y +
		uModesA.y * z3.x + uModesB.y * z3.y +
		uModesA.z * z4.x + uModesB.z * z4.y +
		uModesA.w * z5.x + uModesB.w * z5.y
	) + uAreaOffset;

	float d = dBase - dr;

	for (int i = 0; i < 4; i++) {
		vec4 sat = uSatellites[i];
		if (sat.z > 0.05) {
			float ds = sdDroplet(p - sat.xy, sat.z, uSatVel[i]);
			if (sat.w > 0.05) {
				d = sminCubic(d, ds, sat.w);
			} else if (sat.w < -0.001) {
				d = smaxCubic(d, -ds, -sat.w);
			} else if (i > 0) {
				// Slot 0 is cursor tether/repel only and must never render as a detached floating blob.
				d = min(d, ds);
			}
		}
	}

	return d;
}

${Ve}

void main () {
	vec2 fragCss = gl_FragCoord.xy / max(uDpr, 1.0);
	vec2 p = fragCss - uBodyCenter;

	float d = evalField(p);
	float aa = max(fwidth(d), 0.75 / max(uDpr, 1.0));
	float mask = smoothstep(aa, -aa, d);

	// Dynamic contact drop shadow: early-out outside shadow reach so outer bleed pixels do 1 SDF eval instead of 2.
	vec4 outPremul = vec4(0.0);
	float shadowSpread = mix(9.5, 12.0, uTone);
	if (d > -2.0 && d < shadowSpread * 2.4) {
		float dShadow = evalField(p - vec2(0.0, -3.2));
		float shadowA = exp(-max(dShadow, 0.0) / shadowSpread) * smoothstep(shadowSpread * 2.2, -1.5, dShadow);
		float shadowStrength = uLook == 1 ? mix(0.24, 0.44, uTone) : mix(0.14, 0.34, uTone);
		float sAlpha = shadowA * shadowStrength * (1.0 - mask);
		vec3 shadowCol = mix(vec3(0.12, 0.10, 0.08), vec3(0.0, 0.0, 0.02), uTone);
		outPremul = vec4(shadowCol * sAlpha, sAlpha);
	}

	// Keyboard focus-visible ring following the deforming SDF contour.
	if (uFocus > 0.5) {
		float ringDist = abs(d - 3.0) - 1.05;
		float ringA = smoothstep(aa, -aa, ringDist) * 0.92;
		vec3 ringCol = mix(vec3(0.14, 0.44, 0.95), vec3(0.46, 0.74, 1.0), uTone);
		outPremul = overPremul(vec4(ringCol * ringA, ringA), outPremul);
	}

	float minEdge = min(min(fragCss.x, uCanvasSize.x - fragCss.x), min(fragCss.y, uCanvasSize.y - fragCss.y));
	float edgeFeather = smoothstep(0.0, 10.0, minEdge);

	if (mask <= 0.001) {
		outColor = outPremul * edgeFeather;
		return;
	}

	// Forward-difference gradient reusing d (2 extra evalField calls instead of 4).
	float eps = 0.75;
	vec2 grad = vec2(
		evalField(p + vec2(eps, 0.0)) - d,
		evalField(p + vec2(0.0, eps)) - d
	) / eps;
	vec2 gDir = grad / sqrt(dot(grad, grad) + 0.14);

	float depth = max(-d, 0.0);
	float bezel = clamp(uMinorR * 0.64, 5.0, 24.0);
	float rimT = clamp(depth / bezel, 0.0, 1.0);
	float rimBand = 1.0 - rimT;

	float slope = pow(rimBand, 1.32) * 1.28 + 0.14 * (1.0 - smoothstep(0.0, uMinorR * 1.4, depth));
	vec3 N = normalize(vec3(gDir * slope, 1.0));
	vec3 V = vec3(0.0, 0.0, 1.0);
	vec3 R = reflect(-V, N);

	vec2 ptrBias = clamp(uPointer / max(max(uBodyHalf.x, uBodyHalf.y), 24.0), vec2(-1.2), vec2(1.2)) * uHover;
	vec3 keyL = normalize(vec3(-0.36 + ptrBias.x * 0.35, 0.68 + ptrBias.y * 0.25, 0.66));
	vec3 fillL = normalize(vec3(0.48, -0.66, 0.56));
	vec3 Hkey = normalize(keyL + V);
	vec3 Hfill = normalize(fillL + V);

	float fresnel = 0.04 + 0.96 * pow(1.0 - max(N.z, 0.0), 3.3);
	float keySpec = pow(max(dot(N, Hkey), 0.0), 34.0);
	float keyBroad = pow(max(dot(N, Hkey), 0.0), 7.0);
	float fillSpec = pow(max(dot(N, Hfill), 0.0), 14.0);
	float domeThick = sqrt(clamp(1.0 - pow(1.0 - clamp(depth / max(uMinorR, 1.0), 0.0, 1.0), 2.0), 0.0, 1.0));

	${qe({imprintText:!0,fluidUvExpr:"clamp((p - uCentroid) / (2.0 * max(uBodyHalf * 1.12, vec2(12.0))) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.01), vec2(0.99))",edgeHairlinePx:"2.4",glassCenterAlphaLight:"0.24",glassCenterAlphaDark:"0.30"})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`,Ue=`#version 300 es
layout(location = 0) in vec2 aPosition;

uniform vec2 uCanvasSize;
uniform vec4 uDropPosRad[${Ct}]; // (cx, cy, radius, halfSpan) in CSS px (y UP)
uniform vec2 uDropVel[${Ct}];    // smoothed aerodynamic velocity (CSS px/s, y UP)

out vec2 vLocalPos;
out float vRadius;
out vec2 vVel;
out vec2 vFragCss;

void main () {
	vec4 pr = uDropPosRad[gl_InstanceID];
	float r = pr.z;
	float halfSpan = pr.w;
	vec2 localCss = aPosition * halfSpan;
	vec2 fragCss = pr.xy + localCss;
	vec2 ndc = (fragCss / max(uCanvasSize, vec2(1.0))) * 2.0 - 1.0;

	vLocalPos = localCss;
	vRadius = r;
	vVel = uDropVel[gl_InstanceID];
	vFragCss = fragCss;
	gl_Position = vec4(ndc, 0.0, 1.0);
}
`,Ge=`#version 300 es
precision highp float;

in vec2 vLocalPos;
in float vRadius;
in vec2 vVel;
in vec2 vFragCss;
out vec4 outColor;

uniform vec2 uCanvasSize;
uniform float uDpr;
uniform int uLook;
uniform float uTone;
uniform vec3 uAccent;
uniform vec2 uPointer; // pointer in canvas CSS px (y UP)
uniform float uHover;
uniform float uTime;
uniform sampler2D uFluidTex;
uniform float uHasFluidTex;

${Ne}
${Ve}

void main () {
	if (vRadius <= 0.15) discard;
	vec2 q = vLocalPos;
	float r = vRadius;
	float d = sdDroplet(q, r, vVel);
	float aa = max(fwidth(d), 0.75 / max(uDpr, 1.0));
	float mask = smoothstep(aa, -aa, d);

	vec4 outPremul = vec4(0.0);
	float shadowSpread = mix(6.5, 9.0, uTone) * clamp(r / 7.5, 0.45, 1.25);
	if (d > -2.0 && d < shadowSpread * 2.3) {
		float dShadow = sdDroplet(q - vec2(0.0, -2.6), r, vVel);
		float shadowA = exp(-max(dShadow, 0.0) / max(shadowSpread, 1.5)) * smoothstep(shadowSpread * 2.1, -1.2, dShadow);
		float shadowStrength = uLook == 1 ? mix(0.22, 0.40, uTone) : mix(0.13, 0.30, uTone);
		float sAlpha = shadowA * shadowStrength * (1.0 - mask);
		vec3 shadowCol = mix(vec3(0.12, 0.10, 0.08), vec3(0.0, 0.0, 0.02), uTone);
		outPremul = vec4(shadowCol * sAlpha, sAlpha);
	}

	float minEdge = min(min(vFragCss.x, uCanvasSize.x - vFragCss.x), min(vFragCss.y, uCanvasSize.y - vFragCss.y));
	float edgeFeather = smoothstep(0.0, 6.0, minEdge);

	if (mask <= 0.001) {
		vec4 sOut = outPremul * edgeFeather;
		if (sOut.a <= 0.001) discard;
		outColor = sOut;
		return;
	}

	// Forward-difference gradient reusing d (2 extra sdDroplet calls instead of 4).
	float eps = clamp(r * 0.12, 0.35, 0.75);
	vec2 grad = vec2(
		sdDroplet(q + vec2(eps, 0.0), r, vVel) - d,
		sdDroplet(q + vec2(0.0, eps), r, vVel) - d
	) / eps;
	vec2 gDir = grad / sqrt(dot(grad, grad) + 0.14);

	float depth = max(-d, 0.0);
	float bezel = clamp(r * 0.85, 2.2, 16.0);
	float rimT = clamp(depth / bezel, 0.0, 1.0);
	float rimBand = 1.0 - rimT;

	float slope = pow(rimBand, 1.32) * 1.28 + 0.14 * (1.0 - smoothstep(0.0, max(r * 1.4, 2.0), depth));
	vec3 N = normalize(vec3(gDir * slope, 1.0));
	vec3 V = vec3(0.0, 0.0, 1.0);
	vec3 R = reflect(-V, N);

	vec2 ptrRel = uPointer - (vFragCss - q);
	vec2 ptrBias = clamp(ptrRel / 96.0, vec2(-1.0), vec2(1.0)) * uHover;
	vec3 keyL = normalize(vec3(-0.36 + ptrBias.x * 0.35, 0.68 + ptrBias.y * 0.25, 0.66));
	vec3 fillL = normalize(vec3(0.48, -0.66, 0.56));
	vec3 Hkey = normalize(keyL + V);
	vec3 Hfill = normalize(fillL + V);

	float fresnel = 0.04 + 0.96 * pow(1.0 - max(N.z, 0.0), 3.3);
	float keySpec = pow(max(dot(N, Hkey), 0.0), 34.0);
	float keyBroad = pow(max(dot(N, Hkey), 0.0), 7.0);
	float fillSpec = pow(max(dot(N, Hfill), 0.0), 14.0);
	float domeThick = sqrt(clamp(1.0 - pow(1.0 - clamp(depth / max(r, 1.0), 0.0, 1.0), 2.0), 0.0, 1.0));

	${qe({imprintText:!1,fluidUvExpr:"clamp(q / max(2.2 * r, 4.0) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.02), vec2(0.98))",edgeHairlinePx:"2.0",glassCenterAlphaLight:"0.28",glassCenterAlphaDark:"0.34"})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`,Oi=2,Wt=128,_i=1800;function be(o,t){return Math.min(t,Math.max(Wt,Math.ceil(o/Wt)*Wt))}class Hi{canvas=null;hostAdapter=null;host=null;programWrap=null;fluidTexture=null;unsubscribe=null;graceTimer=null;drops=[];pointerActive=!1;pointerX=0;pointerY=0;lastNow=0;elapsed=0;boxLeft=-9999;boxTop=-9999;boxW=0;boxH=0;dpr=1;viewW=1280;viewH=800;hidden=!0;resizeBound=!1;lost=!1;disposed=!1;dropPosRad=new Float32Array(Ct*4);dropVel=new Float32Array(Ct*2);get active(){return this.drops.length>0}setPointer(t,e){!Number.isFinite(t)||!Number.isFinite(e)||(this.pointerX=t,this.pointerY=e,this.pointerActive=!0)}leavePointer(){this.pointerActive=!1}spawn(t){if(this.disposed||typeof document>"u"||!document.body)return!1;this.clearGraceTimer();const e=Zt(t.gravity),i={x:t.x,y:t.y,vx:t.vx,vy:t.vy,aeroVx:t.vx,aeroVy:t.vy,baseRadius:t.radius,mass:1,lifetime:t.lifetime&&t.lifetime>.1?t.lifetime:Oi,magneticScale:t.magneticScale??1,dragScale:t.dragScale??1,look:t.look,material:t.material,tone:t.tone,accent:{...t.accent},gx:e.gx,gy:-e.gy,pull:t.pull,fluidSource:t.fluidSource};return this.drops.length>=Ct&&this.drops.shift(),this.drops.push(i),this.ensureMounted()?(this.hidden&&this.canvas&&(this.canvas.style.visibility="visible",this.hidden=!1),this.startLoop(),!0):(this.drops.length=0,!1)}updateDefaults(t,e){const i=Zt(t);for(const s of this.drops)s.gx=i.gx,s.gy=-i.gy,s.pull=e}dispose(){this.disposed||(this.disposed=!0,this.drops.length=0,this.teardown())}onViewportResize=()=>{typeof window>"u"||(this.viewW=window.innerWidth||1280,this.viewH=window.innerHeight||800,this.dpr=Math.min(window.devicePixelRatio||1,1.5))};clearGraceTimer(){this.graceTimer!==null&&(clearTimeout(this.graceTimer),this.graceTimer=null)}ensureMounted(){if(this.canvas&&this.host)return!0;try{this.onViewportResize(),typeof window<"u"&&!this.resizeBound&&(window.addEventListener("resize",this.onViewportResize,{passive:!0}),this.resizeBound=!0);const t=document.createElement("canvas");t.setAttribute("aria-hidden","true"),t.style.cssText="position:fixed;top:0;left:0;pointer-events:none;z-index:9999;will-change:transform;display:block;visibility:visible;",document.body.appendChild(t);const e={canvas:t,onContextLost:()=>{this.lost=!0,this.fluidTexture=null,this.programWrap=null},onContextRestored:()=>{this.lost=!1}};return this.host=Qt(e),this.canvas=t,this.hostAdapter=e,this.hidden=!1,this.boxW=0,this.boxH=0,this.boxLeft=-9999,this.boxTop=-9999,!0}catch{return this.teardown(),!1}}startLoop(){this.unsubscribe||this.disposed||(this.lastNow=0,this.unsubscribe=$t(this.onFrame,()=>this.teardown()))}enterIdleGrace(){this.unsubscribe?.(),this.unsubscribe=null,this.canvas&&!this.hidden&&(this.canvas.style.visibility="hidden",this.hidden=!0),this.clearGraceTimer(),this.disposed||(this.graceTimer=setTimeout(()=>{this.graceTimer=null,this.drops.length===0&&this.teardown()},_i))}teardown(){this.clearGraceTimer(),this.unsubscribe?.(),this.unsubscribe=null,this.resizeBound&&typeof window<"u"&&(window.removeEventListener("resize",this.onViewportResize),this.resizeBound=!1);const t=this.host?.gl;this.fluidTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.fluidTexture),this.fluidTexture=null,this.programWrap=null,this.hostAdapter&&(te(this.hostAdapter),this.hostAdapter=null),this.host=null,this.canvas&&(this.canvas.remove(),this.canvas=null),this.hidden=!0,this.boxW=0,this.boxH=0}onFrame=t=>{const e=this.lastNow?Math.min((t-this.lastNow)/1e3,.05):.016666666666666666;if(this.lastNow=t,this.elapsed+=e,this.drops.length===0||!this.canvas||!this.host||!this.hostAdapter){this.enterIdleGrace();return}const i=this.viewW,s=this.viewH;for(let A=this.drops.length-1;A>=0;A--){const O=this.drops[A],z=ft[O.material];(!He(O,e,O.gx,O.gy,this.pointerActive,this.pointerX,this.pointerY,O.pull,z.zeta)||O.y>s+120||O.y<-220||O.x<-220||O.x>i+220)&&this.drops.splice(A,1)}if(this.drops.length===0){this.enterIdleGrace();return}let a=Number.POSITIVE_INFINITY,n=Number.POSITIVE_INFINITY,h=Number.NEGATIVE_INFINITY,l=Number.NEGATIVE_INFINITY;for(const A of this.drops){const O=Jt(A.baseRadius,A.mass),z=Math.max(24,O*3.4+18);a=Math.min(a,A.x-z),n=Math.min(n,A.y-z),h=Math.max(h,A.x+z),l=Math.max(l,A.y+z)}const u=Math.max(0,Math.floor(a)),p=Math.max(0,Math.floor(n)),b=Math.min(i,Math.ceil(h)),d=Math.min(s,Math.ceil(l)),f=Math.max(16,b-u),r=Math.max(16,d-p),x=Math.min(i,Math.max(this.boxW,be(f,i))),m=Math.min(s,Math.max(this.boxH,be(r,s))),S=Math.max(0,Math.min(i-x,u)),w=Math.max(0,Math.min(s-m,p)),{width:R,height:k}=ee(x,m,this.dpr);if((this.canvas.width!==R||this.canvas.height!==k)&&(this.canvas.width=R,this.canvas.height=k),(x!==this.boxW||m!==this.boxH)&&(this.canvas.style.width=`${x}px`,this.canvas.style.height=`${m}px`,this.boxW=x,this.boxH=m),(S!==this.boxLeft||w!==this.boxTop)&&(this.canvas.style.transform=`translate3d(${S}px, ${w}px, 0)`,this.boxLeft=S,this.boxTop=w),this.lost)return;this.host.run(this.hostAdapter,A=>this.draw(A,S,w,x,m,R,k))&&this.host.present(this.hostAdapter)};draw(t,e,i,s,a,n,h){const l=this.host,u=Math.min(Ct,this.drops.length);if(!l||u===0)return;const p=this.drops[this.drops.length-1];this.programWrap||(this.programWrap=l.program("metaball-droplet-instanced",Ue,Ge));const b=this.programWrap;t.useProgram(b.program),t.enable(t.SCISSOR_TEST),t.scissor(0,0,n,h),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.disable(t.SCISSOR_TEST),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);const d=b.uniforms;d.uCanvasSize&&t.uniform2f(d.uCanvasSize,s,a),d.uDpr&&t.uniform1f(d.uDpr,this.dpr),d.uLook&&t.uniform1i(d.uLook,Oe[p.look]),d.uTone&&t.uniform1f(d.uTone,p.tone==="dark"?1:0),d.uAccent&&t.uniform3f(d.uAccent,p.accent.r,p.accent.g,p.accent.b),d.uPointer&&t.uniform2f(d.uPointer,this.pointerX-e,a-(this.pointerY-i)),d.uHover&&t.uniform1f(d.uHover,this.pointerActive?1:0),d.uTime&&t.uniform1f(d.uTime,this.elapsed);for(let r=0;r<u;r++){const x=this.drops[r],m=Jt(x.baseRadius,x.mass),S=Math.max(22,m*3.4+16),w=x.x-e,R=a-(x.y-i),k=r*4;this.dropPosRad[k]=w,this.dropPosRad[k+1]=R,this.dropPosRad[k+2]=m,this.dropPosRad[k+3]=S;const G=r*2;this.dropVel[G]=x.aeroVx,this.dropVel[G+1]=-x.aeroVy}d["uDropPosRad[0]"]?t.uniform4fv(d["uDropPosRad[0]"],this.dropPosRad):d.uDropPosRad&&t.uniform4fv(d.uDropPosRad,this.dropPosRad),d["uDropVel[0]"]?t.uniform2fv(d["uDropVel[0]"],this.dropVel):d.uDropVel&&t.uniform2fv(d.uDropVel,this.dropVel);let f=0;if(p.look==="fluid"&&p.fluidSource&&p.fluidSource.width>0&&p.fluidSource.height>0&&(this.fluidTexture||(this.fluidTexture=jt(t,0)),this.fluidTexture)){t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.fluidTexture);try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,p.fluidSource),f=1}catch{f=0}}d.uFluidTex&&t.uniform1i(d.uFluidTex,0),f===0&&(t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null)),d.uHasFluidTex&&t.uniform1f(d.uHasFluidTex,f),t.drawElementsInstanced(t.TRIANGLES,6,t.UNSIGNED_SHORT,0,u),t.disable(t.BLEND)}}const Se={glass:{r:.42,g:.72,b:.98},mercury:{r:.84,g:.9,b:.98},gel:{r:.14,g:.54,b:.96},fluid:{r:.22,g:.62,b:.96}},Ni={pill:0,circle:1,squircle:2,rounded:3};function Vi(o,t){return o.x===t.x&&o.y===t.y&&o.width===t.width&&o.height===t.height}function qi(o,t){return o===t?!0:typeof o=="object"&&typeof t=="object"?o.x===t.x&&o.y===t.y:!1}function Ui(o,t){return o.r===t.r&&o.g===t.g&&o.b===t.b}function Gi(o,t){return Math.abs(o.tx-t.tx)<.01&&Math.abs(o.ty-t.ty)<.01&&Math.abs(o.sx-t.sx)<4e-4&&Math.abs(o.sy-t.sy)<4e-4}class Wi{canvas;options;hostAdapter;host;physics=new Pi;portal=new Hi;config;customAccent=!1;cssWidth=220;cssHeight=132;dpr=1;dirty=!0;visible=!0;lost=!1;failed=!1;disposed=!1;frames=0;elapsed=0;lastNow=0;unsubscribe=null;lastLabel={tx:0,ty:0,sx:1,sy:1};fluidSource=null;fluidTexture=null;fluidLive=!1;fluidIdleGate=ai(30);textReliefSource=null;textReliefTexture=null;textReliefDirty=!1;programWrap=null;hasCanvasOrigin=!1;canvasOriginX=0;canvasOriginY=0;fps=null;satUniform=new Float32Array(16);satVelUniform=new Float32Array(8);constructor(t){this.options=t,this.canvas=t.canvas;const e=t.config??{},i=e.look??"glass";if(this.customAccent=e.accent!==void 0,this.config={material:e.material??"water",look:i,cursorMode:e.cursorMode??"attract",shape:e.shape??"pill",tone:e.tone??"light",pinchOff:e.pinchOff??!0,splatter:e.splatter??!0,pinchSpeedThreshold:e.pinchSpeedThreshold??_e,gravity:e.gravity??!1,escapeBounds:e.escapeBounds??!0,accent:e.accent?{...e.accent}:{...Se[i]},rect:e.rect?{...e.rect}:{x:56,y:56,width:132,height:44},radius:e.radius,stiffness:e.stiffness??1,damping:e.damping??1,pull:e.pull??1,bleed:e.bleed??56,focus:e.focus??!1,reducedMotion:e.reducedMotion??!1},this.syncPhysicsConfig(),this.hostAdapter={canvas:this.canvas,onContextLost:()=>this.handleContextLost(),onContextRestored:()=>this.handleContextRestored()},this.host=Qt(this.hostAdapter),this.config.escapeBounds&&this.config.pinchOff)try{this.host.program("metaball-droplet-instanced",Ue,Ge)}catch{}this.fps=Pe(this.canvas),this.invalidate()}get frameCount(){return this.frames}get running(){return this.unsubscribe!==null}get settled(){return this.physics.isSettled&&!this.dirty}get pinchCount(){return this.physics.getPinchCount()}get hasActiveBead(){return this.physics.hasActiveBead||this.portal.active}setConfig(t){if(this.disposed)return;const e=this.config;let i=!1;t.material!==void 0&&t.material!==e.material&&(e.material=t.material,i=!0),t.look!==void 0&&t.look!==e.look&&(e.look=t.look,!this.customAccent&&t.accent===void 0&&(e.accent={...Se[t.look]}),i=!0),t.cursorMode!==void 0&&t.cursorMode!==e.cursorMode&&(e.cursorMode=t.cursorMode,i=!0),t.shape!==void 0&&t.shape!==e.shape&&(e.shape=t.shape,i=!0),t.tone!==void 0&&t.tone!==e.tone&&(e.tone=t.tone,i=!0),t.pinchOff!==void 0&&t.pinchOff!==e.pinchOff&&(e.pinchOff=t.pinchOff,i=!0),t.splatter!==void 0&&t.splatter!==e.splatter&&(e.splatter=t.splatter,i=!0),t.pinchSpeedThreshold!==void 0&&t.pinchSpeedThreshold!==e.pinchSpeedThreshold&&(e.pinchSpeedThreshold=t.pinchSpeedThreshold,i=!0),t.gravity!==void 0&&!qi(t.gravity,e.gravity)&&(e.gravity=typeof t.gravity=="object"?{...t.gravity}:t.gravity,this.portal.updateDefaults(e.gravity,e.pull),i=!0),t.escapeBounds!==void 0&&t.escapeBounds!==e.escapeBounds&&(e.escapeBounds=t.escapeBounds,i=!0),t.accent!==void 0&&(this.customAccent=!0,Ui(t.accent,e.accent)||(e.accent={...t.accent},i=!0)),t.rect!==void 0&&!Vi(t.rect,e.rect)&&(e.rect={...t.rect},i=!0),t.radius!==void 0&&t.radius!==e.radius&&(e.radius=t.radius,i=!0),t.stiffness!==void 0&&t.stiffness!==e.stiffness&&(e.stiffness=t.stiffness,i=!0),t.damping!==void 0&&t.damping!==e.damping&&(e.damping=t.damping,i=!0),t.pull!==void 0&&t.pull!==e.pull&&(e.pull=t.pull,this.portal.updateDefaults(e.gravity,e.pull),i=!0),t.bleed!==void 0&&t.bleed!==e.bleed&&(e.bleed=t.bleed,i=!0),t.focus!==void 0&&t.focus!==e.focus&&(e.focus=t.focus,i=!0),t.reducedMotion!==void 0&&t.reducedMotion!==e.reducedMotion&&(e.reducedMotion=t.reducedMotion,i=!0),i&&(this.syncPhysicsConfig(),this.invalidate())}resize(t,e,i=1){if(this.disposed||!(t>0&&e>0))return;const s=Number.isFinite(i)&&i>0?i:1,{width:a,height:n}=ee(t,e,s);a===this.canvas.width&&n===this.canvas.height&&t===this.cssWidth&&e===this.cssHeight&&s===this.dpr||(this.canvas.width=a,this.canvas.height=n,this.cssWidth=t,this.cssHeight=e,this.dpr=s,this.invalidate())}setPointer(t,e,i){if(this.disposed||this.failed)return;const{cx:s,cy:a}=this.domToBody(t,e),n=this.physics.isSettled;this.physics.setPointer(s,a,i),(!n||!this.physics.isSettled)&&this.invalidate()}setPointerWithViewport(t,e,i,s,a){this.disposed||this.failed||(Number.isFinite(i)&&Number.isFinite(s)&&(this.portal.setPointer(i,s),Number.isFinite(t)&&Number.isFinite(e)&&(this.canvasOriginX=i-t,this.canvasOriginY=s-e,this.hasCanvasOrigin=!0)),this.setPointer(t,e,a))}setViewportPointer(t,e){this.disposed||this.failed||this.portal.setPointer(t,e)}leavePointer(t=!1){this.disposed||this.failed||(this.physics.leavePointer(),t&&this.portal.leavePointer(),this.invalidate())}impulse(t,e,i=1){if(this.disposed||this.failed)return;const{cx:s,cy:a}=this.domToBody(t,e);this.physics.impulse(s,a,i),this.invalidate()}setFluidSource(t,e=!!t){this.disposed||(this.fluidSource=t,this.fluidLive=!!t&&e,t||this.freeFluidTexture(),this.invalidate())}setTextRelief(t){this.disposed||(this.textReliefSource=t,this.textReliefDirty=!!t,t||this.freeTextReliefTexture(),this.invalidate())}setVisible(t){this.visible=t,this.schedule()}getLabelTransform(){return{...this.physics.readRenderState().label}}advance(t=1){let e=!1;const i=Math.max(1,Math.floor(t));for(let s=0;s<i;s++)e=this.tick(1/60,s===i-1)||e;return e&&this.host&&!this.lost?this.host.present(this.hostAdapter):Promise.resolve()}readPixels(){const t=Math.max(1,this.canvas.width),e=Math.max(1,this.canvas.height),i=new Uint8Array(t*e*4);return this.host?.run(this.hostAdapter,s=>{this.draw(s,this.physics.readRenderState()),s.readPixels(0,0,t,e,s.RGBA,s.UNSIGNED_BYTE,i)}),{width:t,height:e,data:i}}dispose(){this.disposed||(this.disposed=!0,ze(this.fps),this.stop(),this.portal.dispose(),this.freeFluidTexture(),this.freeTextReliefTexture(),this.fluidSource=null,this.fluidLive=!1,this.textReliefSource=null,te(this.hostAdapter),this.host=null)}canUsePortal(){return this.config.escapeBounds&&!this.config.reducedMotion&&this.canvas.isConnected&&typeof document<"u"&&!!document.body}syncPhysicsConfig(){const{rect:t}=this.config;this.physics.configure({material:this.config.material,cursorMode:this.config.cursorMode,shape:this.config.shape,pinchOff:this.config.pinchOff,splatter:this.config.splatter,pinchSpeedThreshold:this.config.pinchSpeedThreshold,gravity:this.config.gravity,radius:this.config.radius,stiffness:this.config.stiffness,damping:this.config.damping,pull:this.config.pull,bleed:this.config.bleed,reducedMotion:this.config.reducedMotion},Math.max(4,t.width*.5),Math.max(4,t.height*.5))}domToBody(t,e){const{rect:i}=this.config,s=i.x+i.width*.5,a=i.y+i.height*.5;return{cx:t-s,cy:a-e}}invalidate(){this.dirty=!0,this.schedule()}shouldAnimate(){const t=this.config.look==="fluid"&&this.fluidLive&&!this.config.reducedMotion;return this.dirty||!this.physics.isSettled||t}schedule(){const t=!this.disposed&&!this.lost&&!this.failed&&this.visible&&this.shouldAnimate();t&&!this.unsubscribe?(this.lastNow=0,this.unsubscribe=$t(this.onFrame,e=>this.fail(e))):t||this.stop()}stop(){this.unsubscribe?.(),this.unsubscribe=null,this.fluidIdleGate.reset()}onFrame=t=>{if(this.physics.isSettled&&!this.dirty&&this.config.look==="fluid"&&this.fluidLive&&!this.config.reducedMotion){if(!this.fluidIdleGate.shouldSubmit(t,30)){this.schedule();return}}else this.fluidIdleGate.reset();const i=this.lastNow?Math.min((t-this.lastNow)/1e3,1/20):1/60;this.lastNow=t,this.tick(i,!0)&&this.host&&!this.lost&&(this.host.present(this.hostAdapter),this.fps&&this.fps.p++),this.schedule()};tick(t,e){const i=this.host;if(!i||this.lost||this.failed||this.disposed||!(this.canvas.width>0&&this.canvas.height>0))return!1;this.elapsed+=t;const s=this.canUsePortal();this.physics.setExternalBeadPortal(s),this.physics.step(t);const a=this.physics.consumeDropletSpawns();if(s&&a.length>0){let l=this.canvasOriginX,u=this.canvasOriginY;if(!this.hasCanvasOrigin){const f=this.canvas.getBoundingClientRect();l=f.left,u=f.top}const{rect:p}=this.config,b=l+p.x+p.width*.5,d=u+p.y+p.height*.5;for(const f of a)this.portal.spawn({x:b+f.x,y:d-f.y,vx:f.vx,vy:-f.vy,radius:f.radius,lifetime:f.lifetime,magneticScale:f.magneticScale,dragScale:f.dragScale,look:this.config.look,material:this.config.material,tone:this.config.tone,accent:this.config.accent,gravity:this.config.gravity,pull:this.config.pull,fluidSource:this.fluidSource})}const n=this.physics.consumePinchOff();n&&$(this.options.onPinchOff,"onPinchOff",{angle:n.angle,count:n.count});const h=this.physics.readRenderState();if(Gi(h.label,this.lastLabel)||(this.lastLabel={...h.label},$(this.options.onLabelTransform,"onLabelTransform",this.lastLabel)),e){if(!i.run(this.hostAdapter,u=>{this.draw(u,h),this.fps&&this.fps.s++}))return!1;this.frames++}return this.dirty=!1,e}draw(t,e){const i=this.host;if(!i)return;this.programWrap||(this.programWrap=i.program("metaball",zi,Ii));const s=this.programWrap,a=this.physics.getGeometry(),{rect:n,shape:h,look:l,tone:u,accent:p,focus:b}=this.config,d=n.x+n.width*.5,f=this.cssHeight-(n.y+n.height*.5);t.useProgram(s.program),t.disable(t.BLEND);const r=s.uniforms;r.uCanvasSize&&t.uniform2f(r.uCanvasSize,this.cssWidth,this.cssHeight),r.uBodyCenter&&t.uniform2f(r.uBodyCenter,d,f),r.uBodyHalf&&t.uniform2f(r.uBodyHalf,a.halfW,a.halfH),r.uBodyRadius&&t.uniform1f(r.uBodyRadius,a.radius),r.uMinorR&&t.uniform1f(r.uMinorR,Math.max(4,Math.min(a.halfW,a.halfH))),r.uDpr&&t.uniform1f(r.uDpr,this.dpr),r.uShape&&t.uniform1i(r.uShape,Ni[h]),r.uLook&&t.uniform1i(r.uLook,Oe[l]),r.uTone&&t.uniform1f(r.uTone,u==="dark"?1:0),r.uFocus&&t.uniform1f(r.uFocus,b?1:0),r.uModesA&&t.uniform4f(r.uModesA,e.modesA[0],e.modesA[1],e.modesA[2],e.modesA[3]),r.uModesB&&t.uniform4f(r.uModesB,e.modesB[0],e.modesB[1],e.modesB[2],e.modesB[3]),r.uCentroid&&t.uniform2f(r.uCentroid,e.centroidX,e.centroidY),r.uAreaOffset&&t.uniform1f(r.uAreaOffset,e.areaOffset);for(let S=0;S<4;S++){const w=e.satellites[S],R=S*4;this.satUniform[R]=w.x,this.satUniform[R+1]=w.y,this.satUniform[R+2]=w.radius,this.satUniform[R+3]=w.blendK}r["uSatellites[0]"]?t.uniform4fv(r["uSatellites[0]"],this.satUniform):r.uSatellites&&t.uniform4fv(r.uSatellites,this.satUniform);for(let S=0;S<4;S++){const w=e.satelliteVelocities[S],R=S*2;this.satVelUniform[R]=w.x,this.satVelUniform[R+1]=w.y}r["uSatVel[0]"]?t.uniform2fv(r["uSatVel[0]"],this.satVelUniform):r.uSatVel&&t.uniform2fv(r.uSatVel,this.satVelUniform),r.uAccent&&t.uniform3f(r.uAccent,p.r,p.g,p.b),r.uPointer&&t.uniform2f(r.uPointer,e.pointerX,e.pointerY),r.uHover&&t.uniform1f(r.uHover,e.hoverWeight),r.uTime&&t.uniform1f(r.uTime,this.elapsed);let x=0;if(l==="fluid"&&this.fluidSource&&this.fluidSource.width>0&&this.fluidSource.height>0&&(this.fluidTexture||(this.fluidTexture=jt(t,0)),this.fluidTexture)){t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.fluidTexture);try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,this.fluidSource),x=1}catch{x=0}}r.uFluidTex&&t.uniform1i(r.uFluidTex,0),x===0&&(t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null)),r.uHasFluidTex&&t.uniform1f(r.uHasFluidTex,x);let m=0;if(l==="mercury"&&this.textReliefSource&&this.textReliefSource.width>0&&this.textReliefSource.height>0&&(this.textReliefTexture||(this.textReliefTexture=jt(t,1)),this.textReliefTexture)){if(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.textReliefTexture),this.textReliefDirty)try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,this.textReliefSource),this.textReliefDirty=!1}catch{}this.textReliefDirty||(m=1,r.uTextTexSize&&t.uniform2f(r.uTextTexSize,this.textReliefSource.width,this.textReliefSource.height))}r.uTextTex&&t.uniform1i(r.uTextTex,1),m===0&&(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null),r.uTextTexSize&&t.uniform2f(r.uTextTexSize,1,1)),r.uHasTextTex&&t.uniform1f(r.uHasTextTex,m),i.blit(null,!0)}freeTextReliefTexture(){const t=this.host?.gl;this.textReliefTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.textReliefTexture),this.textReliefTexture=null}freeFluidTexture(){const t=this.host?.gl;this.fluidTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.fluidTexture),this.fluidTexture=null}handleContextLost(){this.lost=!0,this.stop(),this.programWrap=null,this.fluidTexture=null,this.textReliefTexture=null,this.textReliefDirty=!!this.textReliefSource,$(this.options.onContextLost,"onContextLost")}handleContextRestored(){this.lost=!1,$(this.options.onContextRestored,"onContextRestored"),this.invalidate()}fail(t){this.failed||(this.failed=!0,this.stop(),$(this.options.onFrameError,"onFrameError",t))}}function Xi(o){const t=o.text.trim();if(!t||!(o.widthCss>4)||!(o.heightCss>4)||typeof document>"u")return null;const e=2,i=Math.max(16,Math.min(1024,Math.round(o.widthCss*e))),s=Math.max(16,Math.min(512,Math.round(o.heightCss*e))),a=r=>{const x=document.createElement("canvas");x.width=i,x.height=s;const m=x.getContext("2d",{willReadFrequently:!0});return m?(m.clearRect(0,0,i,s),m.save(),m.scale(e,e),m.font=o.font,o.letterSpacing&&"letterSpacing"in m&&(m.letterSpacing=o.letterSpacing),m.textAlign="center",m.textBaseline="middle",m.fillStyle="#ffffff",r>0&&(m.filter=`blur(${r}px)`),m.fillText(t,o.widthCss*.5,o.heightCss*.52),m.restore(),m.getImageData(0,0,i,s).data):null},n=a(1.1),h=a(.3),l=a(2.6);if(!n||!h||!l)return null;const u=document.createElement("canvas");u.width=i,u.height=s;const p=u.getContext("2d");if(!p)return null;const b=p.createImageData(i,s),d=b.data,f=i*s*4;for(let r=0;r<f;r+=4)d[r]=n[r+3],d[r+1]=h[r+3],d[r+2]=l[r+3],d[r+3]=255;return p.putImageData(b,0,0),u}const wt=`#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main () {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,We=`
float sdRoundRect (vec2 p, vec2 b, float r) {
	r = min(r, min(b.x, b.y));
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`,Yi=`#version 300 es
precision highp float;
${We}
uniform vec4 uRect;   // centre, half extents (device px)
uniform float uRadius; // device px
out vec4 outColor;
void main () {
	float d = sdRoundRect(gl_FragCoord.xy - uRect.xy, uRect.zw, uRadius);
	outColor = vec4(clamp(0.5 - d, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`,ji=`#version 300 es
precision highp float;
precision highp int;
${We}
uniform sampler2D uState;
uniform sampler2D uSdf;
uniform vec2 uCanvas;          // CSS px
uniform float uCell;           // CSS px per cell
uniform float uDpr;
uniform vec4 uCoef;            // r², γ, ν, m²
uniform vec4 uImpulse[8];      // x, y, amplitude, sigma (CSS px)
uniform int uImpulseCount;
uniform vec4 uLens;            // centre, half extents (CSS px)
uniform vec4 uLensOld;
uniform vec3 uLensShape;       // corner radius, amplitude, falloff (CSS px)
uniform float uInject;         // fraction of the equilibrium move released as a free wave
uniform float uStill;          // reduced motion or settle: drop the dynamic part, keep the lens
out vec4 outState;

vec2 cellPx (ivec2 c) { return (vec2(c) + 0.5) * uCell; }
float sdf (vec2 p) { return texture(uSdf, p / uCanvas).r / uDpr; }
bool inside (ivec2 c, ivec2 n) {
	return c.x >= 0 && c.y >= 0 && c.x < n.x && c.y < n.y && sdf(cellPx(c)) < 0.0;
}
float lens (vec2 p, vec4 l) {
	if (uLensShape.y == 0.0 || l.z <= 0.0) return 0.0;
	// C∞ edge (mirror: lensProfile() in wave.ts). smoothstep is only C¹: its curvature
	// jumps at the band ends and the caustic term drew that jump as a seam. Scale
	// f/1.5 keeps smoothstep's peak slope (0.75·A/f), so the resting lens catches
	// the same light as before.
	return uLensShape.y * 0.5 * (1.0 - tanh(sdRoundRect(p - l.xy, l.zw, uLensShape.x) / (uLensShape.z / 1.5)));
}
vec2 state (ivec2 c) {
	vec2 s = texelFetch(uState, c, 0).rg;
	// Moving the equilibrium leaves the liquid where it was: the residual is a free wave.
	if (uInject != 0.0) s -= uInject * (lens(cellPx(c), uLens) - lens(cellPx(c), uLensOld));
	return s;
}

void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	ivec2 n = textureSize(uState, 0);
	vec2 p = cellPx(c);
	// Reduced motion, or the frame that ends a settle: the equilibrium alone.
	if (uStill > 0.5) { outState = vec4(0.0, 0.0, inside(c, n) ? lens(p, uLens) : 0.0, 0.0); return; }
	if (!inside(c, n)) {
		// Outside: extrapolate the displayed height from the nearest interior cell so
		// the composite and the curvature kernel see a Neumann wall, not a cliff to zero.
		float d = sdf(p);
		vec2 e = vec2(uCell, 0.0);
		vec2 g = vec2(sdf(p + e.xy) - sdf(p - e.xy), sdf(p + e.yx) - sdf(p - e.yx));
		vec2 q = p - normalize(g + 1e-6) * (d + 0.75 * uCell);
		ivec2 qc = clamp(ivec2(floor(q / uCell)), ivec2(0), n - 1);
		outState = vec4(0.0, 0.0, d < 6.0 * uCell ? texelFetch(uState, qc, 0).b : 0.0, 0.0);
		return;
	}
	vec2 s = state(c);
	vec2 lap = vec2(0.0);
	ivec2 nb[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
	for (int i = 0; i < 4; i++) {
		ivec2 q = c + nb[i];
		// Mirror ghost cell: reflective (Neumann) wall on the control boundary.
		lap += (inside(q, n) ? state(q) : s) - s;
	}
	float h = s.r;
	float hp = s.g;
	float next = (2.0 * h - (1.0 - uCoef.y) * hp + uCoef.x * lap.r + uCoef.z * (lap.r - lap.g) - uCoef.w * h) / (1.0 + uCoef.y);
	// Impulses are displacement with zero velocity: both time levels move.
	float imp = 0.0;
	for (int i = 0; i < 8; i++) {
		if (i >= uImpulseCount) break;
		vec2 d = p - uImpulse[i].xy;
		imp += uImpulse[i].z * exp(-dot(d, d) / (2.0 * uImpulse[i].w * uImpulse[i].w));
	}
	outState = vec4(next + imp, h + imp, next + imp + lens(p, uLens), 0.0);
}
`,Ki=`#version 300 es
precision highp float;
uniform sampler2D uState;
out vec4 outCurv;
const float S2 = 4.0; // σ², cells²
void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	ivec2 n = textureSize(uState, 0);
	float h0 = texelFetch(uState, c, 0).b;
	vec3 acc = vec3(0.0);
	for (int i = -6; i <= 6; i++) {
		float x = float(i);
		float g = exp(-(x * x) / (2.0 * S2));
		float h = texelFetch(uState, clamp(c + ivec2(i, 0), ivec2(0), n - 1), 0).b;
		acc += h * g * vec3(1.0, x, x * x - S2);
	}
	outCurv = vec4(acc, h0);
}
`,Ji=`#version 300 es
precision highp float;
uniform sampler2D uCurvH;
uniform float uCell;
out vec4 outCurv;
const float S2 = 4.0; // σ², cells²
void main () {
	ivec2 c = ivec2(gl_FragCoord.xy);
	ivec2 n = textureSize(uCurvH, 0);
	float h0 = texelFetch(uCurvH, c, 0).a;
	vec3 hess = vec3(0.0);
	float sumW0 = 0.0;
	float sumW2 = 0.0;
	for (int j = -6; j <= 6; j++) {
		float y = float(j);
		float g = exp(-(y * y) / (2.0 * S2));
		float w2 = (y * y - S2) * g;
		sumW0 += g;
		sumW2 += w2;
		vec3 r = texelFetch(uCurvH, clamp(c + ivec2(0, j), ivec2(0), n - 1), 0).rgb;
		hess += vec3(g * r.z, y * g * r.y, w2 * r.x);
	}
	// Relative to the centre: a constant field has exactly zero curvature
	// even though the truncated 1D kernel does not sum to zero.
	hess.xz -= h0 * sumW0 * sumW2;
	// ∂²G = G·(x² − σ²)/σ⁴ and G·xy/σ⁴ with G = exp(−r²/2σ²)/(2πσ²).
	outCurv = vec4(hess / (6.2831853 * S2 * S2 * S2 * uCell * uCell), 0.0);
}
`,Zi=`#version 300 es
precision highp float;
uniform sampler2D uState;
uniform float uCell;     // new cell, CSS px
uniform float uOldCell;
out vec4 outState;
void main () {
	ivec2 n = textureSize(uState, 0);
	vec2 g = gl_FragCoord.xy * uCell / uOldCell - 0.5;
	ivec2 i = ivec2(floor(g));
	vec2 t = g - floor(g);
	vec4 a = texelFetch(uState, clamp(i, ivec2(0), n - 1), 0);
	vec4 b = texelFetch(uState, clamp(i + ivec2(1, 0), ivec2(0), n - 1), 0);
	vec4 c = texelFetch(uState, clamp(i + ivec2(0, 1), ivec2(0), n - 1), 0);
	vec4 d = texelFetch(uState, clamp(i + ivec2(1, 1), ivec2(0), n - 1), 0);
	outState = mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}
`,Qi=`#version 300 es
precision highp float;
precision highp int;
${ri}
uniform sampler2D uState;
uniform sampler2D uSdf;
uniform sampler2D uDither;
uniform sampler2D uCurv;      // smoothed wave Hessian, cell resolution
uniform vec2 uRes;           // canvas device px
uniform float uDpr;
uniform float uCell;
uniform vec3 uMeniscus;      // rise, capillary length, contact-line pin length (CSS px)
uniform float uDepth;        // liquid depth over the floor, CSS px (refraction)
uniform float uCausticDepth; // light-path depth for caustics, CSS px
uniform float uRefractCap;   // CSS px
uniform float uRefractGain;  // 1 − 1/n
uniform vec3 uFill;          // linear, top
uniform vec3 uFillLow;       // linear, bottom
uniform vec4 uFillRect;      // control bounds y0, y1, x0, x1 (CSS px, y up)
uniform vec3 uEnvLow;
uniform vec3 uEnvHigh;
uniform vec3 uLights;        // key, strips, bounce
uniform vec2 uCaustic;       // gain, darkenOnly (1 = light tone)
uniform vec3 uAbsorb;
uniform vec3 uScatter;
uniform float uFocus;        // 0–1
uniform vec3 uRing;          // sRGB
uniform vec2 uRingBand;      // gap, width (CSS px)
uniform vec2 uBand;          // label background luminance band lo, hi
uniform vec4 uLabels[8];     // x0, y0, x1, y1 (CSS px)
uniform int uLabelCount;
uniform vec4 uClimb;         // drop-zone drag: pointer (CSS px, y up), strength 0–1, along-wall spread
uniform vec3 uClimbShape;    // rise, length (CSS px), far-wall floor
uniform vec4 uOverlay;       // light-path depth (CSS px), contrast-clamped peak strength, sun blur (CSS px), edge fade (CSS px)
uniform vec3 uOverlayTint;   // sRGB the overlay blends toward (light: shade, dark: light)
out vec4 outColor;

const float F0 = 0.0204;     // ((1 − 1.333) / (1 + 1.333))²

// Long strip light in reflected-direction space: crisp across, anti-aliased by
// its own screen-space derivative; feathered along its length so a reflection
// never shows a cut end (a rectangle's ends read as clipped tabs at the rim).
float stripLight (float across, float along, float halfWidth, float reach) {
	float a = abs(across);
	// Diffuser shoulder (40% of the half-width, in reflected-direction units) widened
	// by one pixel's derivative. Where slopes change fast (ripple flanks) the shoulder
	// spans < 1 px and the line is crisp; where a broad region shares one slope it
	// spans many pixels, so the highlight shades instead of filling a cut-out.
	float aa = fwidth(a);
	float edge = 1.0 - smoothstep(halfWidth * 0.6 - aa, halfWidth + aa, a);
	return edge * (1.0 - smoothstep(0.3 * reach, reach, abs(along)));
}
// A real softbox is brighter toward its top. The gradient makes a reflection
// that traces an iso-slope contour read as a curved highlight, not a flat cut-out.
float keyLight (vec2 q) {
	float across = q.y - 0.3;
	return stripLight(across, q.x + 0.06, 0.06, 1.2) * (0.45 + 0.55 * clamp(across / 0.12 + 0.5, 0.0, 1.0));
}
vec3 studio (vec3 r) {
	vec2 q = r.xy / max(r.z, 0.05);
	vec3 c = mix(uEnvLow, uEnvHigh, smoothstep(-0.6, 0.6, q.y));
	float key = keyLight(q);
	float strips = stripLight(q.x + 0.4, q.y - 0.04, 0.018, 0.7) + stripLight(q.x - 0.4, q.y - 0.04, 0.018, 0.7);
	// The floor bounce sits where the wall meniscus already points (q.y ≈ −0.45 at
	// the bottom rim). A hard edge there turns any wave crest reaching the wall into
	// a lit block bounded by the meniscus iso-slope; a soft area light shades it.
	float bounce = exp(-pow((q.y + 0.75) / 0.22, 2.0)) * (1.0 - smoothstep(0.4, 1.2, abs(q.x)));
	return c + vec3(1.0, 0.98, 0.95) * (key * uLights.x + strips * uLights.y) + vec3(0.9, 0.95, 1.0) * bounce * uLights.z;
}

// Cubic B-spline weights, first and second derivatives.
void bspline (float t, out vec4 w, out vec4 dw, out vec4 ddw) {
	float t2 = t * t;
	float t3 = t2 * t;
	float s = 1.0 - t;
	w = vec4(s * s * s, 3.0 * t3 - 6.0 * t2 + 4.0, -3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0, t3) / 6.0;
	dw = vec4(-0.5 * s * s, 1.5 * t2 - 2.0 * t, -1.5 * t2 + t + 0.5, 0.5 * t2);
	ddw = vec4(s, 3.0 * t - 2.0, 1.0 - 3.0 * t, t);
}

float sdfPx (vec2 uv) { return texture(uSdf, uv).r; }

void main () {
	vec2 px = gl_FragCoord.xy;
	vec2 uv = px / uRes;
	vec2 p = px / uDpr;
	float dither = (texture(uDither, px / 64.0).r * 2.0 - 1.0) / 255.0;
#ifdef OVERLAY
	// Caustics overlay (ADR-0094): light terms only, so the content beneath is never
	// resampled. No walls, no SDF, no 16-tap B-spline: only the smoothed Hessian.
	// Intensity is the area ratio of the refracted grid, I = 1/|J|, J = det(I + s·H)
	// (flux is conserved, so its area mean is 1). The singular folds are regularized by
	// the sun's angular size: a fold is blurred over uOverlay.z CSS px, i.e. by
	// |∇J|·blur in J, never less than one pixel's change of J. So lines taper and dim
	// where J crosses zero fast, and widen and brighten where it crosses slowly and at
	// the cusps where folds meet. No contour threshold, no fixed-width stroke.
	ivec2 nO = textureSize(uCurv, 0);
	vec3 hcO = texture(uCurv, p / (vec2(nO) * uCell)).rgb;
	float sO = uOverlay.x * uRefractGain;
	float J = (1.0 + sO * hcO.x) * (1.0 + sO * hcO.z) - sO * sO * hcO.y * hcO.y;
	float eps = max(fwidth(J) * uDpr * uOverlay.z, 1e-3);
	float I = min(inversesqrt(J * J + eps * eps), 12.0);
	float v;
	if (uCaustic.y > 0.5) {
		// Light tone: light cannot be added to near-white paper, so only the broad
		// defocused regions (I < 1) shade, softly. Foci stay page-bright.
		// Shading only follows a ripple and fades with it; the clamp bounds the peak.
		v = 0.7 * smoothstep(0.0, 0.8, 1.0 - I);
	} else {
		// Dark tone: the excess over the mean, tone-mapped; dim regions add nothing.
		// x²/(x + 0.25) eases in with zero slope at I = 1, so the boundary of the lit
		// region is C¹: a plain max(I − 1, 0) hinge drew any straight iso-line of I
		// (a plane wave's crest) as a visible straight edge.
		float x = max(I - 1.0, 0.0);
		x = x * x / (x + 0.25);
		v = x / (x + 2.5);
	}
	// Edge fade from the analytic rect, a smooth product over its four sides. Not
	// the SDF: the overlay's rect is the whole canvas, so its coverage mask has no
	// edge along the straight sides and the JFA SDF only measures distance to the
	// corner arcs. Light then ran full strength into the canvas edge: a hard cut.
	vec4 side = vec4(p.x - uFillRect.z, uFillRect.w - p.x, p.y - uFillRect.x, uFillRect.y - p.y);
	vec4 ramp = smoothstep(vec4(0.0), vec4(uOverlay.w), side);
	float fade = ramp.x * ramp.y * ramp.z * ramp.w;
	// Never above the contrast-clamped peak (look.ts overlayCap), dither included.
	float kO = clamp(uOverlay.y * clamp(v, 0.0, 1.0) * fade + dither * step(0.001, v * fade), 0.0, uOverlay.y);
	outColor = vec4(uOverlayTint * kO, kO);
	return;
#endif

	float dPx = sdfPx(uv);
	float coverage = clamp(0.5 - dPx, 0.0, 1.0);

	// Focus ring: a band outside the control that follows its SDF exactly.
	float ringIn = uRingBand.x * uDpr;
	float ringOut = (uRingBand.x + uRingBand.y) * uDpr;
	float ring = uFocus * clamp(dPx - ringIn + 0.5, 0.0, 1.0) * clamp(ringOut - dPx + 0.5, 0.0, 1.0);
	vec4 ringColor = vec4(uRing * ring, ring);
	// No early return: fwidth() in the lights needs uniform control flow, or the
	// quads straddling the rim get undefined derivatives.

	// Height: B-spline over 4×4 cells → h, ∇h, Hessian.
	ivec2 n = textureSize(uState, 0);
	vec2 g = p / uCell - 0.5;
	vec2 f = floor(g);
	vec4 wx, dwx, ddwx, wy, dwy, ddwy;
	bspline(g.x - f.x, wx, dwx, ddwx);
	bspline(g.y - f.y, wy, dwy, ddwy);
	ivec2 base = ivec2(f) - 1;
	float h = 0.0;
	vec2 grad = vec2(0.0);
	vec3 hess = vec3(0.0); // xx, xy, yy
	for (int j = 0; j < 4; j++) {
		for (int i = 0; i < 4; i++) {
			float v = texelFetch(uState, clamp(base + ivec2(i, j), ivec2(0), n - 1), 0).b;
			h += wx[i] * wy[j] * v;
			grad += vec2(dwx[i] * wy[j], wx[i] * dwy[j]) * v;
			hess += vec3(ddwx[i] * wy[j], dwx[i] * dwy[j], wx[i] * ddwy[j]) * v;
		}
	}
	grad /= uCell;
	hess /= uCell * uCell;
#ifdef BILINEAR_PROBE
	// The prototype's path: central differences per cell, bilinearly interpolated.
	{
		vec2 gc = p / uCell - 0.5;
		ivec2 c0 = ivec2(floor(gc));
		vec2 t = gc - floor(gc);
		vec3 q[4];
		for (int k = 0; k < 4; k++) {
			ivec2 c = clamp(c0 + ivec2(k & 1, k >> 1), ivec2(1), n - 2);
			float hc = texelFetch(uState, c, 0).b;
			q[k] = vec3(hc, texelFetch(uState, c + ivec2(1, 0), 0).b - texelFetch(uState, c - ivec2(1, 0), 0).b,
				texelFetch(uState, c + ivec2(0, 1), 0).b - texelFetch(uState, c - ivec2(0, 1), 0).b) / vec3(1.0, 2.0 * uCell, 2.0 * uCell);
		}
		vec3 r = mix(mix(q[0], q[1], t.x), mix(q[2], q[3], t.x), t.y);
		h = r.x;
		grad = r.yz;
	}
#endif
#ifdef SLOPE_PROBE
	// Test probe: the reconstructed field itself, before optics (float target).
	outColor = vec4(h, grad, hess.x + hess.z);
	return;
#endif

	// Capillary meniscus: liquid climbs the wall over the capillary length.
	vec2 e = 1.0 / uRes;
	vec2 sg = vec2(sdfPx(uv + vec2(e.x, 0.0)) - sdfPx(uv - vec2(e.x, 0.0)), sdfPx(uv + vec2(0.0, e.y)) - sdfPx(uv - vec2(0.0, e.y)));
	vec2 wall = sg / max(length(sg), 1e-5);
	float dIn = max(-dPx / uDpr, 0.0);
	float men = uMeniscus.x * exp(-dIn / uMeniscus.y);
	// Pinned contact line: waves cannot move the wetted edge, so their displacement
	// fades to zero (with zero slope) at the wall. Unpinned, a crest's slope adds to
	// the steep meniscus and the key light traces meniscus iso-slope contours, which
	// run straight along the wall: a clipped tab.
	float u = dIn / uMeniscus.z;
	float pin = 1.0 - exp(-u * u);
	vec2 pinGrad = -wall * (2.0 * u / uMeniscus.z) * exp(-u * u);
	grad = pin * grad + h * pinGrad;
	h = pin * h;
	h += men;
	grad += (men / uMeniscus.y) * wall;
	vec3 menHess = (men / (uMeniscus.y * uMeniscus.y)) * vec3(wall.x * wall.x, wall.x * wall.y, wall.y * wall.y);
	// Drop-zone climb (mirror: climbHeight() in wave.ts): a taller meniscus, highest on
	// the wall nearest the dragged pointer. A sum over the four straight walls, not a
	// function of the SDF: the SDF has a crease along the medial axis of each corner,
	// and an 18 px climb reaches it (a pinched highlight). The sum is C∞ and rises a
	// little more into corners, as a real meniscus does. Analytic slope and curvature.
	if (uClimb.z > 0.0) {
		float amp = uClimbShape.x * uClimb.z;
		float L = uClimbShape.y;
		float f = uClimbShape.z;
		float s2 = uClimb.w * uClimb.w;
		vec2 lo = vec2(uFillRect.z, uFillRect.x);
		vec2 hi = vec2(uFillRect.w, uFillRect.y);
		for (int i = 0; i < 4; i++) {
			// Inward normal and the wall's offset along it.
			vec2 nI = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
			float w0 = i == 0 ? lo.x : i == 1 ? -hi.x : i == 2 ? lo.y : -hi.y;
			vec2 tI = vec2(-nI.y, nI.x);
			float d = max(dot(p, nI) - w0, 0.0);
			float a = dot(p - uClimb.xy, tI);
			float b = dot(uClimb.xy, nI) - w0;
			float N = exp(-(a * a + b * b) / (2.0 * s2));
			float E = exp(-d / L);
			float c = amp * (f + (1.0 - f) * N) * E;
			float dN = amp * (1.0 - f) * E * N;
			h += c;
			grad += -(c / L) * nI - dN * (a / s2) * tI;
			vec3 nn = vec3(nI.x * nI.x, nI.x * nI.y, nI.y * nI.y);
			vec3 tt = vec3(tI.x * tI.x, tI.x * tI.y, tI.y * tI.y);
			vec3 nt = vec3(2.0 * nI.x * tI.x, nI.x * tI.y + nI.y * tI.x, 2.0 * nI.y * tI.y);
			menHess += (c / (L * L)) * nn + (dN * a / (s2 * L)) * nt + dN * (a * a / (s2 * s2) - 1.0 / s2) * tt;
		}
	}
#ifdef HEIGHT_PROBE
	// Test probe: surface height including meniscus and climb (float target).
	outColor = vec4(h, grad, 0.0);
	return;
#endif

	vec3 nrm = normalize(vec3(-grad, 1.0));
	float fresnel = F0 + (1.0 - F0) * pow(1.0 - nrm.z, 5.0);
	vec3 refl = vec3(2.0 * nrm.z * nrm.xy, 2.0 * nrm.z * nrm.z - 1.0);

	// Floor seen through the liquid, displaced by refraction (capped for legibility).
	vec2 offset = uRefractGain * (uDepth + h) * grad;
	offset *= min(1.0, uRefractCap / max(length(offset), 1e-6));
	float fy = clamp((p.y + offset.y - uFillRect.x) / max(uFillRect.y - uFillRect.x, 1.0), 0.0, 1.0);
	vec3 floorColor = mix(uFillLow, uFill, fy);

	// Area-ratio caustics: flat area / refracted area = 1 / |det(I + s·H)|; crests focus.
	// H = smoothed wave curvature + the analytic meniscus curvature.
	vec3 hc = pin * texture(uCurv, p / (vec2(n) * uCell)).rgb + menHess;
	float s = uCausticDepth * uRefractGain;
	float det = (1.0 + s * hc.x) * (1.0 + s * hc.z) - s * s * hc.y * hc.y;
	float ratio = min(6.0, 1.0 / max(abs(det), 1.0 / 6.0));
	float excess = ratio - 1.0;
	float delta = uCaustic.x * (excess > 0.0 ? excess / (1.0 + 0.8 * excess) : excess);
	// Light tones: caustics shade (a darker net), they never add light.
	if (uCaustic.y > 0.5) delta = min(delta, 0.0);
	floorColor *= max(1.0 + delta, 0.0);

	// Beer–Lambert through the liquid column, toward its scatter colour.
	vec3 transmit = exp(-uAbsorb * 2.0 * max(h, 0.0));
	floorColor = floorColor * transmit + uScatter * (1.0 - transmit);

	vec3 color = floorColor * (1.0 - fresnel) + studio(refl) * fresnel;
	// Focus: a still, top-lit lift of the whole surface. Nothing moves.
	float top = clamp((p.y - uFillRect.x) / max(uFillRect.y - uFillRect.x, 1.0), 0.0, 1.0);
	color = color * (1.0 + 0.1 * uFocus) + uFocus * (0.004 + 0.012 * top) * vec3(1.0, 0.98, 0.95);

	// Label budget: under DOM label text the background luminance stays in band.
	float label = 0.0;
	for (int i = 0; i < 8; i++) {
		if (i >= uLabelCount) break;
		vec4 r = uLabels[i];
		vec2 dd = max(max(r.xy - p, p - r.zw), 0.0);
		label = max(label, 1.0 - smoothstep(1.0, 4.0, length(dd)));
	}
	if (label > 0.0) {
		float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
		vec3 clamped = l > uBand.y ? color * (uBand.y / l) : l < uBand.x ? color + (uBand.x - l) : color;
		color = mix(color, clamped, label);
	}

	vec3 srgb = clamp(linearToSrgb(color) + dither, 0.0, 1.0);
	outColor = coverage > 0.0 ? vec4(srgb * coverage, coverage) + ringColor * (1.0 - coverage) : ringColor;
}
`,Ht={courant:.6,viscosity:.004},$i=1,ts=512,es=8,is=16,ss=1.5,os=1.333,as=1-1/os;function we(o,t,e=$i){const i=Math.max(1,o),s=Math.max(1,t),a=Math.max(e,Math.max(i,s)/ts);return{cols:Math.max(2,Math.ceil(i/a)),rows:Math.max(2,Math.ceil(s/a)),cell:a}}function Me(o,t){return Math.max(1,Math.round(o/60/(Ht.courant*t)))}function rs(o,t){return Math.min(.5,1/(Math.max(o,.001)*60*t))}function ns(o,t){const{x:e,y:i,amplitude:s,sigma:a}=t;return![e,i,s,a].every(Number.isFinite)||a<=0||o.length>=is?!1:(o.push(t),!0)}function Ce(o,t){for(const e of Object.keys(t)){const i=t[e];i!==void 0&&(o[e]=i)}return o}function ls(o,t,e,i){const s=e.width/2,a=e.height/2,n=Math.max(0,Math.min(i,s,a)),h=Math.abs(o-e.x-s)-s+n,l=Math.abs(t-e.y-a)-a+n;return Math.hypot(Math.max(h,0),Math.max(l,0))+Math.min(Math.max(h,l),0)-n}const Nt={rise:9,length:18,floor:.15,reach:220};function hs(o){if(!Number.isFinite(o))return 0;const t=Math.min(1,Math.max(0,1-o/Nt.reach));return t*t*(3-2*t)}function cs(o,t){return Math.max(24,.3*Math.min(o,t)+.12*Math.max(o,t))}const Te={interval:60,distance:10};function _s(o,t,e,i){return![t,e,i].every(Number.isFinite)||t-o.t<Te.interval||Math.hypot(e-o.x,i-o.y)<Te.distance?!1:(o.t=t,o.x=e,o.y=i,!0)}const us={control:"button",tone:"light",rect:{x:0,y:0,width:1,height:1},radius:12,lens:null,labels:[],focus:!1,reducedMotion:!1,drag:null,overlay:0},Re=300,Ae=.45,ds=14,Fe=.03,Mt={inset:5,amplitude:1.6,falloff:7,release:.2},Xt={amplitude:3.6,sigma:5},fs={omega:11,zeta:.8},Yt={rise:.6,length:1.6,pin:4},ps=6,ms=36,Le={gap:2,width:2},vs=8,xs=.12,Bt={depth:400,blur:.6,fade:28,cell:2},Hs=1.1;function Ee(o,t){return o===t||!!o&&!!t&&o.x===t.x&&o.y===t.y&&o.width===t.width&&o.height===t.height}class gs{constructor(t){this.options=t,this.canvas=t.canvas,this.config=Ce({...us},t.config??{}),this.rng=ni(t.seed??1),this.retargetLens(this.config.lens,!0),this.host=Qt(this);try{this.build()}catch(e){throw this.dispose(),e}this.fps=Pe(this.canvas)}options;canvas;host;config;rng;impulses=[];state=null;curv=null;curvTemp=null;mask=null;sdf=null;jfa=null;dither=null;cols=0;rows=0;cell=1;cssWidth=1;cssHeight=1;sdfDirty=!0;stepPending=!0;dirty=!0;energy=0;accumulator=0;relaxPending=!1;last=0;lensAt=null;lensDrawn=[0,0,0,0];unsubscribe=null;visible=!0;lost=!1;failed=!1;disposed=!1;frames=0;climb={at:0,x:0,y:0};quiet=!1;curvStale=!0;fps=null;get frameCount(){return this.frames}get running(){return this.unsubscribe!==null}setConfig(t){const e=this.config,i=Ce({...e},t);(!Ee(i.rect,e.rect)||i.radius!==e.radius)&&(this.sdfDirty=!0),Ee(i.lens,e.lens)||this.retargetLens(i.lens,i.reducedMotion),i.reducedMotion&&!e.reducedMotion&&(this.impulses.length=0,this.energy=0,this.retargetLens(i.lens,!0),this.stepPending=!0),this.config=i,i.reducedMotion&&(this.climb.at=this.climbTarget()),this.invalidate()}resize(t,e,i){if(!(t>0&&e>0))return;const{width:s,height:a}=ee(t,e,i);s===this.canvas.width&&a===this.canvas.height&&t===this.cssWidth&&e===this.cssHeight||(this.canvas.width=s,this.canvas.height=a,this.cssWidth=t,this.cssHeight=e,this.sdfDirty=!0,this.invalidate())}press(t,e,i=1){if(this.config.reducedMotion||this.failed||this.disposed)return;const s=Number.isFinite(i)?Math.min(1.5,Math.max(.25,i)):1,a=.85+.3*this.rng();ns(this.impulses,{x:t,y:this.cssHeight-e,amplitude:Xt.amplitude*s*a,sigma:Math.max(Xt.sigma*(.9+.2*this.rng()),2*this.cell)})&&(this.quiet=!1,this.energy+=Xt.amplitude*s,this.invalidate())}setVisible(t){this.visible=t,this.schedule()}advance(t=1){let e=!1;for(let i=0;i<t;i++)e=this.tick(1/60)||e;return e&&this.host&&!this.lost?this.host.present(this):Promise.resolve()}busyFrames(t){for(let e=0;e<t;e++)this.impulses.push({x:this.cssWidth*this.rng(),y:this.cssHeight*this.rng(),amplitude:.2,sigma:4}),this.energy=1,this.quiet=!1,this.tick(1/60)}readSlope(t="bspline"){const e=this.canvas.width,i=this.canvas.height,s=new Float32Array(e*i*4);return this.host?.run(this,a=>{const n=Lt(a,e,i,a.RGBA32F,a.RGBA,a.FLOAT,a.NEAREST);try{this.composite(a,n,t==="surface"?["HEIGHT_PROBE"]:t==="bspline"?["SLOPE_PROBE"]:["SLOPE_PROBE","BILINEAR_PROBE"]),a.bindFramebuffer(a.FRAMEBUFFER,n.fbo),a.readPixels(0,0,e,i,a.RGBA,a.FLOAT,s)}finally{ot(a,n)}}),{width:e,height:i,data:s}}readHeight(){const t=new Float32Array(this.cols*this.rows*4);this.host?.run(this,i=>{this.state&&(i.bindFramebuffer(i.FRAMEBUFFER,this.state.read.fbo),i.readPixels(0,0,this.cols,this.rows,i.RGBA,i.FLOAT,t))});const e=new Float32Array(this.cols*this.rows);for(let i=0;i<e.length;i++)e[i]=t[i*4+2];return{cols:this.cols,rows:this.rows,cell:this.cell,data:e}}dispose(){this.disposed||(this.disposed=!0,ze(this.fps),this.stop(),this.freeResources(),this.dither?.dispose(),te(this),this.host=null)}onContextLost(){this.lost=!0,this.stop(),this.state=null,this.curv=null,this.curvTemp=null,this.mask=null,this.sdf=null,this.jfa=null,this.dither?.dispose(),this.dither=null,$(this.options.onContextLost,"onContextLost")}onContextRestored(){this.lost=!1;try{this.build()}catch(t){this.fail(t);return}$(this.options.onContextRestored,"onContextRestored"),this.invalidate()}build(){const t=this.host;if(t){if(!t.gl.getExtension("EXT_color_buffer_float")||!li(t.gl,t.gl.RGBA32F,t.gl.RGBA,t.gl.FLOAT))throw new hi("no-float-textures","svelte-fluid: liquid surface needs float render targets");t.run(this,e=>{this.dither=ci(e,()=>this.invalidate(),i=>{this.host?.run(this,()=>i())}),this.jfa=new ui(e,t.ext,(i,s)=>t.program(i,di,s),t.blit.bind(t))}),this.cols=0,this.sdfDirty=!0,this.stepPending=!0}}freeResources(){const t=this.host?.gl;!t||this.lost||t.isContextLost()||(ot(t,this.state?.read),ot(t,this.state?.write),ot(t,this.curv??void 0),ot(t,this.curvTemp??void 0),ot(t,this.mask??void 0),ot(t,this.sdf??void 0),this.jfa?.dispose(),this.dither?.dispose(),this.dither&&t.deleteTexture(this.dither.texture),this.state=this.curv=this.curvTemp=this.mask=this.sdf=this.jfa=this.dither=null)}fail(t){this.failed||(this.failed=!0,this.stop(),$(this.options.onFrameError,"onFrameError",t))}invalidate(){this.dirty=!0,this.schedule()}animating(){return this.energy>Fe||this.impulses.length>0||this.lensMoving()||this.climbMoving()}climbTarget(){const{drag:t,rect:e,radius:i}=this.config;return!t||this.config.control!=="dropzone"?0:hs(ls(t.x,t.y,e,i))}climbMoving(){return Math.abs(this.climb.at-this.climbTarget())>.002}lensMoving(){const t=this.config.lens;if(!t||!this.lensAt)return!1;const e=t.x+t.width/2;return Math.abs(this.lensAt.x-e)>.05||Math.abs(this.lensAt.vx)>.05}schedule(){const t=!this.disposed&&!this.lost&&!this.failed&&this.visible&&(this.dirty||this.animating());t&&!this.unsubscribe?(this.last=0,this.unsubscribe=$t(this.onFrame,e=>this.fail(e))):t||this.stop()}stop(){this.unsubscribe?.(),this.unsubscribe=null}onFrame=t=>{const e=this.last?Math.min((t-this.last)/1e3,.05):.016666666666666666;this.last=t,this.tick(e)&&this.host&&!this.lost&&(this.host.present(this),this.fps&&this.fps.p++),this.schedule()};retargetLens(t,e){if(!t)this.lensAt=null;else{const i=t.x+t.width/2;!this.lensAt||e||Math.abs(this.lensAt.x-i)<2?this.lensAt={x:i,vx:0}:this.energy+=.4}this.stepPending=!0}tick(t,e=!0){const i=this.host;if(!i||this.lost||this.failed)return!1;if(this.config.control==="overlay"&&this.quiet)return this.dirty=!1,!1;let s=0;const a=we(this.cssWidth,this.cssHeight,this.config.control==="overlay"?Bt.cell:void 0).cell,n=Me(Re,a);if(!this.config.reducedMotion){for(this.accumulator=Math.min(this.accumulator+t,3/60);this.accumulator>=1/60-1e-6;)this.accumulator-=1/60,s+=n,this.springLens(1/60);const l=this.energy;this.energy*=Math.exp(-s/n/60/Ae),this.energy<=Fe&&(this.energy=0,l>0&&!this.lensMoving()&&(this.relaxPending=!0))}this.easeClimb(t),this.energy===0&&!this.impulses.length&&!this.lensMoving()&&(s=0),(this.stepPending||this.impulses.length)&&(s=Math.max(s,1));const h=this.config.reducedMotion||this.relaxPending;return h&&(s=Math.max(s,1)),this.relaxPending=!1,i.run(this,l=>{this.ensureResources(l),s&&(this.simulate(l,s,h),this.fps&&this.fps.s++),e&&this.composite(l)}),this.stepPending=!1,this.dirty=!1,this.frames++,this.config.control==="overlay"&&this.energy===0&&!this.impulses.length&&(this.quiet=!0),!0}easeClimb(t){const e=this.config.drag;e&&(this.climb.x=e.x,this.climb.y=this.cssHeight-e.y);const i=this.climbTarget();this.climb.at=this.config.reducedMotion||!this.climbMoving()?i:i+(this.climb.at-i)*Math.exp(-t/xs)}springLens(t){const e=this.config.lens;if(!e||!this.lensAt)return;const i=e.x+e.width/2,{omega:s,zeta:a}=fs,n=-s*s*(this.lensAt.x-i)-2*a*s*this.lensAt.vx;this.lensAt.vx+=n*t,this.lensAt.x+=this.lensAt.vx*t,this.lensMoving()||(this.lensAt={x:i,vx:0})}ensureResources(t){const e=this.host,i=we(this.cssWidth,this.cssHeight,this.config.control==="overlay"?Bt.cell:void 0);if(!this.state||i.cols!==this.cols||i.rows!==this.rows||i.cell!==this.cell){const s=()=>Lt(t,i.cols,i.rows,t.RGBA32F,t.RGBA,t.FLOAT,t.NEAREST),a={read:s(),write:s()};if(this.state){const n=e.program("surface-resample",wt,Zi);n.bind(),t.uniform1i(n.uniforms.uState,this.state.read.attach(0)),t.uniform1f(n.uniforms.uCell,i.cell),t.uniform1f(n.uniforms.uOldCell,this.cell),e.blit(a.read),ot(t,this.state.read),ot(t,this.state.write)}this.state=a,this.cols=i.cols,this.rows=i.rows,this.cell=i.cell,ot(t,this.curv??void 0),ot(t,this.curvTemp??void 0),this.curv=Lt(t,i.cols,i.rows,t.RGBA16F,t.RGBA,t.HALF_FLOAT,t.LINEAR),this.curvTemp=Lt(t,i.cols,i.rows,t.RGBA32F,t.RGBA,t.FLOAT,t.NEAREST),this.stepPending=!0,this.curvStale=!0}if(this.sdfDirty||!this.sdf){const s=this.canvas.width,a=this.canvas.height;if(!this.mask||this.mask.width!==s||this.mask.height!==a){ot(t,this.mask??void 0);const u=e.ext.formatR;this.mask=Lt(t,s,a,u.internalFormat,u.format,e.ext.halfFloatTexType,t.LINEAR)}const n=e.program("surface-mask",wt,Yi);n.bind();const{rect:h}=this.config,l=this.scale();t.uniform4f(n.uniforms.uRect,(h.x+h.width/2)*l,(this.cssHeight-h.y-h.height/2)*l,h.width/2*l,h.height/2*l),t.uniform1f(n.uniforms.uRadius,Math.min(this.config.radius,h.width/2,h.height/2)*l),e.blit(this.mask),this.sdf=this.jfa.build(this.mask.texture,s,a,this.sdf),this.sdfDirty=!1,this.stepPending=!0}}scale(){return this.canvas.width/this.cssWidth}lensUniform(){const t=this.config.lens;return!t||!this.lensAt?[0,0,0,0]:[this.lensAt.x,this.cssHeight-t.y-t.height/2,t.width/2-Mt.inset,t.height/2-Mt.inset]}simulate(t,e,i){const s=this.host,a=this.state,n=s.program("surface-step",wt,ji);n.bind();const h=n.uniforms,l=Me(Re,this.cell),u=(Ht.courant*this.cell/ds)**2;t.uniform4f(h.uCoef,Ht.courant**2,rs(Ae,l),Ht.viscosity,u),t.uniform2f(h.uCanvas,this.cssWidth,this.cssHeight),t.uniform1f(h.uCell,this.cell),t.uniform1f(h.uDpr,this.scale()),t.uniform1i(h.uSdf,this.sdf.attach(1));const p=this.lensUniform(),b=Math.max(0,this.config.radius-Mt.inset);t.uniform3f(h.uLensShape,b,this.config.lens?Mt.amplitude:0,Mt.falloff),t.uniform4fv(h.uLens,p),t.uniform1f(h.uStill,i?1:0);const d=!this.config.reducedMotion&&this.lensDrawn[2]>0&&p[2]>0?Mt.release:0;for(let f=0;f<e;f++){const r=f===0;t.uniform4fv(h.uLensOld,r?this.lensDrawn:p),t.uniform1f(h.uInject,r?d:0);const x=r?this.impulses.splice(0,es):[];t.uniform1i(h.uImpulseCount,x.length),x.length&&t.uniform4fv(h["uImpulse[0]"],x.flatMap(m=>[m.x,m.y,m.amplitude,m.sigma])),t.uniform1i(h.uState,a.read.attach(0)),s.blit(a.write),[a.read,a.write]=[a.write,a.read]}this.lensDrawn=p,this.curvStale=!0}composite(t,e=null,i){const s=this.host,a=mi(this.config.control,this.config.tone),n=this.config.control==="overlay";if(this.curvStale){const f=s.program("surface-curvature-h",wt,Ki);f.bind(),t.uniform1i(f.uniforms.uState??null,this.state.read.attach(0)),s.blit(this.curvTemp);const r=s.program("surface-curvature-v",wt,Ji);r.bind(),t.uniform1i(r.uniforms.uCurvH??null,this.curvTemp.attach(0)),t.uniform1f(r.uniforms.uCell??null,this.cell),s.blit(this.curv),this.curvStale=!1}const h=s.program("surface-composite",wt,Qi,i??(n?["OVERLAY"]:void 0));h.bind();const l=h.uniforms,{rect:u}=this.config;t.uniform1i(l.uState??null,this.state.read.attach(0)),t.uniform1i(l.uSdf??null,this.sdf.attach(1)),t.uniform1i(l.uDither??null,this.dither.attach(2)),t.uniform1i(l.uCurv??null,this.curv.attach(3)),t.uniform2f(l.uRes??null,this.canvas.width,this.canvas.height),t.uniform1f(l.uDpr??null,this.scale()),t.uniform1f(l.uCell??null,this.cell),t.uniform3f(l.uMeniscus??null,Yt.rise,Yt.length,Yt.pin),t.uniform1f(l.uDepth??null,ps),t.uniform1f(l.uCausticDepth??null,ms),t.uniform1f(l.uRefractCap??null,ss),t.uniform1f(l.uRefractGain??null,as),t.uniform3fv(l.uFill??null,ve(a.fill)),t.uniform3fv(l.uFillLow??null,ve(a.fillLow)),t.uniform4f(l.uFillRect??null,this.cssHeight-u.y-u.height,this.cssHeight-u.y,u.x,u.x+u.width),t.uniform3fv(l.uEnvLow??null,a.envLow),t.uniform3fv(l.uEnvHigh??null,a.envHigh),t.uniform3fv(l.uLights??null,a.lights),t.uniform2f(l.uCaustic??null,a.caustic,this.config.tone==="light"?1:0),t.uniform3fv(l.uAbsorb??null,a.absorb),t.uniform3fv(l.uScatter??null,a.scatter),t.uniform1f(l.uFocus??null,this.config.focus?1:0),t.uniform3fv(l.uRing??null,vi(a.ring)),t.uniform2f(l.uRingBand??null,Le.gap,Le.width);const p=xi(a.text,a.fill);t.uniform2f(l.uBand??null,p.lo,p.hi);const b=this.config.labels.slice(0,vs);t.uniform1i(l.uLabelCount??null,b.length),b.length&&t.uniform4fv(l["uLabels[0]"]??null,b.flatMap(f=>[f.x,this.cssHeight-f.y-f.height,f.x+f.width,this.cssHeight-f.y])),t.uniform4f(l.uClimb??null,this.climb.x,this.climb.y,this.climb.at,cs(u.width,u.height)),t.uniform3f(l.uClimbShape??null,Nt.rise,Nt.length,Nt.floor);const d=n?Math.min(1,Math.max(0,this.config.overlay)):0;t.uniform4f(l.uOverlay??null,Bt.depth,d,Bt.blur,Bt.fade),t.uniform3fv(l.uOverlayTint??null,gi[this.config.tone].tint),s.blit(e)}}const Ns=6;function Be(o,t){const e=o.getBoundingClientRect(),i=t.getBoundingClientRect();return{x:e.left-i.left,y:e.top-i.top,width:e.width,height:e.height}}function De(o,t){if(o==="light"||o==="dark")return o;const{r:e,g:i,b:s}=yi(t.parentElement);return fi(e/255,i/255,s/255)<.179?"dark":"light"}let ys=1;function Vs(o,t,e,i){let s,a=null,n=!1;try{s=new gs({canvas:o,seed:ys++,config:e(),onFrameError:()=>{n=!0,i(!1),a?.destroy()},onContextLost:()=>i(!1),onContextRestored:()=>i(!0)})}catch(r){return console.warn("svelte-fluid: liquid surface unavailable; showing the native control",r),null}let h;const l=()=>{const r=h??o.getBoundingClientRect();s.resize(r.width,r.height,devicePixelRatio),s.setConfig(e())},u=new ResizeObserver(r=>{const x=r.find(m=>m.target===o)?.contentRect;x&&(h={width:x.width,height:x.height}),l()});u.observe(t),u.observe(o);const p=new ResizeObserver(l);try{p.observe(o,{box:"device-pixel-content-box"})}catch{}window.addEventListener("resize",l);const b=new IntersectionObserver(([r])=>s.setVisible(r.isIntersecting));b.observe(t);const d=Ie(r=>s.setConfig({reducedMotion:r}));let f=!1;return a={update(r){f||s.setConfig({...e(),...r})},press(r,x,m){f||s.press(r,x,m)},destroy(){f||(f=!0,u.disconnect(),p.disconnect(),window.removeEventListener("resize",l),b.disconnect(),d(),s.dispose())}},l(),n||f?(a.destroy(),null):(i(!0),a)}function bs(o,t){const e=(t??"").split(",").map(a=>a.trim().toLowerCase()).filter(Boolean);if(!e.length)return!0;const i=o.name.toLowerCase(),s=o.type.toLowerCase();return e.some(a=>a.startsWith(".")?i.endsWith(a):a.endsWith("/*")?s.startsWith(a.slice(0,-1)):s===a)}function qs(o,t,e){const i=[...o].filter(s=>bs(s,t));return e?i:i.slice(0,1)}function Ss(o){return`${o.length} ${o.length===1?"file":"files"} selected`}function Us(o,t,e){if(!o.length)return"";$(t,"onfiles",o);let i=Ss(o);return $(s=>i=e?.(s)||i,"announce",o),i}var ws=new Set(["$$slots","$$events","$$legacy","material","look","cursorMode","shape","size","tone","pinchOff","splatter","pinchSpeedThreshold","gravity","escapeBounds","accent","stiffness","damping","pull","bleed","href","target","rel","type","disabled","onpinchoff","onpointerdown","onkeydown","onfocus","onblur","class","style","children"]),Ms=ke('<a><canvas class="metaball-canvas svelte-1tqrqu7" aria-hidden="true"></canvas> <span class="metaball-label svelte-1tqrqu7"><!></span></a>'),Cs=ke('<button><canvas class="metaball-canvas svelte-1tqrqu7" aria-hidden="true"></canvas> <span class="metaball-label svelte-1tqrqu7"><!></span></button>');function Gs(o,t){ti(t,!0);let e=_(t,"material",3,"water"),i=_(t,"look",3,"glass"),s=_(t,"cursorMode",3,"attract"),a=_(t,"shape",3,"pill"),n=_(t,"size",3,"md"),h=_(t,"tone",3,"auto"),l=_(t,"pinchOff",3,!0),u=_(t,"splatter",3,!0),p=_(t,"pinchSpeedThreshold",3,520),b=_(t,"gravity",3,!1),d=_(t,"escapeBounds",3,!0),f=_(t,"accent",3,void 0),r=_(t,"stiffness",3,1),x=_(t,"damping",3,1),m=_(t,"pull",3,1),S=_(t,"bleed",3,56),w=_(t,"href",3,void 0),R=_(t,"target",3,void 0),k=_(t,"rel",3,void 0),G=_(t,"type",3,"button"),A=_(t,"disabled",3,!1),O=_(t,"class",3,""),z=_(t,"style",3,""),W=oi(t,ws),M=dt(void 0),B=dt(void 0),L=dt(void 0),j=dt(!1),K=dt(!1),X=dt(!1),Q=dt("light"),J=dt(!1),tt="",C=null,V=null,T=null,P=!0,D=!1,U=null,Z=null,ht=0,at=null,st=!0;const Y=[{r:.14,g:.54,b:.96},{r:.08,g:.82,b:.88},{r:.52,g:.32,b:.96},{r:.94,g:.44,b:.24}];function yt(v){if(!v)return;if(typeof v!="string")return v;const g=v.trim().replace(/^#/,"");if(g.length===3){const E=parseInt(g[0]+g[0],16),F=parseInt(g[1]+g[1],16),N=parseInt(g[2]+g[2],16);if(Number.isFinite(E+F+N))return{r:E/255,g:F/255,b:N/255}}else if(g.length===6){const E=parseInt(g.slice(0,2),16),F=parseInt(g.slice(2,4),16),N=parseInt(g.slice(4,6),16);if(Number.isFinite(E+F+N))return{r:E/255,g:F/255,b:N/255}}}const et=Ft(()=>yt(f())),rt=Ft(()=>Math.max(16,Number.isFinite(S())?S():56)),pt=Ft(()=>i()==="mercury"?"#14171d":i()==="gel"?"#ffffff":i()==="fluid"?"#f8f6f0":c(Q)==="dark"?"#f5f2eb":"var(--ink, #1a1814)"),mt=Ft(()=>{if(i()==="mercury")return"linear-gradient(180deg, #f3f6fb 0%, #c8d0dc 52%, #e8ecf2 100%)";if(i()==="gel"){const v=c(et)??{r:.14,g:.54,b:.96},g=Math.round(v.r*255),E=Math.round(v.g*255),F=Math.round(v.b*255);return`linear-gradient(180deg, rgba(${g}, ${E}, ${F}, 0.88), rgba(${Math.round(g*.65)}, ${Math.round(E*.65)}, ${Math.round(F*.72)}, 0.95))`}return i()==="fluid"?"linear-gradient(135deg, #121826, #1b2a44)":c(Q)==="dark"?"rgba(255, 255, 255, 0.14)":"rgba(255, 255, 255, 0.62)"}),nt=Ft(()=>{switch(a()){case"pill":return"999px";case"circle":return"50%";case"squircle":return"16px";case"rounded":return"10px"}});function vt(v){if(c(L)){if(v.tx===0&&v.ty===0&&v.sx===1&&v.sy===1){c(L).style.transform="";return}c(L).style.transform=`translate3d(${v.tx.toFixed(2)}px, ${v.ty.toFixed(2)}px, 0) scale(${v.sx.toFixed(4)}, ${v.sy.toFixed(4)})`}}function xt(){if(!c(M)||!c(B))return{};const v=Be(c(M),c(B)),g=c(K)&&(c(M).matches?.(":focus-visible")??!1);return{material:e(),look:i(),cursorMode:s(),shape:a(),tone:c(Q),pinchOff:l(),splatter:u(),pinchSpeedThreshold:p(),gravity:b(),escapeBounds:d(),accent:c(et),rect:v,stiffness:r(),damping:x(),pull:m(),bleed:c(rt),focus:g,reducedMotion:c(X)}}function ct(){V&&(V.dispose(),V=null),T=null,C?.setFluidSource(null,!1)}function ut(){if(!C||!c(M)||i()!=="fluid"||c(X)){ct();return}if(V&&T){C.setFluidSource(T,P);return}try{const v=document.createElement("canvas"),g=c(M).getBoundingClientRect(),E=Math.max(96,Math.round(g.width*1.25)),F=Math.max(48,Math.round(g.height*1.25));v.width=E,v.height=F;const N=c(et)??{r:.18,g:.58,b:.96},H=new pi({canvas:v,preferSharedContext:!0,config:{simResolution:48,dyeResolution:96,curl:14,viscosity:0,pressureIterations:8,vorticityAdaptive:.5,densityDissipation:.42,velocityDissipation:.28,splatRadius:1.4,splatForce:3400,shading:!1,bloom:!1,sunrays:!1,toneMapping:"neutral",transparent:!1,backColor:{r:14,g:19,b:28},colorful:!1,autoSplatRate:1.4,autoSplatSwirl:160,autoSplatColor:{r:N.r*.26,g:N.g*.26,b:N.b*.26},autoSplatBandWidth:.78,autoSplatBandHeight:.62,initialSplatCount:4,maxFps:D?null:30,paused:!P,pointerInput:!1}});T=v,V=H,C.setFluidSource(v,P)}catch{ct()}}function Vt(){if(c(et))return{r:c(et).r*.34,g:c(et).g*.34,b:c(et).b*.34};const v=Y[ht%Y.length];return ht++,{r:v.r*.36,g:v.g*.36,b:v.b*.36}}function qt(v=!1){if(!C||!c(M)||!c(L)||i()!=="mercury"){(c(J)||tt)&&(tt="",q(J,!1),C?.setTextRelief(null));return}if(c(L).querySelector("svg, img")){tt="",q(J,!1),C.setTextRelief(null);return}const g=c(L).textContent?.trim()??"";if(!g){tt="",q(J,!1),C.setTextRelief(null);return}const E=c(M).getBoundingClientRect();if(E.width<=4||E.height<=4)return;const F=getComputedStyle(c(L)),N=`${F.fontStyle} ${F.fontWeight} ${F.fontSize} ${F.fontFamily}`,H=`${g}|${N}|${F.letterSpacing}|${Math.round(E.width)}x${Math.round(E.height)}`;if(!v&&H===tt)return;tt=H;const gt=Xi({text:g,font:N,letterSpacing:F.letterSpacing!=="normal"?F.letterSpacing:void 0,widthCss:E.width,heightCss:E.height});C.setTextRelief(gt),q(J,!!gt,!0)}function Xe(){return c(M)?((st||!at)&&(at=c(M).getBoundingClientRect(),st=!1),at):null}function Tt(){if(st=!0,!C||!c(B))return;const v=c(B).getBoundingClientRect();v.width>0&&v.height>0&&(C.resize(v.width,v.height,Math.min(window.devicePixelRatio||1,2)),C.setConfig(xt()),qt())}$e(()=>{if(!c(M)||!c(B))return;q(Q,De(h(),c(M)),!0);let v=!1;try{C=new Wi({canvas:c(B),config:xt(),onLabelTransform:vt,onPinchOff:I=>$(t.onpinchoff,"onpinchoff",I),onFrameError:()=>{q(j,!1),ct(),C?.dispose(),C=null},onContextLost:()=>{q(j,!1)},onContextRestored:()=>{v||(q(j,!0),Tt())}}),q(j,!0)}catch(I){console.warn("svelte-fluid: metaball surface unavailable; showing the native button",I),q(j,!1);return}const g=new ResizeObserver(()=>Tt());g.observe(c(M)),g.observe(c(B));const E=I=>{D!==I&&(D=I,V?.setConfig({maxFps:I?null:30}))},F=new IntersectionObserver(([I])=>{P=I.isIntersecting,P&&(st=!0),C?.setVisible(P),V&&(P?V.resume():V.pause()),!P&&D&&(E(!1),C?.leavePointer())});F.observe(c(M));const N=Ie(I=>{q(X,I,!0),C?.setConfig({reducedMotion:I}),I?(vt({tx:0,ty:0,sx:1,sy:1}),ct()):i()==="fluid"&&ut()}),H=()=>{st=!0},gt=I=>{if(!C||!c(M)||!c(B)||!P||A()||c(X))return;const it=Xe();if(!it)return;const kt=c(rt)+8;if(I.clientX>=it.left-kt&&I.clientX<=it.right+kt&&I.clientY>=it.top-kt&&I.clientY<=it.bottom+kt||C.hasActiveBead){const Je=it.left-c(rt),Ze=it.top-c(rt);if(C.setPointerWithViewport(I.clientX-Je,I.clientY-Ze,I.clientX,I.clientY,I.timeStamp),E(!0),V&&it.width>0&&it.height>0){const Rt=(I.clientX-it.left)/it.width,At=1-(I.clientY-it.top)/it.height;if(Rt>=0&&Rt<=1&&At>=0&&At<=1){if(U!==null&&Z!==null){const ne=(Rt-U)*2600,le=(At-Z)*2600;Math.hypot(ne,le)>12&&V.splat(Rt,At,ne,le,Vt())}U=Rt,Z=At}else U=null,Z=null}}else D&&(E(!1),U=null,Z=null,C.leavePointer())},Dt=()=>{U=null,Z=null,(D||C?.hasActiveBead)&&(E(!1),C?.leavePointer(!0))};return window.addEventListener("pointermove",gt,{passive:!0}),window.addEventListener("scroll",H,{passive:!0,capture:!0}),window.addEventListener("resize",Tt,{passive:!0}),window.addEventListener("blur",Dt),document.addEventListener("pointerleave",Dt),Tt(),i()==="fluid"&&!c(X)&&ut(),document.fonts?.ready.then(()=>{v||qt(!0)}),()=>{v=!0,g.disconnect(),F.disconnect(),N(),window.removeEventListener("pointermove",gt),window.removeEventListener("scroll",H,!0),window.removeEventListener("resize",Tt),window.removeEventListener("blur",Dt),document.removeEventListener("pointerleave",Dt),ct(),C?.dispose(),C=null,vt({tx:0,ty:0,sx:1,sy:1})}}),he(()=>{c(M)&&q(Q,De(h(),c(M)),!0)}),he(()=>{e(),i(),s(),a(),c(Q),l(),u(),p(),b(),d(),c(et),r(),x(),m(),c(rt),c(K),c(X),C&&(C.setConfig(xt()),qt(),i()==="fluid"&&!c(X)?ut():ct())});function ie(v){if(v.button===0&&!A()&&C&&c(B)&&c(M)){const g=c(B).getBoundingClientRect(),E=v.pointerType==="pen"?.65+v.pressure*.7:1.05;if(C.impulse(v.clientX-g.left,v.clientY-g.top,E),V){const F=c(M).getBoundingClientRect(),N=Math.min(.95,Math.max(.05,(v.clientX-F.left)/Math.max(1,F.width))),H=Math.min(.95,Math.max(.05,1-(v.clientY-F.top)/Math.max(1,F.height))),gt=Vt();V.splat(N,H,280,140,gt),V.splat(N,H,-220,-160,Vt())}}$(t.onpointerdown,"onpointerdown",v)}function se(v){if((v.key==="Enter"||v.key===" ")&&!v.repeat&&!A()&&C&&c(B)&&c(M)){const g=Be(c(M),c(B));C.impulse(g.x+g.width*.5,g.y+g.height*.5,1)}$(t.onkeydown,"onkeydown",v)}function oe(v){q(K,!0),$(t.onfocus,"onfocus",v)}function ae(v){q(K,!1),$(t.onblur,"onblur",v)}var re=Qe(),Ye=ei(re);{var je=v=>{var g=Ms();fe(g,()=>({href:w(),target:R(),rel:k(),class:`metaball-button metaball-size-${n()??""} metaball-shape-${a()??""} metaball-look-${i()??""} ${O()??""}`,style:z(),onpointerdown:ie,onkeydown:se,onfocus:oe,onblur:ae,...W,[me]:{live:c(j),imprinted:c(j)&&i()==="mercury"&&c(J)},[pe]:{"--mb-bleed":`${c(rt)??""}px`,"--mb-radius":c(nt),"--mb-text":c(pt),"--mb-fallback-bg":c(mt)}}),void 0,void 0,void 0,"svelte-1tqrqu7");var E=Pt(g);bt(E,H=>q(B,H),()=>c(B));var F=ce(E,2),N=Pt(F);de(N,()=>t.children??ue),zt(F),bt(F,H=>q(L,H),()=>c(L)),zt(g),bt(g,H=>q(M,H),()=>c(M)),Ut(v,g)},Ke=v=>{var g=Cs();fe(g,()=>({type:G(),disabled:A(),class:`metaball-button metaball-size-${n()??""} metaball-shape-${a()??""} metaball-look-${i()??""} ${O()??""}`,style:z(),onpointerdown:ie,onkeydown:se,onfocus:oe,onblur:ae,...W,[me]:{live:c(j),imprinted:c(j)&&i()==="mercury"&&c(J)},[pe]:{"--mb-bleed":`${c(rt)??""}px`,"--mb-radius":c(nt),"--mb-text":c(pt),"--mb-fallback-bg":c(mt)}}),void 0,void 0,void 0,"svelte-1tqrqu7");var E=Pt(g);bt(E,H=>q(B,H),()=>c(B));var F=ce(E,2),N=Pt(F);de(N,()=>t.children??ue),zt(F),bt(F,H=>q(L,H),()=>c(L)),zt(g),bt(g,H=>q(M,H),()=>c(M)),Ut(v,g)};si(Ye,v=>{w()?v(je):v(Ke,-1)})}Ut(o,re),ii()}export{Gs as M,Hs as O,Ns as S,ft as a,Is as b,Os as c,De as d,Vs as e,Us as f,_s as g,Ce as h,qs as p,Be as r};
