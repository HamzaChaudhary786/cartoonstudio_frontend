"use client";

import React, { useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  Sparkles,
  CloudRain,
  Snowflake,
  Sun,
  Flame,
  Wind,
  RotateCcw,
  Check,
  X,
  Layers,
  CircleDot
} from "lucide-react";

const WEATHER_PRESETS = [
  { id: "sparkles", label: "Magical Sparkles", icon: <Sparkles className="w-4 h-4 text-cyan-400" /> },
  { id: "snow", label: "Gentle Snow", icon: <Snowflake className="w-4 h-4 text-indigo-300" /> },
  { id: "bubbles", label: "Fairy Bubbles", icon: <CircleDot className="w-4 h-4 text-pink-400" /> },
  { id: "rain", label: "Rain Droplets", icon: <CloudRain className="w-4 h-4 text-blue-400" /> },
  { id: "fireflies", label: "Enchanted Fireflies", icon: <Flame className="w-4 h-4 text-yellow-400" /> },
  { id: "clear", label: "Crystal Clear", icon: <Sun className="w-4 h-4 text-amber-400" /> },
];

export const VFXStudio: React.FC = () => {
  const {
    isVFXStudioOpen,
    setIsVFXStudioOpen,
    vfxAtmosphere,
    setVfxAtmosphere,
    setHasCustomVfx,
  } = useStudioStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isVFXStudioOpen) {
        setIsVFXStudioOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isVFXStudioOpen, setIsVFXStudioOpen]);

  if (!isVFXStudioOpen) return null;

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              VFX &amp; Atmospheric Compositing Studio
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
                Particles &amp; God Rays
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Stack procedural particle weather, volumetric sunbeams (God Rays), and atmospheric depth fog.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsVFXStudioOpen(false)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
          title="Close (Esc)"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* ── BODY ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto w-full space-y-6">
        {/* Weather Particle System */}
        <div className="bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2 pb-3 border-b border-white/[0.06] mb-4">
            <Sparkles className="w-4 h-4" /> Procedural Particle Weather
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {WEATHER_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setVfxAtmosphere({ activeWeather: p.id })}
                className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                  vfxAtmosphere.activeWeather === p.id
                    ? "bg-cyan-500/20 border-cyan-500/60 text-white shadow-md shadow-cyan-500/10"
                    : "bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-white hover:bg-white/[0.06]"
                }`}
              >
                {p.icon}
                <span className="text-xs font-bold">{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Volumetric God Rays & Depth Fog */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Volumetric God Rays */}
          <div className="bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-yellow-400 flex items-center gap-2">
                <Sun className="w-4 h-4" /> Volumetric God Rays
              </h3>
              <button
                onClick={() => setVfxAtmosphere({ godRaysEnabled: !vfxAtmosphere.godRaysEnabled })}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  vfxAtmosphere.godRaysEnabled ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" : "bg-white/[0.04] text-slate-500"
                }`}
              >
                {vfxAtmosphere.godRaysEnabled ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Ray Intensity</span>
                <span className="font-mono text-yellow-400 font-bold">{vfxAtmosphere.godRaysIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={1.0}
                step={0.05}
                disabled={!vfxAtmosphere.godRaysEnabled}
                value={vfxAtmosphere.godRaysIntensity}
                onChange={(e) => setVfxAtmosphere({ godRaysIntensity: Number(e.target.value) })}
                className="w-full accent-yellow-400 cursor-pointer disabled:opacity-30"
              />
            </div>
          </div>

          {/* Atmospheric Depth Fog */}
          <div className="bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
                <Wind className="w-4 h-4" /> Atmospheric Fog
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Color:</span>
                <input
                  type="color"
                  value={vfxAtmosphere.fogColor}
                  onChange={(e) => setVfxAtmosphere({ fogColor: e.target.value })}
                  className="w-6 h-6 rounded bg-transparent border border-white/20 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Fog Density</span>
                <span className="font-mono text-purple-400 font-bold">{vfxAtmosphere.fogDensity.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={0.04}
                step={0.002}
                value={vfxAtmosphere.fogDensity}
                onChange={(e) => setVfxAtmosphere({ fogDensity: Number(e.target.value) })}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsVFXStudioOpen(false)}
            className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition-all shadow-md shadow-cyan-600/20 cursor-pointer"
          >
            Apply VFX to 3D Scene
          </button>
          <button
            onClick={() => {
              setVfxAtmosphere({
                activeWeather: "sparkles",
                godRaysEnabled: true,
                godRaysIntensity: 0.75,
                fogDensity: 0.012,
                fogColor: "#1E1B4B",
              });
              setHasCustomVfx(false);
            }}
            className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer flex items-center gap-1.5"
            title="Restore per-scene dynamic biome defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset VFX
          </button>
        </div>
      </div>
    </div>
  );
};
