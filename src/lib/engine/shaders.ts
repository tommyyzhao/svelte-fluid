/*
 * svelte-fluid — shader sources
 *
 * Eulerian GPU fluid solver shaders following Stam (1999, 2003) and
 * Harris, "Fast Fluid Dynamics Simulation on the GPU" (GPU Gems Ch. 38, 2004).
 * The engine compiles them in `FluidEngine` — this module touches no GL state.
 */

/** Passive thickness: canvas-height units, identical for every pigment. */
export const DYE_SPLAT_DOSE = 0.06;
export const DYE_HEIGHT_CEILING = 0.24;

export const baseVertexShader: string = `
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
`;

export const baseVertexShader300: string = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aPosition;
    out vec2 vUv;
    void main () {
        vUv = aPosition * 0.5 + 0.5;
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`;

export const blurVertexShader: string = `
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
`;

export const blurShader: string = `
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
`;

export const copyShader: string = `
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;

    void main () {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`;

/**
 * ADR 0099 settle probe: each output pixel is the max |channel| (masked by
 * uChannels) over an 8x8 source tile. Texel-centre samples are exact under
 * LINEAR filtering, and CLAMP_TO_EDGE repeats edge texels, which cannot raise a max.
 */
export const settleMaxShader: string = `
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
                if (dye) valid = valid && sampleValue.a >= 0.0 && sampleValue.a <= ${DYE_HEIGHT_CEILING};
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
`;

export const clearShader: string = `
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;

    void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
    }
`;

/** Passive layer thickness in canvas-height units, stored independently in dye.a.
 * No calibrated free-surface or wave coupling; XY uses the same units.
 */
export const DYE_GEOMETRY_GLSL: string = `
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
`;

/** Exact IEC 61966-2-1 transfer; GLSL ES 1.00 compatible. */
export const SRGB_TRANSFER_GLSL: string = `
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
`;

/**
 * Khronos PBR Neutral highlight compression (exact constants) without its toe
 * offset; AgX default look (bwrensch polynomial fit).
 */
export const TONE_MAP_GLSL: string = `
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
`;

export const displayShaderSource: string = `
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
    uniform vec4 uOpeningTint;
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

${SRGB_TRANSFER_GLSL}
${TONE_MAP_GLSL}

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
${DYE_GEOMETRY_GLSL}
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
            // HDR dye is opaque. Never subtract background light at alpha > 1.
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
        // Map only the common white component of overexposed dye. A bright
        // single channel should retain its hue. Do this after compositing so
        // clipping cannot erase the tint, but before contrast and dithering.
        if (uOpeningTint.a > 0.0) {
            float white = smoothstep(0.7, 1.0, min(c.r, min(c.g, c.b)));
            display = mix(min(display, vec3(1.0)), uOpeningTint.rgb, white * uOpeningTint.a);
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
`;

export const glassShaderSource: string = `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uScene;
    uniform float uRefraction;
    ${DYE_GEOMETRY_GLSL}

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
`;

export const bloomPrefilterShader: string = `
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
`;

export const bloomBlurShader: string = `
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
`;

export const bloomFinalShader: string = `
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
`;

export const sunraysMaskShader: string = `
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
`;

export const sunraysShader: string = `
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
`;

export const splatShader: string = `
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
        float thickness = uDose > 0.0 ? clamp(base.a + weight * uDose, 0.0, ${DYE_HEIGHT_CEILING}) : base.a;
        vec3 rgb = uBlend > 0.0
            ? mix(base.rgb, color, clamp(weight * uBlend, 0.0, 1.0))
            : base.rgb + weight * color;
        gl_FragColor = vec4(clamp(rgb, -1000.0, 1000.0), thickness);
    }
`;

/**
 * Batched capsule-segment pointer splat shader: applies up to 16 coalesced stroke
 * segments in a single FBO pass with exact continuous capsule coverage (no beading
 * on fast swipes and exact polling-rate invariance across 60 Hz – 1000 Hz mice).
 */
export const pointerSplatShader: string = `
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
        float thickness = uDose > 0.0 ? clamp(base.a + weight * uDose, 0.0, ${DYE_HEIGHT_CEILING}) : base.a;
        vec3 src = uMode > 0.5 ? vec3(bestVel, 0.0) : color;
        vec3 rgb = uBlend > 0.0
            ? mix(base.rgb, src, clamp(weight * uBlend, 0.0, 1.0))
            : base.rgb + weight * src;
        gl_FragColor = vec4(clamp(rgb, -1000.0, 1000.0), thickness);
    }
`;

export const flowSourceShader: string = `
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
        float thickness = dose > 0.0 ? clamp(base.a + dose * amplify, 0.0, ${DYE_HEIGHT_CEILING}) : base.a;
        gl_FragColor = vec4(clamp(base.rgb + splat * amplify, -1000.0, 1000.0), thickness);
    }
