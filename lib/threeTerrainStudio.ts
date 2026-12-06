import * as THREE from "three";
import { TerrainConfig, BiomeType, VegetationScatterConfig } from "@/types/studio";

/**
 * Anima 3D World Building Studio
 * Module 24: Procedural Terrain, Sculpting Brushes, Biome Painting, Dynamic Day/Night Cycle
 */

// Simple Deterministic Pseudo-Random Generator (LCG)
export class PRNG {
  private state: number;

  constructor(seed: number) {
    this.state = seed % 2147483647;
    if (this.state <= 0) this.state += 2147483646;
  }

  public next(): number {
    this.state = (this.state * 16807) % 2147483647;
    return (this.state - 1) / 2147483646;
  }
}

// 2D Value Noise generator for procedural heightmaps
export class TerrainNoise {
  private prng: PRNG;
  private perm: number[] = [];

  constructor(seed: number) {
    this.prng = new PRNG(seed);
    const p: number[] = [];
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(this.prng.next() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    this.perm = p.concat(p);
  }

  private fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(t: number, a: number, b: number): number {
    return a + t * (b - a);
  }

  private grad(hash: number, x: number, y: number): number {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  public noise(x: number, y: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = this.fade(xf);
    const v = this.fade(yf);

    const aa = this.perm[this.perm[X] + Y];
    const ab = this.perm[this.perm[X] + Y + 1];
    const ba = this.perm[this.perm[X + 1] + Y];
    const bb = this.perm[this.perm[X + 1] + Y + 1];

    const x1 = this.lerp(u, this.grad(aa, xf, yf), this.grad(ba, xf - 1, yf));
    const x2 = this.lerp(u, this.grad(ab, xf, yf - 1), this.grad(bb, xf - 1, yf - 1));

    return (this.lerp(v, x1, x2) + 1) * 0.5;
  }

  public fbm(x: number, y: number, octaves: number = 4, roughness: number = 0.5): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      total += this.noise(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= roughness;
      frequency *= 2;
    }

    return total / maxValue;
  }
}

// Biome color definitions
export const BIOME_PALETTES: Record<BiomeType, { base: string; slope: string; peak: string; water: string }> = {
  meadow_green: {
    base: "#4ADE80", // Lush bright grass
    slope: "#84CC16", // Lime hillside
    peak: "#78716C", // Rocky stone
    water: "#38BDF8", // Vibrant blue
  },
  alpine_snow: {
    base: "#065F46", // Deep pine green
    slope: "#64748B", // Slate mountain rock
    peak: "#F8FAFC", // Pure snow
    water: "#0284C7", // Glacial cyan
  },
  desert_dunes: {
    base: "#FDE047", // Warm sand
    slope: "#F59E0B", // Amber dunes
    peak: "#B45309", // Red sandstone
    water: "#06B6D4", // Oasis cyan
  },
  cyber_grid: {
    base: "#0F172A", // Dark obsidian
    slope: "#1E1B4B", // Indigo neon plate
    peak: "#EC4899", // Neon pink crest
    water: "#06B6D4", // Cyan grid energy
  },
  autumn_forest: {
    base: "#EA580C", // Russet fallen leaves
    slope: "#D97706", // Amber earth
    peak: "#57534E", // Granite cliffs
    water: "#0369A1", // Forest lake
  },
  rocky_canyon: {
    base: "#C2410C", // Terracotta basin
    slope: "#7C2D12", // Canyon wall
    peak: "#F97316", // Sunbaked red rock
    water: "#0D9488", // Mineral river
  },
};

export interface VegetationPlacement {
  type: "tree" | "rock" | "flower" | "shrub";
  position: [number, number, number];
  rotationY: number;
  scale: [number, number, number];
}

export class ThreeTerrainStudio {
  public static createTerrainMesh(config: TerrainConfig): THREE.Mesh {
    const geom = new THREE.PlaneGeometry(
      config.width,
      config.depth,
      config.resolution,
      config.resolution
    );
    geom.rotateX(-Math.PI / 2); // Flat on XZ plane

    const posAttr = geom.attributes.position;
    const colors: number[] = [];
    const noise = new TerrainNoise(config.seed);
    const palette = BIOME_PALETTES[config.biome] || BIOME_PALETTES.meadow_green;
    const baseCol = new THREE.Color(palette.base);
    const slopeCol = new THREE.Color(palette.slope);
    const peakCol = new THREE.Color(palette.peak);

    const freqScale = 0.05;

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);

