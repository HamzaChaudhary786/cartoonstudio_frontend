import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  ColorGradingSettings,
  KeyframeChannel,
  PBRMaterialSettings,
  RenderPipelineConfig,
  SubMeshMaterialCategory,
} from "@/types/studio";
import { ColorManagement } from "./colorManagement";

/**
 * Anima 3D Rendering & Post-Processing Pipeline
 * Module 27: Physically Based GI, SSAO, SSR, Shadow Quality, Anti-Aliasing, & Tone-Mapping
 */

export const RENDER_PIPELINE_PRESETS: Record<string, RenderPipelineConfig> = {
  cinematic_hdr: {
    profile_name: "cinematic_hdr",
    shadow_map_resolution: 2048,
    soft_shadows: true,
    shadow_bias: -0.0001,
    ssao_enabled: true,
    ssao_radius: 0.5,
    ssao_kernel_size: 16,
    ssr_enabled: true,
    bloom_enabled: true,
    bloom_strength: 0.35,
    bloom_threshold: 0.85,
    tone_mapping: "ACESFilmic",
    anti_aliasing: "SMAA",
    hdr_exposure: 1.0,
  },
  pixar_punchy: {
    profile_name: "pixar_punchy",
    shadow_map_resolution: 2048,
    soft_shadows: true,
    shadow_bias: -0.0001,
    ssao_enabled: true,
    ssao_radius: 0.65,
    ssao_kernel_size: 16,
    ssr_enabled: false,
    bloom_enabled: true,
    bloom_strength: 0.25,
    bloom_threshold: 0.9,
    tone_mapping: "ACESFilmic",
    anti_aliasing: "SMAA",
    hdr_exposure: 1.15,
  },
  soft_fairytale: {
    profile_name: "soft_fairytale",
    shadow_map_resolution: 1024,
    soft_shadows: true,
    shadow_bias: -0.0002,
    ssao_enabled: true,
    ssao_radius: 0.4,
    ssao_kernel_size: 12,
    ssr_enabled: false,
    bloom_enabled: true,
    bloom_strength: 0.5,
    bloom_threshold: 0.75,
    tone_mapping: "Reinhard",
    anti_aliasing: "FXAA",
    hdr_exposure: 1.2,
  },
  performance_low: {
    profile_name: "performance_low",
    shadow_map_resolution: 1024,
    soft_shadows: false,
    shadow_bias: -0.0005,
    ssao_enabled: false,
    ssao_radius: 0.3,
    ssao_kernel_size: 8,
    ssr_enabled: false,
    bloom_enabled: false,
    bloom_strength: 0.0,
    bloom_threshold: 1.0,
    tone_mapping: "Linear",
    anti_aliasing: "FXAA",
    hdr_exposure: 1.0,
  },
  ultra_production: {
    profile_name: "ultra_production",
    shadow_map_resolution: 4096,
    soft_shadows: true,
    shadow_bias: -0.00005,
    ssao_enabled: true,
    ssao_radius: 0.75,
    ssao_kernel_size: 32,
    ssr_enabled: true,
    bloom_enabled: true,
    bloom_strength: 0.4,
    bloom_threshold: 0.8,
    tone_mapping: "ACESFilmic",
    anti_aliasing: "TAA_2x",
    hdr_exposure: 1.0,
  },
};

export class ThreePostProcessing {
  /**
   * Applies the render pipeline configuration directly to a WebGLRenderer instance
   */
  public static applyToRenderer(
    renderer: THREE.WebGLRenderer,
    config: RenderPipelineConfig
  ): void {
    // 1. Tone Mapping
    switch (config.tone_mapping) {
      case "ACESFilmic":
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        break;
      case "Cineon":
        renderer.toneMapping = THREE.CineonToneMapping;
        break;
      case "Reinhard":
        renderer.toneMapping = THREE.ReinhardToneMapping;
        break;
      case "AgX":
        renderer.toneMapping = (THREE as any).AgXToneMapping ?? THREE.ACESFilmicToneMapping;
        break;
      case "Linear":
      default:
        renderer.toneMapping = THREE.LinearToneMapping;
        break;
    }

    renderer.toneMappingExposure = config.hdr_exposure;

    // 2. Shadows
    renderer.shadowMap.enabled = true;
    if (config.soft_shadows) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      renderer.shadowMap.type = THREE.BasicShadowMap;
    }

