"use client";

import React, { useRef, useState, useEffect } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { getAssetUrl, downloadVideoFile, getDownloadUrl } from "@/lib/api";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Download,
  Share2,
  Film,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Clock,
  Layers,
  CheckCircle2,
  Calendar,
  RefreshCw,
} from "lucide-react";

export const VideoPlayer: React.FC = () => {
  const {
    activeVideoUrl,
    projectTitle,
    activeCharacter,
    aspectRatio,
    setActiveTab,
    gallery,
    playVideoUrl,
    loadGallery,
  } = useStudioStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccessName, setDownloadSuccessName] = useState<string | null>(null);

  // Auto-refresh gallery on mount if empty
  useEffect(() => {
    if (gallery.length === 0) {
      loadGallery();
    }
  }, [gallery.length, loadGallery]);

  const completedVideos = gallery.filter((item) => item.status === "completed" && item.video_url);

  // Find matching job metadata for the active video
  const activeJob = completedVideos.find((j) => j.video_url === activeVideoUrl) || completedVideos[0];
  const fallbackId = (activeVideoUrl ? activeVideoUrl.split("/").pop()?.replace(".mp4", "") : "") || "master";
  const activeJobId: string = activeJob?.job_id || fallbackId;
  const downloadFilename = `cartoon_${activeJobId}.mp4`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onLoadedMetadata = () => setDuration(video.duration);
    const onEnded = () => setIsPlaying(false);

    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("ended", onEnded);

    return () => {
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("ended", onEnded);
    };
  }, [activeVideoUrl]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const handleDownload = async (urlToDownload?: string, nameToDownload?: string) => {
    const targetUrl = urlToDownload || activeVideoUrl;
    if (!targetUrl) return;
    const targetName = nameToDownload || downloadFilename;

    setIsDownloading(true);
    setDownloadSuccessName(null);
    try {
      await downloadVideoFile(targetUrl, targetName);
      setDownloadSuccessName(targetName);
      setTimeout(() => setDownloadSuccessName(null), 4000);
    } catch (err: any) {
      alert("Download failed: " + err.message);
    } finally {
      setIsDownloading(false);
    }
  };

  if (!activeVideoUrl && completedVideos.length === 0) {
    return (
      <div className="p-12 rounded-3xl bg-slate-900/40 border border-dashed border-slate-800 text-center space-y-4 animate-fadeIn">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
          <Film className="w-8 h-8 text-indigo-400" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h4 className="font-bold text-white text-lg">No Video Rendered Yet</h4>
          <p className="text-xs text-slate-400">
            Design your characters and storyboard scenes, then hit &quot;Render 3D Cartoon Video&quot; to preview broadcast-grade animations here!
          </p>
        </div>
        <button
          onClick={() => setActiveTab("storyboard")}
          className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
        >
          Go to Storyboard
        </button>
      </div>
    );
  }

  const effectiveVideoUrl = activeVideoUrl || completedVideos[0]?.video_url;
  const fullVideoSrc = getAssetUrl(effectiveVideoUrl);

  const activeDateStr = activeJob?.created_at
    ? new Date(activeJob.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto">
      {/* Download Alert Toast */}
      {downloadSuccessName && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Downloaded <strong>{downloadSuccessName}</strong> to your computer!</span>
          </div>
          <span className="text-[11px] text-emerald-400/80 font-mono">100% Complete</span>
        </div>
      )}

      {/* Player Frame Container */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800/80 shadow-2xl">
        <div
          className={`relative w-full mx-auto flex items-center justify-center bg-black ${
            aspectRatio === "16:9" ? "aspect-video" : "aspect-[9/16] max-h-[75vh]"
          }`}
        >
          <video
            ref={videoRef}
            src={fullVideoSrc}
            playsInline
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer"
          />

          {/* Big Center Play Icon overlay when paused */}
          {!isPlaying && (
            <button
              onClick={togglePlay}
              className="absolute w-20 h-20 rounded-full bg-cyan-500/90 hover:bg-cyan-400 text-slate-950 flex items-center justify-center shadow-2xl shadow-cyan-500/40 hover:scale-110 active:scale-95 transition-all z-20 cursor-pointer"
            >
              <Play className="w-8 h-8 fill-slate-950 ml-1" />
            </button>
          )}

          {/* Bottom Custom Broadcast Bar */}
          <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent flex flex-col gap-2 z-20">
            {/* Scrubber Range */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-slate-700/60 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />

            <div className="flex items-center justify-between text-xs text-slate-200">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePlay}
                  className="hover:text-cyan-400 transition-colors p-1 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                </button>

                <button
                  onClick={toggleMute}
                  className="hover:text-cyan-400 transition-colors p-1 cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>

                <span className="font-mono text-[11px] text-slate-300">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleDownload()}
                  disabled={isDownloading}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/70 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                  title={`Download ${downloadFilename}`}
                >
                  {isDownloading ? (
                    <span className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>{isDownloading ? "Downloading..." : "Download"}</span>
                </button>

                <button
                  onClick={handleFullscreen}
                  className="hover:text-cyan-400 transition-colors p-1 cursor-pointer"
                  title="Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Details & Meta Card */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-black text-white">{projectTitle}</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              #{activeJobId.slice(-6)}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              H.264 High Definition
            </span>
            {activeDateStr && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-indigo-400" /> {activeDateStr}
              </span>
            )}
            {activeJob?.scenes_count && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Layers className="w-3 h-3 text-cyan-400" /> {activeJob.scenes_count} Scenes
              </span>
            )}
          </div>
          {activeCharacter && (
            <p className="text-xs text-slate-400">
              Featuring <strong>{activeCharacter.name}</strong> • 3D Disney Pixar Consistent Rig • Dynamic Parallax & Cartoon Subtitles
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleDownload()}
            disabled={isDownloading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white shadow-xl shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            {isDownloading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isDownloading ? "Downloading Video..." : `Download ${downloadFilename}`}</span>
          </button>

          <button
            onClick={() => {
              navigator.clipboard.writeText(fullVideoSrc);
              alert("Video URL copied to clipboard: " + fullVideoSrc);
            }}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
            title="Copy Video URL"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Studio Vault Video Switcher Tray */}
      {completedVideos.length > 1 && (
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-cyan-400" />
              <h4 className="text-sm font-bold text-white">
                Exported Videos ({completedVideos.length} Available)
              </h4>
            </div>
            <span className="text-xs text-slate-400">
              Click any video to open &amp; download that exact export
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {completedVideos.map((job) => {
              const isSelected = job.video_url === effectiveVideoUrl;
              const thumb = job.thumbnail_url ? getAssetUrl(job.thumbnail_url) : null;
              const jobDate = new Date(job.created_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={job.job_id}
                  onClick={() => playVideoUrl(job.video_url!)}
                  className={`group relative rounded-xl overflow-hidden border p-2 cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? "bg-indigo-950/60 border-cyan-400 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400"
                      : "bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
                  }`}
                >
                  <div className="relative aspect-video w-full rounded-lg bg-black overflow-hidden mb-2">
                    {thumb ? (
                      <img src={thumb} alt={job.job_id} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600">
                        <Film className="w-6 h-6" />
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-cyan-500 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow">
                        Now Playing
                      </div>
                    )}
                    {job.duration_seconds && (
                      <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[9px] font-mono">
                        {Math.round(job.duration_seconds)}s
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate font-mono">
                        #{job.job_id.slice(-6)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(job.video_url!, `cartoon_${job.job_id}.mp4`);
                        }}
                        className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                        title={`Direct Download cartoon_${job.job_id}.mp4`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{jobDate}</span>
                      {job.scenes_count && <span>{job.scenes_count} Scenes</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
