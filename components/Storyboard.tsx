"use client";

import React from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { SceneCard } from "@/components/SceneCard";
import { DirectorPrompt } from "@/components/DirectorPrompt";
import { GlobalTimelineEditor } from "@/components/GlobalTimelineEditor";
import {
  Clapperboard,
  Plus,
  PlayCircle,
  Sparkles,
  Layers,
  Clock,
  Film,
  ShieldCheck,
  Users,
  Upload,
  Box,
  GitBranch,
  Languages,
  Sliders,
  Volume2,
  Camera,
  CheckCircle2,
  Loader2,
  ChevronRight,
  Sparkle,
  Search,
  X,
  Subtitles,
} from "lucide-react";
import { fetchBranchChoices, translateAndDubStory, getAssetUrl } from "@/lib/api";
import { BranchChoice, Scene } from "@/types/studio";

export const Storyboard: React.FC = () => {
  const {
    scenes,
    addScene,
    projectTitle,
    projectSummary,
    validationReport,
    setIsTheaterOpen,
    setIsExportCenterOpen,
    activeCharacter,
    aspectRatio,
    storyCast,
    setStoryCast,
    characters,
    assignStoryCharacterModel,
    setIsStoryboardStudioOpen,
    setIsCameraStudioOpen,
    setIsOrchestratorModalOpen,
    setIsSubtitleModalOpen,
  } = useStudioStore();

  const [activeLiveSceneIndex, setActiveLiveSceneIndex] = React.useState(0);
  const safeLiveIndex = scenes.length > 0 ? Math.min(activeLiveSceneIndex, scenes.length - 1) : 0;

  // Interactive Branching Story & One-Click Multi-Language Dubbing State
  const [isBranchModalOpen, setIsBranchModalOpen] = React.useState(false);
  const [branchChoices, setBranchChoices] = React.useState<BranchChoice[]>([]);
  const [isGeneratingBranch, setIsGeneratingBranch] = React.useState(false);

  const [isDubModalOpen, setIsDubModalOpen] = React.useState(false);
  const [isDubbing, setIsDubbing] = React.useState(false);
  const [dubSuccess, setDubSuccess] = React.useState("");

  // 3D Model Swapping Modal State
  const [swapModelIndex, setSwapModelIndex] = React.useState<number | null>(null);
  const [swapSearchQuery, setSwapSearchQuery] = React.useState("");

  // Dismiss overlays with Escape key
  React.useEffect(() => {
    if (!isBranchModalOpen && !isDubModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!isGeneratingBranch) setIsBranchModalOpen(false);
        if (!isDubbing) setIsDubModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isBranchModalOpen, isDubModalOpen, isGeneratingBranch, isDubbing]);

  const handleFetchBranches = async () => {
    setIsBranchModalOpen(true);
    setIsGeneratingBranch(true);
    try {
      const lastScene = scenes[scenes.length - 1];
      const res = await fetchBranchChoices({
        story_summary: projectSummary || projectTitle,
        last_scene_text: lastScene ? (lastScene.narration_text || lastScene.visual_prompt) : "",
      });
      setBranchChoices(res.choices || []);
    } catch (e: any) {
      alert("Branch generation notice: " + (e.message || "Failed to generate branches"));
    } finally {
      setIsGeneratingBranch(false);
    }
  };

  const handleSelectBranch = (choice: BranchChoice) => {
    const newIdx = scenes.length;
    const heroChar = activeCharacter;
    const newScene: Scene = {
      scene_index: newIdx,
      narration_text: choice.description,
      visual_prompt: `3D Pixar animation style: ${choice.description}. Dramatic cinematic lighting, high fidelity cartoon render.`,
      camera_movement: "zoom_in",
      character_id: heroChar?.id || "hero",
      companion_character_id: null,
      action: choice.action || "explore",
      environment: choice.environment || "crystal_cave",
      time_of_day: "sunset",
      weather: "sparkles",
      duration_seconds: 5.5,
      camera_shot: "medium",
      dialogue_lines: [
        {
          dialogue_id: `line_${newIdx}_0`,
          speaker: "hero",
          speaker_id: heroChar?.id || "hero",
          speaker_name: heroChar?.name || "Hero",
          text: choice.description,
          voice_id: heroChar?.voice_id || "en-US-GuyNeural",
          emotion: "brave",
          duration_seconds: 5.5,
          subtitle_words: [],
          lip_sync_target_id: heroChar?.id || "hero",
        },
      ],
    };
    useStudioStore.getState().setScenes([...scenes, newScene]);
    setIsBranchModalOpen(false);
    setActiveLiveSceneIndex(newIdx);
  };

  const handleTranslateDub = async (targetLang: string) => {
    setIsDubbing(true);
    setDubSuccess("");
    try {
      const res = await translateAndDubStory({
        scenes,
        characters: storyCast,
        target_language: targetLang,
      });
      if (res && res.scenes) {
        useStudioStore.getState().setScenes(res.scenes);
        setDubSuccess(`Successfully redubbed entire studio into ${targetLang.toUpperCase()}!`);
        setTimeout(() => setDubSuccess(""), 4500);
      }
    } catch (err: any) {
      alert("Multi-language dubbing failed: " + (err.message || "Error"));
    } finally {
      setIsDubbing(false);
    }
  };

  const handleCastModelUpload = async (charIndex: number, file: File) => {
    if (!file.name.toLowerCase().endsWith(".glb") && !file.name.toLowerCase().endsWith(".gltf")) {
      alert("Please upload a 3D model in .glb or .gltf format!");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const { parseCustomGLBModel, cacheCustomModel } = await import("@/lib/threeAssetResolver");
      const buffer = await file.arrayBuffer();
      const normalized = await parseCustomGLBModel(buffer);
      const targetChar = storyCast[charIndex];
      const cacheKey = targetChar.id || objectUrl;
      cacheCustomModel(cacheKey, normalized);
    } catch (err) {
      console.warn("[Storyboard Cast] Failed to parse custom model:", err);
    }

    const updatedCast = storyCast.map((char, idx) =>
      idx === charIndex
        ? {
            ...char,
            is_custom_model: true,
            model_3d_url: objectUrl,
            custom_model_filename: file.name,
          }
        : char
    );
    setStoryCast(updatedCast);
  };

  const totalEstDuration = scenes.reduce((acc, s) => acc + (s.duration_seconds || 5), 0);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Director Prompt & Storyline Builder Input */}
      <DirectorPrompt />

      {/* Discovered Ensemble Story Cast Roster */}
      {storyCast && storyCast.length > 0 && (
        <div className="p-4 sm:p-5 studio-card">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400">
                <Users className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Ensemble Cast Roster ({storyCast.length} Characters)
              </h4>
            </div>
            <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
              Auto-Casted from Narrative • Distinct Neural Voices Active
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {storyCast.map((c, i) => (
              <div
                key={c.id ? `${c.id}_${i}` : `cast_${i}`}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-white/[0.06] hover:border-indigo-500/40 transition-all group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black text-white shrink-0 shadow-inner ring-1 ring-white/10"
                    style={{ backgroundColor: c.primary_color || "#4F46E5" }}
                  >
                    {c.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-white truncate">{c.name}</span>
                      {c.is_custom_model && (
                        <span className="px-1 py-0.2 rounded text-[8px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" title="Custom 3D Model Attached">
                          3D
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{c.archetype || c.body_type}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSwapModelIndex(i);
                      setSwapSearchQuery("");
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/[0.06] transition-all"
                    title="Swap 3D Character Model from Library"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>

                  <label
                    className="cursor-pointer p-1.5 rounded-lg text-slate-500 hover:text-cyan-400 hover:bg-white/[0.04] transition-all shrink-0"
                    title="Upload exact .glb / .gltf 3D model for this cast member"
                  >
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      className="hidden"
                      onChange={async (e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          await handleCastModelUpload(i, files[0]);
                        }
                      }}
                    />
                    <Upload className="w-3.5 h-3.5" />
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* Swap 3D Model Modal */}
          {swapModelIndex !== null && (
            <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
              <div className="w-full max-w-2xl bg-slate-900 border border-indigo-500/40 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                    <h3 className="text-sm font-extrabold text-white">
                      Swap 3D Model for:{" "}
                      <span className="text-cyan-300">
                        {storyCast[swapModelIndex]?.name || `Character ${swapModelIndex + 1}`}
                      </span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSwapModelIndex(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400" />
                  <input
                    type="text"
                    value={swapSearchQuery}
                    onChange={(e) => setSwapSearchQuery(e.target.value)}
                    placeholder="Filter 3D character models..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 overflow-y-auto pr-1 flex-1">
                  {characters
                    .filter((char) =>
                      !swapSearchQuery ||
                      char.name.toLowerCase().includes(swapSearchQuery.toLowerCase()) ||
                      char.archetype?.toLowerCase().includes(swapSearchQuery.toLowerCase())
                    )
                    .map((char) => (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          assignStoryCharacterModel(swapModelIndex, char);
                          setSwapModelIndex(null);
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-950 transition-all text-left group"
                      >
                        <div className="w-10 h-10 rounded-lg bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                          {char.preview_image_url ? (
                            <img
                              src={`${getAssetUrl(char.preview_image_url)}?v=${char.created_at || "1"}`}
                              alt={char.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-white text-xs">
                              {char.name[0]}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="font-extrabold text-white text-xs truncate group-hover:text-cyan-300 transition-colors">
                            {char.name}
                          </h5>
                          <p className="text-[10px] text-cyan-400 truncate">{char.archetype}</p>
                          <span className="text-[9px] text-slate-500 uppercase block truncate">
                            {char.body_type?.replace(/_/g, " ")}
                          </span>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Storyboard Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 sm:p-6 studio-panel">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">{projectTitle || "Active Storyboard"}</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              {aspectRatio} Format
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-xl line-clamp-1">
            {projectSummary || "Multi-scene breakdown with character consistency locks."}
          </p>
        </div>

        {scenes.length > 0 && (
          <div className="flex items-center flex-wrap gap-2.5 sm:gap-3">
            <div className="text-right hidden sm:block mr-2">
              <span className="text-[11px] text-slate-400 block font-mono">
                {scenes.length} Scenes • ~{Math.round(totalEstDuration)}s Runtime
              </span>
              {validationReport ? (
                <span className="text-[11px] text-emerald-400 font-semibold flex items-center justify-end gap-1" title={validationReport.details?.join("\n") || "Quality suite passed"}>
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  {validationReport.passed ? "Quality Validated" : "Validation Warnings"} • {validationReport.environment_diversity?.unique_count || 1} Envs
                </span>
              ) : (
                <span className="text-[11px] text-emerald-400 font-semibold flex items-center justify-end gap-1">
                  <ShieldCheck className="w-3 h-3" /> Consistency Active
                </span>
              )}
            </div>

            <button
              onClick={() => {
                if (typeof setIsOrchestratorModalOpen === "function") {
                  setIsOrchestratorModalOpen(true);
                } else {
                  useStudioStore.setState({ isOrchestratorModalOpen: true });
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 border border-purple-400/40 shadow-md shadow-indigo-950/50 cursor-pointer"
              title="Open Autonomous AI Production Pipeline Orchestrator"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>AI Orchestrator Pipeline</span>
            </button>

            <button
              onClick={() => setIsStoryboardStudioOpen(true)}
              className="studio-btn-secondary cursor-pointer hover:border-cyan-400/50"
              title="Open Full Visual Storyboard Studio"
            >
              <Clapperboard className="w-4 h-4 text-cyan-400" />
              <span>Storyboard Pre-Viz</span>
            </button>

            <button
              onClick={() => setIsCameraStudioOpen(true)}
              className="studio-btn-secondary cursor-pointer hover:border-indigo-400/50"
              title="Open Optical Camera Studio"
            >
              <Camera className="w-4 h-4 text-indigo-400" />
              <span>Camera Studio</span>
            </button>

            <button
              onClick={addScene}
              className="studio-btn-secondary cursor-pointer"
            >
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Add Scene</span>
            </button>

            <button
              onClick={() => setIsTheaterOpen(true)}
              className="studio-btn-primary cursor-pointer text-xs sm:text-sm font-black"
              title="Watch full 3D dynamic animated cartoon with real procedural environments, dynamic characters & 3D MP4 export"
            >
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span>🎭 3D Stage &amp; Theater</span>
            </button>

            <button
              onClick={() => {
                if (typeof setIsSubtitleModalOpen === "function") {
                  setIsSubtitleModalOpen(true);
                } else {
                  useStudioStore.setState({ isSubtitleModalOpen: true });
                }
              }}
              className="studio-btn-secondary cursor-pointer hover:border-cyan-400/60 text-cyan-300 hover:text-white"
              title="Open Subtitles Studio &amp; Download .srt captions"
            >
              <Subtitles className="w-4 h-4 text-cyan-400" />
              <span>Subtitles (CC)</span>
            </button>

            <button
              onClick={() => setIsExportCenterOpen(true)}
              className="studio-btn-secondary cursor-pointer hover:border-purple-500/50"
              title="Open Export Center & Live 3D Stage"
            >
              <Film className="w-4 h-4 text-purple-400" />
              <span>Export Center</span>
            </button>
          </div>
        )}
      </div>

      {/* Success Notification Banner for Dubbing */}
      {dubSuccess && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold animate-fadeIn shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{dubSuccess}</span>
        </div>
      )}

      {/* ── Visual Multi-Track Director Timeline ── */}
      {scenes.length > 0 && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/90 shadow-2xl backdrop-blur-md space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                  Visual Multi-Track Director Timeline
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    Live Scrubbing Active
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  Scrub across scenes, dialogue speaker waveforms, and camera cut markers.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleFetchBranches}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                title="Generate consequential narrative branches at scene climax"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Choose-Your-Path</span>
              </button>

              <button
                onClick={() => setIsDubModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-500/20 transition-all cursor-pointer"
                title="1-Click screenplay translation and multi-language neural voice redubbing"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>1-Click Redub</span>
              </button>
            </div>
          </div>

          {/* Multi-Track Timeline Stage */}
          <div className="space-y-2 pt-1">
            {/* Track 1: Scene Duration Blocks */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                <span className="flex items-center gap-1">
                  <Film className="w-3 h-3 text-cyan-400" /> TRACK 1: SCENES &amp; BIOMES
                </span>
                <span>Active Shot: Scene {safeLiveIndex + 1} of {scenes.length}</span>
              </div>
              <div className="flex items-stretch gap-1 h-12 w-full p-1 rounded-xl bg-slate-950/80 border border-slate-800">
                {scenes.map((sc, idx) => {
                  const isActive = safeLiveIndex === idx;
                  const dur = sc.duration_seconds || 5;
                  const env = (sc.environment || "sunny_park").replace(/_/g, " ");
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveLiveSceneIndex(idx)}
                      style={{ flexGrow: Math.max(1, Math.round(dur)) }}
                      className={`relative flex flex-col justify-center px-2 py-1 rounded-lg text-left transition-all overflow-hidden cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-indigo-500/30 ring-2 ring-cyan-400"
                          : "bg-slate-900/90 hover:bg-slate-850 text-slate-300 border border-slate-800"
                      }`}
                      title={`Scene ${idx + 1}: ${sc.narration_text?.slice(0, 50)}... (~${dur}s)`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black tracking-wider uppercase truncate">
                          SC {idx + 1}
                        </span>
                        <span className="text-[9px] font-mono opacity-80 shrink-0">{dur.toFixed(1)}s</span>
                      </div>
                      <span className="text-[9px] font-medium opacity-85 truncate capitalize">
                        {env}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track 2: Speaker Audio Waveforms */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                <span className="flex items-center gap-1">
                  <Volume2 className="w-3 h-3 text-amber-400" /> TRACK 2: DIALOGUE AUDIO WAVEFORMS
                </span>
                <span className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-cyan-400"><span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>Hero</span>
                  <span className="flex items-center gap-1 text-amber-400"><span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>Companion</span>
                  <span className="flex items-center gap-1 text-purple-400"><span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>Narrator</span>
                </span>
              </div>
              <div className="flex items-center gap-1 h-8 w-full p-1 rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden">
                {scenes.map((sc, sIdx) => {
                  const isActive = safeLiveIndex === sIdx;
                  const dur = sc.duration_seconds || 5;
                  const lines = sc.dialogue_lines || [];
                  return (
                    <div
                      key={sIdx}
                      style={{ flexGrow: Math.max(1, Math.round(dur)) }}
                      onClick={() => setActiveLiveSceneIndex(sIdx)}
                      className={`h-full flex items-center justify-around px-1 rounded-md transition-all cursor-pointer ${
                        isActive ? "bg-cyan-500/10 border border-cyan-500/40" : "bg-slate-900/50"
                      }`}
                    >
                      {Array.from({ length: Math.min(12, Math.max(4, Math.round(dur * 1.5))) }).map((_, barIdx) => {
                        const hPercent = 25 + Math.sin((sIdx * 10 + barIdx) * 1.8) * 45 + ((barIdx * 7) % 25);
                        const speaker = lines[barIdx % Math.max(1, lines.length)]?.speaker_id || "hero";
                        const barColor =
                          speaker === "narrator"
                            ? "#C084FC"
                            : speaker === "companion"
                            ? "#FBBF24"
                            : "#22D3EE";
                        return (
                          <div
                            key={barIdx}
                            style={{
                              height: `${Math.min(95, Math.max(20, hPercent))}%`,
                              width: "2.5px",
                              backgroundColor: barColor,
                              opacity: isActive ? 1 : 0.45,
                            }}
                            className="rounded-full transition-all"
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Track 3: Camera Cuts & Framing */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                <span className="flex items-center gap-1">
                  <Camera className="w-3 h-3 text-purple-400" /> TRACK 3: CAMERA FRAMING &amp; CUTS
                </span>
                <span>Automated Pixar 3-Point Angles</span>
              </div>
              <div className="flex items-center gap-1 h-6 w-full p-0.5 rounded-lg bg-slate-950/80 border border-slate-800">
                {scenes.map((sc, sIdx) => {
                  const isActive = safeLiveIndex === sIdx;
                  const dur = sc.duration_seconds || 5;
                  const shot = (sc.camera_shot || "medium").toUpperCase();
                  return (
                    <div
                      key={sIdx}
                      style={{ flexGrow: Math.max(1, Math.round(dur)) }}
                      onClick={() => setActiveLiveSceneIndex(sIdx)}
                      className={`h-full flex items-center justify-center px-1 rounded text-[8px] font-black tracking-wider uppercase transition-all cursor-pointer truncate ${
                        isActive
                          ? "bg-purple-600/30 text-purple-200 border border-purple-500/50"
                          : "bg-slate-900/40 text-slate-400"
                      }`}
                    >
                      {shot}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Choose-Your-Path Branching Story Full-Page Modal ── */}
      {isBranchModalOpen && (
        <div className="fixed inset-0 w-screen h-screen z-[9999] bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn" style={{ top: 0, left: 0, width: "100vw", height: "100vh" }}>
          {/* Top Sticky Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/95 shrink-0 z-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <GitBranch className="w-5 h-5 text-slate-950 font-bold" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  Choose-Your-Path Story Branches
                </h3>
                <p className="text-xs text-slate-400">
                  Select which narrative twist the 3D cartoon should follow next • AI Screenplay Synthesis
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (!isGeneratingBranch) setIsBranchModalOpen(false);
              }}
              disabled={isGeneratingBranch}
              className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
              title="Close Story Branches (Esc)"
            >
              <span>Close</span>
              <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono">ESC</kbd>
              <span>✕</span>
            </button>
          </div>

          {/* Main Fullscreen Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 sm:p-12 flex items-center justify-center">
            <div className="relative w-full max-w-4xl space-y-6">
              {/* Background ambient glow */}
              <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

              {isGeneratingBranch ? (
                <div className="relative z-10 p-12 text-center space-y-4 bg-slate-900/80 border border-slate-800 rounded-3xl shadow-2xl">
                  <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mx-auto" />
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">Synthesizing Narrative Branches</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Google Gemini is analyzing narrative context, emotional arcs, and crafting multi-directional story continuations...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 space-y-4">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
                    Available Narrative Paths ({branchChoices.length})
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {branchChoices.map((choice, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleSelectBranch(choice)}
                        className="w-full text-left p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-emerald-500/60 transition-all group cursor-pointer shadow-xl hover:scale-[1.01]"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black text-emerald-400 tracking-wider uppercase flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">
                              {cIdx + 1}
                            </span>
                            {choice.title}
                          </span>
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-400 opacity-80 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                            Choose Path <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">{choice.description}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-800/80">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-950 text-cyan-300 border border-slate-800">
                            Action: {choice.action || "explore"}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-950 text-indigo-300 border border-slate-800">
                            Environment: {choice.environment || "enchanted_forest"}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Bottom Bar */}
          <footer className="h-14 px-6 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between shrink-0 z-20">
            <span className="text-xs text-slate-400">
              Interactive Storyteller Engine • Seamless 3D scene continuity
            </span>
            <button
              onClick={() => {
                if (!isGeneratingBranch) setIsBranchModalOpen(false);
              }}
              disabled={isGeneratingBranch}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
          </footer>
        </div>
      )}

      {/* ── One-Click Multi-Language Dubbing Full-Page Modal ── */}
      {isDubModalOpen && (
        <div className="fixed inset-0 w-screen h-screen z-[9999] bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn" style={{ top: 0, left: 0, width: "100vw", height: "100vh" }}>
          {/* Top Sticky Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/95 shrink-0 z-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <Languages className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  One-Click Multi-Language Dubbing Console
                </h3>
                <p className="text-xs text-slate-400">
                  Select target language for screenplay translation, neural voice casting &amp; lip-sync recast
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (!isDubbing) setIsDubModalOpen(false);
              }}
              disabled={isDubbing}
              className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
              title="Close Dubbing Console (Esc)"
            >
              <span>Close</span>
              <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono">ESC</kbd>
              <span>✕</span>
            </button>
          </div>

          {/* Main Fullscreen Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 sm:p-12 flex items-center justify-center">
            <div className="relative w-full max-w-4xl space-y-6">
              {/* Background ambient glow */}
              <div className="absolute -top-20 -right-20 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

              {isDubbing ? (
                <div className="relative z-10 p-12 text-center space-y-4 bg-slate-900/80 border border-slate-800 rounded-3xl shadow-2xl">
                  <Loader2 className="w-10 h-10 text-purple-400 animate-spin mx-auto" />
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">Synthesizing Neural Dubbing</h4>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      Translating screenplay dialogue, re-casting localized neural voices &amp; synthesizing 6-viseme mouth lip-sync timings...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 space-y-4">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
                    Choose Dubbing Language Profile
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { lang: "ur", label: "اردو (Urdu)", flag: "🇵🇰", desc: "Authentic Pakistani Neural HD Voice with 6-viseme Urdu mouth lip-sync", badge: "UR-PK" },
                      { lang: "hi", label: "हिंदी (Hindi)", flag: "🇮🇳", desc: "Madhur & Swara Neural HD with natural cadence & dialogue timing", badge: "HI-IN" },
                      { lang: "en", label: "English (US)", flag: "🇺🇸", desc: "Guy & Ava Multilingual Studio HD with cinematic character inflections", badge: "EN-US" },
                      { lang: "es", label: "Español", flag: "🇪🇸", desc: "Alvaro & Elvira Neural with lively conversational storytelling tone", badge: "ES-ES" },
                    ].map((item) => (
                      <button
                        key={item.lang}
                        onClick={async () => {
                          await handleTranslateDub(item.lang);
                          setIsDubModalOpen(false);
                        }}
                        className="p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-purple-500/60 text-left transition-all cursor-pointer group shadow-xl hover:scale-[1.02]"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-2xl">{item.flag}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-950/60 text-purple-300 border border-purple-800/60">
                            {item.badge}
                          </span>
                        </div>
                        <div className="text-base font-extrabold text-white group-hover:text-purple-300 transition-colors">
                          {item.label}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Bottom Bar */}
          <footer className="h-14 px-6 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between shrink-0 z-20">
            <span className="text-xs text-slate-400">
              Edge-TTS Neural Voice Architecture • Whisper speech alignment
            </span>
            <button
              onClick={() => {
                if (!isDubbing) setIsDubModalOpen(false);
              }}
              disabled={isDubbing}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
          </footer>
        </div>
      )}
      {/* Global 7-Track NLE Timeline Editor */}
      {scenes.length > 0 && <GlobalTimelineEditor />}

      {scenes.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-900/30 border border-dashed border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Clapperboard className="w-8 h-8 text-indigo-400" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h4 className="font-bold text-white text-base">No Scenes in Storyboard Yet</h4>
            <p className="text-xs text-slate-400">
              Type your narrative concept in the Director's Deck above and click &quot;Generate 3D Cartoon Storyboard&quot; to begin!
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {scenes.map((scene, idx) => (
            <SceneCard
              key={`${scene.scene_index}_${idx}`}
              scene={scene}
              index={idx}
              totalScenes={scenes.length}
              isLiveActive={safeLiveIndex === idx}
              onSelectLive={() => setActiveLiveSceneIndex(idx)}
            />
          ))}

          {/* Bottom Add Scene Button */}
          <div className="pt-2 text-center">
            <button
              onClick={addScene}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-all shadow-md"
            >
              <Plus className="w-4 h-4 text-cyan-400" /> Insert Next Scene
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

