"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { AnalyticsMetricSummary } from "@/types/studio";
import { fetchProjectAnalytics } from "@/lib/api";
import {
  BarChart3,
  DollarSign,
  Clock,
  Cpu,
  Server,
  Zap,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  X,
  Layers,
  CheckCircle2,
} from "lucide-react";

export default function AnalyticsCostModal() {
  const {
    isAnalyticsModalOpen,
    setIsAnalyticsModalOpen,
    projectId,
    projectTitle,
  } = useStudioStore() as any;

  const [analytics, setAnalytics] = useState<AnalyticsMetricSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [budgetLimit, setBudgetLimit] = useState<number>(50.0);
  const [error, setError] = useState<string | null>(null);

  const activePid = projectId || "default_project";

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjectAnalytics(activePid, budgetLimit);
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAnalyticsModalOpen) {
      loadAnalytics();
    }
  }, [isAnalyticsModalOpen, budgetLimit]);

  if (!isAnalyticsModalOpen) return null;

  const budgetPct = analytics
    ? Math.min(Math.round((analytics.estimated_cost_usd / (analytics.budget_limit_usd || 1)) * 100), 100)
    : 0;

  const isExceeded = analytics?.is_budget_exceeded || false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex flex-col h-[88vh] w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Production Analytics &amp; Cost Management
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                  Module 42
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                GPU/CPU hours, AI token expenditures, and budget control for "{projectTitle || "Active Project"}"
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAnalytics}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={() => setIsAnalyticsModalOpen(false)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-300 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Budget Alert Banner */}
          {isExceeded && (
            <div className="rounded-xl border border-rose-500 bg-rose-950/40 p-4 text-rose-200 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-rose-100">Production Budget Exceeded!</h4>
                  <p className="text-xs text-rose-300">
                    Expenditure (${analytics?.estimated_cost_usd}) has crossed your set threshold of ${analytics?.budget_limit_usd}.
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-rose-500/20 px-3 py-1 text-xs font-mono font-bold text-rose-300">
                CRITICAL ALERT
              </span>
            </div>
          )}

          {/* Budget Consumption Bar */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                Budget Consumption ({budgetPct}%)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Budget Limit ($ USD):</span>
                <input
                  type="number"
                  min="5"
                  step="5"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(parseFloat(e.target.value) || 10)}
                  className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isExceeded
                    ? "bg-rose-500"
                    : budgetPct > 75
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-slate-400">
              <span>$0.00</span>
              <span className="text-emerald-400 font-bold">Spent: ${analytics?.estimated_cost_usd ?? "0.00"}</span>
              <span>Limit: ${budgetLimit.toFixed(2)}</span>
            </div>
          </div>

          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Render Time</span>
                <Clock className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="text-xl font-bold font-mono text-slate-100">
                {analytics?.total_render_duration_seconds ?? 0}s
              </div>
              <div className="text-[11px] text-slate-500">
                ~{((analytics?.total_render_duration_seconds ?? 0) / 60).toFixed(1)} mins compute
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Cloud GPU Hours</span>
                <Cpu className="h-4 w-4 text-purple-400" />
              </div>
              <div className="text-xl font-bold font-mono text-purple-300">
                {analytics?.gpu_compute_hours ?? 0} hrs
              </div>
              <div className="text-[11px] text-slate-500">
                Rate: $0.80 / hr
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">AI Tokens Used</span>
                <Zap className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-xl font-bold font-mono text-amber-300">
                {(analytics?.total_ai_tokens ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">
                Story LLM + Voice scripts
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">Cost / Min Anim</span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-xl font-bold font-mono text-emerald-300">
                ${analytics?.cost_per_animation_minute ?? 0}
              </div>
              <div className="text-[11px] text-slate-500">
                Per 60s finished animation
              </div>
            </div>
          </div>

          {/* Scene Breakdown Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-400" />
              Scene Cost &amp; Compute Breakdown
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 px-3">Scene #</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Render Duration</th>
                    <th className="py-2.5 px-3">AI Tokens</th>
                    <th className="py-2.5 px-3 text-right">Estimated Cost ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                  {analytics && analytics.scene_cost_breakdown.length > 0 ? (
                    analytics.scene_cost_breakdown.map((s) => (
                      <tr key={s.scene_index} className="hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 font-semibold text-slate-100">
                          Scene {s.scene_index}
                        </td>
                        <td className="py-2.5 px-3">{s.duration_seconds}s</td>
                        <td className="py-2.5 px-3">{s.render_time_seconds}s</td>
                        <td className="py-2.5 px-3 text-amber-300">{s.ai_tokens_used.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-400 font-bold">
                          ${s.estimated_cost_usd.toFixed(4)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-500">
                        No scene metrics recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
