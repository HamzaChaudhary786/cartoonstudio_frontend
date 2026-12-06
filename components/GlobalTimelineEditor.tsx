"use client";

import React, { useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { Scene } from "@/types/studio";
import {
  Clapperboard,
  Scissors,
  Layers,
  ZoomIn,
  ZoomOut,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Film,
  Camera,
  Activity,
  Music,
  FileText,
  Volume2
} from "lucide-react";

export const GlobalTimelineEditor: React.FC = () => {
  const {
    scenes,
    setScenes,
    updateScene,
    projectTitle,
    setIsTheaterOpen,
    setIsAudioConsoleOpen,
    setIsCurveEditorOpen,
  } = useStudioStore();

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [playheadSec, setPlayheadSec] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState<number>(0);

  const totalRuntime = scenes.reduce((acc, s) => acc + (s.duration_seconds || 3.5), 0);

  const formatTimecode = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const frames = Math.floor((sec % 1) * 30);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
  };

  const handleRazorSplit = () => {
    if (scenes.length === 0) return;
    const targetIdx = selectedSceneIdx;
    const sceneToSplit = scenes[targetIdx];
    if (!sceneToSplit) return;

    const originalDur = sceneToSplit.duration_seconds || 4.0;
    if (originalDur < 1.5) {
      alert("Scene duration is too short to split further (< 1.5s).");
      return;
    }

    const halfDur = Number((originalDur / 2).toFixed(1));
    const sceneA: Scene = { ...sceneToSplit, duration_seconds: halfDur };
    const sceneB: Scene = {
      ...sceneToSplit,
      scene_index: targetIdx + 1,
      duration_seconds: halfDur,
      visual_prompt: `${sceneToSplit.visual_prompt} (Part 2)`,
    };

    const newScenes = [
      ...scenes.slice(0, targetIdx),
      sceneA,
      sceneB,
      ...scenes.slice(targetIdx + 1).map((s, i) => ({ ...s, scene_index: targetIdx + 2 + i })),
    ];
    setScenes(newScenes);
  };

  const handleTrimScene = (idx: number, delta: number) => {
    const sc = scenes[idx];
    if (!sc) return;
    const curDur = sc.duration_seconds || 3.5;
    const newDur = Math.max(1.0, Math.min(20.0, Number((curDur + delta).toFixed(1))));
    updateScene(idx, { duration_seconds: newDur });
  };

  if (scenes.length === 0) return null;

  return (
    <div className="w-full rounded-2xl bg-[#090C13] border border-white/[0.08] shadow-2xl p-4 font-sans text-white space-y-4">
      {/* ── NLE TRANSPORT BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              Global Non-Linear Video Editor (NLE)
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                7 Tracks
              </span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Timecode: <strong className="text-cyan-400">{formatTimecode(playheadSec)}</strong> / {formatTimecode(totalRuntime)}
            </span>
          </div>
        </div>

        {/* Transport Actions */}
        <div className="flex items-center gap-2">
          {/* Razor Tool */}
          <button
            onClick={handleRazorSplit}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-500/20 border border-white/[0.08] hover:border-rose-500/40 text-xs font-semibold text-slate-300 hover:text-rose-300 transition-all cursor-pointer"
            title="Razor Tool: Split Selected Scene into Two Clips"
          >
            <Scissors className="w-3.5 h-3.5 text-rose-400" />
            Razor Split
          </button>

          {/* Audio Console Trigger */}
          <button
            onClick={() => setIsAudioConsoleOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-purple-500/20 border border-white/[0.08] hover:border-purple-500/40 text-xs font-semibold text-slate-300 hover:text-purple-300 transition-all cursor-pointer"
            title="Open 7-Channel Audio Console"
          >
            <Volume2 className="w-3.5 h-3.5 text-purple-400" />
            Audio Mixer
          </button>

          {/* Visual Keyframe Curve Editor Trigger (Phase 3) */}
          <button
            onClick={() => setIsCurveEditorOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-500/20 border border-white/[0.08] hover:border-cyan-500/40 text-xs font-semibold text-slate-300 hover:text-cyan-300 transition-all cursor-pointer"
            title="Open Visual Keyframe Curve Editor & Dope Sheet"
          >
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            Curves
          </button>

          {/* Zoom In / Zoom Out */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.2))}
              className="p-1 rounded text-slate-400 hover:text-white"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono text-slate-400 px-1">{zoomLevel.toFixed(1)}x</span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
              className="p-1 rounded text-slate-400 hover:text-white"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── MULTI-TRACK NLE TIMELINE VIEW ── */}
      <div className="overflow-x-auto pb-2">
        <div
          className="space-y-2 min-w-full"
          style={{ width: `${Math.max(100, scenes.length * 160 * zoomLevel)}px` }}
        >
          {/* TRACK 1: VIDEO SCENE CLIPS */}
          <div className="flex items-center gap-2">
            <span className="w-24 text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Film className="w-3 h-3 text-cyan-400" /> Video
            </span>
            <div className="flex-1 flex gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
              {scenes.map((s, idx) => {
                const dur = s.duration_seconds || 3.5;
                const widthPx = Math.max(120, dur * 28 * zoomLevel);
                const isSelected = selectedSceneIdx === idx;

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedSceneIdx(idx)}
                    style={{ width: `${widthPx}px` }}
                    className={`h-14 rounded-lg p-2 border flex flex-col justify-between shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? "bg-cyan-950/50 border-cyan-400 shadow-md shadow-cyan-500/20"
                        : "bg-[#111520] border-white/[0.08] hover:border-white/[0.2]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-cyan-300 font-mono">SCENE {idx + 1}</span>
                      <span className="text-slate-400 font-mono">{dur.toFixed(1)}s</span>
                    </div>
                    <div className="text-[10px] text-slate-300 line-clamp-1">
                      {s.environment?.replace("_", " ")}
                    </div>
                    {/* Trim Handles */}
                    <div className="flex justify-between items-center text-[9px] text-slate-500">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTrimScene(idx, -0.5);
                        }}
                        className="hover:text-white"
                        title="Trim duration (-0.5s)"
                      >
                        -0.5s
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTrimScene(idx, +0.5);
                        }}
                        className="hover:text-white"
                        title="Extend duration (+0.5s)"
                      >
                        +0.5s
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TRACK 2: HERO ACTIONS */}
          <div className="flex items-center gap-2">
            <span className="w-24 text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-400" /> Hero Act
            </span>
            <div className="flex-1 flex gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
              {scenes.map((s, idx) => (
                <div
                  key={idx}
                  style={{ width: `${Math.max(120, (s.duration_seconds || 3.5) * 28 * zoomLevel)}px` }}
                  className="h-8 rounded-lg bg-emerald-950/30 border border-emerald-500/30 px-2 flex items-center justify-between shrink-0 text-[10px] text-emerald-300 font-mono"
                >
                  <span className="line-clamp-1">{s.action || "walk"}</span>
                  <span className="text-slate-500 text-[9px]">Hero</span>
                </div>
              ))}
            </div>
          </div>

          {/* TRACK 3: DIALOGUE & AUDIO */}
          <div className="flex items-center gap-2">
            <span className="w-24 text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Volume2 className="w-3 h-3 text-purple-400" /> Audio
            </span>
            <div className="flex-1 flex gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
              {scenes.map((s, idx) => (
                <div
                  key={idx}
                  style={{ width: `${Math.max(120, (s.duration_seconds || 3.5) * 28 * zoomLevel)}px` }}
                  className="h-8 rounded-lg bg-purple-950/30 border border-purple-500/30 px-2 flex items-center justify-between shrink-0 text-[10px] text-purple-300"
                >
                  <span className="line-clamp-1 italic">
                    "{s.dialogue_lines?.[0]?.text || s.narration_text?.slice(0, 18) || "Voice"}"
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* TRACK 4: CAMERA CHOREOGRAPHY */}
          <div className="flex items-center gap-2">
            <span className="w-24 text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Camera className="w-3 h-3 text-yellow-400" /> Camera
            </span>
            <div className="flex-1 flex gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
              {scenes.map((s, idx) => (
                <div
                  key={idx}
                  style={{ width: `${Math.max(120, (s.duration_seconds || 3.5) * 28 * zoomLevel)}px` }}
                  className="h-8 rounded-lg bg-yellow-950/30 border border-yellow-500/30 px-2 flex items-center justify-between shrink-0 text-[10px] text-yellow-300 font-mono"
                >
                  <span>{s.camera_choreography?.focal_length_mm || 35}mm</span>
                  <span>{s.camera_choreography?.movement || "dolly"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