`;

export const flowOutletShader: string = `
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
`;

// Store mean + scaled occupancy: sparse low velocities must not underflow with the weights.
export const flowOutletReduceShader: string = `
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
`;

export const flowOutletRelaxShader: string = `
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
`;

export const flowForceShader: string = `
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
`;

// Calibrated rig noise (ADR 0124), not a turbulence model.
export const flowDisturbanceShader: string = `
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
`;

export const prescribedFieldShader: string = `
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
`;

/**
 * Inline container/obstruction mask — Phase 1a of epic 0001.
 *
 * A verbatim functional copy of `applyMaskShader`'s mask computation,
 * injectable into solver shaders so the field multiply happens in the
 * producing pass instead of a separate full-resolution ping-pong blit.
 * `uApplyInlineMask` gates the whole thing to 1.0 (no-op) when physics
 * masking is inactive. Uniform names match `applyMaskShader` so the engine
 * can share one uniform-setting helper.
 */
const inlineMaskGLSL = `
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
`;

// Thermal passes classify faces at their own grid, never the velocity-grid neighbor map.
const thermalBoundaryGLSL = `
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
`;

// Keep full-float scalar copies out of the legacy mediump copy path.
export const thermalCopyShader: string = copyShader.replaceAll('mediump', 'highp');

export const thermalAdvectionShader: string = `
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
${thermalBoundaryGLSL}
${inlineMaskGLSL}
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
`;

/**
 * WebGL2 MRT thermal advection: advects concentration dye and thermal scalar
 * simultaneously in one pass (2 passes total with MacCormack instead of 4),
 * sharing the velocity backtrace, clearance-SDF check, and mask DDA raymarch.
 */
export const thermalAdvectionMrtShader: string = `#version 300 es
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
${thermalBoundaryGLSL.replaceAll('texture2D(', 'texture(')}
${inlineMaskGLSL.replaceAll('texture2D(', 'texture(')}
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
`;

export const scalarDiffusionShader: string = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform sampler2D uRhs;
    uniform vec4 uAlpha;
    uniform vec4 uIsothermal;
${thermalBoundaryGLSL}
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
`;

export const scalarDiffusionExtractShader: string = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uSource;
    uniform vec4 uChannel;
    void main () {
        gl_FragColor = vec4(dot(texture2D(uSource, vUv), uChannel), 0.0, 0.0, 1.0);
    }
`;

export const scalarDiffusionMergeShader: string = `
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
`;

export const scalarRadiationShader: string = `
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
`;

export const emissionShader: string = `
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
`;

export const advectionShader: string = `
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
${inlineMaskGLSL}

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
`;

/**
 * Opt-in second-order MacCormack advection for the velocity field only (epic
 * 0001 Phase 2). Compiled into its own program; the shared advectionShader keeps
 * the dye/scalar/velocity semi-Lagrangian path byte-identical.
 *
 * Pass A (the engine forward-advects velocity into uPhiHat with no dissipation)
 * supplies phi_hat. This pass reconstructs phi^n (uVelocity), computes the
 * reverse-advected phi_bar, and forms the BFECC correction phi_hat + 0.5*(phi^n -
 * phi_bar). The Selle 2008 limiter clamps the result to the local stencil range
 * for monotonicity, and a first-order guard falls back to phi_hat next to solids
 * and open boundaries where the symmetric stencil would sample invalid data.
 *
 * Only runs WITH hardware linear filtering (the engine forces semi-Lagrangian
 * otherwise), so uVelocity sampling relies on hardware bilinear directly.
 */
export const advectionMacCormackShader: string = `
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
${inlineMaskGLSL}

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
`;

export const divergenceShader: string = `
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
`;

export const curlShader: string = `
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
`;

/**
 * Local vorticity-magnitude thresholds for adaptive confinement. Single-sourced
 * here (GL-free) and interpolated into the vorticityShader below; FluidEngine.ts
 * re-exports them so the TypeScript mirror and tests cannot drift from the GLSL.
 */
export const VORTICITY_ADAPTIVE_LO = 0.02;
export const VORTICITY_ADAPTIVE_HI = 0.08;

export const vorticityShader: string = `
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
        float adaptiveWeight = smoothstep(${VORTICITY_ADAPTIVE_LO}, ${VORTICITY_ADAPTIVE_HI}, omega);
        float confinement = mix(curl * C, curl * C * adaptiveWeight, clamp(uAdaptiveMix, 0.0, 1.0));
        force *= confinement * attenuation;
        force.y *= -1.0;

        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
	    }
	`;

export const viscosityShader: string = `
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
${inlineMaskGLSL}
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
`;

export const viscosityJacobi2Shader: string = `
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
${inlineMaskGLSL}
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
`;

export const wallFrictionShader: string = `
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
`;

/**
 * Jacobi pressure iteration. `uPressureScale` folds the warm-start memory
 * coefficient into the FIRST iteration (set to PRESSURE on iteration 0,
 * 1.0 afterwards) — the same math as the old standalone clear pass, since
 * Jacobi only reads the previous iterate through its neighbors, without a
 * full-resolution blit (epic 0001 1c). Neighbor solidity comes from the
 * face-aperture texture (1b); the C4 fetch keeps the substituted neighbor
 * consistent with the scaled center.
 */
export const pressureShader: string = `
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
`;

/**
 * Two Jacobi pressure iterations in ONE pass (epic 0001 — measured-regime
 * optimization). Profiling showed the loop is pass-count bound (~40 µs of
 * render-pass overhead per ping-pong blit on ANGLE/Metal), not bandwidth
 * bound, so halving pass count beats minimizing fetches.
 *
 * The inner level evaluates iteration k at the center and 4 neighbors; the
 * outer level combines them into iteration k+1. Positions are clamped to
 * texel centers so out-of-domain neighbors reproduce CLAMP_TO_EDGE single-
 * pass behavior exactly. `uScaleInner` carries the warm-start fold for the
 * first pair (see pressureShader).
 */
export const pressureJacobi2Shader: string = `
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
`;

export const gradientSubtractShader: string = `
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
${inlineMaskGLSL}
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
`;

/**
 * Multiplies a target FBO by an inline SDF mask. Used as a ping-pong blit
 * after each velocity and dye write to zero out cells outside (or inside)
 * the container shape. The SDF is computed per-fragment from uniforms — no
 * separate mask texture is needed.
 *
 * Shape selection via `uShapeType`:
 *   0 — circle:      1 inside, 0 outside. Aspect-corrected.
 *   1 — frame:        innerMask * outerMask. Box SDF in UV space (no aspect).
 *   2 — roundedRect:  1 inside, 0 outside. Inigo Quilez rounded-box SDF.
 *   3 — annulus:      1 in ring, 0 inside inner / outside outer. Aspect-corrected.
 */
export const applyMaskShader: string = `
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
`;

/*
 * Jump-flood signed distance field (ADR-0084). Seeds store the offset from
 * the texel to its nearest 0.5-coverage crossing, in texels, rather than an
 * absolute position: half floats keep ~1/1000-texel precision near the edge,
 * where accuracy matters, instead of ~0.25 texel at absolute coordinate 512.
 * |offset.x| > 5000 marks "no seed" (sentinel 1e4, see jump-flood.ts).
 */
export const solidMaskFromCoverageShader: string = `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uMaskTexture;

    void main () {
        float solid = texture2D(uMaskTexture, vUv).r < 0.5 ? 1.0 : 0.0;
        gl_FragColor = vec4(solid, 0.0, 0.0, 1.0);
    }
