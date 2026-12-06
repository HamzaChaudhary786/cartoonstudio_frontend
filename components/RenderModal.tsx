"use client";

import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import { useStudioStore } from "@/store/useStudioStore";
import { getAssetUrl, downloadVideoFile } from "@/lib/api";
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Play,
  Download,
  X,
  Layers,
  Cpu,
  Film
} from "lucide-react";

export const RenderModal: React.FC = () => {
  const {
    isRenderModalOpen,
    setIsRenderModalOpen,
    activeRenderJob,
    playVideoUrl,
    setActiveTab,
  } = useStudioStore();

  useEffect(() => {
    if (activeRenderJob?.status === "completed") {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {
        // ignore confetti errors
      }
    }
  }, [activeRenderJob?.status]);

  useEffect(() => {
    if (!isRenderModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsRenderModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRenderModalOpen, setIsRenderModalOpen]);

  if (!isRenderModalOpen) return null;

  const isCompleted = activeRenderJob?.status === "completed";
  const isFailed = activeRenderJob?.status === "failed";
  const progress = activeRenderJob?.progress || 5;

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn" style={{ top: 0, left: 0, width: "100vw", height: "100vh" }}>
      {/* Top Sticky Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/95 shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Film className="w-5 h-5 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base sm:text-lg text-white">
                {isCompleted
                  ? "Production Render Complete! 🎉"
                  : isFailed
                  ? "Render Pipeline Alert"
                  : "3D Cartoon Studio Engine — Production Monitor"}
              </h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                isCompleted
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : isFailed
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                  : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse"
              }`}>
                {isCompleted ? "READY" : isFailed ? "FAILED" : "RENDERING"}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Job ID: <span className="font-mono text-cyan-400">#{activeRenderJob?.job_id || "initializing"}</span> • Multi-Pass FFmpeg &amp; Three.js Synthesis
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsRenderModalOpen(false)}
          className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors"
          title="Close Monitor (Esc)"
        >
          <span>Close</span>
          <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono">ESC</kbd>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Fullscreen Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-6 sm:p-12 flex items-center justify-center">
        <div className="relative w-full max-w-4xl space-y-8">
          {/* Background ambient glow */}
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Central Monitor Panel */}
          <div className="relative z-10 bg-slate-900/90 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-10 space-y-8">
            {/* Progress Bar & Stage Description */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="text-slate-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  {isCompleted ? "Broadcast Master Generated" : "Rendering Pipeline Progress"}
                </span>
                <span className="font-mono text-cyan-400 font-black text-lg">{progress}%</span>
              </div>

              {/* Progress Bar Track */}
              <div className="w-full h-4 rounded-full bg-slate-950 border border-slate-800 p-0.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-500 shadow-lg shadow-cyan-500/30"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Stage Status Text */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 text-xs sm:text-sm flex items-center gap-3">
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                ) : isFailed ? (
                  <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                ) : (
                  <span className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                )}
                <span className="text-slate-200 font-medium">
                  {activeRenderJob?.current_stage || "Initializing rendering engine..."}
                </span>
              </div>
            </div>

            {/* Pipeline Architecture Milestones */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
              <div className={`flex flex-col gap-1 p-3.5 rounded-2xl border transition-all ${
                progress >= 20 ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300" : "bg-slate-950/50 border-slate-800/60 text-slate-500"
              }`}>
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={`w-2 h-2 rounded-full ${progress >= 20 ? "bg-emerald-400" : "bg-slate-700"}`} />
                  <span>Phase 1</span>
                </div>
                <span className="text-[11px]">Neural Voice &amp; TTS</span>
              </div>

              <div className={`flex flex-col gap-1 p-3.5 rounded-2xl border transition-all ${
                progress >= 50 ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300" : "bg-slate-950/50 border-slate-800/60 text-slate-500"
              }`}>
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={`w-2 h-2 rounded-full ${progress >= 50 ? "bg-emerald-400" : "bg-slate-700"}`} />
                  <span>Phase 2</span>
                </div>
                <span className="text-[11px]">Pixar 3D Visuals</span>
              </div>

              <div className={`flex flex-col gap-1 p-3.5 rounded-2xl border transition-all ${
                progress >= 75 ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300" : "bg-slate-950/50 border-slate-800/60 text-slate-500"
              }`}>
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={`w-2 h-2 rounded-full ${progress >= 75 ? "bg-emerald-400" : "bg-slate-700"}`} />
                  <span>Phase 3</span>
                </div>
                <span className="text-[11px]">Parallax &amp; Sweeps</span>
              </div>

              <div className={`flex flex-col gap-1 p-3.5 rounded-2xl border transition-all ${
                progress >= 95 ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300" : "bg-slate-950/50 border-slate-800/60 text-slate-500"
              }`}>
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={`w-2 h-2 rounded-full ${progress >= 95 ? "bg-emerald-400" : "bg-slate-700"}`} />
                  <span>Phase 4</span>
                </div>
                <span className="text-[11px]">Subtitles &amp; Audio Mux</span>
              </div>
            </div>

            {/* Telemetry Diagnostics Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">Encoder</span>
                <span className="font-semibold text-slate-300">libx264 / AAC</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">FPS Target</span>
                <span className="font-semibold text-slate-300">30 / 60 FPS</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">Color Profile</span>
                <span className="font-semibold text-slate-300">yuv420p sRGB</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">WebGL Canvas</span>
                <span className="font-semibold text-cyan-400 font-mono">1080p Pure 3D</span>
              </div>
            </div>

            {/* Completion Actions */}
            {isCompleted && activeRenderJob?.video_url && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800">
                <button
                  onClick={() => {
                    if (activeRenderJob.video_url) {
                      downloadVideoFile(activeRenderJob.video_url, `cartoon_${activeRenderJob.job_id}.mp4`);
                    }
                  }}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 text-cyan-400" />
                  Download MP4 Master
                </button>

                <button
                  onClick={() => {
                    if (activeRenderJob.video_url) {
                      playVideoUrl(activeRenderJob.video_url);
                      setIsRenderModalOpen(false);
                    }
                  }}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  Play in Cinema Theater
                </button>
              </div>
            )}

            {isFailed && (
              <div className="pt-2 text-right">
                <button
                  onClick={() => setIsRenderModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white"
                >
                  Dismiss Pipeline Alert
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <footer className="h-14 px-6 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between shrink-0 z-20">
        <span className="text-xs text-slate-400 flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Real-time rendering telemetry active • GPU accelerated canvas capture</span>
        </span>
        <button
          onClick={() => setIsRenderModalOpen(false)}
          className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
        >
          Close Monitor (Esc)
        </button>
      </footer>
    </div>
  );
};

