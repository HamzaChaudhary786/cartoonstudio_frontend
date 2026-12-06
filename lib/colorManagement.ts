import { Scene, ColorProfileConfig, ColorGradingSettings } from "@/types/studio";

/**
 * Anima 3D Professional Color Management & HDR Pipeline
 * Module 28: ACES Color Management, .cube 3D LUT Parser & Exporter, Multi-Scene Exposure Matching
 */

export interface Matrix3x3 {
  m: number[]; // 9 elements row-major
}

// ACEScg to sRGB conversion matrix (Linear)
export const ACESCG_TO_SRGB_MATRIX: Matrix3x3 = {
  m: [
    1.70485868, -0.62171449, -0.08329938,
    -0.13007727, 1.14073577, -0.01056587,
    -0.02396407, -0.12897517, 1.15286523,
  ],
};

// sRGB to ACEScg conversion matrix (Linear)
export const SRGB_TO_ACESCG_MATRIX: Matrix3x3 = {
  m: [
    0.6131, 0.3395, 0.0474,
    0.0702, 0.9164, 0.0134,
    0.0206, 0.1096, 0.8698,
  ],
};

export class ColorManagement {
  /**
   * Transform an RGB triplet using a 3x3 color matrix
   */
  public static transformRGB(r: number, g: number, b: number, matrix: Matrix3x3): [number, number, number] {
    const m = matrix.m;
    const rOut = m[0] * r + m[1] * g + m[2] * b;
    const gOut = m[3] * r + m[4] * g + m[5] * b;
    const bOut = m[6] * r + m[7] * g + m[8] * b;
    return [Math.max(0, rOut), Math.max(0, gOut), Math.max(0, bOut)];
  }

  /**
   * Parse a standard Adobe / DaVinci Resolve .cube 3D LUT text file
   */
  public static parseCubeLUT(cubeText: string): {
    title: string;
    size: number;
    data: Float32Array;
  } {
    const lines = cubeText.split(/\r?\n/);
    let title = "CustomLUT";
    let size = 32;
    const values: number[] = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;

      if (line.startsWith("TITLE")) {
        const parts = line.split('"');
        if (parts.length > 1) title = parts[1];
        else title = line.replace("TITLE", "").trim();
      } else if (line.startsWith("LUT_3D_SIZE")) {
        const parts = line.split(/\s+/);
        size = parseInt(parts[1], 10) || 32;
      } else {
        const tokens = line.split(/\s+/).map(Number).filter((n) => !isNaN(n));
        if (tokens.length === 3) {
          values.push(tokens[0], tokens[1], tokens[2]);
        }
      }
    }

    return {
      title,
      size,
      data: new Float32Array(values),
    };
  }

  /**
   * Generate an industry-standard .cube 3D LUT string representing current grading adjustments
   */
  public static generateCubeLUT(settings: ColorGradingSettings, size: number = 32): string {
    const header = [
      `# Created by Anima 3D Cartoon Studio`,
      `TITLE "${settings.colorSpace || "ACEScg"} Film Grade"`,
      `LUT_3D_SIZE ${size}`,
      `DOMAIN_MIN 0.0 0.0 0.0`,
      `DOMAIN_MAX 1.0 1.0 1.0`,
      "",
    ];

    const lines: string[] = [...header];
    const exposureMul = Math.pow(2, settings.exposure || 0);
    const contrast = settings.contrast || 1.0;
    const brightness = settings.brightness || 0.0;
    const saturation = settings.saturation || 1.0;
    const tempK = settings.temperature || 0.0; // Warm/cool tint

    const step = 1.0 / (size - 1);

    for (let b = 0; b < size; b++) {
      for (let g = 0; g < size; g++) {
        for (let r = 0; r < size; r++) {
          let red = r * step;
          let green = g * step;
          let blue = b * step;

          // 1. Exposure
          red *= exposureMul;
          green *= exposureMul;
          blue *= exposureMul;

          // 2. Brightness
          red += brightness;
          green += brightness;
          blue += brightness;

          // 3. Contrast (around 0.5 midpoint)
          red = 0.5 + (red - 0.5) * contrast;
          green = 0.5 + (green - 0.5) * contrast;
          blue = 0.5 + (blue - 0.5) * contrast;

          // 4. Color temperature shift
          red += tempK * 0.15;
          blue -= tempK * 0.15;

          // 5. Saturation
          const luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
          red = luma + (red - luma) * saturation;
          green = luma + (green - luma) * saturation;
          blue = luma + (blue - luma) * saturation;

          // Clamp 0..1
          red = Math.min(1.0, Math.max(0.0, red));
          green = Math.min(1.0, Math.max(0.0, green));
          blue = Math.min(1.0, Math.max(0.0, blue));

          lines.push(`${red.toFixed(6)} ${green.toFixed(6)} ${blue.toFixed(6)}`);
        }
      }
    }

    return lines.join("\n");
  }

  /**
   * Normalizes exposure across multiple screenplay scenes to maintain HDR continuity between cuts
   */
  public static normalizeExposureAcrossScenes(scenes: Scene[]): {
    normalizedScenes: Scene[];
    adjustments: { sceneIndex: number; oldExposureEV: number; newExposureEV: number; reason: string }[];
  } {
    const adjustments: { sceneIndex: number; oldExposureEV: number; newExposureEV: number; reason: string }[] = [];
    const normalized = JSON.parse(JSON.stringify(scenes)) as Scene[];

    // Environment baseline brightness map
    const ENV_BASELINE_LUMA: Record<string, number> = {
      sunny_park: 1.0,
      sky_islands: 1.15,
      enchanted_forest: 0.85,
      cyber_space: 0.7,
      magical_castle: 0.9,
      snowy_wonderland: 1.3,
      dark_forest: 0.45,
      crystal_cave: 0.55,
      mountain_vista: 1.1,
    };

    let previousTargetLuma: number | null = null;

    for (const sc of normalized) {
      const env = sc.environment || "sunny_park";
      const baseLuma = ENV_BASELINE_LUMA[env] ?? 0.9;

      let exposureDelta = 0.0;
      let reason = "Balanced baseline";

      if (previousTargetLuma !== null) {
        const lumaJump = baseLuma - previousTargetLuma;
        // If jump is abrupt (>0.4), apply dampening compensation so cut doesn't flash user
        if (Math.abs(lumaJump) > 0.4) {
          exposureDelta = -lumaJump * 0.4;
          reason = `Dampened abrupt lighting cut jump of ${(lumaJump * 100).toFixed(0)}%`;
        }
      }

      adjustments.push({
        sceneIndex: sc.scene_index,
        oldExposureEV: 0.0,
        newExposureEV: Number(exposureDelta.toFixed(2)),
        reason,
      });

      previousTargetLuma = baseLuma;
    }

    return {
      normalizedScenes: normalized,
      adjustments,
    };
  }
}
