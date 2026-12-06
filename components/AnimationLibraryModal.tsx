"use client";

import React, { useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  BUILTIN_ANIMATION_CATALOG,
  retimeClip,
  blendAnimationTracks,
} from "@/lib/threeAnimationLibrary";
import { AnimationClipMeta, AnimationCategory } from "@/types/studio";
import {
  X,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Layers,
  Footprints,
  Film,
  Zap,
  Music,
  Coffee,
  CheckCircle2,
} from "lucide-react";

export const AnimationLibraryModal: React.FC = () => {
  const {
    isAnimationLibraryOpen,
    setIsAnimationLibraryOpen,
    activeCharacter,
    selectedAnimationClip,
    setSelectedAnimationClip,
    animationPlaybackSpeed,
    setAnimationPlaybackSpeed,
    blendTrackBId,
    setBlendTrackBId,
    blendRatio,
    setBlendRatio,
  } = useStudioStore();

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);

  if (!isAnimationLibraryOpen) return null;

  const categories: { id: string; label: string; icon: React.ReactNode }[] = [
    { id: "all", label: "All Clips", icon: <Layers className="w-3.5 h-3.5" /> },
    { id: "locomotion", label: "Locomotion", icon: <Footprints className="w-3.5 h-3.5" /> },
    { id: "action", label: "Action", icon: <Zap className="w-3.5 h-3.5" /> },
    { id: "acting", label: "Acting", icon: <Film className="w-3.5 h-3.5" /> },
    { id: "dance", label: "Dance", icon: <Music className="w-3.5 h-3.5" /> },
    { id: "idle", label: "Idle", icon: <Coffee className="w-3.5 h-3.5" /> },
  ];

  const filteredClips = BUILTIN_ANIMATION_CATALOG.filter((clip) => {
    const matchesCat = activeCategory === "all" || clip.category === activeCategory;
    const matchesQuery =
      clip.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      clip.species?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      clip.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleApplyToCharacter = (clip: AnimationClipMeta) => {
    setSelectedAnimationClip(clip);
    setAppliedNotification(`Applied "${clip.name}" to ${activeCharacter?.name || "Active Character"}`);
    setTimeout(() => setAppliedNotification(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0C0D14] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#0E101B]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Character Animation Library
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Module 22
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Centralized motion catalog, retiming, and dual-track cross-fade blending
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAnimationLibraryOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Notification Banner ── */}
        {appliedNotification && (
          <div className="px-6 py-2 bg-emerald-500/20 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {appliedNotification}
          </div>
        )}

        {/* ── Search & Filter Controls ── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-6 py-3 border-b border-white/[0.06] bg-[#0A0C16]">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  activeCategory === cat.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
                }`}
              >
                {cat.icon}
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <input
            type="text"
            placeholder="Search motion clips..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-white/[0.04] border border-white/[0.08] text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 w-full sm:w-56"
          />
        </div>

        {/* ── Content Grid ── */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredClips.map((clip) => {
            const isSelected = selectedAnimationClip?.clip_id === clip.clip_id;
            return (
              <div
                key={clip.clip_id}
                className={`flex flex-col justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-indigo-950/40 border-indigo-500/60 shadow-lg shadow-indigo-950/50"
                    : "bg-white/[0.02] border-white/[0.06] hover:border-white/[0.15] hover:bg-white/[0.04]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-white/[0.08]">
                      {clip.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {clip.duration_seconds.toFixed(1)}s • {clip.keyframe_count} frames
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white mb-1">{clip.name}</h3>
                  <p className="text-[11px] text-slate-400 font-mono mb-3">
                    Tracks: {clip.tracks?.slice(0, 3).join(", ")}
                    {clip.tracks && clip.tracks.length > 3 ? "..." : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                  <button
                    onClick={() => handleApplyToCharacter(clip)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      isSelected
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {isSelected ? "Active Clip" : "Apply Clip"}
                  </button>

                  <button
                    onClick={() => {
                      if (!blendTrackBId) {
                        setBlendTrackBId(clip.clip_id);
                      } else {
                        setBlendTrackBId("");
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      blendTrackBId === clip.clip_id
                        ? "bg-purple-600 text-white border-purple-400"
                        : "text-slate-300 bg-white/[0.04] border-white/[0.08] hover:border-purple-400/50"
                    }`}
                    title="Select as secondary blend track (Track B)"
                  >
                    Blend B
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Footer Controls: Retiming & Dual-Track Cross-Fade ── */}
        <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0E101B] flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Retiming Speed */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Sliders className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-xs font-bold text-slate-300 shrink-0">Playback Speed:</span>
            <input
              type="range"
              min="0.25"
              max="2.5"
              step="0.05"
              value={animationPlaybackSpeed}
              onChange={(e) => setAnimationPlaybackSpeed(parseFloat(e.target.value))}
              className="w-28 sm:w-36 accent-indigo-500"
            />
            <span className="text-xs font-mono font-bold text-indigo-300 w-12 text-right">
              {animationPlaybackSpeed.toFixed(2)}x
            </span>
          </div>

          {/* Dual-Track Blend Slider */}
          {blendTrackBId && (
            <div className="flex items-center gap-3 w-full sm:w-auto p-2 rounded-lg bg-purple-950/30 border border-purple-500/20">
              <span className="text-xs font-bold text-purple-300 shrink-0">Track A:B Blend:</span>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={blendRatio}
                onChange={(e) => setBlendRatio(parseFloat(e.target.value))}
                className="w-28 accent-purple-500"
              />
              <span className="text-xs font-mono font-bold text-purple-200">
                {(blendRatio * 100).toFixed(0)}% B
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setAnimationPlaybackSpeed(1.0);
                setBlendRatio(0.5);
                setBlendTrackBId("");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-white/[0.04] border border-white/[0.08]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              onClick={() => setIsAnimationLibraryOpen(false)}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white/[0.08] hover:bg-white/[0.12] text-white"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
