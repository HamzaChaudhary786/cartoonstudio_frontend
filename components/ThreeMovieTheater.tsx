"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { OutlinePass } from "three/examples/jsm/postprocessing/OutlinePass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { SplineMotionPath, createPresetSplinePath } from "@/lib/threeSplinePath";
import { applyRigIK, IKTargetPose } from "@/lib/threeIKSolver";
import { AnimationStateMachine } from "@/lib/threeAnimationStateMachine";
import { ThreePhysicsEngine } from "@/lib/threePhysicsEngine";
import {
  createColorGradingShaderPass,
  syncColorGradingShaderPass,
  evaluateBezierChannelAtTime,
  applySubMeshMaterialOverrides,
} from "@/lib/threePostProcessing";
import { foleyAudioEngine } from "@/lib/threeFoleyAudio";
import { useStudioStore } from "@/store/useStudioStore";
import {
  getAssetUrl,
  generateSceneAudio,
  startFrameRender,
  uploadFrameChunk,
  finishFrameRender,
} from "@/lib/api";
import {
  buildCartoonCharacter3D,
  buildEnvironment3D,
  animateDuoCharacters3D,
  animateMultiCharacterStage3D,
  StageRoster3D,
  updateCameraDuo3D,
  updateCameraMultiStage3D,
  applyStudioEnvironment3D,
  getEnvironmentLightingConfig,
  resolveVisualDirectives,
  resolveScenePhaseActions,
  CharacterRig3D,
  World3D,
  resetRigToDefaultPose,
  sampleDialogueVisemeAtTime,
  applySkeletalClipOverride,
  VisemeClass,
} from "@/lib/threeCartoonEngine";
import { preloadAiSceneImages, enrichSceneCameraChoreography } from "@/lib/aiCinemaCompositor";
import { resolveSceneCharacters, isStructuralToken } from "@/lib/sceneCast";
import { Scene, SubtitleWord, Character } from "@/types/studio";
import {
  Play,
  Pause,
  RotateCcw,
  Film,
  X,
  Download,
  Volume2,
  VolumeX,
  Sparkles,
  SkipForward,
  Users,
  Camera,
  Palette,
  MonitorPlay,
  RectangleHorizontal,
  Magnet,
  Crosshair,
  Waypoints,
  Hand,
  Eye,
} from "lucide-react";

function isVisualOrNarratorSpeechLine(
  line:
    | {
        speaker?: string | null;
        speaker_id?: string | null;
        speaker_name?: string | null;
        character_id?: string | null;
        lip_sync_target_id?: string | null;
        text?: string | null;
      }
    | null
    | undefined,
  scene?: Pick<Scene, "visual_prompt" | "visual_cue"> | null
): boolean {
  if (!line) return true;
  const spkClean = (line.speaker || "").toLowerCase().trim();
  const spkIdClean = (line.speaker_id || "").toLowerCase().trim();
  const spkNameClean = (line.speaker_name || "").toLowerCase().trim();
  const charIdClean = (line.character_id || "").toLowerCase().trim();
  const lipIdClean = (line.lip_sync_target_id || "").toLowerCase().trim();
  const txtNorm = (line.text || "").replace(/\s+/g, " ").trim().toLowerCase();
  const visNorm = `${scene?.visual_cue || ""} ${scene?.visual_prompt || ""}`
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  return Boolean(
    !txtNorm ||
      spkIdClean === "narrator" ||
      spkIdClean === "all_characters" ||
      charIdClean === "narrator" ||
      lipIdClean === "narrator" ||
      spkClean === "narrator" ||
      spkClean.includes("narrator") ||
      spkNameClean.includes("narrator") ||
      spkNameClean.includes("storyteller") ||
      spkNameClean.includes("voiceover") ||
      spkNameClean.includes("visual") ||
      spkNameClean.includes("background") ||
      spkNameClean.includes("lighting") ||
      spkNameClean.includes("camera") ||
      spkNameClean.includes("director") ||
      spkNameClean.includes("ending") ||
      (!line.lip_sync_target_id && !line.character_id) ||
      (txtNorm.length > 15 && visNorm.includes(txtNorm))
  );
}

function computeMouthFromWords(words: SubtitleWord[] | undefined, tCurr: number): number {
  const sample = sampleDialogueVisemeAtTime(words, tCurr);
  if (!words || words.length === 0) {
    const cadence = Math.abs(Math.sin(tCurr * 11.5));
    return Math.min(1, Math.max(0.18, sample.mouthOpen * 0.6 + cadence * 0.35));
  }
  return sample.mouthOpen;
}

function drawSubtitlesOnCanvas(
  ctx: CanvasRenderingContext2D,
  words: SubtitleWord[] | undefined,
  tCurr: number,
  width: number,
  height: number,
  speakerName?: string,
  speakerRole?: "hero" | "companion" | "narrator"
) {
  if (!words || words.length === 0) return;
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (tCurr >= words[i].start && tCurr <= words[i].end) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) {
    for (let i = 0; i < words.length; i++) {
      if (tCurr < words[i].start) {
        if (i > 0 && tCurr - words[i - 1].end < 0.7) activeIdx = i - 1;
        break;
      }
    }
  }
  if (activeIdx === -1 && tCurr <= words[words.length - 1].end + 0.4) {
    activeIdx = words.length - 1;
  }
  if (activeIdx === -1) return;

  // Smooth fade in/out based on proximity to active word timing
  const activeWord = words[activeIdx];
  let fadeAlpha = 1.0;
  const fadeDur = 0.18;
  if (activeWord) {
    if (tCurr < activeWord.start) {
      fadeAlpha = Math.min(1, (fadeDur - (activeWord.start - tCurr)) / fadeDur);
    } else if (tCurr > activeWord.end) {
      fadeAlpha = Math.max(0, 1 - (tCurr - activeWord.end) / fadeDur);
    }
  }
  if (fadeAlpha <= 0.02) return;

  const isPortrait = height > width;
  const phraseLen = isPortrait ? 2 : 4;
  const start = Math.floor(activeIdx / phraseLen) * phraseLen;
  const phrase = words.slice(start, Math.min(words.length, start + phraseLen));
  const rawPhrase = phrase.map((w) => w.word).join(" ");
  const hasUrdu = /[\u0600-\u06FF]/.test(rawPhrase);

  // Professional cinematic font: Space Grotesk 700 32px scaled to canvas width
  const baseFontSize = Math.round(width * 0.0333); // ~32px at 960px wide
  const fontSize = Math.max(18, Math.min(hasUrdu ? Math.round(height * 0.046) : baseFontSize, 46));
  const fontStr = hasUrdu
    ? `700 ${fontSize}px "Noto Nastaliq Urdu", "Segoe UI", Tahoma, sans-serif`
    : `700 ${fontSize}px "Space Grotesk", system-ui, -apple-system, sans-serif`;
  ctx.font = fontStr;
  ctx.textBaseline = "middle";

  // Speaker color mapping
  const speakerColor =
    speakerRole === "companion" ? "#FBBF24" :
    speakerRole === "narrator" ? "#C084FC" : "#67E8F9";

  const padX = Math.round(fontSize * 0.75);
  const padY = Math.round(fontSize * 0.44);
  const lineH = Math.round(fontSize * 1.35);

  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  if (hasUrdu) {
    const rawWordsText = rawPhrase;
    const measuredW = ctx.measureText(rawWordsText).width;
    const fullWidth = Math.min(width * 0.88, measuredW);
    const boxW = fullWidth + padX * 2;
    const boxX = (width - boxW) / 2;
    const boxY = Math.round(height * 0.90 - (fontSize + padY * 2));

    ctx.beginPath();
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    (ctx as any).roundRect(boxX, boxY, boxW, fontSize + padY * 2, 12);
    ctx.fill();

    const textY = boxY + (fontSize + padY * 2) / 2;
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 4;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeText(rawWordsText, width / 2, textY, width * 0.84);
    ctx.fillText(rawWordsText, width / 2, textY, width * 0.84);
  } else {
    // Multi-line word wrapping engine for English/Latin text
    const spaceW = ctx.measureText(" ").width;
    const maxLineContentW = width * 0.84 - padX * 2;

    interface SubtitleItem {
      wordText: string;
      isActive: boolean;
      w: number;
    }

    const items: SubtitleItem[] = phrase.map((w, wi) => ({
      wordText: w.word.toUpperCase(),
      isActive: start + wi === activeIdx,
      w: ctx.measureText(w.word.toUpperCase()).width,
    }));

    const lines: SubtitleItem[][] = [];
    let curLine: SubtitleItem[] = [];
    let curLineW = 0;

    for (const item of items) {
      const itemWWithSpace = curLine.length > 0 ? spaceW + item.w : item.w;
      if (curLine.length > 0 && curLineW + itemWWithSpace > maxLineContentW) {
        lines.push(curLine);
        curLine = [item];
        curLineW = item.w;
      } else {
        curLine.push(item);
        curLineW += itemWWithSpace;
      }
    }
    if (curLine.length > 0) {
      lines.push(curLine);
    }

    // Calculate maximum width across all wrapped lines
    const lineTotals = lines.map((ln) => {
      let wSum = 0;
      for (let i = 0; i < ln.length; i++) {
        wSum += ln[i].w + (i > 0 ? spaceW : 0);
      }
      return wSum;
    });
    const maxContentW = Math.max(...lineTotals, 10);
    const boxW = Math.min(width * 0.88, maxContentW + padX * 2);
    const boxX = (width - boxW) / 2;
    const totalPillH = lines.length * lineH + padY * 2;
    const pillY = Math.round(height * 0.90 - totalPillH);

    // Draw speaker name badge above subtitle pill if present
    if (speakerName) {
      const labelFontSize = Math.round(fontSize * 0.60);
      ctx.font = `600 ${labelFontSize}px "Space Grotesk", system-ui, sans-serif`;
      const labelText = speakerName.toUpperCase();
      const labelW = ctx.measureText(labelText).width + padX * 1.5;
      const labelX = (width - labelW) / 2;
      const labelH = labelFontSize + padY;
      const labelY = pillY - labelH - 4;

      ctx.beginPath();
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      (ctx as any).roundRect(labelX, labelY, labelW, labelH, 8);
      ctx.fill();

      ctx.fillStyle = speakerColor;
      ctx.textAlign = "center";
      ctx.fillText(labelText, width / 2, labelY + labelH / 2);
      ctx.font = fontStr;
    }

    // Main subtitle pill background
    ctx.beginPath();
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    (ctx as any).roundRect(boxX, pillY, boxW, totalPillH, 12);
    ctx.fill();

    // Render each line centered
    ctx.textAlign = "left";
    for (let li = 0; li < lines.length; li++) {
      const lineItems = lines[li];
      const lineW = lineTotals[li];
      let currX = (width - lineW) / 2;
      const lineCenterY = pillY + padY + (li + 0.5) * lineH;

      for (const item of lineItems) {
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 4;
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#000000";
        ctx.fillStyle = item.isActive ? "#FDE047" : "#FFFFFF";
        ctx.strokeText(item.wordText, currX, lineCenterY);
        ctx.fillText(item.wordText, currX, lineCenterY);
        currX += item.w + spaceW;
      }
    }
  }

  ctx.restore();
}

function drawCinemaLetterbox(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const barH = Math.round(height * 0.085);
  ctx.save();
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, barH);
  ctx.fillRect(0, height - barH, width, barH);
  ctx.restore();
}

function drawIntroCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  title: string,
  subtitle: string,
  progress: number
) {
  const fadeAlpha =
    progress < 0.25 ? progress / 0.25 : progress > 0.78 ? Math.max(0, (1 - progress) / 0.22) : 1;

  ctx.save();
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    width * 0.05,
    width * 0.5,
    height * 0.5,
    width * 0.75
  );
  grad.addColorStop(0, "#312E81");
  grad.addColorStop(0.55, "#1E1B4B");
  grad.addColorStop(1, "#020617");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = fadeAlpha;
  // Golden decorative double film border
  ctx.strokeStyle = "rgba(250, 204, 21, 0.58)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Subtle glowing stars
  for (let i = 0; i < 32; i++) {
    const sx = ((i * 197 + 83) % (width - 120)) + 60;
    const sy = ((i * 131 + 47) % (height - 120)) + 60;
    ctx.fillStyle = i % 2 === 0 ? "rgba(253, 224, 71, 0.75)" : "rgba(125, 211, 252, 0.65)";
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(height * 0.024)}px system-ui, sans-serif`;
  ctx.fillStyle = "#38BDF8";
  ctx.fillText("HYBRID 3D ANIMATION STUDIO PRESENTS", width / 2, height * 0.31);

  const mainTitle = (title || "3D Animated Story").toUpperCase();
  const titleFont = Math.round(height * 0.068);
  ctx.font = `900 ${titleFont}px Georgia, "Times New Roman", serif`;
  ctx.shadowColor = "rgba(250, 204, 21, 0.65)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#FEF08A";
  ctx.fillText(mainTitle, width / 2, height * 0.45, width * 0.82);

  ctx.shadowBlur = 10;
  ctx.font = `italic 600 ${Math.round(height * 0.036)}px Georgia, serif`;
  ctx.fillStyle = "#BAE6FD";
  ctx.fillText(subtitle || "Starring Your 3D Cast", width / 2, height * 0.58, width * 0.78);
  ctx.restore();
}

function drawOutroCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  endingLine: string,
  progress: number
) {
  ctx.save();
  const bgAlpha = Math.min(1, progress / 0.35);
  ctx.fillStyle = `rgba(2, 6, 23, ${bgAlpha})`;
  ctx.fillRect(0, 0, width, height);

  const textAlpha = Math.max(0, Math.min(1, (progress - 0.22) / 0.35));
  ctx.globalAlpha = textAlpha;
  ctx.strokeStyle = "rgba(250, 204, 21, 0.50)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(250, 204, 21, 0.7)";
  ctx.shadowBlur = 26;
  ctx.font = `900 ${Math.round(height * 0.088)}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = "#FEF08A";
  ctx.fillText("THE END", width / 2, height * 0.46);

  ctx.shadowBlur = 8;
  ctx.font = `italic 600 ${Math.round(height * 0.032)}px Georgia, serif`;
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(endingLine || "Crafted in Hybrid 3D Cast Studio", width / 2, height * 0.57, width * 0.80);
  ctx.restore();
}

function drawChannelWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  channelName: string = "Zunivo Studio",
  handle: string = "@TheZunivoStudio",
  position: "top_right" | "top_left" = "top_right",
  isPortrait: boolean = false
) {
  const scale = width / (isPortrait ? 1080 : 1920);
  const s = Math.max(0.5, Math.min(1.0, scale));

  const titleSize = Math.round(14 * s);
  const handleSize = Math.round(10 * s);
  const iconSize = Math.round(18 * s);
  const padX = Math.round(10 * s);
  const padY = Math.round(6 * s);

  ctx.save();
  ctx.font = `bold ${titleSize}px 'Space Grotesk', system-ui, Arial, sans-serif`;
  const titleMetrics = ctx.measureText(channelName);
  const wTitle = titleMetrics.width;

  ctx.font = `600 ${handleSize}px 'Space Grotesk', system-ui, Arial, sans-serif`;
  const handleMetrics = ctx.measureText(handle);
  const wHandle = handleMetrics.width;

  const textW = Math.max(wTitle, wHandle);
  const badgeW = padX * 2 + iconSize + Math.round(8 * s) + textW;
  const badgeH = padY * 2 + titleSize + handleSize + Math.round(3 * s);

  const marginX = Math.round((isPortrait ? 28 : 32) * s);
  const marginY = Math.round((isPortrait ? 42 : 24) * s);

  const bx = position === "top_left" ? marginX : width - badgeW - marginX;
  const by = marginY;
  const radius = Math.round(10 * s);

  // Subtle frosted dark pill background (40–50% opacity)
  ctx.fillStyle = "rgba(10, 15, 30, 0.45)";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.beginPath();
  if ((ctx as any).roundRect) {
    (ctx as any).roundRect(bx, by, badgeW, badgeH, radius);
  } else {
    ctx.rect(bx, by, badgeW, badgeH);
  }
  ctx.fill();
  ctx.stroke();

  // Studio icon box
  const ix = bx + padX;
  const iy = by + Math.round((badgeH - iconSize) / 2);
  const iconRadius = Math.round(5 * s);
  ctx.fillStyle = "rgba(239, 68, 68, 0.55)";
  ctx.strokeStyle = "rgba(244, 114, 182, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  if ((ctx as any).roundRect) {
    (ctx as any).roundRect(ix, iy, iconSize, iconSize, iconRadius);
  } else {
    ctx.rect(ix, iy, iconSize, iconSize);
  }
  ctx.fill();
  ctx.stroke();

  // Play triangle
  const tp = Math.round(5 * s);
  ctx.fillStyle = "rgba(255, 255, 255, 0.70)";
  ctx.beginPath();
  ctx.moveTo(ix + tp + 1, iy + tp);
  ctx.lineTo(ix + iconSize - tp + 2, iy + iconSize / 2);
  ctx.lineTo(ix + tp + 1, iy + iconSize - tp);
  ctx.closePath();
  ctx.fill();

  // Text labels
  const tx = ix + iconSize + Math.round(8 * s);
  const ty1 = by + padY + titleSize * 0.82;
  const ty2 = ty1 + handleSize + Math.round(2 * s);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Channel Name (white at ~55% opacity)
  ctx.font = `bold ${titleSize}px 'Space Grotesk', system-ui, Arial, sans-serif`;
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.fillText(channelName, tx, ty1);

  // Handle (Cyan at ~50% opacity)
  ctx.font = `600 ${handleSize}px 'Space Grotesk', system-ui, Arial, sans-serif`;
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 2;
  ctx.fillStyle = "rgba(56, 189, 248, 0.50)";
  ctx.fillText(handle, tx, ty2);

  ctx.restore();
}

