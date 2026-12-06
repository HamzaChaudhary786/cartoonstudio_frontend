"use client";

import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { Character } from "@/types/studio";
import { useStudioStore } from "@/store/useStudioStore";
import {
  buildCartoonCharacter3D,
  buildEnvironment3D,
  animateCharacterAndWorld3D,
  animateDuoCharacters3D,
  applyStudioEnvironment3D,
  getEnvironmentLightingConfig,
  resolveVisualDirectives,
  VisualDirectives,
  mapClipIdToActionName,
  applySkeletalClipOverride,
  CharacterRig3D,
  World3D,
} from "@/lib/threeCartoonEngine";
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Eye,
  Maximize2,
  Move,
  ScanFace,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface ThreeCharacterCanvasHandle {
  captureSnapshot: () => string | undefined;
  setFaceFocus: () => void;
  setFrontView: () => void;
  setThreeQuarterView: () => void;
  setFullBodyView: () => void;
  resetAngle: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface Props {
  character: Partial<Character>;
  companionCharacter?: Partial<Character> | null;
  action?: string;
  companionAction?: string;
  interaction?: string;
  environment?: string;
  timeOfDay?: string;
  weather?: string;
  sceneProp?: string;
  beatTag?: string;
  heightClass?: string;
  showControls?: boolean;
  isTalking?: boolean;
  activeSpeaker?: "hero" | "companion" | "narrator" | "none";
  defaultFaceZoom?: boolean;
  visualDesc?: string;
  targetObjects?: string[];
}

const ANIMATION_MODES = [
  { id: "talk", label: "Talk" },
  { id: "wave", label: "Wave" },
  { id: "walk", label: "Walk" },
  { id: "fly", label: "Fly" },
  { id: "jump", label: "Jump" },
  { id: "celebrate", label: "Dance" },
  { id: "sit_bench", label: "Bench" },
  { id: "sleep_bed", label: "Bed" },
  { id: "play_slide", label: "Slide" },
];

export const ThreeCharacterCanvas = forwardRef<ThreeCharacterCanvasHandle, Props>(
  (
    {
      character,
      companionCharacter = null,
      action: propAction,
      companionAction: propCompanionAction,
      interaction = "face_to_face",
      environment = "sunny_park",
      timeOfDay = "morning",
      weather = "sparkles",
      sceneProp,
      beatTag,
      heightClass = "h-80",
      showControls = true,
      isTalking = false,
      activeSpeaker = "hero",
      defaultFaceZoom = false,
      visualDesc = "",
      targetObjects,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const composerRef = useRef<EffectComposer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const stagePivotRef = useRef<THREE.Group | null>(null);
    const rigRef = useRef<CharacterRig3D | null>(null);
    const companionRigRef = useRef<CharacterRig3D | null>(null);
    const worldRef = useRef<World3D | null>(null);
    const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
    const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
    const frontFillRef = useRef<THREE.DirectionalLight | null>(null);
    const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
    const bloomPassRef = useRef<UnrealBloomPass | null>(null);

    const [activeAction, setActiveAction] = useState<string>(propAction || "talk");
    const [userActionOverride, setUserActionOverride] = useState<string | null>(null);
    const [lipSyncDemo, setLipSyncDemo] = useState<boolean>(isTalking);
    const [isPaused, setIsPaused] = useState<boolean>(false);
    const [activePreset, setActivePreset] = useState<"face" | "front" | "threeQuarter" | "full">(
      defaultFaceZoom ? "face" : "front"
    );

    // Turntable smooth angle targets and lerp state
    const targetRotYRef = useRef<number>(0);
    const currentRotYRef = useRef<number>(0);
    const targetRotXRef = useRef<number>(0);
    const currentRotXRef = useRef<number>(0);

    // Camera targets (smooth zoom and height focus)
    const initDist = defaultFaceZoom ? 1.62 : 3.8;
    const initLookY = defaultFaceZoom ? 1.62 : 1.15;
    const targetCamDistRef = useRef<number>(initDist);
    const currentCamDistRef = useRef<number>(initDist);
    const targetLookYRef = useRef<number>(initLookY);
    const currentLookYRef = useRef<number>(initLookY);

    const isDraggingRef = useRef<boolean>(false);
    const lastXRef = useRef<number>(0);
    const lastYRef = useRef<number>(0);

    const actionRef = useRef<string>(userActionOverride || propAction || activeAction);
    const compActionRef = useRef<string>(propCompanionAction || propAction || "talk");
    const interactionRef = useRef<string>(interaction);
    const talkRef = useRef<boolean>(isTalking || lipSyncDemo);
    const speakerRef = useRef<"hero" | "companion" | "narrator" | "none">(activeSpeaker);
    const beatTagRef = useRef<string | undefined>(beatTag);
    const isPausedRef = useRef<boolean>(isPaused);
    const directivesRef = useRef<VisualDirectives>(
      resolveVisualDirectives(visualDesc, {
        environment,
        timeOfDay,
        weather,
        heroAction: userActionOverride || propAction || activeAction,
        companionAction: propCompanionAction || propAction || "walk",
        interaction,
        sceneProp,
        targetObjects,
      })
    );

    useEffect(() => {
      directivesRef.current = resolveVisualDirectives(visualDesc, {
        environment,
        timeOfDay,
        weather,
        heroAction: userActionOverride || propAction || activeAction,
        companionAction: propCompanionAction || propAction || "walk",
        interaction,
        sceneProp,
        targetObjects,
      });
    }, [visualDesc, environment, timeOfDay, weather, userActionOverride, propAction, activeAction, propCompanionAction, interaction, sceneProp, targetObjects]);

    useEffect(() => {
      isPausedRef.current = isPaused;
    }, [isPaused]);

    useEffect(() => {
      beatTagRef.current = beatTag;
    }, [beatTag]);

    useEffect(() => {
      actionRef.current = userActionOverride || propAction || activeAction;
    }, [userActionOverride, propAction, activeAction]);

    useEffect(() => {
      compActionRef.current = propCompanionAction || propAction || "talk";
    }, [propCompanionAction, propAction]);

    useEffect(() => {
      interactionRef.current = interaction;
    }, [interaction]);

    useEffect(() => {
      talkRef.current = isTalking || lipSyncDemo;
    }, [isTalking, lipSyncDemo]);

    useEffect(() => {
      speakerRef.current = activeSpeaker;
    }, [activeSpeaker]);

    // Camera & Turntable preset controller
    const applyCameraPreset = (preset: "face" | "front" | "threeQuarter" | "full" | "reset") => {
      if (preset === "face") {
        targetLookYRef.current = 1.62;
        targetCamDistRef.current = 1.55;
        targetRotYRef.current = 0;
        targetRotXRef.current = 0;
        setActivePreset("face");
      } else if (preset === "front") {
        targetLookYRef.current = 1.15;
        targetCamDistRef.current = 3.6;
        targetRotYRef.current = 0;
        targetRotXRef.current = 0;
        setActivePreset("front");
      } else if (preset === "threeQuarter") {
        targetLookYRef.current = 1.15;
        targetCamDistRef.current = 3.6;
        targetRotYRef.current = 0.46; // ~26.3 degrees
        targetRotXRef.current = 0;
        setActivePreset("threeQuarter");
      } else if (preset === "full") {
        targetLookYRef.current = 1.05;
        targetCamDistRef.current = 4.8;
        targetRotYRef.current = 0;
        targetRotXRef.current = 0;
        setActivePreset("full");
      } else if (preset === "reset") {
        targetRotYRef.current = 0;
        targetRotXRef.current = 0;
        targetLookYRef.current = 1.15;
        targetCamDistRef.current = 3.6;
        setActivePreset("front");
      }
    };

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return undefined;
        if (composerRef.current) composerRef.current.render();
        else rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL("image/png");
      },
      setFaceFocus: () => applyCameraPreset("face"),
      setFrontView: () => applyCameraPreset("front"),
      setThreeQuarterView: () => applyCameraPreset("threeQuarter"),
      setFullBodyView: () => applyCameraPreset("full"),
      resetAngle: () => applyCameraPreset("reset"),
      zoomIn: () => {
        targetCamDistRef.current = Math.max(1.15, targetCamDistRef.current - 0.55);
        if (targetCamDistRef.current < 2.3) {
          const factor = (2.3 - targetCamDistRef.current) / (2.3 - 1.15);
          targetLookYRef.current = 1.15 + factor * (1.62 - 1.15);
        }
      },
      zoomOut: () => {
        targetCamDistRef.current = Math.min(6.2, targetCamDistRef.current + 0.55);
        if (targetCamDistRef.current >= 2.3) {
          targetLookYRef.current = 1.15;
        }
      },
    }));

    // Initialize WebGL Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = container.clientWidth || 400;
      const height = container.clientHeight || 320;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      // Turntable Stage Pivot Group: wraps all character rigs for clean 360 rotation & tilt
      const stagePivot = new THREE.Group();
      stagePivot.name = "stagePivot";
      scene.add(stagePivot);
      stagePivotRef.current = stagePivot;

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
      camera.position.set(0, initLookY + 0.22, initDist);
      camera.lookAt(0, initLookY, 0);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      applyStudioEnvironment3D(renderer, scene);
      rendererRef.current = renderer;

      const dpr = renderer.getPixelRatio();
      const msaaTarget = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(width * dpr)),
        Math.max(1, Math.floor(height * dpr)),
        { type: THREE.HalfFloatType, samples: 4 }
      );
      const composer = new EffectComposer(renderer, msaaTarget);
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      try {
        const gtaoPass = new GTAOPass(scene, camera, width, height);
        gtaoPass.blendIntensity = 0.34;
        composer.addPass(gtaoPass);
      } catch (err) {
        console.warn("[GTAOPass Canvas] Notice:", err);
      }
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.14, 0.32, 1.15);
      bloomPassRef.current = bloomPass;
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      composerRef.current = composer;

      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Studio Pixar Three-Point Lighting with Front Key & Rim
      const lightCfg = getEnvironmentLightingConfig(environment, timeOfDay);
      renderer.toneMappingExposure = lightCfg.exposure;

      const hemi = new THREE.HemisphereLight(lightCfg.hemiSky, lightCfg.hemiGround, lightCfg.hemiIntensity);
      hemiLightRef.current = hemi;
      scene.add(hemi);

      const dirLight = new THREE.DirectionalLight(lightCfg.sunColor, lightCfg.sunIntensity * 0.92);
      dirLight.position.set(...lightCfg.sunPos);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(2048, 2048);
      dirLight.shadow.camera.near = 0.5;
      dirLight.shadow.camera.far = 28;
      dirLight.shadow.camera.left = -6;
      dirLight.shadow.camera.right = 6;
      dirLight.shadow.camera.top = 6;
      dirLight.shadow.camera.bottom = -4;
      dirLight.shadow.bias = -0.0005;
      dirLight.shadow.normalBias = 0.02;
      dirLightRef.current = dirLight;
      scene.add(dirLight);

      // Soft front-fill for clear facial visibility without washing out skin tones
      const frontFill = new THREE.DirectionalLight("#FFF1F2", Math.max(0.56, lightCfg.hemiIntensity * 0.76));
      frontFill.position.set(-1.5, 2.8, 5.8);
      frontFillRef.current = frontFill;
      scene.add(frontFill);

      const rimLight = new THREE.DirectionalLight(lightCfg.rimColor, lightCfg.rimIntensity);
      rimLight.position.set(0.6, 3.8, -3.2);
      rimLightRef.current = rimLight;
      scene.add(rimLight);

      let frameId = 0;
      let virtualTime = 0;
      let lastPerf = performance.now();

      const tick = () => {
        frameId = requestAnimationFrame(tick);
        const now = performance.now();
        const delta = Math.min(0.08, (now - lastPerf) / 1000);
        lastPerf = now;

        const libState = useStudioStore.getState();
        const animSpeed = libState.animationPlaybackSpeed || 1.0;
        const selectedClip = libState.selectedAnimationClip;
        const blendTrackBId = libState.blendTrackBId;
        const blendRatio = libState.blendRatio ?? 0.5;
        if (!isPausedRef.current) {
          virtualTime += delta * animSpeed;
        }
        const t = virtualTime;

        // Smooth Turntable & Camera Lerp (Damping)
        currentRotYRef.current += (targetRotYRef.current - currentRotYRef.current) * 0.22;
        currentRotXRef.current += (targetRotXRef.current - currentRotXRef.current) * 0.22;
        currentCamDistRef.current += (targetCamDistRef.current - currentCamDistRef.current) * 0.16;
        currentLookYRef.current += (targetLookYRef.current - currentLookYRef.current) * 0.16;

        if (stagePivotRef.current) {
          stagePivotRef.current.rotation.y = currentRotYRef.current;
          stagePivotRef.current.rotation.x = currentRotXRef.current;
        }

        if (cameraRef.current) {
          cameraRef.current.position.set(0, currentLookYRef.current + 0.22, currentCamDistRef.current);
          cameraRef.current.lookAt(0, currentLookYRef.current, 0);
        }

        if (rigRef.current) {
          const isExplicitNonSpeaker = speakerRef.current === "narrator" || speakerRef.current === "none";
          const talkingNow = lipSyncDemo || (talkRef.current && !isExplicitNonSpeaker);
          const mouthPulse = talkingNow
            ? Math.max(0.12, Math.abs(Math.sin(t * 11.0)) * 0.72 + Math.abs(Math.sin(t * 6.3)) * 0.28)
            : 0.0;

          const isPortrait = (mountRef.current?.clientWidth || 400) / (mountRef.current?.clientHeight || 320) < 1.0;
          const useCompanion = Boolean(companionRigRef.current && interactionRef.current !== "solo");
          const heroMouth = talkingNow && (lipSyncDemo || speakerRef.current === "hero") ? mouthPulse : 0.0;
          const compMouth = talkingNow && !lipSyncDemo && speakerRef.current === "companion" ? mouthPulse : 0.0;
          const duoSpeaker: "hero" | "companion" | "none" =
            talkingNow ? (lipSyncDemo ? "hero" : (speakerRef.current === "companion" ? "companion" : speakerRef.current === "hero" ? "hero" : "none")) : "none";

          if (cameraRef.current) {
            const targetCardFov = isPortrait ? (useCompanion ? 56 : 50) : 40;
            if (Math.abs(cameraRef.current.fov - targetCardFov) > 0.1) {
              cameraRef.current.fov = targetCardFov;
              cameraRef.current.updateProjectionMatrix();
            }
          }

          const activeDirectives = directivesRef.current;
          const resolvedHeroAction = selectedClip
            ? mapClipIdToActionName(selectedClip.clip_id)
            : (userActionOverride || activeDirectives.heroAction || actionRef.current);

          if (rigRef.current) {
            (rigRef.current as any)._libraryClipOverrideActive = Boolean(selectedClip || blendTrackBId);
          }

          animateDuoCharacters3D(rigRef.current, useCompanion ? companionRigRef.current : null, worldRef.current, {
            interaction: activeDirectives.interaction || interactionRef.current || (useCompanion ? "walk_and_talk" : "solo"),
            heroAction: resolvedHeroAction,
            companionAction: activeDirectives.companionAction || compActionRef.current,
            activeSpeaker: duoSpeaker,
            heroMouth,
            companionMouth: compMouth,
            t,
            progress: (t * 0.22) % 1,
            moveAcrossScene: activeDirectives.hasMotionCue,
            beatTag: beatTagRef.current,
            heroEmotion: character.expression || "happy",
            companionEmotion: companionCharacter?.expression || "happy",
            isPortrait,
          });

          if (rigRef.current && (selectedClip || blendTrackBId)) {
            applySkeletalClipOverride(
              rigRef.current,
              selectedClip?.clip_id || resolvedHeroAction,
              animSpeed,
              blendTrackBId || undefined,
              blendRatio,
              delta
            );
          }
        }
        composer.render();
      };
      tick();

      const handleResize = () => {
        if (!container || !rendererRef.current || !cameraRef.current) return;
        const w = container.clientWidth || 400;
        const h = container.clientHeight || 320;
        const isPort = w / h < 1.0;
        cameraRef.current.aspect = w / h;
        cameraRef.current.fov = isPort ? 52 : 40;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
        composer.setSize(w, h);
      };
      window.addEventListener("resize", handleResize);

      const onWheel = (e: WheelEvent) => {
        if (e.cancelable) e.preventDefault();
        // Smooth zoom between 1.15 (face macro) and 6.0 (wide)
        const nextDist = targetCamDistRef.current + e.deltaY * 0.0035;
        targetCamDistRef.current = Math.max(1.15, Math.min(6.0, nextDist));
        if (targetCamDistRef.current < 2.3) {
          const factor = (2.3 - targetCamDistRef.current) / (2.3 - 1.15);
          targetLookYRef.current = 1.15 + factor * (1.62 - 1.15);
        } else {
          targetLookYRef.current = 1.15;
        }
      };
      container.addEventListener("wheel", onWheel, { passive: false });

      return () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener("resize", handleResize);
        container.removeEventListener("wheel", onWheel);
        msaaTarget.dispose();
        composer.dispose();
        renderer.dispose();
        stagePivotRef.current = null;
      };
    }, []);

    // Rebuild 3D Environment when environment / timeOfDay / weather / sceneProp changes
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (worldRef.current) {
        scene.remove(worldRef.current.group);
      }
      const effectiveAct = propAction || activeAction;
      const directives = resolveVisualDirectives(visualDesc, {
        environment,
        timeOfDay,
        weather,
        heroAction: effectiveAct,
        companionAction: propCompanionAction,
        interaction,
        sceneProp,
        targetObjects,
      });
      let resolvedEnv = directives.environment;
      let resolvedTod = directives.timeOfDay;
      let resolvedWeather = directives.weather;
      let resolvedProp = directives.sceneProp;
      if (!resolvedProp) {
        if (effectiveAct === "sleep_bed") {
          resolvedProp = "bed";
          if (!propAction) resolvedEnv = "bedroom_cozy";
        } else if (effectiveAct === "sit_bench") {
          resolvedProp = "bench";
        } else if (effectiveAct === "play_slide") {
          resolvedProp = "slide";
          if (!propAction) resolvedEnv = "playground_park";
        }
      }
      const effectiveTargetObjs = Array.from(new Set([...(targetObjects || []), ...directives.targetObjects, ...(resolvedProp ? [resolvedProp] : [])]));
      const world = buildEnvironment3D(resolvedEnv, resolvedTod, resolvedWeather, resolvedProp, visualDesc, effectiveTargetObjs);
      worldRef.current = world;
      scene.background = world.skyColor;
      const nextCfg = getEnvironmentLightingConfig(resolvedEnv, resolvedTod);
      scene.fog = new THREE.FogExp2(world.fogColor.getHex(), nextCfg.fogDensity * 0.55);
      if (rendererRef.current) {
        rendererRef.current.toneMappingExposure = nextCfg.exposure;
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.color.set(nextCfg.hemiSky);
        hemiLightRef.current.groundColor.set(nextCfg.hemiGround);
        hemiLightRef.current.intensity = nextCfg.hemiIntensity;
      }
      if (dirLightRef.current) {
        dirLightRef.current.color.set(nextCfg.sunColor);
        dirLightRef.current.intensity = nextCfg.sunIntensity * 0.92;
        dirLightRef.current.position.set(...nextCfg.sunPos);
      }
      if (frontFillRef.current) {
        frontFillRef.current.intensity = Math.max(0.56, nextCfg.hemiIntensity * 0.76);
      }
      if (rimLightRef.current) {
        rimLightRef.current.color.set(nextCfg.rimColor);
        rimLightRef.current.intensity = nextCfg.rimIntensity;
      }
      scene.add(world.group);
    }, [environment, timeOfDay, weather, sceneProp, propAction, activeAction, visualDesc, targetObjects]);

    // Rebuild Hero 3D Character Rig inside Turntable Stage Pivot
    useEffect(() => {
      const stagePivot = stagePivotRef.current;
      if (!stagePivot) return;
      if (rigRef.current) {
        stagePivot.remove(rigRef.current.root);
      }
      const rig = buildCartoonCharacter3D(character);
      rigRef.current = rig;
      stagePivot.add(rig.root);
    }, [
      character.name,
      character.archetype,
      character.body_type,
      character.skin_tone,
      character.face_shape,
      character.eye_style,
      character.hair_style,
      character.hair_color,
      character.eye_color,
      character.outfit_style,
      character.primary_color,
      character.secondary_color,
      character.accessory_type,
      character.signature_accessory,
      character.facial_detail,
      character.expression,
    ]);

    // Rebuild Companion 3D Rig inside Turntable Stage Pivot
    useEffect(() => {
      const stagePivot = stagePivotRef.current;
      if (!stagePivot) return;
      if (companionRigRef.current) {
        stagePivot.remove(companionRigRef.current.root);
        companionRigRef.current = null;
      }
      if (companionCharacter) {
        const cRig = buildCartoonCharacter3D(companionCharacter);
        companionRigRef.current = cRig;
        stagePivot.add(cRig.root);
      }
    }, [
      companionCharacter?.id,
      companionCharacter?.name,
      companionCharacter?.body_type,
      companionCharacter?.face_shape,
      companionCharacter?.eye_style,
      companionCharacter?.hair_style,
      companionCharacter?.hair_color,
      companionCharacter?.eye_color,
      companionCharacter?.outfit_style,
      companionCharacter?.primary_color,
      companionCharacter?.secondary_color,
      companionCharacter?.accessory_type,
      companionCharacter?.facial_detail,
      companionCharacter?.expression,
    ]);

    return (
      <div className="space-y-2.5">
        <div
          ref={mountRef}
          onPointerDown={(e) => {
            isDraggingRef.current = true;
            lastXRef.current = e.clientX;
            lastYRef.current = e.clientY;
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerMove={(e) => {
            if (!isDraggingRef.current) return;
            const dx = e.clientX - lastXRef.current;
            const dy = e.clientY - lastYRef.current;
            lastXRef.current = e.clientX;
            lastYRef.current = e.clientY;

            // Horizontal 360 Turntable Orbit
            targetRotYRef.current += dx * 0.009;

            // Vertical Tilt (Clamped between -0.42 and +0.42 rad to inspect face & jaw)
            targetRotXRef.current = Math.max(-0.42, Math.min(0.42, targetRotXRef.current + dy * 0.007));
          }}
          onPointerUp={(e) => {
            isDraggingRef.current = false;
            try {
              (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
            } catch {}
          }}
          onPointerCancel={() => {
            isDraggingRef.current = false;
          }}
          className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-700/80 shadow-inner cursor-grab active:cursor-grabbing relative bg-slate-950 select-none touch-none`}
          title="Drag horizontally to spin 360° • Drag vertically to tilt • Scroll wheel to zoom"
        >
          {/* Quick Camera Presets Overlay Pills */}
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl backdrop-blur-md border border-slate-700/60 shadow-lg">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                applyCameraPreset("face");
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
                activePreset === "face"
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/50"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Focus closely on face & facial sculpt"
            >
              <ScanFace className="w-3 h-3 text-indigo-400" />
              Face
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                applyCameraPreset("front");
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
                activePreset === "front"
                  ? "bg-cyan-600 text-white shadow-sm shadow-cyan-500/50"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Standard front view"
            >
              <Eye className="w-3 h-3 text-cyan-400" />
              Front
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                applyCameraPreset("threeQuarter");
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
                activePreset === "threeQuarter"
                  ? "bg-amber-600 text-white shadow-sm shadow-amber-500/50"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Classic 3/4 Disney/Pixar heroic pose"
            >
              <Maximize2 className="w-3 h-3 text-amber-400" />
              3/4
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                applyCameraPreset("reset");
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              title="Reset viewing angle"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* Zoom Buttons Overlay (Bottom Right) */}
          <div className="absolute bottom-2.5 right-2.5 z-20 flex flex-col gap-1 bg-slate-950/80 p-1 rounded-xl backdrop-blur-md border border-slate-700/60 shadow-lg">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                targetCamDistRef.current = Math.max(1.15, targetCamDistRef.current - 0.55);
                if (targetCamDistRef.current < 2.3) {
                  const factor = (2.3 - targetCamDistRef.current) / (2.3 - 1.15);
                  targetLookYRef.current = 1.15 + factor * (1.62 - 1.15);
                }
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-all"
              title="Zoom in (face closer)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                targetCamDistRef.current = Math.min(6.0, targetCamDistRef.current + 0.55);
                if (targetCamDistRef.current >= 2.3) {
                  targetLookYRef.current = 1.15;
                }
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-all"
              title="Zoom out (wider view)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Turntable & Tilt Drag Indicator (Bottom Center) */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 pointer-events-none z-10 flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold bg-slate-950/80 px-3 py-0.5 rounded-full backdrop-blur-md border border-slate-700/40">
            <Move className="w-3 h-3 text-cyan-400" />
            <span>Drag to rotate & tilt • Scroll to zoom</span>
          </div>
        </div>

        {showControls && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {/* Actions list */}
            <div className="flex flex-wrap gap-1">
              {ANIMATION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveAction(m.id);
                    setUserActionOverride(m.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    (userActionOverride || activeAction) === m.id
                      ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                      : "bg-slate-800/90 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Utility Toggles: Freeze pose & Lip-sync demo */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all ${
                  isPaused
                    ? "bg-amber-500/25 text-amber-200 border-amber-400/50"
                    : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                }`}
                title="Freeze movement to inspect face & anatomy details"
              >
                {isPaused ? <Play className="w-3 h-3 text-amber-300" /> : <Pause className="w-3 h-3 text-slate-400" />}
                {isPaused ? "Frozen" : "Pause"}
              </button>

              <button
                type="button"
                onClick={() => setLipSyncDemo((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all ${
                  lipSyncDemo
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                }`}
                title="Simulate mouth movement phonemes"
              >
                {lipSyncDemo ? <Volume2 className="w-3 h-3 text-emerald-400" /> : <VolumeX className="w-3 h-3 text-slate-400" />}
                {lipSyncDemo ? "Lips Moving" : "Lip-Sync"}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ThreeCharacterCanvas.displayName = "ThreeCharacterCanvas";
