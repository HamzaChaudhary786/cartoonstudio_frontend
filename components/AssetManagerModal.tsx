"use client";

import React, { useEffect, useState, useRef } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { AssetItem, AssetCategoryType } from "@/types/studio";
import { uploadAsset, fetchAssetDependencies } from "@/lib/api";
import {
  Package,
  Layers,
  Search,
  Upload,
  Trash2,
  X,
  FileCode,
  Music,
  Image as ImageIcon,
  Box,
  AlertTriangle,
  CheckCircle2,
  Tag
} from "lucide-react";

const CATEGORIES: { id: AssetCategoryType | "all"; label: string; icon: React.ReactNode }[] = [
  { id: "all", label: "All Assets", icon: <Package className="w-3.5 h-3.5" /> },
  { id: "character", label: "Characters (3D)", icon: <Box className="w-3.5 h-3.5" /> },
  { id: "environment", label: "Environments", icon: <Layers className="w-3.5 h-3.5" /> },
  { id: "audio", label: "Audio & Foley", icon: <Music className="w-3.5 h-3.5" /> },
  { id: "prop", label: "Props & VFX", icon: <FileCode className="w-3.5 h-3.5" /> },
  { id: "texture", label: "Materials & Textures", icon: <ImageIcon className="w-3.5 h-3.5" /> },
];

export const AssetManagerModal: React.FC = () => {
  const {
    isAssetManagerOpen,
    setIsAssetManagerOpen,
    assetsList,
    loadAssetsList,
    deleteAssetItem,
  } = useStudioStore();

  const [activeCategory, setActiveCategory] = useState<AssetCategoryType | "all">("all");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<AssetItem | null>(null);
  const [dependencyInfo, setDependencyInfo] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAssetManagerOpen) {
      loadAssetsList(activeCategory === "all" ? undefined : activeCategory, searchKeyword || undefined);
    }
  }, [isAssetManagerOpen, activeCategory, searchKeyword, loadAssetsList]);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAssetManagerOpen) {
        setIsAssetManagerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAssetManagerOpen, setIsAssetManagerOpen]);

  if (!isAssetManagerOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus(`Uploading ${file.name}...`);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase();
      let detectedCat: AssetCategoryType = "character";
      if (["mp3", "wav", "ogg", "flac"].includes(ext || "")) {
        detectedCat = "audio";
      } else if (["png", "jpg", "jpeg", "webp"].includes(ext || "")) {
        detectedCat = "texture";
      }

      const res = await uploadAsset(file, activeCategory === "all" ? detectedCat : activeCategory);
      if (res.success) {
        setUploadStatus("Uploaded and indexed!");
        await loadAssetsList(activeCategory === "all" ? undefined : activeCategory);
        setTimeout(() => setUploadStatus(""), 3000);
      } else {
        alert(`Upload error: ${res.message}`);
      }
    } catch (err: any) {
      alert(`Upload error: ${err.message}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleInspectDependencies = async (asset: AssetItem) => {
    setSelectedAsset(asset);
    try {
      const info = await fetchAssetDependencies(asset.asset_id);
      setDependencyInfo(info);
    } catch (err) {
      setDependencyInfo({ asset_id: asset.asset_id, dependencies: [], is_safe_to_delete: true });
    }
  };

  const handleDeleteAsset = async (asset: AssetItem) => {
    const isBuiltin = asset.metadata?.is_builtin;
    if (isBuiltin) {
      alert("Core procedural studio assets cannot be deleted.");
      return;
    }

    if (confirm(`Are you sure you want to delete asset '${asset.name}'?`)) {
      const res = await deleteAssetItem(asset.asset_id, false);
      if (!res.success) {
        if (confirm(`${res.message}\n\nDo you want to FORCE delete this asset?`)) {
          await deleteAssetItem(asset.asset_id, true);
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200">
      {/* ── HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Centralized Studio Asset Manager
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Library & Registry
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Browse 3D models (.glb, .vrm), audio Foley soundscapes, textures, and verify asset dependencies.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {uploadStatus && (
            <span className="text-xs font-semibold text-cyan-400 flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" /> {uploadStatus}
            </span>
          )}

          {/* Upload Button */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".glb,.gltf,.vrm,.mp3,.wav,.png,.jpg"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-xs font-semibold text-white transition-all shadow-md shadow-cyan-600/20 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {isUploading ? "Uploading..." : "Upload Asset"}
          </button>

          {/* Close Modal */}
          <button
            onClick={() => setIsAssetManagerOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── FILTER TABS & SEARCH BAR ── */}
      <div className="px-6 py-3 bg-[#0B0E17]/60 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === cat.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]"
              }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Search assets or tags..."
            className="pl-9 pr-4 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
          />
        </div>
      </div>

      {/* ── ASSET GRID BODY ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
        {assetsList.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center border border-dashed border-white/[0.08] rounded-2xl bg-white/[0.01]">
            <Package className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-semibold text-slate-300">No assets in this category</p>
            <p className="text-xs text-slate-500 mt-1">
              Upload a 3D model (.glb, .vrm), sound effect, or custom texture to populate your studio library.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {assetsList.map((asset) => {
              const isBuiltin = asset.metadata?.is_builtin;
              const hasDeps = asset.dependencies && asset.dependencies.length > 0;

              return (
                <div
                  key={asset.asset_id}
                  className="p-4 rounded-xl bg-[#0E1118]/80 border border-white/[0.08] hover:border-cyan-500/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                        {asset.format}
                      </span>
                      {isBuiltin ? (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                          Built-in
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-slate-500">
                          {(asset.file_size / 1024).toFixed(0)} KB
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-white tracking-tight line-clamp-1 mb-1">
                      {asset.name}
                    </h4>

                    <div className="flex flex-wrap gap-1 mt-2">
                      {asset.tags?.slice(0, 3).map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-1.5 py-0.2 rounded bg-white/[0.04] text-slate-400 flex items-center gap-1"
                        >
                          <Tag className="w-2.5 h-2.5 text-cyan-400" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-white/[0.06]">
                    <button
                      onClick={() => handleInspectDependencies(asset)}
                      className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-all cursor-pointer"
                    >
                      {hasDeps ? (
                        <span className="text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Used ({asset.dependencies.length})
                        </span>
                      ) : (
                        <span>Safe (Unused)</span>
                      )}
                    </button>

                    {!isBuiltin && (
                      <button
                        onClick={() => handleDeleteAsset(asset)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer"
                        title="Delete Asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── DEPENDENCY DETAIL POPUP ── */}
      {selectedAsset && dependencyInfo && (
        <div className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121622] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-400" /> Asset Dependency Inspector
              </h3>
              <button
                onClick={() => {
                  setSelectedAsset(null);
                  setDependencyInfo(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-3">
              <strong>Asset:</strong> {selectedAsset.name} ({selectedAsset.asset_id})
            </p>

            <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] mb-4 text-xs">
              <p className="text-slate-400 mb-1 font-semibold">Active Scene & Character References:</p>
              {dependencyInfo.dependencies && dependencyInfo.dependencies.length > 0 ? (
                <ul className="list-disc list-inside text-amber-300 space-y-1">
                  {dependencyInfo.dependencies.map((dep: string, i: number) => (
                    <li key={i}>{dep}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-emerald-400">
                  Zero active references. Safe to modify or delete without breaking project timelines.
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setSelectedAsset(null);
                setDependencyInfo(null);
              }}
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