export const ThreeMovieTheater: React.FC = () => {
  const {
    isTheaterOpen,
    setIsTheaterOpen,
    scenes,
    activeCharacter,
    companionCharacter,
    characters,
    storyCast,
    aspectRatio,
    projectTitle,
    endingText,
    voiceId,
    companionVoiceId,
    narratorVoiceId,
    backgroundMusic,
    includeSubtitles,
    subtitleStyle,
    setSubtitleStyle,
    hybridBackdropMode,
    setHybridBackdropMode,
    exportQuality,
    setExportQuality,
    cinemaFilter,
    setCinemaFilter,
    enableLetterbox,
    setEnableLetterbox,
    updateScene,
    playVideoUrl,
    loadGallery,
    watermarkEnabled,
    watermarkChannelName,
    watermarkHandle,
    watermarkPosition,
    renderStyle,
    setRenderStyle,
  } = useStudioStore();

  const activeWatermarkEnabled = watermarkEnabled ?? true;
  const activeChannelName = watermarkChannelName || "Zunivo Studio";
  const activeHandle = watermarkHandle || "@TheZunivoStudio";
  const activePosition = watermarkPosition || "top_right";

  const mountRef = useRef<HTMLDivElement | null>(null);
  const aiImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const backdropMeshRef = useRef<THREE.Mesh | null>(null);
  const backdropTexCacheRef = useRef<Map<string, THREE.Texture>>(new Map());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const msaaTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const threeSceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rigRef = useRef<CharacterRig3D | null>(null);
  const companionRigRef = useRef<CharacterRig3D | null>(null);
  const stageRosterRef = useRef<StageRoster3D>(new Map());
  const activeHeroIdRef = useRef<string | null>(null);
  const activeCompIdRef = useRef<string | null>(null);
  const syncSceneCharactersRef = useRef<((hero: Character | null, comp: Character | null, activeScene?: Scene, poolChars?: Character[]) => void) | null>(null);
  const worldRef = useRef<World3D | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const frontFillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const sunBasePosRef = useRef<[number, number, number]>([6, 10, 6]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const gtaoPassRef = useRef<GTAOPass | null>(null);
  const bokehPassRef = useRef<BokehPass | null>(null);
  const outlinePassRef = useRef<OutlinePass | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const colorGradingPassRef = useRef<ShaderPass | null>(null);
  const physicsEngineRef = useRef<ThreePhysicsEngine | null>(null);
  const physicsTrackStateRef = useRef<{ lastSceneIdx: number; lastT: number }>({ lastSceneIdx: -1, lastT: 0 });
  const enableGTAORef = useRef<boolean>(true);
  const enableBokehRef = useRef<boolean>(true);

  // 3D Runtime Transform Gizmo, IK Targets & Staging
  const transformControlsRef = useRef<TransformControls | null>(null);
  const transformHelperRef = useRef<THREE.Object3D | null>(null);
  const [isGizmoActive, setIsGizmoActive] = useState<boolean>(false);
  const [gizmoMode, setGizmoMode] = useState<"translate" | "rotate" | "scale">("translate");
  const [gizmoTarget, setGizmoTarget] = useState<"hero" | "companion">("hero");
  const [stagingTarget, setStagingTarget] = useState<
    "hero" | "companion" | "hero_hand_r" | "hero_hand_l" | "hero_look_at" | "spline_waypoint"
  >("hero");
  const [isGridSnapEnabled, setIsGridSnapEnabled] = useState<boolean>(false);
  const [selectedWaypointIndex, setSelectedWaypointIndex] = useState<number>(0);
  const [waypointCount, setWaypointCount] = useState<number>(4);
  const [gizmoCoords, setGizmoCoords] = useState<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });
  const [stagingSavedToast, setStagingSavedToast] = useState<string>("");

  // Spline & IK runtime refs
  const splinePathRef = useRef<SplineMotionPath | null>(null);
  const splineEvalCacheRef = useRef<Map<string, SplineMotionPath>>(new Map());
  const activeIKPoseRef = useRef<IKTargetPose>({});
  const ikHelpersRef = useRef<Map<string, THREE.Mesh>>(new Map());

  const applySceneSplineAndClipOverrides = (
    sc: Scene,
    heroRig: CharacterRig3D | null,
    progressVal: number,
    dtSec: number
  ) => {
    if (!heroRig) return;
    const wp = sc.spline_waypoints;
    if (wp && wp.length >= 2) {
      const key = `${sc.scene_index}_${JSON.stringify(wp)}`;
      let sp = splineEvalCacheRef.current.get(key);
      if (!sp) {
        sp = new SplineMotionPath(wp);
        splineEvalCacheRef.current.set(key, sp);
      }
      const smp = sp.sample(progressVal);
      heroRig.root.position.set(smp.position.x, Math.max(0, heroRig.root.position.y + smp.position.y), smp.position.z);
      heroRig.root.rotation.y = smp.headingRad;
      heroRig.root.rotation.z = smp.bankRad * 0.45;
    }

    const lib = useStudioStore.getState();
    const hasLibOverride = Boolean(lib.selectedAnimationClip || lib.blendTrackBId);
    (heroRig as any)._libraryClipOverrideActive = hasLibOverride;
    if (hasLibOverride) {
      applySkeletalClipOverride(
        heroRig,
        lib.selectedAnimationClip?.clip_id || sc.action || "walk",
        lib.animationPlaybackSpeed || 1.0,
        lib.blendTrackBId || undefined,
        lib.blendRatio ?? 0.5,
        dtSec
      );
    }
  };

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [lineTime, setLineTime] = useState(0);
  const [liveCameraShot, setLiveCameraShot] = useState<string>("auto");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState("");
  const [, setRerenderTick] = useState(0);
  const isExportingRef = useRef(false);
  const liveCameraShotRef = useRef(liveCameraShot);
  const hybridBackdropRef = useRef(hybridBackdropMode);
  const cinemaFilterRef = useRef(cinemaFilter);
  const renderStyleRef = useRef(renderStyle);
  useEffect(() => {
    renderStyleRef.current = renderStyle;
    if (outlinePassRef.current) {
      outlinePassRef.current.enabled = renderStyle === "comic_ink";
    }
  }, [renderStyle]);

  const updateDynamicShadowTracking = (
    sun: THREE.DirectionalLight | null,
    heroRig: CharacterRig3D | null,
    compRig: CharacterRig3D | null
  ) => {
    if (!sun) return;
    let midX = 0;
    let midZ = 0;
    let count = 0;
    if (heroRig && heroRig.root.visible) {
      midX += heroRig.root.position.x;
      midZ += heroRig.root.position.z;
      count++;
    }
    if (compRig && compRig.root.visible) {
      midX += compRig.root.position.x;
      midZ += compRig.root.position.z;
      count++;
    }
    if (count > 0) {
      midX /= count;
      midZ /= count;
    }
    const [bx, by, bz] = sunBasePosRef.current;
    sun.position.set(midX + bx, by, midZ + bz);
    sun.target.position.set(midX, 0.5, midZ);
    sun.target.updateMatrixWorld();
  };

  const updateBokehAndOutlinePass = (
    cam: THREE.PerspectiveCamera,
    sc: Scene,
    heroRig: CharacterRig3D | null,
    compRig: CharacterRig3D | null,
    duoSpeaker: "hero" | "companion" | "narrator" | "none",
    shotPreset: string
  ) => {
    if (outlinePassRef.current) {
      outlinePassRef.current.enabled = useStudioStore.getState().renderStyle === "comic_ink";
    }
    if (!bokehPassRef.current) return;
    const cc = sc.camera_choreography;
    const fStopNum = parseFloat((cc?.aperture || "f/2.8").replace(/^f\//i, "")) || 2.8;
    const isCloseOrShallow =
      shotPreset === "closeup" ||
      sc.camera_shot === "closeup" ||
      (cc?.shot_type || "").includes("close_up") ||
      Boolean(cc?.aperture && fStopNum <= 4.0);

    if (isCloseOrShallow && enableBokehRef.current) {
      bokehPassRef.current.enabled = true;
      const uniforms = bokehPassRef.current.uniforms as Record<string, any> | undefined;
      if (uniforms) {
        let camDist = 4.2;
        if (cc?.auto_focus_target === "manual" && cc.focus_distance) {
          camDist = cc.focus_distance;
        } else if (cc?.auto_focus_target === "center") {
          camDist = cam.position.distanceTo(new THREE.Vector3(0, 1.1, 0));
        } else {
          const focusRig = duoSpeaker === "companion" && compRig && compRig.root.visible ? compRig : heroRig;
          if (focusRig) {
            const headPos = new THREE.Vector3();
            focusRig.headGroup.getWorldPosition(headPos);
            camDist = cam.position.distanceTo(headPos);
          }
        }
        if (uniforms["focus"]) {
          uniforms["focus"].value = Math.max(0.5, camDist);
        }
        if (uniforms["aperture"]) uniforms["aperture"].value = Math.min(0.0009, 0.0007 / Math.max(1.0, fStopNum));
        if (uniforms["maxblur"]) uniforms["maxblur"].value = Math.min(0.022, 0.036 / Math.max(1.2, fStopNum));
      }
    } else {
      bokehPassRef.current.enabled = false;
    }
  };

  /**
   * Synchronizes ColorGradingStudio, VFXStudio, MaterialStudio PBR, CurveEditor Bezier channels,
   * and Verlet secondary physics chains across both live theater and offline frame export.
   */
  const syncStudioEffectsAndPhysics = (
    sceneIndex: number,
    localSceneTimeSec: number,
    dtSec: number,
    heroRig: CharacterRig3D | null,
    compRig: CharacterRig3D | null,
    roster: StageRoster3D
  ) => {
    const storeSt = useStudioStore.getState();

    // 1. Live GPU Color Grading Shader, 3-Way Wheels, Bloom, ToneMapping & .cube 3D LUT
    syncColorGradingShaderPass(
      colorGradingPassRef.current,
      rendererRef.current,
      bloomPassRef.current,
      storeSt.colorGrading
    );

    // 2. Runtime VFX Studio overrides (Fog & Volumetric God Rays)
    if (storeSt.hasCustomVfx && threeSceneRef.current) {
      threeSceneRef.current.fog = new THREE.FogExp2(
        new THREE.Color(storeSt.vfxAtmosphere.fogColor || "#1E1B4B").getHex(),
        storeSt.vfxAtmosphere.fogDensity ?? 0.012
      );
      if (worldRef.current?.godRaysGroup) {
        worldRef.current.godRaysGroup.visible = storeSt.vfxAtmosphere.godRaysEnabled;
        worldRef.current.godRaysGroup.userData.vfxIntensity = storeSt.vfxAtmosphere.godRaysIntensity ?? 0.75;
      }
    }

    // 3. Non-Destructive Sub-Mesh PBR Material Studio overrides
    const rigRoots: THREE.Object3D[] = [];
    roster.forEach((r) => {
      if (r.root.visible) rigRoots.push(r.root);
    });
    if (rigRoots.length === 0 && heroRig) rigRoots.push(heroRig.root);
    applySubMeshMaterialOverrides(
      rigRoots,
      worldRef.current?.group,
      storeSt.subMeshMaterials,
      storeSt.pbrMaterial,
      storeSt.hasCustomMaterials
    );

    // 4. CurveEditorModal Cubic Bezier Keyframe Channel Evaluation
    const totalPrevSec = storeSt.scenes
      .slice(0, sceneIndex)
      .reduce((acc, s) => acc + (s.duration_seconds || 4.0), 0);
    const absMovieTime = totalPrevSec + localSceneTimeSec;
    const cov = storeSt.activeCurveOverrides || {};
    const chMap = storeSt.keyframeChannels || {};

    if (cov.camera_fov && cameraRef.current) {
      const fovVal = evaluateBezierChannelAtTime(chMap.camera_fov, absMovieTime);
      if (fovVal !== null && Math.abs(cameraRef.current.fov - fovVal) > 0.1) {
        cameraRef.current.fov = THREE.MathUtils.clamp(fovVal, 18, 95);
        cameraRef.current.updateProjectionMatrix();
      }
    }
    if (cov.hero_pos_x && heroRig) {
      const hx = evaluateBezierChannelAtTime(chMap.hero_pos_x, absMovieTime);
      if (hx !== null) heroRig.root.position.x = hx;
    }
    if (cov.lighting_intensity && sunLightRef.current) {
      const li = evaluateBezierChannelAtTime(chMap.lighting_intensity, absMovieTime);
      if (li !== null) sunLightRef.current.intensity = li * 0.85;
    }
    if (cov.audio_ducking && bgmAudioRef.current) {
      const gain = evaluateBezierChannelAtTime(chMap.audio_ducking, absMovieTime);
      if (gain !== null) {
        try {
          bgmAudioRef.current.volume = bgmAudioRef.current.muted ? 0 : THREE.MathUtils.clamp(gain * 0.45, 0, 0.8);
        } catch {}
      }
    }

    // 5. Real-Time Verlet Secondary Physics (Tails, Hair braids, Capes)
    const pState = physicsTrackStateRef.current;
    const isCutOrScrub = pState.lastSceneIdx !== sceneIndex || Math.abs(localSceneTimeSec - pState.lastT) > 0.35 || !physicsEngineRef.current;
    pState.lastSceneIdx = sceneIndex;
    pState.lastT = localSceneTimeSec;

    if (isCutOrScrub) {
      const phys = new ThreePhysicsEngine({ gravity: [0, -9.81, 0], fixed_time_step: 1 / 60, sub_steps: 2, ground_y: 0 });
      phys.addJiggleChain({
        id: "hero_tail",
        target_bone_or_mesh: "tail",
        chain_type: "tail",
        node_count: 3,
        segment_length: 0.18,
        stiffness: 0.82,
        damping: 0.90,
        gravity_scale: 0.45,
        wind_influence: 0.35,
      });
      phys.addJiggleChain({
        id: "hero_hair",
        target_bone_or_mesh: "hair",
        chain_type: "hair",
        node_count: 3,
        segment_length: 0.2,
        stiffness: 0.86,
        damping: 0.88,
        gravity_scale: 0.65,
        wind_influence: 0.45,
      });
      physicsEngineRef.current = phys;
    }

    const physics = physicsEngineRef.current;
    if (physics && heroRig) {
      const windX = Math.sin(absMovieTime * 1.9) * 0.65;
      const windZ = Math.cos(absMovieTime * 1.4) * 0.35;
      if (heroRig.tailGroup) {
        const tp = new THREE.Vector3();
        heroRig.tailGroup.getWorldPosition(tp);
        physics.updateAnchor("hero_tail", tp);
      }
      if (heroRig.hairBraid) {
        const hp = new THREE.Vector3();
        heroRig.hairBraid.getWorldPosition(hp);
        physics.updateAnchor("hero_hair", hp);
      }
      physics.step(Math.max(0.008, Math.min(0.033, dtSec)), new THREE.Vector3(windX, 0, windZ));

      const tailNodes = physics.getJiggleChainNodes("hero_tail");
      if (heroRig.tailGroup && tailNodes && tailNodes.length >= 2) {
        const tip = tailNodes[tailNodes.length - 1].position;
        const base = new THREE.Vector3();
        heroRig.tailGroup.getWorldPosition(base);
        const dz = THREE.MathUtils.clamp((tip.x - base.x) * 0.65, -0.35, 0.35);
        heroRig.tailGroup.rotation.z += dz;
      }
      const hairNodes = physics.getJiggleChainNodes("hero_hair");
      if (heroRig.hairBraid && hairNodes && hairNodes.length >= 2) {
        const tip = hairNodes[hairNodes.length - 1].position;
        const base = new THREE.Vector3();
        heroRig.hairBraid.getWorldPosition(base);
        const swayZ = THREE.MathUtils.clamp((tip.x - base.x) * 0.55, -0.32, 0.32);
        const swayX = THREE.MathUtils.clamp((tip.z - base.z) * 0.45, -0.25, 0.25);
        heroRig.hairBraid.rotation.z += swayZ;
        heroRig.hairBraid.rotation.x += swayX;
      }
      if (heroRig.capeMesh && hairNodes && hairNodes.length >= 2) {
        heroRig.capeMesh.rotation.z = THREE.MathUtils.clamp(windX * 0.14, -0.22, 0.22);
      }
    }
  };
  useEffect(() => {
    isExportingRef.current = isExporting;
  }, [isExporting]);
  useEffect(() => {
    liveCameraShotRef.current = liveCameraShot;
  }, [liveCameraShot]);
  useEffect(() => {
    hybridBackdropRef.current = hybridBackdropMode;
  }, [hybridBackdropMode]);
  useEffect(() => {
    cinemaFilterRef.current = cinemaFilter;
  }, [cinemaFilter]);

  // Fullscreen edge-to-edge Escape key dismiss handler
  useEffect(() => {
    if (!isTheaterOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isExportingRef.current) {
        setIsTheaterOpen(false);
      } else if (isGizmoActive) {
        if (e.key === "w" || e.key === "W") {
          setGizmoMode("translate");
        } else if (e.key === "e" || e.key === "E") {
          setGizmoMode("rotate");
        } else if (e.key === "r" || e.key === "R") {
          setGizmoMode("scale");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isTheaterOpen, setIsTheaterOpen, isGizmoActive]);

  // Lifecycle management for 3D TransformControls, Spline Waypoints & Limb IK Targets
  useEffect(() => {
    if (!isTheaterOpen || !threeSceneRef.current || !cameraRef.current || !rendererRef.current) return;
    const scene = threeSceneRef.current;

    // Helper to get or create an IK helper target mesh
    const getOrCreateIKHelper = (name: string, defaultPos: THREE.Vector3, color: number): THREE.Mesh => {
      let mesh = ikHelpersRef.current.get(name);
      if (!mesh) {
        const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
        const mat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.6,
          roughness: 0.3,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.name = name;
        mesh.position.copy(defaultPos);
        scene.add(mesh);
        ikHelpersRef.current.set(name, mesh);
      }
      mesh.visible = isGizmoActive;
      return mesh;
    };

    if (isGizmoActive) {
      // 1. Initialize or configure SplineMotionPath in scene
      if (!splinePathRef.current) {
        splinePathRef.current = createPresetSplinePath("straight_cross");
        const debugLine = splinePathRef.current.createDebugVisualization();
        scene.add(debugLine);
        const handlesGroup = splinePathRef.current.createInteractiveHandles();
        scene.add(handlesGroup);
        setWaypointCount(splinePathRef.current.waypoints.length);
      } else {
        if (splinePathRef.current.debugLine) splinePathRef.current.debugLine.visible = true;
        splinePathRef.current.handlesGroup.visible = true;
      }

      // 2. Initialize TransformControls if needed
      if (!transformControlsRef.current) {
        const tc = new TransformControls(cameraRef.current, rendererRef.current.domElement);
        tc.size = 0.85;
        tc.setMode(gizmoMode);
        if (isGridSnapEnabled) {
          tc.setTranslationSnap(0.25);
          tc.setRotationSnap(Math.PI / 12);
        } else {
          tc.setTranslationSnap(null);
          tc.setRotationSnap(null);
        }

        const helper = tc.getHelper();
        scene.add(helper);
        transformHelperRef.current = helper;

        tc.addEventListener("change", () => {
          let pos: THREE.Vector3 | null = null;
          if (stagingTarget === "hero" && rigRef.current?.root) {
            pos = rigRef.current.root.position;
          } else if (stagingTarget === "companion" && companionRigRef.current?.root) {
            pos = companionRigRef.current.root.position;
          } else if (stagingTarget === "spline_waypoint" && splinePathRef.current) {
            const h = splinePathRef.current.handles[selectedWaypointIndex];
            if (h) {
              pos = h.position;
              splinePathRef.current.updateWaypointPosition(selectedWaypointIndex, h.position);
            }
          } else if (stagingTarget === "hero_hand_r") {
            const h = ikHelpersRef.current.get("ik_hero_hand_r");
            if (h) {
              pos = h.position;
              activeIKPoseRef.current.rightHand = h.position.clone();
            }
          } else if (stagingTarget === "hero_hand_l") {
            const h = ikHelpersRef.current.get("ik_hero_hand_l");
            if (h) {
              pos = h.position;
              activeIKPoseRef.current.leftHand = h.position.clone();
            }
          } else if (stagingTarget === "hero_look_at") {
            const h = ikHelpersRef.current.get("ik_hero_look_at");
            if (h) {
              pos = h.position;
              activeIKPoseRef.current.lookAt = h.position.clone();
            }
          }

          if (pos) {
            setGizmoCoords({
              x: Number(pos.x.toFixed(2)),
              y: Number(pos.y.toFixed(2)),
              z: Number(pos.z.toFixed(2)),
            });
          }
        });

        transformControlsRef.current = tc;
      } else {
        transformControlsRef.current.setMode(gizmoMode);
        if (isGridSnapEnabled) {
          transformControlsRef.current.setTranslationSnap(0.25);
          transformControlsRef.current.setRotationSnap(Math.PI / 12);
        } else {
          transformControlsRef.current.setTranslationSnap(null);
          transformControlsRef.current.setRotationSnap(null);
        }
      }

      // 3. Attach TransformControls to selected target
      const tc = transformControlsRef.current;
      if (tc) {
        let attachObject: THREE.Object3D | null = null;

        if (stagingTarget === "hero" && rigRef.current?.root) {
          attachObject = rigRef.current.root;
        } else if (stagingTarget === "companion" && companionRigRef.current?.root) {
          attachObject = companionRigRef.current.root;
        } else if (stagingTarget === "spline_waypoint" && splinePathRef.current) {
          attachObject = splinePathRef.current.handles[selectedWaypointIndex] || null;
        } else if (stagingTarget === "hero_hand_r") {
          const heroPos = rigRef.current?.root.position || new THREE.Vector3(0, 0, 0);
          const defaultHandR = activeIKPoseRef.current.rightHand || new THREE.Vector3(heroPos.x + 0.35, heroPos.y + 0.55, heroPos.z + 0.25);
          attachObject = getOrCreateIKHelper("ik_hero_hand_r", defaultHandR, 0xf59e0b);
          activeIKPoseRef.current.rightHand = attachObject.position.clone();
        } else if (stagingTarget === "hero_hand_l") {
          const heroPos = rigRef.current?.root.position || new THREE.Vector3(0, 0, 0);
          const defaultHandL = activeIKPoseRef.current.leftHand || new THREE.Vector3(heroPos.x - 0.35, heroPos.y + 0.55, heroPos.z + 0.25);
          attachObject = getOrCreateIKHelper("ik_hero_hand_l", defaultHandL, 0x10b981);
          activeIKPoseRef.current.leftHand = attachObject.position.clone();
        } else if (stagingTarget === "hero_look_at") {
          const heroPos = rigRef.current?.root.position || new THREE.Vector3(0, 0, 0);
          const defaultLook = activeIKPoseRef.current.lookAt || new THREE.Vector3(heroPos.x, heroPos.y + 0.95, heroPos.z + 1.2);
          attachObject = getOrCreateIKHelper("ik_hero_look_at", defaultLook, 0xa855f7);
          activeIKPoseRef.current.lookAt = attachObject.position.clone();
        }

        let inScene = false;
        if (attachObject) {
          let curr: THREE.Object3D | null = attachObject;
          while (curr) {
            if (curr === scene) {
              inScene = true;
              break;
            }
            curr = curr.parent;
          }
        }

        if (attachObject && inScene) {
          tc.attach(attachObject);
          setGizmoCoords({
            x: Number(attachObject.position.x.toFixed(2)),
            y: Number(attachObject.position.y.toFixed(2)),
            z: Number(attachObject.position.z.toFixed(2)),
          });
        } else {
          tc.detach();
        }
      }
    } else {
      // Deactivating gizmo: hide helpers and spline path
      if (transformControlsRef.current) {
        transformControlsRef.current.detach();
        if (transformHelperRef.current && scene) {
          scene.remove(transformHelperRef.current);
        }
        transformControlsRef.current.dispose();
        transformControlsRef.current = null;
        transformHelperRef.current = null;
      }
      if (splinePathRef.current) {
        if (splinePathRef.current.debugLine) splinePathRef.current.debugLine.visible = false;
        splinePathRef.current.handlesGroup.visible = false;
      }
      ikHelpersRef.current.forEach((m) => {
        m.visible = false;
      });
    }
  }, [isGizmoActive, gizmoMode, stagingTarget, selectedWaypointIndex, isGridSnapEnabled, isTheaterOpen]);

  const handleSaveStagingPlacement = () => {
    const curScenes = useStudioStore.getState().scenes;
    const curScene = curScenes[sceneIdx];
    if (!curScene) return;

    const heroRig = rigRef.current;
    const compRig = companionRigRef.current;
    const heroId = activeHeroIdRef.current || "hero";
    const compId = activeCompIdRef.current || "companion";

    const placements = [
      {
        character_id: heroId,
        position: [heroRig?.root.position.x || 0, heroRig?.root.position.y || 0, heroRig?.root.position.z || 0] as [number, number, number],
        rotation_y: heroRig?.root.rotation.y || 0,
        action: curScene.action || "idle",
        emotion: curScene.character_emotion || "happy",
      },
    ];

    if (compRig && compRig.root.visible) {
      placements.push({
        character_id: compId,
        position: [compRig.root.position.x, compRig.root.position.y, compRig.root.position.z] as [number, number, number],
        rotation_y: compRig.root.rotation.y,
        action: curScene.companion_action || "idle",
        emotion: "happy",
      });
    }

    const patch: any = { stage_placements: placements };
    if (splinePathRef.current) {
      patch.spline_waypoints = splinePathRef.current.waypoints.map((w) => [
        Number(w.x.toFixed(2)),
        Number(w.y.toFixed(2)),
        Number(w.z.toFixed(2)),
      ]);
    }

    useStudioStore.getState().updateScene(sceneIdx, patch);
    setStagingSavedToast(`Saved staging, IK targets & spline path for Scene ${sceneIdx + 1}!`);
    setTimeout(() => setStagingSavedToast(""), 3000);
  };

  const playStateRef = useRef({
    playing: false,
    sceneIdx: 0,
    lineIdx: 0,
    sceneStartPerf: 0,
    lineStartPerf: 0,
    envSignature: "",
    activeSpeaker: "hero" as "hero" | "companion" | "narrator",
    activeSpeakerId: null as string | null,
    activeLipSyncTargetId: null as string | null,
    activeWords: [] as SubtitleWord[],
    playbackToken: 0,
  });

  // Setup Three.js WebGL Cinema Stage when theater opens
  useEffect(() => {
    if (!isTheaterOpen) return;
    const container = mountRef.current;
    if (!container) return;

    const w = aspectRatio === "16:9" ? 960 : 450;
    const h = aspectRatio === "16:9" ? 540 : 800;

    const scene = new THREE.Scene();
    threeSceneRef.current = scene;

    const initFov = aspectRatio === "9:16" ? 52 : 45;
    const camera = new THREE.PerspectiveCamera(initFov, w / h, 0.1, 120);
    camera.position.set(0, aspectRatio === "9:16" ? 1.58 : 1.55, aspectRatio === "9:16" ? 5.8 : 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    applyStudioEnvironment3D(renderer, scene);
    rendererRef.current = renderer;

    const msaaTarget = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    msaaTargetRef.current = msaaTarget;

    const composer = new EffectComposer(renderer, msaaTarget);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));

    // 1. Screen Space Ambient Occlusion (GTAOPass)
    try {
      const gtaoPass = new GTAOPass(scene, camera, w, h);
      gtaoPass.blendIntensity = 0.38;
      gtaoPass.enabled = enableGTAORef.current;
      composer.addPass(gtaoPass);
      gtaoPassRef.current = gtaoPass;
    } catch (e) {
      console.warn("[GTAOPass Theater] Notice:", e);
    }

    // 2. Cinematic Depth of Field (BokehPass)
    try {
      const bokehPass = new BokehPass(scene, camera, {
        focus: 4.5,
        aperture: 0.00028,
        maxblur: 0.014,
      });
      bokehPass.enabled = false; // Enabled dynamically during hero close-ups
      composer.addPass(bokehPass);
      bokehPassRef.current = bokehPass;
    } catch (e) {
      console.warn("[BokehPass Theater] Notice:", e);
    }

    // 3. Cel-Shading & Cartoon Inking Outline Pass
    try {
      const outlinePass = new OutlinePass(new THREE.Vector2(w, h), scene, camera);
      outlinePass.edgeStrength = 2.8;
      outlinePass.edgeGlow = 0.0;
      outlinePass.edgeThickness = 1.0;
      outlinePass.visibleEdgeColor.set("#1E1B4B");
      outlinePass.hiddenEdgeColor.set("#090D16");
      outlinePass.enabled = useStudioStore.getState().renderStyle === "comic_ink";
      composer.addPass(outlinePass);
      outlinePassRef.current = outlinePass;
    } catch (e) {
      console.warn("[OutlinePass Theater] Notice:", e);
    }

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.14, 0.32, 1.15);
    composer.addPass(bloomPass);
    bloomPassRef.current = bloomPass;
    const cgPass = createColorGradingShaderPass();
    composer.addPass(cgPass);
    colorGradingPassRef.current = cgPass;
    composer.addPass(new OutputPass());
    composerRef.current = composer;

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.objectFit = "contain";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const sc0 = scenes[0];
    const firstEnv = sc0?.environment || "sunny_park";
    const firstTod = sc0?.time_of_day || "morning";
    const firstWeather = sc0?.weather || "sparkles";
    const firstProp = sc0?.scene_prop || "";

    // Dynamic Studio Pixar Three-Point Lighting
    const lCfg = getEnvironmentLightingConfig(firstEnv, firstTod, cinemaFilterRef.current);
    renderer.toneMappingExposure = lCfg.exposure;

    const hemi = new THREE.HemisphereLight(lCfg.hemiSky, lCfg.hemiGround, lCfg.hemiIntensity);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const sun = new THREE.DirectionalLight(lCfg.sunColor, lCfg.sunIntensity * 0.92);
    sunBasePosRef.current = [...lCfg.sunPos];
    sun.position.set(...lCfg.sunPos);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 36;
    sun.shadow.camera.left = -9.0;
    sun.shadow.camera.right = 9.0;
    sun.shadow.camera.top = 9.0;
    sun.shadow.camera.bottom = -5.5;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    scene.add(sun.target);
    sunLightRef.current = sun;

    const frontFill = new THREE.DirectionalLight("#FFF1F2", Math.max(0.58, lCfg.hemiIntensity * 0.78));
    frontFill.position.set(-2.2, 2.8, 6.2);
    frontFillLightRef.current = frontFill;
    scene.add(frontFill);

    const rim = new THREE.DirectionalLight(lCfg.rimColor, lCfg.rimIntensity);
    rim.position.set(0.6, 3.8, -3.2);
    scene.add(rim);
    rimLightRef.current = rim;

    // Build Hero + Optional Companion 3D rigs
    if (!activeCharacter) return;
    const rig = buildCartoonCharacter3D(activeCharacter);
    rigRef.current = rig;
    activeHeroIdRef.current = activeCharacter.id;
    scene.add(rig.root);
    stageRosterRef.current.set(activeCharacter.id, rig);

    if (companionCharacter) {
      const cRig = buildCartoonCharacter3D(companionCharacter);
      companionRigRef.current = cRig;
      activeCompIdRef.current = companionCharacter.id;
      scene.add(cRig.root);
      stageRosterRef.current.set(companionCharacter.id, cRig);
    } else {
      companionRigRef.current = null;
      activeCompIdRef.current = null;
    }

    // Build initial environment
    const firstVisual = scenes[0]?.visual_prompt || scenes[0]?.visual_cue || "";
    const firstTargetObjects = scenes[0]?.target_objects || [];
    const firstTerrain = scenes[0]?.terrain_config;
    const world = buildEnvironment3D(firstEnv, firstTod, firstWeather, firstProp || undefined, firstVisual, firstTargetObjects, firstTerrain);
    worldRef.current = world;
    playStateRef.current.envSignature = `${firstEnv}|${firstTod}|${firstWeather}|${firstProp}|${firstTargetObjects.join(",")}|${cinemaFilterRef.current}`;
    scene.background = world.skyColor;
    scene.fog = new THREE.FogExp2(world.fogColor.getHex(), lCfg.fogDensity * 0.52);
    scene.add(world.group);

    // Preload scenery-only AI vistas for Hybrid 3D + AI Sky Vista mode
    preloadAiSceneImages(scenes, getAssetUrl).then((cache) => {
      aiImagesRef.current = cache;
    });

    // Curved Scenic Matte Cyclorama Backdrop (vivid, fog-free, perfectly integrates behind 3D stage)
    const cycGeo = new THREE.CylinderGeometry(24, 24, 15, 64, 1, true, Math.PI * 0.58, Math.PI * 0.84);
    const cycMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      toneMapped: true,
      transparent: true,
      opacity: 0.98,
      fog: false, // Ensures AI background matte image is never washed out by fog!
    });
    const cycMesh = new THREE.Mesh(cycGeo, cycMat);
    cycMesh.position.set(0, 5.8, -4.5);
    cycMesh.rotation.y = Math.PI;
    cycMesh.visible = false;
    backdropMeshRef.current = cycMesh;
    scene.add(cycMesh);

    const syncLightingAndEnv = (
      env: string,
      tod: string,
      wth: string,
      prop: string,
      visualDesc: string = "",
      targetObjs: string[] = [],
      terrainCfg?: any
    ) => {
      const filter = cinemaFilterRef.current;
      const terrainSig = terrainCfg ? JSON.stringify(terrainCfg) : "";
      const sig = `${env}|${tod}|${wth}|${prop}|${targetObjs.join(",")}|${filter}|${visualDesc}|${terrainSig}`;
      if (sig === playStateRef.current.envSignature || !threeSceneRef.current) return;

      const sceneTargetObjs = targetObjs;
      const envSigPrev = playStateRef.current.envSignature.split("|").slice(0, 6).join("|");
      const envSigNext = `${env}|${tod}|${wth}|${prop}|${sceneTargetObjs.join(",")}|${terrainSig}`;
      if (envSigPrev !== envSigNext || !worldRef.current) {
        if (worldRef.current) threeSceneRef.current.remove(worldRef.current.group);
        const newWorld = buildEnvironment3D(env, tod, wth, prop || undefined, visualDesc, sceneTargetObjs, terrainCfg);
        worldRef.current = newWorld;
        threeSceneRef.current.background = newWorld.skyColor;
        threeSceneRef.current.add(newWorld.group);
      }

      const nextCfg = getEnvironmentLightingConfig(env, tod, filter);
      if (rendererRef.current) rendererRef.current.toneMappingExposure = nextCfg.exposure;
      if (hemiLightRef.current) {
        hemiLightRef.current.color.set(nextCfg.hemiSky);
        hemiLightRef.current.groundColor.set(nextCfg.hemiGround);
        hemiLightRef.current.intensity = nextCfg.hemiIntensity;
      }
      if (sunLightRef.current) {
        sunBasePosRef.current = [...nextCfg.sunPos];
        sunLightRef.current.color.set(nextCfg.sunColor);
        sunLightRef.current.intensity = nextCfg.sunIntensity * 0.92;
        sunLightRef.current.position.set(...nextCfg.sunPos);
      }
      if (frontFillLightRef.current) {
        frontFillLightRef.current.intensity = Math.max(0.58, nextCfg.hemiIntensity * 0.78);
      }
      if (rimLightRef.current) {
        rimLightRef.current.color.set(nextCfg.rimColor);
        rimLightRef.current.intensity = nextCfg.rimIntensity;
      }
      if (worldRef.current) {
        threeSceneRef.current.fog = new THREE.FogExp2(worldRef.current.fogColor.getHex(), nextCfg.fogDensity * 0.52);
      }
      playStateRef.current.envSignature = sig;
    };

    const syncSceneCharacters = (
      sceneHero: Character | null,
      sceneComp: Character | null,
      activeScene?: Scene,
      poolChars?: Character[]
    ) => {
      if (!threeSceneRef.current) return;

      const charMap = new Map<string, Character>();
      if (sceneHero) charMap.set(sceneHero.id, sceneHero);
      if (sceneComp) charMap.set(sceneComp.id, sceneComp);
      if (poolChars && poolChars.length > 0) {
        poolChars.forEach((c) => charMap.set(c.id, c));
      }

      // 1. Maintain primary hero rig from stageRosterRef (no duplicate creation or removal)
      const targetHeroId = sceneHero?.id || null;
      if (sceneHero) {
        let heroRig = stageRosterRef.current.get(sceneHero.id);
        if (!heroRig) {
          heroRig = buildCartoonCharacter3D(sceneHero);
          stageRosterRef.current.set(sceneHero.id, heroRig);
          threeSceneRef.current.add(heroRig.root);
        }
        heroRig.root.name = sceneHero.id;
        (heroRig as any).charId = sceneHero.id;
        rigRef.current = heroRig;
        activeHeroIdRef.current = targetHeroId;
      }

      // 2. Maintain companion rig from stageRosterRef
      const isSoloScene =
        activeScene?.interaction === "solo" ||
        activeScene?.companion_character_id === "none" ||
        (!activeScene?.companion_character_id &&
          activeScene?.active_characters &&
          activeScene.active_characters.length <= 1) ||
        Boolean(sceneComp && sceneHero && sceneComp.id === sceneHero.id);

      const targetCompId = !isSoloScene && sceneComp && sceneComp.id !== sceneHero?.id ? sceneComp.id : null;
      if (!isSoloScene && sceneComp && sceneComp.id !== sceneHero?.id) {
        let compRig = stageRosterRef.current.get(sceneComp.id);
        if (!compRig) {
          compRig = buildCartoonCharacter3D(sceneComp);
          stageRosterRef.current.set(sceneComp.id, compRig);
          threeSceneRef.current.add(compRig.root);
        }
        compRig.root.name = sceneComp.id;
        (compRig as any).charId = sceneComp.id;
        compRig.root.visible = true;
        companionRigRef.current = compRig;
        activeCompIdRef.current = targetCompId;
      } else {
        if (companionRigRef.current) {
          companionRigRef.current.root.visible = false;
          companionRigRef.current.root.position.set(0, -999, 0);
          resetRigToDefaultPose(companionRigRef.current);
        }
        companionRigRef.current = null;
        activeCompIdRef.current = null;
      }

      // 3. Multi-Character Roster Management: instantiate & sync active characters on stage
      const getBaseId = (id: string) => id.replace(/_\d+$/, "");
      const requiredCharIds = new Set<string>();
      const seenCanonicalBases = new Set<string>();

      if (sceneHero && !isStructuralToken(sceneHero.id)) {
        requiredCharIds.add(sceneHero.id);
        seenCanonicalBases.add(getBaseId(sceneHero.id));
      }
      if (!isSoloScene && sceneComp && sceneComp.id !== sceneHero?.id && !isStructuralToken(sceneComp.id)) {
        const compBase = getBaseId(sceneComp.id);
        if (!seenCanonicalBases.has(compBase)) {
          requiredCharIds.add(sceneComp.id);
          seenCanonicalBases.add(compBase);
        }
      }
      if (activeScene?.stage_placements && activeScene.stage_placements.length > 0) {
        activeScene.stage_placements.forEach((p) => {
          if (!isStructuralToken(p.character_id)) {
            const pBase = getBaseId(p.character_id);
            if (!seenCanonicalBases.has(pBase)) {
              requiredCharIds.add(p.character_id);
              seenCanonicalBases.add(pBase);
            }
          }
        });
      }
      if (activeScene?.active_characters && activeScene.active_characters.length > 0) {
        activeScene.active_characters.forEach((id) => {
          if (!isStructuralToken(id)) {
            const aBase = getBaseId(id);
            if (!seenCanonicalBases.has(aBase)) {
              requiredCharIds.add(id);
              seenCanonicalBases.add(aBase);
            }
          }
        });
      }

      // Mount any active character rigs not yet in stageRosterRef
      requiredCharIds.forEach((charId) => {
        let rig = stageRosterRef.current.get(charId);
        if (!rig) {
          let charObj = charMap.get(charId) || charMap.get(getBaseId(charId));
          if (!charObj) {
            // Synthesize character placeholder from ID so 3D model is guaranteed to appear
            const cleanName = charId.replace(/^char_/, "").replace(/_/g, " ");
            charObj = {
              id: charId,
              name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
              archetype: cleanName,
              body_type: charId.includes("pterodactyl") ? "pterodactyl" : (charId.includes("dinosaur") || charId.includes("rex") ? "dinosaur" : "humanoid"),
              character_type: charId.includes("dinosaur") || charId.includes("pterodactyl") || charId.includes("bird") || charId.includes("rex") ? "animal" : "human",
              outfit_style: "cartoon",
              hair_style: "none",
              hair_color: "#10B981",
              eye_color: "#1E293B",
              outfit_description: "cute cartoon body",
              primary_color: "#10B981",
              secondary_color: "#F59E0B",
              signature_accessory: "",
              distinctive_features: "friendly 3D stylized cartoon features",
              voice_id: "en-US-GuyNeural",
              expression: "happy",
            } as Character;
          }
          rig = buildCartoonCharacter3D(charObj);
          stageRosterRef.current.set(charId, rig);
          threeSceneRef.current!.add(rig.root);
        }
        if (rig) {
          rig.root.name = charId;
          (rig as any).charId = charId;
        }
      });

      // Set visibility: only characters required for this scene are shown
      // Inactive characters are explicitly hidden and moved out of the scene bounds
      stageRosterRef.current.forEach((rig, id) => {
        const isRequired = requiredCharIds.has(id);
        rig.root.visible = isRequired;
        if (!isRequired) {
          rig.root.position.set(0, -999, 0);
          resetRigToDefaultPose(rig);
        }
      });

      if (outlinePassRef.current) {
        const selectedObjects: THREE.Object3D[] = [];
        stageRosterRef.current.forEach((rig) => {
          if (rig.root.visible) selectedObjects.push(rig.root);
        });
        outlinePassRef.current.selectedObjects = selectedObjects;
      }
    };
    syncSceneCharactersRef.current = syncSceneCharacters;

    let animId = 0;
    const renderLoop = () => {
      animId = requestAnimationFrame(renderLoop);
      if (isExportingRef.current) return;

      const { scenes: rawCurScenes, activeCharacter: curHero, companionCharacter: curComp, characters: allChars, storyCast: curCast } = useStudioStore.getState();
      const curScenes = enrichSceneCameraChoreography(rawCurScenes);
      const st = playStateRef.current;
      const curScene = curScenes[st.sceneIdx];

      if (curScene && cameraRef.current) {
        const poolChars = curCast && curCast.length > 0
          ? Array.from(new Map([...curCast, ...allChars].map((c) => [c.id, c])).values())
          : allChars;
        const { primaryChar, companionChar, hasCompanion } = resolveSceneCharacters(
          curScene,
          curHero,
          curComp,
          poolChars
        );
        syncSceneCharacters(primaryChar, hasCompanion ? companionChar : null, curScene, poolChars);

        if (!rigRef.current) return;

        const animSpeed = useStudioStore.getState().animationPlaybackSpeed || 1.0;
        const dur = Math.max(2.0, curScene.duration_seconds || 5.0);
        const sceneT = (st.playing
          ? (performance.now() - st.sceneStartPerf) / 1000
          : (performance.now() / 1000) % dur) * animSpeed;

        const lineT = st.playing
          ? (audioRef.current && !audioRef.current.paused
              ? audioRef.current.currentTime
              : (performance.now() - st.lineStartPerf) / 1000)
          : 0;

        const progress = Math.min(1, Math.max(0, sceneT / dur));

        const storeNow = useStudioStore.getState();
        const visualDesc = curScene.visual_prompt || curScene.visual_cue || "";
        const liveDirectives = resolveVisualDirectives(visualDesc, {
          environment: curScene.environment,
          timeOfDay: curScene.time_of_day,
          weather: curScene.weather,
          heroAction: curScene.action,
          companionAction: curScene.companion_action,
          interaction: curScene.interaction,
          sceneProp: curScene.scene_prop,
          targetObjects: curScene.target_objects,
        });
        const env = liveDirectives.environment;
        const tod = liveDirectives.timeOfDay;
        const wth = storeNow.hasCustomVfx ? (storeNow.vfxAtmosphere.activeWeather || "sparkles") : liveDirectives.weather;
        const prop = liveDirectives.sceneProp || "";
        const targetObjs = liveDirectives.targetObjects;
        const livePhaseActions = resolveScenePhaseActions(
          curScene.action_phases,
          progress,
          liveDirectives.heroAction,
          liveDirectives.companionAction
        );
        syncLightingAndEnv(env, tod, wth, prop, visualDesc, targetObjs, curScene.terrain_config);

        // Pure Dynamic 3D Mode: eliminate static AI image backdrops and render 100% dynamic Three.js environment
        if (backdropMeshRef.current) {
          backdropMeshRef.current.visible = false;
        }
        if (threeSceneRef.current && worldRef.current) {
          if (threeSceneRef.current.background !== worldRef.current.skyColor) {
            threeSceneRef.current.background = worldRef.current.skyColor;
          }
          if (worldRef.current.group) {
            worldRef.current.group.children.forEach((c) => {
              if (
                c instanceof THREE.Mesh &&
                c.geometry instanceof THREE.SphereGeometry &&
                (c.geometry as THREE.SphereGeometry).parameters.radius > 30
              ) {
                c.visible = true;
              }
            });
          }
        }

        const hasCharacterSpeakerTarget = Boolean(
          st.activeLipSyncTargetId &&
          st.activeLipSyncTargetId !== "narrator" &&
          st.activeLipSyncTargetId !== "all_characters"
        );
        const isSpeaking = Boolean(
          st.playing &&
          st.activeSpeaker !== "narrator" &&
          hasCharacterSpeakerTarget
        );
        const activeSample = isSpeaking
          ? sampleDialogueVisemeAtTime(st.activeWords, lineT)
          : { mouthOpen: 0, viseme: "REST" as VisemeClass };
        const activeMouth = activeSample.mouthOpen;
        const activeViseme = activeSample.viseme;

        const effectiveSpeakerId = isSpeaking ? (st.activeLipSyncTargetId || null) : null;
        let isHeroSpeaker = false;
        let isCompSpeaker = false;

        if (isSpeaking && effectiveSpeakerId) {
          if (primaryChar && (effectiveSpeakerId === primaryChar.id || effectiveSpeakerId === "hero")) {
            isHeroSpeaker = true;
          } else if (companionChar && (effectiveSpeakerId === companionChar.id || effectiveSpeakerId === "companion")) {
            isCompSpeaker = true;
          } else {
            const idLow = effectiveSpeakerId.toLowerCase();
            const pLow = (primaryChar?.name || "").toLowerCase();
            const cLow = (companionChar?.name || "").toLowerCase();
            if (pLow && (idLow.includes(pLow) || pLow.includes(idLow))) {
              isHeroSpeaker = true;
            } else if (cLow && (idLow.includes(cLow) || cLow.includes(idLow))) {
              isCompSpeaker = true;
            } else if (st.activeSpeaker === "companion") {
              isCompSpeaker = true;
            } else if (st.activeSpeaker === "hero") {
              isHeroSpeaker = true;
            }
          }
        }

        const heroMouth = isHeroSpeaker ? activeMouth : 0;
        const compMouth = isCompSpeaker ? activeMouth : 0;
        const heroViseme: VisemeClass = isHeroSpeaker ? activeViseme : "REST";
        const compViseme: VisemeClass = isCompSpeaker ? activeViseme : "REST";
        const duoSpeaker: "hero" | "companion" | "none" =
          isSpeaking && st.activeSpeaker !== "narrator"
            ? (isCompSpeaker ? "companion" : isHeroSpeaker ? "hero" : "none")
            : "none";

        const speakerMouthMap: Record<string, number> = {};
        const speakerVisemeMap: Record<string, VisemeClass> = {};
        if (isSpeaking && activeMouth > 0) {
          if (effectiveSpeakerId) {
            speakerMouthMap[effectiveSpeakerId] = activeMouth;
            speakerVisemeMap[effectiveSpeakerId] = activeViseme;
          }
          if (st.activeLipSyncTargetId && st.activeLipSyncTargetId !== "narrator") {
            speakerMouthMap[st.activeLipSyncTargetId] = activeMouth;
            speakerVisemeMap[st.activeLipSyncTargetId] = activeViseme;
          }
          if (isHeroSpeaker && primaryChar?.id) {
            speakerMouthMap[primaryChar.id] = activeMouth;
            speakerVisemeMap[primaryChar.id] = activeViseme;
          }
          if (isCompSpeaker && companionChar?.id) {
            speakerMouthMap[companionChar.id] = activeMouth;
            speakerVisemeMap[companionChar.id] = activeViseme;
          }
        }

        const activeEmo =
          curScene.character_emotion || primaryChar?.expression || curHero?.expression || "happy";

        const isPortrait = aspectRatio === "9:16";
        const isSoloScene =
          curScene.interaction === "solo" ||
          curScene.companion_character_id === "none" ||
          (!curScene.companion_character_id &&
            curScene.active_characters &&
            curScene.active_characters.length <= 1);
        const useCompanion = Boolean(!isSoloScene && hasCompanion && companionChar && companionRigRef.current);
        if (!useCompanion && companionRigRef.current) {
          companionRigRef.current.root.visible = false;
        }

        const isMultiCharacter = Boolean(
          (curScene.stage_placements && curScene.stage_placements.length > 2) ||
          (curScene.active_characters && curScene.active_characters.length > 2) ||
          (stageRosterRef.current.size > 2 && curScene.stage_placements && curScene.stage_placements.length > 1)
        );

        const shotPreset =
          liveCameraShotRef.current !== "auto"
            ? liveCameraShotRef.current
            : curScene.camera_shot || "auto";

        if (isMultiCharacter) {
          animateMultiCharacterStage3D(stageRosterRef.current, worldRef.current, {
            stagePlacements: curScene.stage_placements,
            activeCharacters: curScene.active_characters,
            activeSpeakerId: isSpeaking ? (st.activeLipSyncTargetId || undefined) : undefined,
            speakerMouthMap,
            speakerVisemeMap,
            heroMouth,
            companionMouth: compMouth,
            heroViseme,
            companionViseme: compViseme,
            interaction: liveDirectives.interaction || "solo",
            heroAction: livePhaseActions.heroAction,
            companionAction: livePhaseActions.companionAction,
            activeSpeaker: duoSpeaker,
            t: sceneT,
            progress,
            isPortrait,
            beatTag: curScene.beat_tag,
            microActions: curScene.micro_actions,
          });

          // Evaluate in-viewport Inverse Kinematics targets (arms, legs, gaze)
          if (rigRef.current && (activeIKPoseRef.current.rightHand || activeIKPoseRef.current.leftHand || activeIKPoseRef.current.lookAt)) {
            applyRigIK(rigRef.current, activeIKPoseRef.current);
          }
          applySceneSplineAndClipOverrides(curScene, rigRef.current, progress, 0.016);

          updateCameraMultiStage3D(
            cameraRef.current,
            stageRosterRef.current,
            curScene.camera_movement || "zoom_in",
            progress,
            sceneT,
            curScene.active_speaker_id,
            shotPreset,
            curScene.camera_choreography,
            isPortrait
          );
        } else {
          animateDuoCharacters3D(rigRef.current, useCompanion ? companionRigRef.current : null, worldRef.current, {
            interaction: liveDirectives.interaction || (useCompanion ? "walk_and_talk" : "solo"),
            heroAction: livePhaseActions.heroAction,
            companionAction: livePhaseActions.companionAction,
            activeSpeaker: duoSpeaker,
            heroMouth,
            companionMouth: compMouth,
            heroViseme,
            companionViseme: compViseme,
            t: sceneT,
            progress,
            moveAcrossScene: true,
            beatTag: curScene.beat_tag,
            heroEmotion: activeEmo,
            companionEmotion: companionChar?.expression || activeEmo,
            microActions: curScene.micro_actions,
            cameraChoreography: curScene.camera_choreography,
            isPortrait,
          });

          // Evaluate in-viewport Inverse Kinematics targets (arms, legs, gaze)
          if (rigRef.current && (activeIKPoseRef.current.rightHand || activeIKPoseRef.current.leftHand || activeIKPoseRef.current.lookAt)) {
            applyRigIK(rigRef.current, activeIKPoseRef.current);
          }
          applySceneSplineAndClipOverrides(curScene, rigRef.current, progress, 0.016);

          updateCameraDuo3D(
            cameraRef.current,
            rigRef.current,
            companionRigRef.current,
            curScene.camera_movement || "zoom_in",
            progress,
            sceneT,
            useCompanion,
            shotPreset,
            duoSpeaker,
            curScene.camera_choreography,
            isPortrait
          );
        }

        // Dynamic Soft Shadows Tracking + Optical Depth of Field + Studio Effects/Physics
        updateDynamicShadowTracking(sunLightRef.current, rigRef.current, useCompanion ? companionRigRef.current : null);
        syncStudioEffectsAndPhysics(
          st.sceneIdx,
          sceneT,
          0.016,
          rigRef.current,
          useCompanion ? companionRigRef.current : null,
          stageRosterRef.current
        );
        updateBokehAndOutlinePass(
          cameraRef.current,
          curScene,
          rigRef.current,
          useCompanion ? companionRigRef.current : null,
          duoSpeaker,
          shotPreset
        );

        // Atmospheric Foley: procedural footsteps during locomotion
        if (st.playing) {
          const heroAct = (curScene.action || "").toLowerCase();
          const isLocomotion =
            heroAct === "walk" || heroAct === "run" || heroAct === "explore" || heroAct === "bridge_cross";
          if (isLocomotion) {
            const stepRate = heroAct === "run" ? 0.32 : 0.54;
            const stepCycle = Math.floor(sceneT / stepRate);
            if ((window as any).__lastStepCycle !== stepCycle) {
              (window as any).__lastStepCycle = stepCycle;
              const env = (curScene.environment || "").toLowerCase();
              const terrain = env.includes("snow") ? "snow" : env.includes("castle") || env.includes("temple") ? "stone" : "grass";
              foleyAudioEngine.playFootstep(terrain, 0.16);
            }
          }
        }

        if (st.playing) setLineTime(lineT);
      }

      // Safeguard TransformControls: Detach immediately if the attached target is no longer in the active scene graph
      if (transformControlsRef.current) {
        const attached = transformControlsRef.current.object;
        if (attached) {
          let curr: THREE.Object3D | null = attached;
          let inScene = false;
          while (curr) {
            if (curr === threeSceneRef.current) {
              inScene = true;
              break;
            }
            curr = curr.parent;
          }
          if (!inScene) {
            transformControlsRef.current.detach();
          }
        }
      }

      composer.render();
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(animId);
      playStateRef.current.playbackToken += 1;
      if (transformControlsRef.current) {
        transformControlsRef.current.detach();
        if (transformHelperRef.current && threeSceneRef.current) {
          threeSceneRef.current.remove(transformHelperRef.current);
        }
        transformControlsRef.current.dispose();
        transformControlsRef.current = null;
        transformHelperRef.current = null;
      }
      stageRosterRef.current.clear();
      foleyAudioEngine.stopAmbientBiome();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current = null;
      }
      msaaTarget.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, [isTheaterOpen, aspectRatio, activeCharacter, companionCharacter]);

  if (!isTheaterOpen) return null;

  const duckBgm = (ducked: boolean) => {
    if (!bgmAudioRef.current) return;
    const target = ducked ? 0.12 : 0.28;
    try {
      bgmAudioRef.current.volume = isMuted ? 0 : target;
    } catch {
      // Ignore audio volume edge cases
    }
  };

  const startBackgroundMusic = (trackName?: string) => {
    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current = null;
    }
    const cleanTrack = trackName || backgroundMusic || "pixar_wonder";
    const audio = new Audio(`/audio/music/${cleanTrack}.mp3`);
    audio.loop = true;
    audio.muted = isMuted;
    audio.volume = isMuted ? 0 : 0.28;
    bgmAudioRef.current = audio;
    audio.play().catch(() => {
      const fallback = new Audio(`/audio/music/${cleanTrack}.wav`);
      fallback.loop = true;
      fallback.muted = isMuted;
      fallback.volume = isMuted ? 0 : 0.28;
      bgmAudioRef.current = fallback;
      fallback.play().catch(() => {});
    });
  };

  const stopBackgroundMusic = () => {
    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current = null;
    }
  };

  const stopPlayback = () => {
    playStateRef.current.playing = false;
    playStateRef.current.playbackToken += 1;
    setIsPlaying(false);
    foleyAudioEngine.stopAmbientBiome();
    stopBackgroundMusic();
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const playAudioClip = (url: string, durationFallback: number, token: number): Promise<void> => {
    return new Promise((resolve) => {
      if (playStateRef.current.playbackToken !== token || !playStateRef.current.playing) {
        resolve();
        return;
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      duckBgm(true);
      const audio = new Audio(getAssetUrl(url));
      audio.muted = isMuted;
      audioRef.current = audio;
      audio.onplay = () => {
        playStateRef.current.lineStartPerf = performance.now();
      };
      const onEnded = () => {
        duckBgm(false);
        resolve();
      };
      audio.onended = onEnded;
      audio.onerror = () => {
        duckBgm(false);
        setTimeout(resolve, durationFallback * 1000);
      };
      audio.play().catch(() => {
        duckBgm(false);
        setTimeout(resolve, durationFallback * 1000);
      });
    });
  };

  const playSceneAt = async (startIdx: number) => {
    const curScenes = useStudioStore.getState().scenes;
    if (startIdx >= curScenes.length) {
      stopPlayback();
      setSceneIdx(0);
      playStateRef.current.sceneIdx = 0;
      return;
    }

    const token = ++playStateRef.current.playbackToken;
    playStateRef.current.playing = true;
    setIsPlaying(true);
    startBackgroundMusic(backgroundMusic);

    for (let idx = startIdx; idx < curScenes.length; idx++) {
      if (playStateRef.current.playbackToken !== token || !playStateRef.current.playing) break;

      const storeState = useStudioStore.getState();
      const sc: Scene = storeState.scenes[idx];
      const { characters: curChars, storyCast: curCast, activeCharacter: curHero, companionCharacter: curComp } = storeState;
      const playPool = curCast && curCast.length > 0
        ? Array.from(new Map([...curCast, ...curChars].map((c) => [c.id, c])).values())
        : curChars;
      const { primaryChar, companionChar } = resolveSceneCharacters(sc, curHero, curComp, playPool);

      setSceneIdx(idx);
      playStateRef.current.sceneIdx = idx;
      playStateRef.current.sceneStartPerf = performance.now();
      foleyAudioEngine.startAmbientBiome(sc.environment);

      const lines = sc.dialogue_lines && sc.dialogue_lines.length > 0 ? [...sc.dialogue_lines] : null;
      if (lines) {
        for (let li = 0; li < lines.length; li++) {
          if (playStateRef.current.playbackToken !== token || !playStateRef.current.playing) break;
          let line = lines[li];
          if (!line.audio_url) {
            try {
              const vId =
                line.voice_id ||
                (line.speaker === "companion"
                  ? companionVoiceId
                  : line.speaker === "narrator"
                    ? narratorVoiceId
                    : voiceId);
              const res = await generateSceneAudio(idx * 10 + li, line.text, vId);
              line = {
                ...line,
                audio_url: res.audio_url,
                duration_seconds: res.duration_seconds,
                subtitle_words: res.subtitle_words,
              };
              lines[li] = line;
              updateScene(idx, { dialogue_lines: [...lines] });
            } catch (e) {
              console.error("Dialogue line TTS error:", e);
            }
          }
          setLineIdx(li);
          playStateRef.current.lineIdx = li;
          playStateRef.current.lineStartPerf = performance.now();

          const isNarrator = isVisualOrNarratorSpeechLine(line, sc);

          let targetId: string | null = null;
          if (!isNarrator) {
            if (line.lip_sync_target_id) {
              targetId = line.lip_sync_target_id;
            } else if (line.speaker_id && line.speaker_id !== "narrator") {
              const charMatch = playPool.find(
                (c) => c.id === line.speaker_id
              );
              targetId = charMatch ? charMatch.id : line.speaker_id;
            } else {
              const targetName = (line.speaker_name || line.speaker || "").toLowerCase();
              const matchedChar = playPool.find(
                (c) =>
                  c.name.toLowerCase() === targetName ||
                  c.id.toLowerCase() === targetName ||
                  c.name.toLowerCase().includes(targetName) ||
                  (targetName.length > 2 && targetName.includes(c.name.toLowerCase().split(" ")[0])) ||
                  ((c.species || "").toLowerCase() === targetName) ||
                  ((c.body_type || "").toLowerCase() === targetName)
              );
              if (matchedChar) {
                targetId = matchedChar.id;
              } else if (line.speaker === "companion" && companionChar) {
                targetId = companionChar.id;
              } else if (line.speaker === "hero" && primaryChar) {
                targetId = primaryChar.id;
              } else {
                targetId = null;
              }
            }
          }

          playStateRef.current.activeSpeakerId = isNarrator || !targetId ? null : (line.speaker_id || targetId);
          playStateRef.current.activeLipSyncTargetId = isNarrator ? null : targetId;
          playStateRef.current.activeSpeaker = (isNarrator || !targetId)
            ? "narrator"
            : (targetId === companionChar?.id ? "companion" : "hero");
          playStateRef.current.activeWords = line.subtitle_words || [];

          if (line.audio_url) {
            await playAudioClip(line.audio_url, line.duration_seconds || 3.5, token);
          } else {
            await new Promise((r) => setTimeout(r, (line.duration_seconds || 3.5) * 1000));
          }
        }
      } else if (sc.narration_text && sc.narration_text.trim().length > 0 && !isVisualOrNarratorSpeechLine({ speaker: "narrator", speaker_id: "narrator", speaker_name: "Narrator", text: sc.narration_text }, sc)) {
        let audioUrl = sc.audio_url;
        let words = sc.subtitle_words || [];
        let dur = sc.duration_seconds || 5.0;
        if (!audioUrl) {
          try {
            const res = await generateSceneAudio(idx, sc.narration_text, narratorVoiceId || voiceId);
            updateScene(idx, {
              audio_url: res.audio_url,
              duration_seconds: res.duration_seconds,
              subtitle_words: res.subtitle_words,
            });
            audioUrl = res.audio_url;
            words = res.subtitle_words;
            dur = res.duration_seconds;
          } catch (e) {
            console.error("Audio gen error:", e);
          }
        }
        setLineIdx(0);
        playStateRef.current.lineIdx = 0;
        playStateRef.current.lineStartPerf = performance.now();
        playStateRef.current.activeSpeaker = "narrator";
        playStateRef.current.activeSpeakerId = "narrator";
        playStateRef.current.activeLipSyncTargetId = null;
        playStateRef.current.activeWords = words;

        if (audioUrl) {
          await playAudioClip(audioUrl, dur, token);
        } else {
          await new Promise((r) => setTimeout(r, dur * 1000));
        }
      } else {
        // Pure visual cinematic beat (no spoken words)
        setLineIdx(0);
        playStateRef.current.lineIdx = 0;
        playStateRef.current.lineStartPerf = performance.now();
        playStateRef.current.activeSpeaker = "narrator";
        playStateRef.current.activeSpeakerId = null;
        playStateRef.current.activeLipSyncTargetId = null;
        playStateRef.current.activeWords = [];
        await new Promise((r) => setTimeout(r, (sc.duration_seconds || 3.2) * 1000));
      }
    }

    if (playStateRef.current.playbackToken === token) {
      stopPlayback();
      setSceneIdx(0);
      playStateRef.current.sceneIdx = 0;
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      playSceneAt(sceneIdx);
    }
  };

  const handleExportReal3DMovie = async () => {
    if (!rendererRef.current || !threeSceneRef.current || !cameraRef.current || !rigRef.current || !activeCharacter) {
      return;
    }
    stopPlayback();
    isExportingRef.current = true;
    setIsExporting(true);

    const storeState = useStudioStore.getState();
    const exportProf = storeState.exportCodecProfile;
    const resPreset = exportProf?.resolution || (storeState.exportQuality === "1080p_30" ? "1080p" : "720p");
    const fps = Math.max(24, Math.min(60, exportProf?.fps || (storeState.exportQuality === "1080p_30" ? 30 : 24)));
    const dimMap: Record<string, [number, number]> = {
      "720p": [1280, 720],
      "1080p": [1920, 1080],
      "1440p": [2560, 1440],
      "4k": [3840, 2160],
    };
    const [baseW, baseH] = dimMap[resPreset] || [1920, 1080];
    const width = aspectRatio === "16:9" ? baseW : baseH;
    const height = aspectRatio === "16:9" ? baseH : baseW;

    const effectiveAudioGains: Record<string, number> = {};
    Object.entries(storeState.audioChannelGains || {}).forEach(([ch, gain]) => {
      effectiveAudioGains[ch] = storeState.audioChannelMutes?.[ch] ? 0 : gain;
    });

    setExportProgress(4);
    setExportStage(`Synthesizing voices, Foley & locking ${fps}fps ${width}x${height} studio audio timeline...`);

    try {
      const curScenes = enrichSceneCameraChoreography([...storeState.scenes]);
      const useVista = storeState.hybridBackdropMode === "matte_vista";
      const useLetterbox = storeState.enableLetterbox;
      const activeFilter = storeState.cinemaFilter;
      const aiCache = useVista ? await preloadAiSceneImages(curScenes, getAssetUrl) : new Map<string, HTMLImageElement>();
      if (useVista) aiImagesRef.current = aiCache;

      const introSec = 2.4;
      const outroSec = 2.8;

      const session = await startFrameRender(
        {
          project_title: projectTitle,
          aspect_ratio: aspectRatio,
          voice_id: voiceId,
          companion_voice_id: companionVoiceId,
          narrator_voice_id: narratorVoiceId,
          character: activeCharacter,
          companion_character: companionCharacter,
          scenes: curScenes,
          background_music: backgroundMusic,
          subtitle_style: subtitleStyle,
          include_subtitles: includeSubtitles,
          ending_text: endingText,
        },
        fps,
        introSec,
        outroSec,
        exportProf
      );

      setExportProgress(16);
      setExportStage(`Rendering ${resPreset.toUpperCase()} (${width}x${height}) ${fps}fps 4x-MSAA 3D Pixar + Grading frames...`);

      rendererRef.current.setSize(width, height);
      if (msaaTargetRef.current) {
        msaaTargetRef.current.setSize(width, height);
      }
      if (composerRef.current) {
        composerRef.current.setSize(width, height);
      }
      cameraRef.current.aspect = width / height;
      cameraRef.current.fov = aspectRatio === "9:16" ? 52 : 45;
      cameraRef.current.updateProjectionMatrix();

      const compCanvas = document.createElement("canvas");
      compCanvas.width = width;
      compCanvas.height = height;
      const ctx = compCanvas.getContext("2d")!;

      const BATCH_SIZE = width >= 2560 ? 12 : width >= 1920 ? 20 : 32;
      let chunkBuf: string[] = [];
      let chunkStartIdx = 0;

      const flushChunk = async () => {
        if (chunkBuf.length === 0) return;
        await uploadFrameChunk(session.job_id, chunkStartIdx, chunkBuf);
        chunkStartIdx += chunkBuf.length;
        chunkBuf = [];
        const pct = 18 + Math.round((chunkStartIdx / Math.max(1, session.total_frames)) * 68);
        setExportProgress(Math.min(86, pct));
      };

      const renderComposite = (fadeAlpha: number = 0) => {
        if (composerRef.current) composerRef.current.render();
        else rendererRef.current!.render(threeSceneRef.current!, cameraRef.current!);
        ctx.drawImage(rendererRef.current!.domElement, 0, 0, width, height);

        // Subtle cinematic vignette + crossfade black dip between scenes
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          width * 0.34,
          width * 0.5,
          height * 0.5,
          width * 0.72
        );
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(2,6,23,0.30)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);

        if (fadeAlpha > 0.01) {
          ctx.fillStyle = `rgba(2,6,23,${Math.min(1, fadeAlpha)})`;
          ctx.fillRect(0, 0, width, height);
        }
        if (useLetterbox) {
          drawCinemaLetterbox(ctx, width, height);
        }
      };

      const castSubtitle = companionCharacter
        ? `Starring ${activeCharacter.name} & ${companionCharacter.name}`
        : `Starring ${activeCharacter.name}`;

      // 1. Opening Title Card Frames
      for (let f = 0; f < session.intro_frames; f++) {
        const p = f / Math.max(1, session.intro_frames - 1);
        drawIntroCardOnCanvas(ctx, width, height, projectTitle, castSubtitle, p);
        chunkBuf.push(compCanvas.toDataURL("image/jpeg", 0.95));
        if (chunkBuf.length >= BATCH_SIZE) await flushChunk();
      }

      // 2. Deterministic Scene-by-Scene Frame Rendering
      for (let sIdx = 0; sIdx < curScenes.length; sIdx++) {
        const sc = curScenes[sIdx];
        const tl = session.scenes_timeline[sIdx];
        setSceneIdx(sIdx);

        const vDesc = sc.visual_prompt || sc.visual_cue || "";
        const expDirectives = resolveVisualDirectives(vDesc, {
          environment: sc.environment,
          timeOfDay: sc.time_of_day,
          weather: sc.weather,
          heroAction: sc.action,
          companionAction: sc.companion_action,
          interaction: sc.interaction,
          sceneProp: sc.scene_prop,
          targetObjects: sc.target_objects,
        });
        const env = expDirectives.environment;
        const tod = expDirectives.timeOfDay;
        const exportStoreVfx = useStudioStore.getState();
        const wth = exportStoreVfx.hasCustomVfx ? (exportStoreVfx.vfxAtmosphere.activeWeather || "sparkles") : expDirectives.weather;
        const prop = expDirectives.sceneProp || "";
        const scTargetObjs = expDirectives.targetObjects;
        const terrainSig = sc.terrain_config ? JSON.stringify(sc.terrain_config) : "";
        const sig = `${env}|${tod}|${wth}|${prop}|${scTargetObjs.join(",")}|${activeFilter}|${vDesc}|${terrainSig}`;
        if (sig !== playStateRef.current.envSignature && threeSceneRef.current) {
          if (worldRef.current) threeSceneRef.current.remove(worldRef.current.group);
          const newWorld = buildEnvironment3D(env, tod, wth, prop || undefined, vDesc, scTargetObjs, sc.terrain_config);
          worldRef.current = newWorld;
          threeSceneRef.current.background = newWorld.skyColor;
          threeSceneRef.current.add(newWorld.group);

          const eCfg = getEnvironmentLightingConfig(env, tod, activeFilter);
          if (rendererRef.current) rendererRef.current.toneMappingExposure = eCfg.exposure;
          if (hemiLightRef.current) {
            hemiLightRef.current.color.set(eCfg.hemiSky);
            hemiLightRef.current.groundColor.set(eCfg.hemiGround);
            hemiLightRef.current.intensity = eCfg.hemiIntensity;
          }
          if (sunLightRef.current) {
            sunBasePosRef.current = [...eCfg.sunPos];
            sunLightRef.current.color.set(eCfg.sunColor);
            sunLightRef.current.intensity = eCfg.sunIntensity * 0.92;
            sunLightRef.current.position.set(...eCfg.sunPos);
          }
          if (frontFillLightRef.current) {
            frontFillLightRef.current.intensity = Math.max(0.58, eCfg.hemiIntensity * 0.78);
          }
          if (rimLightRef.current) {
            rimLightRef.current.color.set(eCfg.rimColor);
            rimLightRef.current.intensity = eCfg.rimIntensity;
          }
          threeSceneRef.current.fog = new THREE.FogExp2(newWorld.fogColor.getHex(), eCfg.fogDensity * 0.52);
          playStateRef.current.envSignature = sig;
        }
        if (threeSceneRef.current) {
          // Pure Dynamic 3D Mode during export: eliminate static image and render real dynamic 3D world
          if (backdropMeshRef.current) {
            backdropMeshRef.current.visible = false;
          }
          if (worldRef.current) {
            if (threeSceneRef.current.background !== worldRef.current.skyColor) {
              threeSceneRef.current.background = worldRef.current.skyColor;
            }
            if (worldRef.current.group) {
              worldRef.current.group.children.forEach((c) => {
                if (
                  c instanceof THREE.Mesh &&
                  c.geometry instanceof THREE.SphereGeometry &&
                  (c.geometry as THREE.SphereGeometry).parameters.radius > 30
                ) {
                  c.visible = true;
                }
              });
            }
          }
        }

        const totalFrames = Math.max(24, tl?.total_frames || Math.round((sc.duration_seconds || 3.2) * fps));
        const tlLines = tl?.lines || [];

        const { characters: exportChars, storyCast: exportCast } = useStudioStore.getState();
        const exportPool = exportCast && exportCast.length > 0
          ? Array.from(new Map([...exportCast, ...exportChars].map((c) => [c.id, c])).values())
          : exportChars;
        const { primaryChar, companionChar, hasCompanion } = resolveSceneCharacters(
          sc,
          activeCharacter,
          companionCharacter,
          exportPool
        );
        syncSceneCharactersRef.current?.(primaryChar, hasCompanion ? companionChar : null, sc, exportPool);
        const isExportSoloScene =
          sc.interaction === "solo" ||
          sc.companion_character_id === "none" ||
          (!sc.companion_character_id &&
            sc.active_characters &&
            sc.active_characters.length <= 1);
        const useCompanion = Boolean(!isExportSoloScene && hasCompanion && companionChar && companionRigRef.current);
        if (!useCompanion && companionRigRef.current) {
          companionRigRef.current.root.visible = false;
        }
        const fadeFrames = Math.min(8, Math.floor(totalFrames * 0.14));

        for (let f = 0; f < totalFrames; f++) {
          const t = f / fps;
          const progress = f / Math.max(1, totalFrames - 1);
          const expPhaseActions = resolveScenePhaseActions(
            sc.action_phases,
            progress,
            expDirectives.heroAction,
            expDirectives.companionAction
          );

          const absFrame = (tl?.start_frame || 0) + f;
          const activeLine = tlLines.find(
            (ln) => absFrame >= ln.start_frame && absFrame < ln.start_frame + ln.frames
          );

          let heroMouth = 0;
          let compMouth = 0;
          let heroViseme: VisemeClass = "REST";
          let compViseme: VisemeClass = "REST";
          let duoSpeaker: "hero" | "companion" | "none" = "none";
          let localT = 0;
          let activeRole: "hero" | "companion" | "narrator" = "narrator";
          let activeSpeakerName = primaryChar?.name || activeCharacter.name;
          let lipSyncTargetId: string | null = null;
          const speakerMouthMap: Record<string, number> = {};
          const speakerVisemeMap: Record<string, VisemeClass> = {};

          if (activeLine) {
            localT = (absFrame - activeLine.start_frame) / fps;
            const isNarrator = isVisualOrNarratorSpeechLine(activeLine, sc);
            const mSample = isNarrator
              ? { mouthOpen: 0, viseme: "REST" as VisemeClass }
              : sampleDialogueVisemeAtTime(activeLine.subtitle_words, localT);
            const mVal = isNarrator ? 0 : computeMouthFromWords(activeLine.subtitle_words, localT);
            const mVis = mSample.viseme;

            if (isNarrator) {
              activeRole = "narrator";
              duoSpeaker = "none";
              activeSpeakerName = "Narrator";
              lipSyncTargetId = null;
            } else {
              lipSyncTargetId =
                activeLine.lip_sync_target_id ||
                (activeLine.speaker_id && activeLine.speaker_id !== "narrator"
                  ? activeLine.speaker_id
                  : null);

              if (!lipSyncTargetId) {
                const targetName = (activeLine.speaker_name || activeLine.speaker || "").toLowerCase();
                const matchedChar = exportPool.find(
                  (c) =>
                    c.name.toLowerCase() === targetName ||
                    c.id.toLowerCase() === targetName ||
                    c.name.toLowerCase().includes(targetName) ||
                    (targetName.length > 2 && targetName.includes(c.name.toLowerCase().split(" ")[0])) ||
                    ((c.species || "").toLowerCase() === targetName) ||
                    ((c.body_type || "").toLowerCase() === targetName)
                );
                if (matchedChar) {
                  lipSyncTargetId = matchedChar.id;
                  activeSpeakerName = matchedChar.name;
                } else if (activeLine.speaker === "companion" && companionChar) {
                  lipSyncTargetId = companionChar.id;
                  activeSpeakerName = companionChar.name;
                } else if (activeLine.speaker === "hero" && primaryChar) {
                  lipSyncTargetId = primaryChar.id;
                  activeSpeakerName = primaryChar.name;
                } else {
                  lipSyncTargetId = null;
                }
              }

              if (!lipSyncTargetId) {
                activeRole = "narrator";
                duoSpeaker = "none";
              } else {
                if (lipSyncTargetId && mVal > 0) {
                  speakerMouthMap[lipSyncTargetId] = mVal;
                  speakerVisemeMap[lipSyncTargetId] = mVis;
                }
                if (activeLine.lip_sync_target_id && mVal > 0) {
                  speakerMouthMap[activeLine.lip_sync_target_id] = mVal;
                  speakerVisemeMap[activeLine.lip_sync_target_id] = mVis;
                }

                if (lipSyncTargetId === companionChar?.id || activeLine.speaker === "companion" || (companionChar && activeLine.speaker_id === companionChar.id)) {
                  activeRole = "companion";
                  duoSpeaker = "companion";
                  compMouth = mVal;
                  compViseme = mVis;
                  activeSpeakerName = companionChar?.name || "Co-Star";
                  if (companionChar?.id) {
                    speakerMouthMap[companionChar.id] = mVal;
                    speakerVisemeMap[companionChar.id] = mVis;
                  }
                } else if (lipSyncTargetId === primaryChar?.id || activeLine.speaker === "hero" || (primaryChar && activeLine.speaker_id === primaryChar.id)) {
                  activeRole = "hero";
                  duoSpeaker = "hero";
                  heroMouth = mVal;
                  heroViseme = mVis;
                  activeSpeakerName = primaryChar?.name || activeCharacter.name;
                  if (primaryChar?.id) {
                    speakerMouthMap[primaryChar.id] = mVal;
                    speakerVisemeMap[primaryChar.id] = mVis;
                  }
                } else {
                  activeRole = "companion";
                  duoSpeaker = "none";
                  const cObj = exportPool.find((c) => c.id === lipSyncTargetId);
                  activeSpeakerName = cObj?.name || activeLine.speaker_name || activeLine.speaker;
                }
              }
            }
          }

          const activeEmo = sc.character_emotion || primaryChar?.expression || activeCharacter.expression || "happy";

          const isPortrait = aspectRatio === "9:16";
          const isMultiCharacter = Boolean(
            (sc.stage_placements && sc.stage_placements.length > 2) ||
            (sc.active_characters && sc.active_characters.length > 2) ||
            (stageRosterRef.current.size > 2 && sc.stage_placements && sc.stage_placements.length > 1)
          );

          if (isMultiCharacter) {
            animateMultiCharacterStage3D(stageRosterRef.current, worldRef.current, {
              stagePlacements: sc.stage_placements,
              activeCharacters: sc.active_characters,
              activeSpeakerId: activeRole === "narrator" || !lipSyncTargetId ? undefined : lipSyncTargetId,
              speakerMouthMap,
              speakerVisemeMap,
              heroMouth,
              companionMouth: compMouth,
              heroViseme,
              companionViseme: compViseme,
              interaction: expDirectives.interaction || "solo",
              heroAction: expPhaseActions.heroAction,
              companionAction: expPhaseActions.companionAction,
              activeSpeaker: duoSpeaker,
              t,
              progress,
              isPortrait,
              beatTag: sc.beat_tag,
              microActions: sc.micro_actions,
            });
            applySceneSplineAndClipOverrides(sc, rigRef.current, progress, 1 / fps);

            updateCameraMultiStage3D(
              cameraRef.current,
              stageRosterRef.current,
              sc.camera_movement || "zoom_in",
              progress,
              t,
              sc.active_speaker_id,
              sc.camera_shot || "auto",
              sc.camera_choreography,
              isPortrait
            );
          } else {
            animateDuoCharacters3D(rigRef.current, useCompanion ? companionRigRef.current : null, worldRef.current, {
              interaction: expDirectives.interaction || (useCompanion ? "walk_and_talk" : "solo"),
              heroAction: expPhaseActions.heroAction,
              companionAction: expPhaseActions.companionAction,
              activeSpeaker: duoSpeaker,
              heroMouth,
              companionMouth: compMouth,
              heroViseme,
              companionViseme: compViseme,
              t,
              progress,
              moveAcrossScene: true,
              beatTag: sc.beat_tag,
              heroEmotion: activeEmo,
              companionEmotion: companionCharacter?.expression || activeEmo,
              microActions: sc.micro_actions,
              cameraChoreography: sc.camera_choreography,
              isPortrait,
            });
            applySceneSplineAndClipOverrides(sc, rigRef.current, progress, 1 / fps);
            updateCameraDuo3D(
              cameraRef.current,
              rigRef.current,
              companionRigRef.current,
              sc.camera_movement || "zoom_in",
              progress,
              t,
              useCompanion,
              sc.camera_shot || "auto",
              duoSpeaker,
              sc.camera_choreography,
              isPortrait
            );
          }

          updateDynamicShadowTracking(sunLightRef.current, rigRef.current, useCompanion ? companionRigRef.current : null);
          syncStudioEffectsAndPhysics(
            sIdx,
            t,
            1 / fps,
            rigRef.current,
            useCompanion ? companionRigRef.current : null,
            stageRosterRef.current
          );
          updateBokehAndOutlinePass(
            cameraRef.current,
            sc,
            rigRef.current,
            useCompanion ? companionRigRef.current : null,
            duoSpeaker,
            sc.camera_shot || "auto"
          );

          // Smooth fade-in on first frames & gentle dip-to-black at end of scene (except outro blend)
          const fadeIn = f < fadeFrames ? (1 - f / fadeFrames) * 0.72 : 0;
          const fadeOut =
            sIdx < curScenes.length - 1 && f >= totalFrames - fadeFrames
              ? ((f - (totalFrames - fadeFrames)) / fadeFrames) * 0.72
              : 0;
          renderComposite(Math.max(fadeIn, fadeOut));

          if (includeSubtitles && activeLine && activeLine.subtitle_words?.length > 0) {
            drawSubtitlesOnCanvas(
              ctx,
              activeLine.subtitle_words,
              localT,
              width,
              height,
              activeSpeakerName,
              activeRole
            );
          }

          // Anti-theft channel branding watermark badge (Zunivo Studio / @TheZunivoStudio)
          if (activeWatermarkEnabled) {
            drawChannelWatermarkOnCanvas(
              ctx,
              width,
              height,
              activeChannelName,
              activeHandle,
              activePosition,
              aspectRatio === "9:16"
            );
          }

          chunkBuf.push(compCanvas.toDataURL("image/jpeg", 0.95));
          if (chunkBuf.length >= BATCH_SIZE) {
            await flushChunk();
            await new Promise((r) => setTimeout(r, 0));
          }
        }
      }

      // 3. Closing Fade-Out & "THE END" Card Frames (continuing last scene gently beneath fade!)
      for (let f = 0; f < session.outro_frames; f++) {
        const p = f / Math.max(1, session.outro_frames - 1);
        renderComposite(0);
        drawOutroCardOnCanvas(ctx, width, height, endingText || "Crafted with Hybrid 3D Cast Studio", p);
        if (activeWatermarkEnabled) {
          drawChannelWatermarkOnCanvas(
            ctx,
            width,
            height,
            activeChannelName,
            activeHandle,
            activePosition,
            aspectRatio === "9:16"
          );
        }
        chunkBuf.push(compCanvas.toDataURL("image/jpeg", 0.95));
        if (chunkBuf.length >= BATCH_SIZE) await flushChunk();
      }
      await flushChunk();

      setExportProgress(90);
      const codecLabel = (exportProf?.codec || "h264").toUpperCase();
      const containerLabel = (exportProf?.container || "mp4").toUpperCase();
      setExportStage(`Mastering ${codecLabel} ${width}x${height} ${fps}fps ${containerLabel} + voices, Foley & score...`);

      const job = await finishFrameRender(session.job_id, backgroundMusic, exportProf, effectiveAudioGains);

      setExportProgress(100);
      setExportStage(`3D Cartoon ${containerLabel} Masterpiece Ready!`);
      await loadGallery();

      if (job.video_url) {
        setIsTheaterOpen(false);
        playVideoUrl(job.video_url);
      }
    } catch (err: any) {
      alert(`3D Export Error: ${err.message}`);
    } finally {
      isExportingRef.current = false;
      setIsExporting(false);
      // Restore preview viewport dimensions
      if (mountRef.current && rendererRef.current && cameraRef.current) {
        const w = mountRef.current.clientWidth || 1280;
        const h = mountRef.current.clientHeight || 720;
        rendererRef.current.setSize(w, h);
        if (msaaTargetRef.current) msaaTargetRef.current.setSize(w, h);
        if (composerRef.current) composerRef.current.setSize(w, h);
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
      }
    }
  };

  const currentScene = scenes[sceneIdx];
  const currentLine = currentScene?.dialogue_lines?.[lineIdx];
  const displayWords = currentLine?.subtitle_words?.length ? currentLine.subtitle_words : currentScene?.subtitle_words;
  const activeWord = displayWords?.find((w) => lineTime >= w.start && lineTime <= w.end);

  // Progressive chunking: 2 words per phrase in 9:16 Shorts to prevent edge cutoffs, 4 words in 16:9 widescreen
  const PHRASE_SIZE = aspectRatio === "9:16" ? 2 : 4;
  let activeWordIdx = -1;
  if (displayWords && displayWords.length > 0) {
    activeWordIdx = displayWords.findIndex((w) => lineTime >= w.start && lineTime <= w.end);
    if (activeWordIdx === -1) {
      for (let i = 0; i < displayWords.length; i++) {
        if (lineTime < displayWords[i].start) {
          if (i > 0 && lineTime - displayWords[i - 1].end < 0.6) activeWordIdx = i - 1;
          break;
        }
      }
    }
    if (activeWordIdx === -1 && displayWords.length > 0 && lineTime <= displayWords[displayWords.length - 1].end + 0.4) {
      activeWordIdx = displayWords.length - 1;
    }
  }

  let currentPhraseWords: SubtitleWord[] = [];
  if (displayWords && displayWords.length > 0) {
    if (activeWordIdx === -1) {
      currentPhraseWords = displayWords.slice(0, Math.min(displayWords.length, PHRASE_SIZE));
    } else {
      const chunkStart = Math.floor(activeWordIdx / PHRASE_SIZE) * PHRASE_SIZE;
      currentPhraseWords = displayWords.slice(chunkStart, Math.min(displayWords.length, chunkStart + PHRASE_SIZE));
    }
  }

  let fallbackTextChunk = "";
  const rawFallback = currentLine?.text || currentScene?.narration_text || "";
  if (rawFallback) {
    const rawWords = rawFallback.trim().split(/\s+/);
    if (rawWords.length <= PHRASE_SIZE) {
      fallbackTextChunk = rawFallback;
    } else {
      const dur = Math.max(1, currentLine?.duration_seconds || currentScene?.duration_seconds || 4);
      const progress = Math.min(0.99, Math.max(0, lineTime / dur));
      const totalChunks = Math.ceil(rawWords.length / PHRASE_SIZE);
      const curChunkIdx = Math.min(totalChunks - 1, Math.floor(progress * totalChunks));
      const start = curChunkIdx * PHRASE_SIZE;
      fallbackTextChunk = rawWords.slice(start, start + PHRASE_SIZE).join(" ");
    }
  }

  const activeTheaterPool = storyCast && storyCast.length > 0
    ? Array.from(new Map([...storyCast, ...characters].map((c) => [c.id, c])).values())
    : characters;
  const { primaryChar: curTheaterHero, companionChar: curTheaterComp, hasCompanion: curTheaterHasComp } = resolveSceneCharacters(
    currentScene,
    activeCharacter,
    companionCharacter,
    activeTheaterPool
  );

  const activeSpeakerName =
    currentLine?.speaker_name ||
    (playStateRef.current.activeSpeaker === "companion"
      ? curTheaterComp?.name || companionCharacter?.name
      : playStateRef.current.activeSpeaker === "narrator"
        ? "Narrator"
        : curTheaterHero?.name || activeCharacter?.name);

  return (
    <div className="fixed inset-0 w-screen h-screen z-50 bg-black flex flex-col overflow-hidden select-none animate-fadeIn">
      <div className="relative w-full h-full bg-slate-950 overflow-hidden flex flex-col">
        {/* Top Cinema Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800 bg-slate-950 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-white text-sm sm:text-base flex flex-wrap items-center gap-2">
                HYBRID 3D CAST CINEMA STUDIO
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  4x MSAA • Bloom • Lip-Sync
                </span>
                {curTheaterHasComp && curTheaterComp && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                    <Users className="w-3 h-3" /> {curTheaterHero?.name || activeCharacter?.name} & {curTheaterComp.name}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                {projectTitle} • Scene {sceneIdx + 1}/{scenes.length} ({(currentScene?.interaction || "walk_and_talk").replace(/_/g, " ")} • {(currentScene?.environment || "sunny_park").replace(/_/g, " ")})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 100% Pure 3D WebGL Studio Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-[11px] font-bold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              100% Pure 3D WebGL Stage
            </div>

            <button
              onClick={() => {
                stopPlayback();
                setIsTheaterOpen(false);
              }}
              disabled={isExporting}
              className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
              title="Close Cinema Theater (Esc)"
            >
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono">ESC</kbd>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pro Director Toolbar (Color Grade, Camera Framing, Cinema Letterbox, Scene Scrubber) */}
        <div className="px-5 py-2 bg-slate-900/95 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Color Grade Selector */}
            <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-lg px-2 py-1">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400 font-semibold">Grade:</span>
              <select
                value={cinemaFilter}
                disabled={isExporting}
                onChange={(e) => setCinemaFilter(e.target.value as any)}
                className="bg-transparent text-slate-100 font-bold focus:outline-none cursor-pointer"
              >
                <option value="pixar_vibrant" className="bg-slate-900">Pixar Vibrant</option>
                <option value="golden_magic" className="bg-slate-900">Golden Hour Magic</option>
                <option value="moonlight_noir" className="bg-slate-900">Moonlight Fairytale</option>
                <option value="storybook_soft" className="bg-slate-900">Storybook Soft</option>
              </select>
            </div>

            {/* Live Director Camera Angle */}
            <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-lg px-2 py-1">
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-400 font-semibold">Shot:</span>
              <select
                value={liveCameraShot}
                disabled={isExporting}
                onChange={(e) => setLiveCameraShot(e.target.value)}
                className="bg-transparent text-slate-100 font-bold focus:outline-none cursor-pointer"
              >
                <option value="auto" className="bg-slate-900">Auto Director</option>
                <option value="wide" className="bg-slate-900">Wide Establishing</option>
                <option value="medium" className="bg-slate-900">Medium Two-Shot</option>
                <option value="closeup" className="bg-slate-900">Hero Close-Up</option>
                <option value="over_shoulder" className="bg-slate-900">Over-Shoulder Duo</option>
                <option value="low_angle" className="bg-slate-900">Low-Angle Epic</option>
              </select>
            </div>

            {/* 2.39:1 Anamorphic Letterbox Toggle */}
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setEnableLetterbox(!enableLetterbox)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer ${
                enableLetterbox
                  ? "bg-amber-500/20 border-amber-400/60 text-amber-300"
                  : "bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white"
              }`}
              title="Toggle 2.39:1 Anamorphic Cinema Bars"
            >
              <RectangleHorizontal className="w-3.5 h-3.5" />
              2.39:1 Cinema Bars
            </button>
          </div>

          {/* Interactive Scene Timeline Quick-Jump Pills */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
            {scenes.map((sc, idx) => (
              <button
                key={sc.scene_index ?? idx}
                type="button"
                disabled={isExporting}
                onClick={() => {
                  setSceneIdx(idx);
                  playStateRef.current.sceneIdx = idx;
                  if (isPlaying) playSceneAt(idx);
                }}
                className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer shrink-0 ${
                  idx === sceneIdx
                    ? "bg-cyan-500 text-slate-950 shadow"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white"
                }`}
              >
                S{idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Hybrid 3D Cinema Stage */}
        <div className="relative bg-black flex items-center justify-center p-2 sm:p-4 flex-1 min-h-0">
          <div
            className={`relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl ${
              aspectRatio === "16:9" ? "h-full max-h-full max-w-full aspect-video" : "h-full max-h-full aspect-[9/16]"
            }`}
          >
            <div ref={mountRef} className="w-full h-full" />

            {/* Optional Live 2.39:1 Letterbox Matte Overlay (widescreen only) */}
            {enableLetterbox && aspectRatio === "16:9" && (
              <>
                <div className="absolute top-0 inset-x-0 h-[8.5%] bg-black pointer-events-none z-10" />
                <div className="absolute bottom-0 inset-x-0 h-[8.5%] bg-black pointer-events-none z-10" />
              </>
            )}

            {/* Live Channel Watermark Overlay (Anti-theft channel badge) */}
            {activeWatermarkEnabled && (
              <div
                className={`absolute z-20 pointer-events-none select-none flex items-center gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-sky-400/40 bg-slate-950/80 backdrop-blur-md shadow-lg ${
                  activePosition === "top_left" ? "left-3 sm:left-4" : "right-3 sm:right-4"
                } ${aspectRatio === "9:16" ? "top-5 sm:top-6" : "top-3 sm:top-4"}`}
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow shrink-0">
                  <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white text-white ml-0.5" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] sm:text-[11px] font-black text-white tracking-wide">
                    {activeChannelName}
                  </span>
                  <span className="text-[8px] sm:text-[9px] font-bold text-sky-400">
                    {activeHandle}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Live Karaoke Subtitles Overlay — cinematic single-line */}
          {includeSubtitles && currentScene && isPlaying && (
            <div className="absolute bottom-5 inset-x-0 flex flex-col items-center pointer-events-none px-4 z-20 gap-1 animate-fadeIn">
              {/* Speaker name label */}
              {activeSpeakerName && (
                <div
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider"
                  style={{
                    background: "rgba(0,0,0,0.65)",
                    color:
                      playStateRef.current.activeSpeaker === "companion"
                        ? "#FBBF24"
                        : playStateRef.current.activeSpeaker === "narrator"
                        ? "#C084FC"
                        : "#67E8F9",
                  }}
                >
                  {activeSpeakerName.toUpperCase()}
                </div>
              )}
              {/* Responsive subtitle pill with kinetic word wrap */}
              <div
                className="px-3.5 py-1.5 rounded-xl shadow-2xl text-center max-w-[88%] mx-auto border border-white/10 backdrop-blur-sm"
                style={{ background: "rgba(0,0,0,0.78)", borderRadius: "10px" }}
              >
                <p
                  className="text-sm sm:text-base md:text-lg font-black tracking-wide leading-relaxed flex flex-wrap items-center justify-center gap-1.5 break-words"
                  style={{
                    fontFamily:
                      subtitleStyle === "kinetic_pop"
                        ? "'Montserrat', 'Impact', sans-serif"
                        : "'Space Grotesk', system-ui, sans-serif",
                  }}
                >
                  {currentPhraseWords && currentPhraseWords.length > 0 ? (
                    currentPhraseWords.map((w, wi) => {
                      const isAct = activeWord?.word === w.word;
                      const isKinetic = subtitleStyle === "kinetic_pop";
                      return (
                        <span
                          key={wi}
                          className="inline-block mx-1 transition-all duration-100"
                          style={{
                            color: isKinetic
                              ? (isAct ? "#000000" : "#FFFFFF")
                              : (isAct ? "#FDE047" : "#FFFFFF"),
                            backgroundColor: isKinetic && isAct ? "#FACC15" : "transparent",
                            padding: isKinetic && isAct ? "2px 8px" : "0px",
                            borderRadius: isKinetic ? "8px" : "0px",
                            textShadow: isKinetic && isAct ? "none" : "2px 2px 8px rgba(0,0,0,0.9)",
                            transform: isKinetic && isAct ? "scale(1.22) translateY(-2px)" : isAct ? "scale(1.08)" : "scale(1)",
                            fontWeight: 900,
                          }}
                        >
                          {w.word.toUpperCase()}
                        </span>
                      );
                    })
                  ) : (
                    <span style={{ color: "#FFFFFF" }}>{fallbackTextChunk.toUpperCase()}</span>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* 3D Transform Gizmo Staging Overlay Bar */}
          {isGizmoActive && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-emerald-500/40 shadow-2xl shadow-emerald-500/10 text-xs">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5 shrink-0">
                🛠 Staging
              </span>

              {/* Gizmo Mode */}
              <div className="flex items-center p-0.5 rounded-lg bg-white/[0.06] border border-white/[0.08]">
                <button
                  onClick={() => setGizmoMode("translate")}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    gizmoMode === "translate" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                  title="Translate mode (Hotkey: W)"
                >
                  Pos (W)
                </button>
                <button
                  onClick={() => setGizmoMode("rotate")}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    gizmoMode === "rotate" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                  title="Rotate mode (Hotkey: E)"
                >
                  Rot (E)
                </button>
                <button
                  onClick={() => setGizmoMode("scale")}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    gizmoMode === "scale" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                  title="Scale mode (Hotkey: R)"
                >
                  Scale (R)
                </button>
              </div>

              {/* Target Selector: Characters, IK Limbs, Spline Handles */}
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.06] border border-white/[0.08]">
                <select
                  value={stagingTarget}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setStagingTarget(val);
                    if (val === "hero" || val === "companion") {
                      setGizmoTarget(val);
                    }
                  }}
                  className="bg-slate-900 border border-white/[0.1] rounded px-2 py-1 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
                >
                  <option value="hero">Hero Root</option>
                  {companionRigRef.current && <option value="companion">Companion</option>}
                  <option value="hero_hand_r">Right Hand (IK)</option>
                  <option value="hero_hand_l">Left Hand (IK)</option>
                  <option value="hero_look_at">Head Look-At (IK)</option>
                  <option value="spline_waypoint">Spline Waypoints</option>
                </select>

                {stagingTarget === "spline_waypoint" && splinePathRef.current && (
                  <div className="flex items-center gap-1 ml-1 pl-1 border-l border-white/[0.1]">
                    <select
                      value={selectedWaypointIndex}
                      onChange={(e) => setSelectedWaypointIndex(Number(e.target.value))}
                      className="bg-slate-900 border border-white/[0.1] rounded px-1.5 py-1 text-[10px] font-mono text-cyan-300 focus:outline-none cursor-pointer"
                    >
                      {splinePathRef.current.waypoints.map((_, i) => (
                        <option key={i} value={i}>
                          WP #{i + 1}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        if (splinePathRef.current) {
                          const newIdx = splinePathRef.current.addWaypoint();
                          setWaypointCount(splinePathRef.current.waypoints.length);
                          setSelectedWaypointIndex(newIdx);
                        }
                      }}
                      className="px-1.5 py-0.5 rounded bg-cyan-600/30 hover:bg-cyan-600/50 text-[10px] text-cyan-200 font-bold cursor-pointer"
                      title="Add Waypoint to Motion Path"
                    >
                      +WP
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (splinePathRef.current && splinePathRef.current.waypoints.length > 2) {
                          splinePathRef.current.removeWaypoint(selectedWaypointIndex);
                          setWaypointCount(splinePathRef.current.waypoints.length);
                          setSelectedWaypointIndex(Math.max(0, selectedWaypointIndex - 1));
                        }
                      }}
                      disabled={!splinePathRef.current || splinePathRef.current.waypoints.length <= 2}
                      className="px-1.5 py-0.5 rounded bg-rose-600/30 hover:bg-rose-600/50 disabled:opacity-30 text-[10px] text-rose-200 font-bold cursor-pointer"
                      title="Delete Selected Waypoint"
                    >
                      -WP
                    </button>
                  </div>
                )}
              </div>

              {/* Grid Snapping Toggle */}
              <button
                type="button"
                onClick={() => setIsGridSnapEnabled(!isGridSnapEnabled)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                  isGridSnapEnabled
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm"
                    : "bg-white/[0.04] text-slate-400 hover:text-white border-white/[0.08]"
                }`}
                title="Toggle 0.25m Magnetic Grid Snapping"
              >
                <Magnet className="w-3 h-3" />
                <span>Snap 0.25m</span>
              </button>

              {/* Coordinates */}
              <span className="font-mono text-[10px] text-slate-300 hidden md:inline">
                [{gizmoCoords.x}, {gizmoCoords.y}, {gizmoCoords.z}]
              </span>

              {/* Save Button */}
              <button
                onClick={handleSaveStagingPlacement}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-all cursor-pointer shadow-md shadow-emerald-600/20"
                title="Save Staging, Waypoints & IK Targets"
              >
                Save
              </button>

              {stagingSavedToast && (
                <span className="text-[10px] font-bold text-emerald-300 animate-in fade-in">
                  ✓ {stagingSavedToast}
                </span>
              )}
            </div>
          )}

          {/* Exporting Overlay */}
          {isExporting && (
            <div className="absolute inset-0 bg-slate-950/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 space-y-4 z-30">
              <Sparkles className="w-10 h-10 text-cyan-400 animate-spin" />
              <div className="text-center space-y-1">
                <h4 className="text-lg font-black text-white">Exporting Real 3D Animated MP4 ({exportProgress}%)</h4>
                <p className="text-xs text-slate-300">{exportStage}</p>
              </div>
              <div className="w-full max-w-md h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Controls Footer */}
        <div className="px-5 py-3.5 bg-slate-950/85 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleTogglePlay}
              disabled={isExporting || scenes.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
              {isPlaying ? "Pause 3D Movie" : "Play Live 3D Movie"}
            </button>

            <button
              onClick={() => playSceneAt((sceneIdx + 1) % Math.max(1, scenes.length))}
              disabled={isExporting || scenes.length <= 1}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 cursor-pointer"
              title="Next Scene"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                stopPlayback();
                setSceneIdx(0);
                playSceneAt(0);
              }}
              disabled={isExporting}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Restart Movie"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setIsMuted((m) => {
                  const next = !m;
                  if (audioRef.current) audioRef.current.muted = next;
                  if (bgmAudioRef.current) bgmAudioRef.current.muted = next;
                  foleyAudioEngine.setMuted(next);
                  return next;
                });
              }}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Mute / Unmute"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Cinematic Depth of Field (Bokeh) & Contact Shadows (GTAO) Toggles */}
            <button
              onClick={() => {
                enableBokehRef.current = !enableBokehRef.current;
                if (!enableBokehRef.current && bokehPassRef.current) bokehPassRef.current.enabled = false;
                setRerenderTick((t) => t + 1);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                enableBokehRef.current
                  ? "bg-purple-900/50 border-purple-500/60 text-purple-200"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title="Toggle Cinematic Depth of Field (Bokeh blur in close-ups)"
            >
              🎥 Bokeh DOF: {enableBokehRef.current ? "ON" : "OFF"}
            </button>

            <button
              onClick={() => {
                enableGTAORef.current = !enableGTAORef.current;
                if (gtaoPassRef.current) gtaoPassRef.current.enabled = enableGTAORef.current;
                setRerenderTick((t) => t + 1);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                enableGTAORef.current
                  ? "bg-cyan-900/50 border-cyan-500/60 text-cyan-200"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title="Toggle Screen-Space Ambient Occlusion (GTAO soft contact shadows)"
            >
              🌟 GTAO: {enableGTAORef.current ? "ON" : "OFF"}
            </button>

            {/* Pixar Soft Cinema vs 2.5D Comic Ink Mode */}
            <button
              onClick={() => {
                const next = renderStyle === "pixar_cinema" ? "comic_ink" : "pixar_cinema";
                setRenderStyle(next);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                renderStyle === "pixar_cinema"
                  ? "bg-indigo-900/50 border-indigo-500/60 text-indigo-200"
                  : "bg-pink-900/50 border-pink-500/60 text-pink-200"
              }`}
              title="Switch between Pixar Soft Cinema shading and 2.5D Comic Ink edge outlines"
            >
              🎨 {renderStyle === "pixar_cinema" ? "Pixar Soft" : "2.5D Ink"}
            </button>

            {/* Hormozi-Style Kinetic Pop Subtitles Toggle */}
            <button
              onClick={() => {
                const nextStyle = subtitleStyle === "kinetic_pop" ? "cartoon_bold" : "kinetic_pop";
                setSubtitleStyle(nextStyle);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                subtitleStyle === "kinetic_pop"
                  ? "bg-amber-900/50 border-amber-500/60 text-amber-200"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title="Toggle Viral Kinetic Pop Subtitles (Hormozi / Shorts bouncy style)"
            >
              🔥 Kinetic Pop: {subtitleStyle === "kinetic_pop" ? "ON" : "OFF"}
            </button>

            {/* 3D Transform Gizmo Staging Toggle */}
            <button
              onClick={() => {
                if (isPlaying) stopPlayback();
                setIsGizmoActive(!isGizmoActive);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isGizmoActive
                  ? "bg-emerald-600/50 border-emerald-400 text-emerald-200 shadow-lg shadow-emerald-500/20"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title="Toggle 3D Runtime Transform Gizmo for character staging (Translate W, Rotate E, Scale R)"
            >
              🛠 3D Gizmo: {isGizmoActive ? "ON" : "OFF"}
            </button>
            {/* Broadcast Quality Picker */}
            <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs">
              <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={exportQuality}
                disabled={isExporting}
                onChange={(e) => setExportQuality(e.target.value as any)}
                className="bg-transparent text-slate-100 font-bold focus:outline-none cursor-pointer"
              >
                <option value="1080p_30" className="bg-slate-900">Full HD 1080p • 30fps</option>
                <option value="720p_24" className="bg-slate-900">HD 720p • 24fps</option>
              </select>
            </div>

            <button
              onClick={handleExportReal3DMovie}
              disabled={isExporting || scenes.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-xl shadow-emerald-500/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export {exportQuality === "1080p_30" ? "1080p 3D MP4" : "720p 3D MP4"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
