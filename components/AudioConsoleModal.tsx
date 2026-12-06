"use client";

import React, { useEffect, useState, useRef } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { foleyAudioEngine } from "@/lib/threeFoleyAudio";
import { audioMasteringEngine, DEFAULT_MASTERING_CONFIG } from "@/lib/audioMasteringEngine";
import { AudioMasteringConfig } from "@/types/studio";
import {
  Volume2,
  VolumeX,
  Sliders,
  Music,
  Mic,
  Activity,
  Layers,
  Sparkles,
  RotateCcw,
  X,
  Gauge,
  Radio,
  SlidersHorizontal,
  Check,
} from "lucide-react";

interface ChannelConfig {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
}

const CHANNELS: ChannelConfig[] = [
  { id: "dialogue", name: "Dialogue", icon: <Mic className="w-4 h-4 text-cyan-400" />, color: "text-cyan-400" },
  { id: "narration", name: "Voiceover", icon: <Radio className="w-4 h-4 text-indigo-400" />, color: "text-indigo-400" },
  { id: "bgm", name: "Music (BGM)", icon: <Music className="w-4 h-4 text-purple-400" />, color: "text-purple-400" },
  { id: "foley", name: "Footsteps", icon: <Activity className="w-4 h-4 text-amber-400" />, color: "text-amber-400" },
  { id: "ambience", name: "Ambience", icon: <Layers className="w-4 h-4 text-emerald-400" />, color: "text-emerald-400" },
  { id: "sfx", name: "Impact SFX", icon: <Sparkles className="w-4 h-4 text-pink-400" />, color: "text-pink-400" },
  { id: "master", name: "Master Bus", icon: <Gauge className="w-4 h-4 text-yellow-400" />, color: "text-yellow-400" },
];

