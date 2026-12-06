"use client";

import React, { useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { ProjectSnapshot } from "@/types/studio";
import {
  createProjectSnapshot,
  fetchProjectSnapshots,
  restoreProjectSnapshot,
} from "@/lib/api";
import {
  History,
  GitCommit,
  RotateCcw,
  Plus,
  Tag,
  Check,
  AlertCircle,
  X,
  Clock,
  Layers,
  Sparkles,
  FileText,
} from "lucide-react";

export default function VersionHistoryModal() {
  const {
    isVersionHistoryModalOpen,
    setIsVersionHistoryModalOpen,
    projectTitle,
    projectId,
    setScenes,
    setCharacters,
  } = useStudioStore() as any;

  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [tagInput, setTagInput] = useState<string>("");
  const [descInput, setDescInput] = useState<string>("");
  const [notification, setNotification] = useState<string | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = useState<ProjectSnapshot | null>(null);

  const activePid = projectId || "default_project";

  const loadSnapshots = async () => {
    setLoading(true);
    try {
      const list = await fetchProjectSnapshots(activePid);
      setSnapshots(list);
    } catch {
      setSnapshots([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isVersionHistoryModalOpen) {
      loadSnapshots();
    }
  }, [isVersionHistoryModalOpen, activePid]);

  if (!isVersionHistoryModalOpen) return null;

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagInput.trim()) return;

    try {
      const snap = await createProjectSnapshot(activePid, tagInput.trim(), descInput.trim());
      setSnapshots([snap, ...snapshots]);
      setTagInput("");
      setDescInput("");
      setNotification(`Snapshot "${snap.tag}" created successfully.`);
      setTimeout(() => setNotification(null), 3000);
    } catch (err: any) {
      setNotification(`Error: ${err.message}`);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  const handleRestore = async (snap: ProjectSnapshot) => {
    if (!confirm(`Are you sure you want to restore project to version "${snap.tag}"?`)) return;

    try {
      const restored = await restoreProjectSnapshot(activePid, snap.snapshot_id);
      if (restored) {
        if (restored.scenes && typeof setScenes === "function") setScenes(restored.scenes);
        const chars = restored.character_cast || restored.characters;
        if (chars && typeof setCharacters === "function") setCharacters(chars);
        setNotification(`Restored project to "${snap.tag}".`);
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (err: any) {
      setNotification(`Restore failed: ${err.message}`);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex flex-col h-[85vh] w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Version Control &amp; Production History
                <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                  Module 35
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Non-destructive snapshots, scene revision compare, and version rollback for "{projectTitle || "Active Project"}"
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsVersionHistoryModalOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div className="bg-indigo-600/30 border-b border-indigo-500/50 px-6 py-2 text-xs text-indigo-200 flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Column: Create Snapshot + Snapshot List */}
          <div className="flex flex-1 flex-col border-r border-slate-800 p-6 overflow-y-auto space-y-6">
            {/* Create Snapshot Form */}
            <form onSubmit={handleCreateSnapshot} className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-3">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5 text-indigo-400" /> Create Production Snapshot
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Version Tag (e.g. v1.0-director-cut)"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  required
                />
                <input
                  type="text"
                  placeholder="Optional description / change notes"
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <GitCommit className="h-3.5 w-3.5" />
                Commit Snapshot Point
              </button>
            </form>

            {/* Snapshots Timeline */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Historical Checkpoints ({snapshots.length})
              </span>

              {snapshots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
                  No snapshots recorded yet. Create one above to preserve your production history.
                </div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.snapshot_id}
                    onClick={() => setSelectedSnapshot(snap)}
                    className={`rounded-xl border p-4 transition-all cursor-pointer ${
                      selectedSnapshot?.snapshot_id === snap.snapshot_id
                        ? "border-indigo-500 bg-indigo-950/30"
                        : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-indigo-400" />
                        <span className="text-sm font-bold text-slate-200">{snap.tag}</span>
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                          {snap.scenes_count} Scenes
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRestore(snap);
                        }}
                        className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-indigo-600 hover:border-indigo-500 px-2.5 py-1 text-xs text-slate-200 transition-colors cursor-pointer"
                        title="Restore this version"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                    </div>
                    {snap.description && (
                      <p className="text-xs text-slate-400 mt-1">{snap.description}</p>
                    )}
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-2 font-mono">
                      <Clock className="h-3 w-3" />
                      {new Date(snap.created_at).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Selected Snapshot Inspector */}
          <div className="flex w-96 flex-col p-6 bg-slate-950/40 space-y-4">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-indigo-400" /> Snapshot Inspector
            </span>

            {selectedSnapshot ? (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Snapshot ID</span>
                    <span className="font-mono text-slate-200">{selectedSnapshot.snapshot_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tag</span>
                    <span className="font-bold text-indigo-300">{selectedSnapshot.tag}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Scenes</span>
                    <span className="text-slate-200">{selectedSnapshot.scenes_count}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-semibold text-slate-400 block">Actions</span>
                  <button
                    onClick={() => handleRestore(selectedSnapshot)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-2.5 font-bold text-white shadow-lg hover:from-indigo-500 hover:to-purple-500 transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Roll Back Project to This Version
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center text-xs text-slate-500 pt-10">
                Select a historical snapshot on the left to inspect its details and execute rollback.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
