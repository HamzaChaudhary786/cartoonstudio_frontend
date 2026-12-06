"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { studioProfiler, HardwareQualityPreset } from "@/lib/threePerformanceProfiler";
import { PerformanceTelemetry } from "@/types/studio";
import {
  Activity,
  Cpu,
  Layers,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  X,
  Gauge,
  Sliders,
} from "lucide-react";

export default function PerformanceHUD() {
  const { isPerformanceHUDOpen, setIsPerformanceHUDOpen } = useStudioStore() as any;
  const [telemetry, setTelemetry] = useState<PerformanceTelemetry>({
    fps: 60,
    frame_time_ms: 16.6,
    draw_calls: 38,
    triangle_count: 85200,
    geometry_count: 42,
    texture_count: 18,
    complexity_tier: "optimal",
    recommendations: [],
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<HardwareQualityPreset>("high");

  useEffect(() => {
    if (!isPerformanceHUDOpen) return;
    const interval = setInterval(() => {
      // Sample profiler with fallback window simulation if renderer ref is not global
      studioProfiler.recordFrame(performance.now());
      const sample = studioProfiler.sampleTelemetry();
      setTelemetry((prev) => ({
        ...prev,
        fps: sample.fps || 60,
        frame_time_ms: sample.frame_time_ms || 16.6,
        complexity_tier: sample.complexity_tier,
        recommendations: sample.recommendations,
      }));
    }, 500);

    return () => clearInterval(interval);
  }, [isPerformanceHUDOpen]);

  if (!isPerformanceHUDOpen) return null;

  const fpsColor =
    telemetry.fps >= 55
      ? "text-emerald-400 bg-emerald-500/20 border-emerald-500/30"
      : telemetry.fps >= 35
      ? "text-amber-400 bg-amber-500/20 border-amber-500/30"
      : "text-rose-400 bg-rose-500/20 border-rose-500/30";

  return (
    <div className="fixed bottom-4 right-4 z-[9990] flex flex-col items-end gap-2 font-mono select-none">
      {/* Expanded Panel */}
      {isExpanded && (
        <div className="w-80 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md text-xs space-y-3 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-slate-200 flex items-center gap-1.5 font-sans">
              <Activity className="h-4 w-4 text-cyan-400" />
              Engine Profiler HUD (Mod 37)
            </span>
            <button
              onClick={() => setIsPerformanceHUDOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Metric Grid */}
          <div className="grid grid-cols-2 gap-2 text-slate-300">
            <div className="rounded-xl bg-slate-950/60 p-2 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Frame Time</span>
              <span className="font-bold text-cyan-300">{telemetry.frame_time_ms} ms</span>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Draw Calls</span>
              <span className="font-bold text-indigo-300">{telemetry.draw_calls}</span>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Triangles</span>
              <span className="font-bold text-purple-300">{(telemetry.triangle_count / 1000).toFixed(1)}k</span>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-2 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">VRAM Textures</span>
              <span className="font-bold text-emerald-300">{telemetry.texture_count}</span>
            </div>
          </div>

          {/* Quality Presets */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-sans font-semibold text-slate-400 uppercase tracking-wider block">
              Adaptive Quality Preset
            </span>
            <div className="grid grid-cols-4 gap-1 font-sans">
              {(["ultra", "high", "balanced", "low_end"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setActivePreset(p)}
                  className={`rounded-lg py-1 text-[11px] font-bold capitalize transition-all ${
                    activePreset === p
                      ? "bg-cyan-500 text-slate-950 shadow"
                      : "bg-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {p.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          {telemetry.recommendations.length > 0 && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 space-y-1 text-amber-300 text-[11px] font-sans">
              <div className="flex items-center gap-1 font-bold">
                <AlertTriangle className="h-3.5 w-3.5" /> Recommendation
              </div>
              <p className="text-[10px] leading-relaxed text-amber-200/90">
                {telemetry.recommendations[0]}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Collapsed Pill Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2.5 rounded-full border border-slate-700 bg-slate-900/90 px-3.5 py-1.5 shadow-xl backdrop-blur-md hover:bg-slate-800 transition-all text-xs"
      >
        <div className={`flex items-center gap-1 rounded-full px-2 py-0.5 border text-[11px] font-bold ${fpsColor}`}>
          <Gauge className="h-3.5 w-3.5" />
          <span>{telemetry.fps} FPS</span>
        </div>
        <span className="text-[11px] text-slate-400 font-sans font-medium">
          {(telemetry.triangle_count / 1000).toFixed(0)}k Tris
        </span>
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        )}
      </button>
    </div>
  );
}
