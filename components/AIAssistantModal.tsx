"use client";

import React, { useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  Sparkles,
  X,
  Send,
  Wand2,
  Undo2,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Camera,
  CloudRain,
  Volume2,
  Flame,
  ArrowRight
} from "lucide-react";
import { AIDirectActionResponse, Scene } from "@/types/studio";

const PROMPT_PRESETS = [
  {
    label: "Golden Hour Sunset",
    prompt: "Change all scenes to sunset golden hour lighting with warm tint and sunset skybox",
    icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
  },
  {
    label: "50mm Cinematic Lens",
    prompt: "Switch all cameras to 50mm cinematic prime lens with shallow depth of field",
    icon: <Camera className="w-3.5 h-3.5 text-cyan-400" />,
  },
  {
    label: "Handheld Action Shake",
    prompt: "Add handheld camera shake to dynamic scenes for dramatic energy",
    icon: <Sparkles className="w-3.5 h-3.5 text-pink-400" />,
  },
  {
    label: "Rain & Thunderstorm",
    prompt: "Add rain weather and stormy atmosphere with dark ambient fog",
    icon: <CloudRain className="w-3.5 h-3.5 text-blue-400" />,
  },
  {
    label: "Audio Normalization",
    prompt: "Normalize all dialogue volumes to 1.0 and enable smooth background music ducking",
    icon: <Volume2 className="w-3.5 h-3.5 text-emerald-400" />,
  },
];

export const AIAssistantModal: React.FC = () => {
  const {
    isAiAssistantOpen,
    setIsAiAssistantOpen,
    scenes,
    executeAiDirective,
  } = useStudioStore();

  const [promptInput, setPromptInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResponse, setLastResponse] = useState<AIDirectActionResponse | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<Scene[] | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isAiAssistantOpen) return null;

  const handleExecute = async (promptToRun?: string) => {
    const text = (promptToRun || promptInput).trim();
    if (!text) return;

    setIsProcessing(true);
    setStatusMessage(null);
    setErrorMessage(null);

    // Save undo snapshot of current scenes
    setUndoSnapshot(JSON.parse(JSON.stringify(scenes)));

    try {
      const res = await executeAiDirective(text);
      setLastResponse(res);
      setStatusMessage(`Successfully executed: ${res.summary}`);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to execute AI directive");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    useStudioStore.setState({ scenes: undoSnapshot });
    setUndoSnapshot(null);
    setLastResponse(null);
    setStatusMessage("Reverted scenes to previous state.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#0D1017] border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-gradient-to-r from-purple-900/30 via-indigo-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                AI Production Co-Director
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Direct Action Engine
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Direct scene lighting, cameras, weather, audio, and staging in natural language
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAiAssistantOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Directive Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
              Director Command / Script Directive:
            </label>
            <div className="relative">
              <textarea
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    handleExecute();
                  }
                }}
                placeholder="e.g., 'Make all scenes look like a sunset with golden hour lighting and warm camera tint', or 'Switch cameras to 50mm prime with subtle handheld shake'..."
                rows={3}
                className="w-full px-4 py-3 bg-slate-900/90 border border-white/[0.1] rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
              />
              <button
                onClick={() => handleExecute()}
                disabled={isProcessing || !promptInput.trim()}
                className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer shadow-md shadow-indigo-600/30"
              >
                {isProcessing ? (
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Executing...
                  </span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Apply Directive
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Press <kbd className="px-1 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">Ctrl+Enter</kbd> to apply</span>
              <span>Affects {scenes.length} scene{scenes.length !== 1 ? "s" : ""}</span>
            </p>
          </div>

          {/* Preset Quick Chips */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Lightbulb className="w-3 h-3 text-amber-400" />
              1-Click Industry Directives:
            </span>
            <div className="flex flex-wrap gap-2">
              {PROMPT_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPromptInput(preset.prompt);
                    handleExecute(preset.prompt);
                  }}
                  disabled={isProcessing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700/80 border border-white/[0.06] hover:border-indigo-400/50 transition-all cursor-pointer disabled:opacity-40"
                >
                  {preset.icon}
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Feedback & Result Card */}
          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-200">
                <p className="font-semibold">{statusMessage}</p>
                {lastResponse && (
                  <div className="mt-2 space-y-1 text-[11px] text-slate-300">
                    <p className="font-medium text-emerald-300">Changes Applied:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                      {lastResponse.changes_applied.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] bg-slate-900/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {undoSnapshot && (
              <button
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-white/[0.08] transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5 text-amber-400" />
                Undo Last Action
              </button>
            )}
          </div>
          <button
            onClick={() => setIsAiAssistantOpen(false)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};