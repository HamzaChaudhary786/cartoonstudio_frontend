"use client";

import React, { useEffect, useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  Wrench,
  RefreshCw,
  X,
  Sparkles,
  Layers,
  Volume2,
  Camera,
  Film
} from "lucide-react";
import { QAIssue, QAValidateResponse } from "@/types/studio";

export const ValidationCenterModal: React.FC = () => {
  const {
    isValidationCenterOpen,
    setIsValidationCenterOpen,
    qaValidationReport,
    runQaValidation,
    runQaRepair,
    scenes,
  } = useStudioStore();

  const [isLoading, setIsLoading] = useState(false);
  const [isRepairing, setIsRepairing] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [repairFeedback, setRepairFeedback] = useState<string[] | null>(null);

  // Auto-scan on modal open if no report yet
  useEffect(() => {
    if (isValidationCenterOpen && !qaValidationReport && !isLoading) {
      handleScan();
    }
  }, [isValidationCenterOpen]);

  if (!isValidationCenterOpen) return null;

  const handleScan = async () => {
    setIsLoading(true);
    setRepairFeedback(null);
    try {
      await runQaValidation();
    } catch (err) {
      console.error("QA validation failed", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAutoRepair = async () => {
    setIsRepairing(true);
    try {
      const res = await runQaRepair();
      setRepairFeedback(res.repairs_applied || []);
    } catch (err) {
      console.error("QA auto-repair failed", err);
    } finally {
      setIsRepairing(false);
    }
  };

  const report: QAValidateResponse = qaValidationReport || {
    overall_score: 100,
    passed: true,
    issues: [],
    category_scores: { story: 100, spatial: 100, audio: 100, camera: 100 },
  };

  const filteredIssues = report.issues.filter((issue) => {
    if (filterSeverity === "all") return true;
    return issue.severity === filterSeverity;
  });

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-emerald-400";
    if (score >= 70) return "text-amber-400";
    return "text-rose-400";
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return "bg-emerald-500/20 border-emerald-500/40";
    if (score >= 70) return "bg-amber-500/20 border-amber-500/40";
    return "bg-rose-500/20 border-rose-500/40";
  };

  const criticalCount = report.issues.filter((i) => i.severity === "high").length;
  const warningCount = report.issues.filter((i) => i.severity === "medium").length;
  const infoCount = report.issues.filter((i) => i.severity === "info").length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-[#0D1017] border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-gradient-to-r from-emerald-950/40 via-teal-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Production QA &amp; Validation Center
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Pre-Render Diagnostic
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Automated multi-layer audit for story continuity, camera coverage, audio mixing &amp; 3D staging
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsValidationCenterOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Health Score Overview Grid */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {/* Overall Score */}
            <div className={`md:col-span-2 p-4 rounded-xl border flex flex-col items-center justify-center text-center ${getScoreBg(report.overall_score)}`}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Studio Health Index
              </span>
              <div className="flex items-baseline gap-1 my-1">
                <span className={`text-4xl font-black ${getScoreColor(report.overall_score)}`}>
                  {report.overall_score}%
                </span>
              </div>
              <span className="text-xs text-slate-300 font-medium">
                {report.overall_score >= 90
                  ? "✓ Production Ready"
                  : report.overall_score >= 70
                  ? "⚠ Minor Issues Detected"
                  : "✕ Needs Directorial Review"}
              </span>
            </div>

            {/* Category Scores */}
            <div className="md:col-span-3 grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs text-slate-300 font-medium">Story Flow</span>
                </div>
                <span className="text-xs font-bold text-slate-200">
                  {report.category_scores.story ?? 100}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs text-slate-300 font-medium">Spatial Staging</span>
                </div>
                <span className="text-xs font-bold text-slate-200">
                  {report.category_scores.spatial ?? 100}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-slate-300 font-medium">Audio Levels</span>
                </div>
                <span className="text-xs font-bold text-slate-200">
                  {report.category_scores.audio ?? 100}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-purple-400" />
                  <span className="text-xs text-slate-300 font-medium">Camera Optics</span>
                </div>
                <span className="text-xs font-bold text-slate-200">
                  {report.category_scores.camera ?? 100}%
                </span>
              </div>
            </div>
          </div>

          {/* Quick Repair Feedback Notification */}
          {repairFeedback && repairFeedback.length > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-200 space-y-1">
                <p className="font-semibold">Auto-Repair Complete! Applied {repairFeedback.length} correction{repairFeedback.length > 1 ? "s" : ""}:</p>
                <ul className="list-disc list-inside text-slate-300 text-[11px] space-y-0.5">
                  {repairFeedback.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Action Bar: Re-Scan + 1-Click Auto-Repair */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/90 border border-white/[0.06]">
            <div className="flex items-center gap-2">
              <button
                onClick={handleScan}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-white/[0.08] transition-all cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Re-Scan Project
              </button>
              <span className="text-xs text-slate-400">
                Auditing {scenes.length} scene{scenes.length !== 1 ? "s" : ""}
              </span>
            </div>

            <button
              onClick={handleAutoRepair}
              disabled={isRepairing || report.issues.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer shadow-md shadow-emerald-600/30"
            >
              {isRepairing ? (
                <>
                  <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Repairing...
                </>
              ) : (
                <>
                  <Wrench className="w-3.5 h-3.5" />
                  1-Click Auto-Repair Issues
                </>
              )}
            </button>
          </div>

          {/* Issue Severity Filter Tabs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Diagnostic Findings ({report.issues.length})
              </span>
              <div className="flex items-center gap-1 bg-slate-900/80 p-0.5 rounded-lg border border-white/[0.06]">
                <button
                  onClick={() => setFilterSeverity("all")}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    filterSeverity === "all" ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  All ({report.issues.length})
                </button>
                <button
                  onClick={() => setFilterSeverity("high")}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    filterSeverity === "high" ? "bg-rose-500/20 text-rose-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  High ({criticalCount})
                </button>
                <button
                  onClick={() => setFilterSeverity("medium")}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    filterSeverity === "medium" ? "bg-amber-500/20 text-amber-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Medium ({warningCount})
                </button>
                <button
                  onClick={() => setFilterSeverity("info")}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                    filterSeverity === "info" ? "bg-cyan-500/20 text-cyan-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Info ({infoCount})
                </button>
              </div>
            </div>

            {/* Issues List */}
            {filteredIssues.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-white/[0.04]">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-semibold text-slate-200">No issues found in this category</p>
                <p className="text-xs text-slate-500 mt-1">All scenes conform to production broadcast standards.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-3 rounded-lg bg-slate-900/80 border border-white/[0.06] flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      {issue.severity === "high" ? (
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      ) : issue.severity === "medium" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                              issue.severity === "high"
                                ? "bg-rose-500/20 text-rose-300"
                                : issue.severity === "medium"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-cyan-500/20 text-cyan-300"
                            }`}
                          >
                            {issue.severity}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 uppercase">
                            [{issue.category}]
                          </span>
                          {issue.scene_index !== undefined && (
                            <span className="text-[10px] font-semibold text-indigo-400">
                              Scene #{issue.scene_index + 1}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-300 mt-1">{issue.message}</p>
                      </div>
                    </div>
                    {issue.auto_fixable && (
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                        Auto-Fixable
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] bg-slate-900/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Fix issues automatically or edit scene parameters directly in Storyboard
          </p>
          <button
            onClick={() => setIsValidationCenterOpen(false)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};