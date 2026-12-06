"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { SubMeshMaterialCategory, PBRMaterialSettings } from "@/types/studio";
import {
  Boxes,
  Sliders,
  Sparkles,
  RotateCcw,
  Check,
  X,
  Eye,
  Grid,
  Sun,
  Shirt,
  User,
  Scissors,
  Wrench,
  Globe,
  Palette,
} from "lucide-react";

interface CategoryTab {
  id: SubMeshMaterialCategory;
  label: string;
  desc: string;
  icon: React.ReactNode;
}

const CATEGORIES: CategoryTab[] = [
  {
    id: "stage",
    label: "Global Stage",
    desc: "3D Environments, terrains, architecture & skybox materials",
    icon: <Globe className="w-4 h-4 text-emerald-400" />,
  },
  {
    id: "skin",
    label: "Character Skin",
    desc: "Epidermal tone, soft roughness & organic warmth",
    icon: <User className="w-4 h-4 text-amber-400" />,
  },
  {
    id: "outfit",
    label: "Outfit / Clothing",
    desc: "Fabrics, leathers, armors & costume textiles",
    icon: <Shirt className="w-4 h-4 text-cyan-400" />,
  },
  {
    id: "hair",
    label: "Hair & Capes",
    desc: "Strand specular polish, capes & fur anisotropic sheen",
    icon: <Scissors className="w-4 h-4 text-purple-400" />,
  },
  {
    id: "props",
    label: "Props & Accessories",
    desc: "Weapons, magic wands, metallic tools & shiny gear",
    icon: <Wrench className="w-4 h-4 text-pink-400" />,
  },
];

