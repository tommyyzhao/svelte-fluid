/*
 * svelte-fluid — Metaball droplet GLSL ES 3.00 shaders.
 *
 * GL-free module (raw shader strings only). All spatial coordinates are in CSS
 * pixels with y UP (matching GL); gl_FragCoord.xy / uDpr yields fragment CSS px.
 * Output is premultiplied sRGB alpha for clean compositing over any page tone.
 */

export const METABALL_VS: string = /* glsl */ `#version 300 es
layout(location = 0) in vec2 aPosition;
out vec2 vUv;
void main () {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const METABALL_FS: string = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uCanvasSize;       // full canvas size in CSS px
uniform vec2 uBodyCenter;       // button rest center in CSS px (y UP)
uniform vec2 uBodyHalf;         // button half extents (halfW, halfH) in CSS px
uniform float uBodyRadius;      // corner radius in CSS px
uniform float uMinorR;          // min(halfW, halfH) in CSS px
uniform float uBodyEnabled;     // 1.0 = render button body + satellites, 0.0 = floating satellites only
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

// Bounded smooth-min / smooth-max satellite list (0: cursor/droplet0, 1: pinched bead/droplet1, 2-3: multi-droplet/group)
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

// --- Signed Distance Primitives ---

float sdRoundRect (vec2 p, vec2 b, float r) {
	r = min(r, min(b.x, b.y));
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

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
// Relaxes smoothly to an exact circle as speed -> 0.
float sdDroplet (vec2 q, float r, vec2 vel) {
	float speed = length(vel);
	float s = smoothstep(22.0, 440.0, speed);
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

// Smooth cubic polynomial minimum (C2-continuous liquid bridge union).
float sminCubic (float a, float b, float k) {
	float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
	return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

// Smooth cubic polynomial maximum (C2-continuous repulsion dent).
float smaxCubic (float a, float b, float k) {
	return -sminCubic(-a, -b, k);
}

// Evaluate primary body SDF + Rayleigh-Lamb capillary modes + satellite field.
float evalField (vec2 p) {
	float d = 1e5;

	if (uBodyEnabled > 0.5) {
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

		// Aspect-normalized polar angle (mirrors physics.ts bodyAngle).
		float aspect = uBodyHalf.y / max(uBodyHalf.x, 1.0);
		vec2 pNorm = vec2(pb.x * aspect, pb.y);
		float rNorm = length(pNorm);
		float theta = atan(pNorm.y, pNorm.x);
		float radialFade = smoothstep(0.0, max(uMinorR * 0.32, 4.0), rNorm);

		float c2 = cos(2.0 * theta), s2 = sin(2.0 * theta);
		float c3 = cos(3.0 * theta), s3 = sin(3.0 * theta);
		float c4 = cos(4.0 * theta), s4 = sin(4.0 * theta);
		float c5 = cos(5.0 * theta), s5 = sin(5.0 * theta);

		float dr = radialFade * uMinorR * (
			uModesA.x * c2 + uModesB.x * s2 +
			uModesA.y * c3 + uModesB.y * s3 +
			uModesA.z * c4 + uModesB.z * s4 +
			uModesA.w * c5 + uModesB.w * s5
		) + uAreaOffset;

		d = dBase - dr;
	}

	for (int i = 0; i < 4; i++) {
		vec4 sat = uSatellites[i];
		if (sat.z > 0.05) {
			float ds = sdDroplet(p - sat.xy, sat.z, uSatVel[i]);
			if (d > 1e4) {
				d = ds;
			} else if (sat.w > 0.05) {
				d = sminCubic(d, ds, sat.w);
			} else if (sat.w < -0.05) {
				d = smaxCubic(d, -ds, -sat.w);
			} else {
				d = min(d, ds);
			}
		}
	}

	return d;
}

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

	// Overhead elongated softbox strip.
	float box1 = smoothstep(0.16, 0.62, y) * exp(-pow((x + 0.26 - ptrBias.x * 0.22) * 1.45, 2.0));
	// Secondary rim softbox opposite side.
	float box2 = smoothstep(-0.55, -0.18, y) * exp(-pow((x - 0.52) * 2.1, 2.0));
	// Tight pinpoint skylight key.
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

void main () {
	vec2 fragCss = gl_FragCoord.xy / max(uDpr, 1.0);
	vec2 p = fragCss - uBodyCenter;

	float d = evalField(p);
	float aa = max(fwidth(d), 0.75 / max(uDpr, 1.0));
	float mask = smoothstep(aa, -aa, d);

	// Dynamic contact drop shadow that morphs with every ripple & aerodynamic teardrop.
	vec4 outPremul = vec4(0.0);
	if (d > -2.0) {
		float dShadow = evalField(p - vec2(0.0, -3.2));
		float shadowSpread = mix(9.5, 12.0, uTone);
		float shadowA = exp(-max(dShadow, 0.0) / shadowSpread) * smoothstep(shadowSpread * 2.2, -1.5, dShadow);
		float shadowStrength = uLook == 1 ? mix(0.24, 0.44, uTone) : mix(0.14, 0.34, uTone);
		float sAlpha = shadowA * shadowStrength * (1.0 - mask);
		vec3 shadowCol = mix(vec3(0.12, 0.10, 0.08), vec3(0.0, 0.0, 0.02), uTone);
		outPremul = vec4(shadowCol * sAlpha, sAlpha);
	}

	// Keyboard focus-visible ring following the deforming SDF contour.
	if (uFocus > 0.5 && uBodyEnabled > 0.5) {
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

	// Central-difference gradient in CSS px for exact 3D domed meniscus normal.
	// Soft-regularized normalization eliminates radial pinwheel singularities at small-droplet centers.
	float eps = 0.75;
	vec2 grad = vec2(
		evalField(p + vec2(eps, 0.0)) - evalField(p - vec2(eps, 0.0)),
		evalField(p + vec2(0.0, eps)) - evalField(p - vec2(0.0, eps))
	) / (2.0 * eps);
	vec2 gDir = grad / sqrt(dot(grad, grad) + 0.14);

	float depth = max(-d, 0.0);
	float bezel = clamp(uMinorR * 0.64, 5.0, 24.0);
	float rimT = clamp(depth / bezel, 0.0, 1.0);
	float rimBand = 1.0 - rimT;

	// Steep convex liquid meniscus along perimeter transitioning into a gentle taut dome.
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
		float edgeHairline = smoothstep(2.4, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.28, 0.25, 0.22), vec3(0.88, 0.93, 1.0), uTone);

		bodyColor = baseWash * (0.62 + 0.38 * keyBroad)
			+ envRefl * (0.28 + 0.58 * fresnel)
			+ chroma
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.95 + topLip * 0.82 + caustic * 0.52 + fillSpec * 0.22);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * mix(0.28, 0.36, uTone));

		float centerAlpha = mix(0.24, 0.30, uTone);
		float rimAlpha = mix(0.84, 0.88, uTone);
		bodyAlpha = clamp(
			centerAlpha + (rimAlpha - centerAlpha) * pow(rimBand, 1.45) + keySpec * 0.52 + topLip * 0.42 + edgeHairline * 0.35,
			0.0,
			0.96
		);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
	} else if (uLook == 1) {
		// 1: LIQUID MERCURY (specular liquid chrome + optional imprinted relief text)
		vec3 Nsurf = N;
		float cavity = 0.0;
		float lip = 0.0;

		if (uHasTextTex > 0.5 && uBodyEnabled > 0.5) {
			// Anchor imprinted text to the moving centroid + subtle Rayleigh-Lamb wave shimmer.
			vec2 pb = p - uCentroid;
			vec2 waveTilt = vec2(uModesA.x * 0.8 + uModesB.y * 0.6, uModesB.x * 0.8 - uModesA.y * 0.6) * 2.4;
			vec2 textUv = (pb - waveTilt * 0.35) / max(2.0 * uBodyHalf, vec2(4.0)) + 0.5;

			if (textUv.x > 0.01 && textUv.x < 0.99 && textUv.y > 0.01 && textUv.y < 0.99) {
				// Flip v because texImage2D uploads 2D canvas top-to-bottom without mutating UNPACK_FLIP_Y.
				vec2 suv = vec2(textUv.x, 1.0 - textUv.y);
				vec2 texel = 1.0 / max(uTextTexSize, vec2(16.0));
				vec3 c0 = texture(uTextTex, suv).rgb;
				// Sample recessed groove + displaced capillary shoulder lip for exact height gradient.
				vec3 cR = texture(uTextTex, suv + vec2(texel.x * 1.4, 0.0)).rgb;
				vec3 cL = texture(uTextTex, suv - vec2(texel.x * 1.4, 0.0)).rgb;
				// Note: suv.y is flipped relative to GL y-up, so +y in GL is -texel.y in suv.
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
		// Micro-cavity AO & subtly satin-brushed stamped recess keeps imprinted text crisp and metallic.
		if (cavity > 0.001) {
			vec3 recessMetal = bodyColor * 0.36 + vec3(0.06, 0.075, 0.10);
			bodyColor = mix(bodyColor, recessMetal, cavity * 0.78);
		}
		// Displaced liquid-metal capillary ridge catches a fine skylight glint around each glyph.
		bodyColor += vec3(1.0, 0.99, 0.98) * (lip * 0.24 * (0.4 + 0.6 * max(Nsurf.y, 0.0)));
		bodyColor = mix(bodyColor, darkEdge, graze * 0.46 * (1.0 - rimGlint));
		bodyColor += vec3(1.0) * (surfKeySpec * 0.92 + rimGlint * 0.72 + surfFillSpec * 0.24);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyColor = mix(bodyColor, bodyColor * bodyColor * (3.0 - 2.0 * bodyColor), 0.24);
		bodyAlpha = 1.0;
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
		vec2 halfSpan = max(uBodyHalf * 1.12, vec2(12.0));
		vec2 fluidUv = (p - uCentroid) / (2.0 * halfSpan) + 0.5;
		vec2 refractedUv = clamp(fluidUv - N.xy * (0.048 * rimBand + 0.012), vec2(0.01), vec2(0.99));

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
		float edgeHairline = smoothstep(2.2, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.24, 0.22, 0.20), vec3(0.88, 0.94, 1.0), uTone);

		bodyColor = mix(fluidRgb, envRefl, fresnel * 0.42)
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.82 + topLip * 0.72 + fillSpec * 0.20);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * 0.28);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyAlpha = clamp(0.84 + 0.14 * rimBand + keySpec * 0.12, 0.0, 0.98);
	}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`;