`;

export const solidNeighborsFromMaskShader: string = `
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
`;

export const jumpFloodSeedShader: string = `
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
`;

export const jumpFloodStepShader: string = `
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
`;

export const jumpFloodDistanceShader: string = `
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
`;

/**
 * Single-pass procedural opening fill ("Big Bang" homogeneous start -> rich tapestry).
 * uOutputKind == 0 writes dye (palette RGB marbling or scalar energy) + height dose;
 * uOutputKind == 1 writes aligned divergence-free curl velocity from the same streamfunction.
 */
export const initialFillShader: string = `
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
${inlineMaskGLSL}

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
        float h = clamp(${DYE_HEIGHT_CEILING} * (0.28 + 0.44 * fold), 0.0, ${DYE_HEIGHT_CEILING});
        gl_FragColor = vec4(rgb * im, h * im);
    }
`;

/**
 * 2-pass Selle-limited MacCormack advection for ordinary RGBA dye.
 * Pass 0 (uCorrection == 0): forward semi-Lagrangian estimate into scratch FBO.
 * Pass 1 (uCorrection == 1): reverse trace + 2x2 donor min/max limiter + dissipation.
 */
export const dyeAdvectionMacCormackShader: string = `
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
    uniform sampler2D uMarble;
    uniform float uRestore;
    uniform float uMarbleTime;
    uniform float uHeightCeiling;
    uniform float uMultiplicative;
    uniform sampler2D uStickyMask;
    uniform float uStickyStrength;
${inlineMaskGLSL}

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
        // Bounded motion of the cooled pattern avoids a stationary ghost.
        // Restore RGB only, leaving the live height and mask untouched.
        if (uRestore > 0.0) {
            vec2 uv = vUv + 0.025 * sin(vUv.yx * vec2(9.0, 7.0) + uMarbleTime * vec2(0.43, -0.37));
            if (inlineMaskValue(uv) > 0.5) {
                result.rgb = mix(result.rgb, texture2D(uMarble, uv).rgb, uRestore);
            }
        }
        gl_FragColor = result * im;
    }
`;

/**
 * Truly divergence-free analytic curl-noise drift + soft velocity ceiling so a
 * locked tapestry can breathe continuously while cursor strokes accelerate and relax cleanly.
 */
export const ambientDriftShader: string = `
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform float dt;
    uniform float uTime;
    uniform float uDriftStrength;
    uniform float uSeed;
    uniform float uFieldAspect;
${inlineMaskGLSL}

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
`;
