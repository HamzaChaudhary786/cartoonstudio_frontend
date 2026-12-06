"use client";

import React, { useRef, useState } from "react";
import {
  Scene,
  CameraMovementType,
  CharacterActionType,
  EnvironmentType,
  InteractionModeType,
  TimeOfDayType,
  WeatherType,
} from "@/types/studio";
import { useStudioStore } from "@/store/useStudioStore";
import { getAssetUrl } from "@/lib/api";
import { ThreeCharacterCanvas } from "@/components/ThreeCharacterCanvas";
import { TimelineEditor } from "@/components/TimelineEditor";
import { resolveSceneCharacters } from "@/lib/sceneCast";
import { resolveVisualDirectives } from "@/lib/threeCartoonEngine";
import {
  RefreshCw,
  Camera,
  Play,
  Square,
  Trash2,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Clock,
  Users,
  Sun,
  CloudSnow,
  MessageSquare,
  Box,
  Plus,
  Copy,
  Lock,
  Unlock,
} from "lucide-react";

interface SceneCardProps {
  scene: Scene;
  index: number;
  totalScenes: number;
  isLiveActive?: boolean;
  onSelectLive?: () => void;
}

export const SceneCard: React.FC<SceneCardProps> = ({
  scene,
  index,
  totalScenes,
  isLiveActive = false,
  onSelectLive,
}) => {
  const {
    updateScene,
    deleteScene,
    duplicateScene,
    toggleLockScene,
    reorderScenes,
    regenerateImage,
    regenerateAudio,
    regeneratingImageIndex,
    regeneratingAudioIndex,
    aspectRatio,
    activeCharacter,
    companionCharacter,
    characters,
    storyCast,
    voices,
    voiceId,
    companionVoiceId,
    narratorVoiceId,
    sceneLocks,
    claimSceneLock,
    releaseSceneLock,
    collabClient,
  } = useStudioStore();

  const currentLock = sceneLocks ? sceneLocks[index] : undefined;
  const isLockedByOther = Boolean(currentLock && currentLock.user_id !== collabClient?.userId);
  const isLockedByMe = Boolean(currentLock && currentLock.user_id === collabClient?.userId);

  const handleInteractionFocus = () => {
    if (!isLockedByOther && collabClient) {
      claimSceneLock(index);
    }
  };

  const allAvailableCharacters =
    storyCast && storyCast.length > 0
      ? Array.from(new Map([...storyCast, ...characters].map((c) => [c.id, c])).values())
      : characters;

  const { primaryChar, companionChar, hasCompanion } = resolveSceneCharacters(
    scene,
    activeCharacter,
    companionCharacter,
    allAvailableCharacters
  );

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<"hero" | "companion" | "narrator" | "none">("none");
  const [viewLive3D, setViewLive3D] = useState(true);
  const audioElemRef = useRef<HTMLAudioElement | null>(null);
  const cancelledPlayRef = useRef<boolean>(false);

  const isImgRegen = regeneratingImageIndex === index;
  const isAudRegen = regeneratingAudioIndex === index;

  const stopAudio = () => {
    cancelledPlayRef.current = true;
    if (audioElemRef.current) {
      audioElemRef.current.pause();
      audioElemRef.current = null;
    }
    setActiveSpeaker("none");
    setIsPlayingAudio(false);
  };

  const handlePlayAudio = async () => {
    if (isPlayingAudio) {
      stopAudio();
      return;
    }

    const lines = scene.dialogue_lines && scene.dialogue_lines.length > 0 ? scene.dialogue_lines : null;
    if (lines && lines.some((l) => l.audio_url)) {
      cancelledPlayRef.current = false;
      setIsPlayingAudio(true);
      for (const line of lines) {
        if (cancelledPlayRef.current) break;
        const spkLow = (line.speaker || "").toLowerCase();
        const isNarr =
          spkLow === "narrator" ||
          spkLow.includes("narrator") ||
          spkLow.includes("storyteller") ||
          line.speaker_id === "narrator" ||
          (!line.lip_sync_target_id && !line.character_id);
        setActiveSpeaker(
          isNarr
            ? "narrator"
            : line.speaker === "companion"
              ? "companion"
              : "hero"
        );
        if (line.audio_url) {
          await new Promise<void>((resolve) => {
            const audio = new Audio(getAssetUrl(line.audio_url));
            audioElemRef.current = audio;
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            audio.play().catch(() => resolve());
          });
        }
      }
      setActiveSpeaker("none");
      setIsPlayingAudio(false);
      return;
    }

    if (!scene.audio_url) {
      await regenerateAudio(index);
      return;
    }

    const audio = new Audio(getAssetUrl(scene.audio_url));
    audioElemRef.current = audio;
    const hasCharacterDialogue = Boolean(
      lines && lines.some((l) => l.speaker !== "narrator" && (l.lip_sync_target_id || l.character_id))
    );
    setActiveSpeaker(hasCharacterDialogue ? "hero" : "narrator");
    setIsPlayingAudio(true);
    audio.play();
    audio.onended = () => {
      setActiveSpeaker("none");
      setIsPlayingAudio(false);
    };
    audio.onerror = () => {
      setActiveSpeaker("none");
      setIsPlayingAudio(false);
    };
  };

  return (
    <div
      onFocusCapture={handleInteractionFocus}
      onClickCapture={handleInteractionFocus}
      className={`relative rounded-2xl bg-slate-900/70 border p-5 transition-all shadow-xl space-y-4 ${
        isLockedByOther
          ? "border-amber-500/40 opacity-95"
          : isLockedByMe
            ? "border-emerald-500/40"
            : "border-slate-800/90 hover:border-slate-700/80"
      }`}
    >
      {/* Top Bar: Scene Index & Reorder Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 text-slate-950 font-black text-xs flex items-center justify-center shadow-md">
            {index + 1}
          </span>
          <span className="text-sm font-bold text-white">Scene #{index + 1}</span>
          <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
            <Clock className="w-3 h-3 text-cyan-400" /> ~{scene.duration_seconds}s
          </span>
          {/* Real-time Multi-User Collaboration Lock Pill */}
          {currentLock && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1.5 transition-all ${
                isLockedByOther
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
                  : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
              }`}
              title={
                isLockedByOther
                  ? `Locked by ${currentLock.user_name}${currentLock.role ? ` (${currentLock.role})` : ""} - editing disabled`
                  : "Locked by you - edits extend lock timeout"
              }
            >
              <span
                className="w-2 h-2 rounded-full inline-block shrink-0 shadow"
                style={{ backgroundColor: currentLock.avatar_color }}
              />
              <span>{isLockedByOther ? `Locked by ${currentLock.user_name}` : "Editing (Locked by you)"}</span>
              {isLockedByMe && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    releaseSceneLock(index);
                  }}
                  className="ml-1 text-[9px] underline opacity-80 hover:opacity-100 cursor-pointer"
                  title="Release edit lock"
                >
                  Release
                </button>
              )}
            </span>
          )}
          {scene.is_locked && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Locked
            </span>
          )}
          {hasCompanion && companionChar && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
              <Users className="w-3 h-3" /> With {companionChar.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => toggleLockScene(index)}
            disabled={isLockedByOther}
            className={`p-1 rounded-lg transition-colors ${
              scene.is_locked
                ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            } disabled:opacity-40 disabled:cursor-not-allowed`}
            title={scene.is_locked ? "Unlock Scene" : "Lock Scene against AI Regeneration"}
          >
            {scene.is_locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button
            onClick={() => duplicateScene(index)}
            disabled={isLockedByOther}
            className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Duplicate Scene"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => index > 0 && reorderScenes(index, index - 1)}
            disabled={index === 0 || isLockedByOther}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
            title="Move Up"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => index < totalScenes - 1 && reorderScenes(index, index + 1)}
            disabled={index === totalScenes - 1 || isLockedByOther}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
            title="Move Down"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => deleteScene(index)}
            disabled={isLockedByOther}
            className="p-1 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Remove Scene"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collaborator Lock Warning Banner */}
      {isLockedByOther && currentLock && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 animate-in fade-in">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full animate-ping inline-block"
              style={{ backgroundColor: currentLock.avatar_color }}
            />
            <span className="font-semibold">
              {currentLock.user_name}{currentLock.role ? ` (${currentLock.role})` : ""} is currently editing this scene.
            </span>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-amber-300">
            Read-Only
          </span>
        </div>
      )}

      {/* Scene Actor Casting Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
          <Users className="w-3.5 h-3.5 text-cyan-400" /> Staged Actors:
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Primary Actor */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-500/30 shadow-sm">
            <span className="text-[10px] font-black uppercase text-cyan-400">Actor 1</span>
            <select
              value={primaryChar?.id || scene.character_id || activeCharacter?.id || ""}
              onChange={(e) => updateScene(index, { character_id: e.target.value })}
              className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer"
            >
              {allAvailableCharacters.map((c, cIdx) => (
                <option key={`${c.id}_${cIdx}`} value={c.id} className="bg-slate-900 text-white">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Co-Star / Guest Actor */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-purple-500/30 shadow-sm">
            <span className="text-[10px] font-black uppercase text-purple-300">Actor 2</span>
            <select
              value={
                scene.companion_character_id === "none" || scene.interaction === "solo"
                  ? "none"
                  : companionChar?.id || scene.companion_character_id || (companionCharacter?.id ?? "none")
              }
              onChange={(e) => {
                const val = e.target.value;
                if (val === "none") {
                  updateScene(index, {
                    companion_character_id: "none",
                    interaction: "solo",
                  });
                } else {
                  updateScene(index, {
                    companion_character_id: val,
                    interaction: scene.interaction === "solo" ? "walk_and_talk" : scene.interaction,
                  });
                }
              }}
              className="bg-transparent text-xs text-purple-200 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="none" className="bg-slate-900 text-slate-400">🚫 Solo (No Co-Star)</option>
              {allAvailableCharacters.map((c, cIdx) => (
                <option key={`${c.id}_${cIdx}`} value={c.id} className="bg-slate-900 text-white">
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid: Visual Preview (Left) & Director Controls (Right) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Live 3D Scene Preview or Rendered Still */}
        <div className="md:col-span-5 space-y-2.5">
          <div
            className={`relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center ${
              aspectRatio === "16:9" ? "aspect-video" : "aspect-[9/16] max-h-96 mx-auto"
            }`}
          >
            {viewLive3D && isLiveActive && (primaryChar || activeCharacter) ? (
              <div className="w-full h-full">
                <ThreeCharacterCanvas
                  character={primaryChar || activeCharacter || {}}
                  companionCharacter={hasCompanion ? companionChar : null}
                  action={scene.action || "walk"}
                  companionAction={scene.companion_action || scene.action || "walk"}
                  interaction={scene.interaction || (hasCompanion ? "walk_and_talk" : "solo")}
                  environment={scene.environment || "sunny_park"}
                  timeOfDay={scene.time_of_day || "morning"}
                  weather={scene.weather || "sparkles"}
                  sceneProp={scene.scene_prop}
                  beatTag={scene.beat_tag}
                  heightClass="h-full"
                  showControls={false}
                  isTalking={isPlayingAudio && activeSpeaker !== "narrator" && activeSpeaker !== "none"}
                  activeSpeaker={activeSpeaker}
                  visualDesc={scene.visual_prompt || scene.visual_cue || ""}
                  targetObjects={scene.target_objects}
                />
              </div>
            ) : scene.image_url ? (
              <img
                src={getAssetUrl(scene.image_url)}
                alt={scene.visual_cue || `Scene ${index + 1}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950/50 to-slate-950 p-5 text-center gap-3">
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  <span>{(scene.beat_tag || scene.environment || "Scenic Environment").replace(/_/g, " ")}</span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2 max-w-xs">
                  {scene.visual_cue || scene.narration_text || scene.visual_prompt}
                </p>
              </div>
            )}

            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-slate-950/85 backdrop-blur-md text-[10px] font-bold text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              PURE 3D STAGE
            </span>

            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md text-[10px] font-semibold text-amber-300 border border-slate-700/70">
              {scene.camera_movement.replace("_", " ").toUpperCase()}
            </span>

            <button
              onClick={handlePlayAudio}
              disabled={isAudRegen}
              className="absolute bottom-2 left-2 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md text-[11px] font-bold text-white border border-slate-700/80 hover:bg-cyan-500 hover:text-slate-950 transition-all shadow-md"
              title="Play scene voice with lip-sync"
            >
              {isPlayingAudio ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              {isPlayingAudio ? `Stop (${activeSpeaker})` : "Talk"}
            </button>
          </div>

          {/* 3D Scenario, Actions, Props & Background Controls */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 font-semibold block">What Hero Does</span>
              <select
                value={scene.action || "walk"}
                onChange={(e) => updateScene(index, { action: e.target.value as CharacterActionType })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                <option value="walk">Walk in Scene</option>
                <option value="talk">Talk &amp; Gesture</option>
                <option value="sit_bench">Sit on Park Bench</option>
                <option value="sleep_bed">Sleep on Bed</option>
                <option value="play_slide">Play on Park Slide</option>
                <option value="hold_hands">Hold Hands</option>
                <option value="open_box">Open Golden Box</option>
                <option value="bridge_cross">Cross Floating Bridge</option>
                <option value="hold_lantern">Hold Lantern</option>
                <option value="touch_flower">Touch Moon Flower</option>
                <option value="balcony_gaze">Balcony Stargaze</option>
                <option value="ride_horse">Ride / Hero Stride</option>
                <option value="run">Run / Dash</option>
                <option value="jump">Jump &amp; Bounce</option>
                <option value="wave">Wave Hello</option>
                <option value="explore">Explore Curiously</option>
                <option value="celebrate">Celebrate / Dance</option>
                <option value="fly">Fly / Hover</option>
              </select>
            </div>

            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 font-semibold block">Scene Biome / Environment</span>
              <select
                value={scene.environment || "sunny_park"}
                onChange={(e) => updateScene(index, { environment: e.target.value as EnvironmentType })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                <option value="peaceful_village">🏡 Peaceful Village &amp; Cottage</option>
                <option value="ancient_forest">🌳 Ancient Tree &amp; Glowing Runes</option>
                <option value="foggy_canyon_bridge">🌉 Dark Foggy Bridge &amp; Canyon</option>
                <option value="floating_castle">🏰 Floating Cloud Citadel</option>
                <option value="crystal_cave">💎 Glowing Crystal Cavern</option>
                <option value="mountain_vista">🌄 Mountain Peak Vista</option>
                <option value="sunny_park">🌳 Sunny Park</option>
                <option value="royal_garden">🌸 Royal Glowing Garden</option>
                <option value="enchanted_forest">🌲 Enchanted Forest</option>
                <option value="bedroom_cozy">🛏️ Cozy Bedroom (3D Bed)</option>
                <option value="playground_park">🎠 Kids Playground (Slide)</option>
                <option value="temple_bridge">⛩️ Magic River Bridge</option>
                <option value="castle_balcony">🌕 Castle Moonlight Balcony</option>
                <option value="lantern_festival">🏮 Floating Lantern Festival</option>
                <option value="magical_castle">🏰 Magical Castle</option>
                <option value="sky_islands">☁️ Sky Islands</option>
                <option value="cyber_space">🚀 Cyber Space</option>
                <option value="underwater_kingdom">🌊 Underwater Kingdom</option>
                <option value="snowy_wonderland">❄️ Snowy Wonderland</option>
              </select>
            </div>

            {companionCharacter && (
              <>
                <div className="p-2 rounded-lg bg-slate-950/60 border border-purple-500/30 text-xs space-y-1">
                  <span className="text-[10px] text-purple-300 font-semibold block">How Both Interact</span>
                  <select
                    value={scene.interaction || "walk_and_talk"}
                    onChange={(e) => updateScene(index, { interaction: e.target.value as InteractionModeType })}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-purple-400 font-semibold"
                  >
                    <option value="walk_and_talk">Horizontal Walk &amp; Talk</option>
                    <option value="face_to_face">Face-to-Face Talk</option>
                    <option value="sit_bench">Sit Together on Bench</option>
                    <option value="sleep_bed">Sleep Together on Bed</option>
                    <option value="play_slide">Play on Rainbow Slide</option>
                    <option value="hold_hands">Hold Hands Together</option>
                    <option value="chase_play">Chase &amp; Play</option>
                    <option value="explore_duo">Explore Together</option>
                    <option value="magic_rescue">Magic Teamwork</option>
                    <option value="celebrate_together">Celebrate Together</option>
                    <option value="solo">Solo Hero Only</option>
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-slate-950/60 border border-purple-500/30 text-xs space-y-1">
                  <span className="text-[10px] text-purple-300 font-semibold block">What 2nd Character Does</span>
                  <select
                    value={scene.companion_action || "walk"}
                    onChange={(e) => updateScene(index, { companion_action: e.target.value as CharacterActionType })}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-purple-400 font-semibold"
                  >
                    <option value="walk">Walk Alongside</option>
                    <option value="talk">Talk &amp; Nod</option>
                    <option value="sit_bench">Sit on Park Bench</option>
                    <option value="sleep_bed">Sleep on Bed</option>
                    <option value="play_slide">Play on Park Slide</option>
                    <option value="hold_hands">Hold Hands</option>
                    <option value="open_box">Open Golden Box</option>
                    <option value="bridge_cross">Cross Floating Bridge</option>
                    <option value="hold_lantern">Hold Lantern</option>
                    <option value="wave">Wave Hello</option>
                    <option value="jump">Jump &amp; Hop</option>
                    <option value="run">Run / Chase</option>
                    <option value="explore">Explore</option>
                    <option value="celebrate">Celebrate / Dance</option>
                    <option value="fly">Fly / Hover</option>
                  </select>
                </div>
              </>
            )}

            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-400" /> Time of Day
              </span>
              <select
                value={scene.time_of_day || "morning"}
                onChange={(e) => updateScene(index, { time_of_day: e.target.value as TimeOfDayType })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none font-semibold"
              >
                <option value="morning">Bright Morning</option>
                <option value="sunset">Golden Sunset</option>
                <option value="night">Starry Night</option>
              </select>
            </div>

            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <CloudSnow className="w-3 h-3 text-cyan-300" /> Sky &amp; Effects
              </span>
              <select
                value={scene.weather || "sparkles"}
                onChange={(e) => updateScene(index, { weather: e.target.value as WeatherType })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none font-semibold"
              >
                <option value="sparkles">Magic Sparkles</option>
                <option value="butterflies">Glowing Butterflies</option>
                <option value="lanterns">Floating Golden Lanterns</option>
                <option value="snow">Falling Snow</option>
                <option value="bubbles">Ocean Bubbles</option>
                <option value="confetti">Party Confetti</option>
                <option value="clear">Clear Sky</option>
              </select>
            </div>

            <div className="col-span-2 p-2 rounded-lg bg-slate-950/60 border border-emerald-500/25 text-xs flex items-center justify-between gap-3">
              <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5 shrink-0">
                <Box className="w-3.5 h-3.5 text-emerald-400" /> 3D Object in Scene:
              </span>
              <select
                value={scene.scene_prop || ""}
                onChange={(e) => updateScene(index, { scene_prop: e.target.value || undefined })}
                className="flex-1 bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-400 font-semibold"
              >
                <option value="">Auto (Matched to Scene)</option>
                <option value="bed">Cozy 3D Bed (for Sleeping)</option>
                <option value="bench">Wooden Park Bench (for Sitting)</option>
                <option value="slide">Rainbow Playground Slide</option>
                <option value="golden_box">Golden Box + Floating Crystal</option>
                <option value="magic_tree">Glowing Ancient Magic Tree</option>
                <option value="bridge">Floating Magic River Bridge</option>
                <option value="moon_flowers">Glowing Moon Flowers</option>
                <option value="balcony">Castle Balcony Railing</option>
                <option value="lantern">Golden Floating Lantern</option>
                <option value="none">Open Path (No Center Prop)</option>
              </select>
            </div>
          </div>

          {/* Camera Motion, Shot Framing & Character Emotion Controls */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                <Camera className="w-3 h-3 text-cyan-400" /> Camera Motion
              </span>
              <select
                value={scene.camera_movement}
                onChange={(e) => updateScene(index, { camera_movement: e.target.value as CameraMovementType })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                <option value="zoom_in">Zoom In</option>
                <option value="zoom_out">Zoom Out</option>
                <option value="pan_left">Pan Left</option>
                <option value="pan_right">Pan Right</option>
                <option value="push_in">Push In</option>
                <option value="static">Subtle Drift</option>
              </select>
            </div>

            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 font-semibold block">Shot Framing</span>
              <select
                value={scene.camera_shot || "auto"}
                onChange={(e) => updateScene(index, { camera_shot: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                <option value="auto">Auto Director</option>
                <option value="wide">Wide Establishing</option>
                <option value="medium">Medium Two-Shot</option>
                <option value="closeup">Hero Close-Up</option>
                <option value="over_shoulder">Over-Shoulder Duo</option>
                <option value="low_angle">Low-Angle Epic</option>
              </select>
            </div>

            <div className="col-span-2 p-2 rounded-lg bg-slate-950/60 border border-amber-500/20 text-xs flex items-center justify-between gap-3">
              <span className="text-[11px] text-amber-300 font-semibold shrink-0">
                Character Emotion:
              </span>
              <select
                value={scene.character_emotion || ""}
                onChange={(e) => updateScene(index, { character_emotion: e.target.value || undefined })}
                className="flex-1 bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-400 font-semibold"
              >
                <option value="">Default ({activeCharacter?.expression || "happy"})</option>
                <option value="happy">Happy &amp; Warm</option>
                <option value="excited">Excited / Radiant</option>
                <option value="laughing">Laughing Joyfully</option>
                <option value="curious">Curious &amp; Wonder</option>
                <option value="brave">Brave &amp; Determined</option>
                <option value="surprised">Surprised / Amazed</option>
                <option value="cool">Cool / Smolder</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Multi-Speaker Dialogue Lines & Visual Prompt Inspector */}
        <div className="md:col-span-7 space-y-3.5">
          {scene.dialogue_lines && scene.dialogue_lines.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                  Dialogue &amp; Voice Turns ({scene.dialogue_lines.length})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextSpeaker: "hero" | "companion" | "narrator" =
                        scene.dialogue_lines!.length % 2 === 1 && companionCharacter
                          ? "companion"
                          : "hero";
                      const newLine = {
                        speaker: nextSpeaker,
                        speaker_name:
                          nextSpeaker === "companion"
                            ? companionCharacter?.name || "Co-Star"
                            : activeCharacter?.name || "Hero",
                        text: "...",
                        voice_id: nextSpeaker === "companion" ? companionVoiceId : voiceId,
                        emotion: "cheerful",
                        duration_seconds: 2.5,
                      };
                      const updatedLines = [...scene.dialogue_lines!, newLine];
                      updateScene(index, {
                        dialogue_lines: updatedLines,
                        narration_text: updatedLines.map((x) => `${x.speaker_name}: ${x.text}`).join(" "),
                      });
                    }}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 font-semibold transition-colors"
                  >
                    <Plus className="w-3 h-3 text-emerald-400" /> Add Line
                  </button>
                  <button
                    type="button"
                    onClick={() => regenerateAudio(index)}
                    disabled={isAudRegen}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] text-cyan-300 font-semibold transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isAudRegen ? "animate-spin" : ""}`} />
                    {isAudRegen ? "Synthesizing..." : "Re-synth All Voices"}
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {scene.dialogue_lines.map((line, li) => (
                  <div
                    key={li}
                    className={`p-2.5 rounded-xl border space-y-1.5 ${
                      line.speaker === "companion"
                        ? "bg-purple-950/20 border-purple-500/30"
                        : line.speaker === "narrator"
                          ? "bg-amber-950/20 border-amber-500/30"
                          : "bg-cyan-950/20 border-cyan-500/30"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <select
                          value={line.speaker}
                          onChange={(e) => {
                            const role = e.target.value as "hero" | "companion" | "narrator";
                            const updatedLines = [...scene.dialogue_lines!];
                            updatedLines[li] = {
                              ...updatedLines[li],
                              speaker: role,
                              speaker_name:
                                role === "companion"
                                  ? companionChar?.name || companionCharacter?.name || "Co-Star"
                                  : role === "narrator"
                                    ? "Narrator"
                                    : primaryChar?.name || activeCharacter?.name || "Hero",
                              voice_id:
                                role === "companion"
                                  ? companionChar?.voice_id || companionVoiceId
                                  : role === "narrator"
                                    ? narratorVoiceId
                                    : primaryChar?.voice_id || voiceId,
                              audio_url: undefined,
                            };
                            updateScene(index, {
                              dialogue_lines: updatedLines,
                              narration_text: updatedLines.map((x) => `${x.speaker_name}: ${x.text}`).join(" "),
                            });
                          }}
                          className={`bg-slate-900 border border-slate-700/80 rounded px-1.5 py-0.5 font-black uppercase text-[10px] focus:outline-none ${
                            line.speaker === "companion"
                              ? "text-purple-300"
                              : line.speaker === "narrator"
                                ? "text-amber-300"
                                : "text-cyan-300"
                          }`}
                        >
                          <option value="hero">{primaryChar?.name || activeCharacter?.name || "Hero"}</option>
                          {(companionChar || companionCharacter) && (
                            <option value="companion">{(companionChar || companionCharacter)!.name}</option>
                          )}
                          <option value="narrator">{line.speaker === "narrator" && line.speaker_name ? line.speaker_name : "Narrator"}</option>
                        </select>

                        <span className="text-[10px] text-slate-400">({line.emotion})</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={
                            line.voice_id ||
                            (line.speaker === "companion"
                              ? companionVoiceId
                              : line.speaker === "narrator"
                                ? narratorVoiceId
                                : voiceId)
                          }
                          onChange={(e) => {
                            const updatedLines = [...scene.dialogue_lines!];
                            updatedLines[li] = {
                              ...updatedLines[li],
                              voice_id: e.target.value,
                              audio_url: undefined,
                            };
                            updateScene(index, { dialogue_lines: updatedLines });
                          }}
                          className="bg-slate-900 border border-slate-700/80 rounded px-1.5 py-0.5 text-[10px] text-slate-200 max-w-[165px] focus:outline-none"
                          title="Voice Actor (English / Urdu)"
                        >
                          {voices.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} ({v.locale})
                            </option>
                          ))}
                        </select>
                        <span className="text-slate-500 font-mono text-[10px]">~{line.duration_seconds}s</span>
                        {scene.dialogue_lines!.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const updatedLines = scene.dialogue_lines!.filter((_, idx2) => idx2 !== li);
                              updateScene(index, {
                                dialogue_lines: updatedLines,
                                narration_text: updatedLines.map((x) => `${x.speaker_name}: ${x.text}`).join(" "),
                              });
                            }}
                            className="p-0.5 text-slate-500 hover:text-red-400 transition-colors"
                            title="Delete dialogue line"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={line.text}
                      onChange={(e) => {
                        const updatedLines = [...scene.dialogue_lines!];
                        updatedLines[li] = {
                          ...updatedLines[li],
                          text: e.target.value,
                          audio_url: undefined,
                        };
                        updateScene(index, {
                          dialogue_lines: updatedLines,
                          narration_text: updatedLines.map((x) => `${x.speaker_name}: ${x.text}`).join(" "),
                        });
                      }}
                      className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Spoken Dialogue & Narration
                </label>
                <button
                  onClick={handlePlayAudio}
                  disabled={isAudRegen}
                  className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold transition-colors disabled:opacity-50"
                >
                  {isAudRegen ? (
                    <span className="flex items-center gap-1 text-slate-400">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Synthesizing...
                    </span>
                  ) : isPlayingAudio ? (
                    <span className="flex items-center gap-1 text-amber-400">
                      <Square className="w-3 h-3 fill-current" /> Stop Audio
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" /> {scene.audio_url ? "Play Voice" : "Synthesize Voice"}
                    </span>
                  )}
                </button>
              </div>
              <textarea
                rows={2}
                value={scene.narration_text}
                onChange={(e) => updateScene(index, { narration_text: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none font-medium leading-relaxed"
              />
            </div>
          )}

          {/* Visual Prompt Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Visual Description (What Happens in This Scene)
            </label>
            <textarea
              rows={3}
              value={scene.visual_prompt}
              onChange={(e) => {
                const nextVis = e.target.value;
                const directives = resolveVisualDirectives(nextVis, {
                  interaction: scene.interaction,
                });
                updateScene(index, {
                  visual_prompt: nextVis,
                  visual_cue: nextVis,
                  environment: directives.environment as EnvironmentType,
                  time_of_day: directives.timeOfDay as TimeOfDayType,
                  weather: directives.weather as WeatherType,
                  action: directives.heroAction as CharacterActionType,
                  companion_action: directives.companionAction as CharacterActionType,
                  scene_prop: directives.sceneProp,
                  target_objects: directives.targetObjects,
                });
              }}
              className="w-full bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500 resize-none font-mono"
            />
          </div>

          {/* Multi-Track Physical Micro-Actions & Camera Timeline */}
          {scene.micro_actions && scene.micro_actions.length > 0 && (
            <TimelineEditor
              scene={scene}
              sceneIndex={index}
              totalDuration={scene.duration_seconds || 5}
            />
          )}
        </div>
      </div>
    </div>
  );
};