export const AudioConsoleModal: React.FC = () => {
  const {
    isAudioConsoleOpen,
    setIsAudioConsoleOpen,
    audioChannelGains: volumes,
    audioChannelMutes: mutes,
    setAudioChannelGain,
    toggleAudioChannelMute,
  } = useStudioStore();

  const [duckingDepth, setDuckingDepth] = useState<number>(12); // -12dB default
  const [duckingActive, setDuckingActive] = useState<boolean>(false);
  const [activeConsoleTab, setActiveConsoleTab] = useState<"mixer" | "mastering">("mixer");
  const [masteringConfig, setMasteringConfig] = useState<AudioMasteringConfig>(DEFAULT_MASTERING_CONFIG);
  const [lufsStatus, setLufsStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    audioMasteringEngine.applyConfig(masteringConfig);
  }, [masteringConfig]);

  // Waveform render loop
  useEffect(() => {
    if (!isAudioConsoleOpen || activeConsoleTab !== "mastering") return;
    let animId: number;
    const renderWave = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const data = audioMasteringEngine.getWaveformData();
          ctx.fillStyle = "#0A0D14";
          ctx.fillRect(0, 0, w, h);

          ctx.lineWidth = 2;
          ctx.strokeStyle = "#06B6D4";
          ctx.beginPath();

          const sliceWidth = (w * 1.0) / data.length;
          let x = 0;

          for (let i = 0; i < data.length; i++) {
            const v = data[i] / 128.0;
            const y = (v * h) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceWidth;
          }

          ctx.lineTo(w, h / 2);
          ctx.stroke();
        }
      }
      animId = requestAnimationFrame(renderWave);
    };
    renderWave();
    return () => cancelAnimationFrame(animId);
  }, [isAudioConsoleOpen, activeConsoleTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAudioConsoleOpen) {
        setIsAudioConsoleOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAudioConsoleOpen, setIsAudioConsoleOpen]);

  if (!isAudioConsoleOpen) return null;

  const handleVolumeChange = (id: string, val: number) => {
    setAudioChannelGain(id, val);
    foleyAudioEngine.setChannelVolume(id, val);
  };

  const handleToggleMute = (id: string) => {
    const nextMuted = !mutes[id];
    toggleAudioChannelMute(id);
    foleyAudioEngine.setChannelMute(id, nextMuted);
  };

  const handleTestDuck = () => {
    setDuckingActive(true);
    foleyAudioEngine.duckBgm(true, 150, 300);
    setTimeout(() => {
      foleyAudioEngine.duckBgm(false, 150, 400);
      setDuckingActive(false);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              7-Channel Broadcast Audio Console
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Web Audio DSP
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Multi-channel mixing console, dialogue ducking automation, and procedural audio synthesis.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Console View Mode Tabs */}
          <div className="flex rounded-lg bg-white/[0.05] p-1 border border-white/10">
            <button
              onClick={() => setActiveConsoleTab("mixer")}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                activeConsoleTab === "mixer"
                  ? "bg-purple-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              7-Channel Mixer
            </button>
            <button
              onClick={() => setActiveConsoleTab("mastering")}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                activeConsoleTab === "mastering"
                  ? "bg-purple-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Mastering &amp; LUFS
            </button>
          </div>

          <button
            onClick={() => setIsAudioConsoleOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── AUTO DUCKING CONTROL BAR ── */}
      <div className="px-6 py-3 bg-[#0B0E17]/60 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-cyan-400" /> Auto-Ducking Processor
          </span>
          <span className="text-xs text-slate-400">
            Attenuates BGM automatically during character dialogue
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Depth:</span>
            <span className="text-xs font-mono font-bold text-cyan-400">-{duckingDepth} dB</span>
            <input
              type="range"
              min={6}
              max={24}
              step={3}
              value={duckingDepth}
              onChange={(e) => setDuckingDepth(Number(e.target.value))}
              className="accent-cyan-500 cursor-pointer w-24"
            />
          </div>
        </div>

        <button
          onClick={handleTestDuck}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            duckingActive
              ? "bg-amber-600 text-white shadow-md shadow-amber-600/30"
              : "bg-white/[0.05] hover:bg-white/[0.1] text-slate-300"
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          {duckingActive ? "Ducking Active (-12dB)" : "Test Ducking"}
        </button>
      </div>

      {/* ── 7-CHANNEL MIXER STRIPS ── */}
      {activeConsoleTab === "mixer" ? (
        <div className="flex-1 overflow-x-auto p-6 flex items-stretch justify-center gap-4 max-w-7xl mx-auto w-full">
          {CHANNELS.map((ch) => {
            const isMaster = ch.id === "master";
            const vol = volumes[ch.id] || 0.8;
            const isMuted = mutes[ch.id];
            const dbDisplay = vol > 0 ? (20 * Math.log10(vol)).toFixed(1) : "-inf";

            return (
              <div
                key={ch.id}
                className={`w-36 flex flex-col justify-between p-4 rounded-2xl border transition-all ${
                  isMaster
                    ? "bg-indigo-950/40 border-indigo-500/40 shadow-xl shadow-indigo-500/10"
                    : "bg-[#0E1118]/80 border-white/[0.08]"
                }`}
              >
                {/* Channel Header */}
                <div className="text-center pb-2 border-b border-white/[0.06]">
                  <div className="flex items-center justify-center mb-1">{ch.icon}</div>
                  <div className={`text-xs font-bold ${ch.color}`}>{ch.name}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    {dbDisplay} dB
                  </div>
                </div>

                {/* Fader & Simulated VU Meter */}
                <div className="flex items-center justify-center gap-3 py-4 flex-1">
                  {/* Simulated VU Meter Bar */}
                  <div className="w-2.5 h-48 bg-black/60 rounded-full p-0.5 flex flex-col justify-end overflow-hidden border border-white/[0.06]">
                    <div
                      className={`w-full rounded-full transition-all duration-75 ${
                        isMuted ? "bg-slate-700" : vol > 0.9 ? "bg-rose-500" : vol > 0.6 ? "bg-yellow-400" : "bg-emerald-500"
                      }`}
                      style={{ height: isMuted ? "0%" : `${Math.min(100, vol * 100)}%` }}
                    />
                  </div>

                  {/* Vertical Range Slider */}
                  <input
                    type="range"
                    min={0.0}
                    max={1.5}
                    step={0.02}
                    value={vol}
                    onChange={(e) => handleVolumeChange(ch.id, Number(e.target.value))}
                    style={{ writingMode: "vertical-lr", direction: "rtl" }}
                    className="h-48 w-4 accent-indigo-500 cursor-pointer"
                  />
                </div>

                {/* Mute & Solo Controls */}
                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-center gap-1.5">
                  <button
                    onClick={() => handleToggleMute(ch.id)}
                    className={`flex-1 py-1 rounded text-[11px] font-bold font-mono transition-all cursor-pointer ${
                      isMuted
                        ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                        : "bg-white/[0.04] text-slate-400 hover:text-white"
                    }`}
                    title="Mute Channel"
                  >
                    MUTE
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── MODULE 29: MASTERING & LUFS SUITE ── */
        <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
          {/* Waveform & LUFS Telemetry */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-2xl bg-[#0E1118]/90 border border-white/[0.08] p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <Activity className="w-4 h-4" /> Realtime DSP Master Waveform
                </span>
                <span className="text-xs text-slate-400 font-mono">Stereo Bus 44.1 kHz</span>
              </div>
              <canvas ref={canvasRef} width={640} height={140} className="w-full h-36 rounded-xl border border-white/10" />
            </div>

            {/* Loudness Norm */}
            <div className="rounded-2xl bg-[#0E1118]/90 border border-white/[0.08] p-5 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2 pb-3 mb-3 border-b border-white/[0.06]">
                  <Gauge className="w-4 h-4" /> ITU-R BS.1770 / EBU R128
                </span>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Target Standard:</span>
                    <span className="font-mono text-cyan-400 font-bold">{masteringConfig.target_lufs} LUFS</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Ceiling Limit:</span>
                    <span className="font-mono text-pink-400 font-bold">{masteringConfig.limiter_ceiling_db} dBTP</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Stereo Width:</span>
                    <span className="font-mono text-purple-400 font-bold">{(masteringConfig.stereo_width * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-4">
                {lufsStatus && (
                  <div className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 p-2 text-xs text-emerald-300 text-center">
                    {lufsStatus}
                  </div>
                )}
                <button
                  onClick={() => {
                    setMasteringConfig({ ...masteringConfig, target_lufs: -14.0 });
                    setLufsStatus("Normalized to -14.0 LUFS (YouTube / Streaming)");
                    setTimeout(() => setLufsStatus(null), 3000);
                  }}
                  className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition-all shadow-md shadow-cyan-600/20"
                >
                  Normalize to -14 LUFS (YouTube)
                </button>
                <button
                  onClick={() => {
                    setMasteringConfig({ ...masteringConfig, target_lufs: -24.0 });
                    setLufsStatus("Normalized to -24.0 LUFS (Broadcast EBU R128)");
                    setTimeout(() => setLufsStatus(null), 3000);
                  }}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200 transition-all"
                >
                  Normalize to -24 LUFS (Broadcast)
                </button>
              </div>
            </div>
          </div>

          {/* 5-Band Parametric EQ */}
          <div className="rounded-2xl bg-[#0E1118]/90 border border-white/[0.08] p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2 pb-3 mb-4 border-b border-white/[0.06]">
              <SlidersHorizontal className="w-4 h-4" /> 5-Band Master Parametric Equalizer
            </span>
            <div className="grid grid-cols-5 gap-4">
              {masteringConfig.eq_bands.map((band, idx) => (
                <div key={idx} className="flex flex-col items-center bg-[#07090E]/60 border border-white/5 rounded-xl p-3 space-y-2">
                  <span className="text-[11px] font-bold text-slate-300">
                    {band.frequency >= 1000 ? `${(band.frequency / 1000).toFixed(1)} kHz` : `${band.frequency} Hz`}
                  </span>
                  <span className="text-[10px] text-slate-500 capitalize">{band.band_type.replace("_", " ")}</span>
                  <input
                    type="range"
                    min={-12.0}
                    max={12.0}
                    step={0.5}
                    value={band.gain_db}
                    onChange={(e) => {
                      const updated = [...masteringConfig.eq_bands];
                      updated[idx].gain_db = parseFloat(e.target.value);
                      setMasteringConfig({ ...masteringConfig, eq_bands: updated });
                    }}
                    style={{ writingMode: "vertical-lr", direction: "rtl" }}
                    className="h-32 w-3 accent-purple-500 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-purple-300 font-bold">
                    {band.gain_db > 0 ? `+${band.gain_db.toFixed(1)}` : band.gain_db.toFixed(1)} dB
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
