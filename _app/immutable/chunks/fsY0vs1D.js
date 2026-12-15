import{b as Rt,d as At,e as Lt,g as Ft,h as St,i as se,t as Xt,u as Yt,n as N,S as oe,m as ae,j as it,k as I,l as re,W as ne,o as le,J as he,p as ce,r as ue,w as de}from"./aACHTlLL.js";import{l as fe,h as Et,a as pe,b as me,C as ve,m as xe}from"./B2yUFO50.js";const G={mercury:{label:"Mercury",summary:"High surface tension, fast crisp capillary ringing, and a clean snap-off recoil.",omega0:25,zeta:.14,modeDecayPow:1.5,centroidOmega:22,centroidZeta:.36,pullStrength:.72,pullRadius:.5,repelStrength:.54,pinchThreshold:1.45,recoilGain:1.25,satelliteSize:.34,maxAmp:.22,fillRate:7.5,splatterGain:.74,splatterSpeedMul:1.22,splatterMax:5},water:{label:"Water",summary:"Responsive travelling ripples, supple cursor meniscus, and lively surface tension.",omega0:19,zeta:.18,modeDecayPow:1.6,centroidOmega:17,centroidZeta:.42,pullStrength:.84,pullRadius:.58,repelStrength:.58,pinchThreshold:1.65,recoilGain:1.08,satelliteSize:.38,maxAmp:.25,fillRate:6.2,splatterGain:1,splatterSpeedMul:1,splatterMax:7},jelly:{label:"Jelly",summary:"Elastic low-frequency wobble with generous stretch and bouncy recoil.",omega0:13.5,zeta:.095,modeDecayPow:1.35,centroidOmega:12.5,centroidZeta:.24,pullStrength:.92,pullRadius:.66,repelStrength:.64,pinchThreshold:1.9,recoilGain:1.42,satelliteSize:.42,maxAmp:.27,fillRate:4.6,splatterGain:0,splatterSpeedMul:1.15,splatterMax:0},honey:{label:"Honey",summary:"Thick viscous oozing, long sticky bridge, and syrupy overdamped settling.",omega0:9,zeta:.72,modeDecayPow:1.65,centroidOmega:8.5,centroidZeta:.84,pullStrength:.96,pullRadius:.74,repelStrength:.46,pinchThreshold:2.1,recoilGain:.7,satelliteSize:.36,maxAmp:.21,fillRate:2.8,splatterGain:.14,splatterSpeedMul:1.75,splatterMax:1}},bi=["mercury","water","jelly","honey"],wt={glass:0,mercury:1,gel:2,fluid:3},Si=["pill","circle","squircle","rounded"],Bt=[2,3,4,5];function ye(o,t){return t*Math.sqrt(o*(o-1)*(o+2)/8)}function ge(o,t,e,i=1.6){return e*t*Math.pow(o/2,i)}function H(o,t,e,i,s){const a=Math.min(Math.max(0,s),Math.min(e,i)),n=Math.abs(o)-e+a,h=Math.abs(t)-i+a,l=Math.max(n,0),c=Math.max(h,0);return Math.hypot(l,c)+Math.min(Math.max(n,h),0)-a}function be(o,t,e,i){const s=Math.min(t,e);if(i!==void 0&&Number.isFinite(i)&&i>=0)return Math.min(i,s);switch(o){case"pill":case"circle":return s;case"squircle":return Math.min(18,s*.72);case"rounded":return Math.min(10,s*.48)}}function st(o,t,e,i){const s=o*(i/Math.max(e,1));return Math.atan2(t,s)}function $(o,t,e){const i=v((e-o)/Math.max(1e-6,t-o),0,1);return i*i*(3-2*i)}function v(o,t,e){return o<t?t:o>e?e:o}function ct(o,t,e,i,s){if(s<=0||e<=0)return[o,t];const a=e*e,n=i*i,h=a-n;if(h>1e-6){const u=Math.sqrt(h),d=Math.exp(-i*s),r=Math.cos(u*s),p=Math.sin(u*s),m=o,x=(t+i*o)/u,g=d*(m*r+x*p),b=d*((x*u-m*i)*r-(m*u+x*i)*p);return[g,b]}if(h<-1e-6){const u=Math.sqrt(-h),d=-i+u,r=-i-u,p=(t-r*o)/(2*u),m=(d*o-t)/(2*u),x=Math.exp(d*s),g=Math.exp(r*s);return[p*x+m*g,p*d*x+m*r*g]}const l=Math.exp(-i*s),c=t+i*o,f=l*(o+c*s),y=l*(t-i*c*s);return[f,y]}const jt=520,Se=96,we=3.72076,Mt=Math.round(we*.5*(Se/.0254)),Me=.0047,Ce=16,Te=44,Re=3.2,Ae=Math.round(Mt*2.15);function Ct(o,t){return t>0?o*Math.sqrt(t):0}function Le(o,t,e,i,s){const a=v(i,0,1.5);if(e<=.001||a<=.001){s.ax=0,s.ay=0,s.prox=0;return}const n=Math.hypot(o,t);if(n<=.001){s.ax=0,s.ay=0,s.prox=Math.min(1,a);return}const h=1/(1+Math.pow(n/Te,Re)),c=Ae*v(.45+.55*e,.25,1.8)*a*h,f=n/Math.hypot(n,Ce);s.ax=o/n*c*f,s.ay=t/n*c*f,s.prox=h*Math.min(1,a)}const ut={ax:0,ay:0,prox:0};function Kt(o,t,e,i,s,a,n,h,l){if(o.mass=Math.max(0,o.mass-t/o.lifetime),o.mass<=0)return!1;const c=4,f=t/c,y=v(o.dragScale,.5,4),u=Me*y,d=(1.1+.9*l)*Math.sqrt(y);for(let p=0;p<c;p++){let m=e,x=i,g=0;s&&h>.001&&o.magneticScale>.001&&(Le(a-o.x,n-o.y,h,o.magneticScale,ut),m+=ut.ax,x+=ut.ay,g=15*ut.prox);const b=Math.hypot(o.vx,o.vy),M=Math.exp(-f*(d+g+u*b));o.vx=(o.vx+m*f)*M,o.vy=(o.vy+x*f)*M,o.x+=o.vx*f,o.y+=o.vy*f}const r=1-Math.exp(-t*16);return o.aeroVx+=(o.vx-o.aeroVx)*r,o.aeroVy+=(o.vy-o.aeroVy)*r,!0}function Tt(o){if(!o)return{gx:0,gy:0};if(o===!0)return{gx:0,gy:-Mt};if(typeof o=="number")return Number.isFinite(o)?{gx:0,gy:-Mt*o}:{gx:0,gy:0};const t=Number.isFinite(o.x)?o.x:0,e=Number.isFinite(o.y)?-o.y:0;return{gx:t,gy:e}}const Fe=[1,.72,.46,.28],dt=3.5,Pt=.024,kt=25e-6,De=2,xt=.34,Ee=.095;class Be{material="water";cursorMode="attract";shape="pill";pinchOff=!0;splatter=!0;pinchSpeedThreshold=jt;gravityX=0;gravityY=0;stiffness=1;damping=1;pull=1;reducedMotion=!1;halfW=72;halfH=24;radius=24;bleed=128;a=[0,0,0,0];b=[0,0,0,0];va=[0,0,0,0];vb=[0,0,0,0];cx=0;cy=0;vcx=0;vcy=0;pointerActive=!1;pointerX=0;pointerY=0;ptrVx=0;ptrVy=0;peakSwipeSpeed=0;simTime=0;lastPtrTsMs=null;lastPtrSimTime=0;hoverWeight=0;tetherState="idle";satX=0;satY=0;satRadius=0;satBlendK=0;stretch=0;drawnVolume=0;repelWeight=0;massDeficit=0;splatterCooldown=0;rngState=2654435769;localDrops=[];pendingSpawns=[];externalBeadPortal=!1;pinchCount=0;splatterCount=0;lastPinchEvent=null;areaOffset=0;settled=!0;geomBuf={halfW:72,halfH:24,radius:24};renderSatBuf=[{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0},{x:0,y:0,radius:0,blendK:0}];renderSatVelBuf=[{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}];renderLabelBuf={tx:0,ty:0,sx:1,sy:1};renderSnapBuf={modesA:[0,0,0,0],modesB:[0,0,0,0],centroidX:0,centroidY:0,areaOffset:0,satellites:[],satelliteVelocities:[],label:{tx:0,ty:0,sx:1,sy:1},stretch:0,drawnVolume:0,massDeficit:0,hoverWeight:0,pointerX:0,pointerY:0,pinchCount:0,splatterCount:0,beadMass:0,beadVelX:0,beadVelY:0,settled:!0};constructor(){this.renderSnapBuf.satellites=this.renderSatBuf,this.renderSnapBuf.satelliteVelocities=this.renderSatVelBuf,this.renderSnapBuf.label=this.renderLabelBuf}configure(t,e,i){if(t.material!==void 0&&t.material in G&&(this.material=t.material),(t.cursorMode==="attract"||t.cursorMode==="repel")&&(t.cursorMode!==this.cursorMode&&(this.tetherState="idle",this.stretch=0,this.drawnVolume=0,this.repelWeight=0),this.cursorMode=t.cursorMode),t.shape!==void 0&&(this.shape=t.shape),t.pinchOff!==void 0&&(this.pinchOff=!!t.pinchOff),t.splatter!==void 0&&(this.splatter=!!t.splatter),t.pinchSpeedThreshold!==void 0&&Number.isFinite(t.pinchSpeedThreshold)&&(this.pinchSpeedThreshold=v(t.pinchSpeedThreshold,120,2600)),t.gravity!==void 0){const s=Tt(t.gravity);this.gravityX=s.gx,this.gravityY=s.gy}t.stiffness!==void 0&&Number.isFinite(t.stiffness)&&(this.stiffness=v(t.stiffness,.3,2.5)),t.damping!==void 0&&Number.isFinite(t.damping)&&(this.damping=v(t.damping,.25,3)),t.pull!==void 0&&Number.isFinite(t.pull)&&(this.pull=v(t.pull,0,2)),t.bleed!==void 0&&Number.isFinite(t.bleed)&&(this.bleed=Math.max(8,t.bleed)),e!==void 0&&e>0&&(this.halfW=e),i!==void 0&&i>0&&(this.halfH=i),this.radius=be(this.shape,this.halfW,this.halfH,t.radius),t.reducedMotion!==void 0&&(this.reducedMotion=!!t.reducedMotion,this.reducedMotion&&this.resetStill())}resetStill(){for(let t=0;t<4;t++)this.a[t]=0,this.b[t]=0,this.va[t]=0,this.vb[t]=0;this.cx=0,this.cy=0,this.vcx=0,this.vcy=0,this.satRadius=0,this.satBlendK=0,this.stretch=0,this.drawnVolume=0,this.repelWeight=0,this.massDeficit=0,this.splatterCooldown=0,this.localDrops.length=0,this.pendingSpawns.length=0,this.ptrVx=0,this.ptrVy=0,this.peakSwipeSpeed=0,this.tetherState="idle",this.areaOffset=0,this.settled=!0}impulse(t,e,i=1){if(this.reducedMotion||!Number.isFinite(t)||!Number.isFinite(e))return;const s=v(Number.isFinite(i)?i:1,.15,2.5),a=G[this.material],n=a.omega0*this.stiffness,h=Math.min(1,Math.hypot(t/Math.max(this.halfW,1),e/Math.max(this.halfH,1)));if(h<=.14)this.va[0]+=.16*s*n,this.va[2]-=.06*s*n;else{const l=st(t,e,this.halfW,this.halfH),c=-.17*s*n*(.55+.45*h);this.addModeImpulse(l,c);const f=Math.hypot(t,e)||1,u=-.26*Math.min(this.halfW,this.halfH)*s*a.centroidOmega*.35;this.vcx+=t/f*u,this.vcy+=e/f*u}this.settled=!1}setPointer(t,e,i){if(!Number.isFinite(t)||!Number.isFinite(e))return;const s=this.pointerX,a=this.pointerY;if(this.pointerActive&&!this.reducedMotion){const n=t-s,h=e-a,l=Math.hypot(n,h);let c;i!==void 0&&Number.isFinite(i)&&this.lastPtrTsMs!==null?c=(i-this.lastPtrTsMs)/1e3:c=this.simTime-this.lastPtrSimTime;const f=c>1e-4?v(c,1/240,.08):1/60,y=v(n/f,-3400,3400),u=v(h/f,-3400,3400),d=1-Math.exp(-f/.028);this.ptrVx=v(this.ptrVx+(y-this.ptrVx)*d,-3200,3200),this.ptrVy=v(this.ptrVy+(u-this.ptrVy)*d,-3200,3200);const r=Math.hypot(y,u),p=Math.hypot(this.ptrVx,this.ptrVy),m=Math.max(r*.85,p);if(this.peakSwipeSpeed=Math.max(this.peakSwipeSpeed,m),l>.5){const x=Math.min(this.halfW,this.halfH),g=G[this.material];let b=Number.POSITIVE_INFINITY,M=1;for(let C=1;C<=4;C++){const D=C*.25,E=s+n*D,P=a+h*D,A=H(E,P,this.halfW,this.halfH,this.radius);A<b&&(b=A,M=D)}const L=H(t,e,this.halfW,this.halfH,this.radius);if(b<x*.9){const C=s+n*M,D=a+h*M,E=v(l/Math.max(x,12),0,1.3)*.028*g.omega0*this.stiffness*this.pull,P=st(C,D,this.halfW,this.halfH),A=this.cursorMode==="repel"?-1:1;this.va[0]+=A*E*Math.cos(2*P),this.vb[0]+=A*E*Math.sin(2*P),this.va[1]+=A*E*.65*Math.cos(3*P),this.vb[1]+=A*E*.65*Math.sin(3*P)}const w=this.pinchSpeedThreshold*g.splatterSpeedMul,R=b<=x*.42&&L>b+2&&L>-x*.15;if(this.cursorMode==="attract"&&this.pinchOff&&this.splatter&&this.pull>.05&&R&&m>=w&&this.drawnVolume<xt&&this.splatterCooldown<=0){const C=v(M+.22,.25,1),D=s+n*C,E=a+h*C;this.emitRimSplatter(D,E,y,u,m),this.tetherState="pinched",this.drawnVolume=0,this.stretch=0}}}this.pointerX=t,this.pointerY=e,this.pointerActive=!0,this.lastPtrSimTime=this.simTime,i!==void 0&&Number.isFinite(i)&&(this.lastPtrTsMs=i),(!this.settled||this.isPointerWithinReach(t,e))&&(this.settled=!1)}isPointerWithinReach(t,e){const i=G[this.material],s=Math.max(8,Math.min(this.halfW,this.halfH)),a=Math.min(s*i.pinchThreshold,Math.max(16,this.bleed-6)),n=this.cursorMode==="repel"?s*1.2:a*1.18;return H(t,e,this.halfW,this.halfH,this.radius)<n}setExternalBeadPortal(t){this.externalBeadPortal=t,t&&this.localDrops.length>0&&(this.localDrops.length=0)}leavePointer(){this.pointerActive&&this.tetherState==="attached"&&this.stretch>.18&&!this.reducedMotion&&this.injectSnapRecoil(this.pointerX,this.pointerY,this.stretch*.72,!1,0),this.pointerActive=!1,this.lastPtrTsMs=null,this.tetherState="idle",this.stretch=0,this.drawnVolume=0,this.settled=!1}consumePinchOff(){const t=this.lastPinchEvent;return this.lastPinchEvent=null,t}consumeDropletSpawns(){if(this.pendingSpawns.length===0)return[];const t=this.pendingSpawns.slice();return this.pendingSpawns.length=0,t}step(t){const e=v(Number.isFinite(t)?t:0,0,.05);if(e<=0)return;if(this.reducedMotion){this.resetStill();return}this.simTime+=e,this.splatterCooldown>0&&(this.splatterCooldown=Math.max(0,this.splatterCooldown-e));const i=G[this.material],s=Math.max(8,Math.min(this.halfW,this.halfH)),a=i.omega0*this.stiffness,n=i.zeta*this.damping,h=Math.hypot(this.ptrVx,this.ptrVy),l=Math.min(s*i.pinchThreshold,Math.max(16,this.bleed-6)),c=this.pointerActive?H(this.pointerX,this.pointerY,this.halfW,this.halfH,this.radius):Number.POSITIVE_INFINITY,f=this.pointerActive&&c<l*1.15?1:0,y=1-Math.exp(-e*12);this.hoverWeight+=(f-this.hoverWeight)*y;let u=this.satX,d=this.satY,r=0,p=0,m=0,x=0,g=0;if(this.pointerActive&&this.pull>.001)if(this.cursorMode==="attract"){const S=l*.42;if(this.tetherState==="pinched"&&c<=S&&(this.tetherState="idle"),this.tetherState!=="pinched"){if(c<=l)this.tetherState="attached";else if(this.tetherState==="attached")if(this.pinchOff){if(this.drawnVolume>=xt&&h<=this.pinchSpeedThreshold*1.35)this.injectSnapRecoil(this.pointerX,this.pointerY,.72+.35*this.drawnVolume,!0,this.drawnVolume),this.tetherState="pinched";else{const T=Math.max(h,this.peakSwipeSpeed),z=this.pinchSpeedThreshold*i.splatterSpeedMul;this.splatter&&T>=z&&this.splatterCooldown<=0?this.emitRimSplatter(this.pointerX,this.pointerY,this.ptrVx,this.ptrVy,T):this.injectSnapRecoil(this.pointerX,this.pointerY,.42,!1,0),this.tetherState="idle"}this.drawnVolume=0,this.stretch=0}else this.tetherState="idle",this.drawnVolume=0,this.stretch=0}if(this.tetherState==="attached"){const F=Math.max(0,c)/Math.max(1,l);this.stretch=v(F,0,1);const T=1/(1+Math.pow(h/Math.max(120,this.pinchSpeedThreshold*.85),2.4));if(c>-s*.55){const X=i.fillRate*T*(.48+.52*this.stretch);this.drawnVolume=v(this.drawnVolume+e*X,0,1)}else this.drawnVolume*=Math.exp(-e*4);const z=s*i.satelliteSize*v(.65+.35*this.pull,.3,1.35),_=$(-s*.65,s*.15,c),Y=this.pinchOff?.54+.46*Math.sqrt(this.drawnVolume):1;let j=this.pointerX,K=this.pointerY,B=Math.max(0,c);if(c>0){const{nx:X,ny:mt,edgeX:vt,edgeY:ie}=this.closestBoundary(this.pointerX,this.pointerY,c);if(this.pinchOff){const ht=Math.min(l*.86,Math.max(10,this.bleed-12));B=Math.min(c,ht)}else{const ht=Math.min(s*.72*v(this.pull,.25,1.5),Math.max(8,this.bleed-14));B=ht*(1-Math.exp(-c/Math.max(10,ht)))}j=vt+X*B,K=ie+mt*B}if(u=j,d=K,this.pinchOff){r=z*Y*(.58+.42*_)*(1-.16*$(.75,1,this.stretch));const X=4.6*(1-.86*$(.6,1,this.stretch)),mt=Math.max(0,B-r+X)*3.05,vt=s*i.pullRadius*v(this.pull,.2,1.6)*_*(1-.35*$(.68,1,this.stretch));p=Math.max(vt,mt)}else{r=z*(.6+.4*_);const X=Math.max(0,B-r+5.5)*3.15;p=Math.max(s*i.pullRadius*v(this.pull,.2,1.6)*_,X)}const rt=i.pullStrength*this.pull*.22*(1-.35*this.stretch),et=Math.hypot(this.pointerX,this.pointerY)||1,Dt=Math.min(s*.34,et*rt);m=this.pointerX/et*Dt,x=this.pointerY/et*Dt;const nt=st(this.pointerX,this.pointerY,this.halfW,this.halfH),lt=.055*this.stretch*this.pull*a*a*e;this.va[0]+=lt*Math.cos(2*nt),this.vb[0]+=lt*Math.sin(2*nt),this.va[1]+=lt*.5*Math.cos(3*nt),this.vb[1]+=lt*.5*Math.sin(3*nt)}else this.stretch=0,this.drawnVolume*=Math.exp(-e*9),this.drawnVolume<1e-4&&(this.drawnVolume=0),u=0,d=0}else{const S=s*1.15;if(c<S){const F=1-$(-s*.35,S,c);if(F>.002){g=F*v(this.pull,0,1.8),u=this.pointerX,d=this.pointerY,r=s*(.48+.26*i.repelStrength)*v(.7+.3*this.pull,.3,1.5)*$(0,.14,F),p=-Math.max(.15,s*.42*F*v(this.pull,.2,1.6));const T=Math.hypot(this.pointerX,this.pointerY)||1,z=Math.min(s*.26,s*.28*F*i.repelStrength*this.pull);m=-(this.pointerX/T)*z,x=-(this.pointerY/T)*z}}this.stretch=0,this.drawnVolume=0}else this.stretch=0,this.drawnVolume*=Math.exp(-e*9),this.drawnVolume<1e-4&&(this.drawnVolume=0),this.cursorMode==="attract"&&(u=0,d=0);const b=this.tetherState==="pinched"?1-Math.exp(-e*42):1-Math.exp(-e*24);r>.01&&this.satRadius<=.01?(this.satX=u,this.satY=d):(this.satX+=(u-this.satX)*b,this.satY+=(d-this.satY)*b),this.satRadius+=(r-this.satRadius)*b,this.satBlendK+=(p-this.satBlendK)*b,this.repelWeight+=(g-this.repelWeight)*b;let M=0,L=0;for(let S=0;S<4;S++){const F=Bt[S],T=ye(F,a),z=ge(F,a,n,i.modeDecayPow),[_,Y]=ct(this.a[S],this.va[S],T,z,e),[j,K]=ct(this.b[S],this.vb[S],T,z,e),B=i.maxAmp/(1+.28*S);this.a[S]=v(_,-B,B),this.b[S]=v(j,-B,B),this.va[S]=v(Y,-B*T*2.4,B*T*2.4),this.vb[S]=v(K,-B*T*2.4,B*T*2.4);const rt=this.a[S]*this.a[S]+this.b[S]*this.b[S],et=(this.va[S]*this.va[S]+this.vb[S]*this.vb[S])/Math.max(1,T*T);L+=rt,M+=rt+et}const w=i.centroidOmega*Math.sqrt(this.stiffness),R=i.centroidZeta*this.damping*w,[C,D]=ct(this.cx-m,this.vcx,w,R,e),[E,P]=ct(this.cy-x,this.vcy,w,R,e),A=Math.min(s*.45,Math.max(4,this.bleed*.3));this.cx=v(m+C,-A,A),this.cy=v(x+E,-A,A),this.vcx=D,this.vcy=P;let q=0;for(let S=this.localDrops.length-1;S>=0;S--){const F=this.localDrops[S];if(!Kt(F,e,this.gravityX,this.gravityY,this.pointerActive,this.pointerX,this.pointerY,this.pull,i.zeta)){this.localDrops.splice(S,1);continue}q+=F.mass}this.massDeficit>0&&(this.massDeficit*=Math.exp(-e*4.8),this.massDeficit<1e-4&&(this.massDeficit=0));const k=Math.exp(-e*14);this.ptrVx*=k,this.ptrVy*=k,this.peakSwipeSpeed*=Math.exp(-e*18);const O=-.25*s*L,U=.11*s*this.repelWeight*i.repelStrength,V=-s*.52*this.massDeficit;this.areaOffset=O+U+V;const W=(this.cx*this.cx+this.cy*this.cy)/(s*s)+(this.vcx*this.vcx+this.vcy*this.vcy)/Math.max(1,s*s*w*w),at=Math.abs(this.satRadius-r)/s+Math.abs(this.satBlendK-p)/s+Math.abs(this.hoverWeight-f),tt=M+W+at+q+this.massDeficit;tt<kt&&!this.pointerActive&&this.satRadius<.05&&this.localDrops.length===0&&this.massDeficit===0?this.resetStill():this.settled=tt<kt&&Math.abs(this.hoverWeight-f)<.001&&this.localDrops.length===0&&this.massDeficit===0}closestBoundary(t,e,i){const a=H(t+.5,e,this.halfW,this.halfH,this.radius)-H(t-.5,e,this.halfW,this.halfH,this.radius),n=H(t,e+.5,this.halfW,this.halfH,this.radius)-H(t,e-.5,this.halfW,this.halfH,this.radius),h=Math.hypot(a,n)||1,l=a/h,c=n/h;return{nx:l,ny:c,edgeX:t-l*i,edgeY:e-c*i}}nextRand(){let t=this.rngState|0;return t^=t<<13,t^=t>>>17,t^=t<<5,this.rngState=t,(t>>>0)/4294967296}recordDroplet(t){if(this.pendingSpawns.push(t),!this.externalBeadPortal){if(this.localDrops.length>=3){const e=this.localDrops.findIndex(i=>i.kind!=="bead");this.localDrops.splice(e>=0?e:0,1)}this.localDrops.push({kind:t.kind,x:t.x,y:t.y,vx:t.vx,vy:t.vy,aeroVx:t.vx,aeroVy:t.vy,baseRadius:t.radius,mass:1,lifetime:t.lifetime,magneticScale:t.magneticScale,dragScale:t.dragScale})}}emitRimSplatter(t,e,i,s,a){const n=G[this.material],h=n.omega0*this.stiffness,l=Math.max(8,Math.min(this.halfW,this.halfH)),c=st(t,e,this.halfW,this.halfH),f=H(t,e,this.halfW,this.halfH,this.radius),{nx:y,ny:u,edgeX:d,edgeY:r}=this.closestBoundary(t,e,f);this.splatterCooldown=Ee,this.satBlendK=0,this.satRadius=0;const p=Math.hypot(i,s)||1,m=i/p,x=s/p,g=m*.78+y*.36,b=x*.78+u*.36,M=Math.hypot(g,b)||1,L=g/M,w=b/M,R=-w,C=L,D=this.pinchSpeedThreshold*n.splatterSpeedMul,E=v((a-D)/Math.max(220,this.pinchSpeedThreshold),0,2.2);if(n.splatterGain<=.01||n.splatterMax<=0){this.addModeImpulse(c,-.26*n.recoilGain*h*(.75+.35*E));const k=.24*l*n.centroidOmega*.35;this.vcx+=L*k,this.vcy+=w*k,this.settled=!1;return}this.addModeImpulse(c,-.18*n.recoilGain*h*(.65+.3*E));const P=Math.round((1.6+E*2.6)*n.splatterGain),A=v(P,1,n.splatterMax),q=v(a*.42,240,1150);for(let k=0;k<A;k++){const O=this.nextRand(),U=this.nextRand(),V=this.nextRand(),W=(A>1?k/(A-1)-.5:0)*.62+(O-.5)*.24,at=Math.cos(W),tt=Math.sin(W),S=L*at-w*tt,F=L*tt+w*at,T=v(2.1+U*2.2*(this.material==="honey"?1.15:1),1.9,4.8),z=.72+(1-(T-1.9)/3)*.52+V*.22,_=q*z,Y=(O-.5)*Math.min(12,l*.45),j=d+y*(T+2.5)+R*Y,K=r+u*(T+2.5)+C*Y;this.recordDroplet({kind:"splatter",x:j,y:K,vx:S*_,vy:F*_,radius:T,lifetime:.68+V*.48,magneticScale:.22,dragScale:v(7.2/T,1.1,3)}),this.splatterCount++}this.massDeficit=v(this.massDeficit+A*.011,0,.16),this.settled=!1}injectSnapRecoil(t,e,i,s,a=1){const n=G[this.material],h=n.omega0*this.stiffness,l=st(t,e,this.halfW,this.halfH),c=n.recoilGain*v(i,.2,1.5)*v(.6+.4*this.pull,.3,1.6);this.addModeImpulse(l,-.24*c*h);const f=Math.hypot(t,e)||1,y=Math.min(this.halfW,this.halfH),u=-.45*y*c*n.centroidOmega*.45;if(this.vcx+=t/f*u,this.vcy+=e/f*u,this.satBlendK=0,this.satRadius=0,s){const d=this.satX||t*.85,r=this.satY||e*.85,p=t/f*y*1.9+this.ptrVx*.38,m=e/f*y*1.9+this.ptrVy*.38,x=Math.sqrt(v(a,xt,1)),g=Math.max(4.5,y*n.satelliteSize*.86*x);this.recordDroplet({kind:"bead",x:d,y:r,vx:p,vy:m,radius:g,lifetime:De,magneticScale:1,dragScale:1});const b=H(d,r,this.halfW,this.halfH,this.radius),{nx:M,ny:L,edgeX:w,edgeY:R}=this.closestBoundary(d,r,Math.max(0,b)),C=d-w,D=r-R;if(Math.hypot(C,D)>4){const A=-L,q=M,k=a>=.58?2:1;for(let O=0;O<k;O++){const U=k===2?O===0?.36:.64:.48,V=(this.nextRand()-.5)*3,W=v(g*(O===0?.34:.25),2,3.8);this.recordDroplet({kind:"satellite",x:w+C*U+A*V,y:R+D*U+q*V,vx:p*(.28+.14*U)+A*V*18,vy:m*(.28+.14*U)+q*V*18,radius:W,lifetime:1.05+.25*O,magneticScale:.45,dragScale:v(7.2/W,1.3,2.8)})}}const P=g*g/Math.max(120,this.halfW*this.halfH);this.massDeficit=v(this.massDeficit+P*1.15,0,.16),this.pinchCount++,this.lastPinchEvent={angle:l,count:this.pinchCount,x:d,y:r,vx:p,vy:m,radius:g}}this.settled=!1}addModeImpulse(t,e){for(let i=0;i<4;i++){const s=Bt[i],a=Fe[i];this.va[i]+=e*a*Math.cos(s*t),this.vb[i]+=e*a*Math.sin(s*t)}}readRenderState(){const t=this.renderSnapBuf;for(let n=0;n<4;n++)t.modesA[n]=this.a[n],t.modesB[n]=this.b[n];t.centroidX=this.cx,t.centroidY=this.cy,t.areaOffset=this.areaOffset,this.renderSatBuf[0].x=this.satX,this.renderSatBuf[0].y=this.satY,this.renderSatBuf[0].radius=this.satRadius,this.renderSatBuf[0].blendK=this.satBlendK,this.renderSatVelBuf[0].x=0,this.renderSatVelBuf[0].y=0;for(let n=0;n<3;n++){const h=this.localDrops[n],l=this.renderSatBuf[n+1],c=this.renderSatVelBuf[n+1];l.x=h?.x??0,l.y=h?.y??0,l.radius=h?Ct(h.baseRadius,h.mass):0,l.blendK=0,c.x=h?.aeroVx??0,c.y=h?.aeroVy??0}const e=this.reducedMotion?0:v(this.cx*.28,-dt,dt),i=this.reducedMotion?0:v(-this.cy*.28,-dt,dt),s=this.reducedMotion?0:v(this.a[0]*.14,-Pt,Pt);this.renderLabelBuf.tx=Math.abs(e)<.02?0:e,this.renderLabelBuf.ty=Math.abs(i)<.02?0:i,this.renderLabelBuf.sx=Math.abs(s)<5e-4?1:1+s,this.renderLabelBuf.sy=Math.abs(s)<5e-4?1:1-s;const a=this.localDrops[0];return t.stretch=this.stretch,t.drawnVolume=this.drawnVolume,t.massDeficit=this.massDeficit,t.hoverWeight=this.hoverWeight,t.pointerX=this.pointerX,t.pointerY=this.pointerY,t.pinchCount=this.pinchCount,t.splatterCount=this.splatterCount,t.beadMass=a?.mass??0,t.beadVelX=a?.aeroVx??0,t.beadVelY=a?.aeroVy??0,t.settled=this.settled,t}snapshot(){const t=this.readRenderState();return{modesA:[t.modesA[0],t.modesA[1],t.modesA[2],t.modesA[3]],modesB:[t.modesB[0],t.modesB[1],t.modesB[2],t.modesB[3]],centroidX:t.centroidX,centroidY:t.centroidY,areaOffset:t.areaOffset,satellites:[{...t.satellites[0]},{...t.satellites[1]},{...t.satellites[2]},{...t.satellites[3]}],satelliteVelocities:[{...t.satelliteVelocities[0]},{...t.satelliteVelocities[1]},{...t.satelliteVelocities[2]},{...t.satelliteVelocities[3]}],label:{...t.label},stretch:t.stretch,drawnVolume:t.drawnVolume,massDeficit:t.massDeficit,hoverWeight:t.hoverWeight,pointerX:t.pointerX,pointerY:t.pointerY,pinchCount:t.pinchCount,splatterCount:t.splatterCount,beadMass:t.beadMass,beadVelX:t.beadVelX,beadVelY:t.beadVelY,settled:t.settled}}getGeometry(){return this.geomBuf.halfW=this.halfW,this.geomBuf.halfH=this.halfH,this.geomBuf.radius=this.radius,this.geomBuf}getPinchCount(){return this.pinchCount}get hasActiveBead(){return this.localDrops.length>0}get isSettled(){return this.settled}}const Q=24,$t=`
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
`,Jt=`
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
`;function Zt(o){const t=o.imprintText?`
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
`}const Pe=`#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main () {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,ke=`#version 300 es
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
// 0=glass, 1=mercury, 2=gel, 3=fluid. The engine defines LOOK so only that
// look's branch survives: the 4-look shader links ~3x slower (cold glass:
// ~115-170 ms vs ~41 ms) for no per-pixel gain.
#ifdef LOOK
const int uLook = LOOK;
#else
uniform int uLook;
#endif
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