      // Height from fractal brownian motion multiplied by central actor stage clearing mask
      // Keeps active stage corridor (|x|<=3.5, |z|<=2.5) grounded near y=0 so actors are never buried in hills!
      const n = noise.fbm(x * freqScale, z * freqScale, config.octaves, config.roughness);
      let clearingMask = 1.0;
      if (config.stage_clearing_enabled !== false) {
        const dxClear = Math.max(0, Math.abs(x) - 3.5);
        const dzClear = Math.max(0, Math.abs(z) - 2.5);
        const distClear = Math.hypot(dxClear, dzClear);
        clearingMask = THREE.MathUtils.smoothstep(distClear, 0.0, 6.5);
      }
      let height = n * config.max_height * config.amplitude * clearingMask;
      if (config.sculpt_deltas && config.sculpt_deltas.length === posAttr.count) {
        height = Math.max(0, height + (config.sculpt_deltas[i] || 0));
      }
      posAttr.setY(i, height);

      // Vertex color based on elevation
      const normH = Math.min(1.0, Math.max(0.0, height / (config.max_height || 1)));
      let vCol: THREE.Color;
      if (normH < 0.4) {
        vCol = baseCol.clone().lerp(slopeCol, normH / 0.4);
      } else {
        vCol = slopeCol.clone().lerp(peakCol, (normH - 0.4) / 0.6);
      }
      colors.push(vCol.r, vCol.g, vCol.b);
    }

    geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.1,
      flatShading: false,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.name = "StudioTerrainMesh";
    return mesh;
  }

  /**
   * Sculpt Terrain with Raise / Lower / Smooth / Flatten brushes
   */
  public static sculptTerrain(
    mesh: THREE.Mesh,
    hitPoint: THREE.Vector3,
    mode: "raise" | "lower" | "smooth" | "flatten",
    radius: number,
    strength: number,
    targetHeight: number = 0.0
  ): void {
    const geom = mesh.geometry as THREE.BufferGeometry;
    const pos = geom.attributes.position;
    const rSq = radius * radius;

    // Collect affected vertex indices and average height for smooth
    const affectedIndices: number[] = [];
    let avgY = 0;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = vx - hitPoint.x;
      const dz = vz - hitPoint.z;
      const distSq = dx * dx + dz * dz;

      if (distSq <= rSq) {
        affectedIndices.push(i);
        avgY += pos.getY(i);
      }
    }

    if (affectedIndices.length === 0) return;
    avgY /= affectedIndices.length;

    for (const i of affectedIndices) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const curY = pos.getY(i);
      const dist = Math.sqrt((vx - hitPoint.x) ** 2 + (vz - hitPoint.z) ** 2);
      const falloff = Math.max(0, 1.0 - dist / radius);
      const factor = falloff * strength;

      if (mode === "raise") {
        pos.setY(i, curY + factor * 2.0);
      } else if (mode === "lower") {
        pos.setY(i, Math.max(0, curY - factor * 2.0));
      } else if (mode === "smooth") {
        pos.setY(i, THREE.MathUtils.lerp(curY, avgY, factor));
      } else if (mode === "flatten") {
        pos.setY(i, THREE.MathUtils.lerp(curY, targetHeight, factor));
      }
    }

    pos.needsUpdate = true;
    geom.computeVertexNormals();
  }

  /**
   * Flattens center actor corridor smoothly down to ground level (Y=0) while preserving outer hills.
   */
  public static flattenCenterStage(
    mesh: THREE.Mesh,
    halfWidth: number = 4.0,
    halfDepth: number = 3.0,
    transition: number = 4.5
  ): void {
    const geom = mesh.geometry as THREE.BufferGeometry;
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = Math.max(0, Math.abs(vx) - halfWidth);
      const dz = Math.max(0, Math.abs(vz) - halfDepth);
      const d = Math.hypot(dx, dz);
      const mask = THREE.MathUtils.smoothstep(d, 0.0, transition);
      pos.setY(i, pos.getY(i) * mask);
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  }

  /**
   * Procedural vegetation scattering over terrain
   */
  public static generateVegetation(
    config: TerrainConfig,
    mesh: THREE.Mesh
  ): VegetationPlacement[] {
    const placements: VegetationPlacement[] = [];
    const prng = new PRNG(config.vegetation.seed);
    const geom = mesh.geometry as THREE.BufferGeometry;
    const pos = geom.attributes.position;

    const count = Math.floor(config.vegetation.density * 200);
    const halfW = config.width * 0.45;
    const halfD = config.depth * 0.45;

    // Raycast lookup approximation: sample closest vertex
    for (let i = 0; i < count; i++) {
      const x = (prng.next() - 0.5) * 2 * halfW;
      const z = (prng.next() - 0.5) * 2 * halfD;

      // Find closest vertex elevation
      let bestDist = Infinity;
      let elevation = 0;
      for (let v = 0; v < pos.count; v += 3) {
        const vx = pos.getX(v);
        const vz = pos.getZ(v);
        const d = (vx - x) ** 2 + (vz - z) ** 2;
        if (d < bestDist) {
          bestDist = d;
          elevation = pos.getY(v);
        }
      }

      // Skip underwater or peak
      if (elevation < (config.water_level || 0.8) + 0.1 || elevation > config.max_height * 0.85) {
        continue;
      }

      // Determine entity type
      const roll = prng.next();
      let type: "tree" | "rock" | "flower" | "shrub" = "tree";
      let scaleY = 1.0;

      if (roll < config.vegetation.tree_ratio) {
        type = "tree";
        scaleY = 0.8 + prng.next() * 0.6;
      } else if (roll < config.vegetation.tree_ratio + config.vegetation.rock_ratio) {
        type = "rock";
        scaleY = 0.5 + prng.next() * 0.5;
      } else {
        type = prng.next() > 0.5 ? "flower" : "shrub";
        scaleY = 0.3 + prng.next() * 0.3;
      }

      placements.push({
        type,
        position: [x, elevation, z],
        rotationY: prng.next() * Math.PI * 2,
        scale: [scaleY, scaleY, scaleY],
      });
    }

    return placements;
  }

  /**
   * Dynamic Day / Night Lighting & Sky Parameters (0.0 to 24.0 hours)
   */
  public static calculateDayNightState(timeOfDay: number): {
    sunPosition: [number, number, number];
    sunColor: string;
    sunIntensity: number;
    ambientColor: string;
    ambientIntensity: number;
    skyTopColor: string;
    skyBottomColor: string;
    fogColor: string;
    starsOpacity: number;
  } {
    // 0 = Midnight, 6 = Dawn, 12 = Noon, 18 = Golden Hour / Sunset, 21 = Dusk
    const normalizedHour = (timeOfDay % 24) / 24;
    const angle = normalizedHour * Math.PI * 2 - Math.PI / 2; // Peak at noon (12:00)

    const sunDist = 80;
    const sunY = Math.sin(angle) * sunDist;
    const sunX = Math.cos(angle) * sunDist;
    const sunZ = 20;

    const isDay = sunY > 0;
    const sunElevation = Math.max(0, sunY / sunDist);

    let sunColor = "#FFFFFF";
    let sunIntensity = 1.6;
    let ambientColor = "#CBD5E1";
    let ambientIntensity = 0.6;
    let skyTopColor = "#38BDF8";
    let skyBottomColor = "#BAE6FD";
    let fogColor = "#E2E8F0";
    let starsOpacity = 0.0;

    if (timeOfDay >= 5 && timeOfDay < 8) {
      // Dawn
      const t = (timeOfDay - 5) / 3;
      sunColor = "#FDBA74";
      sunIntensity = THREE.MathUtils.lerp(0.4, 1.2, t);
      ambientColor = "#FDA4AF";
      ambientIntensity = 0.5;
      skyTopColor = "#6366F1";
      skyBottomColor = "#FDE047";
      fogColor = "#FED7AA";
      starsOpacity = (1 - t) * 0.6;
    } else if (timeOfDay >= 8 && timeOfDay < 17) {
      // Full Day
      sunColor = "#FEF08A";
      sunIntensity = 1.8;
      ambientColor = "#E2E8F0";
      ambientIntensity = 0.8;
      skyTopColor = "#0284C7";
      skyBottomColor = "#E0F2FE";
      fogColor = "#F1F5F9";
      starsOpacity = 0.0;
    } else if (timeOfDay >= 17 && timeOfDay < 20) {
      // Golden Hour / Sunset
      const t = (timeOfDay - 17) / 3;
      sunColor = "#F97316";
      sunIntensity = THREE.MathUtils.lerp(1.5, 0.6, t);
      ambientColor = "#7C2D12";
      ambientIntensity = 0.45;
      skyTopColor = "#4338CA";
      skyBottomColor = "#F43F5E";
      fogColor = "#F97316";
      starsOpacity = t * 0.4;
    } else {
      // Night / Midnight
      sunColor = "#93C5FD"; // Soft blue moonlight
      sunIntensity = 0.25;
      ambientColor = "#0F172A";
      ambientIntensity = 0.18;
      skyTopColor = "#050B14";
      skyBottomColor = "#1E1B4B";
      fogColor = "#0A0F1D";
      starsOpacity = 0.95;
    }

    return {
      sunPosition: [sunX, Math.max(-10, sunY), sunZ],
      sunColor,
      sunIntensity,
      ambientColor,
      ambientIntensity,
      skyTopColor,
      skyBottomColor,
      fogColor,
      starsOpacity,
    };
  }

  /**
   * Water Plane Generator
   */
  public static createWaterPlane(width: number, depth: number, waterLevel: number, hexColor: string): THREE.Mesh {
    const geom = new THREE.PlaneGeometry(width * 1.2, depth * 1.2, 16, 16);
    geom.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = waterLevel;
    mesh.name = "StudioWaterPlane";
    return mesh;
  }
}

