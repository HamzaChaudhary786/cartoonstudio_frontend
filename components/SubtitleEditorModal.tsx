"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { exportProjectSubtitles } from "@/lib/api";
import { isRTL, setLocale } from "@/lib/i18n";
import {
  FileText,
  Download,
  Languages,
  Type,
  Eye,
  Check,
  X,
  Clock,
  Sparkles,
  AlignLeft,
  AlignRight,
} from "lucide-react";

export default function SubtitleEditorModal() {
  const {
    isSubtitleModalOpen,
    setIsSubtitleModalOpen,
    projectId,
    projectTitle,
    scenes,
    currentLocale,
    setCurrentLocale,
  } = useStudioStore() as any;

  const [selectedLanguage, setSelectedLanguage] = useState<"en" | "ur">("en");
  const [fontFamily, setFontFamily] = useState<string>("sans");
  const [fontSize, setFontSize] = useState<string>("text-base");
  const [textColor, setTextColor] = useState<string>("#ffffff");
  const [bgColor, setBgColor] = useState<string>("rgba(0, 0, 0, 0.75)");
  const [downloading, setDownloading] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  const activePid = projectId || "default_project";

  useEffect(() => {
    if (currentLocale) {
      setSelectedLanguage(currentLocale);
    }
  }, [currentLocale]);

  const handleLanguageChange = (lang: "en" | "ur") => {
    setSelectedLanguage(lang);
    if (typeof setCurrentLocale === "function") {
      setCurrentLocale(lang);
    }
    setLocale(lang);
  };

  const handleExport = async (format: "srt" | "vtt") => {
    setDownloading(true);
    try {
      const resp = await exportProjectSubtitles(activePid, format, selectedLanguage);
      const blob = new Blob([resp.content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activePid}_subtitles_${selectedLanguage}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setNotification(`Exported ${resp.track_count} tracks as .${format}`);
      setTimeout(() => setNotification(null), 3000);
    } catch (err: any) {
      setNotification(`Export failed: ${err.message}`);
      setTimeout(() => setNotification(null), 3500);
    } finally {
      setDownloading(false);
    }
  };

  if (!isSubtitleModalOpen) return null;

  const rtlActive = selectedLanguage === "ur";

  // Sample preview text
  const previewText = rtlActive
    ? "لیو: صبح بخیر دنیا! آج کا دن ایک نیا ایڈونچر ہوگا!"
    : "Leo: Good morning, world! Today is going to be an adventure!";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex flex-col h-[88vh] w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Subtitle &amp; Closed Captions Studio
                <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-semibold text-cyan-300">
                  Module 41
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Customizable typography, multilingual tracks (EN/UR), and SubRip (.srt) / WebVTT (.vtt) export
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsSubtitleModalOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div className="bg-cyan-600/30 border-b border-cyan-500/50 px-6 py-2 text-xs text-cyan-200 flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Column: Subtitle Track Cues */}
          <div className="flex flex-1 flex-col border-r border-slate-800 p-6 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                Scene Dialogue &amp; Narration Cues
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {scenes ? scenes.length : 0} Scenes
              </span>
            </div>

            <div className="space-y-3">
              {scenes && scenes.length > 0 ? (
                scenes.map((scene: any, sIdx: number) => {
                  const dialogues = scene.dialogue_lines || [];
                  return (
                    <div
                      key={sIdx}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 text-xs"
                    >
                      <div className="flex justify-between items-center text-slate-400 border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-slate-200">Scene {scene.scene_index || sIdx + 1}</span>
                        <span className="font-mono text-[11px] text-cyan-400">
                          {scene.duration_seconds || 5.0}s duration
                        </span>
                      </div>

                      {dialogues.length > 0 ? (
                        dialogues.map((d: any, dIdx: number) => (
                          <div key={dIdx} className="space-y-1 pt-1">
                            <span className="font-semibold text-cyan-300">{d.speaker || "Speaker"}:</span>
                            <p className="text-slate-200 bg-slate-900/60 p-2 rounded border border-slate-800 font-sans">
                              {d.text}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-slate-300 italic bg-slate-900/40 p-2 rounded">
                          {scene.narration_text || scene.visual_prompt || "No narration text"}
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 text-xs text-slate-500">
                  No scenes found in active project.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Typography & Export Options */}
          <div className="flex w-96 flex-col p-6 bg-slate-950/40 space-y-5 overflow-y-auto">
            {/* Language Selection */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-cyan-400" /> Subtitle Language
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleLanguageChange("en")}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    selectedLanguage === "en"
                      ? "bg-cyan-600/30 border-cyan-500 text-cyan-200"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  English (LTR)
                </button>
                <button
                  onClick={() => handleLanguageChange("ur")}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    selectedLanguage === "ur"
                      ? "bg-cyan-600/30 border-cyan-500 text-cyan-200"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  اردو (Urdu RTL)
                </button>
              </div>
            </div>

            {/* Typography Controls */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Type className="h-4 w-4 text-purple-400" /> Subtitle Typography
              </span>

              <div className="space-y-1 text-xs">
                <label className="text-slate-400">Font Family</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="sans">Clean Modern Sans-Serif</option>
                  <option value="serif">Classic Editorial Serif</option>
                  <option value="mono">Technical Monospace</option>
                  <option value="nastaliq">Nastaliq Urdu Calligraphy</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-slate-400">Font Size</label>
                  <select
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="text-xs">Compact (12px)</option>
                    <option value="text-sm">Standard (14px)</option>
                    <option value="text-base">Large (16px)</option>
                    <option value="text-lg">Cinematic (18px)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400">Text Color</label>
                  <select
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="#ffffff">White (#FFF)</option>
                    <option value="#facc15">Bright Yellow (#FACC15)</option>
                    <option value="#38bdf8">Sky Blue (#38BDF8)</option>
                    <option value="#4ade80">Light Green (#4ADE80)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Live Visual Preview */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-emerald-400" /> In-Viewport Preview
              </span>
              <div className="relative h-28 w-full rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-black p-3 flex items-end justify-center overflow-hidden">
                <div
                  dir={rtlActive ? "rtl" : "ltr"}
                  style={{
                    color: textColor,
                    backgroundColor: bgColor,
                    fontFamily: fontFamily === "nastaliq" ? "var(--font-nastaliq), serif" : undefined,
                  }}
                  className={`rounded-md px-3 py-1 font-semibold shadow-lg text-center ${fontSize}`}
                >
                  {previewText}
                </div>
              </div>
            </div>

            {/* Multi-Track Export Actions */}
            <div className="space-y-2 pt-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                Export Broadcast Captions
              </span>
              <div className="space-y-2">
                <button
                  onClick={() => handleExport("srt")}
                  disabled={downloading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 py-2.5 font-bold text-white shadow-lg hover:from-cyan-500 hover:to-blue-500 transition-all cursor-pointer text-xs"
                >
                  <Download className="h-4 w-4" />
                  Download SubRip (.srt)
                </button>
                <button
                  onClick={() => handleExport("vtt")}
                  disabled={downloading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-2.5 font-bold text-slate-200 hover:bg-slate-700 transition-all cursor-pointer text-xs"
                >
                  <Download className="h-4 w-4 text-cyan-400" />
                  Download WebVTT (.vtt)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
