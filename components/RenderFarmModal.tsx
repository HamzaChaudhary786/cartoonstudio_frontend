"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import {
  WorkerPod,
  RenderFarmJob,
  CloudStorageConfig,
  JobPriority,
  StorageProvider,
} from "@/types/studio";
import {
  testStorageConnection,
  syncProjectToCloud,
  cancelRenderFarmJob,
  updateStorageConfig,
} from "@/lib/api";
import {
  Server,
  CloudUpload,
  Cpu,
  Activity,
  Layers,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Play,
  X,
  Zap,
  HardDrive,
  Database,
  Cloud,
  ShieldCheck,
  Send,
  Trash2,
  Clock,
  Gauge,
} from "lucide-react";

type FarmTab = "workers" | "queue" | "storage";

export const RenderFarmModal: React.FC = () => {
  const {
    isRenderFarmOpen,
    setIsRenderFarmOpen,
    renderWorkers,
    renderQueue,
    cloudStorageConfig,
    setCloudStorageConfig,
    refreshRenderFarm,
    dispatchFarmJob,
    currentProjectId,
    projectTitle,
    scenes,
  } = useStudioStore();

  const [activeTab, setActiveTab] = useState<FarmTab>("workers");
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [isTestingStorage, setIsTestingStorage] = useState<boolean>(false);
  const [storageTestResult, setStorageTestResult] = useState<{
    success: boolean;
    latency_ms: number;
    message: string;
  } | null>(null);
  const [isSyncingProject, setIsSyncingProject] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    cloud_url: string;
    synced_files: number;
    total_bytes: number;
  } | null>(null);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isRenderFarmOpen) {
        setIsRenderFarmOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRenderFarmOpen, setIsRenderFarmOpen]);

  // Initial fetch and polling when open
  useEffect(() => {
    if (!isRenderFarmOpen) return;
    refreshRenderFarm();
    const interval = setInterval(() => {
      refreshRenderFarm();
    }, 2500);
    return () => clearInterval(interval);
  }, [isRenderFarmOpen, refreshRenderFarm]);

  if (!isRenderFarmOpen) return null;

  const handleDispatchJob = async (priority: JobPriority = "normal") => {
    setIsDispatching(true);
    try {
      await dispatchFarmJob(priority);
    } catch (e) {
      console.error("Failed to dispatch render farm job:", e);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      await cancelRenderFarmJob(jobId);
      refreshRenderFarm();
    } catch (e) {
      console.error("Failed to cancel job:", e);
    }
  };

  const handleTestConnection = async () => {
    setIsTestingStorage(true);
    setStorageTestResult(null);
    try {
      const res = await testStorageConnection(cloudStorageConfig);
      setStorageTestResult({
        success: res.success,
        latency_ms: res.latency_ms,
        message: res.message,
      });
    } catch (e: any) {
      setStorageTestResult({
        success: false,
        latency_ms: 0,
        message: e?.message || "Storage connection failed",
      });
    } finally {
      setIsTestingStorage(false);
    }
  };

  const handleSyncProject = async () => {
    setIsSyncingProject(true);
    setSyncResult(null);
    try {
      const pId = currentProjectId || "proj_current";
      const res = await syncProjectToCloud(pId, true, true);
      setSyncResult({
        success: res.success,
        cloud_url: res.cloud_url,
        synced_files: res.synced_files,
        total_bytes: res.total_bytes,
      });
    } catch (e: any) {
      console.error("Failed to sync project:", e);
    } finally {
      setIsSyncingProject(false);
    }
  };

  const handleSaveStorageConfig = async () => {
    try {
      await updateStorageConfig(cloudStorageConfig);
    } catch (e) {
      console.error("Failed to save storage config:", e);
    }
  };

  // Aggregated cluster throughput
  const totalThroughput = renderWorkers.reduce((acc, w) => acc + (w.render_fps || 0), 0);
  const activeWorkersCount = renderWorkers.filter((w) => w.status === "busy").length;

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200 select-none overflow-hidden">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/90 z-20">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Distributed Cloud Render Farm &amp; Storage Hub
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Multi-Cloud Cluster
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Distributed worker pods, priority render queues, and S3 / Cloudflare R2 object storage direct sync.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refreshRenderFarm()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Refresh cluster telemetry"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Refresh Telemetry
          </button>

          <button
            onClick={() => setIsRenderFarmOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── SUB-HEADER NAVIGATION TABS ── */}
      <div className="px-6 py-2.5 border-b border-white/[0.06] bg-[#0A0D14]/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("workers")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeTab === "workers"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-sm"
                : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
            }`}
          >
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Worker Pods ({renderWorkers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("queue")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeTab === "queue"
                ? "bg-purple-500/15 border-purple-500/40 text-purple-300 shadow-sm"
                : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
            }`}
          >
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Render Queue ({renderQueue.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("storage")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeTab === "storage"
                ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300 shadow-sm"
                : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
            }`}
          >
            <CloudUpload className="w-4 h-4 text-indigo-400" />
            <span>Cloud Storage Sync</span>
          </button>
        </div>

        {/* Live Cluster Throughput Badge */}
        <div className="hidden sm:flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Cluster Throughput:{" "}
            <strong className="text-white font-bold">{totalThroughput.toFixed(1)} FPS</strong>
          </div>
          <div className="text-slate-500">•</div>
          <div className="text-slate-400">
            Active: <strong className="text-cyan-400">{activeWorkersCount}</strong> / {renderWorkers.length} Pods
          </div>
        </div>
      </div>

      {/* ── WORKSPACE CONTENT ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full">
        {/* ── TAB 1: WORKER PODS & TELEMETRY ── */}
        {activeTab === "workers" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-cyan-400" /> Dedicated Compute Pods
                </h3>
                <p className="text-xs text-slate-400">
                  GPU compute accelerators distributed across multi-cloud edge regions.
                </p>
              </div>

              <button
                onClick={() => handleDispatchJob("high")}
                disabled={isDispatching}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition-all shadow-md shadow-cyan-600/20 cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                Dispatch High Priority Job
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {renderWorkers.map((pod) => (
                <div
                  key={pod.id}
                  className={`rounded-2xl p-5 border transition-all ${
                    pod.status === "busy"
                      ? "bg-[#0E1524] border-cyan-500/40 shadow-lg shadow-cyan-500/10"
                      : "bg-[#0A0D14]/90 border-white/[0.08]"
                  }`}
                >
                  {/* Pod Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        {pod.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {pod.id} • <span className="text-indigo-400 uppercase">{pod.region}</span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                        pod.status === "busy"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : pod.status === "idle"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-700 text-slate-400"
                      }`}
                    >
                      {pod.status}
                    </span>
                  </div>

                  {/* Hardware Specs */}
                  <div className="bg-black/40 rounded-xl p-3 space-y-2 mb-4 border border-white/[0.04]">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">GPU Device:</span>
                      <span className="font-mono text-cyan-300 font-bold text-[11px]">
                        {pod.gpu_device}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">CPU Compute Load:</span>
                        <span className="font-mono text-slate-200">{pod.cpu_usage_pct.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, pod.cpu_usage_pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Allocated Memory:</span>
                      <span className="font-mono text-slate-300">
                        {(pod.memory_usage_mb / 1024).toFixed(1)} GB VRAM
                      </span>
                    </div>
                  </div>

                  {/* Pod Stats Footer */}
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-white/[0.06]">
                    <div>
                      FPS: <strong className="text-emerald-400">{pod.render_fps.toFixed(1)}</strong>
                    </div>
                    <div>
                      Jobs Done: <strong className="text-white">{pod.completed_jobs}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 2: DISTRIBUTED RENDER QUEUE ── */}
        {activeTab === "queue" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" /> Production Render Queue
                </h3>
                <p className="text-xs text-slate-400">
                  Priority-ordered background frame rendering and video assembly jobs.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDispatchJob("normal")}
                  disabled={isDispatching}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white transition-all shadow-md shadow-purple-600/20 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Dispatch Current Project
                </button>
              </div>
            </div>

            {renderQueue.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border border-white/[0.08] bg-[#0A0D14]/60">
                <Layers className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-300">Render Queue Empty</div>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No active cluster jobs in queue. Click "Dispatch Current Project" to render your 3D cartoon on the farm.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {renderQueue.map((job) => (
                  <div
                    key={job.job_id}
                    className="p-4 rounded-xl bg-[#0A0D14]/90 border border-white/[0.08] hover:border-white/[0.15] transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{job.project_title}</span>
                          <span
                            className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                              job.priority === "high"
                                ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                : job.priority === "normal"
                                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                                : "bg-slate-700 text-slate-400"
                            }`}
                          >
                            {job.priority} Priority
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-1">
                          ID: {job.job_id} • Assigned:{" "}
                          <span className="text-indigo-400">{job.assigned_worker_id || "Awaiting Node"}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-lg ${
                            job.status === "completed"
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : job.status === "rendering"
                              ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 animate-pulse"
                              : job.status === "cancelled"
                              ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                              : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {job.status}
                        </span>

                        {job.status === "rendering" || job.status === "queued" ? (
                          <button
                            onClick={() => handleCancelJob(job.job_id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                            title="Cancel Job"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Progress Bar & Frame Status */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400">
                          Frames: {job.current_frame} / {job.total_frames}
                        </span>
                        <span className="text-cyan-400 font-bold">{job.progress_pct.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, job.progress_pct)}%` }}
                        />
                      </div>
                    </div>

                    {job.eta_seconds > 0 && (
                      <div className="text-[10px] font-mono text-slate-400 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        Estimated Completion (ETA): {job.eta_seconds.toFixed(1)}s
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: CLOUD STORAGE SYNC ── */}
        {activeTab === "storage" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CloudUpload className="w-4 h-4 text-indigo-400" /> Multi-Cloud Storage Configuration
                </h3>
                <p className="text-xs text-slate-400">
                  Direct project synchronization with AWS S3, Cloudflare R2, MinIO, or local disk storage.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleTestConnection}
                  disabled={isTestingStorage}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  {isTestingStorage ? "Testing..." : "Test Connection"}
                </button>

                <button
                  onClick={handleSyncProject}
                  disabled={isSyncingProject}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  {isSyncingProject ? "Syncing..." : "Sync Project to Cloud"}
                </button>
              </div>
            </div>

            {/* Test Connection Result Alert */}
            {storageTestResult && (
              <div
                className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs ${
                  storageTestResult.success
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                }`}
              >
                {storageTestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                )}
                <div className="flex-1">
                  <div className="font-bold flex items-center gap-2">
                    {storageTestResult.message}
                    {storageTestResult.latency_ms > 0 && (
                      <span className="font-mono text-[10px] bg-black/40 px-2 py-0.5 rounded text-white">
                        {storageTestResult.latency_ms.toFixed(1)} ms latency
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Sync Project Result Alert */}
            {syncResult && (
              <div className="p-3.5 rounded-xl border bg-indigo-500/10 border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-indigo-400" />
                <div>
                  <div className="font-bold">Project Successfully Synchronized to Cloud!</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 font-mono break-all">
                    URI: {syncResult.cloud_url} ({syncResult.synced_files} files,{" "}
                    {(syncResult.total_bytes / (1024 * 1024)).toFixed(1)} MB)
                  </div>
                </div>
              </div>
            )}

            {/* Provider Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: "local", name: "Local Disk Storage", desc: "Zero egress, high speed", icon: <HardDrive className="w-4 h-4 text-emerald-400" /> },
                { id: "cloudflare_r2", name: "Cloudflare R2", desc: "S3 compatible, 0 egress", icon: <Cloud className="w-4 h-4 text-amber-400" /> },
                { id: "s3", name: "AWS S3 Bucket", desc: "Global high durability", icon: <Database className="w-4 h-4 text-cyan-400" /> },
                { id: "minio", name: "Self-Hosted MinIO", desc: "On-prem private cloud", icon: <Server className="w-4 h-4 text-purple-400" /> },
              ].map((prov) => {
                const isSelected = cloudStorageConfig.provider === prov.id;
                return (
                  <button
                    key={prov.id}
                    onClick={() => {
                      setCloudStorageConfig({ provider: prov.id as StorageProvider });
                      handleSaveStorageConfig();
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-indigo-600/15 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                        : "bg-[#0A0D14]/80 border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {prov.icon}
                      <span className="text-xs font-bold text-white">{prov.name}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">{prov.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Configuration Form */}
            <div className="bg-[#0A0D14]/90 border border-white/[0.08] rounded-2xl p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 pb-2 border-b border-white/[0.06]">
                Target Bucket Settings
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Bucket Name</label>
                  <input
                    type="text"
                    value={cloudStorageConfig.bucket_name}
                    onChange={(e) => setCloudStorageConfig({ bucket_name: e.target.value })}
                    onBlur={handleSaveStorageConfig}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs font-mono text-white focus:outline-none focus:border-indigo-400"
                    placeholder="e.g. anima3d-production-bucket"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Region</label>
                  <input
                    type="text"
                    value={cloudStorageConfig.region}
                    onChange={(e) => setCloudStorageConfig({ region: e.target.value })}
                    onBlur={handleSaveStorageConfig}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs font-mono text-white focus:outline-none focus:border-indigo-400"
                    placeholder="e.g. us-east-1"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Custom Endpoint URL (Optional)</label>
                  <input
                    type="text"
                    value={cloudStorageConfig.endpoint_url || ""}
                    onChange={(e) => setCloudStorageConfig({ endpoint_url: e.target.value })}
                    onBlur={handleSaveStorageConfig}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs font-mono text-white focus:outline-none focus:border-indigo-400"
                    placeholder="https://<account-id>.r2.cloudflarestorage.com"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Access Key ID</label>
                  <input
                    type="password"
                    value={cloudStorageConfig.access_key_id || ""}
                    onChange={(e) => setCloudStorageConfig({ access_key_id: e.target.value })}
                    onBlur={handleSaveStorageConfig}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs font-mono text-white focus:outline-none focus:border-indigo-400"
                    placeholder="Enter Access Key ID"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleSaveStorageConfig}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  Save Storage Configuration
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
