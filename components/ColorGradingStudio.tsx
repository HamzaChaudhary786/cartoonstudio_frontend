"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { ColorGradingSettings, ThreeWayColorWheels, ThreeWayWheel } from "@/types/studio";
import { ColorManagement } from "@/lib/colorManagement";
import {
  Palette,
  Sliders,
  Sun,
  Contrast as ContrastIcon,
  Sparkles,
  RotateCcw,
  Check,
  X,
  Flame,
  Moon,
  Tv,
  Disc,
  CircleDot,
  Download,
  Upload,
  Layers,
} from "lucide-react";

interface FilmPreset {
  id: string;
  name: string;
  desc: string;
  settings: Partial<ColorGradingSettings>;
}

const FILM_PRESETS: FilmPreset[] = [
  {
    id: "pixar_vibrant",
    name: "Pixar Vibrant",
    desc: "Punchy primary colors, warm sun highlights, soft contrast",
    settings: {
      exposure: 0.1,
      contrast: 1.15,
      brightness: 0.02,
      saturation: 1.35,
      temperature: 0.15,
      tint: 0.0,
      bloomStrength: 0.28,
    },
  },
  {
    id: "golden_magic",
    name: "Golden Magic Hour",
    desc: "Dreamy golden sunset glow, warm amber shadows",
    settings: {
      exposure: 0.15,
      contrast: 1.05,
      brightness: 0.05,
      saturation: 1.25,
      temperature: 0.55,
      tint: 0.1,
      bloomStrength: 0.45,
    },
  },
  {
    id: "moonlight_noir",
    name: "Moonlight Mystery",
    desc: "Cool cobalt blue tones, desaturated spooky shadows",
    settings: {
      exposure: -0.15,
      contrast: 1.3,
      brightness: -0.05,
      saturation: 0.85,
      temperature: -0.65,
      tint: -0.1,
      bloomStrength: 0.2,
    },
  },
  {
    id: "anime_pastel",
    name: "Anime Pastel Ghibli",
    desc: "High key soft lighting, vibrant pastel greens and sky blues",
    settings: {
      exposure: 0.25,
      contrast: 0.95,
      brightness: 0.08,
      saturation: 1.2,
      temperature: -0.1,
      tint: -0.15,
      bloomStrength: 0.35,
    },
  },
  {
    id: "cyberpunk_neon",
    name: "Cyberpunk Neon",
    desc: "High contrast magenta / cyan split toning with heavy bloom",
    settings: {
      exposure: 0.0,
      contrast: 1.45,
      brightness: 0.0,
      saturation: 1.6,
      temperature: -0.3,
      tint: 0.6,
      bloomStrength: 0.75,
    },
  },
];

interface WheelControlProps {
  label: string;
  roleDesc: string;
  badgeColor: string;
  wheel: ThreeWayWheel;
  onChange: (updated: ThreeWayWheel) => void;
  onReset: () => void;
}

