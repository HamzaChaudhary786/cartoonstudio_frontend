"use client";

import React, { useState } from "react";
import { MicroAction, CameraChoreography, Scene } from "@/types/studio";
import {
  Clapperboard,
  Camera,
  Activity,
  Box,
  MessageSquare,
  Clock,
  Sparkles,
  Play,
  RotateCcw,
  Maximize2,
  Volume2,
  FileText
} from "lucide-react";

interface TimelineEditorProps {
  scene: Scene;
  sceneIndex: number;
  totalDuration?: number;
  onUpdateMicroActions?: (actions: MicroAction[]) => void;
}

export const TimelineEditor: React.FC<TimelineEditorProps> = ({
  scene,
  sceneIndex,
  totalDuration = scene.duration_seconds || 5,
  onUpdateMicroActions,
}) => {
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [scrubberPos, setScrubberPos] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const microActions = scene.micro_actions || [];
  const cameraChoreo = scene.camera_choreography;

  const sceneDuration = Math.max(1, totalDuration);

  // Playback preview scrubber simulation
  React.useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (isPlaying) {
        const delta = (now - lastTime) / 1000;
        setScrubberPos((prev) => {
          const next = prev + (delta / sceneDuration) * 100;
          return next >= 100 ? 0 : next;
        });
      }
      lastTime = now;
      animId = requestAnimationFrame(loop);
    };

    if (isPlaying) {
      animId = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, sceneDuration]);

  if (microActions.length === 0 && !cameraChoreo) {
    return (
      <div className="p-3 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-center text-xs text-slate-500">
        No micro-action timeline yet. Generated automatically when writing stories or screenplays.
      </div>
    );
  }

  const selectedAction = microActions.find((a) => a.action_id === selectedActionId);

  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800/80 p-3 space-y-3 font-sans">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <Activity className="w-3 h-3 text-cyan-400" />
          </div>
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            Multi-Track Animation Timeline
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-800 text-slate-400">
            {microActions.length} Micro-Actions • {sceneDuration}s
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer"
          >
            <Play className={`w-2.5 h-2.5 fill-current ${isPlaying ? "text-amber-400" : ""}`} />
            {isPlaying ? "Pause Track" : "Preview Track"}
          </button>
          <button
            type="button"
            onClick={() => {
              setScrubberPos(0);
              setIsPlaying(false);
            }}
            className="p-1 rounded-md text-slate-400 hover:text-white bg-slate-800/60 transition-colors"
            title="Reset Scrubber"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Multi-Track Visual Grid */}
      <div className="space-y-2 relative select-none">
        {/* Scrubber Playhead Line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-gradient-to-b from-cyan-400 via-amber-400 to-indigo-500 z-20 pointer-events-none transition-all duration-75"
          style={{ left: `calc(72px + (100% - 72px) * ${scrubberPos / 100})` }}
        >
          <div className="w-2.5 h-2.5 -ml-1 -mt-1 rounded-full bg-cyan-400 shadow-md shadow-cyan-500/50" />
        </div>

        {/* Track 1: Actor Micro-Actions */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <Activity className="w-2.5 h-2.5 text-cyan-400" /> ACTOR
          </div>
          <div className="flex-1 h-7 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-1">
            {microActions.map((action, idx) => {
              const leftPct = (action.start_time / sceneDuration) * 100;
              const widthPct = Math.max(8, (action.duration / sceneDuration) * 100);
              const isSelected = action.action_id === selectedActionId;

              return (
                <button
                  key={action.action_id || idx}
                  type="button"
                  onClick={() => setSelectedActionId(isSelected ? null : action.action_id)}
                  style={{
                    left: `${leftPct}%`,
                    width: `calc(${widthPct}% - 4px)`,
                  }}
                  className={`absolute h-5 px-1.5 rounded text-[10px] font-mono truncate text-left transition-all border cursor-pointer ${
                    isSelected
                      ? "bg-cyan-500/30 border-cyan-400 text-cyan-200 shadow-md shadow-cyan-500/20 font-bold z-10"
                      : "bg-indigo-950/70 hover:bg-indigo-900/80 border-indigo-500/30 text-indigo-200"
                  }`}
                  title={`${action.action_name}: ${action.description} (${action.start_time.toFixed(1)}s - ${(
                    action.start_time + action.duration
                  ).toFixed(1)}s)`}
                >
                  {action.action_name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Track 2: Props & Sockets */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <Box className="w-2.5 h-2.5 text-amber-400" /> PROPS
          </div>
          <div className="flex-1 h-6 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-1">
            {microActions
              .filter((a) => a.target_object_id || a.attachment_socket !== "none")
              .map((action, idx) => {
                const leftPct = (action.start_time / sceneDuration) * 100;
                const widthPct = Math.max(8, (action.duration / sceneDuration) * 100);

                return (
                  <div
                    key={`prop_${action.action_id || idx}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `calc(${widthPct}% - 4px)`,
                    }}
                    className="absolute h-4 px-1 rounded text-[9px] font-mono truncate bg-amber-500/20 border border-amber-500/30 text-amber-300"
                    title={`Target: ${action.target_object_id || "prop"} | Socket: ${action.attachment_socket}`}
                  >
                    {action.target_object_id || action.attachment_socket}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Track 3: Dialogue Lines & Visemes */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <MessageSquare className="w-2.5 h-2.5 text-emerald-400" /> VOICE
          </div>
          <div className="flex-1 h-6 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-1">
            {scene.dialogue_lines && scene.dialogue_lines.length > 0 ? (
              scene.dialogue_lines.map((line, idx) => {
                const segDuration = line.duration_seconds || sceneDuration / scene.dialogue_lines!.length;
                const segStart = (idx * sceneDuration) / scene.dialogue_lines!.length;
                const leftPct = (segStart / sceneDuration) * 100;
                const widthPct = (segDuration / sceneDuration) * 100;

                return (
                  <div
                    key={`dlg_${idx}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `calc(${widthPct}% - 4px)`,
                    }}
                    className="absolute h-4 px-1 rounded text-[9px] font-mono truncate bg-emerald-500/20 border border-emerald-500/30 text-emerald-300"
                    title={`${line.speaker_name}: "${line.text}"`}
                  >
                    {line.speaker_name}: {line.text.slice(0, 20)}...
                  </div>
                );
              })
            ) : (
              <div className="text-[10px] font-mono text-slate-500 px-2 truncate">
                {scene.narration_text ? scene.narration_text.slice(0, 45) : "Standard audio timing"}
              </div>
            )}
          </div>
        </div>

        {/* Track 4: Cinematic Camera Choreography */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <Camera className="w-2.5 h-2.5 text-purple-400" /> CAMERA
          </div>
          <div className="flex-1 h-6 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-2">
            <div className="h-4 px-2 rounded text-[9px] font-mono flex items-center gap-1 bg-purple-500/20 border border-purple-500/30 text-purple-300 w-full">
              <span className="font-bold">
                {cameraChoreo?.shot_type || scene.camera_shot || "establishing_wide"}
              </span>
              <span>•</span>
              <span className="text-purple-400/80">
                {cameraChoreo?.movement || scene.camera_movement || "crane_up"}
              </span>
              <span>•</span>
              <span className="text-slate-400 truncate">
                Focus: {cameraChoreo?.target_actor_id || "hero_lead"}
              </span>
            </div>
          </div>
        </div>

        {/* Track 5: SFX & Procedural Foley */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <Volume2 className="w-2.5 h-2.5 text-blue-400" /> SFX/FOLEY
          </div>
          <div className="flex-1 h-6 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-2">
            <div className="h-4 px-2 rounded text-[9px] font-mono flex items-center gap-1 bg-blue-500/20 border border-blue-500/30 text-blue-300 w-full">
              <span className="font-bold">Locomotion Footsteps</span>
              <span>•</span>
              <span className="text-blue-400/80">Terrain: {scene.environment || "grass"}</span>
              <span>•</span>
              <span className="text-slate-400">Ambient Biome: {scene.weather || "ambient_birds"}</span>
            </div>
          </div>
        </div>

        {/* Track 6: Narration & Progressive Subtitles */}
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-[10px] font-mono text-slate-400 flex items-center gap-1 font-semibold">
            <FileText className="w-2.5 h-2.5 text-yellow-400" /> CAPTIONS
          </div>
          <div className="flex-1 h-6 rounded-lg bg-slate-900/90 border border-slate-800 relative overflow-hidden flex items-center px-2">
            <div className="h-4 px-2 rounded text-[9px] font-mono flex items-center gap-1 bg-yellow-500/20 border border-yellow-500/30 text-yellow-300 w-full truncate">
              <span className="font-bold">Hormozi Kinetic Pop</span>
              <span>•</span>
              <span className="truncate">{scene.narration_text || "Dialogue Subtitles Active"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Action Inspector Card */}
      {selectedAction && (
        <div className="p-2.5 rounded-lg bg-slate-900/90 border border-cyan-500/30 text-xs space-y-1.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              {selectedAction.action_name}
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {selectedAction.start_time.toFixed(1)}s - {(selectedAction.start_time + selectedAction.duration).toFixed(1)}s
            </span>
          </div>
          <p className="text-slate-300 text-[11px] leading-relaxed">
            {selectedAction.description}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
              Actor: {selectedAction.actor_id}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800/40">
              Type: {selectedAction.action_type}
            </span>
            {selectedAction.attachment_socket && selectedAction.attachment_socket !== "none" && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-950 text-amber-300 border border-amber-800/40">
                Socket: {selectedAction.attachment_socket}
              </span>
            )}
            {selectedAction.target_object_id && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-950 text-purple-300 border border-purple-800/40">
                Object: {selectedAction.target_object_id}
              </span>
            )}
            {selectedAction.trajectory_type && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800/40">
                Trajectory: {selectedAction.trajectory_type}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