export const PRESET_TERRAINS: Record<string, Partial<TerrainConfig>> = {
  pixar_meadow: {
    seed: 4242,
    max_height: 8.0,
    octaves: 4,
    roughness: 0.45,
    amplitude: 0.8,
    biome: "meadow_green",
    water_enabled: true,
    water_level: 0.6,
    time_of_day: 14.0,
  },
  alpine_peaks: {
    seed: 9911,
    max_height: 18.0,
    octaves: 5,
    roughness: 0.6,
    amplitude: 1.4,
    biome: "alpine_snow",
    water_enabled: true,
    water_level: 1.2,
    time_of_day: 10.0,
  },
  golden_canyon: {
    seed: 3105,
    max_height: 14.0,
    octaves: 4,
    roughness: 0.55,
    amplitude: 1.1,
    biome: "rocky_canyon",
    water_enabled: false,
    water_level: 0.0,
    time_of_day: 18.5,
  },
  cyber_oasis: {
    seed: 8872,
    max_height: 10.0,
    octaves: 3,
    roughness: 0.35,
    amplitude: 0.9,
    biome: "cyber_grid",
    water_enabled: true,
    water_level: 0.5,
    time_of_day: 22.0,
  },
  enchanted_woods: {
    seed: 1204,
    max_height: 11.0,
    octaves: 4,
    roughness: 0.5,
    amplitude: 1.0,
    biome: "autumn_forest",
    water_enabled: true,
    water_level: 0.9,
    time_of_day: 7.0,
  },
};