const WheelControl: React.FC<WheelControlProps> = ({
  label,
  roleDesc,
  badgeColor,
  wheel,
  onChange,
  onReset,
}) => {
  const discRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const RADIUS = 44; // Disc radius in px

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateCoords(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    updateCoords(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const updateCoords = (clientX: number, clientY: number) => {
    if (!discRef.current) return;
    const rect = discRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;

    let nx = dx / RADIUS;
    let ny = dy / RADIUS;

    const dist = Math.sqrt(nx * nx + ny * ny);
    if (dist > 1.0) {
      nx = nx / dist;
      ny = ny / dist;
    }

    onChange({
      ...wheel,
      x: Number(nx.toFixed(3)),
      y: Number(ny.toFixed(3)),
    });
  };

  // Convert normalized [-1, 1] to pixel positions inside disc
  const posX = RADIUS + wheel.x * RADIUS;
  const posY = RADIUS + wheel.y * RADIUS;

  return (
    <div className="flex flex-col items-center bg-[#090C13]/90 border border-white/[0.08] rounded-xl p-3.5 space-y-3">
      {/* Title & Badge */}
      <div className="w-full flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${badgeColor}`} />
            {label}
          </span>
          <span className="text-[10px] text-slate-400 block">{roleDesc}</span>
        </div>
        <button
          onClick={onReset}
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
          title={`Reset ${label}`}
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* 2D Chromatic Vector Disc */}
      <div
        ref={discRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative w-[88px] h-[88px] rounded-full cursor-crosshair select-none border border-white/20 shadow-inner overflow-hidden"
        style={{
          background: `
            radial-gradient(circle at center, rgba(16, 20, 28, 0.85) 0%, rgba(16, 20, 28, 0.25) 55%, transparent 100%),
            conic-gradient(from 0deg, #ff0055, #ffaa00, #55ff00, #00ffff, #0066ff, #aa00ff, #ff0055)
          `,
        }}
        title="Drag crosshair to tint chromatic color balance"
      >
        {/* Subtle crosshair guide lines */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/15 -translate-x-1/2 pointer-events-none" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-white/15 -translate-y-1/2 pointer-events-none" />

        {/* Current Coordinate Pointer */}
        <div
          className="absolute w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full border-2 border-white bg-black/60 shadow-md shadow-black pointer-events-none transition-transform duration-75"
          style={{
            left: `${posX}px`,
            top: `${posY}px`,
          }}
        />
      </div>

      {/* Readout Coordinates */}
      <div className="flex items-center justify-between w-full text-[10px] font-mono text-slate-400 px-1">
        <span>X: {wheel.x > 0 ? `+${wheel.x.toFixed(2)}` : wheel.x.toFixed(2)}</span>
        <span>Y: {wheel.y > 0 ? `+${wheel.y.toFixed(2)}` : wheel.y.toFixed(2)}</span>
      </div>

      {/* Master Luminance Offset Slider */}
      <div className="w-full space-y-1 pt-1 border-t border-white/[0.06]">
        <div className="flex justify-between text-[10px]">
          <span className="text-slate-400">Luma Offset</span>
          <span className="font-mono text-white font-bold">
            {wheel.offset > 0 ? `+${wheel.offset.toFixed(2)}` : wheel.offset.toFixed(2)}
          </span>
        </div>
        <input
          type="range"
          min={-1.0}
          max={1.0}
          step={0.02}
          value={wheel.offset}
          onChange={(e) => onChange({ ...wheel, offset: Number(e.target.value) })}
          className="w-full accent-cyan-400 cursor-pointer h-1.5"
        />
      </div>
    </div>
  );
};

export const ColorGradingStudio: React.FC = () => {
  const {
    isColorGradingOpen,
    setIsColorGradingOpen,
    colorGrading,
    setColorGrading,
    setCinemaFilter,
    scenes,
    setScenes,
  } = useStudioStore();

  const [notification, setNotification] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportLUT = () => {
    const cubeText = ColorManagement.generateCubeLUT(colorGrading, 32);
    const blob = new Blob([cubeText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Anima_${colorGrading.colorSpace || "ACEScg"}_Grade.cube`;
    a.click();
    URL.revokeObjectURL(url);
    setNotification("Exported 3D .cube LUT successfully!");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleImportLUT = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const parsed = ColorManagement.parseCubeLUT(text);
        setColorGrading({
          lutName: parsed.title,
          lutData: text,
        });
        setNotification(`Loaded 3D LUT: "${parsed.title}" (Grid size ${parsed.size})`);
        setTimeout(() => setNotification(null), 3000);
      }
    };
    reader.readAsText(file);
  };

  const handleAutoNormalizeExposure = () => {
    if (!scenes || scenes.length === 0) {
      setNotification("No active scenes to normalize.");
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    const result = ColorManagement.normalizeExposureAcrossScenes(scenes);
    setScenes(result.normalizedScenes);
    setNotification(`Balanced exposure across ${result.adjustments.length} screenplay cuts.`);
    setTimeout(() => setNotification(null), 3500);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isColorGradingOpen) {
        setIsColorGradingOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isColorGradingOpen, setIsColorGradingOpen]);

  if (!isColorGradingOpen) return null;

  // Safe ThreeWay Wheels
  const threeWay: ThreeWayColorWheels = colorGrading.threeWay || {
    lift: { x: 0, y: 0, offset: 0 },
    gamma: { x: 0, y: 0, offset: 0 },
    gain: { x: 0, y: 0, offset: 0 },
  };

  const handleUpdateWheel = (
    key: "lift" | "gamma" | "gain",
    updated: ThreeWayWheel
  ) => {
    setColorGrading({
      threeWay: {
        ...threeWay,
        [key]: updated,
      },
    });
  };

  const handleResetWheel = (key: "lift" | "gamma" | "gain") => {
    handleUpdateWheel(key, { x: 0, y: 0, offset: 0 });
  };

  const handleResetAll = () => {
    setColorGrading({
      exposure: 0.0,
      contrast: 1.0,
      brightness: 0.0,
      saturation: 1.1,
      temperature: 0.0,
      tint: 0.0,
      bloomStrength: 0.24,
      vignetteIntensity: 0.3,
      threeWay: {
        lift: { x: 0, y: 0, offset: 0 },
        gamma: { x: 0, y: 0, offset: 0 },
        gain: { x: 0, y: 0, offset: 0 },
      },
    });
  };

  const applyPreset = (preset: FilmPreset) => {
    setColorGrading(preset.settings);
    if (
      preset.id === "pixar_vibrant" ||
      preset.id === "golden_magic" ||
      preset.id === "moonlight_noir"
    ) {
      setCinemaFilter(preset.id as any);
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Cinematic Color Grading &amp; 3-Way Color Wheels Suite
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Hollywood ACES
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Calibrate Lift / Gamma / Gain color wheels, Kelvin temperature, digital exposure, and studio film presets.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Reset all color parameters to default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>

          <button
            onClick={() => setIsColorGradingOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── MAIN WORKSPACE ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full space-y-8">
        {/* ── 3-WAY COLOR WHEELS (LIFT, GAMMA, GAIN) ── */}
        <div className="bg-[#0E1118]/90 border border-white/[0.08] rounded-2xl p-6">
          <div className="flex items-center justify-between pb-3 mb-5 border-b border-white/[0.06]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-pink-400 flex items-center gap-2">
              <CircleDot className="w-4 h-4" /> Professional 3-Way Hollywood Color Wheels
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              Lift (Shadows) • Gamma (Midtones) • Gain (Highlights)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <WheelControl
              label="Lift"
              roleDesc="Shadows & Dark Tones"
              badgeColor="bg-blue-500"
              wheel={threeWay.lift}
              onChange={(updated) => handleUpdateWheel("lift", updated)}
              onReset={() => handleResetWheel("lift")}
            />
            <WheelControl
              label="Gamma"
              roleDesc="Midtones & Skin Tones"
              badgeColor="bg-emerald-500"
              wheel={threeWay.gamma}
              onChange={(updated) => handleUpdateWheel("gamma", updated)}
              onReset={() => handleResetWheel("gamma")}
            />
            <WheelControl
              label="Gain"
              roleDesc="Highlights & Sun Reflections"
              badgeColor="bg-amber-500"
              wheel={threeWay.gain}
              onChange={(updated) => handleUpdateWheel("gain", updated)}
              onReset={() => handleResetWheel("gain")}
            />
          </div>
        </div>

        {/* ── LOWER SECTION: FILM LUT PRESETS & MASTER COLORIST SLIDERS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* LEFT: FILM LUT PRESETS */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2 pb-2 border-b border-white/[0.06]">
              <Sparkles className="w-4 h-4" /> Cinematic Film LUT Presets
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FILM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  className="p-4 rounded-xl bg-[#0E1118]/80 border border-white/[0.08] hover:border-pink-500/40 text-left transition-all cursor-pointer group"
                >
                  <div className="text-sm font-bold text-white group-hover:text-pink-300 transition-colors">
                    {preset.name}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {preset.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: MANUAL MASTER COLORIST SLIDERS */}
          <div className="space-y-6 bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2 pb-2 border-b border-white/[0.06]">
              <Sliders className="w-4 h-4" /> Master Optical Sliders
            </h3>

            <div className="space-y-4">
              {/* Exposure */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Exposure (EV)</span>
                  <span className="font-mono text-cyan-400 font-bold">{colorGrading.exposure.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-2.0}
                  max={2.0}
                  step={0.05}
                  value={colorGrading.exposure}
                  onChange={(e) => setColorGrading({ exposure: Number(e.target.value) })}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>

              {/* Contrast */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Contrast</span>
                  <span className="font-mono text-cyan-400 font-bold">{colorGrading.contrast.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.05}
                  value={colorGrading.contrast}
                  onChange={(e) => setColorGrading({ contrast: Number(e.target.value) })}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>

              {/* Saturation */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Color Saturation</span>
                  <span className="font-mono text-pink-400 font-bold">{colorGrading.saturation.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={2.5}
                  step={0.05}
                  value={colorGrading.saturation}
                  onChange={(e) => setColorGrading({ saturation: Number(e.target.value) })}
                  className="w-full accent-pink-500 cursor-pointer"
                />
              </div>

              {/* Temperature */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Temperature (Cool ↔ Warm)</span>
                  <span className="font-mono text-amber-400 font-bold">{colorGrading.temperature.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={colorGrading.temperature}
                  onChange={(e) => setColorGrading({ temperature: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Tint */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Tint (Green ↔ Magenta)</span>
                  <span className="font-mono text-purple-400 font-bold">{colorGrading.tint.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1.0}
                  max={1.0}
                  step={0.05}
                  value={colorGrading.tint}
                  onChange={(e) => setColorGrading({ tint: Number(e.target.value) })}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>

              {/* Bloom Strength */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Unreal Bloom Glow</span>
                  <span className="font-mono text-yellow-400 font-bold">{colorGrading.bloomStrength.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.2}
                  step={0.02}
                  value={colorGrading.bloomStrength}
                  onChange={(e) => setColorGrading({ bloomStrength: Number(e.target.value) })}
                  className="w-full accent-yellow-400 cursor-pointer"
                />
              </div>

              {/* Module 28: Color Space & Tone Mapping */}
              <div className="pt-2 border-t border-white/[0.08] grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Color Space</label>
                  <select
                    value={colorGrading.colorSpace || "ACEScg"}
                    onChange={(e) => setColorGrading({ colorSpace: e.target.value as any })}
                    className="w-full rounded-lg bg-[#080B10] border border-white/10 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="ACEScg">ACEScg (Wide Gamut)</option>
                    <option value="sRGB">sRGB (Rec.709)</option>
                    <option value="DCI-P3">DCI-P3 (Cinema)</option>
                    <option value="Rec709">Rec.709 (Broadcast)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Tone Mapping</label>
                  <select
                    value={colorGrading.toneMapping || "ACESFilmic"}
                    onChange={(e) => setColorGrading({ toneMapping: e.target.value as any })}
                    className="w-full rounded-lg bg-[#080B10] border border-white/10 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="ACESFilmic">ACES Filmic</option>
                    <option value="Cineon">Cineon</option>
                    <option value="Reinhard">Reinhard</option>
                    <option value="Linear">Linear</option>
                  </select>
                </div>
              </div>

              {/* 3D LUT Actions */}
              <div className="pt-2 border-t border-white/[0.08] space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={handleExportLUT}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    Export .cube LUT
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-pink-400" />
                    Import .cube LUT
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".cube,.lut"
                    onChange={handleImportLUT}
                    className="hidden"
                  />
                </div>

                <button
                  onClick={handleAutoNormalizeExposure}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 text-xs font-semibold text-indigo-300 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Auto-Match Scene Exposure (HDR Consistency)
                </button>
              </div>

              {notification && (
                <div className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 p-2 text-xs text-emerald-300 text-center">
                  {notification}
                </div>
              )}
            </div>

            <button
              onClick={() => setIsColorGradingOpen(false)}
              className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-xs font-bold text-white transition-all shadow-md shadow-pink-600/20 cursor-pointer"
            >
              Apply Color Grading to Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
