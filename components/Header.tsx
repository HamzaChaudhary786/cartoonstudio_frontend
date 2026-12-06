"use client";

import React, { useEffect, useState } from "react";
import { useStudioStore, StudioTab } from "@/store/useStudioStore";
import {
  Sparkles,
  Clapperboard,
  Film,
  Users,
  Video,
  Settings,
  Tv,
  Smartphone,
  Play,
  Download,
  Menu,
  X,
  FolderKanban,
  Package,
  Camera,
  Palette,
  Volume2,
  Wand2,
  ShieldCheck,
  Activity,
  Network,
  Server,
  Globe,
  History,
  BarChart3,
  Subtitles,
  Languages,
  ChevronDown,
} from "lucide-react";
import { setLocale as applyI18nLocale } from "@/lib/i18n";

export const Header: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    health,
    scenes,
    setIsSettingsModalOpen,
    setIsTheaterOpen,
    setIsExportCenterOpen,
    aspectRatio,
    setAspectRatio,
    projectTitle,
    setIsProjectDashboardOpen,
    setIsAssetManagerOpen,
    setIsCameraStudioOpen,
    setIsStoryboardStudioOpen,
    setIsColorGradingOpen,
    setIsMaterialStudioOpen,
    setIsVFXStudioOpen,
    setIsAudioConsoleOpen,
    setIsAiAssistantOpen,
    setIsValidationCenterOpen,
    collaborators,
    collaborationStatus,
    activeUserRole,
    setActiveUserRole,
    setIsCurveEditorOpen,
    setIsStoryNodeGraphOpen,
    setIsRenderFarmOpen,
    setIsAnimationLibraryOpen,
    setIsContinuityModalOpen,
    setIsOrchestratorModalOpen,
    setIsWorldBuilderModalOpen,
    setIsPerformanceHUDOpen,
    setIsVersionHistoryModalOpen,
    setIsAnalyticsModalOpen,
    setIsSubtitleModalOpen,
    currentLocale,
    setCurrentLocale,
  } = useStudioStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<"tools" | "qa" | null>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Safe modal openers resilient against HMR / stale client store caching
  const safeOpenVersionHistory = () => {
    if (typeof setIsVersionHistoryModalOpen === "function") {
      setIsVersionHistoryModalOpen(true);
    } else {
      useStudioStore.setState({ isVersionHistoryModalOpen: true });
    }
  };

  const safeOpenAnalytics = () => {
    if (typeof setIsAnalyticsModalOpen === "function") {
      setIsAnalyticsModalOpen(true);
    } else {
      useStudioStore.setState({ isAnalyticsModalOpen: true });
    }
  };

  const safeOpenSubtitles = () => {
    if (typeof setIsSubtitleModalOpen === "function") {
      setIsSubtitleModalOpen(true);
    } else {
      useStudioStore.setState({ isSubtitleModalOpen: true });
    }
  };

  const toggleLocale = () => {
    const nextLocale = currentLocale === "ur" ? "en" : "ur";
    if (typeof setCurrentLocale === "function") {
      setCurrentLocale(nextLocale);
    } else {
      useStudioStore.setState({ currentLocale: nextLocale });
    }
    applyI18nLocale(nextLocale);
  };

  // Safe modal openers resilient against HMR / stale client store caching
  const safeOpenPerformanceHUD = () => {
    if (typeof setIsPerformanceHUDOpen === "function") {
      setIsPerformanceHUDOpen(true);
    } else {
      useStudioStore.setState({ isPerformanceHUDOpen: true });
    }
  };

  // Safe modal openers resilient against HMR / stale client store caching
  const safeOpenWorldBuilder = () => {
    if (typeof setIsWorldBuilderModalOpen === "function") {
      setIsWorldBuilderModalOpen(true);
    } else {
      useStudioStore.setState({ isWorldBuilderModalOpen: true });
    }
  };

  // Safe modal openers resilient against HMR / stale client store caching
  const safeOpenOrchestratorModal = () => {
    if (typeof setIsOrchestratorModalOpen === "function") {
      setIsOrchestratorModalOpen(true);
    } else {
      useStudioStore.setState({ isOrchestratorModalOpen: true });
    }
  };
  const safeOpenContinuityModal = () => {
    if (typeof setIsContinuityModalOpen === "function") {
      setIsContinuityModalOpen(true);
    } else {
      useStudioStore.setState({ isContinuityModalOpen: true });
    }
  };
  const safeOpenAnimationLibrary = () => {
    if (typeof setIsAnimationLibraryOpen === "function") {
      setIsAnimationLibraryOpen(true);
    } else {
      useStudioStore.setState({ isAnimationLibraryOpen: true });
    }
  };
  const safeOpenProjectDashboard = () => {
    if (typeof setIsProjectDashboardOpen === "function") {
      setIsProjectDashboardOpen(true);
    } else {
      useStudioStore.setState({ isProjectDashboardOpen: true });
    }
  };

  const safeOpenAssetManager = () => {
    if (typeof setIsAssetManagerOpen === "function") {
      setIsAssetManagerOpen(true);
    } else {
      useStudioStore.setState({ isAssetManagerOpen: true });
    }
  };

  const safeOpenCameraStudio = () => {
    if (typeof setIsCameraStudioOpen === "function") {
      setIsCameraStudioOpen(true);
    } else {
      useStudioStore.setState({ isCameraStudioOpen: true });
    }
  };

  const safeOpenColorGrading = () => {
    if (typeof setIsColorGradingOpen === "function") {
      setIsColorGradingOpen(true);
    } else {
      useStudioStore.setState({ isColorGradingOpen: true });
    }
  };

  const safeOpenAudioConsole = () => {
    if (typeof setIsAudioConsoleOpen === "function") {
      setIsAudioConsoleOpen(true);
    } else {
      useStudioStore.setState({ isAudioConsoleOpen: true });
    }
  };

  const safeOpenAiAssistant = () => {
    if (typeof setIsAiAssistantOpen === "function") {
      setIsAiAssistantOpen(true);
    } else {
      useStudioStore.setState({ isAiAssistantOpen: true });
    }
  };

  const safeOpenValidationCenter = () => {
    if (typeof setIsValidationCenterOpen === "function") {
      setIsValidationCenterOpen(true);
    } else {
      useStudioStore.setState({ isValidationCenterOpen: true });
    }
  };

  const safeOpenCurveEditor = () => {
    if (typeof setIsCurveEditorOpen === "function") {
      setIsCurveEditorOpen(true);
    } else {
      useStudioStore.setState({ isCurveEditorOpen: true });
    }
  };

  const safeOpenStoryNodeGraph = () => {
    if (typeof setIsStoryNodeGraphOpen === "function") {
      setIsStoryNodeGraphOpen(true);
    } else {
      useStudioStore.setState({ isStoryNodeGraphOpen: true });
    }
  };

  const safeOpenRenderFarm = () => {
    if (typeof setIsRenderFarmOpen === "function") {
      setIsRenderFarmOpen(true);
    } else {
      useStudioStore.setState({ isRenderFarmOpen: true });
    }
  };

  // Global Keyboard Shortcuts (1, 2, 3, 4) for instant workspace tab navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || (document.activeElement as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.key === "1") {
        e.preventDefault();
        setActiveTab("creator");
      } else if (e.key === "2") {
        e.preventDefault();
        setActiveTab("storyboard");
      } else if (e.key === "3") {
        e.preventDefault();
        setActiveTab("player");
      } else if (e.key === "4") {
        e.preventDefault();
        setActiveTab("gallery");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setActiveTab]);

  const navItems: {
    id: StudioTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    hint: string;
  }[] = [
    {
      id: "creator",
      label: "Characters",
      icon: <Users className="w-4 h-4" />,
      hint: "⌨ 1",
    },
    {
      id: "storyboard",
      label: "Story & Scenes",
      icon: <Clapperboard className="w-4 h-4" />,
      badge: scenes.length > 0 ? `${scenes.length}` : undefined,
      hint: "⌨ 2",
    },
    {
      id: "player",
      label: "Watch & Export",
      icon: <Film className="w-4 h-4" />,
      hint: "⌨ 3",
    },
    {
      id: "gallery",
      label: "My Videos",
      icon: <Video className="w-4 h-4" />,
      hint: "⌨ 4",
    },
  ];

  const isLive = health?.status === "healthy";

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-2xl transition-all border-b border-white/[0.08] bg-[#08090E]/90">
      <div className="w-full max-w-[1680px] mx-auto px-3 sm:px-4 xl:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 xl:gap-3 min-w-0">

        {/* ── LEFT: Branding + Format & Collab ── */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
          {/* Animated Studio Logo Emblem */}
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center">
            <div
              className="absolute inset-0 rounded-xl p-[1.5px]"
              style={{
                background: "linear-gradient(135deg, #6366F1, #06B6D4, #8B5CF6, #6366F1)",
                animation: "spin-slow 8s linear infinite",
              }}
            >
              <div className="w-full h-full rounded-[10px] bg-[#08090E]" />
            </div>
            <Sparkles className="w-4 h-4 text-cyan-400 relative z-10 animate-float" />
          </div>

          {/* Studio Title & Format Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 leading-none whitespace-nowrap">
              <span className="font-black text-sm sm:text-base tracking-tight text-white">
                ANIMA<span className="text-cyan-400">3D</span>
              </span>
              <span className="hidden 2xl:inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                PRO 4K
              </span>
            </div>

            {/* Quick Aspect Ratio Toggle Pill */}
            <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
              <button
                onClick={() => setAspectRatio("16:9")}
                className={`flex items-center gap-1 px-1.5 xl:px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  aspectRatio === "16:9"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="16:9 Cinema Landscape Format"
              >
                <Tv className="w-3 h-3" />
                <span>16:9</span>
              </button>
              <button
                onClick={() => setAspectRatio("9:16")}
                className={`flex items-center gap-1 px-1.5 xl:px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  aspectRatio === "9:16"
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="9:16 Shorts/Reels/TikTok Format"
              >
                <Smartphone className="w-3 h-3" />
                <span>9:16</span>
              </button>
            </div>

            {/* Live Studio Collaborator Presence Bar (Phase 1) */}
            <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.08]" title="Live Multi-User Studio Room">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${
                  collaborationStatus === "connected"
                    ? "bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50"
                    : collaborationStatus === "connecting"
                    ? "bg-amber-400 animate-bounce"
                    : "bg-slate-500"
                }`} />
                <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase">
                  {collaborationStatus === "connected" ? "Live" : collaborationStatus}
                </span>
              </div>

              {/* Collaborator Avatars List */}
              <div className="flex items-center -space-x-1.5">
                {(collaborators && collaborators.length > 0 ? collaborators : [
                  { user_id: "local", name: "You", avatar_color: "#4F46E5", role: activeUserRole }
                ]).slice(0, 4).map((c, i) => (
                  <div
                    key={c.user_id || i}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white ring-1 ring-[#08090E] shadow-sm uppercase cursor-default"
                    style={{ backgroundColor: c.avatar_color || "#4F46E5" }}
                    title={`${c.name} (${c.role})`}
                  >
                    {c.name.slice(0, 1)}
                  </div>
                ))}
              </div>

              {/* Role Dropdown */}
              <select
                value={activeUserRole}
                onChange={(e) => setActiveUserRole(e.target.value as any)}
                className="bg-transparent text-[10px] font-bold text-indigo-300 uppercase focus:outline-none cursor-pointer"
                title="Your Studio Role"
              >
                <option value="director" className="bg-slate-900 text-white">Director</option>
                <option value="animator" className="bg-slate-900 text-white">Animator</option>
                <option value="audio" className="bg-slate-900 text-white">Audio</option>
                <option value="viewer" className="bg-slate-900 text-white">Viewer</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── CENTER: Unified Navigation Tabs (Desktop) ── */}
        <nav className="hidden lg:flex items-center p-1 gap-0.5 xl:gap-1 rounded-xl bg-slate-900/80 border border-white/[0.08] shadow-inner min-w-0">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-1.5 px-2 xl:px-2.5 2xl:px-3.5 py-1.5 rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "text-white bg-gradient-to-r from-indigo-600 to-cyan-600 shadow-md shadow-indigo-500/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
                }`}
              >
                {item.icon}
                <span className="text-[11px] xl:text-xs font-bold whitespace-nowrap">{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                      isActive ? "bg-white/20 text-white" : "bg-indigo-500/20 text-indigo-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                <span className={`hidden 2xl:inline text-[9px] font-mono leading-none ${isActive ? "text-cyan-200" : "text-slate-500"}`}>
                  {item.hint}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ── RIGHT: Responsive Unified Studio Toolbar (Zero Clipping) ── */}
        <div ref={dropdownRef} className="flex items-center gap-1 sm:gap-1.5 xl:gap-1.5 shrink-0">

          {/* 1. HERO: Autonomous Production Pipeline Orchestrator */}
          <button
            onClick={safeOpenOrchestratorModal}
            className="flex items-center gap-1.5 px-2 sm:px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 border border-purple-400/50 shadow-md shadow-indigo-950/60 cursor-pointer transition-all duration-150 whitespace-nowrap"
            title="Open Autonomous Production Pipeline Orchestrator (Module 33)"
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 animate-pulse shrink-0" />
            <span className="hidden sm:inline font-extrabold tracking-wide text-xs">Orchestrator</span>
            <span className="rounded bg-amber-400/20 px-1 py-0.2 text-[9px] text-amber-300 font-mono font-black">AI</span>
          </button>

          {/* 2. Studio Tools Dropdown (World, Audio, Color, Camera, Animation, Assets) */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setActiveDropdown(activeDropdown === "tools" ? null : "tools")}
              className={`inline-flex items-center gap-1 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer whitespace-nowrap ${
                activeDropdown === "tools"
                  ? "bg-slate-800 text-white border-cyan-400 shadow-md shadow-cyan-950"
                  : "bg-slate-900/80 text-slate-300 hover:text-white border-white/[0.08] hover:border-slate-600"
              }`}
              title="Studio Creative Modules (World, Audio, Camera, Color, Rigging)"
            >
              <Palette className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="hidden xl:inline 2xl:hidden">Tools</span>
              <span className="hidden 2xl:inline">Studio Tools</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${activeDropdown === "tools" ? "rotate-180" : ""}`} />
            </button>

            {activeDropdown === "tools" && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 w-auto sm:w-64 max-h-[calc(100vh-5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900/98 backdrop-blur-2xl shadow-2xl p-2 z-50 animate-fadeIn space-y-1 text-xs">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-1.5">
                  Creative &amp; Staging Modules
                </div>
                <button
                  onClick={() => { safeOpenWorldBuilder(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">World Builder Studio</div>
                    <div className="text-[10px] text-slate-400">Biome terrains, day/night &amp; vegetation</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenAudioConsole(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Audio Console &amp; SFX</div>
                    <div className="text-[10px] text-slate-400">7-Channel mixer, EQ &amp; Foley</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenColorGrading(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Palette className="w-4 h-4 text-pink-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Color Grading &amp; LUTs</div>
                    <div className="text-[10px] text-slate-400">ACEScg color management &amp; 3D LUTs</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenCameraStudio(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Camera className="w-4 h-4 text-purple-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Optical Camera Studio</div>
                    <div className="text-[10px] text-slate-400">Cinematic framing &amp; continuity</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenAnimationLibrary(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Play className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Animation Library</div>
                    <div className="text-[10px] text-slate-400">Locomotion, gestures &amp; speeds</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenCurveEditor(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Activity className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Curve Editor &amp; Dope Sheet</div>
                    <div className="text-[10px] text-slate-400">Bezier easing &amp; keyframes</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenStoryNodeGraph(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Network className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Story Branching Graph</div>
                    <div className="text-[10px] text-slate-400">Interactive decision branches</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenAssetManager(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Package className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Asset Vault &amp; 3D Models</div>
                    <div className="text-[10px] text-slate-400">GLB/GLTF models, textures &amp; props</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenAiAssistant(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Wand2 className="w-4 h-4 text-purple-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">AI Director Assistant</div>
                    <div className="text-[10px] text-slate-400">Natural-language scene modifications</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenSubtitles(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left border-t border-slate-800/80 pt-2"
                >
                  <Subtitles className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>Subtitles &amp; Captions</span>
                      <span className="px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-mono font-bold">.SRT</span>
                    </div>
                    <div className="text-[10px] text-slate-400">Download timed English/Urdu subtitles</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* 3. QA, History & Analytics Dropdown */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setActiveDropdown(activeDropdown === "qa" ? null : "qa")}
              className={`inline-flex items-center gap-1 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer whitespace-nowrap ${
                activeDropdown === "qa"
                  ? "bg-slate-800 text-white border-amber-400 shadow-md shadow-amber-950"
                  : "bg-slate-900/80 text-slate-300 hover:text-white border-white/[0.08] hover:border-slate-600"
              }`}
              title="Quality Assurance, Analytics & Version History"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden xl:inline 2xl:hidden">QA</span>
              <span className="hidden 2xl:inline">QA &amp; Logs</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${activeDropdown === "qa" ? "rotate-180" : ""}`} />
            </button>

            {activeDropdown === "qa" && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 w-auto sm:w-64 max-h-[calc(100vh-5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900/98 backdrop-blur-2xl shadow-2xl p-2 z-50 animate-fadeIn space-y-1 text-xs">
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-1.5">
                  Auditing &amp; Production Logs
                </div>
                <button
                  onClick={() => { safeOpenContinuityModal(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Continuity Validator</div>
                    <div className="text-[10px] text-slate-400">Prop, scale &amp; character consistency audit</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenValidationCenter(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Pre-Render QA Suite</div>
                    <div className="text-[10px] text-slate-400">Environment diversity &amp; lip-sync checks</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenAnalytics(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Production Analytics &amp; Cost</div>
                    <div className="text-[10px] text-slate-400">GPU hours, AI tokens &amp; budget monitoring</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenVersionHistory(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <History className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Version History &amp; Snapshots</div>
                    <div className="text-[10px] text-slate-400">Scene rollback &amp; non-destructive diffs</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenPerformanceHUD(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Performance HUD &amp; Profiler</div>
                    <div className="text-[10px] text-slate-400">Rolling FPS &amp; draw call metrics</div>
                  </div>
                </button>
                <button
                  onClick={() => { safeOpenRenderFarm(); setActiveDropdown(null); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-800 text-slate-200 transition-colors text-left"
                >
                  <Server className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-100">Cloud Render Farm</div>
                    <div className="text-[10px] text-slate-400">Distributed cloud worker cluster</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* 4. Subtitles Studio Trigger (Desktop Bar; inside drawer below xl) */}
          <button
            onClick={safeOpenSubtitles}
            className="hidden xl:inline-flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 hover:border-cyan-400 transition-all cursor-pointer shadow-sm whitespace-nowrap"
            title="Open Subtitle & Closed Captions Studio (Module 41) - Download .srt"
          >
            <Subtitles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="hidden 2xl:inline font-extrabold tracking-wide">Subtitles</span>
            <span className="px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-mono font-black">CC</span>
          </button>

          {/* 5. Multilingual / Urdu RTL Toggle */}
          <button
            onClick={toggleLocale}
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] hover:border-cyan-400/50 transition-all cursor-pointer whitespace-nowrap"
            title="Toggle Multilingual Interface (English / Urdu RTL)"
          >
            <Languages className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-mono text-[11px] font-bold">{currentLocale === "ur" ? "اردو" : "EN"}</span>
          </button>

          {/* 6. Projects Vault & Settings */}
          <button
            onClick={safeOpenProjectDashboard}
            className="hidden xl:inline-flex p-1.5 2xl:p-2 rounded-xl text-slate-400 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] hover:border-indigo-400/50 transition-all cursor-pointer shrink-0"
            title="Open Projects Dashboard & Vault"
          >
            <FolderKanban className="w-3.5 h-3.5 text-indigo-400" />
          </button>

          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className="hidden xl:inline-flex p-1.5 2xl:p-2 rounded-xl text-slate-400 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] hover:border-cyan-400/50 transition-all cursor-pointer shrink-0"
            title="Studio AI Settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300" />
          </button>

          {/* 7. PRIMARY MASTER EXPORT VIDEO CTA */}
          <button
            onClick={() => setIsExportCenterOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 border border-cyan-400/40 shadow-md shadow-cyan-950 cursor-pointer transition-all duration-150 whitespace-nowrap"
            title="Open 4K Master Video Export Center"
          >
            <Download className="w-3.5 h-3.5 text-white shrink-0" />
            <span className="font-extrabold tracking-wide">Export</span>
            <span className="hidden 2xl:inline font-extrabold">Video</span>
          </button>

          {/* Responsive Navigation & Controls Drawer Toggle (< xl) */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-1.5 sm:p-2 rounded-xl text-slate-300 hover:text-white bg-slate-900/80 border border-white/[0.08] cursor-pointer shrink-0"
            aria-label="Toggle Navigation Menu"
            title="Open Navigation & Studio Controls"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ── Responsive Navigation & Controls Drawer (< xl screens) ── */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-white/[0.08] bg-[#0E131F]/98 backdrop-blur-2xl px-4 py-3 max-h-[calc(100vh-4rem)] overflow-y-auto overscroll-contain space-y-3 animate-fadeIn">
          {/* Primary Navigation Tabs on < lg */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 lg:hidden">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 p-2.5 rounded-lg text-xs font-bold transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white"
                      : "bg-slate-900/60 text-slate-300 border border-white/[0.06]"
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto text-[10px] px-1.5 rounded-full bg-white/15">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Aspect Ratio Switcher on < md */}
          <div className="flex items-center justify-between gap-2 md:hidden bg-white/[0.03] border border-white/[0.08] rounded-xl p-2">
            <span className="text-[11px] font-bold text-slate-300">Aspect Format</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setAspectRatio("16:9")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  aspectRatio === "16:9" ? "bg-indigo-600 text-white" : "text-slate-400 bg-slate-900"
                }`}
              >
                <Tv className="w-3.5 h-3.5" /> 16:9
              </button>
              <button
                onClick={() => setAspectRatio("9:16")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  aspectRatio === "9:16" ? "bg-cyan-600 text-white" : "text-slate-400 bg-slate-900"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> 9:16
              </button>
            </div>
          </div>

          {/* Quick Tools & Utilities Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            <button
              onClick={() => { safeOpenWorldBuilder(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">World Builder</span>
            </button>
            <button
              onClick={() => { safeOpenCameraStudio(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Camera className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="truncate">Camera Studio</span>
            </button>
            <button
              onClick={() => { safeOpenAudioConsole(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Audio Console</span>
            </button>
            <button
              onClick={() => { safeOpenColorGrading(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Palette className="w-4 h-4 text-pink-400 shrink-0" />
              <span className="truncate">Color Grading</span>
            </button>
            <button
              onClick={() => { safeOpenAnimationLibrary(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Play className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">Animation Lib</span>
            </button>
            <button
              onClick={() => { safeOpenSubtitles(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-cyan-500/30 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Subtitles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">Subtitles CC</span>
            </button>
            <button
              onClick={() => { safeOpenProjectDashboard(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <FolderKanban className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="truncate">Projects Vault</span>
            </button>
            <button
              onClick={() => { safeOpenAssetManager(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Package className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">Asset Library</span>
            </button>
            <button
              onClick={() => { safeOpenContinuityModal(); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800 sm:hidden"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">QA Audit</span>
            </button>
            <button
              onClick={() => { toggleLocale(); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Languages className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">{currentLocale === "ur" ? "Language: اردو" : "Language: EN"}</span>
            </button>
            <button
              onClick={() => { setIsSettingsModalOpen(true); setMobileMenuOpen(false); }}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-900/80 border border-white/[0.08] text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Settings className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">AI Settings</span>
            </button>
          </div>

          {/* Drawer Bottom Actions + Role Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${collaborationStatus === "connected" ? "bg-emerald-400" : "bg-slate-500"}`} />
              <select
                value={activeUserRole}
                onChange={(e) => setActiveUserRole(e.target.value as any)}
                className="bg-slate-900 border border-white/[0.08] rounded-lg px-2 py-1 text-[11px] font-bold text-indigo-300 uppercase focus:outline-none"
                aria-label="Collaboration Role"
              >
                <option value="director">Director</option>
                <option value="animator">Animator</option>
                <option value="audio">Audio</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setIsTheaterOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-cyan-600 text-white"
              >
                <Play className="w-3.5 h-3.5" />
                <span>3D Theater</span>
              </button>
              <button
                onClick={() => {
                  setIsExportCenterOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-slate-800 text-slate-200 border border-white/[0.08]"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Export</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
