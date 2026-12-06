"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { fetchProviderSettings, saveProviderSettings, testProviderConnection } from "@/lib/api";
import { ProviderSettings, TestProviderResult } from "@/types/studio";
import {
  X,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertCircle,
  Key,
  Cpu,
  Layers,
  Save,
  RefreshCw,
  Sliders,
  ExternalLink,
  ShieldCheck,
  Film,
  Play
} from "lucide-react";

export const StudioSettingsModal: React.FC = () => {
  const isSettingsModalOpen = useStudioStore((s) => s.isSettingsModalOpen);
  const setIsSettingsModalOpen = useStudioStore((s) => s.setIsSettingsModalOpen);

  const watermarkEnabled = useStudioStore((s) => s.watermarkEnabled) ?? true;
  const watermarkChannelName = useStudioStore((s) => s.watermarkChannelName) ?? "Zunivo Studio";
  const watermarkHandle = useStudioStore((s) => s.watermarkHandle) ?? "@TheZunivoStudio";
  const watermarkPosition = useStudioStore((s) => s.watermarkPosition) ?? "top_right";

  const handleSetWatermarkEnabled = (val: boolean) => {
    useStudioStore.setState({ watermarkEnabled: val });
  };
  const handleSetWatermarkChannelName = (val: string) => {
    useStudioStore.setState({ watermarkChannelName: val });
  };
  const handleSetWatermarkHandle = (val: string) => {
    useStudioStore.setState({ watermarkHandle: val });
  };
  const handleSetWatermarkPosition = (val: "top_right" | "top_left") => {
    useStudioStore.setState({ watermarkPosition: val });
  };

  const [settings, setSettings] = useState<ProviderSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states
  const [preferredProvider, setPreferredProvider] = useState<string>("pollinations");
  const [geminiKey, setGeminiKey] = useState<string>("");
  const [cfAccountId, setCfAccountId] = useState<string>("");
  const [cfApiToken, setCfApiToken] = useState<string>("");
  const [leonardoKey, setLeonardoKey] = useState<string>("");
  const [pollinationsKey, setPollinationsKey] = useState<string>("");
  const [videoFps, setVideoFps] = useState<number>(30);
  const [videoQuality, setVideoQuality] = useState<string>("1080p");

  // Testing states per provider
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, TestProviderResult>>({});

  useEffect(() => {
    if (isSettingsModalOpen) {
      loadSettings();
    }
  }, [isSettingsModalOpen]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await fetchProviderSettings();
      setSettings(data);
      setPreferredProvider(data.preferred_provider || "pollinations");
      setVideoFps(data.video_fps || 30);
      setVideoQuality(data.video_quality || "1080p");
      if (data.watermark_channel_name) {
        useStudioStore.setState({
          watermarkChannelName: data.watermark_channel_name,
          watermarkHandle: data.watermark_handle || "@TheZunivoStudio",
          watermarkPosition: (data.watermark_position as "top_right" | "top_left") || "top_right",
          watermarkEnabled: data.watermark_enabled !== false,
        });
      }
    } catch (e) {
      console.error("Failed to load provider settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async (provider: string) => {
    setTestingProvider(provider);
    try {
      const creds: any = {};
      if (provider === "gemini" && geminiKey) creds.api_key = geminiKey;
      if (provider === "cloudflare") {
        if (cfAccountId) creds.account_id = cfAccountId;
        if (cfApiToken) creds.api_token = cfApiToken;
      }
      if (provider === "leonardo" && leonardoKey) creds.api_key = leonardoKey;
      if (provider === "pollinations" && pollinationsKey) creds.api_key = pollinationsKey;

      const res = await testProviderConnection(provider, creds);
      setTestResults((prev) => ({ ...prev, [provider]: res }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          provider,
          success: false,
          latency_ms: 0,
          message: err.message || "Test failed",
        },
      }));
    } finally {
      setTestingProvider(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const payload: any = {
        preferred_provider: preferredProvider,
        video_fps: videoFps,
        video_quality: videoQuality,
        watermark_enabled: watermarkEnabled,
        watermark_channel_name: watermarkChannelName,
        watermark_handle: watermarkHandle,
        watermark_position: watermarkPosition,
      };
      if (geminiKey.trim()) payload.gemini_api_key = geminiKey.trim();
      if (cfAccountId.trim()) payload.cloudflare_account_id = cfAccountId.trim();
      if (cfApiToken.trim()) payload.cloudflare_api_token = cfApiToken.trim();
      if (leonardoKey.trim()) payload.leonardo_api_key = leonardoKey.trim();
      if (pollinationsKey.trim()) payload.pollinations_api_key = pollinationsKey.trim();

      await saveProviderSettings(payload);
      setSaveSuccess(true);
      await loadSettings();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (e: any) {
      alert(`Failed to save settings: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Fullscreen edge-to-edge Escape key dismiss handler
  useEffect(() => {
    if (!isSettingsModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        setIsSettingsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSettingsModalOpen, setIsSettingsModalOpen, saving]);

  if (!isSettingsModalOpen) return null;

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-slate-950 flex flex-col overflow-hidden select-none animate-fadeIn" style={{ top: 0, left: 0, width: "100vw", height: "100vh" }}>
      {/* Top Sticky Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/95 shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Sliders className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
              Studio AI Engine &amp; API Manager
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                PRO CONSOLE
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Configure AI intelligence directors, 3D WebGL render pipeline, branding &amp; video quality
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsSettingsModalOpen(false)}
          className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors"
          title="Close Settings (Esc)"
        >
          <span>Close</span>
          <kbd className="px-1.5 py-0.5 text-[10px] bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono">ESC</kbd>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Fullscreen Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-6 sm:p-10 flex flex-col items-center">
        <div className="relative w-full max-w-6xl space-y-8">
          {/* Background ambient glow */}
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Active AI Story Director & Intelligence Provider Selector */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Story Intelligence &amp; 3D Script Director
            </label>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300">
              100% PURE THREE.JS 3D STAGE
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 text-xs text-cyan-200/90 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              All scene visuals, environments, and character actions are generated as <strong>real-time 3D WebGL meshes</strong> in Three.js. 2D AI image generators are completely deactivated.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Google Gemini */}
            <div
              onClick={() => setPreferredProvider("gemini")}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                preferredProvider === "gemini"
                  ? "bg-indigo-950/40 border-cyan-400 shadow-lg shadow-cyan-500/10"
                  : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    Google Gemini
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                      FREE TIER / AI STUDIO
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Free AI Studio Tier: Deep Story Analysis, Cast Discovery, and structured 3D Action Choreography.
                  </p>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    preferredProvider === "gemini"
                      ? "border-cyan-400 bg-cyan-400"
                      : "border-slate-600"
                  }`}
                >
                  {preferredProvider === "gemini" && (
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                  )}
                </div>
              </div>
            </div>

            {/* Cloudflare Workers AI */}
            <div
              onClick={() => setPreferredProvider("cloudflare")}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                preferredProvider === "cloudflare"
                  ? "bg-indigo-950/40 border-cyan-400 shadow-lg shadow-cyan-500/10"
                  : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    Cloudflare Workers AI
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                      10,000 NEURONS/DAY
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Free Edge GPU LLMs (Llama 3.1 &amp; Mistral 7B) for fast screenplay parsing &amp; 3D scene directing.
                  </p>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    preferredProvider === "cloudflare"
                      ? "border-cyan-400 bg-cyan-400"
                      : "border-slate-600"
                  }`}
                >
                  {preferredProvider === "cloudflare" && (
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* API Credentials Configuration Section */}
        <div className="space-y-4 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-400" />
            API Keys &amp; Credentials
          </h4>

          {/* Cloudflare Workers AI inputs */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-slate-200">Cloudflare Workers AI Credentials</span>
              <button
                type="button"
                onClick={() => handleTest("cloudflare")}
                disabled={testingProvider === "cloudflare"}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
              >
                {testingProvider === "cloudflare" ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                Test Connection
              </button>
            </div>
            {testResults.cloudflare && (
              <div
                className={`text-[11px] p-2 rounded-lg flex items-center gap-1.5 ${
                  testResults.cloudflare.success
                    ? "bg-emerald-950/40 text-emerald-300 border border-emerald-800/50"
                    : "bg-rose-950/40 text-rose-300 border border-rose-800/50"
                }`}
              >
                {testResults.cloudflare.success ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                {testResults.cloudflare.message} ({testResults.cloudflare.latency_ms}ms)
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Account ID</label>
                <input
                  type="text"
                  placeholder={settings?.cloudflare?.account_id_masked || "Paste Cloudflare Account ID"}
                  value={cfAccountId}
                  onChange={(e) => setCfAccountId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">API Token (Workers AI Read/Write)</label>
                <input
                  type="password"
                  placeholder={settings?.cloudflare?.token_masked || "Paste Cloudflare API Token"}
                  value={cfApiToken}
                  onChange={(e) => setCfApiToken(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Google Gemini Key */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-slate-200">Google Gemini API Key</span>
              <button
                type="button"
                onClick={() => handleTest("gemini")}
                disabled={testingProvider === "gemini"}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
              >
                {testingProvider === "gemini" ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                Test Key
              </button>
            </div>
            {testResults.gemini && (
              <div
                className={`text-[11px] p-2.5 rounded-xl flex items-start gap-2 ${
                  testResults.gemini.success
                    ? "bg-emerald-950/40 text-emerald-300 border border-emerald-800/50"
                    : "bg-rose-950/40 text-rose-300 border border-rose-800/50"
                }`}
              >
                {testResults.gemini.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                <div>
                  <p className="font-semibold">{testResults.gemini.message}</p>
                  <p className="text-[10px] opacity-75 mt-0.5">Response Latency: {testResults.gemini.latency_ms}ms</p>
                </div>
              </div>
            )}
            <input
              type="password"
              placeholder={settings?.gemini?.masked_key || "Paste Google AI Studio API Key (AIzaSy...)"}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Free Tier API key powers <span className="text-cyan-300 font-semibold">Story Intelligence, Cast Discovery &amp; 3D Scripts</span>. Visual backgrounds automatically render via dynamic 3D environments or Pollinations AI. Free key available at{" "}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline inline-flex items-center gap-0.5 font-medium">
                aistudio.google.com/apikey <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </p>
          </div>
        </div>

        {/* Video Quality & Smoothness Settings */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Film className="w-4 h-4 text-cyan-400" />
            Cinema Video Output Quality &amp; Smoothness
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Video Resolution</label>
              <select
                value={videoQuality}
                onChange={(e) => setVideoQuality(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="1080p">1080p Full HD (Cinema Master)</option>
                <option value="720p">720p HD (High Speed)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Frame Rate (Smooth Motion)</label>
              <select
                value={videoFps}
                onChange={(e) => setVideoFps(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value={30}>30 FPS (Silky Smooth Motion)</option>
                <option value={60}>60 FPS (Ultra-Fluid Broadcast)</option>
                <option value={24}>24 FPS (Cinematic 35mm)</option>
              </select>
            </div>
          </div>
        </div>

        {/* YouTube Channel Branding & Anti-Theft Watermark */}
        <div className="space-y-4 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose-400" />
              YouTube Channel Branding &amp; Anti-Theft Watermark
            </h4>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-300">
              <span>Watermark Overlay:</span>
              <input
                type="checkbox"
                checked={watermarkEnabled}
                onChange={(e) => handleSetWatermarkEnabled(e.target.checked)}
                className="w-4 h-4 accent-rose-500 rounded cursor-pointer"
              />
              <span className={watermarkEnabled ? "text-emerald-400 font-bold" : "text-slate-500"}>
                {watermarkEnabled ? "Enabled" : "Disabled"}
              </span>
            </label>
          </div>

          <p className="text-[11px] text-slate-400">
            Permanently burns your YouTube channel name and handle into all exported MP4 videos (both 9:16 Shorts/Reels and 16:9 widescreen) to prevent content theft and build your brand.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Channel Name</label>
              <input
                type="text"
                value={watermarkChannelName}
                onChange={(e) => handleSetWatermarkChannelName(e.target.value)}
                placeholder="e.g. Zunivo Studio"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:border-rose-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Channel Handle / Tag</label>
              <input
                type="text"
                value={watermarkHandle}
                onChange={(e) => handleSetWatermarkHandle(e.target.value)}
                placeholder="e.g. @TheZunivoStudio"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-sky-400 font-semibold focus:border-rose-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Badge Position</label>
              <select
                value={watermarkPosition}
                onChange={(e) => handleSetWatermarkPosition(e.target.value as "top_right" | "top_left")}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-semibold focus:border-rose-400 focus:outline-none"
              >
                <option value="top_right">Top Right (Recommended)</option>
                <option value="top_left">Top Left</option>
              </select>
            </div>
          </div>

          {/* Live Watermark Preview */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs text-slate-400">Live Video Badge Preview:</span>
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-sky-400/40 bg-slate-900/90 shadow-md">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow">
                <Play className="w-3 h-3 fill-white text-white ml-0.5" />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="text-[11px] font-black text-white tracking-wide">
                  {watermarkChannelName || "Zunivo Studio"}
                </span>
                <span className="text-[9px] font-bold text-sky-400">
                  {watermarkHandle || "@TheZunivoStudio"}
                </span>
              </div>
            </div>
            <span className="text-[11px] text-slate-500">Position: {watermarkPosition === "top_right" ? "Top Right corner" : "Top Left corner"}</span>
          </div>
        </div>
      </div>
    </div>

    {/* Sticky Bottom Action Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/90 shrink-0">
        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Keys stored securely in local studio environment (.env)
        </div>

        <div className="flex items-center gap-3">
          {saveSuccess && (
            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved!
            </span>
          )}
          <button
            onClick={() => setIsSettingsModalOpen(false)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-indigo-400 hover:opacity-90 shadow-lg shadow-cyan-500/20 transition flex items-center gap-1.5"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save &amp; Apply
          </button>
        </div>
      </div>
    </div>
  );
};