    // 3. Pixel ratio based on anti-aliasing preset
    if (typeof window !== "undefined") {
      const baseDpr = window.devicePixelRatio || 1;
      if (config.anti_aliasing === "TAA_2x") {
        renderer.setPixelRatio(Math.min(2.0, baseDpr * 1.5));
      } else if (config.anti_aliasing === "FXAA") {
        renderer.setPixelRatio(Math.min(1.0, baseDpr));
      } else {
        renderer.setPixelRatio(Math.min(1.5, baseDpr));
      }
    }
  }

  /**
   * Configure scene lights for high-fidelity shadows matching pipeline config
   */
  public static configureSceneLights(scene: THREE.Scene, config: RenderPipelineConfig): void {
    scene.traverse((obj) => {
      if ((obj as THREE.Light).isLight) {
        const light = obj as THREE.DirectionalLight | THREE.SpotLight;
        if (light.shadow && light.shadow.map) {
          light.shadow.mapSize.width = config.shadow_map_resolution;
          light.shadow.mapSize.height = config.shadow_map_resolution;
          light.shadow.bias = config.shadow_bias;
          if (light.shadow.map) {
            light.shadow.map.dispose();
            (light.shadow as any).map = null;
          }
        }
      }
    });
  }
}

function evalCubicBezier1D(u: number, y0: number, c1y: number, c2y: number, y1: number): number {
  const iu = 1 - u;
  return iu * iu * iu * y0 + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * y1;
}

/**
 * Evaluates a CurveEditorModal KeyframeChannel at query timestamp tQuery using cubic Bezier segment easing.
 */
export function evaluateBezierChannelAtTime(
  channel: KeyframeChannel | undefined,
  tQuery: number
): number | null {
  if (!channel || !channel.keyframes || channel.keyframes.length === 0) return null;
  const kfs = [...channel.keyframes].sort((a, b) => a.time - b.time);
  if (tQuery <= kfs[0].time) return kfs[0].value;
  if (tQuery >= kfs[kfs.length - 1].time) return kfs[kfs.length - 1].value;

  for (let i = 0; i < kfs.length - 1; i++) {
    const p0 = kfs[i];
    const p1 = kfs[i + 1];
    if (tQuery >= p0.time && tQuery <= p1.time) {
      const span = Math.max(0.0001, p1.time - p0.time);
      const segT = (tQuery - p0.time) / span;
      if (p0.easing === "linear") {
        return p0.value + (p1.value - p0.value) * segT;
      }
      if (p0.easing === "ease_in") {
        return evalCubicBezier1D(segT, p0.value, p0.value, THREE.MathUtils.lerp(p0.value, p1.value, 0.85), p1.value);
      }
      if (p0.easing === "ease_out") {
        return evalCubicBezier1D(segT, p0.value, THREE.MathUtils.lerp(p0.value, p1.value, 0.15), p1.value, p1.value);
      }
      if (p0.easing === "custom" && p0.handleOut && p1.handleIn) {
        return evalCubicBezier1D(segT, p0.value, p0.value + p0.handleOut.y, p1.value + p1.handleIn.y, p1.value);
      }
      const smooth = segT * segT * (3 - 2 * segT);
      return p0.value + (p1.value - p0.value) * smooth;
    }
  }
  return kfs[0].value;
}

const _lutTextureCache = new Map<string, { tex: THREE.DataTexture; size: number }>();

function build2DUnwrappedLutTexture(cubeText: string): { tex: THREE.DataTexture; size: number } | null {
  const cached = _lutTextureCache.get(cubeText);
  if (cached) return cached;
  try {
    const parsed = ColorManagement.parseCubeLUT(cubeText);
    const size = parsed.size || 32;
    const expectedTriplets = size * size * size;
    if (parsed.data.length < expectedTriplets * 3) return null;

    const width = size * size;
    const height = size;
    const rgba = new Uint8Array(width * height * 4);
    for (let b = 0; b < size; b++) {
      for (let g = 0; g < size; g++) {
        for (let r = 0; r < size; r++) {
          const srcIdx = (b * size * size + g * size + r) * 3;
          const x = b * size + r;
          const y = g;
          const dstIdx = (y * width + x) * 4;
          rgba[dstIdx] = Math.round(Math.min(1, Math.max(0, parsed.data[srcIdx])) * 255);
          rgba[dstIdx + 1] = Math.round(Math.min(1, Math.max(0, parsed.data[srcIdx + 1])) * 255);
          rgba[dstIdx + 2] = Math.round(Math.min(1, Math.max(0, parsed.data[srcIdx + 2])) * 255);
          rgba[dstIdx + 3] = 255;
        }
      }
    }
    const tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    const res = { tex, size };
    _lutTextureCache.set(cubeText, res);
    return res;
  } catch {
    return null;
  }
}

const PixarColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uExposure: { value: 1.0 },
    uContrast: { value: 1.0 },
    uBrightness: { value: 0.0 },
    uSaturation: { value: 1.0 },
    uTemperature: { value: 0.0 },
    uTint: { value: 0.0 },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGamma: { value: new THREE.Vector3(0, 0, 0) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.25 },
    uHasLut: { value: 0.0 },
    tLut: { value: null as THREE.Texture | null },
    uLutSize: { value: 32.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uExposure;
    uniform float uContrast;
    uniform float uBrightness;
    uniform float uSaturation;
    uniform float uTemperature;
    uniform float uTint;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uVignette;
    uniform float uHasLut;
    uniform sampler2D tLut;
    uniform float uLutSize;
    varying vec2 vUv;

    vec3 sampleUnwrappedLut(vec3 c) {
      vec3 clamped = clamp(c, 0.0, 1.0);
      float blueSlice = clamped.z * (uLutSize - 1.0);
      float sliceLow = floor(blueSlice);
      float sliceHigh = min(uLutSize - 1.0, sliceLow + 1.0);
      float f = blueSlice - sliceLow;
      float halfPixelX = 0.5 / (uLutSize * uLutSize);
      float halfPixelY = 0.5 / uLutSize;
      float u0 = (sliceLow + clamped.x * ((uLutSize - 1.0) / uLutSize)) / uLutSize + halfPixelX;
      float u1 = (sliceHigh + clamped.x * ((uLutSize - 1.0) / uLutSize)) / uLutSize + halfPixelX;
      float v = clamped.y * ((uLutSize - 1.0) / uLutSize) + halfPixelY;
      vec3 s0 = texture2D(tLut, vec2(u0, v)).rgb;
      vec3 s1 = texture2D(tLut, vec2(u1, v)).rgb;
      return mix(s0, s1, f);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      col *= uExposure;
      col += uBrightness;
      col = 0.5 + (col - 0.5) * uContrast;

      // White balance Temperature & Tint
      col.r += uTemperature * 0.12;
      col.b -= uTemperature * 0.12;
      col.g += uTint * 0.10;

      // 3-Way Wheels (Lift shadows, Gamma midtones, Gain highlights)
      col = max(vec3(0.0), col * uGain + uLift * (1.0 - col));
      col = pow(max(vec3(0.0001), col), vec3(1.0) / max(vec3(0.35), vec3(1.0) + uGamma));

      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      if (uHasLut > 0.5) {
        col = mix(col, sampleUnwrappedLut(col), 0.85);
      }

      // Film Vignette
      if (uVignette > 0.001) {
        float dist = distance(vUv, vec2(0.5));
        float vig = smoothstep(0.38, 0.85, dist) * uVignette;
        col *= (1.0 - vig);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export function createColorGradingShaderPass(): ShaderPass {
  return new ShaderPass(PixarColorGradingShader);
}

export function syncColorGradingShaderPass(
  pass: ShaderPass | null,
  renderer: THREE.WebGLRenderer | null,
  bloomPass: UnrealBloomPass | null,
  settings: ColorGradingSettings
): void {
  if (renderer && settings.toneMapping) {
    switch (settings.toneMapping) {
      case "Cineon": renderer.toneMapping = THREE.CineonToneMapping; break;
      case "Reinhard": renderer.toneMapping = THREE.ReinhardToneMapping; break;
      case "Linear": renderer.toneMapping = THREE.LinearToneMapping; break;
      case "AgX": renderer.toneMapping = (THREE as any).AgXToneMapping ?? THREE.ACESFilmicToneMapping; break;
      default: renderer.toneMapping = THREE.ACESFilmicToneMapping; break;
    }
  }
  if (bloomPass && settings.bloomStrength !== undefined) {
    bloomPass.strength = settings.bloomStrength;
  }
  if (!pass) return;
  const u = pass.uniforms;
  u.uExposure.value = Math.pow(2, settings.exposure || 0);
  u.uContrast.value = settings.contrast ?? 1.0;
  u.uBrightness.value = settings.brightness ?? 0.0;
  u.uSaturation.value = settings.saturation ?? 1.0;
  u.uTemperature.value = settings.temperature ?? 0.0;
  u.uTint.value = settings.tint ?? 0.0;
  u.uVignette.value = settings.vignetteIntensity ?? 0.25;

  const tw = settings.threeWay;
  if (tw) {
    const lift = tw.lift || { x: 0, y: 0, offset: 0 };
    const gamma = tw.gamma || { x: 0, y: 0, offset: 0 };
    const gain = tw.gain || { x: 0, y: 0, offset: 0 };
    u.uLift.value.set(lift.x * 0.25 + lift.offset, lift.y * 0.2 + lift.offset, -lift.x * 0.25 + lift.offset);
    u.uGamma.value.set(gamma.x * 0.35 + gamma.offset, gamma.y * 0.3 + gamma.offset, -gamma.x * 0.35 + gamma.offset);
    u.uGain.value.set(1 + gain.x * 0.3 + gain.offset, 1 + gain.y * 0.25 + gain.offset, 1 - gain.x * 0.3 + gain.offset);
  }

  if (settings.lutData) {
    const built = build2DUnwrappedLutTexture(settings.lutData);
    if (built) {
      u.tLut.value = built.tex;
      u.uLutSize.value = built.size;
      u.uHasLut.value = 1.0;
    } else {
      u.uHasLut.value = 0.0;
    }
  } else {
    u.uHasLut.value = 0.0;
  }
}

function classifyObjectMaterialCategory(obj: THREE.Object3D): SubMeshMaterialCategory {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.materialCategory) {
      return curr.userData.materialCategory as SubMeshMaterialCategory;
    }
    const n = (curr.name || "").toLowerCase();
    if (n.includes("hair") || n.includes("braid")) return "hair";
    if (n.includes("cape")) return "hair_cape";
    if (n.includes("lantern") || n.includes("basket") || n.includes("wand") || n.includes("prop") || n.includes("chest")) return "props";
    if (n.includes("dress") || n.includes("skirt") || n.includes("vest") || n.includes("shirt") || n.includes("coat") || n.includes("armor")) return "outfit";
    if (n.includes("head") || n.includes("hand") || n.includes("muzzle") || n.includes("ear") || n.includes("skin")) return "skin";
    curr = curr.parent;
  }
  return "outfit";
}

/**
 * Applies MaterialStudio PBR overrides non-destructively onto character rigs and environment stage geometry.
 */
export function applySubMeshMaterialOverrides(
  rigs: THREE.Object3D[],
  worldGroup: THREE.Group | undefined,
  subMeshMaterials: Record<SubMeshMaterialCategory, PBRMaterialSettings>,
  globalFallback: PBRMaterialSettings,
  enabled: boolean
): void {
  const applyOnObject = (root: THREE.Object3D, forcedCat?: SubMeshMaterialCategory) => {
    root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const cat = forcedCat || classifyObjectMaterialCategory(mesh);
      const cfg = subMeshMaterials[cat] || globalFallback;

      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial & THREE.MeshPhysicalMaterial;
        if (!std || !("roughness" in std)) return;
        if (!std.userData.__origPbr) {
          std.userData.__origPbr = {
            roughness: std.roughness,
            metalness: std.metalness,
            clearcoat: std.clearcoat ?? 0,
            emissiveHex: std.emissive ? std.emissive.getHex() : 0,
            emissiveIntensity: std.emissiveIntensity ?? 0,
            wireframe: Boolean(std.wireframe),
          };
        }
        const orig = std.userData.__origPbr;
        if (!enabled) {
          std.roughness = orig.roughness;
          std.metalness = orig.metalness;
          if ("clearcoat" in std) std.clearcoat = orig.clearcoat;
          if (std.emissive) std.emissive.setHex(orig.emissiveHex);
          std.emissiveIntensity = orig.emissiveIntensity;
          std.wireframe = orig.wireframe;
          return;
        }
        std.roughness = cfg.roughness;
        std.metalness = cfg.metalness;
        if ("clearcoat" in std) std.clearcoat = cfg.clearcoat;
        if (std.emissive && cfg.emissiveIntensity > 0) {
          std.emissive.set(cfg.emissiveColor || "#000000");
          std.emissiveIntensity = cfg.emissiveIntensity;
        } else if (std.emissive) {
          std.emissive.setHex(orig.emissiveHex);
          std.emissiveIntensity = orig.emissiveIntensity;
        }
        std.wireframe = cfg.wireframe;
      });
    });
  };

  if (worldGroup) applyOnObject(worldGroup, "stage");
  rigs.forEach((r) => applyOnObject(r));
}
