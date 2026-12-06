"use client";

import React, { useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { Header } from "@/components/Header";
import { CharacterStudio } from "@/components/CharacterStudio";
import { Storyboard } from "@/components/Storyboard";
import { VideoPlayer } from "@/components/VideoPlayer";
import { VideoGallery } from "@/components/VideoGallery";
import { RenderModal } from "@/components/RenderModal";
import { ExportCenterModal } from "@/components/ExportCenterModal";
import { StudioSettingsModal } from "@/components/StudioSettingsModal";
import { ThreeMovieTheater } from "@/components/ThreeMovieTheater";
import { ProjectDashboardModal } from "@/components/ProjectDashboardModal";
import { AssetManagerModal } from "@/components/AssetManagerModal";
import { CameraStudio } from "@/components/CameraStudio";
import { StoryboardStudio } from "@/components/StoryboardStudio";
import { ColorGradingStudio } from "@/components/ColorGradingStudio";
import { MaterialStudio } from "@/components/MaterialStudio";
import { VFXStudio } from "@/components/VFXStudio";
import { AudioConsoleModal } from "@/components/AudioConsoleModal";
import { AIAssistantModal } from "@/components/AIAssistantModal";
import { ValidationCenterModal } from "@/components/ValidationCenterModal";
import { CurveEditorModal } from "@/components/CurveEditorModal";
import { StoryNodeGraphModal } from "@/components/StoryNodeGraphModal";
import { RenderFarmModal } from "@/components/RenderFarmModal";
import { AnimationLibraryModal } from "@/components/AnimationLibraryModal";
import { ContinuityValidatorModal } from "@/components/ContinuityValidatorModal";
import { ProductionOrchestratorModal } from "@/components/ProductionOrchestratorModal";
import WorldBuilderModal from "@/components/WorldBuilderModal";
import PerformanceHUD from "@/components/PerformanceHUD";
import VersionHistoryModal from "@/components/VersionHistoryModal";
import AnalyticsCostModal from "@/components/AnalyticsCostModal";
import SubtitleEditorModal from "@/components/SubtitleEditorModal";
import { Sparkles, Shield, Cpu, Flame } from "lucide-react";

export default function Home() {
  const { activeTab, initStudio, isStudioReady } = useStudioStore();

  useEffect(() => {
    initStudio();
  }, [initStudio]);

  return (
    <div
      className="min-h-screen text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950"
      style={{ background: "var(--bg-deep)" }}
    >
      {/* ── High-Fidelity Studio Initializing Overlay ── */}
      {!isStudioReady && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6"
          style={{ background: "var(--bg-deep)" }}
        >
          {/* Animated emblem */}
          <div className="relative w-20 h-20">
            <div
              className="absolute inset-0 rounded-2xl p-[2px]"
              style={{
                background: "linear-gradient(135deg,#4F46E5,#06B6D4,#9333EA,#4F46E5)",
                animation: "spin-slow 3s linear infinite",
              }}
            >
              <div
                className="w-full h-full rounded-[14px]"
                style={{ background: "var(--bg-deep)" }}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles
                className="w-8 h-8 text-cyan-400"
                style={{ animation: "float 2s ease-in-out infinite" }}
              />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight gradient-text">
            ANIMA 3D STUDIO
          </h2>

          {/* Loading indicator */}
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2.5 h-2.5 rounded-full bg-indigo-500"
                style={{
                  animation: `dot-bounce 1.4s ease-in-out ${i * 0.2}s infinite`,
                }}
              />
            ))}
          </div>

          <p className="text-xs sm:text-sm text-slate-400 font-mono tracking-wide">
            Initializing 3D Engine &amp; Neural Audio Pipeline...
          </p>
        </div>
      )}

      {/* ── Unified Studio Header ── */}
      <Header />

      {/* ── Main Studio Fluid Workspace ── */}
      <main className="flex-1 w-full max-w-7xl mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8 relative z-10">
        {activeTab === "creator"    && <CharacterStudio />}
        {activeTab === "storyboard" && <Storyboard />}
        {activeTab === "player"     && <VideoPlayer />}
        {activeTab === "gallery"    && <VideoGallery />}
      </main>

      {/* ── 3D Movie Theater, Export Center & Studio Modals ── */}
      <ThreeMovieTheater />
      <ExportCenterModal />
      <RenderModal />
      <StudioSettingsModal />
      <ProjectDashboardModal />
      <AssetManagerModal />
      <CameraStudio />
      <StoryboardStudio />
      <ColorGradingStudio />
      <MaterialStudio />
      <VFXStudio />
      <AudioConsoleModal />
      <AIAssistantModal />
      <ValidationCenterModal />
      <CurveEditorModal />
      <StoryNodeGraphModal />
      <RenderFarmModal />
      <AnimationLibraryModal />
      <ContinuityValidatorModal />
      <ProductionOrchestratorModal />
      <WorldBuilderModal />
      <PerformanceHUD />
      <VersionHistoryModal />
      <AnalyticsCostModal />
      <SubtitleEditorModal />

      {/* ── Clean Studio Footer ── */}
      <footer className="w-full py-5 border-t border-white/[0.08] bg-[#08090E]/80 backdrop-blur-md relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">ANIMA 3D STUDIO</span>
            <span className="text-slate-600">•</span>
            <span>Broadcast-Grade 3D Animation &amp; Real-Time Rendering Pipeline</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400 text-[11px] font-medium">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-cyan-400" /> Character Anchor Engine
            </span>
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" /> WebCodecs + FFmpeg 8.1
            </span>
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" /> Edge-TTS &amp; Whisper
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
