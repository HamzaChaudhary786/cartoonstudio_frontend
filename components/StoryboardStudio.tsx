"use client";

import React, { useEffect, useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  Clapperboard,
  Layers,
  Camera,
  Film,
  Plus,
  Copy,
  Lock,
  Unlock,
  Trash2,
  X,
  ArrowUp,
  ArrowDown,
  Printer,
  Download,
  Users,
  Compass,
  Sparkles,
  Eye,
  SlidersHorizontal,
  Clock,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Send,
} from "lucide-react";

const AVAILABLE_ENVIRONMENTS = [
  { value: "candy_forest", label: "🍄 Candy & Giant Mushroom Forest" },
  { value: "flower_meadow", label: "🌸 Flower Meadow / Soft Hills" },
  { value: "enchanted_forest", label: "🌲 Enchanted Forest" },
  { value: "sunset_hill", label: "🌅 Sunset Grassy Hill" },
  { value: "medieval_castle", label: "🏰 Medieval Castle Citadel" },
  { value: "magical_waterfall", label: "🌊 Cascading Magical Waterfall" },
  { value: "deep_ocean", label: "🐬 Deep Ocean & Coral Reef" },
  { value: "underwater_kingdom", label: "🧜 Underwater Coral Kingdom" },
  { value: "crystal_cave", label: "💎 Crystal Cavern Grotto" },
  { value: "floating_castle", label: "☁️ Floating Sky Castle" },
  { value: "snowy_wonderland", label: "❄️ Snowy Wonderland" },
  { value: "desert_dunes", label: "🏜️ Desert Dunes & Oasis" },
  { value: "volcano_island", label: "🌋 Prehistoric Volcano Island" },
  { value: "prehistoric_island", label: "🦖 Prehistoric Jurassic Island" },
  { value: "cyber_space", label: "🚀 Cyber Space & Neon Galaxy" },
  { value: "sunny_park", label: "☀️ Sunny Cartoon Park" },
  { value: "bedroom_cozy", label: "🛏️ Cozy Bedroom" },
  { value: "foggy_canyon_bridge", label: "🌉 Foggy Canyon Suspension Bridge" },
  { value: "peaceful_village", label: "🏡 Peaceful Village" },
];

