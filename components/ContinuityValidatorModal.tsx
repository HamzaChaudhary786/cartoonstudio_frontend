"use client";

import React, { useState } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { ContinuityIssue } from "@/types/studio";
import {
  X,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  RefreshCw,
  Film,
  Sparkles,
  Shirt,
  Box,
  Maximize2,
  MapPin,
  MessageSquare,
} from "lucide-react";

export const ContinuityValidatorModal: React.FC = () => {
  const {
    isContinuityModalOpen,
    setIsContinuityModalOpen,
    continuityReport,
    runContinuityAudit,
  } = useStudioStore();

  const [isScanning, setIsScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");

  if (!isContinuityModalOpen) return null;

  const handleRunScan = async () => {
    setIsScanning(true);
    try {
      await runContinuityAudit();
    } catch (e) {
      console.error("Continuity audit failed:", e);
    } finally {
      setIsScanning(false);
    }
  };

  const issues = continuityReport?.issues || [];
  const filteredIssues = issues.filter((iss) => {
    if (filterSeverity === "all") return true;
    return iss.severity === filterSeverity;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "outfit_accessory":
        return <Shirt className="w-4 h-4 text-pink-400" />;
      case "prop_continuity":
        return <Box className="w-4 h-4 text-amber-400" />;
      case "scale_consistency":
        return <Maximize2 className="w-4 h-4 text-cyan-400" />;
      case "spatial_teleport":
        return <MapPin className="w-4 h-4 text-purple-400" />;
      default:
        return <MessageSquare className="w-4 h-4 text-indigo-400" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
            Critical
          </span>
        );
      case "high":
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-300 border border-red-500/30">
            High
          </span>
        );
      case "medium":
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Medium
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-700 text-slate-300">
            Notice
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0C0D14] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#0E101B]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                AI Visual Continuity &amp; Consistency Validator
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Module 34
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Audits outfit textures, character scales, held props, and spatial positions across cuts
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsContinuityModalOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Score & Scan Header Bar ── */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/[0.06] bg-[#0A0C16]">
          <div className="flex items-center gap-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-white">
                {continuityReport ? `${continuityReport.consistency_score}%` : "—"}
              </span>
              <span className="text-xs text-slate-400 font-medium">Continuity Health</span>
            </div>

            {continuityReport && (
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                  continuityReport.passed
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                }`}
              >
                {continuityReport.passed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> PASS
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> FLAGGED
                  </>
                )}
              </span>
            )}
          </div>

          {/* Trigger Button */}
          <button
            onClick={handleRunScan}
            disabled={isScanning}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-all shadow-md shadow-cyan-950/40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
            {isScanning ? "Scanning Continuity..." : "Run Continuity Audit"}
          </button>
        </div>

        {/* ── Filter Pills ── */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-white/[0.04] bg-[#0E101B]/50">
          <span className="text-xs font-semibold text-slate-400 mr-2">Filter by Severity:</span>
          {["all", "critical", "high", "medium", "low"].map((sev) => (
            <button
              key={sev}
              onClick={() => setFilterSeverity(sev)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${
                filterSeverity === sev
                  ? "bg-white/10 text-white border border-white/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        {/* ── Issue List ── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {!continuityReport && (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
              <ShieldCheck className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="text-sm font-bold text-slate-200 mb-1">No Continuity Scan Performed</h3>
              <p className="text-xs max-w-sm mb-4">
                Click "Run Continuity Audit" to analyze character scale, outfits, props, and camera transitions.
              </p>
              <button
                onClick={handleRunScan}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-500"
              >
                Scan Project Now
              </button>
            </div>
          )}

          {continuityReport && filteredIssues.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-3" />
              <h3 className="text-sm font-bold text-emerald-300 mb-1">Perfect Cinematic Continuity</h3>
              <p className="text-xs max-w-sm">
                No outfit mismatches, vanishing props, or character teleportation detected across scenes!
              </p>
            </div>
          )}

          {filteredIssues.map((issue) => (
            <div
              key={issue.issue_id}
              className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-white/[0.12] transition-all"
            >
              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-white/[0.08] shrink-0">
                {getCategoryIcon(issue.category)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  {getSeverityBadge(issue.severity)}
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/40">
                    Scene {issue.scene_a + 1} ➔ Scene {issue.scene_b + 1}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Entity: {issue.entity_id}
                  </span>
                </div>

                <p className="text-xs text-white font-medium mb-1.5 leading-relaxed">
                  {issue.message}
                </p>

                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-950/20 p-2 rounded-lg border border-emerald-900/30">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Fix Recommendation: {issue.suggested_fix}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.08] bg-[#0E101B]">
          <span className="text-xs text-slate-400 font-mono">
            {continuityReport
              ? `Checked ${continuityReport.total_scenes_checked} scenes • ${issues.length} issue(s) detected`
              : "Ready"}
          </span>

          <button
            onClick={() => setIsContinuityModalOpen(false)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white/[0.08] hover:bg-white/[0.12] text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
