"use client";

import React, { useEffect, useState, useRef } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { exportProjectBundle, importProjectBundle } from "@/lib/api";
import {
  FolderKanban,
  Plus,
  Save,
  Download,
  Upload,
  Trash2,
  X,
  Clock,
  Film,
  Layers,
  CheckCircle2,
  Sparkles,
  FileText
} from "lucide-react";

export const ProjectDashboardModal: React.FC = () => {
  const {
    isProjectDashboardOpen,
    setIsProjectDashboardOpen,
    currentProjectId,
    projectTitle,
    projectsList,
    loadProjectsList,
    openProject,
    saveCurrentProject,
    createNewProject,
    deleteSavedProject,
    scenes,
  } = useStudioStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [newTitleInput, setNewTitleInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isProjectDashboardOpen) {
      loadProjectsList();
      setNewTitleInput(projectTitle || "My 3D Cartoon Project");
    }
  }, [isProjectDashboardOpen, loadProjectsList, projectTitle]);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isProjectDashboardOpen) {
        setIsProjectDashboardOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isProjectDashboardOpen, setIsProjectDashboardOpen]);

  if (!isProjectDashboardOpen) return null;

  const handleSaveCurrent = async () => {
    setIsSaving(true);
    try {
      await saveCurrentProject(newTitleInput.trim() || undefined);
      setSaveSuccessMsg("Project saved successfully!");
      setTimeout(() => setSaveSuccessMsg(""), 3000);
    } catch (err: any) {
      alert(`Save error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (projectId: string, title: string) => {
    try {
      const bundle = await exportProjectBundle(projectId);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(bundle, null, 2));
      const downloadAnchor = document.createElement("a");
      const safeTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "_");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${safeTitle}_project_bundle.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err: any) {
      alert(`Export failed: ${err.message}`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const bundle = JSON.parse(text);
      const imported = await importProjectBundle(bundle);
      await loadProjectsList();
      await openProject(imported.project_id);
      alert(`Successfully imported project '${imported.metadata.title}'!`);
    } catch (err: any) {
      alert(`Failed to import project file: ${err.message}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const filteredProjects = projectsList.filter((p) =>
    (p.title || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Production Project Vault
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Industry NLE
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Manage multi-scene movies, revision backups, and portable production bundles.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {saveSuccessMsg && (
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" /> {saveSuccessMsg}
            </span>
          )}

          {/* Import Bundle Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-300 transition-all cursor-pointer"
            title="Import an existing project JSON package"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Package
          </button>

          {/* New Project */}
          <button
            onClick={() => createNewProject()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Project
          </button>

          {/* Close Modal */}
          <button
            onClick={() => setIsProjectDashboardOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── ACTIVE PROJECT SAVE BAR ── */}
      <div className="px-6 py-3 bg-indigo-950/20 border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider shrink-0">
            Active Workspace:
          </span>
          <input
            type="text"
            value={newTitleInput}
            onChange={(e) => setNewTitleInput(e.target.value)}
            placeholder="Movie Project Title..."
            className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 flex-1 max-w-md"
          />
          <span className="text-xs text-slate-400">
            ({scenes.length} {scenes.length === 1 ? "Scene" : "Scenes"})
          </span>
        </div>

        <button
          onClick={handleSaveCurrent}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {isSaving ? "Saving..." : "Save Active Project"}
        </button>
      </div>

      {/* ── PROJECT LIST BODY ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" /> Saved Studio Projects ({filteredProjects.length})
          </h3>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
          />
        </div>

        {filteredProjects.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center border border-dashed border-white/[0.08] rounded-2xl bg-white/[0.01]">
            <FolderKanban className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-semibold text-slate-300">No projects found</p>
            <p className="text-xs text-slate-500 mt-1">
              Save your current storyboard scenes as a new project or import a bundle.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((p) => {
              const isCurrent = p.project_id === currentProjectId;
              return (
                <div
                  key={p.project_id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                    isCurrent
                      ? "bg-indigo-950/30 border-indigo-500/40 shadow-lg shadow-indigo-500/10"
                      : "bg-[#0E1118]/80 border-white/[0.08] hover:border-white/[0.15]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                        {p.aspect_ratio || "16:9"} • {p.language?.toUpperCase() || "EN"}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          Active Now
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-white tracking-tight line-clamp-1 mb-1">
                      {p.title || "Untitled Movie"}
                    </h4>
                    {p.description && (
                      <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                        {p.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-3 pt-3 border-t border-white/[0.06]">
                      <span className="flex items-center gap-1">
                        <Film className="w-3.5 h-3.5 text-cyan-400" />
                        {p.scenes_count} {p.scenes_count === 1 ? "scene" : "scenes"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-400" />
                        {Math.round(p.total_duration || 0)}s
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-white/[0.06]">
                    <button
                      onClick={() => openProject(p.project_id)}
                      className="flex-1 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-xs font-semibold text-white transition-all cursor-pointer text-center"
                    >
                      {isCurrent ? "Reload Workspace" : "Open Project"}
                    </button>

                    <button
                      onClick={() => handleExport(p.project_id, p.title)}
                      className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white transition-all cursor-pointer"
                      title="Export Portable Project Bundle (.json)"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete project '${p.title}'?`)) {
                          deleteSavedProject(p.project_id);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer"
                      title="Delete Project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
