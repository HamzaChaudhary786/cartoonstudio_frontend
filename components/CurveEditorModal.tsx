"use client";

import React, { useState, useRef, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { KeyframePoint, CurveEasingType } from "@/types/studio";
import { evaluateBezierChannelAtTime } from "@/lib/threePostProcessing";
import {
  Activity,
  Plus,
  Trash2,
  RotateCcw,
  X,
  Play,
  Pause,
  Sliders,
  Layers,
  Sparkles,
} from "lucide-react";

// Supported Studio Curve Animation Channels:
// - "camera_fov": Camera focal zoom / field of view
// - "hero_pos_x": Hero lateral staging position X
// - "lighting_intensity": Key light irradiance intensity
// - "audio_ducking": Dynamic dialogue music ducking multiplier
const SUPPORTED_CHANNELS = ["camera_fov", "hero_pos_x", "lighting_intensity", "audio_ducking"] as const;

export const CurveEditorModal: React.FC = () => {
  const {
    isCurveEditorOpen,
    setIsCurveEditorOpen,
    keyframeChannels,
    updateKeyframe,
    addKeyframe,
    deleteKeyframe,
    activeCurveOverrides,
    setCurveOverrideActive,
    scenes,
  } = useStudioStore();

  const [activeChannelId, setActiveChannelId] = useState<string>("camera_fov");
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);
  const [playheadTime, setPlayheadTime] = useState<number>(1.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const totalRuntime = Math.max(
    6.0,
    scenes.reduce((acc, s) => acc + (s.duration_seconds || 3.5), 0)
  );

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCurveEditorOpen) {
        setIsCurveEditorOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCurveEditorOpen, setIsCurveEditorOpen]);

  // Playhead playback loop
  useEffect(() => {
    let animId = 0;
    let lastT = performance.now();
    if (isPlaying) {
      const loop = (now: number) => {
        const dt = (now - lastT) / 1000;
        lastT = now;
        setPlayheadTime((prev) => (prev + dt >= totalRuntime ? 0 : prev + dt));
        animId = requestAnimationFrame(loop);
      };
      animId = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, totalRuntime]);

  if (!isCurveEditorOpen) return null;

  const activeChannel = keyframeChannels[activeChannelId] || Object.values(keyframeChannels)[0];
  const keyframes = activeChannel ? [...activeChannel.keyframes].sort((a, b) => a.time - b.time) : [];
  const selectedKeyframe = keyframes.find((k) => k.id === selectedKeyframeId) || keyframes[0];

  // SVG coordinate transformation
  const svgWidth = 800;
  const svgHeight = 320;
  const padLeft = 60;
  const padRight = 30;
  const padTop = 30;
  const padBottom = 40;

  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const timeToX = (t: number) => padLeft + (Math.max(0, Math.min(t, totalRuntime)) / totalRuntime) * plotW;
  const valToY = (v: number) => {
    const range = activeChannel.maxValue - activeChannel.minValue || 1;
    const norm = (v - activeChannel.minValue) / range;
    return padTop + plotH - THREE_CLAMP(norm, 0, 1) * plotH;
  };

  const xToTime = (x: number) => {
    const norm = (x - padLeft) / plotW;
    return Math.max(0, Math.min(totalRuntime, norm * totalRuntime));
  };

  const yToVal = (y: number) => {
    const norm = (padTop + plotH - y) / plotH;
    const range = activeChannel.maxValue - activeChannel.minValue || 1;
    return activeChannel.minValue + THREE_CLAMP(norm, 0, 1) * range;
  };

  function THREE_CLAMP(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val));
  }

  // Construct SVG cubic Bezier path string
  let curvePathD = "";
  if (keyframes.length > 0) {
    const first = keyframes[0];
    curvePathD = `M ${timeToX(first.time)} ${valToY(first.value)}`;

    for (let i = 0; i < keyframes.length - 1; i++) {
      const p0 = keyframes[i];
      const p1 = keyframes[i + 1];

      const x0 = timeToX(p0.time);
      const y0 = valToY(p0.value);
      const x1 = timeToX(p1.time);
      const y1 = valToY(p1.value);

      const dx = x1 - x0;

      // Handle calculations according to easing type
      let cp1x = x0 + dx * 0.35;
      let cp1y = y0;
      let cp2x = x1 - dx * 0.35;
      let cp2y = y1;

      if (p0.easing === "linear") {
        cp1x = x0 + dx * 0.33;
        cp1y = y0 + (y1 - y0) * 0.33;
        cp2x = x0 + dx * 0.66;
        cp2y = y0 + (y1 - y0) * 0.66;
      } else if (p0.easing === "ease_in") {
        cp1x = x0 + dx * 0.45;
        cp1y = y0;
        cp2x = x1 - dx * 0.15;
        cp2y = y1;
      } else if (p0.easing === "ease_out") {
        cp1x = x0 + dx * 0.15;
        cp1y = y0;
        cp2x = x1 - dx * 0.45;
        cp2y = y1;
      } else if (p0.easing === "ease_in_out") {
        cp1x = x0 + dx * 0.45;
        cp1y = y0;
        cp2x = x1 - dx * 0.45;
        cp2y = y1;
      }

      curvePathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
  }

  // Evaluate current value at playhead using shared runtime Bezier curve solver
  const evaluateCurveAtTime = (tQuery: number): number => {
    return evaluateBezierChannelAtTime(activeChannel, tQuery) ?? 0;
  };

  const currentPlayheadVal = evaluateCurveAtTime(playheadTime);

  const handleAddKeyframeAtPlayhead = () => {
    const newKf: KeyframePoint = {
      id: `kf_${Date.now()}`,
      time: Number(playheadTime.toFixed(2)),
      value: Number(currentPlayheadVal.toFixed(2)),
      easing: "ease_in_out",
    };
    addKeyframe(activeChannel.id, newKf);
    setSelectedKeyframeId(newKf.id);
  };

  const handleSetEasing = (easing: CurveEasingType) => {
    if (selectedKeyframe) {
      updateKeyframe(activeChannel.id, selectedKeyframe.id, { easing });
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Visual Keyframe Curve Editor
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Bézier Graph
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Interactive cubic curve shaping for cinematic zooms, character velocities, and lighting transitions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Channel Selector */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
            <span className="text-xs text-slate-400 font-semibold">Channel:</span>
            <select
              value={activeChannelId}
              onChange={(e) => {
                setActiveChannelId(e.target.value);
                setSelectedKeyframeId(null);
              }}
              className="bg-transparent text-xs text-white font-bold focus:outline-none cursor-pointer"
            >
              {Object.values(keyframeChannels).map((ch) => (
                <option key={ch.id} value={ch.id} className="bg-slate-900 text-white">
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          {/* Add Keyframe */}
          <button
            onClick={() => setCurveOverrideActive(activeChannel.id, !activeCurveOverrides[activeChannel.id])}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
              activeCurveOverrides[activeChannel.id]
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                : "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white"
            }`}
            title="Enable or disable this channel curve inside 3D Theater playback and MP4 export"
          >
            {activeCurveOverrides[activeChannel.id] ? "✓ Active in 3D Theater" : "Activate in 3D Theater"}
          </button>

          <button
            onClick={handleAddKeyframeAtPlayhead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-all cursor-pointer shadow-md shadow-cyan-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Keyframe
          </button>

          {/* Play / Pause Scrubber */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-cyan-400" />}
            {isPlaying ? "Pause" : "Play Scrub"}
          </button>

          {/* Close */}
          <button
            onClick={() => setIsCurveEditorOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── MAIN CURVE CANVAS BODY ── */}
      <div className="flex-1 overflow-hidden p-6 flex flex-col gap-4 max-w-6xl mx-auto w-full">
        {/* Metric Ribbon */}
        <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs font-mono">
          <div className="flex items-center gap-4">
            <span className="text-slate-400">
              Track: <strong className="text-white">{activeChannel.name}</strong>
            </span>
            <span>•</span>
            <span className="text-slate-400">
              Playhead Time: <strong className="text-cyan-400">{playheadTime.toFixed(2)}s</strong> / {totalRuntime.toFixed(1)}s
            </span>
            <span>•</span>
            <span className="text-slate-400">
              Value at Playhead:{" "}
              <strong className="text-amber-300">
                {currentPlayheadVal.toFixed(2)} {activeChannel.unit || ""}
              </strong>
            </span>
          </div>
          <span className="text-slate-500 text-[11px]">Click curve to scrub • Click keyframe node to inspect handles</span>
        </div>

        {/* SVG Curve Graph Viewport */}
        <div className="relative flex-1 rounded-2xl bg-[#090C14] border border-white/[0.08] p-4 flex flex-col justify-between shadow-inner overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full select-none cursor-crosshair"
            onClick={(e) => {
              if (!svgRef.current) return;
              const rect = svgRef.current.getBoundingClientRect();
              const clickX = ((e.clientX - rect.left) / rect.width) * svgWidth;
              const newTime = xToTime(clickX);
              setPlayheadTime(newTime);
            }}
          >
            {/* Grid Background Lines */}
            {[0, 0.25, 0.5, 0.75, 1.0].map((tFrac) => {
              const x = padLeft + tFrac * plotW;
              return (
                <g key={`x_grid_${tFrac}`}>
                  <line x1={x} y1={padTop} x2={x} y2={padTop + plotH} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x={x} y={padTop + plotH + 20} fill="#64748B" fontSize="10" textAnchor="middle" fontFamily="monospace">
                    {(tFrac * totalRuntime).toFixed(1)}s
                  </text>
                </g>
              );
            })}

            {[0, 0.5, 1.0].map((vFrac) => {
              const y = padTop + (1 - vFrac) * plotH;
              const range = activeChannel.maxValue - activeChannel.minValue || 1;
              const val = activeChannel.minValue + vFrac * range;
              return (
                <g key={`y_grid_${vFrac}`}>
                  <line x1={padLeft} y1={y} x2={padLeft + plotW} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x={padLeft - 10} y={y + 3} fill="#64748B" fontSize="10" textAnchor="end" fontFamily="monospace">
                    {val.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Cubic Bezier Continuous Curve Line */}
            {curvePathD && (
              <path
                d={curvePathD}
                fill="none"
                stroke={activeChannel.color || "#06B6D4"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ filter: "drop-shadow(0px 0px 8px rgba(6, 182, 212, 0.4))" }}
              />
            )}

            {/* Keyframe Nodes & Selection Rings */}
            {keyframes.map((kf) => {
              const kfX = timeToX(kf.time);
              const kfY = valToY(kf.value);
              const isSelected = selectedKeyframe?.id === kf.id;

              return (
                <g
                  key={kf.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedKeyframeId(kf.id);
                  }}
                  className="cursor-pointer group"
                >
                  {isSelected && (
                    <circle cx={kfX} cy={kfY} r="10" fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="2 2" className="animate-spin" />
                  )}
                  <circle
                    cx={kfX}
                    cy={kfY}
                    r={isSelected ? "6" : "5"}
                    fill={isSelected ? "#F59E0B" : activeChannel.color || "#06B6D4"}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    className="transition-transform group-hover:scale-125"
                  />
                  <text x={kfX} y={kfY - 12} fill="#CBD5E1" fontSize="9" textAnchor="middle" fontFamily="monospace">
                    {kf.value.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Playhead Vertical Scrub Line */}
            <line
              x1={timeToX(playheadTime)}
              y1={padTop}
              x2={timeToX(playheadTime)}
              y2={padTop + plotH}
              stroke="#FACC15"
              strokeWidth="2"
              strokeDasharray="4 2"
            />
            <polygon
              points={`${timeToX(playheadTime) - 5},${padTop} ${timeToX(playheadTime) + 5},${padTop} ${timeToX(playheadTime)},${padTop + 8}`}
              fill="#FACC15"
            />
          </svg>
        </div>

        {/* ── KEYFRAME PROPERTY INSPECTOR & EASING PRESETS ── */}
        {selectedKeyframe && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-300">Selected Keyframe:</span>
              <span className="font-mono text-cyan-400">ID: {selectedKeyframe.id}</span>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Time (s):</span>
                <input
                  type="number"
                  step="0.1"
                  value={selectedKeyframe.time}
                  onChange={(e) =>
                    updateKeyframe(activeChannel.id, selectedKeyframe.id, {
                      time: Math.max(0, Math.min(totalRuntime, parseFloat(e.target.value) || 0)),
                    })
                  }
                  className="w-16 bg-slate-900 border border-white/[0.1] rounded px-2 py-1 font-mono text-white text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Value ({activeChannel.unit || ""}):</span>
                <input
                  type="number"
                  step="0.5"
                  value={selectedKeyframe.value}
                  onChange={(e) =>
                    updateKeyframe(activeChannel.id, selectedKeyframe.id, {
                      value: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-16 bg-slate-900 border border-white/[0.1] rounded px-2 py-1 font-mono text-white text-xs"
                />
              </div>
            </div>

            {/* Easing Presets */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold">Easing:</span>
              {(["linear", "ease_in", "ease_out", "ease_in_out"] as CurveEasingType[]).map((easing) => (
                <button
                  key={easing}
                  onClick={() => handleSetEasing(easing)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    selectedKeyframe.easing === easing
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-white/[0.04] text-slate-400 hover:text-white"
                  }`}
                >
                  {easing.replace("_", " ")}
                </button>
              ))}

              <button
                onClick={() => deleteKeyframe(activeChannel.id, selectedKeyframe.id)}
                disabled={keyframes.length <= 1}
                className="ml-3 p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 cursor-pointer"
                title="Delete Selected Keyframe"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
