"use client";

import React, { useEffect, useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { CameraChoreography, Scene } from "@/types/studio";
import {
  Camera,
  Sliders,
  Eye,
  Film,
  Aperture,
  Maximize2,
  Check,
  X,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Compass,
  ArrowRight
} from "lucide-react";

interface LensPreset {
  mm: number;
  label: string;
  desc: string;
}

const LENS_PRESETS: LensPreset[] = [
  { mm: 18, label: "18mm Ultra-Wide", desc: "Epic vista & environmental scope" },
  { mm: 24, label: "24mm Establishing", desc: "Classic cinematic establishing shot" },
  { mm: 35, label: "35mm Cinematic", desc: "Industry standard narrative drama" },
  { mm: 50, label: "50mm Human Eye", desc: "Natural human eye perspective" },
  { mm: 85, label: "85mm Portrait", desc: "Flattering face framing with soft bokeh" },
  { mm: 135, label: "135mm Telephoto", desc: "Compressed depth & intense close-up" },
];

const APERTURES = ["f/1.2", "f/1.8", "f/2.8", "f/4.0", "f/5.6", "f/11"];

export const CameraStudio: React.FC = () => {
  const {
    isCameraStudioOpen,
    setIsCameraStudioOpen,
    cameraStudioSceneIndex,
    setCameraStudioSceneIndex,
    scenes,
    updateScene,
    setIsTheaterOpen,
  } = useStudioStore();

  const currentScene: Scene | undefined = scenes[cameraStudioSceneIndex];

  // Camera settings state
  const [focalLength, setFocalLength] = useState<number>(35);
  const [aperture, setAperture] = useState<string>("f/2.8");
  const [focusDistance, setFocusDistance] = useState<number>(4.0);
  const [autoFocusTarget, setAutoFocusTarget] = useState<"speaker" | "center" | "manual">("speaker");
  const [dutchTilt, setDutchTilt] = useState<number>(0);
  const [handheldShake, setHandheldShake] = useState<boolean>(false);
  const [shotType, setShotType] = useState<CameraChoreography["shot_type"]>("medium_tracking");
  const [movement, setMovement] = useState<CameraChoreography["movement"] | "dolly_zoom">("dolly_follow");
  const [appliedToast, setAppliedToast] = useState<string>("");

  // Sync state when active scene changes
  useEffect(() => {
    if (currentScene && currentScene.camera_choreography) {
      const cc = currentScene.camera_choreography;
      setFocalLength(cc.focal_length_mm || 35);
      setAperture(cc.aperture || "f/2.8");
      setFocusDistance(cc.focus_distance || 4.0);
      setAutoFocusTarget(cc.auto_focus_target || "speaker");
      setDutchTilt(cc.dutch_tilt_deg || 0);
      setHandheldShake(Boolean(cc.handheld_shake));
      setShotType(cc.shot_type || "medium_tracking");
      setMovement(cc.movement || "dolly_follow");
    } else {
      setFocalLength(35);
      setAperture("f/2.8");
      setFocusDistance(4.0);
      setAutoFocusTarget("speaker");
      setDutchTilt(0);
      setHandheldShake(false);
      setShotType("medium_tracking");
      setMovement("dolly_follow");
    }
  }, [cameraStudioSceneIndex, currentScene]);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCameraStudioOpen) {
        setIsCameraStudioOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCameraStudioOpen, setIsCameraStudioOpen]);

  if (!isCameraStudioOpen || scenes.length === 0) return null;

  // Calculate equivalent Three.js vertical FOV for 35mm film sensor (sensor height ~ 24mm)
  const calculatedFov = Math.round(2 * Math.atan(14 / focalLength) * (180 / Math.PI));

  const buildCameraChoreography = (): CameraChoreography => {
    const existing = currentScene?.camera_choreography;
    return {
      shot_type: shotType,
      movement: movement,
      target_actor_id: existing?.target_actor_id || "hero",
      start_pos: existing?.start_pos || [0.0, 1.6, 5.0],
      end_pos: existing?.end_pos || [0.0, 1.8, 4.2],
      look_at_pos: existing?.look_at_pos || [0.0, 1.2, 0.0],
      fov: calculatedFov,
      focal_length_mm: focalLength,
      aperture: aperture,
      focus_distance: focusDistance,
      auto_focus_target: autoFocusTarget,
      dutch_tilt_deg: dutchTilt,
      handheld_shake: handheldShake,
    };
  };

  const handleApplyCurrent = () => {
    const cc = buildCameraChoreography();
    updateScene(cameraStudioSceneIndex, {
      camera_choreography: cc,
      camera_movement: (movement as any) || currentScene?.camera_movement || "zoom_in",
    });
    setAppliedToast(`Saved to Scene ${cameraStudioSceneIndex + 1}!`);
    setTimeout(() => setAppliedToast(""), 2500);
  };

  const handleApplyAll = () => {
    const cc = buildCameraChoreography();
    scenes.forEach((sc, idx) => {
      updateScene(idx, {
        camera_choreography: { ...cc },
        camera_movement: (movement as any) || sc.camera_movement || "zoom_in",
      });
    });
    setAppliedToast("Applied optical settings to all scenes!");
    setTimeout(() => setAppliedToast(""), 2500);
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Optical Camera & Lens Studio
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Cinematic Rig
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Configure prime lenses, depth-of-field bokeh, dutch tilts, and speaker auto-focus tracking.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {appliedToast && (
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 animate-in fade-in">
              <Check className="w-4 h-4" /> {appliedToast}
            </span>
          )}

          <button
            onClick={() => {
              handleApplyCurrent();
              setIsCameraStudioOpen(false);
              setIsTheaterOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-xs font-semibold text-white transition-all shadow-md shadow-cyan-500/20 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Preview in 3D Theater
          </button>

          <button
            onClick={() => setIsCameraStudioOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── SCENE SELECTION STRIP ── */}
      <div className="px-6 py-2.5 bg-[#0B0E17]/60 border-b border-white/[0.06] flex items-center gap-2 overflow-x-auto">
        <span className="text-xs font-semibold text-slate-400 shrink-0 mr-1">Target Scene:</span>
        {scenes.map((s, idx) => (
          <button
            key={idx}
            onClick={() => setCameraStudioSceneIndex(idx)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              cameraStudioSceneIndex === idx
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]"
            }`}
          >
            Scene {idx + 1}
          </button>
        ))}
      </div>

      {/* ── MAIN WORKSPACE BODY ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── COLUMN 1: PRIME LENS & OPTICS ── */}
        <div className="space-y-6 bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <Aperture className="w-4 h-4" /> Optical Prime Lenses
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              {focalLength}mm (FOV ~{calculatedFov}°)
            </span>
          </div>

          {/* Focal Length Presets */}
          <div className="grid grid-cols-2 gap-2">
            {LENS_PRESETS.map((lens) => (
              <button
                key={lens.mm}
                onClick={() => setFocalLength(lens.mm)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  focalLength === lens.mm
                    ? "bg-cyan-500/20 border-cyan-500/50 text-white"
                    : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06] text-slate-300"
                }`}
              >
                <div className="text-xs font-bold">{lens.label}</div>
                <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{lens.desc}</div>
              </button>
            ))}
          </div>

          {/* Focal Length Continuous Slider */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Focal Length Slider</span>
              <span className="font-mono text-cyan-400 font-bold">{focalLength} mm</span>
            </div>
            <input
              type="range"
              min={14}
              max={200}
              step={1}
              value={focalLength}
              onChange={(e) => setFocalLength(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
              <span>14mm (Ultra)</span>
              <span>50mm (Natural)</span>
              <span>200mm (Tele)</span>
            </div>
          </div>

          {/* Aperture F-Stop */}
          <div className="pt-2 border-t border-white/[0.06]">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-400">Aperture (Depth of Field)</span>
              <span className="font-mono text-indigo-300 font-bold">{aperture}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {APERTURES.map((ap) => (
                <button
                  key={ap}
                  onClick={() => setAperture(ap)}
                  className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    aperture === ap
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]"
                  }`}
                >
                  {ap}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── COLUMN 2: FOCUS TRACKING & CAMERA ANGLES ── */}
        <div className="space-y-6 bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
              <Eye className="w-4 h-4" /> Auto-Focus & Framing
            </h3>
            <span className="text-[11px] font-mono text-slate-400 uppercase">
              {autoFocusTarget}
            </span>
          </div>

          {/* Auto-Focus Mode */}
          <div>
            <label className="block text-xs text-slate-400 mb-2">Focus Target Selection</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "speaker", label: "Speaker", desc: "Track Active Voice" },
                { id: "center", label: "Center", desc: "Stage Centroid" },
                { id: "manual", label: "Manual", desc: "Fixed Plane" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setAutoFocusTarget(m.id as any)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    autoFocusTarget === m.id
                      ? "bg-indigo-600/30 border-indigo-500 text-white"
                      : "bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[9px] text-slate-500">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Manual Focus Distance Slider */}
          {autoFocusTarget === "manual" && (
            <div className="animate-in fade-in">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Focal Plane Distance</span>
                <span className="font-mono text-indigo-400 font-bold">{focusDistance.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={15.0}
                step={0.1}
                value={focusDistance}
                onChange={(e) => setFocusDistance(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
          )}

          {/* Camera Shot Framing Presets */}
          <div className="pt-2 border-t border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-2">Cinematic Angle Presets</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "medium_tracking", label: "Medium Two-Shot", desc: "Dialogue & Action" },
                { id: "close_up", label: "Hero Close-Up", desc: "Emotion & Dialogue" },
                { id: "low_angle", label: "Low Worm's Eye", desc: "Heroic & Empowering" },
                { id: "high_angle", label: "High Bird's Eye", desc: "Vulnerable Overview" },
                { id: "over_shoulder", label: "Over Shoulder (OTS)", desc: "Conversational Cut" },
                { id: "establishing_wide", label: "Establishing Vista", desc: "Atmosphere & World" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setShotType(s.id as any)}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    shotType === s.id
                      ? "bg-purple-600/30 border-purple-500 text-white"
                      : "bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="text-xs font-bold">{s.label}</div>
                  <div className="text-[10px] text-slate-500">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── COLUMN 3: CAMERA RIG DYNAMICS & ACTIONS ── */}
        <div className="space-y-6 bg-[#0E1118]/80 border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
                <Compass className="w-4 h-4" /> Rig Dynamics & Tilt
              </h3>
            </div>

            {/* Dutch Tilt Angle */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Dutch Angle Tilt</span>
                <span className="font-mono text-purple-400 font-bold">{dutchTilt}°</span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={1}
                value={dutchTilt}
                onChange={(e) => setDutchTilt(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>-25° (Left)</span>
                <button
                  onClick={() => setDutchTilt(0)}
                  className="text-cyan-400 hover:underline"
                >
                  0° (Level)
                </button>
                <span>+25° (Right)</span>
              </div>
            </div>

            {/* Handheld Organic Shake Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <div>
                <div className="text-xs font-bold text-white">Handheld Camera Shake</div>
                <div className="text-[10px] text-slate-400">Subtle organic Perlin noise camera sway</div>
              </div>
              <button
                onClick={() => setHandheldShake(!handheldShake)}
                className={`w-10 h-6 rounded-full transition-all relative cursor-pointer ${
                  handheldShake ? "bg-cyan-500" : "bg-slate-700"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                    handheldShake ? "left-5" : "left-1"
                  }`}
                />
              </button>
            </div>

            {/* Camera Motion Trajectory */}
            <div>
              <label className="block text-xs text-slate-400 mb-2">Motion Trajectory</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "dolly_follow", label: "Dolly Follow" },
                  { id: "orbit", label: "Orbit Hero" },
                  { id: "crane_down", label: "Crane Down" },
                  { id: "crane_up", label: "Crane Up" },
                  { id: "pan_tilt", label: "Pan & Tilt" },
                  { id: "dolly_zoom", label: "Dolly Zoom" },
                  { id: "static", label: "Static Tripod" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMovement(m.id as any)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                      movement === m.id
                        ? "bg-purple-600 text-white"
                        : "bg-white/[0.04] text-slate-400 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-4 border-t border-white/[0.06]">
            <button
              onClick={handleApplyCurrent}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Save to Scene {cameraStudioSceneIndex + 1}
            </button>
            <button
              onClick={handleApplyAll}
              className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Apply to All Scenes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
