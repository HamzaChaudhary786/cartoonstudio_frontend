"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useStudioStore } from "@/store/useStudioStore";
import { Scene, BranchChoice } from "@/types/studio";
import { fetchBranchChoices } from "@/lib/api";
import {
  GitBranch,
  Network,
  Plus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  X,
  Play,
  Layers,
  Sparkles,
  Compass,
  ArrowRight,
  Split,
  Film,
  CheckCircle2,
  HelpCircle,
  Cpu,
} from "lucide-react";

interface NodePosition {
  x: number;
  y: number;
}

interface GraphBranch {
  id: string;
  sourceSceneIndex: number;
  choice: BranchChoice;
  targetSceneIndex?: number;
}

export const StoryNodeGraphModal: React.FC = () => {
  const {
    isStoryNodeGraphOpen,
    setIsStoryNodeGraphOpen,
    scenes,
    activeSceneIndex,
    setActiveSceneIndex,
    addScene,
    updateScene,
    projectTitle,
    characters,
  } = useStudioStore();

  const [panOffset, setPanOffset] = useState<NodePosition>({ x: 80, y: 120 });
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [startPanPos, setStartPanPos] = useState<NodePosition>({ x: 0, y: 0 });
  const [selectedNodeIndex, setSelectedNodeIndex] = useState<number | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [isGeneratingBranch, setIsGeneratingBranch] = useState<boolean>(false);
  const [branches, setBranches] = useState<GraphBranch[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isStoryNodeGraphOpen) {
        setIsStoryNodeGraphOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStoryNodeGraphOpen, setIsStoryNodeGraphOpen]);

  // Seed default narrative branch choices if scenes exist and branches is empty
  useEffect(() => {
    if (scenes.length > 0 && branches.length === 0) {
      const defaultBranches: GraphBranch[] = [
        {
          id: "branch-seed-1",
          sourceSceneIndex: 0,
          choice: {
            id: "choice-1",
            title: "Investigate Whispering Ruins",
            description: "Diverge from the main path to explore ancient glowing stone inscriptions.",
            action: "explore",
            environment: "Ancient Ruins",
          },
        },
        {
          id: "branch-seed-2",
          sourceSceneIndex: Math.min(1, scenes.length - 1),
          choice: {
            id: "choice-2",
            title: "Confront Shadow Herald",
            description: "Refuse retreat and stand ground with magical wards drawn in defense.",
            action: "battle",
            environment: "Shadow Realm",
          },
        },
      ];
      setBranches(defaultBranches);
    }
  }, [scenes, branches.length]);

  if (!isStoryNodeGraphOpen) return null;

  // Compute node layouts
  const NODE_WIDTH = 280;
  const NODE_HEIGHT = 160;
  const HORIZONTAL_GAP = 140;

  const getNodePosition = (index: number): NodePosition => {
    const col = index;
    const rowOffset = (index % 2 === 0 ? 0 : 35);
    return {
      x: col * (NODE_WIDTH + HORIZONTAL_GAP),
      y: 100 + rowOffset,
    };
  };

  // Pan Canvas Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only pan if clicking canvas background
    if ((e.target as HTMLElement).closest(".story-node-card") || (e.target as HTMLElement).closest("button")) {
      return;
    }
    setIsPanning(true);
    setStartPanPos({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setPanOffset({
      x: e.clientX - startPanPos.x,
      y: e.clientY - startPanPos.y,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoomScale((prev) => Math.min(2.0, Math.max(0.4, prev * zoomFactor)));
  };

  const handleResetView = () => {
    setPanOffset({ x: 80, y: 120 });
    setZoomScale(1.0);
  };

  const handleCenterOnScene = (index: number) => {
    const pos = getNodePosition(index);
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    setPanOffset({
      x: width / 2 - pos.x * zoomScale - (NODE_WIDTH / 2) * zoomScale,
      y: height / 2 - pos.y * zoomScale - (NODE_HEIGHT / 2) * zoomScale,
    });
    setSelectedNodeIndex(index);
  };

  // Branch Generation via LLM or Local Dramatic Fallback
  const handleCreateBranchChoice = async (sceneIdx: number) => {
    setIsGeneratingBranch(true);
    const scene = scenes[sceneIdx];
    try {
      const summary = projectTitle || "Animated fantasy journey";
      const lastText = scene?.narration_text || "The journey continues.";
      
      const res = await fetchBranchChoices({
        story_summary: summary,
        last_scene_text: lastText,
      }).catch(() => null);

      let newChoice: BranchChoice;
      if (res && res.choices && res.choices.length > 0) {
        newChoice = res.choices[0];
      } else {
        const fallbacks = [
          {
            title: "Uncover Secret Passageway",
            desc: "Discover a hidden moss-covered archway glowing with emerald runes.",
            env: "Mystic Cavern",
            act: "search",
          },
          {
            title: "Summon Arcane Guardian",
            desc: "Channel elemental energy to call an ancient owl spirit for guidance.",
            env: "Sky Sanctuary",
            act: "cast_spell",
          },
          {
            title: "Take The Perilous Bridge",
            desc: "Cross a rickety rope bridge swaying above an abyss of starlight.",
            env: "Starlight Canyon",
            act: "cross_bridge",
          },
        ];
        const pick = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        newChoice = {
          id: `choice-${Date.now()}`,
          title: pick.title,
          description: pick.desc,
          environment: pick.env,
          action: pick.act,
        };
      }

      const newBranch: GraphBranch = {
        id: `branch-${Date.now()}`,
        sourceSceneIndex: sceneIdx,
        choice: newChoice,
      };

      setBranches((prev) => [...prev, newBranch]);
      setSelectedBranchId(newBranch.id);
    } catch {
      // Fallback
      const newBranch: GraphBranch = {
        id: `branch-${Date.now()}`,
        sourceSceneIndex: sceneIdx,
        choice: {
          id: `choice-${Date.now()}`,
          title: "Follow the Phosphorescent Trail",
          description: "Follow floating bioluminescent spores deep into the enchanted thicket.",
          environment: "Luminous Forest",
          action: "follow",
        },
      };
      setBranches((prev) => [...prev, newBranch]);
      setSelectedBranchId(newBranch.id);
    } finally {
      setIsGeneratingBranch(false);
    }
  };

  // Materialize Choice into Consequential Scene Node
  const handleMaterializeConsequentialScene = (branch: GraphBranch) => {
    addScene();
    const newIdx = scenes.length;
    // Customize the newly appended scene with the branch narrative context
    setTimeout(() => {
      updateScene(newIdx, {
        narration_text: `Following the choice to ${branch.choice.title.toLowerCase()}: ${branch.choice.description}`,
        visual_prompt: `3D Pixar style scene set in ${branch.choice.environment || "Enchanted Biome"}, cinematic lighting, expressive character dynamic staging`,
        environment: branch.choice.environment || "Enchanted Grove",
        action: branch.choice.action || "walk",
      });
      // Link branch to target
      setBranches((prev) =>
        prev.map((b) => (b.id === branch.id ? { ...b, targetSceneIndex: newIdx } : b))
      );
      setActiveSceneIndex(newIdx);
      handleCenterOnScene(newIdx);
    }, 50);
  };

  return (
    <div className="fixed inset-0 w-screen h-screen z-[9999] bg-[#07090E]/95 backdrop-blur-2xl flex flex-col text-white animate-in fade-in duration-200 select-none overflow-hidden">
      {/* ── TOP HEADER ── */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between shrink-0 bg-[#0A0D14]/90 z-20">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              Story Node Graph &amp; Narrative Branching Studio
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Non-Linear Screenplay
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Interactive 2D narrative node graph with cubic Bézier story paths, choice forks, and consequential sequel generation.
            </p>
          </div>
        </div>

        {/* Action Controls & Navigation */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              addScene();
              handleCenterOnScene(scenes.length);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
            title="Append a new scene node to the screenplay graph"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene Node
          </button>

          <div className="h-6 w-px bg-white/[0.08]" />

          <button
            onClick={handleResetView}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-300 transition-all cursor-pointer"
            title="Reset Pan & Zoom View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>

          <button
            onClick={() => setIsStoryNodeGraphOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── 2D INFINITE CANVAS VIEWPORT ── */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        className={`relative flex-1 w-full h-full bg-[#080A10] overflow-hidden ${
          isPanning ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Subtle Background Grid Pattern */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.25) 1px, transparent 0)`,
            backgroundSize: `${32 * zoomScale}px ${32 * zoomScale}px`,
            backgroundPosition: `${panOffset.x}px ${panOffset.y}px`,
          }}
        />

        {/* SVG Bezier Connectors Layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-0"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="seqLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="branchLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EC4899" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0.9" />
            </linearGradient>
            <marker
              id="arrow-cyan"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#06B6D4" />
            </marker>
            <marker
              id="arrow-purple"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#A855F7" />
            </marker>
          </defs>

          {/* Sequential Connectors between Scene i and Scene i+1 */}
          {scenes.map((_, idx) => {
            if (idx === scenes.length - 1) return null;
            const posA = getNodePosition(idx);
            const posB = getNodePosition(idx + 1);

            const startX = panOffset.x + (posA.x + NODE_WIDTH) * zoomScale;
            const startY = panOffset.y + (posA.y + NODE_HEIGHT / 2) * zoomScale;
            const endX = panOffset.x + posB.x * zoomScale;
            const endY = panOffset.y + (posB.y + NODE_HEIGHT / 2) * zoomScale;

            const dx = (endX - startX) * 0.5;
            const d = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;

            return (
              <g key={`seq-connector-${idx}`}>
                <path
                  d={d}
                  fill="none"
                  stroke="url(#seqLineGrad)"
                  strokeWidth={3 * zoomScale}
                  markerEnd="url(#arrow-cyan)"
                  className="transition-all duration-75"
                />
                {/* Flow glow pulse */}
                <path
                  d={d}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth={1.5 * zoomScale}
                  strokeDasharray="8 8"
                  strokeDashoffset="-16"
                  opacity={0.6}
                />
              </g>
            );
          })}

          {/* Branch Connectors from Scenes to Branch Cards or Sequels */}
          {branches.map((b) => {
            const posA = getNodePosition(b.sourceSceneIndex);
            const startX = panOffset.x + (posA.x + NODE_WIDTH * 0.7) * zoomScale;
            const startY = panOffset.y + (posA.y + NODE_HEIGHT) * zoomScale;

            let endX: number;
            let endY: number;

            if (b.targetSceneIndex !== undefined && scenes[b.targetSceneIndex]) {
              const posB = getNodePosition(b.targetSceneIndex);
              endX = panOffset.x + (posB.x + NODE_WIDTH * 0.3) * zoomScale;
              endY = panOffset.y + posB.y * zoomScale;
            } else {
              // Placed directly below the parent scene card
              endX = panOffset.x + (posA.x + 30) * zoomScale;
              endY = panOffset.y + (posA.y + NODE_HEIGHT + 70) * zoomScale;
            }

            const dy = Math.abs(endY - startY) * 0.5;
            const d = `M ${startX} ${startY} C ${startX} ${startY + dy}, ${endX} ${endY - dy}, ${endX} ${endY}`;

            return (
              <g key={`branch-line-${b.id}`}>
                <path
                  d={d}
                  fill="none"
                  stroke="url(#branchLineGrad)"
                  strokeWidth={2.5 * zoomScale}
                  strokeDasharray="6 4"
                  markerEnd="url(#arrow-purple)"
                />
              </g>
            );
          })}
        </svg>

        {/* Interactive Transform Container for Nodes */}
        <div
          className="absolute inset-0 origin-top-left pointer-events-none"
          style={{
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomScale})`,
          }}
        >
          {/* Render Scene Nodes */}
          {scenes.map((scene, idx) => {
            const pos = getNodePosition(idx);
            const isActive = activeSceneIndex === idx;
            const isSelected = selectedNodeIndex === idx;

            return (
              <div
                key={`scene-node-${idx}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedNodeIndex(idx);
                }}
                className={`story-node-card absolute pointer-events-auto rounded-2xl p-4 transition-shadow duration-150 border ${
                  isActive
                    ? "bg-[#111624] border-cyan-400 shadow-xl shadow-cyan-500/20 ring-1 ring-cyan-400/50"
                    : isSelected
                    ? "bg-[#0E121B] border-indigo-500 shadow-lg shadow-indigo-500/20"
                    : "bg-[#0C0F17]/90 border-white/[0.1] hover:border-white/[0.2]"
                }`}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${NODE_WIDTH}px`,
                  minHeight: `${NODE_HEIGHT}px`,
                }}
              >
                {/* Node Top Meta */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        isActive
                          ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                          : "bg-white/[0.06] text-slate-300"
                      }`}
                    >
                      Scene #{idx + 1}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {scene.duration_seconds || 3.5}s
                    </span>
                  </div>

                  <span className="text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                    {scene.environment || "Stage"}
                  </span>
                </div>

                {/* Node Narration Preview */}
                <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed mb-3">
                  {scene.narration_text || "Visual action and choreography beat without narration."}
                </p>

                {/* Staging / Shot / Character Badges */}
                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <span className="text-[9px] font-mono bg-white/[0.04] text-slate-400 px-1.5 py-0.5 rounded border border-white/[0.06]">
                    {scene.camera_movement || "cinematic_pan"}
                  </span>
                  <span className="text-[9px] font-mono bg-white/[0.04] text-slate-400 px-1.5 py-0.5 rounded border border-white/[0.06]">
                    {scene.time_of_day || "day"}
                  </span>
                </div>

                {/* Node Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[10px]">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSceneIndex(idx);
                    }}
                    className={`flex items-center gap-1 px-2 py-1 rounded font-bold transition-all cursor-pointer ${
                      isActive
                        ? "bg-cyan-500 text-black font-extrabold"
                        : "text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08]"
                    }`}
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    {isActive ? "Active View" : "Jump Here"}
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreateBranchChoice(idx);
                    }}
                    disabled={isGeneratingBranch}
                    className="flex items-center gap-1 text-pink-400 hover:text-pink-300 hover:bg-pink-500/10 px-2 py-1 rounded font-semibold transition-all cursor-pointer disabled:opacity-50"
                    title="Generate an AI narrative choice path from this climax"
                  >
                    <Split className="w-3 h-3" />
                    Fork Branch
                  </button>
                </div>
              </div>
            );
          })}

          {/* Render Narrative Branch Choice Cards */}
          {branches.map((b) => {
            const posA = getNodePosition(b.sourceSceneIndex);
            const isSelected = selectedBranchId === b.id;
            const isResolved = b.targetSceneIndex !== undefined;

            return (
              <div
                key={`branch-card-${b.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBranchId(b.id);
                }}
                className={`story-node-card absolute pointer-events-auto rounded-xl p-3.5 border transition-all duration-150 ${
                  isSelected
                    ? "bg-[#181122] border-pink-400 shadow-xl shadow-pink-500/20 ring-1 ring-pink-400/50"
                    : isResolved
                    ? "bg-[#100D16]/90 border-purple-500/30"
                    : "bg-[#120E1A]/90 border-pink-500/20 hover:border-pink-500/50"
                }`}
                style={{
                  left: `${posA.x + 20}px`,
                  top: `${posA.y + NODE_HEIGHT + 70}px`,
                  width: `${NODE_WIDTH - 40}px`,
                }}
              >
                {/* Branch Header */}
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-pink-500/20">
                  <div className="flex items-center gap-1.5 text-pink-400 text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    Narrative Choice
                  </div>
                  {isResolved ? (
                    <span className="flex items-center gap-1 text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Linked
                    </span>
                  ) : (
                    <span className="text-[9px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
                      Pending Sequel
                    </span>
                  )}
                </div>

                {/* Choice Title & Desc */}
                <div className="text-xs font-bold text-white mb-1">
                  {b.choice.title}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug mb-3">
                  {b.choice.description}
                </p>

                {/* Materialize / Branch Actions */}
                {!isResolved ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMaterializeConsequentialScene(b);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold text-[10px] shadow-sm shadow-pink-600/30 transition-all cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                    Generate Consequential Scene
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (b.targetSceneIndex !== undefined) {
                        setActiveSceneIndex(b.targetSceneIndex);
                        handleCenterOnScene(b.targetSceneIndex);
                      }
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 font-semibold text-[10px] transition-all cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3 text-cyan-400" />
                    Go to Scene #{(b.targetSceneIndex ?? 0) + 1}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* ── BOTTOM FLOATING CANVAS CONTROLS ── */}
        <div className="absolute bottom-6 right-6 z-30 flex items-center gap-2 p-1.5 rounded-xl bg-[#0D1017]/90 border border-white/[0.1] shadow-2xl backdrop-blur-md">
          <button
            onClick={() => setZoomScale((z) => Math.max(0.4, z - 0.15))}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono font-bold text-slate-300 px-2 min-w-[50px] text-center">
            {Math.round(zoomScale * 100)}%
          </span>

          <button
            onClick={() => setZoomScale((z) => Math.min(2.0, z + 0.15))}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-white/[0.1]" />

          <button
            onClick={handleResetView}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            title="Center Canvas"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* ── BOTTOM LEFT STATUS & STATS ── */}
        <div className="absolute bottom-6 left-6 z-30 hidden sm:flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#0D1017]/90 border border-white/[0.1] text-xs text-slate-400 backdrop-blur-md">
          <div className="flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-bold text-white">{scenes.length}</span> Scenes
          </div>
          <div className="h-3 w-px bg-white/[0.1]" />
          <div className="flex items-center gap-1.5">
            <Split className="w-3.5 h-3.5 text-pink-400" />
            <span className="font-bold text-white">{branches.length}</span> Choice Branches
          </div>
          <div className="h-3 w-px bg-white/[0.1]" />
          <div className="text-[11px] text-slate-500">
            Click &amp; Drag to Pan • Wheel to Zoom
          </div>
        </div>
      </div>
    </div>
  );
};