export const StoryboardStudio: React.FC = () => {
  const {
    isStoryboardStudioOpen,
    setIsStoryboardStudioOpen,
    scenes,
    updateScene,
    addScene,
    duplicateScene,
    toggleLockScene,
    deleteScene,
    reorderScenes,
    setIsCameraStudioOpen,
    setCameraStudioSceneIndex,
    projectTitle,
    reviewComments,
    addReviewComment,
    activeUserRole,
  } = useStudioStore();

  const [viewMode, setViewMode] = useState<"grid" | "strip" | "print">("grid");
  const [isReviewDrawerOpen, setIsReviewDrawerOpen] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [selectedSceneIndex, setSelectedSceneIndex] = useState<number | "all">("all");
  const [selectedApprovalStatus, setSelectedApprovalStatus] = useState<"draft" | "in_review" | "approved">("in_review");

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    addReviewComment({
      scene_index: selectedSceneIndex === "all" ? undefined : selectedSceneIndex,
      text: newCommentText.trim(),
      approval_status: selectedApprovalStatus,
    });

    setNewCommentText("");
  };

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isStoryboardStudioOpen) {
        setIsStoryboardStudioOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStoryboardStudioOpen, setIsStoryboardStudioOpen]);

  if (!isStoryboardStudioOpen) return null;

  const totalDuration = scenes.reduce((acc, s) => acc + (s.duration_seconds || 3.5), 0);

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(scenes, null, 2));
    const a = document.createElement("a");
    a.setAttribute("href", dataStr);
    a.setAttribute("download", `${(projectTitle || "storyboard").toLowerCase().replace(/[^a-z0-9]/g, "_")}_storyboard.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Clapperboard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Visual Storyboard Studio
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Industry Pre-Viz
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Shot-by-shot visual continuity, motion vectors, optical framing, and director cue sheets.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                viewMode === "grid" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Grid Cards
            </button>
            <button
              onClick={() => setViewMode("strip")}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                viewMode === "strip" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Filmstrip
            </button>
            <button
              onClick={() => setViewMode("print")}
              className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                viewMode === "print" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Director Sheet
            </button>
          </div>

          {/* Export JSON */}
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Download Storyboard JSON"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>

          {/* Print */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>

          {/* Directorial Review Notes Toggle */}
          <button
            onClick={() => setIsReviewDrawerOpen(!isReviewDrawerOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              isReviewDrawerOpen
                ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                : "bg-white/[0.05] hover:bg-white/[0.1] text-amber-300 border border-amber-500/30"
            }`}
            title="Toggle Directorial Review & Supervisor Notes"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Director Notes</span>
            {reviewComments && reviewComments.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-amber-400/20 text-amber-200">
                {reviewComments.length}
              </span>
            )}
          </button>

          {/* Add Scene */}
          <button
            onClick={() => addScene()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white transition-all shadow-md shadow-purple-600/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>

          {/* Close */}
          <button
            onClick={() => setIsStoryboardStudioOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── METRICS STRIP ── */}
      <div className="px-6 py-2 bg-indigo-950/20 border-b border-indigo-500/20 flex items-center justify-between text-xs text-slate-400 print:hidden">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-white">Project: {projectTitle || "Untitled Movie"}</span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> {scenes.length} Scenes
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" /> ~{Math.round(totalDuration)}s Total Runtime
          </span>
        </div>
        <span className="text-[11px] text-slate-500 font-mono">
          Click any camera tag to fine-tune focal lengths &amp; angles
        </span>
      </div>

      {/* ── STORYBOARD BODY ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
        {scenes.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center border border-dashed border-white/[0.08] rounded-2xl bg-white/[0.01]">
            <Clapperboard className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-semibold text-slate-300">No scenes in storyboard</p>
            <button
              onClick={() => addScene()}
              className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all"
            >
              Add First Scene
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {scenes.map((scene, idx) => {
              const cc = scene.camera_choreography;
              const lens = cc?.focal_length_mm || 35;
              const ap = cc?.aperture || "f/2.8";
              const mov = cc?.movement || "dolly_follow";

              return (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                    scene.is_locked
                      ? "bg-[#0E1118]/60 border-amber-500/30"
                      : "bg-[#0E1118]/80 border-white/[0.08] hover:border-cyan-500/40"
                  }`}
                >
                  <div>
                    {/* Header: Scene # & Controls */}
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-500/20 text-indigo-300">
                          SCENE {idx + 1}
                        </span>
                        {scene.beat_tag && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {scene.beat_tag}
                          </span>
                        )}
                        {scene.is_locked && (
                          <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Locked
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => idx > 0 && reorderScenes(idx, idx - 1)}
                          disabled={idx === 0}
                          className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => idx < scenes.length - 1 && reorderScenes(idx, idx + 1)}
                          disabled={idx === scenes.length - 1}
                          className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => duplicateScene(idx)}
                          className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                          title="Duplicate Scene"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleLockScene(idx)}
                          className={`p-1 rounded cursor-pointer ${
                            scene.is_locked ? "text-amber-400" : "text-slate-400 hover:text-white"
                          }`}
                          title={scene.is_locked ? "Unlock Scene" : "Lock Scene"}
                        >
                          {scene.is_locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => deleteScene(idx)}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete Scene"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Camera & Motion Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      <button
                        onClick={() => {
                          setCameraStudioSceneIndex(idx);
                          setIsCameraStudioOpen(true);
                        }}
                        className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 hover:bg-cyan-500/20 transition-all cursor-pointer"
                        title="Click to open Optical Camera Studio"
                      >
                        <Camera className="w-3 h-3" />
                        {lens}mm • {ap}
                      </button>

                      <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20">
                        <Compass className="w-3 h-3" />
                        {mov.replace("_", " ")}
                      </span>

                      <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-white/[0.04]">
                        ⏱ {(scene.duration_seconds || 3.5).toFixed(1)}s
                      </span>

                      {/* Scene Review Notes Badge */}
                      {(() => {
                        const sceneNotes = (reviewComments || []).filter((c) => c.scene_index === idx);
                        const latestStatus = sceneNotes.length > 0 ? sceneNotes[sceneNotes.length - 1].approval_status : null;
                        if (sceneNotes.length === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSceneIndex(idx);
                              setIsReviewDrawerOpen(true);
                            }}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border transition-all cursor-pointer ${
                              latestStatus === "approved"
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                                : latestStatus === "draft"
                                  ? "bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25"
                                  : "bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25"
                            }`}
                            title={`View ${sceneNotes.length} review note(s)`}
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{sceneNotes.length}</span>
                            {latestStatus && (
                              <span className="uppercase text-[9px] font-bold">
                                • {latestStatus.replace("_", " ")}
                              </span>
                            )}
                          </button>
                        );
                      })()}
                    </div>

                    {/* Visual Description */}
                    <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] mb-3 text-xs text-slate-300 leading-relaxed line-clamp-3">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase mb-0.5">Visual Staging:</span>
                      {scene.visual_prompt || "No visual direction specified."}
                    </div>

                    {/* Dialogue Snippet */}
                    <div className="text-xs text-slate-400">
                      <span className="text-[10px] font-bold text-indigo-400 block uppercase mb-0.5">Dialogue & Audio:</span>
                      {scene.dialogue_lines && scene.dialogue_lines.length > 0 ? (
                        <p className="italic line-clamp-2">
                          <strong className="text-slate-200 not-italic">{scene.dialogue_lines[0].speaker}:</strong> "{scene.dialogue_lines[0].text}"
                        </p>
                      ) : (
                        <p className="italic line-clamp-2">
                          "{scene.narration_text || "Voiceover..."}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 mt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-500 font-mono uppercase font-bold shrink-0">Env:</span>
                      <select
                        value={scene.environment || "sunny_park"}
                        onChange={(e) => updateScene(idx, { environment: e.target.value })}
                        className="bg-black/60 border border-white/10 rounded px-1.5 py-0.5 text-[11px] font-mono text-cyan-300 focus:outline-none focus:border-cyan-500/60 cursor-pointer capitalize hover:bg-black/80 transition-colors truncate max-w-[155px]"
                        title="Change 3D procedural environment / biome for this scene"
                      >
                        {AVAILABLE_ENVIRONMENTS.map((env) => (
                          <option key={env.value} value={env.value} className="bg-slate-900 text-slate-200">
                            {env.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => {
                        setCameraStudioSceneIndex(idx);
                        setIsCameraStudioOpen(true);
                      }}
                      className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" /> Lens Controls
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === "strip" ? (
          /* FILMSTRIP VIEW */
          <div className="flex gap-4 overflow-x-auto pb-6">
            {scenes.map((scene, idx) => (
              <div
                key={idx}
                className="w-80 shrink-0 p-4 rounded-xl bg-[#0E1118]/80 border border-white/[0.08] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-500/20 text-indigo-300">
                      SHOT {idx + 1}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-400">
                      {scene.camera_choreography?.focal_length_mm || 35}mm
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-4 leading-relaxed mb-3">
                    {scene.visual_prompt}
                  </p>
                  <p className="text-xs italic text-slate-400 line-clamp-2">
                    "{scene.narration_text}"
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] text-slate-500 font-mono uppercase font-bold shrink-0">Env:</span>
                    <select
                      value={scene.environment || "sunny_park"}
                      onChange={(e) => updateScene(idx, { environment: e.target.value })}
                      className="bg-black/60 border border-white/10 rounded px-1.5 py-0.5 text-[11px] font-mono text-cyan-300 focus:outline-none focus:border-cyan-500/60 cursor-pointer capitalize hover:bg-black/80 transition-colors truncate max-w-[130px]"
                      title="Change 3D procedural environment / biome for this scene"
                    >
                      {AVAILABLE_ENVIRONMENTS.map((env) => (
                        <option key={env.value} value={env.value} className="bg-slate-900 text-slate-200">
                          {env.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      setCameraStudioSceneIndex(idx);
                      setIsCameraStudioOpen(true);
                    }}
                    className="py-1 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-cyan-300 flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  >
                    <Camera className="w-3.5 h-3.5" /> Edit Camera
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* PRINTABLE DIRECTOR SHEET VIEW */
          <div className="bg-white text-black p-8 rounded-2xl max-w-4xl mx-auto shadow-2xl print:p-0 print:shadow-none">
            <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-black uppercase tracking-tight">
                  {projectTitle || "3D Animated Cartoon"}
                </h1>
                <p className="text-sm font-semibold text-slate-600">
                  Director Storyboard &amp; Pre-Visualization Cue Sheet
                </p>
              </div>
              <div className="text-right text-xs font-mono">
                <div>Total Scenes: {scenes.length}</div>
                <div>Runtime: ~{Math.round(totalDuration)}s</div>
              </div>
            </div>

            <div className="space-y-6">
              {scenes.map((scene, idx) => (
                <div key={idx} className="border border-slate-300 rounded-lg p-4 grid grid-cols-3 gap-4">
                  <div className="col-span-1 border-r border-slate-200 pr-4">
                    <div className="font-bold text-sm mb-1">SCENE {idx + 1}</div>
                    <div className="text-xs font-mono text-slate-500 mb-2">
                      {scene.camera_choreography?.focal_length_mm || 35}mm Prime • {scene.camera_choreography?.aperture || "f/2.8"}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Movement:</strong> {scene.camera_choreography?.movement || "Dolly Follow"}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Environment:</strong> {scene.environment}
                    </div>
                  </div>
                  <div className="col-span-2 space-y-2">
                    <div className="text-xs">
                      <strong>Visual Staging:</strong> {scene.visual_prompt}
                    </div>
                    <div className="text-xs italic bg-slate-50 p-2 rounded border border-slate-200">
                      <strong>Dialogue:</strong> "{scene.narration_text}"
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── DIRECTORIAL REVIEW NOTES DRAWER ── */}
      {isReviewDrawerOpen && (
        <aside className="fixed top-0 right-0 h-full w-full max-w-md bg-[#0C0F17]/98 border-l border-white/[0.1] shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Drawer Header */}
          <div className="h-16 px-5 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0E121B]">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  Directorial Review &amp; Notes
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {activeUserRole}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">Collaborative feedback &amp; scene approval tracking</p>
              </div>
            </div>
            <button
              onClick={() => setIsReviewDrawerOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Bar */}
          <div className="px-5 py-2.5 bg-black/30 border-b border-white/[0.06] flex items-center justify-between text-xs">
            <span className="text-slate-400 font-semibold text-[11px]">Filter Scene Scope:</span>
            <select
              value={selectedSceneIndex}
              onChange={(e) => setSelectedSceneIndex(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="bg-slate-900 border border-white/[0.1] rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-amber-400 font-semibold cursor-pointer"
            >
              <option value="all">All Scenes ({reviewComments.length})</option>
              {scenes.map((_, i) => (
                <option key={i} value={i}>
                  Scene #{i + 1} ({reviewComments.filter((c) => c.scene_index === i).length})
                </option>
              ))}
            </select>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {(() => {
              const filteredComments = reviewComments.filter(
                (c) => selectedSceneIndex === "all" || c.scene_index === selectedSceneIndex
              );

              if (filteredComments.length === 0) {
                return (
                  <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center">
                    <MessageSquare className="w-8 h-8 mb-2 opacity-40 text-amber-400" />
                    <p className="text-xs font-semibold">No notes recorded for this scope.</p>
                    <p className="text-[11px] mt-1 text-slate-600">Submit a directorial note or approval below.</p>
                  </div>
                );
              }

              return filteredComments.map((comment) => {
                const dateVal =
                  typeof comment.created_at === "number"
                    ? (comment.created_at < 1e12 ? comment.created_at * 1000 : comment.created_at)
                    : comment.created_at;
                const dateStr = dateVal
                  ? new Date(dateVal).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";
                const commentKey = comment.comment_id || comment.id || `${comment.user_id}_${comment.created_at}`;
                return (
                  <div
                    key={commentKey}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-2 hover:border-white/[0.12] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{comment.user_name}</span>
                        <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                          {comment.role}
                        </span>
                        {comment.scene_index !== undefined ? (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            Scene #{comment.scene_index + 1}
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            Global
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{dateStr}</span>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed break-words">{comment.text}</p>

                    {comment.approval_status && (
                      <div className="pt-1 flex items-center justify-end">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            comment.approval_status === "approved"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : comment.approval_status === "draft"
                                ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {comment.approval_status === "approved" ? (
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          ) : (
                            <AlertCircle className="w-2.5 h-2.5" />
                          )}
                          {comment.approval_status.replace("_", " ")}
                        </span>
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>

          {/* Note Composer Form */}
          <form onSubmit={handleAddNote} className="p-4 border-t border-white/[0.08] bg-[#0A0D14] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-slate-400 font-semibold">Post Note For:</span>
              <div className="flex items-center gap-2">
                <select
                  value={selectedSceneIndex}
                  onChange={(e) => setSelectedSceneIndex(e.target.value === "all" ? "all" : Number(e.target.value))}
                  className="bg-slate-900 border border-white/[0.1] rounded px-2 py-1 text-xs text-white focus:outline-none font-semibold cursor-pointer"
                >
                  <option value="all">All Scenes</option>
                  {scenes.map((_, i) => (
                    <option key={i} value={i}>
                      Scene #{i + 1}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedApprovalStatus}
                  onChange={(e) => setSelectedApprovalStatus(e.target.value as any)}
                  className="bg-slate-900 border border-white/[0.1] rounded px-2 py-1 text-xs text-white focus:outline-none font-semibold cursor-pointer"
                >
                  <option value="in_review">🟡 In Review</option>
                  <option value="approved">🟢 Approved</option>
                  <option value="draft">🔴 Draft / Revision</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <textarea
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Type directorial feedback, timing note, or revision request..."
                rows={2}
                className="flex-1 bg-slate-900/90 border border-white/[0.12] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
              <button
                type="submit"
                disabled={!newCommentText.trim()}
                className="px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold flex items-center justify-center transition-all cursor-pointer shadow-md shadow-amber-500/20"
                title="Send Review Note"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </aside>
      )}
    </div>
  );
};
