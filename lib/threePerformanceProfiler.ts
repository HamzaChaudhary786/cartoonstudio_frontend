import * as THREE from "three";
import { PerformanceTelemetry } from "@/types/studio";

/**
 * Anima 3D Performance Profiling & Hardware Diagnostics Engine
 * Module 37: Real-Time FPS Telemetry, Draw Calls, Triangle Count, and Quality Presets
 */

export type HardwareQualityPreset = "ultra" | "high" | "balanced" | "low_end";

export class ThreePerformanceProfiler {
  private frameTimes: number[] = [];
  private lastTimestamp: number = 0;
  private maxSampleCount: number = 60;

  constructor() {
    this.lastTimestamp = typeof performance !== "undefined" ? performance.now() : 0;
  }

  /**
   * Called once per animation frame tick to update telemetry
   */
  public recordFrame(timestamp: number): void {
    if (this.lastTimestamp > 0) {
      const deltaMs = timestamp - this.lastTimestamp;
      this.frameTimes.push(deltaMs);
      if (this.frameTimes.length > this.maxSampleCount) {
        this.frameTimes.shift();
      }
    }
    this.lastTimestamp = timestamp;
  }

  /**
   * Samples current telemetry from WebGLRenderer info
   */
  public sampleTelemetry(renderer?: THREE.WebGLRenderer | null): PerformanceTelemetry {
    let avgDeltaMs = 16.67;
    if (this.frameTimes.length > 0) {
      const sum = this.frameTimes.reduce((a, b) => a + b, 0);
      avgDeltaMs = sum / this.frameTimes.length;
    }

    const currentFps = avgDeltaMs > 0 ? Math.min(120, Math.round(1000 / avgDeltaMs)) : 60;
    const drawCalls = renderer ? renderer.info.render.calls : 0;
    const triangleCount = renderer ? renderer.info.render.triangles : 0;
    const geometryCount = renderer ? renderer.info.memory.geometries : 0;
    const textureCount = renderer ? renderer.info.memory.textures : 0;

    // Determine complexity tier
    let tier: "optimal" | "balanced" | "heavy" | "critical" = "optimal";
    const recommendations: string[] = [];

    if (currentFps < 25 || triangleCount > 600000) {
      tier = "critical";
      recommendations.push("Critical FPS drop: switch to 'Low-End' preset, disable bloom and shadow maps.");
    } else if (currentFps < 45 || triangleCount > 350000) {
      tier = "heavy";
      recommendations.push("Heavy scene load: enable LOD2 decimation and lower shadow resolution to 1024.");
    } else if (currentFps < 55 || drawCalls > 100) {
      tier = "balanced";
      recommendations.push("Draw calls over 100: consider mesh instancing for repetitive vegetation.");
    } else {
      tier = "optimal";
    }

    return {
      fps: currentFps,
      frame_time_ms: Number(avgDeltaMs.toFixed(1)),
      draw_calls: drawCalls,
      triangle_count: triangleCount,
      geometry_count: geometryCount,
      texture_count: textureCount,
      complexity_tier: tier,
      recommendations,
    };
  }

  /**
   * Applies hardware quality preset to renderer
   */
  public static applyQualityPreset(
    renderer: THREE.WebGLRenderer,
    preset: HardwareQualityPreset
  ): void {
    if (typeof window === "undefined") return;
    const dpr = window.devicePixelRatio || 1;

    switch (preset) {
      case "ultra":
        renderer.setPixelRatio(Math.min(2.0, dpr * 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        break;
      case "high":
        renderer.setPixelRatio(Math.min(1.5, dpr));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        break;
      case "balanced":
        renderer.setPixelRatio(1.0);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.BasicShadowMap;
        break;
      case "low_end":
        renderer.setPixelRatio(0.8);
        renderer.shadowMap.enabled = false;
        break;
    }
  }
}

export const studioProfiler = new ThreePerformanceProfiler();
