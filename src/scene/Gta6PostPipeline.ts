import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Dlss5Mode, TimeOfDayMode, WeatherMode } from '../types/sound';

// 8-phase Halton (2, 3) low-discrepancy sub-pixel jitter sequence centered around (0, 0)
const HALTON_JITTER_8: readonly [number, number][] = [
  [0.5 - 0.5, 0.333333 - 0.5],
  [0.25 - 0.5, 0.666667 - 0.5],
  [0.75 - 0.5, 0.111111 - 0.5],
  [0.125 - 0.5, 0.444444 - 0.5],
  [0.625 - 0.5, 0.777778 - 0.5],
  [0.375 - 0.5, 0.222222 - 0.5],
  [0.875 - 0.5, 0.555556 - 0.5],
  [0.0625 - 0.5, 0.888889 - 0.5],
];

const Dlss5TemporalUpscaleShader = {
  uniforms: {
    tCurrent: { value: null as THREE.Texture | null },
    tHistory: { value: null as THREE.Texture | null },
    uInternalRes: { value: new THREE.Vector2(1280, 720) },
    uOutputRes: { value: new THREE.Vector2(1280, 720) },
    uRenderScale: { value: 1.0 },
    uBlendWeight: { value: 0.58 },
    uMotionFactor: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tCurrent;
    uniform sampler2D tHistory;
    uniform vec2 uInternalRes;
    uniform vec2 uOutputRes;
    uniform float uRenderScale;
    uniform float uBlendWeight;
    uniform float uMotionFactor;
    varying vec2 vUv;

    vec3 rgbToYCoCg(vec3 c) {
      float y = dot(c, vec3(0.25, 0.5, 0.25));
      float co = dot(c, vec3(0.5, 0.0, -0.5));
      float cg = dot(c, vec3(-0.25, 0.5, -0.25));
      return vec3(y, co, cg);
    }

    vec3 yCoCgToRgb(vec3 ycocg) {
      float t = ycocg.x - ycocg.z;
      float r = t + ycocg.y;
      float g = ycocg.x + ycocg.z;
      float b = t - ycocg.y;
      return clamp(vec3(r, g, b), 0.0, 1.0);
    }

    // 5-tap optimized Catmull-Rom neural-grade spatial upscaler for crisp sub-texel edges
    vec3 sampleCatmullRom5Tap(sampler2D tex, vec2 uv, vec2 texSize) {
      vec2 samplePos = uv * texSize;
      vec2 texPos1 = floor(samplePos - 0.5) + 0.5;
      vec2 f = samplePos - texPos1;
      vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
      vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
      vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
      vec2 w3 = f * f * (-0.5 + 0.5 * f);

      vec2 w12 = w1 + w2;
      vec2 offset12 = w2 / max(w12, vec2(0.0001));
      vec2 invTexSize = 1.0 / max(texSize, vec2(1.0));

      vec2 tc0 = (texPos1 - 1.0) * invTexSize;
      vec2 tc3 = (texPos1 + 2.0) * invTexSize;
      vec2 tc12 = (texPos1 + offset12) * invTexSize;

      vec3 s = vec3(0.0);
      float wSum = 0.0;

      float wt = w12.x * w0.y;
      s += texture2D(tex, clamp(vec2(tc12.x, tc0.y), 0.0005, 0.9995)).rgb * wt;
      wSum += wt;

      float wl = w0.x * w12.y;
      s += texture2D(tex, clamp(vec2(tc0.x, tc12.y), 0.0005, 0.9995)).rgb * wl;
      wSum += wl;

      float wc = w12.x * w12.y;
      s += texture2D(tex, clamp(vec2(tc12.x, tc12.y), 0.0005, 0.9995)).rgb * wc;
      wSum += wc;

      float wr = w3.x * w12.y;
      s += texture2D(tex, clamp(vec2(tc3.x, tc12.y), 0.0005, 0.9995)).rgb * wr;
      wSum += wr;

      float wb = w12.x * w3.y;
      s += texture2D(tex, clamp(vec2(tc12.x, tc3.y), 0.0005, 0.9995)).rgb * wb;
      wSum += wb;

      return clamp(s / max(wSum, 0.0001), 0.0, 1.0);
    }

    void main() {
      vec2 invInt = 1.0 / max(uInternalRes, vec2(1.0));

      vec3 cCenter = texture2D(tCurrent, vUv).rgb;
      vec3 upscaled = uRenderScale < 0.985
        ? sampleCatmullRom5Tap(tCurrent, vUv, uInternalRes)
        : cCenter;

      if (uBlendWeight <= 0.001) {
        gl_FragColor = vec4(upscaled, 1.0);
        return;
      }

      // Cross + diagonal 5-sample variance neighborhood clamp in YCoCg space (anti-ghosting)
      vec3 cN = texture2D(tCurrent, clamp(vUv + vec2(0.0, invInt.y), 0.0005, 0.9995)).rgb;
      vec3 cS = texture2D(tCurrent, clamp(vUv - vec2(0.0, invInt.y), 0.0005, 0.9995)).rgb;
      vec3 cE = texture2D(tCurrent, clamp(vUv + vec2(invInt.x, 0.0), 0.0005, 0.9995)).rgb;
      vec3 cW = texture2D(tCurrent, clamp(vUv - vec2(invInt.x, 0.0), 0.0005, 0.9995)).rgb;

      vec3 minRgb = min(cCenter, min(min(cN, cS), min(cE, cW)));
      vec3 maxRgb = max(cCenter, max(max(cN, cS), max(cE, cW)));
      // Clamp Catmull-Rom negative lobes so sharp contrast lines have zero dark halos
      upscaled = clamp(upscaled, minRgb * 0.98, maxRgb * 1.02);

      vec3 yC = rgbToYCoCg(cCenter);
      vec3 yN = rgbToYCoCg(cN);
      vec3 yS = rgbToYCoCg(cS);
      vec3 yE = rgbToYCoCg(cE);
      vec3 yW = rgbToYCoCg(cW);

      vec3 m1 = (yC + yN + yS + yE + yW) * 0.2;
      vec3 m2 = (yC * yC + yN * yN + yS * yS + yE * yE + yW * yW) * 0.2;
      vec3 sigma = sqrt(max(vec3(0.0), m2 - m1 * m1));
      float gamma = mix(1.22, 0.68, clamp(uMotionFactor, 0.0, 1.0));
      vec3 boxMin = m1 - sigma * gamma;
      vec3 boxMax = m1 + sigma * gamma;

      vec3 histRgb = texture2D(tHistory, vUv).rgb;
      vec3 histY = clamp(rgbToYCoCg(histRgb), boxMin, boxMax);
      vec3 clampedHist = yCoCgToRgb(histY);

      // Adaptive luma rejection prevents smearing when stage lights flash or trucks rush past
      float lumaDiff = abs(yC.x - rgbToYCoCg(histRgb).x);
      float reject = smoothstep(0.06, 0.26, lumaDiff);
      float finalBlend = uBlendWeight * (1.0 - reject * 0.72);

      vec3 resolved = mix(upscaled, clampedHist, finalBlend);
      gl_FragColor = vec4(clamp(resolved, 0.0, 1.0), 1.0);
    }
  `,
};

const Dlss5RcasGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0.0 },
    uContrast: { value: 1.09 },
    uSaturation: { value: 1.08 },
    uVibrance: { value: 0.16 },
    uSharpness: { value: 0.34 },
    uRcasStrength: { value: 0.68 },
    uRayRecon: { value: 0.48 },
    uEdgeAa: { value: 1.0 },
    uVignette: { value: 0.16 },
    uChromatic: { value: 0.00045 },
    uGrain: { value: 0.011 },
    uShadowTint: { value: new THREE.Color(0x0c1b2e) },
    uHighlightTint: { value: new THREE.Color(0xfff4e0) },
    uSplitStrength: { value: 0.13 },
    uWarmth: { value: 0.04 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVibrance;
    uniform float uSharpness;
    uniform float uRcasStrength;
    uniform float uRayRecon;
    uniform float uEdgeAa;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uGrain;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uSplitStrength;
    uniform float uWarmth;
    varying vec2 vUv;

    float getLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    float filmHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);

      // Subtle optical edge chromatic dispersion only at far lens periphery
      vec2 caOffset = centered * (uChromatic * r2 * 2.8);
      vec3 center;
      if (uChromatic > 0.00001) {
        center.r = texture2D(tDiffuse, clamp(vUv + caOffset, 0.0005, 0.9995)).r;
        center.g = texture2D(tDiffuse, vUv).g;
        center.b = texture2D(tDiffuse, clamp(vUv - caOffset, 0.0005, 0.9995)).b;
      } else {
        center = texture2D(tDiffuse, vUv).rgb;
      }

      vec3 nN = texture2D(tDiffuse, clamp(vUv + vec2(0.0, texel.y), 0.0005, 0.9995)).rgb;
      vec3 nS = texture2D(tDiffuse, clamp(vUv - vec2(0.0, texel.y), 0.0005, 0.9995)).rgb;
      vec3 nE = texture2D(tDiffuse, clamp(vUv + vec2(texel.x, 0.0), 0.0005, 0.9995)).rgb;
      vec3 nW = texture2D(tDiffuse, clamp(vUv - vec2(texel.x, 0.0), 0.0005, 0.9995)).rgb;

      vec3 base = center;

      // 1. Edge-Directed Sub-Pixel Smoothing (eliminates diagonal cable & truss jaggies)
      if (uEdgeAa > 0.01) {
        float lC = getLuma(center);
        float lN = getLuma(nN);
        float lS = getLuma(nS);
        float lE = getLuma(nE);
        float lW = getLuma(nW);
        float gradV = abs(lN - lS);
        float gradH = abs(lE - lW);
        float lMax = max(lC, max(max(lN, lS), max(lE, lW)));
        float lMin = min(lC, min(min(lN, lS), min(lE, lW)));
        float edgeContrast = lMax - lMin;
        if (edgeContrast > max(0.065, lMax * 0.14)) {
          vec3 edgeSmooth = gradH > gradV ? (nN + nS) * 0.5 : (nE + nW) * 0.5;
          base = mix(base, edgeSmooth, 0.18 * uEdgeAa);
        }
      }

      // 2. AMD/NVIDIA RCAS (Robust Contrast Adaptive Sharpening) — recovers micro-detail cleanly with zero halos
      if (uRcasStrength > 0.01 || uSharpness > 0.01) {
        float strength = clamp(max(uRcasStrength, uSharpness * 1.45), 0.0, 1.0);
        vec3 min4 = min(min(nN, nS), min(nE, nW));
        vec3 max4 = max(max(nN, nS), max(nE, nW));
        float minL = min(getLuma(min4), getLuma(base));
        float maxL = max(getLuma(max4), getLuma(base));
        float amp = clamp(min(minL, 1.0 - maxL) / max(maxL, 0.001), 0.0, 1.0);
        float peak = -1.0 / mix(12.5, 5.4, strength);
        float w = clamp(sqrt(amp) * peak, -0.175, 0.0);
        vec3 rcas = (base + w * (nN + nS + nE + nW)) / max(1.0 + 4.0 * w, 0.001);
        base = clamp(rcas, 0.0, 1.0);
      }

      // 3. DLSS 5 Ray-Reconstruction Specular Clarity, Local Crevice Micro-AO & Subtle Anamorphic Glint
      if (uRayRecon > 0.01) {
        vec3 avg4 = (nN + nS + nE + nW) * 0.25;
        vec3 microRelief = base - avg4;
        float reliefLen = length(microRelief);
        float reliefGuard = 1.0 / (1.0 + reliefLen * 6.0);
        float lum0 = getLuma(base);
        float specMask = smoothstep(0.56, 0.96, lum0);
        float cavityMask = (1.0 - smoothstep(0.04, 0.44, lum0)) * 0.52;

        // Subtle horizontal cinema lens streak on intense HDR highlights (headlights, sun glints, stage lamps)
        vec3 hL = texture2D(tDiffuse, clamp(vUv - vec2(texel.x * 5.0, 0.0), 0.0005, 0.9995)).rgb;
        vec3 hR = texture2D(tDiffuse, clamp(vUv + vec2(texel.x * 5.0, 0.0), 0.0005, 0.9995)).rgb;
        vec3 anamorphic = max(vec3(0.0), (hL + hR) * 0.5 - vec3(0.84)) * (0.28 * uRayRecon);

        base = clamp(
          base + microRelief * (uRayRecon * 0.78 * reliefGuard)
               + vec3(0.018, 0.02, 0.022) * (specMask * uRayRecon)
               - vec3(0.016) * (cavityMask * uRayRecon * smoothstep(0.008, 0.075, reliefLen))
               + anamorphic * vec3(0.92, 0.96, 1.05),
          0.0,
          1.0
        );
      }

      // 4. GTA 6 / RAGE 9 Real-Life Filmic S-Curve Contrast + Natural Highlight Compression (kills plastic CGI look)
      vec3 col = clamp((base - 0.5) * uContrast + 0.5, 0.0, 1.0);
      vec3 sCurve = col * col * (3.0 - 2.0 * col);
      col = mix(col, sCurve, 0.24);
      // Soft photographic shadow toe lift + highlight shoulder roll-off
      col = mix(col, col / (0.86 + col * 0.16), 0.22);

      // 5. Realistic Natural Color Science (protects foliage & skin from neon cartoon oversaturation)
      float luma = getLuma(col);
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float hiShoulder = smoothstep(0.66, 1.0, luma);
      float greenGuard = smoothstep(0.06, 0.32, col.g - max(col.r, col.b));
      float vibBoost = mix(uSaturation + uVibrance * (1.0 - sat), 0.92, hiShoulder * 0.45);
      vibBoost = mix(vibBoost, min(vibBoost, 0.98), greenGuard * 0.55);
      col = mix(vec3(luma), col, vibBoost);

      // 6. RAGE 9 Dual Split-Toning (deep atmospheric shadows + natural sunlit/neon highlights)
      float shadowWeight = pow(1.0 - clamp(luma, 0.0, 1.0), 1.9);
      float highWeight = pow(clamp(luma, 0.0, 1.0), 1.55);
      col = mix(col, col * (vec3(0.76) + uShadowTint * 0.62), shadowWeight * uSplitStrength);
      col = mix(col, col * (vec3(0.86) + uHighlightTint * 0.24), highWeight * uSplitStrength * 0.9);

      // Gentle sun warmth / cool mood bias
      col.r += uWarmth * 0.036 * (0.4 + highWeight * 0.6);
      col.b -= uWarmth * 0.028 * (0.4 + highWeight * 0.6);

      // 7. Subtle 35mm Optical Cinema Sensor Grain (eliminates synthetic smooth 3D gradients)
      if (uGrain > 0.0001) {
        float gNoise = filmHash(gl_FragCoord.xy + fract(uTime * 17.3) * 251.0) - 0.5;
        float midMask = 1.0 - abs(luma - 0.5) * 1.45;
        col += vec3(gNoise * uGrain * clamp(midMask + 0.35, 0.25, 1.0));
      }

      // Subtle cinema lens vignette
      float vig = smoothstep(0.94, 0.16, r2 * 1.45);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export interface Gta6PostPipelineHandles {
  composer: EffectComposer;
  updateMood: (
    timeOfDay: TimeOfDayMode,
    weather: WeatherMode,
    inStudio: boolean,
    bloomEnabled: boolean,
    ultraClarity: boolean,
    dlssMode?: Dlss5Mode,
    internalScale?: number
  ) => void;
  resize: (
    width: number,
    height: number,
    outputPixelRatio: number,
    internalScale?: number
  ) => void;
  render: () => void;
  dispose: () => void;
}

export function createGta6PostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  outputPixelRatio: number,
  isMobileViewport: boolean
): Gta6PostPipelineHandles | null {
  try {
    let curLogicalW = Math.max(1, width);
    let curLogicalH = Math.max(1, height);
    let curOutputDpr = Math.max(1, outputPixelRatio);
    let curInternalScale = 1.0;

    let outputW = Math.max(1, Math.floor(curLogicalW * curOutputDpr));
    let outputH = Math.max(1, Math.floor(curLogicalH * curOutputDpr));
    let internalW = outputW;
    let internalH = outputH;

    const maxSamples = renderer.capabilities.isWebGL2
      ? Math.min(isMobileViewport ? 2 : 4, renderer.capabilities.maxSamples || 0)
      : 0;

    // Linear HDR RenderTarget keeps speculars & emissive lights > 1.0 for clean selective bloom
    const renderTarget = new THREE.WebGLRenderTarget(internalW, internalH, {
      type: THREE.HalfFloatType,
      samples: maxSamples,
    });

    const composer = new EffectComposer(renderer, renderTarget);
    composer.renderToScreen = false;
    composer.setPixelRatio(curOutputDpr * curInternalScale);
    composer.setSize(curLogicalW, curLogicalH);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    // Half-resolution optical HDR bloom (silky fast on mobile & desktop, glows strictly on true HDR lights)
    const bloomRes = new THREE.Vector2(
      Math.max(1, Math.floor(internalW * 0.5)),
      Math.max(1, Math.floor(internalH * 0.5))
    );
    const bloomPass = new UnrealBloomPass(bloomRes, 0.3, 0.48, 0.96);
    composer.addPass(bloomPass);

    // OutputPass performs Three.js ACESFilmicToneMapping + Linear -> sRGB conversion into composer.readBuffer
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const historyType = renderer.capabilities.isWebGL2
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;
    let historyTargetA = new THREE.WebGLRenderTarget(outputW, outputH, {
      type: historyType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    let historyTargetB = new THREE.WebGLRenderTarget(outputW, outputH, {
      type: historyType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const temporalUniforms = THREE.UniformsUtils.clone(Dlss5TemporalUpscaleShader.uniforms);
    const temporalMat = new THREE.ShaderMaterial({
      uniforms: temporalUniforms,
      vertexShader: Dlss5TemporalUpscaleShader.vertexShader,
      fragmentShader: Dlss5TemporalUpscaleShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const temporalScene = new THREE.Scene();
    temporalScene.add(new THREE.Mesh(quadGeo, temporalMat));

    const gradeUniforms = THREE.UniformsUtils.clone(Dlss5RcasGradeShader.uniforms);
    const gradeMat = new THREE.ShaderMaterial({
      uniforms: gradeUniforms,
      vertexShader: Dlss5RcasGradeShader.vertexShader,
      fragmentShader: Dlss5RcasGradeShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const gradeScene = new THREE.Scene();
    gradeScene.add(new THREE.Mesh(quadGeo, gradeMat));

    gradeUniforms.uResolution.value.set(outputW, outputH);
    temporalUniforms.uInternalRes.value.set(internalW, internalH);
    temporalUniforms.uOutputRes.value.set(outputW, outputH);

    let lastMoodSig = '';
    let activeDlssMode: Dlss5Mode = 'auto';
    let frameIndex = 0;
    let hasValidHistory = false;
    let prevCamX = camera.position.x;
    let prevCamY = camera.position.y;
    let prevCamZ = camera.position.z;
    let prevQuatX = camera.quaternion.x;
    let prevQuatY = camera.quaternion.y;
    let prevQuatZ = camera.quaternion.z;
    let prevQuatW = camera.quaternion.w;

    const resize = (
      nextW: number,
      nextH: number,
      nextOutputDpr: number,
      nextInternalScale?: number
    ) => {
      const w = Math.max(1, nextW);
      const h = Math.max(1, nextH);
      const outDpr = Math.max(1, nextOutputDpr);
      const inScale =
        nextInternalScale !== undefined
          ? Math.max(0.62, Math.min(1.0, nextInternalScale))
          : curInternalScale;

      const nextOutW = Math.max(1, Math.floor(w * outDpr));
      const nextOutH = Math.max(1, Math.floor(h * outDpr));
      const nextIntDpr = outDpr * inScale;
      const nextIntW = Math.max(1, Math.floor(w * nextIntDpr));
      const nextIntH = Math.max(1, Math.floor(h * nextIntDpr));

      const internalChanged =
        nextIntW !== internalW ||
        nextIntH !== internalH ||
        w !== curLogicalW ||
        h !== curLogicalH;
      const outputChanged = nextOutW !== outputW || nextOutH !== outputH;

      curLogicalW = w;
      curLogicalH = h;
      curOutputDpr = outDpr;
      curInternalScale = inScale;

      if (internalChanged) {
        internalW = nextIntW;
        internalH = nextIntH;
        composer.setPixelRatio(nextIntDpr);
        composer.setSize(w, h);
        bloomPass.resolution.set(
          Math.max(1, Math.floor(internalW * 0.5)),
          Math.max(1, Math.floor(internalH * 0.5))
        );
        temporalUniforms.uInternalRes.value.set(internalW, internalH);
      }

      if (outputChanged) {
        outputW = nextOutW;
        outputH = nextOutH;
        historyTargetA.setSize(outputW, outputH);
        historyTargetB.setSize(outputW, outputH);
        temporalUniforms.uOutputRes.value.set(outputW, outputH);
        gradeUniforms.uResolution.value.set(outputW, outputH);
        hasValidHistory = false;
      }
      temporalUniforms.uRenderScale.value = curInternalScale;
    };

    const updateMood = (
      timeOfDay: TimeOfDayMode,
      weather: WeatherMode,
      inStudio: boolean,
      bloomEnabled: boolean,
      ultraClarity: boolean,
      dlssMode: Dlss5Mode = activeDlssMode,
      internalScale?: number
    ) => {
      if (internalScale !== undefined && Math.abs(internalScale - curInternalScale) > 0.01) {
        resize(curLogicalW, curLogicalH, curOutputDpr, internalScale);
      }
      const sig = `${timeOfDay}|${weather}|${inStudio ? 1 : 0}|${bloomEnabled ? 1 : 0}|${ultraClarity ? 1 : 0}|${dlssMode}|${curInternalScale.toFixed(2)}`;
      if (sig === lastMoodSig) return;
      lastMoodSig = sig;
      if (dlssMode !== activeDlssMode) {
        activeDlssMode = dlssMode;
        if (dlssMode === 'off') hasValidHistory = false;
      }

      bloomPass.enabled = bloomEnabled;
      const u = gradeUniforms;
      const isRain = weather === 'hujan';
      const isCloudy = weather === 'mendung';

      if (inStudio) {
        bloomPass.threshold = 0.84;
        bloomPass.strength = timeOfDay === 'malam' ? 0.44 : 0.34;
        bloomPass.radius = 0.52;
        u.uContrast.value = 1.11;
        u.uSaturation.value = 1.12;
        u.uVibrance.value = 0.2;
        u.uShadowTint.value.setHex(0x0d1b33);
        u.uHighlightTint.value.setHex(0xfff1dc);
        u.uSplitStrength.value = 0.14;
        u.uWarmth.value = 0.02;
        u.uVignette.value = 0.18;
      } else if (timeOfDay === 'sore') {
        bloomPass.threshold = isRain ? 0.88 : 0.86;
        bloomPass.strength = isRain ? 0.36 : 0.42;
        bloomPass.radius = 0.56;
        u.uContrast.value = 1.12;
        u.uSaturation.value = 1.18;
        u.uVibrance.value = 0.26;
        u.uShadowTint.value.setHex(0x28143d);
        u.uHighlightTint.value.setHex(0xffc98b);
        u.uSplitStrength.value = 0.22;
        u.uWarmth.value = 0.26;
        u.uVignette.value = 0.18;
      } else if (timeOfDay === 'malam') {
        bloomPass.threshold = 0.76;
        bloomPass.strength = isRain ? 0.58 : 0.52;
        bloomPass.radius = 0.6;
        u.uContrast.value = 1.14;
        u.uSaturation.value = 1.16;
        u.uVibrance.value = 0.24;
        u.uShadowTint.value.setHex(0x091630);
        u.uHighlightTint.value.setHex(0xd6ecff);
        u.uSplitStrength.value = 0.2;
        u.uWarmth.value = -0.06;
        u.uVignette.value = 0.2;
      } else if (timeOfDay === 'pagi') {
        bloomPass.threshold = 0.98;
        bloomPass.strength = isRain ? 0.22 : 0.28;
        bloomPass.radius = 0.46;
        u.uContrast.value = 1.09;
        u.uSaturation.value = 1.14;
        u.uVibrance.value = 0.22;
        u.uShadowTint.value.setHex(0x10273e);
        u.uHighlightTint.value.setHex(0xfff2d2);
        u.uSplitStrength.value = 0.16;
        u.uWarmth.value = 0.1;
        u.uVignette.value = 0.14;
      } else {
        bloomPass.threshold = isRain || isCloudy ? 0.96 : 1.04;
        bloomPass.strength = isRain ? 0.26 : isCloudy ? 0.2 : 0.25;
        bloomPass.radius = 0.42;
        u.uContrast.value = isRain ? 1.12 : 1.08;
        u.uSaturation.value = isRain ? 1.08 : 1.15;
        u.uVibrance.value = isRain ? 0.18 : 0.24;
        u.uShadowTint.value.setHex(isRain ? 0x132234 : 0x0e2942);
        u.uHighlightTint.value.setHex(isRain ? 0xdbe7f5 : 0xfff7e4);
        u.uSplitStrength.value = isRain ? 0.18 : 0.15;
        u.uWarmth.value = isRain ? -0.08 : 0.06;
        u.uVignette.value = 0.14;
      }

      const dlssOn = dlssMode !== 'off';
      const upscaleBoost = Math.max(0, 1.0 - curInternalScale) * 0.95;
      const rainSpecBoost = isRain ? 0.08 : 0.0;
      u.uSharpness.value = ultraClarity ? 0.28 : 0.2;
      u.uRcasStrength.value = dlssOn
        ? Math.min(0.95, (ultraClarity ? 0.72 : 0.56) + upscaleBoost)
        : ultraClarity
          ? 0.28
          : 0.16;
      u.uRayRecon.value = dlssOn
        ? Math.min(
            0.76,
            (dlssMode === 'quality' || ultraClarity
              ? 0.6
              : dlssMode === 'performance'
                ? 0.38
                : 0.5) + rainSpecBoost
          )
        : 0.0;
      u.uEdgeAa.value = dlssOn ? 1.0 : 0.25;
      u.uChromatic.value = ultraClarity ? 0.00048 : 0.0;
      // Subtle 35mm photographic sensor grain (stronger in night/sunset low-light, razor-subtle in bright daylight)
      u.uGrain.value =
        timeOfDay === 'malam'
          ? 0.018
          : timeOfDay === 'sore' || isRain
            ? 0.013
            : 0.009;
      // Ground saturation slightly toward real-life Leica / RAGE 9 natural color science
      u.uSaturation.value *= 0.94;
      u.uVibrance.value *= 0.82;
    };

    let grainClock = 0;
    const render = () => {
      grainClock = (grainClock + 0.016) % 100.0;
      gradeUniforms.uTime.value = grainClock;
      const dlssOn = activeDlssMode !== 'off';
      const posDelta =
        Math.abs(camera.position.x - prevCamX) +
        Math.abs(camera.position.y - prevCamY) +
        Math.abs(camera.position.z - prevCamZ);
      const qDot = Math.abs(
        camera.quaternion.x * prevQuatX +
          camera.quaternion.y * prevQuatY +
          camera.quaternion.z * prevQuatZ +
          camera.quaternion.w * prevQuatW
      );
      const rotDelta = Math.max(0, 1.0 - qDot);
      const motionFactor = Math.min(1.0, posDelta * 1.85 + rotDelta * 52.0);
      const wasTeleport = posDelta > 3.2;

      prevCamX = camera.position.x;
      prevCamY = camera.position.y;
      prevCamZ = camera.position.z;
      prevQuatX = camera.quaternion.x;
      prevQuatY = camera.quaternion.y;
      prevQuatZ = camera.quaternion.z;
      prevQuatW = camera.quaternion.w;

      // Apply Halton sub-pixel jitter only for HDR scene rendering, then restore immediately
      // so raycasting, HUD & shadows keep exact unjittered camera projection matrices.
      const origProj8 = camera.projectionMatrix.elements[8];
      const origProj9 = camera.projectionMatrix.elements[9];
      if (dlssOn) {
        frameIndex = (frameIndex + 1) & 7;
        const [hx, hy] = HALTON_JITTER_8[frameIndex];
        const jitterAmp = isMobileViewport ? 0.58 : 0.68;
        camera.projectionMatrix.elements[8] = origProj8 + (hx * 2.0 * jitterAmp) / internalW;
        camera.projectionMatrix.elements[9] = origProj9 + (hy * 2.0 * jitterAmp) / internalH;
      }

      composer.render();

      if (dlssOn) {
        camera.projectionMatrix.elements[8] = origProj8;
        camera.projectionMatrix.elements[9] = origProj9;
      }

      if (dlssOn) {
        const steadyBlend = activeDlssMode === 'quality' ? 0.64 : 0.58;
        const fastPanBlend = 0.14;
        temporalUniforms.tCurrent.value = composer.readBuffer.texture;
        temporalUniforms.tHistory.value = historyTargetA.texture;
        temporalUniforms.uMotionFactor.value = motionFactor;
        temporalUniforms.uBlendWeight.value =
          hasValidHistory && !wasTeleport
            ? steadyBlend + (fastPanBlend - steadyBlend) * motionFactor
            : 0.0;

        renderer.setRenderTarget(historyTargetB);
        renderer.render(temporalScene, quadCam);

        gradeUniforms.tDiffuse.value = historyTargetB.texture;
        renderer.setRenderTarget(null);
        renderer.render(gradeScene, quadCam);

        const tmp = historyTargetA;
        historyTargetA = historyTargetB;
        historyTargetB = tmp;
        hasValidHistory = true;
      } else {
        gradeUniforms.tDiffuse.value = composer.readBuffer.texture;
        renderer.setRenderTarget(null);
        renderer.render(gradeScene, quadCam);
      }
    };

    const dispose = () => {
      quadGeo.dispose();
      temporalMat.dispose();
      gradeMat.dispose();
      historyTargetA.dispose();
      historyTargetB.dispose();
      renderTarget.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
    };

    return {
      composer,
      updateMood,
      resize,
      render,
      dispose,
    };
  } catch {
    return null;
  }
}