${$t}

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

${Jt}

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

	${Zt({imprintText:!0,fluidUvExpr:"clamp((p - uCentroid) / (2.0 * max(uBodyHalf * 1.12, vec2(12.0))) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.01), vec2(0.99))",edgeHairlinePx:"2.4",glassCenterAlphaLight:"0.24",glassCenterAlphaDark:"0.30"})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`,Qt=`#version 300 es
layout(location = 0) in vec2 aPosition;

uniform vec2 uCanvasSize;
uniform vec4 uDropPosRad[${Q}]; // (cx, cy, radius, halfSpan) in CSS px (y UP)
uniform vec2 uDropVel[${Q}];    // smoothed aerodynamic velocity (CSS px/s, y UP)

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
`,te=`#version 300 es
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

${$t}
${Jt}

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

	${Zt({imprintText:!1,fluidUvExpr:"clamp(q / max(2.2 * r, 4.0) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.02), vec2(0.98))",edgeHairlinePx:"2.0",glassCenterAlphaLight:"0.28",glassCenterAlphaDark:"0.34"})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`,ze=2,yt=128,Ie=1800;function zt(o,t){return Math.min(t,Math.max(yt,Math.ceil(o/yt)*yt))}class Oe{canvas=null;hostAdapter=null;host=null;programWrap=null;fluidTexture=null;unsubscribe=null;graceTimer=null;drops=[];pointerActive=!1;pointerX=0;pointerY=0;lastNow=0;elapsed=0;boxLeft=-9999;boxTop=-9999;boxW=0;boxH=0;dpr=1;viewW=1280;viewH=800;hidden=!0;resizeBound=!1;lost=!1;disposed=!1;dropPosRad=new Float32Array(Q*4);dropVel=new Float32Array(Q*2);get active(){return this.drops.length>0}setPointer(t,e){!Number.isFinite(t)||!Number.isFinite(e)||(this.pointerX=t,this.pointerY=e,this.pointerActive=!0)}leavePointer(){this.pointerActive=!1}spawn(t){if(this.disposed||typeof document>"u"||!document.body)return!1;this.clearGraceTimer();const e=Tt(t.gravity),i={x:t.x,y:t.y,vx:t.vx,vy:t.vy,aeroVx:t.vx,aeroVy:t.vy,baseRadius:t.radius,mass:1,lifetime:t.lifetime&&t.lifetime>.1?t.lifetime:ze,magneticScale:t.magneticScale??1,dragScale:t.dragScale??1,look:t.look,material:t.material,tone:t.tone,accent:{...t.accent},gx:e.gx,gy:-e.gy,pull:t.pull,fluidSource:t.fluidSource};return this.drops.length>=Q&&this.drops.shift(),this.drops.push(i),this.ensureMounted()?(this.hidden&&this.canvas&&(this.canvas.style.visibility="visible",this.hidden=!1),this.startLoop(),!0):(this.drops.length=0,!1)}updateDefaults(t,e){const i=Tt(t);for(const s of this.drops)s.gx=i.gx,s.gy=-i.gy,s.pull=e}dispose(){this.disposed||(this.disposed=!0,this.drops.length=0,this.teardown())}onViewportResize=()=>{typeof window>"u"||(this.viewW=window.innerWidth||1280,this.viewH=window.innerHeight||800,this.dpr=Math.min(window.devicePixelRatio||1,1.5))};clearGraceTimer(){this.graceTimer!==null&&(clearTimeout(this.graceTimer),this.graceTimer=null)}ensureMounted(){if(this.canvas&&this.host)return!0;try{this.onViewportResize(),typeof window<"u"&&!this.resizeBound&&(window.addEventListener("resize",this.onViewportResize,{passive:!0}),this.resizeBound=!0);const t=document.createElement("canvas");t.setAttribute("aria-hidden","true"),t.style.cssText="position:fixed;top:0;left:0;pointer-events:none;z-index:9999;will-change:transform;display:block;visibility:visible;",document.body.appendChild(t);const e={canvas:t,onContextLost:()=>{this.lost=!0,this.fluidTexture=null,this.programWrap=null},onContextRestored:()=>{this.lost=!1}};return this.host=Rt(e),this.canvas=t,this.hostAdapter=e,this.hidden=!1,this.boxW=0,this.boxH=0,this.boxLeft=-9999,this.boxTop=-9999,!0}catch{return this.teardown(),!1}}startLoop(){this.unsubscribe||this.disposed||(this.lastNow=0,this.unsubscribe=At(this.onFrame,()=>this.teardown()))}enterIdleGrace(){this.unsubscribe?.(),this.unsubscribe=null,this.canvas&&!this.hidden&&(this.canvas.style.visibility="hidden",this.hidden=!0),this.clearGraceTimer(),this.disposed||(this.graceTimer=setTimeout(()=>{this.graceTimer=null,this.drops.length===0&&this.teardown()},Ie))}teardown(){this.clearGraceTimer(),this.unsubscribe?.(),this.unsubscribe=null,this.resizeBound&&typeof window<"u"&&(window.removeEventListener("resize",this.onViewportResize),this.resizeBound=!1);const t=this.host?.gl;this.fluidTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.fluidTexture),this.fluidTexture=null,this.programWrap=null,this.hostAdapter&&(Lt(this.hostAdapter),this.hostAdapter=null),this.host=null,this.canvas&&(this.canvas.remove(),this.canvas=null),this.hidden=!0,this.boxW=0,this.boxH=0}onFrame=t=>{const e=this.lastNow?Math.min((t-this.lastNow)/1e3,.05):.016666666666666666;if(this.lastNow=t,this.elapsed+=e,this.drops.length===0||!this.canvas||!this.host||!this.hostAdapter){this.enterIdleGrace();return}const i=this.viewW,s=this.viewH;for(let w=this.drops.length-1;w>=0;w--){const R=this.drops[w],C=G[R.material];(!Kt(R,e,R.gx,R.gy,this.pointerActive,this.pointerX,this.pointerY,R.pull,C.zeta)||R.y>s+120||R.y<-220||R.x<-220||R.x>i+220)&&this.drops.splice(w,1)}if(this.drops.length===0){this.enterIdleGrace();return}let a=Number.POSITIVE_INFINITY,n=Number.POSITIVE_INFINITY,h=Number.NEGATIVE_INFINITY,l=Number.NEGATIVE_INFINITY;for(const w of this.drops){const R=Ct(w.baseRadius,w.mass),C=Math.max(24,R*3.4+18);a=Math.min(a,w.x-C),n=Math.min(n,w.y-C),h=Math.max(h,w.x+C),l=Math.max(l,w.y+C)}const c=Math.max(0,Math.floor(a)),f=Math.max(0,Math.floor(n)),y=Math.min(i,Math.ceil(h)),u=Math.min(s,Math.ceil(l)),d=Math.max(16,y-c),r=Math.max(16,u-f),p=Math.min(i,Math.max(this.boxW,zt(d,i))),m=Math.min(s,Math.max(this.boxH,zt(r,s))),x=Math.max(0,Math.min(i-p,c)),g=Math.max(0,Math.min(s-m,f)),{width:b,height:M}=Ft(p,m,this.dpr);if((this.canvas.width!==b||this.canvas.height!==M)&&(this.canvas.width=b,this.canvas.height=M),(p!==this.boxW||m!==this.boxH)&&(this.canvas.style.width=`${p}px`,this.canvas.style.height=`${m}px`,this.boxW=p,this.boxH=m),(x!==this.boxLeft||g!==this.boxTop)&&(this.canvas.style.transform=`translate3d(${x}px, ${g}px, 0)`,this.boxLeft=x,this.boxTop=g),this.lost)return;this.host.run(this.hostAdapter,w=>this.draw(w,x,g,p,m,b,M))&&this.host.present(this.hostAdapter)};draw(t,e,i,s,a,n,h){const l=this.host,c=Math.min(Q,this.drops.length);if(!l||c===0)return;const f=this.drops[this.drops.length-1];this.programWrap||(this.programWrap=l.program("metaball-droplet-instanced",Qt,te));const y=this.programWrap;t.useProgram(y.program),t.enable(t.SCISSOR_TEST),t.scissor(0,0,n,h),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.disable(t.SCISSOR_TEST),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);const u=y.uniforms;u.uCanvasSize&&t.uniform2f(u.uCanvasSize,s,a),u.uDpr&&t.uniform1f(u.uDpr,this.dpr),u.uLook&&t.uniform1i(u.uLook,wt[f.look]),u.uTone&&t.uniform1f(u.uTone,f.tone==="dark"?1:0),u.uAccent&&t.uniform3f(u.uAccent,f.accent.r,f.accent.g,f.accent.b),u.uPointer&&t.uniform2f(u.uPointer,this.pointerX-e,a-(this.pointerY-i)),u.uHover&&t.uniform1f(u.uHover,this.pointerActive?1:0),u.uTime&&t.uniform1f(u.uTime,this.elapsed);for(let r=0;r<c;r++){const p=this.drops[r],m=Ct(p.baseRadius,p.mass),x=Math.max(22,m*3.4+16),g=p.x-e,b=a-(p.y-i),M=r*4;this.dropPosRad[M]=g,this.dropPosRad[M+1]=b,this.dropPosRad[M+2]=m,this.dropPosRad[M+3]=x;const L=r*2;this.dropVel[L]=p.aeroVx,this.dropVel[L+1]=-p.aeroVy}u["uDropPosRad[0]"]?t.uniform4fv(u["uDropPosRad[0]"],this.dropPosRad):u.uDropPosRad&&t.uniform4fv(u.uDropPosRad,this.dropPosRad),u["uDropVel[0]"]?t.uniform2fv(u["uDropVel[0]"],this.dropVel):u.uDropVel&&t.uniform2fv(u.uDropVel,this.dropVel);let d=0;if(f.look==="fluid"&&f.fluidSource&&f.fluidSource.width>0&&f.fluidSource.height>0&&(this.fluidTexture||(this.fluidTexture=St(t,0)),this.fluidTexture)){t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.fluidTexture);try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,f.fluidSource),d=1}catch{d=0}}u.uFluidTex&&t.uniform1i(u.uFluidTex,0),d===0&&(t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null)),u.uHasFluidTex&&t.uniform1f(u.uHasFluidTex,d),t.drawElementsInstanced(t.TRIANGLES,6,t.UNSIGNED_SHORT,0,c),t.disable(t.BLEND)}}const It={glass:{r:.42,g:.72,b:.98},mercury:{r:.84,g:.9,b:.98},gel:{r:.14,g:.54,b:.96},fluid:{r:.22,g:.62,b:.96}},He={pill:0,circle:1,squircle:2,rounded:3};function Ne(o,t){return o.x===t.x&&o.y===t.y&&o.width===t.width&&o.height===t.height}function Ve(o,t){return o===t?!0:typeof o=="object"&&typeof t=="object"?o.x===t.x&&o.y===t.y:!1}function _e(o,t){return o.r===t.r&&o.g===t.g&&o.b===t.b}function Ue(o,t){return Math.abs(o.tx-t.tx)<.01&&Math.abs(o.ty-t.ty)<.01&&Math.abs(o.sx-t.sx)<4e-4&&Math.abs(o.sy-t.sy)<4e-4}class wi{canvas;options;hostAdapter;host;physics=new Be;portal=new Oe;config;customAccent=!1;cssWidth=220;cssHeight=132;dpr=1;dirty=!0;visible=!0;lost=!1;failed=!1;disposed=!1;frames=0;elapsed=0;lastNow=0;unsubscribe=null;lastLabel={tx:0,ty:0,sx:1,sy:1};fluidSource=null;fluidTexture=null;fluidLive=!1;fluidIdleGate=se(30);textReliefSource=null;textReliefTexture=null;textReliefDirty=!1;programWrap=null;hasCanvasOrigin=!1;canvasOriginX=0;canvasOriginY=0;fps=null;satUniform=new Float32Array(16);satVelUniform=new Float32Array(8);constructor(t){this.options=t,this.canvas=t.canvas;const e=t.config??{},i=e.look??"glass";this.customAccent=e.accent!==void 0,this.config={material:e.material??"water",look:i,cursorMode:e.cursorMode??"attract",shape:e.shape??"pill",tone:e.tone??"light",pinchOff:e.pinchOff??!0,splatter:e.splatter??!0,pinchSpeedThreshold:e.pinchSpeedThreshold??jt,gravity:e.gravity??!1,escapeBounds:e.escapeBounds??!0,accent:e.accent?{...e.accent}:{...It[i]},rect:e.rect?{...e.rect}:{x:56,y:56,width:132,height:44},radius:e.radius,stiffness:e.stiffness??1,damping:e.damping??1,pull:e.pull??1,bleed:e.bleed??56,focus:e.focus??!1,reducedMotion:e.reducedMotion??!1},this.syncPhysicsConfig(),this.hostAdapter={canvas:this.canvas,onContextLost:()=>this.handleContextLost(),onContextRestored:()=>this.handleContextRestored()},this.host=Rt(this.hostAdapter);try{this.host.prefetch(...this.programArgs()),this.config.escapeBounds&&this.config.pinchOff&&this.host.prefetch("metaball-droplet-instanced",Qt,te),this.host.gl.flush()}catch{}this.fps=Xt(this.canvas),this.invalidate()}get frameCount(){return this.frames}get running(){return this.unsubscribe!==null}get settled(){return this.physics.isSettled&&!this.dirty}get pinchCount(){return this.physics.getPinchCount()}get hasActiveBead(){return this.physics.hasActiveBead||this.portal.active}setConfig(t){if(this.disposed)return;const e=this.config;let i=!1;t.material!==void 0&&t.material!==e.material&&(e.material=t.material,i=!0),t.look!==void 0&&t.look!==e.look&&(e.look=t.look,this.programWrap=null,!this.customAccent&&t.accent===void 0&&(e.accent={...It[t.look]}),i=!0),t.cursorMode!==void 0&&t.cursorMode!==e.cursorMode&&(e.cursorMode=t.cursorMode,i=!0),t.shape!==void 0&&t.shape!==e.shape&&(e.shape=t.shape,i=!0),t.tone!==void 0&&t.tone!==e.tone&&(e.tone=t.tone,i=!0),t.pinchOff!==void 0&&t.pinchOff!==e.pinchOff&&(e.pinchOff=t.pinchOff,i=!0),t.splatter!==void 0&&t.splatter!==e.splatter&&(e.splatter=t.splatter,i=!0),t.pinchSpeedThreshold!==void 0&&t.pinchSpeedThreshold!==e.pinchSpeedThreshold&&(e.pinchSpeedThreshold=t.pinchSpeedThreshold,i=!0),t.gravity!==void 0&&!Ve(t.gravity,e.gravity)&&(e.gravity=typeof t.gravity=="object"?{...t.gravity}:t.gravity,this.portal.updateDefaults(e.gravity,e.pull),i=!0),t.escapeBounds!==void 0&&t.escapeBounds!==e.escapeBounds&&(e.escapeBounds=t.escapeBounds,i=!0),t.accent!==void 0&&(this.customAccent=!0,_e(t.accent,e.accent)||(e.accent={...t.accent},i=!0)),t.rect!==void 0&&!Ne(t.rect,e.rect)&&(e.rect={...t.rect},i=!0),t.radius!==void 0&&t.radius!==e.radius&&(e.radius=t.radius,i=!0),t.stiffness!==void 0&&t.stiffness!==e.stiffness&&(e.stiffness=t.stiffness,i=!0),t.damping!==void 0&&t.damping!==e.damping&&(e.damping=t.damping,i=!0),t.pull!==void 0&&t.pull!==e.pull&&(e.pull=t.pull,this.portal.updateDefaults(e.gravity,e.pull),i=!0),t.bleed!==void 0&&t.bleed!==e.bleed&&(e.bleed=t.bleed,i=!0),t.focus!==void 0&&t.focus!==e.focus&&(e.focus=t.focus,i=!0),t.reducedMotion!==void 0&&t.reducedMotion!==e.reducedMotion&&(e.reducedMotion=t.reducedMotion,i=!0),i&&(this.syncPhysicsConfig(),this.invalidate())}resize(t,e,i=1){if(this.disposed||!(t>0&&e>0))return;const s=Number.isFinite(i)&&i>0?i:1,{width:a,height:n}=Ft(t,e,s);a===this.canvas.width&&n===this.canvas.height&&t===this.cssWidth&&e===this.cssHeight&&s===this.dpr||(this.canvas.width=a,this.canvas.height=n,this.cssWidth=t,this.cssHeight=e,this.dpr=s,this.invalidate())}setPointer(t,e,i){if(this.disposed||this.failed)return;const{cx:s,cy:a}=this.domToBody(t,e),n=this.physics.isSettled;this.physics.setPointer(s,a,i),(!n||!this.physics.isSettled)&&this.invalidate()}setPointerWithViewport(t,e,i,s,a){this.disposed||this.failed||(Number.isFinite(i)&&Number.isFinite(s)&&(this.portal.setPointer(i,s),Number.isFinite(t)&&Number.isFinite(e)&&(this.canvasOriginX=i-t,this.canvasOriginY=s-e,this.hasCanvasOrigin=!0)),this.setPointer(t,e,a))}setViewportPointer(t,e){this.disposed||this.failed||this.portal.setPointer(t,e)}leavePointer(t=!1){this.disposed||this.failed||(this.physics.leavePointer(),t&&this.portal.leavePointer(),this.invalidate())}impulse(t,e,i=1){if(this.disposed||this.failed)return;const{cx:s,cy:a}=this.domToBody(t,e);this.physics.impulse(s,a,i),this.invalidate()}setFluidSource(t,e=!!t){this.disposed||(this.fluidSource=t,this.fluidLive=!!t&&e,t||this.freeFluidTexture(),this.invalidate())}setTextRelief(t){this.disposed||(this.textReliefSource=t,this.textReliefDirty=!!t,t||this.freeTextReliefTexture(),this.invalidate())}setVisible(t){this.visible=t,this.schedule()}getLabelTransform(){return{...this.physics.readRenderState().label}}advance(t=1){let e=!1;const i=Math.max(1,Math.floor(t));for(let s=0;s<i;s++)e=this.tick(1/60,s===i-1)||e;return e&&this.host&&!this.lost?this.host.present(this.hostAdapter):Promise.resolve()}readPixels(){const t=Math.max(1,this.canvas.width),e=Math.max(1,this.canvas.height),i=new Uint8Array(t*e*4);return this.host?.run(this.hostAdapter,s=>{this.draw(s,this.physics.readRenderState()),s.readPixels(0,0,t,e,s.RGBA,s.UNSIGNED_BYTE,i)}),{width:t,height:e,data:i}}dispose(){this.disposed||(this.disposed=!0,Yt(this.fps),this.stop(),this.portal.dispose(),this.freeFluidTexture(),this.freeTextReliefTexture(),this.fluidSource=null,this.fluidLive=!1,this.textReliefSource=null,Lt(this.hostAdapter),this.host=null)}canUsePortal(){return this.config.escapeBounds&&!this.config.reducedMotion&&this.canvas.isConnected&&typeof document<"u"&&!!document.body}syncPhysicsConfig(){const{rect:t}=this.config;this.physics.configure({material:this.config.material,cursorMode:this.config.cursorMode,shape:this.config.shape,pinchOff:this.config.pinchOff,splatter:this.config.splatter,pinchSpeedThreshold:this.config.pinchSpeedThreshold,gravity:this.config.gravity,radius:this.config.radius,stiffness:this.config.stiffness,damping:this.config.damping,pull:this.config.pull,bleed:this.config.bleed,reducedMotion:this.config.reducedMotion},Math.max(4,t.width*.5),Math.max(4,t.height*.5))}domToBody(t,e){const{rect:i}=this.config,s=i.x+i.width*.5,a=i.y+i.height*.5;return{cx:t-s,cy:a-e}}invalidate(){this.dirty=!0,this.schedule()}shouldAnimate(){const t=this.config.look==="fluid"&&this.fluidLive&&!this.config.reducedMotion;return this.dirty||!this.physics.isSettled||t}schedule(){const t=!this.disposed&&!this.lost&&!this.failed&&this.visible&&this.shouldAnimate();t&&!this.unsubscribe?(this.lastNow=0,this.unsubscribe=At(this.onFrame,e=>this.fail(e))):t||this.stop()}stop(){this.unsubscribe?.(),this.unsubscribe=null,this.fluidIdleGate.reset()}onFrame=t=>{if(this.physics.isSettled&&!this.dirty&&this.config.look==="fluid"&&this.fluidLive&&!this.config.reducedMotion){if(!this.fluidIdleGate.shouldSubmit(t,30)){this.schedule();return}}else this.fluidIdleGate.reset();if(!this.programWrap&&this.host&&!this.lost&&!this.host.ready(...this.programArgs())){this.schedule();return}const i=this.lastNow?Math.min((t-this.lastNow)/1e3,1/20):1/60;this.lastNow=t,this.tick(i,!0)&&this.host&&!this.lost&&(this.host.present(this.hostAdapter),this.fps&&this.fps.p++),this.schedule()};tick(t,e){const i=this.host;if(!i||this.lost||this.failed||this.disposed||!(this.canvas.width>0&&this.canvas.height>0))return!1;this.elapsed+=t;const s=this.canUsePortal();this.physics.setExternalBeadPortal(s),this.physics.step(t);const a=this.physics.consumeDropletSpawns();if(s&&a.length>0){let l=this.canvasOriginX,c=this.canvasOriginY;if(!this.hasCanvasOrigin){const d=this.canvas.getBoundingClientRect();l=d.left,c=d.top}const{rect:f}=this.config,y=l+f.x+f.width*.5,u=c+f.y+f.height*.5;for(const d of a)this.portal.spawn({x:y+d.x,y:u-d.y,vx:d.vx,vy:-d.vy,radius:d.radius,lifetime:d.lifetime,magneticScale:d.magneticScale,dragScale:d.dragScale,look:this.config.look,material:this.config.material,tone:this.config.tone,accent:this.config.accent,gravity:this.config.gravity,pull:this.config.pull,fluidSource:this.fluidSource})}const n=this.physics.consumePinchOff();n&&N(this.options.onPinchOff,"onPinchOff",{angle:n.angle,count:n.count});const h=this.physics.readRenderState();if(Ue(h.label,this.lastLabel)||(this.lastLabel={...h.label},N(this.options.onLabelTransform,"onLabelTransform",this.lastLabel)),e){if(!i.run(this.hostAdapter,c=>{this.draw(c,h),this.fps&&this.fps.s++}))return!1;this.frames++}return this.dirty=!1,e}draw(t,e){const i=this.host;if(!i)return;this.programWrap||(this.programWrap=i.program(...this.programArgs()));const s=this.programWrap,a=this.physics.getGeometry(),{rect:n,shape:h,look:l,tone:c,accent:f,focus:y}=this.config,u=n.x+n.width*.5,d=this.cssHeight-(n.y+n.height*.5);t.useProgram(s.program),t.disable(t.BLEND);const r=s.uniforms;r.uCanvasSize&&t.uniform2f(r.uCanvasSize,this.cssWidth,this.cssHeight),r.uBodyCenter&&t.uniform2f(r.uBodyCenter,u,d),r.uBodyHalf&&t.uniform2f(r.uBodyHalf,a.halfW,a.halfH),r.uBodyRadius&&t.uniform1f(r.uBodyRadius,a.radius),r.uMinorR&&t.uniform1f(r.uMinorR,Math.max(4,Math.min(a.halfW,a.halfH))),r.uDpr&&t.uniform1f(r.uDpr,this.dpr),r.uShape&&t.uniform1i(r.uShape,He[h]),r.uLook&&t.uniform1i(r.uLook,wt[l]),r.uTone&&t.uniform1f(r.uTone,c==="dark"?1:0),r.uFocus&&t.uniform1f(r.uFocus,y?1:0),r.uModesA&&t.uniform4f(r.uModesA,e.modesA[0],e.modesA[1],e.modesA[2],e.modesA[3]),r.uModesB&&t.uniform4f(r.uModesB,e.modesB[0],e.modesB[1],e.modesB[2],e.modesB[3]),r.uCentroid&&t.uniform2f(r.uCentroid,e.centroidX,e.centroidY),r.uAreaOffset&&t.uniform1f(r.uAreaOffset,e.areaOffset);for(let x=0;x<4;x++){const g=e.satellites[x],b=x*4;this.satUniform[b]=g.x,this.satUniform[b+1]=g.y,this.satUniform[b+2]=g.radius,this.satUniform[b+3]=g.blendK}r["uSatellites[0]"]?t.uniform4fv(r["uSatellites[0]"],this.satUniform):r.uSatellites&&t.uniform4fv(r.uSatellites,this.satUniform);for(let x=0;x<4;x++){const g=e.satelliteVelocities[x],b=x*2;this.satVelUniform[b]=g.x,this.satVelUniform[b+1]=g.y}r["uSatVel[0]"]?t.uniform2fv(r["uSatVel[0]"],this.satVelUniform):r.uSatVel&&t.uniform2fv(r.uSatVel,this.satVelUniform),r.uAccent&&t.uniform3f(r.uAccent,f.r,f.g,f.b),r.uPointer&&t.uniform2f(r.uPointer,e.pointerX,e.pointerY),r.uHover&&t.uniform1f(r.uHover,e.hoverWeight),r.uTime&&t.uniform1f(r.uTime,this.elapsed);let p=0;if(l==="fluid"&&this.fluidSource&&this.fluidSource.width>0&&this.fluidSource.height>0&&(this.fluidTexture||(this.fluidTexture=St(t,0)),this.fluidTexture)){t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.fluidTexture);try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,this.fluidSource),p=1}catch{p=0}}r.uFluidTex&&t.uniform1i(r.uFluidTex,0),p===0&&(t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null)),r.uHasFluidTex&&t.uniform1f(r.uHasFluidTex,p);let m=0;if(l==="mercury"&&this.textReliefSource&&this.textReliefSource.width>0&&this.textReliefSource.height>0&&(this.textReliefTexture||(this.textReliefTexture=St(t,1)),this.textReliefTexture)){if(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.textReliefTexture),this.textReliefDirty)try{t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,this.textReliefSource),this.textReliefDirty=!1}catch{}this.textReliefDirty||(m=1,r.uTextTexSize&&t.uniform2f(r.uTextTexSize,this.textReliefSource.width,this.textReliefSource.height))}r.uTextTex&&t.uniform1i(r.uTextTex,1),m===0&&(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null),r.uTextTexSize&&t.uniform2f(r.uTextTexSize,1,1)),r.uHasTextTex&&t.uniform1f(r.uHasTextTex,m),i.blit(null,!0)}programArgs(){return["metaball",Pe,ke,[`LOOK ${wt[this.config.look]}`]]}freeTextReliefTexture(){const t=this.host?.gl;this.textReliefTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.textReliefTexture),this.textReliefTexture=null}freeFluidTexture(){const t=this.host?.gl;this.fluidTexture&&t&&!this.lost&&!t.isContextLost()&&t.deleteTexture(this.fluidTexture),this.fluidTexture=null}handleContextLost(){this.lost=!0,this.stop(),this.programWrap=null,this.fluidTexture=null,this.textReliefTexture=null,this.textReliefDirty=!!this.textReliefSource,N(this.options.onContextLost,"onContextLost")}handleContextRestored(){this.lost=!1,N(this.options.onContextRestored,"onContextRestored"),this.invalidate()}fail(t){this.failed||(this.failed=!0,this.stop(),N(this.options.onFrameError,"onFrameError",t))}}const J=`#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main () {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`,ee=`
float sdRoundRect (vec2 p, vec2 b, float r) {
	r = min(r, min(b.x, b.y));
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`,Ge=`#version 300 es
precision highp float;
${ee}
uniform vec4 uRect;   // centre, half extents (device px)
uniform float uRadius; // device px
out vec4 outColor;
void main () {
	float d = sdRoundRect(gl_FragCoord.xy - uRect.xy, uRect.zw, uRadius);
	outColor = vec4(clamp(0.5 - d, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`,qe=`#version 300 es
precision highp float;
precision highp int;
${ee}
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
`,We=`#version 300 es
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
`,Xe=`#version 300 es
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
`,Ye=`#version 300 es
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
`,je=`#version 300 es
precision highp float;
precision highp int;
${oe}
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
`,ft={courant:.6,viscosity:.004},Ke=1,$e=512,Je=8,Ze=16,Qe=1.5,ti=1.333,ei=1-1/ti;function Ot(o,t,e=Ke){const i=Math.max(1,o),s=Math.max(1,t),a=Math.max(e,Math.max(i,s)/$e);return{cols:Math.max(2,Math.ceil(i/a)),rows:Math.max(2,Math.ceil(s/a)),cell:a}}function Ht(o,t){return Math.max(1,Math.round(o/60/(ft.courant*t)))}function ii(o,t){return Math.min(.5,1/(Math.max(o,.001)*60*t))}function si(o,t){const{x:e,y:i,amplitude:s,sigma:a}=t;return![e,i,s,a].every(Number.isFinite)||a<=0||o.length>=Ze?!1:(o.push(t),!0)}function Nt(o,t){for(const e of Object.keys(t)){const i=t[e];i!==void 0&&(o[e]=i)}return o}function oi(o,t,e,i){const s=e.width/2,a=e.height/2,n=Math.max(0,Math.min(i,s,a)),h=Math.abs(o-e.x-s)-s+n,l=Math.abs(t-e.y-a)-a+n;return Math.hypot(Math.max(h,0),Math.max(l,0))+Math.min(Math.max(h,l),0)-n}const pt={rise:9,length:18,floor:.15,reach:220};function ai(o){if(!Number.isFinite(o))return 0;const t=Math.min(1,Math.max(0,1-o/pt.reach));return t*t*(3-2*t)}function ri(o,t){return Math.max(24,.3*Math.min(o,t)+.12*Math.max(o,t))}const Vt={interval:60,distance:10};function Mi(o,t,e,i){return![t,e,i].every(Number.isFinite)||t-o.t<Vt.interval||Math.hypot(e-o.x,i-o.y)<Vt.distance?!1:(o.t=t,o.x=e,o.y=i,!0)}const ni={control:"button",tone:"light",rect:{x:0,y:0,width:1,height:1},radius:12,lens:null,labels:[],focus:!1,reducedMotion:!1,drag:null,overlay:0},_t=300,Ut=.45,li=14,Gt=.03,Z={inset:5,amplitude:1.6,falloff:7,release:.2},gt={amplitude:3.6,sigma:5},hi={omega:11,zeta:.8},bt={rise:.6,length:1.6,pin:4},ci=6,ui=36,qt={gap:2,width:2},di=8,fi=.12,ot={depth:400,blur:.6,fade:28,cell:2},Ci=1.1;function Wt(o,t){return o===t||!!o&&!!t&&o.x===t.x&&o.y===t.y&&o.width===t.width&&o.height===t.height}class pi{constructor(t){this.options=t,this.canvas=t.canvas,this.config=Nt({...ni},t.config??{}),this.rng=ae(t.seed??1),this.retargetLens(this.config.lens,!0),this.host=Rt(this);try{this.build()}catch(e){throw this.dispose(),e}this.fps=Xt(this.canvas)}options;canvas;host;config;rng;impulses=[];state=null;curv=null;curvTemp=null;mask=null;sdf=null;jfa=null;dither=null;cols=0;rows=0;cell=1;cssWidth=1;cssHeight=1;sdfDirty=!0;stepPending=!0;dirty=!0;energy=0;accumulator=0;relaxPending=!1;last=0;lensAt=null;lensDrawn=[0,0,0,0];unsubscribe=null;visible=!0;lost=!1;failed=!1;disposed=!1;frames=0;climb={at:0,x:0,y:0};quiet=!1;curvStale=!0;fps=null;get frameCount(){return this.frames}get running(){return this.unsubscribe!==null}setConfig(t){const e=this.config,i=Nt({...e},t);(!Wt(i.rect,e.rect)||i.radius!==e.radius)&&(this.sdfDirty=!0),Wt(i.lens,e.lens)||this.retargetLens(i.lens,i.reducedMotion),i.reducedMotion&&!e.reducedMotion&&(this.impulses.length=0,this.energy=0,this.retargetLens(i.lens,!0),this.stepPending=!0),this.config=i,i.reducedMotion&&(this.climb.at=this.climbTarget()),this.invalidate()}resize(t,e,i){if(!(t>0&&e>0))return;const{width:s,height:a}=Ft(t,e,i);s===this.canvas.width&&a===this.canvas.height&&t===this.cssWidth&&e===this.cssHeight||(this.canvas.width=s,this.canvas.height=a,this.cssWidth=t,this.cssHeight=e,this.sdfDirty=!0,this.invalidate())}press(t,e,i=1){if(this.config.reducedMotion||this.failed||this.disposed)return;const s=Number.isFinite(i)?Math.min(1.5,Math.max(.25,i)):1,a=.85+.3*this.rng();si(this.impulses,{x:t,y:this.cssHeight-e,amplitude:gt.amplitude*s*a,sigma:Math.max(gt.sigma*(.9+.2*this.rng()),2*this.cell)})&&(this.quiet=!1,this.energy+=gt.amplitude*s,this.invalidate())}setVisible(t){this.visible=t,this.schedule()}advance(t=1){let e=!1;for(let i=0;i<t;i++)e=this.tick(1/60)||e;return e&&this.host&&!this.lost?this.host.present(this):Promise.resolve()}busyFrames(t){for(let e=0;e<t;e++)this.impulses.push({x:this.cssWidth*this.rng(),y:this.cssHeight*this.rng(),amplitude:.2,sigma:4}),this.energy=1,this.quiet=!1,this.tick(1/60)}readSlope(t="bspline"){const e=this.canvas.width,i=this.canvas.height,s=new Float32Array(e*i*4);return this.host?.run(this,a=>{const n=it(a,e,i,a.RGBA32F,a.RGBA,a.FLOAT,a.NEAREST);try{this.composite(a,n,t==="surface"?["HEIGHT_PROBE"]:t==="bspline"?["SLOPE_PROBE"]:["SLOPE_PROBE","BILINEAR_PROBE"]),a.bindFramebuffer(a.FRAMEBUFFER,n.fbo),a.readPixels(0,0,e,i,a.RGBA,a.FLOAT,s)}finally{I(a,n)}}),{width:e,height:i,data:s}}readHeight(){const t=new Float32Array(this.cols*this.rows*4);this.host?.run(this,i=>{this.state&&(i.bindFramebuffer(i.FRAMEBUFFER,this.state.read.fbo),i.readPixels(0,0,this.cols,this.rows,i.RGBA,i.FLOAT,t))});const e=new Float32Array(this.cols*this.rows);for(let i=0;i<e.length;i++)e[i]=t[i*4+2];return{cols:this.cols,rows:this.rows,cell:this.cell,data:e}}dispose(){this.disposed||(this.disposed=!0,Yt(this.fps),this.stop(),this.freeResources(),this.dither?.dispose(),Lt(this),this.host=null)}onContextLost(){this.lost=!0,this.stop(),this.state=null,this.curv=null,this.curvTemp=null,this.mask=null,this.sdf=null,this.jfa=null,this.dither?.dispose(),this.dither=null,N(this.options.onContextLost,"onContextLost")}onContextRestored(){this.lost=!1;try{this.build()}catch(t){this.fail(t);return}N(this.options.onContextRestored,"onContextRestored"),this.invalidate()}build(){const t=this.host;if(t){if(!t.gl.getExtension("EXT_color_buffer_float")||!re(t.gl,t.gl.RGBA32F,t.gl.RGBA,t.gl.FLOAT))throw new ne("no-float-textures","svelte-fluid: liquid surface needs float render targets");t.run(this,e=>{this.dither=le(e,()=>this.invalidate(),i=>{this.host?.run(this,()=>i())}),this.jfa=new he(e,t.ext,(i,s)=>t.program(i,ce,s),t.blit.bind(t))}),this.cols=0,this.sdfDirty=!0,this.stepPending=!0}}freeResources(){const t=this.host?.gl;!t||this.lost||t.isContextLost()||(I(t,this.state?.read),I(t,this.state?.write),I(t,this.curv??void 0),I(t,this.curvTemp??void 0),I(t,this.mask??void 0),I(t,this.sdf??void 0),this.jfa?.dispose(),this.dither?.dispose(),this.dither&&t.deleteTexture(this.dither.texture),this.state=this.curv=this.curvTemp=this.mask=this.sdf=this.jfa=this.dither=null)}fail(t){this.failed||(this.failed=!0,this.stop(),N(this.options.onFrameError,"onFrameError",t))}invalidate(){this.dirty=!0,this.schedule()}animating(){return this.energy>Gt||this.impulses.length>0||this.lensMoving()||this.climbMoving()}climbTarget(){const{drag:t,rect:e,radius:i}=this.config;return!t||this.config.control!=="dropzone"?0:ai(oi(t.x,t.y,e,i))}climbMoving(){return Math.abs(this.climb.at-this.climbTarget())>.002}lensMoving(){const t=this.config.lens;if(!t||!this.lensAt)return!1;const e=t.x+t.width/2;return Math.abs(this.lensAt.x-e)>.05||Math.abs(this.lensAt.vx)>.05}schedule(){const t=!this.disposed&&!this.lost&&!this.failed&&this.visible&&(this.dirty||this.animating());t&&!this.unsubscribe?(this.last=0,this.unsubscribe=At(this.onFrame,e=>this.fail(e))):t||this.stop()}stop(){this.unsubscribe?.(),this.unsubscribe=null}onFrame=t=>{const e=this.last?Math.min((t-this.last)/1e3,.05):.016666666666666666;this.last=t,this.tick(e)&&this.host&&!this.lost&&(this.host.present(this),this.fps&&this.fps.p++),this.schedule()};retargetLens(t,e){if(!t)this.lensAt=null;else{const i=t.x+t.width/2;!this.lensAt||e||Math.abs(this.lensAt.x-i)<2?this.lensAt={x:i,vx:0}:this.energy+=.4}this.stepPending=!0}tick(t,e=!0){const i=this.host;if(!i||this.lost||this.failed)return!1;if(this.config.control==="overlay"&&this.quiet)return this.dirty=!1,!1;let s=0;const a=Ot(this.cssWidth,this.cssHeight,this.config.control==="overlay"?ot.cell:void 0).cell,n=Ht(_t,a);if(!this.config.reducedMotion){for(this.accumulator=Math.min(this.accumulator+t,3/60);this.accumulator>=1/60-1e-6;)this.accumulator-=1/60,s+=n,this.springLens(1/60);const l=this.energy;this.energy*=Math.exp(-s/n/60/Ut),this.energy<=Gt&&(this.energy=0,l>0&&!this.lensMoving()&&(this.relaxPending=!0))}this.easeClimb(t),this.energy===0&&!this.impulses.length&&!this.lensMoving()&&(s=0),(this.stepPending||this.impulses.length)&&(s=Math.max(s,1));const h=this.config.reducedMotion||this.relaxPending;return h&&(s=Math.max(s,1)),this.relaxPending=!1,i.run(this,l=>{this.ensureResources(l),s&&(this.simulate(l,s,h),this.fps&&this.fps.s++),e&&this.composite(l)}),this.stepPending=!1,this.dirty=!1,this.frames++,this.config.control==="overlay"&&this.energy===0&&!this.impulses.length&&(this.quiet=!0),!0}easeClimb(t){const e=this.config.drag;e&&(this.climb.x=e.x,this.climb.y=this.cssHeight-e.y);const i=this.climbTarget();this.climb.at=this.config.reducedMotion||!this.climbMoving()?i:i+(this.climb.at-i)*Math.exp(-t/fi)}springLens(t){const e=this.config.lens;if(!e||!this.lensAt)return;const i=e.x+e.width/2,{omega:s,zeta:a}=hi,n=-s*s*(this.lensAt.x-i)-2*a*s*this.lensAt.vx;this.lensAt.vx+=n*t,this.lensAt.x+=this.lensAt.vx*t,this.lensMoving()||(this.lensAt={x:i,vx:0})}ensureResources(t){const e=this.host,i=Ot(this.cssWidth,this.cssHeight,this.config.control==="overlay"?ot.cell:void 0);if(!this.state||i.cols!==this.cols||i.rows!==this.rows||i.cell!==this.cell){const s=()=>it(t,i.cols,i.rows,t.RGBA32F,t.RGBA,t.FLOAT,t.NEAREST),a={read:s(),write:s()};if(this.state){const n=e.program("surface-resample",J,Ye);n.bind(),t.uniform1i(n.uniforms.uState,this.state.read.attach(0)),t.uniform1f(n.uniforms.uCell,i.cell),t.uniform1f(n.uniforms.uOldCell,this.cell),e.blit(a.read),I(t,this.state.read),I(t,this.state.write)}this.state=a,this.cols=i.cols,this.rows=i.rows,this.cell=i.cell,I(t,this.curv??void 0),I(t,this.curvTemp??void 0),this.curv=it(t,i.cols,i.rows,t.RGBA16F,t.RGBA,t.HALF_FLOAT,t.LINEAR),this.curvTemp=it(t,i.cols,i.rows,t.RGBA32F,t.RGBA,t.FLOAT,t.NEAREST),this.stepPending=!0,this.curvStale=!0}if(this.sdfDirty||!this.sdf){const s=this.canvas.width,a=this.canvas.height;if(!this.mask||this.mask.width!==s||this.mask.height!==a){I(t,this.mask??void 0);const c=e.ext.formatR;this.mask=it(t,s,a,c.internalFormat,c.format,e.ext.halfFloatTexType,t.LINEAR)}const n=e.program("surface-mask",J,Ge);n.bind();const{rect:h}=this.config,l=this.scale();t.uniform4f(n.uniforms.uRect,(h.x+h.width/2)*l,(this.cssHeight-h.y-h.height/2)*l,h.width/2*l,h.height/2*l),t.uniform1f(n.uniforms.uRadius,Math.min(this.config.radius,h.width/2,h.height/2)*l),e.blit(this.mask),this.sdf=this.jfa.build(this.mask.texture,s,a,this.sdf),this.sdfDirty=!1,this.stepPending=!0}}scale(){return this.canvas.width/this.cssWidth}lensUniform(){const t=this.config.lens;return!t||!this.lensAt?[0,0,0,0]:[this.lensAt.x,this.cssHeight-t.y-t.height/2,t.width/2-Z.inset,t.height/2-Z.inset]}simulate(t,e,i){const s=this.host,a=this.state,n=s.program("surface-step",J,qe);n.bind();const h=n.uniforms,l=Ht(_t,this.cell),c=(ft.courant*this.cell/li)**2;t.uniform4f(h.uCoef,ft.courant**2,ii(Ut,l),ft.viscosity,c),t.uniform2f(h.uCanvas,this.cssWidth,this.cssHeight),t.uniform1f(h.uCell,this.cell),t.uniform1f(h.uDpr,this.scale()),t.uniform1i(h.uSdf,this.sdf.attach(1));const f=this.lensUniform(),y=Math.max(0,this.config.radius-Z.inset);t.uniform3f(h.uLensShape,y,this.config.lens?Z.amplitude:0,Z.falloff),t.uniform4fv(h.uLens,f),t.uniform1f(h.uStill,i?1:0);const u=!this.config.reducedMotion&&this.lensDrawn[2]>0&&f[2]>0?Z.release:0;for(let d=0;d<e;d++){const r=d===0;t.uniform4fv(h.uLensOld,r?this.lensDrawn:f),t.uniform1f(h.uInject,r?u:0);const p=r?this.impulses.splice(0,Je):[];t.uniform1i(h.uImpulseCount,p.length),p.length&&t.uniform4fv(h["uImpulse[0]"],p.flatMap(m=>[m.x,m.y,m.amplitude,m.sigma])),t.uniform1i(h.uState,a.read.attach(0)),s.blit(a.write),[a.read,a.write]=[a.write,a.read]}this.lensDrawn=f,this.curvStale=!0}composite(t,e=null,i){const s=this.host,a=fe(this.config.control,this.config.tone),n=this.config.control==="overlay";if(this.curvStale){const d=s.program("surface-curvature-h",J,We);d.bind(),t.uniform1i(d.uniforms.uState??null,this.state.read.attach(0)),s.blit(this.curvTemp);const r=s.program("surface-curvature-v",J,Xe);r.bind(),t.uniform1i(r.uniforms.uCurvH??null,this.curvTemp.attach(0)),t.uniform1f(r.uniforms.uCell??null,this.cell),s.blit(this.curv),this.curvStale=!1}const h=s.program("surface-composite",J,je,i??(n?["OVERLAY"]:void 0));h.bind();const l=h.uniforms,{rect:c}=this.config;t.uniform1i(l.uState??null,this.state.read.attach(0)),t.uniform1i(l.uSdf??null,this.sdf.attach(1)),t.uniform1i(l.uDither??null,this.dither.attach(2)),t.uniform1i(l.uCurv??null,this.curv.attach(3)),t.uniform2f(l.uRes??null,this.canvas.width,this.canvas.height),t.uniform1f(l.uDpr??null,this.scale()),t.uniform1f(l.uCell??null,this.cell),t.uniform3f(l.uMeniscus??null,bt.rise,bt.length,bt.pin),t.uniform1f(l.uDepth??null,ci),t.uniform1f(l.uCausticDepth??null,ui),t.uniform1f(l.uRefractCap??null,Qe),t.uniform1f(l.uRefractGain??null,ei),t.uniform3fv(l.uFill??null,Et(a.fill)),t.uniform3fv(l.uFillLow??null,Et(a.fillLow)),t.uniform4f(l.uFillRect??null,this.cssHeight-c.y-c.height,this.cssHeight-c.y,c.x,c.x+c.width),t.uniform3fv(l.uEnvLow??null,a.envLow),t.uniform3fv(l.uEnvHigh??null,a.envHigh),t.uniform3fv(l.uLights??null,a.lights),t.uniform2f(l.uCaustic??null,a.caustic,this.config.tone==="light"?1:0),t.uniform3fv(l.uAbsorb??null,a.absorb),t.uniform3fv(l.uScatter??null,a.scatter),t.uniform1f(l.uFocus??null,this.config.focus?1:0),t.uniform3fv(l.uRing??null,pe(a.ring)),t.uniform2f(l.uRingBand??null,qt.gap,qt.width);const f=me(a.text,a.fill);t.uniform2f(l.uBand??null,f.lo,f.hi);const y=this.config.labels.slice(0,di);t.uniform1i(l.uLabelCount??null,y.length),y.length&&t.uniform4fv(l["uLabels[0]"]??null,y.flatMap(d=>[d.x,this.cssHeight-d.y-d.height,d.x+d.width,this.cssHeight-d.y])),t.uniform4f(l.uClimb??null,this.climb.x,this.climb.y,this.climb.at,ri(c.width,c.height)),t.uniform3f(l.uClimbShape??null,pt.rise,pt.length,pt.floor);const u=n?Math.min(1,Math.max(0,this.config.overlay)):0;t.uniform4f(l.uOverlay??null,ot.depth,u,ot.blur,ot.fade),t.uniform3fv(l.uOverlayTint??null,ve[this.config.tone].tint),s.blit(e)}}const Ti=6;function Ri(o,t){const e=o.getBoundingClientRect(),i=t.getBoundingClientRect();return{x:e.left-i.left,y:e.top-i.top,width:e.width,height:e.height}}function Ai(o,t){if(o==="light"||o==="dark")return o;const{r:e,g:i,b:s}=xe(t.parentElement);return ue(e/255,i/255,s/255)<.179?"dark":"light"}let mi=1;function Li(o,t,e,i){let s,a=null,n=!1;try{s=new pi({canvas:o,seed:mi++,config:e(),onFrameError:()=>{n=!0,i(!1),a?.destroy()},onContextLost:()=>i(!1),onContextRestored:()=>i(!0)})}catch(r){return console.warn("svelte-fluid: liquid surface unavailable; showing the native control",r),null}let h;const l=()=>{const r=h??o.getBoundingClientRect();s.resize(r.width,r.height,devicePixelRatio),s.setConfig(e())},c=new ResizeObserver(r=>{const p=r.find(m=>m.target===o)?.contentRect;p&&(h={width:p.width,height:p.height}),l()});c.observe(t),c.observe(o);const f=new ResizeObserver(l);try{f.observe(o,{box:"device-pixel-content-box"})}catch{}window.addEventListener("resize",l);const y=new IntersectionObserver(([r])=>s.setVisible(r.isIntersecting));y.observe(t);const u=de(r=>s.setConfig({reducedMotion:r}));let d=!1;return a={update(r){d||s.setConfig({...e(),...r})},press(r,p,m){d||s.press(r,p,m)},destroy(){d||(d=!0,c.disconnect(),f.disconnect(),window.removeEventListener("resize",l),y.disconnect(),u(),s.dispose())}},l(),n||d?(a.destroy(),null):(i(!0),a)}function vi(o,t){const e=(t??"").split(",").map(a=>a.trim().toLowerCase()).filter(Boolean);if(!e.length)return!0;const i=o.name.toLowerCase(),s=o.type.toLowerCase();return e.some(a=>a.startsWith(".")?i.endsWith(a):a.endsWith("/*")?s.startsWith(a.slice(0,-1)):s===a)}function Fi(o,t,e){const i=[...o].filter(s=>vi(s,t));return e?i:i.slice(0,1)}function xi(o){return`${o.length} ${o.length===1?"file":"files"} selected`}function Di(o,t,e){if(!o.length)return"";N(t,"onfiles",o);let i=xi(o);return N(s=>i=e?.(s)||i,"announce",o),i}export{wi as M,Ci as O,Ti as S,Ri as a,G as b,bi as c,Si as d,Li as e,Di as f,Mi as g,Nt as h,Fi as p,Ai as r};
