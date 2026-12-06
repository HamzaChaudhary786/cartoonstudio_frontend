"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  X,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sparkles,
  Layers,
  Film,
  Mic,
  Volume2,
  Camera,
  ShieldCheck,
  Server,
  Terminal,
} from "lucide-react";

export const ProductionOrchestratorModal: React.FC = () => {
  const {
    isOrchestratorModalOpen,
    setIsOrchestratorModalOpen,
    activePipelineRun,
    triggerOrchestrator,
    pollPipelineStatus,
    retryStage,
    hydrateFromPipelineRun,
    setIsTheaterOpen,
    storyPrompt,
    projectTitle,
  } = useStudioStore();

  const [inputScript, setInputScript] = useState(storyPrompt || "");
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hydratedId, setHydratedId] = useState<string | null>(null);

  useEffect(() => {
    if (storyPrompt && !inputScript) {
      setInputScript(storyPrompt);
    }
  }, [storyPrompt, inputScript]);

  useEffect(() => {
    if (
      activePipelineRun?.status === "completed" &&
      activePipelineRun.result_payload?.scenes?.length &&
      hydratedId !== activePipelineRun.pipeline_id
    ) {
      hydrateFromPipelineRun(activePipelineRun);
      setHydratedId(activePipelineRun.pipeline_id);
    }
  }, [activePipelineRun, hydratedId, hydrateFromPipelineRun]);

  // Polling simulated pipeline progress when running
  useEffect(() => {
    if (!activePipelineRun || activePipelineRun.status === "completed") return;

    const timer = setInterval(async () => {
      try {
        await pollPipelineStatus(activePipelineRun.pipeline_id);
      } catch (e) {
        console.error("Polling error:", e);
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [activePipelineRun, pollPipelineStatus]);

  if (!isOrchestratorModalOpen) return null;

  const handleStartPipeline = async () => {
    if (!inputScript.trim()) {
      setErrorMsg("Please enter or paste a screenplay script to begin automated production.");
      return;
    }
    setErrorMsg(null);
    setIsRunning(true);
    try {
      await triggerOrchestrator(inputScript);
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to start autonomous production pipeline");
    } finally {
      setIsRunning(false);
    }
  };

  const handleRetry = async (stageId: string) => {
    try {
      await retryStage(stageId);
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to retry stage");
    }
  };

  const getStageIcon = (stageId: string) => {
    switch (stageId) {
      case "story_analysis":
        return <Film className="w-4 h-4 text-indigo-400" />;
      case "asset_resolution":
        return <Layers className="w-4 h-4 text-cyan-400" />;
      case "animation_scheduling":
        return <Sparkles className="w-4 h-4 text-purple-400" />;
      case "voice_synthesis":
        return <Mic className="w-4 h-4 text-amber-400" />;
      case "foley_generation":
        return <Volume2 className="w-4 h-4 text-pink-400" />;
      case "camera_framing":
        return <Camera className="w-4 h-4 text-blue-400" />;
      case "scene_validation":
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case "render_queue_dispatch":
        return <Server className="w-4 h-4 text-emerald-300" />;
      default:
        return <Terminal className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0C0D14] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#0E101B]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Autonomous Production Pipeline Orchestrator
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Module 33
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                End-to-end multi-stage script ingestion, asset matching, audio synthesis, camera framing &amp; queue dispatch
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsOrchestratorModalOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Overview Progress Strip ── */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/[0.06] bg-[#0A0C16]">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Production Progress
              </span>
              <span className="text-2xl font-black text-white">
                {activePipelineRun ? `${activePipelineRun.overall_progress.toFixed(0)}%` : "0%"}
              </span>
            </div>

            <div className="h-8 w-px bg-white/[0.08]" />

            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Scenes Generated
              </span>
              <span className="text-lg font-bold text-cyan-300 font-mono">
                {activePipelineRun ? `${activePipelineRun.scenes_generated} scenes` : "—"}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Audio Stems
              </span>
              <span className="text-lg font-bold text-amber-300 font-mono">
                {activePipelineRun ? `${activePipelineRun.audio_stems_generated} tracks` : "—"}
              </span>
            </div>
          </div>

          {/* Trigger Button */}
          <button
            onClick={handleStartPipeline}
            disabled={isRunning}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white transition-all shadow-md shadow-purple-950/40"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isRunning ? "Starting Production..." : "Start Autonomous Pipeline"}
          </button>
        </div>

        {/* ── Error Banner ── */}
        {errorMsg && (
          <div className="px-6 py-2.5 bg-rose-500/20 border-b border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* ── Main Body: Script Input & Stage Progress Grid ── */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Screenplay Script Source */}
          <div className="lg:col-span-5 flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Screenplay Story Source</span>
              <span className="text-[10px] text-slate-500 font-normal">Markdown / Screenplay Format</span>
            </label>
            <textarea
              value={inputScript}
              onChange={(e) => setInputScript(e.target.value)}
              placeholder="Paste screenplay script here (Scenes, Visuals, Characters, Dialogue, and Actions)..."
              rows={16}
              className="w-full flex-1 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.08] text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 resize-none leading-relaxed"
            />
          </div>

          {/* Right Column: 8 Sequential Pipeline Stages */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Autonomous Pipeline Execution Stages (8)
            </h3>

            <div className="space-y-2.5">
              {(activePipelineRun?.stages || []).map((stage, idx) => {
                const isCompleted = stage.status === "completed";
                const isRunningStage = stage.status === "running";
                const isFailed = stage.status === "failed";

                return (
                  <div
                    key={stage.stage_id}
                    className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-all ${
                      isRunningStage
                        ? "bg-purple-950/30 border-purple-500/50 shadow-md shadow-purple-950/30"
                        : isCompleted
                        ? "bg-emerald-950/20 border-emerald-500/30"
                        : isFailed
                        ? "bg-rose-950/20 border-rose-500/30"
                        : "bg-white/[0.02] border-white/[0.06]"
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-slate-800/80 border border-white/[0.08] shrink-0 mt-0.5">
                      {getStageIcon(stage.stage_id)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <span className="text-slate-500 font-mono text-[10px]">0{idx + 1}</span>
                          {stage.name}
                        </span>

                        {isCompleted && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Done
                          </span>
                        )}
                        {isRunningStage && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-purple-400 animate-pulse">
                            <Clock className="w-3.5 h-3.5" /> In Progress ({stage.progress_pct.toFixed(0)}%)
                          </span>
                        )}
                        {isFailed && (
                          <button
                            onClick={() => handleRetry(stage.stage_id)}
                            className="flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20"
                          >
                            <RotateCcw className="w-3 h-3" /> Retry Stage
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-400 leading-snug">
                        {stage.details}
                      </p>

                      {isRunningStage && (
                        <div className="w-full h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-300"
                            style={{ width: `${stage.progress_pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {!activePipelineRun && (
                <div className="py-12 text-center text-slate-500 text-xs font-mono">
                  No active pipeline run. Click "Start Autonomous Pipeline" above to begin.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Completion Hydration Banner ── */}
        {activePipelineRun?.status === "completed" && activePipelineRun.result_payload && (
          <div className="px-6 py-2.5 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Production hydrated into Studio:{" "}
                <strong>{activePipelineRun.result_payload.scenes?.length || 0} scenes</strong> &amp;{" "}
                <strong>{activePipelineRun.result_payload.characters?.length || 0} cast characters</strong>{" "}
                (QA {activePipelineRun.result_payload.qa_score ?? 100}/100)
              </span>
            </div>
            <button
              onClick={() => {
                hydrateFromPipelineRun(activePipelineRun);
                setIsOrchestratorModalOpen(false);
                setIsTheaterOpen(true);
              }}
              className="px-3 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 cursor-pointer"
            >
              Open 3D Movie Theater
            </button>
          </div>
        )}

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-white/[0.08] bg-[#0E101B]">
          <span className="text-xs text-slate-400 font-mono">
            {activePipelineRun
              ? `Pipeline ID: ${activePipelineRun.pipeline_id} • Status: ${activePipelineRun.status.toUpperCase()}`
              : "Autonomous Production Engine Ready"}
          </span>

          <button
            onClick={() => setIsOrchestratorModalOpen(false)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white/[0.08] hover:bg-white/[0.12] text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
