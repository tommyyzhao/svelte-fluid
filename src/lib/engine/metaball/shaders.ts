/*
 * svelte-fluid — Metaball droplet GLSL ES 3.00 shaders.
 *
 * GL-free module (raw shader strings only). All spatial coordinates are in CSS
 * pixels with y UP (matching GL); gl_FragCoord.xy / uDpr yields fragment CSS px.
 * Output is premultiplied sRGB alpha for clean compositing over any page tone.
 *
 * Both `METABALL_FS` (button body + tether) and `DROPLET_INSTANCED_FS` (instanced
 * floating droplets) are composed from shared GLSL string snippets so optical
 * shading across all 4 looks stays unified with zero duplication.
 */

/** Maximum simultaneous instanced floating droplets rendered in a single portal draw call. */
export const MAX_PORTAL_DROPS = 24;

const GLSL_DROPLET_SDF = /* glsl */ `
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
`;

const GLSL_STUDIO_ENV = /* glsl */ `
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
`;

/**
 * Shared 4-look optical shading block (`glass`, `mercury`, `gel`, `fluid`).
 * Parameterized only where the body shader (imprinted relief text, button-space fluid UV)
 * genuinely differs from an isolated floating droplet.
 */
function glslLookShading(opts: {
	imprintText: boolean;
	fluidUvExpr: string;
	edgeHairlinePx: string;
	glassCenterAlphaLight: string;
	glassCenterAlphaDark: string;
}): string {
	const mercuryBlock = opts.imprintText
		? /* glsl */ `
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
	`
		: /* glsl */ `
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
	`;

	return /* glsl */ `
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
		float edgeHairline = smoothstep(${opts.edgeHairlinePx}, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.28, 0.25, 0.22), vec3(0.88, 0.93, 1.0), uTone);

		bodyColor = baseWash * (0.62 + 0.38 * keyBroad)
			+ envRefl * (0.28 + 0.58 * fresnel)
			+ chroma
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.95 + topLip * 0.82 + caustic * 0.52 + fillSpec * 0.22);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * mix(0.28, 0.36, uTone));

		float centerAlpha = mix(${opts.glassCenterAlphaLight}, ${opts.glassCenterAlphaDark}, uTone);
		float rimAlpha = mix(0.84, 0.88, uTone);
		bodyAlpha = clamp(
			centerAlpha + (rimAlpha - centerAlpha) * pow(rimBand, 1.45) + keySpec * 0.52 + topLip * 0.42 + edgeHairline * 0.35,
			0.0,
			0.96
		);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
	} else if (uLook == 1) {
		// 1: LIQUID MERCURY
		${mercuryBlock}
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
		vec2 refractedUv = ${opts.fluidUvExpr};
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
		float edgeHairline = smoothstep(${opts.edgeHairlinePx}, 0.0, depth);
		vec3 edgeTint = mix(vec3(0.24, 0.22, 0.20), vec3(0.88, 0.94, 1.0), uTone);

		bodyColor = mix(fluidRgb, envRefl, fresnel * 0.42)
			+ vec3(1.0, 0.99, 0.97) * (keySpec * 0.82 + topLip * 0.72 + fillSpec * 0.20);
		bodyColor = mix(bodyColor, edgeTint, edgeHairline * 0.28);
		bodyColor = clamp(bodyColor, 0.0, 1.0);
		bodyAlpha = clamp(0.84 + 0.14 * rimBand + keySpec * 0.12, 0.0, 0.98);
	}
`;
}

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

${GLSL_DROPLET_SDF}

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

${GLSL_STUDIO_ENV}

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

	${glslLookShading({
		imprintText: true,
		fluidUvExpr: 'clamp((p - uCentroid) / (2.0 * max(uBodyHalf * 1.12, vec2(12.0))) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.01), vec2(0.99))',
		edgeHairlinePx: '2.4',
		glassCenterAlphaLight: '0.24',
		glassCenterAlphaDark: '0.30'
	})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`;

/**
 * Instanced vertex shader for floating detached droplets (big beads, Plateau-Rayleigh
 * neck satellites, and high-speed rim splatter). Reuses `gl-host`'s shared unit quad VAO
 * (`layout(location = 0) aPosition` in `[-1, 1]`) so zero per-instance VBO/VAO allocations
 * occur and empty space between scattered droplets incurs zero fragment fill-rate.
 */
export const DROPLET_INSTANCED_VS: string = /* glsl */ `#version 300 es
layout(location = 0) in vec2 aPosition;

uniform vec2 uCanvasSize;
uniform vec4 uDropPosRad[${MAX_PORTAL_DROPS}]; // (cx, cy, radius, halfSpan) in CSS px (y UP)
uniform vec2 uDropVel[${MAX_PORTAL_DROPS}];    // smoothed aerodynamic velocity (CSS px/s, y UP)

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
`;

/**
 * O(1)-per-pixel instanced droplet fragment shader sharing optical shading with
 * `METABALL_FS` across all four looks (`glass`, `mercury`, `gel`, `fluid`).
 */
export const DROPLET_INSTANCED_FS: string = /* glsl */ `#version 300 es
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

${GLSL_DROPLET_SDF}
${GLSL_STUDIO_ENV}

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

	${glslLookShading({
		imprintText: false,
		fluidUvExpr: 'clamp(q / max(2.2 * r, 4.0) + 0.5 - N.xy * (0.048 * rimBand + 0.012), vec2(0.02), vec2(0.98))',
		edgeHairlinePx: '2.0',
		glassCenterAlphaLight: '0.28',
		glassCenterAlphaDark: '0.34'
	})}

	float finalAlpha = bodyAlpha * mask;
	vec4 dropletPremul = vec4(bodyColor * finalAlpha, finalAlpha);
	outColor = overPremul(dropletPremul, outPremul) * edgeFeather;
}
`;
