"use client";

import React from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { getAssetUrl, downloadVideoFile } from "@/lib/api";
import {
  Film,
  Play,
  Download,
  Calendar,
  Clock,
  Layers,
  RefreshCw,
  Trash2,
} from "lucide-react";

export const VideoGallery: React.FC = () => {
  const { gallery, loadGallery, playVideoUrl, setActiveTab, deleteGalleryVideo } = useStudioStore();

  const completedVideos = gallery.filter((item) => item.status === "completed" && item.video_url);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner */}
      <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2">
            <Film className="w-5 h-5 text-indigo-400" />
            Studio Vault & Render History
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Archived 3D cartoon video renders, ready for playback, sharing, or high-definition export.
          </p>
        </div>

        <button
          onClick={loadGallery}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" /> Refresh Vault
        </button>
      </div>

      {completedVideos.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/30 border border-dashed border-slate-800 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Film className="w-8 h-8 text-indigo-400" />
          </div>
          <h4 className="font-bold text-white text-base">Vault is Empty</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Once you render your 3D animated shorts, they will automatically appear here for instant replay and download!
          </p>
          <button
            onClick={() => setActiveTab("storyboard")}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
          >
            Create Your First Animation
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {completedVideos.map((job) => {
            const videoSrc = getAssetUrl(job.video_url);
            const thumbSrc = job.thumbnail_url ? getAssetUrl(job.thumbnail_url) : null;
            const dateStr = new Date(job.created_at).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            });

            return (
              <div
                key={job.job_id}
                className="group relative rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-indigo-500/50 overflow-hidden shadow-lg transition-all flex flex-col justify-between"
              >
                {/* Thumbnail with hover play overlay */}
                <div
                  onClick={() => playVideoUrl(job.video_url!)}
                  className="relative aspect-video w-full bg-slate-950 overflow-hidden cursor-pointer"
                >
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={job.job_id}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-600">
                      <Film className="w-12 h-12" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-cyan-500/90 group-hover:scale-110 text-slate-950 flex items-center justify-center shadow-xl transition-all">
                      <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
                    </div>
                  </div>

                  {job.duration_seconds && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/80 text-white backdrop-blur-md">
                      {Math.round(job.duration_seconds)}s
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                      3D Cartoon Short #{job.job_id.slice(-6)}
                    </h4>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-indigo-400" /> {dateStr}
                      </span>
                      {job.scenes_count && (
                        <span className="flex items-center gap-1">
                          <Layers className="w-3 h-3 text-cyan-400" /> {job.scenes_count} Scenes
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <button
                      onClick={() => playVideoUrl(job.video_url!)}
                      className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" /> Watch
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (job.video_url) {
                            downloadVideoFile(job.video_url, `cartoon_${job.job_id}.mp4`);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-colors cursor-pointer"
                        title={`Download cartoon_${job.job_id}.mp4`}
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (confirm("Are you sure you want to delete this rendered video from vault?")) {
                            await deleteGalleryVideo(job.job_id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Delete video from vault"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