export const MaterialStudio: React.FC = () => {
  const {
    isMaterialStudioOpen,
    setIsMaterialStudioOpen,
    pbrMaterial,
    setPbrMaterial,
    subMeshMaterials,
    setSubMeshMaterial,
    setHasCustomMaterials,
  } = useStudioStore();

  const [activeCategory, setActiveCategory] = useState<SubMeshMaterialCategory>("stage");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMaterialStudioOpen) {
        setIsMaterialStudioOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMaterialStudioOpen, setIsMaterialStudioOpen]);

  if (!isMaterialStudioOpen) return null;

  // Current active material values
  const currentMaterial: PBRMaterialSettings =
    subMeshMaterials?.[activeCategory] || pbrMaterial || {
      roughness: 0.6,
      metalness: 0.05,
      clearcoat: 0.1,
      emissiveColor: "#000000",
      emissiveIntensity: 0.0,
      wireframe: false,
    };

  const handleUpdate = (updates: Partial<PBRMaterialSettings>) => {
    if (typeof setSubMeshMaterial === "function") {
      setSubMeshMaterial(activeCategory, updates);
    }
    if (activeCategory === "stage") {
      setPbrMaterial(updates);
    }
  };

  const handleResetActive = () => {
    const defaults: Record<SubMeshMaterialCategory, Partial<PBRMaterialSettings>> = {
      global: { roughness: 0.65, metalness: 0.05, clearcoat: 0.1, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      stage: { roughness: 0.65, metalness: 0.05, clearcoat: 0.1, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      skin: { roughness: 0.72, metalness: 0.0, clearcoat: 0.05, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      outfit: { roughness: 0.55, metalness: 0.12, clearcoat: 0.18, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      hair: { roughness: 0.85, metalness: 0.02, clearcoat: 0.35, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      hair_cape: { roughness: 0.55, metalness: 0.1, clearcoat: 0.25, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
      props: { roughness: 0.32, metalness: 0.65, clearcoat: 0.45, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false },
    };
    handleUpdate(defaults[activeCategory]);
  };

  const handleResetAll = () => {
    setPbrMaterial({
      roughness: 0.6,
      metalness: 0.05,
      clearcoat: 0.1,
      emissiveColor: "#000000",
      emissiveIntensity: 0.0,
      wireframe: false,
    });
    if (typeof setSubMeshMaterial === "function") {
      CATEGORIES.forEach((cat) => {
        setSubMeshMaterial(cat.id, {
          roughness: 0.6,
          metalness: 0.05,
          clearcoat: 0.1,
          emissiveColor: "#000000",
          emissiveIntensity: 0.0,
          wireframe: false,
        });
      });
    }
    setHasCustomMaterials(false);
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              PBR Material &amp; Sub-Mesh Shader Studio
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Multi-Layer PBR
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Fine-tune physically based rendering roughness, metallicity, clearcoat polish, and emissive neon shaders per sub-mesh category.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetActive}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Reset current sub-mesh category to factory presets"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Category
          </button>

          <button
            onClick={() => setIsMaterialStudioOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── CATEGORY SELECTOR TABS ── */}
      <div className="px-6 py-3 border-b border-white/[0.06] bg-[#0A0D14]/50 flex items-center gap-2 overflow-x-auto">
        {CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-2.5 px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-md shadow-emerald-500/10"
                  : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── CONTROLS ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full">
        {/* Active Target Banner */}
        <div className="mb-6 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              {CATEGORIES.find((c) => c.id === activeCategory)?.icon}
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                Targeting: {CATEGORIES.find((c) => c.id === activeCategory)?.label}
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                  submesh:{activeCategory}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {CATEGORIES.find((c) => c.id === activeCategory)?.desc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-mono">Roughness:</span>
            <span className="font-mono text-xs font-bold text-emerald-400">
              {currentMaterial.roughness.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Roughness */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Surface Roughness (Gloss ↔ Matte)</span>
                <span className="font-mono text-emerald-400 font-bold">{currentMaterial.roughness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={1.0}
                step={0.02}
                value={currentMaterial.roughness}
                onChange={(e) => handleUpdate({ roughness: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>0.0 (Glossy Pixar Toy)</span>
                <span>1.0 (Clay Matte)</span>
              </div>
            </div>

            {/* Metalness */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Metalness (Dielectric ↔ Metallic)</span>
                <span className="font-mono text-cyan-400 font-bold">{currentMaterial.metalness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={1.0}
                step={0.02}
                value={currentMaterial.metalness}
                onChange={(e) => handleUpdate({ metalness: Number(e.target.value) })}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>0.0 (Skin / Fabric)</span>
                <span>1.0 (Armor / Chrome)</span>
              </div>
            </div>

            {/* Clearcoat */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Clearcoat Polish</span>
                <span className="font-mono text-purple-400 font-bold">{currentMaterial.clearcoat.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={1.0}
                step={0.02}
                value={currentMaterial.clearcoat}
                onChange={(e) => handleUpdate({ clearcoat: Number(e.target.value) })}
                className="w-full accent-purple-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>0.0 (Flat)</span>
                <span>1.0 (Automotive Lacquer)</span>
              </div>
            </div>

            {/* Emissive Glow Intensity */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Emissive Neon Glow</span>
                <span className="font-mono text-yellow-400 font-bold">{currentMaterial.emissiveIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.0}
                max={2.0}
                step={0.05}
                value={currentMaterial.emissiveIntensity}
                onChange={(e) => handleUpdate({ emissiveIntensity: Number(e.target.value) })}
                className="w-full accent-yellow-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>0.0 (Dark)</span>
                <span>2.0 (High Radiation)</span>
              </div>
            </div>
          </div>

          {/* Emissive Color Picker & Wireframe */}
          <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">Emissive Tint:</span>
              <input
                type="color"
                value={currentMaterial.emissiveColor}
                onChange={(e) => handleUpdate({ emissiveColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-white/20 bg-transparent cursor-pointer"
              />
              <span className="font-mono text-xs text-slate-300">{currentMaterial.emissiveColor}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">Wireframe Mesh Preview:</span>
              <button
                onClick={() => handleUpdate({ wireframe: !currentMaterial.wireframe })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  currentMaterial.wireframe
                    ? "bg-emerald-600/30 border-emerald-500 text-emerald-300"
                    : "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white"
                }`}
              >
                {currentMaterial.wireframe ? "Wireframe ON" : "Wireframe OFF"}
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              onClick={() => setIsMaterialStudioOpen(false)}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              Save Sub-Mesh Materials
            </button>
            <button
              onClick={handleResetAll}
              className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
              title="Reset all sub-mesh layers"
            >
              Reset All Layers
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
