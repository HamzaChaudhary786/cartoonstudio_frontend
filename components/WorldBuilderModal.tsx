"use client";

import React, { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { useStudioStore } from "@/store/useStudioStore";
import {
  TerrainConfig,
  BiomeType,
} from "@/types/studio";
import {
  ThreeTerrainStudio,
  PRESET_TERRAINS,
  BIOME_PALETTES,
  VegetationPlacement,
} from "@/lib/threeTerrainStudio";
import {
  Globe,
  Mountain,
  Sun,
  Moon,
  Trees,
  Droplets,
  Sliders,
  Sparkles,
  RotateCcw,
  Check,
  X,
  Layers,
  Compass,
} from "lucide-react";

const DEFAULT_TERRAIN: TerrainConfig = {
  seed: 4242,
  width: 100.0,
  depth: 100.0,
  resolution: 64,
  max_height: 10.0,
  octaves: 4,
  roughness: 0.5,
  amplitude: 1.0,
  biome: "meadow_green",
  water_enabled: true,
  water_level: 0.8,
  time_of_day: 14.0,
  sun_intensity: 1.5,
  fog_density: 0.008,
  sky_preset: "sunny_clear",
  vegetation: {
    density: 0.6,
    tree_ratio: 0.45,
    rock_ratio: 0.3,
    flower_ratio: 0.25,
    seed: 42,
  },
};

export default function WorldBuilderModal() {
  const {
    isWorldBuilderModalOpen,
    setIsWorldBuilderModalOpen,
    activeSceneIndex,
    scenes,
    updateScene,
  } = useStudioStore();

  const [config, setConfig] = useState<TerrainConfig>(DEFAULT_TERRAIN);
  const [activeTab, setActiveTab] = useState<"terrain" | "sculpt" | "vegetation" | "lighting">("terrain");
  const [sculptBrush, setSculptBrush] = useState<"raise" | "lower" | "smooth" | "flatten">("raise");
  const [brushRadius, setBrushRadius] = useState<number>(6);
  const [brushStrength, setBrushStrength] = useState<number>(0.5);
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);
  const [vegetationPlacements, setVegetationPlacements] = useState<VegetationPlacement[]>([]);
  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const baseHeightsRef = useRef<Float32Array | null>(null);
  const waterMeshRef = useRef<THREE.Mesh | null>(null);
  const brushRingRef = useRef<THREE.Mesh | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const threeSceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const vegGroupRef = useRef<THREE.Group | null>(null);
  const orbitStateRef = useRef({ yaw: 0.45, pitch: 0.58, dist: 58, draggingOrbit: false, draggingSculpt: false, lastX: 0, lastY: 0 });
  const sculptBrushRef = useRef(sculptBrush);
  const brushRadiusRef = useRef(brushRadius);
  const brushStrengthRef = useRef(brushStrength);
  const activeTabRef = useRef(activeTab);
  const isOrbitingRef = useRef(isOrbiting);

  useEffect(() => { sculptBrushRef.current = sculptBrush; }, [sculptBrush]);
  useEffect(() => { brushRadiusRef.current = brushRadius; }, [brushRadius]);
  useEffect(() => { brushStrengthRef.current = brushStrength; }, [brushStrength]);
  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);
  useEffect(() => { isOrbitingRef.current = isOrbiting; }, [isOrbiting]);

  // Sync with current scene terrain_config on open
  useEffect(() => {
    if (!isWorldBuilderModalOpen) return;
    const curScenes = useStudioStore.getState().scenes;
    const activeIdx = useStudioStore.getState().activeSceneIndex || 0;
    const curScene = curScenes[activeIdx];
    if (curScene?.terrain_config) {
      setConfig(curScene.terrain_config);
    }
  }, [isWorldBuilderModalOpen]);

  // Helper to serialize sculpt vertex height deltas back into TerrainConfig
  const syncSculptDeltasToConfig = () => {
    const mesh = terrainMeshRef.current;
    const baseH = baseHeightsRef.current;
    if (!mesh || !baseH) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const deltas: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      deltas.push(Number((pos.getY(i) - baseH[i]).toFixed(3)));
    }
    setConfig((prev) => ({ ...prev, sculpt_deltas: deltas }));
  };

  // Mount interactive 3D WebGL World Builder viewport
  useEffect(() => {
    if (!isWorldBuilderModalOpen) return;
    const container = viewportRef.current;
    if (!container) return;

    const w = container.clientWidth || 540;
    const h = container.clientHeight || 430;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0F172A");
    threeSceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.5, 250);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight("#BAE6FD", "#334155", 0.75);
    const sun = new THREE.DirectionalLight("#FEF08A", 1.5);
    sun.position.set(25, 38, 22);
    scene.add(hemi, sun);
    sunLightRef.current = sun;

    // Brush indicator ring on terrain surface
    const ringGeo = new THREE.RingGeometry(0.92, 1.0, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: "#10B981", side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthTest: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.visible = false;
    scene.add(ring);
    brushRingRef.current = ring;

    const vegGrp = new THREE.Group();
    scene.add(vegGrp);
    vegGroupRef.current = vegGrp;

    // Central actor corridor wireframe reference guide
    const stageGuide = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 5.0),
      new THREE.MeshBasicMaterial({ color: "#38BDF8", wireframe: true, transparent: true, opacity: 0.35 })
    );
    stageGuide.rotation.x = -Math.PI / 2;
    stageGuide.position.y = 0.08;
    scene.add(stageGuide);

    let animId = 0;
    const renderLoop = () => {
      animId = requestAnimationFrame(renderLoop);
      const { yaw, pitch, dist } = orbitStateRef.current;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 2.0,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 1.2, 0);
      renderer.render(scene, camera);
    };
    renderLoop();

    const handleResize = () => {
      if (!container) return;
      const rw = container.clientWidth || 540;
      const rh = container.clientHeight || 430;
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [isWorldBuilderModalOpen]);

  // Rebuild terrain mesh & water surface when seed/biome/elevation/lighting changes
  useEffect(() => {
    const scene = threeSceneRef.current;
    if (!isWorldBuilderModalOpen || !scene) return;

    if (terrainMeshRef.current) {
      scene.remove(terrainMeshRef.current);
      terrainMeshRef.current.geometry.dispose();
    }
    const baseCfg = { ...config, sculpt_deltas: undefined };
    const baseMesh = ThreeTerrainStudio.createTerrainMesh(baseCfg);
    const basePos = baseMesh.geometry.attributes.position as THREE.BufferAttribute;
    const baseArr = new Float32Array(basePos.count);
    for (let i = 0; i < basePos.count; i++) baseArr[i] = basePos.getY(i);
    baseHeightsRef.current = baseArr;
    baseMesh.geometry.dispose();

    const mesh = ThreeTerrainStudio.createTerrainMesh(config);
    scene.add(mesh);
    terrainMeshRef.current = mesh;

    const veg = ThreeTerrainStudio.generateVegetation(config, mesh);
    setVegetationPlacements(veg);

    if (vegGroupRef.current) {
      vegGroupRef.current.clear();
      const treeTrunkMat = new THREE.MeshStandardMaterial({ color: "#78350F" });
      const treeCrownMat = new THREE.MeshStandardMaterial({ color: "#16A34A" });
      const rockMat = new THREE.MeshStandardMaterial({ color: "#64748B", roughness: 0.9 });
      veg.slice(0, 90).forEach((v) => {
        if (v.type === "tree") {
          const g = new THREE.Group();
          const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 6), treeTrunkMat);
          t.position.y = 0.7;
          const c = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), treeCrownMat);
          c.position.y = 1.9;
          g.add(t, c);
          g.position.set(v.position[0], v.position[1], v.position[2]);
          g.scale.setScalar(v.scale[0]);
          vegGroupRef.current!.add(g);
        } else if (v.type === "rock") {
          const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55), rockMat);
          r.position.set(v.position[0], v.position[1] + 0.2, v.position[2]);
          r.scale.setScalar(v.scale[0]);
          vegGroupRef.current!.add(r);
        }
      });
    }

    if (waterMeshRef.current) {
      scene.remove(waterMeshRef.current);
      waterMeshRef.current.geometry.dispose();
      waterMeshRef.current = null;
    }
    if (config.water_enabled) {
      const palette = BIOME_PALETTES[config.biome] || BIOME_PALETTES.meadow_green;
      const wMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(config.width || 100, config.depth || 100),
        new THREE.MeshStandardMaterial({ color: palette.water, transparent: true, opacity: 0.62, roughness: 0.15, metalness: 0.6 })
      );
      wMesh.rotation.x = -Math.PI / 2;
      wMesh.position.y = config.water_level;
      scene.add(wMesh);
      waterMeshRef.current = wMesh;
    }

    const dState = ThreeTerrainStudio.calculateDayNightState(config.time_of_day);
    scene.background = new THREE.Color(dState.skyTopColor);
    if (sunLightRef.current) {
      sunLightRef.current.color.set(dState.sunColor);
      sunLightRef.current.intensity = dState.sunIntensity;
      sunLightRef.current.position.set(...dState.sunPosition);
    }
  }, [
    isWorldBuilderModalOpen,
    config.biome,
    config.seed,
    config.max_height,
    config.roughness,
    config.amplitude,
    config.water_enabled,
    config.water_level,
    config.time_of_day,
    config.vegetation.density,
    config.vegetation.seed,
  ]);

  if (!isWorldBuilderModalOpen) return null;

  const dayNightState = ThreeTerrainStudio.calculateDayNightState(config.time_of_day);

  const handleApplyPreset = (presetKey: string) => {
    const p = PRESET_TERRAINS[presetKey];
    if (p) {
      setConfig((prev) => ({
        ...prev,
        ...p,
      }));
    }
  };

  const handleApplyToScene = () => {
    const curScenes = useStudioStore.getState().scenes;
    const activeIdx = useStudioStore.getState().activeSceneIndex || 0;
    if (curScenes && curScenes.length > 0) {
      updateScene(activeIdx, {
        terrain_config: { ...config },
        environment: config.biome as any,
      });
      const biomeLabel = config.biome.replace(/_/g, " ");
      setAppliedNotification(`Applied 3D ${biomeLabel} terrain & dynamic water to Scene ${activeIdx + 1}!`);
    } else {
      setAppliedNotification("Terrain & Skybox updated for scene!");
    }
    setTimeout(() => setAppliedNotification(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="flex flex-col h-[90vh] w-full max-w-6xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Advanced Environment & World Building Studio
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                  Module 24
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Procedural terrain generation, elevation sculpting, biome splatting, & day/night skybox
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsWorldBuilderModalOpen(false)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Canvas Preview */}
          <div className="flex flex-1 flex-col border-r border-slate-800 p-6 bg-slate-950/60 justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Interactive 3D Terrain Viewport (100m × 100m)
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <button
                  onClick={() => setIsOrbiting((o) => !o)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-all cursor-pointer ${
                    isOrbiting || activeTab !== "sculpt"
                      ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                      : "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                  }`}
                >
                  {activeTab === "sculpt" && !isOrbiting ? "Brush Sculpt Active (Shift+Drag to Orbit)" : "3D Orbit View"}
                </button>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {vegetationPlacements.length} Props
                </span>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center my-3">
              <div
                onPointerDown={(e) => {
                  const wantOrbit = e.button === 2 || e.shiftKey || isOrbitingRef.current || activeTabRef.current !== "sculpt";
                  if (wantOrbit) {
                    orbitStateRef.current.draggingOrbit = true;
                    orbitStateRef.current.lastX = e.clientX;
                    orbitStateRef.current.lastY = e.clientY;
                    return;
                  }
                  orbitStateRef.current.draggingSculpt = true;
                  const el = viewportRef.current;
                  const mesh = terrainMeshRef.current;
                  const cam = cameraRef.current;
                  if (!el || !mesh || !cam) return;
                  const rect = el.getBoundingClientRect();
                  const mouse = new THREE.Vector2(
                    ((e.clientX - rect.left) / rect.width) * 2 - 1,
                    -((e.clientY - rect.top) / rect.height) * 2 + 1
                  );
                  const rc = new THREE.Raycaster();
                  rc.setFromCamera(mouse, cam);
                  const hits = rc.intersectObject(mesh);
                  if (hits.length > 0) {
                    ThreeTerrainStudio.sculptTerrain(mesh, hits[0].point, sculptBrushRef.current, brushRadiusRef.current, brushStrengthRef.current * 0.45);
                    if (brushRingRef.current) {
                      brushRingRef.current.visible = true;
                      brushRingRef.current.position.set(hits[0].point.x, hits[0].point.y + 0.12, hits[0].point.z);
                      brushRingRef.current.scale.setScalar(brushRadiusRef.current);
                    }
                  }
                }}
                onPointerMove={(e) => {
                  const st = orbitStateRef.current;
                  if (st.draggingOrbit) {
                    st.yaw -= (e.clientX - st.lastX) * 0.008;
                    st.pitch = Math.max(0.15, Math.min(1.45, st.pitch + (e.clientY - st.lastY) * 0.006));
                    st.lastX = e.clientX;
                    st.lastY = e.clientY;
                    return;
                  }
                  const el = viewportRef.current;
                  const mesh = terrainMeshRef.current;
                  const cam = cameraRef.current;
                  if (!el || !mesh || !cam || activeTabRef.current !== "sculpt" || isOrbitingRef.current) return;
                  const rect = el.getBoundingClientRect();
                  const mouse = new THREE.Vector2(
                    ((e.clientX - rect.left) / rect.width) * 2 - 1,
                    -((e.clientY - rect.top) / rect.height) * 2 + 1
                  );
                  const rc = new THREE.Raycaster();
                  rc.setFromCamera(mouse, cam);
                  const hits = rc.intersectObject(mesh);
                  if (hits.length > 0) {
                    if (brushRingRef.current) {
                      brushRingRef.current.visible = true;
                      brushRingRef.current.position.set(hits[0].point.x, hits[0].point.y + 0.12, hits[0].point.z);
                      brushRingRef.current.scale.setScalar(brushRadiusRef.current);
                    }
                    if (st.draggingSculpt) {
                      ThreeTerrainStudio.sculptTerrain(mesh, hits[0].point, sculptBrushRef.current, brushRadiusRef.current, brushStrengthRef.current * 0.35);
                    }
                  } else if (brushRingRef.current) {
                    brushRingRef.current.visible = false;
                  }
                }}
                onPointerUp={() => {
                  if (orbitStateRef.current.draggingSculpt) {
                    syncSculptDeltasToConfig();
                  }
                  orbitStateRef.current.draggingOrbit = false;
                  orbitStateRef.current.draggingSculpt = false;
                }}
                onWheel={(e) => {
                  orbitStateRef.current.dist = Math.max(20, Math.min(110, orbitStateRef.current.dist + e.deltaY * 0.04));
                }}
                onContextMenu={(e) => e.preventDefault()}
                className="relative w-full h-[430px] rounded-xl border border-slate-700/80 overflow-hidden shadow-inner bg-slate-900 cursor-crosshair select-none"
              >
                <div ref={viewportRef} className="w-full h-full" />
                <div
                  className="absolute bottom-3 left-3 rounded-lg px-2.5 py-1 text-xs font-medium border pointer-events-none"
                  style={{
                    backgroundColor: "rgba(15, 23, 42, 0.85)",
                    borderColor: dayNightState.skyTopColor,
                    color: dayNightState.sunColor,
                  }}
                >
                  {config.time_of_day.toFixed(1)}:00 • {dayNightState.sunIntensity > 0.5 ? "Daylight" : "Night"}
                </div>
              </div>
            </div>

            {/* Presets Row */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs font-medium text-slate-400 mr-1 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Presets:
              </span>
              {Object.keys(PRESET_TERRAINS).map((k) => (
                <button
                  key={k}
                  onClick={() => handleApplyPreset(k)}
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1 text-xs text-slate-200 capitalize whitespace-nowrap transition-colors"
                >
                  {k.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {/* Right Controls Sidebar */}
          <div className="flex w-96 flex-col overflow-y-auto p-6 bg-slate-900 space-y-6">
            {/* Tabs */}
            <div className="flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/50">
              <button
                onClick={() => setActiveTab("terrain")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "terrain" ? "bg-emerald-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Terrain
              </button>
              <button
                onClick={() => setActiveTab("sculpt")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "sculpt" ? "bg-emerald-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Sculpt
              </button>
              <button
                onClick={() => setActiveTab("vegetation")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "vegetation" ? "bg-emerald-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Props
              </button>
              <button
                onClick={() => setActiveTab("lighting")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "lighting" ? "bg-emerald-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Sky & Sun
              </button>
            </div>

            {/* Tab 1: Terrain */}
            {activeTab === "terrain" && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-300">Biome Style</label>
                  <select
                    value={config.biome}
                    onChange={(e) => setConfig({ ...config, biome: e.target.value as BiomeType })}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="meadow_green">Meadow Green (Pixar Lush)</option>
                    <option value="alpine_snow">Alpine Peaks (Snow & Slate)</option>
                    <option value="desert_dunes">Desert Dunes (Warm Sand)</option>
                    <option value="cyber_grid">Cyber Grid (Neon & Obsidian)</option>
                    <option value="autumn_forest">Autumn Forest (Amber Leaves)</option>
                    <option value="rocky_canyon">Rocky Canyon (Red Sandstone)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Peak Elevation</span>
                    <span>{config.max_height.toFixed(1)}m</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={25}
                    step={0.5}
                    value={config.max_height}
                    onChange={(e) => setConfig({ ...config, max_height: parseFloat(e.target.value) })}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Surface Roughness</span>
                    <span>{config.roughness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.8}
                    step={0.05}
                    value={config.roughness}
                    onChange={(e) => setConfig({ ...config, roughness: parseFloat(e.target.value) })}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Noise Seed</span>
                    <span>#{config.seed}</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={9999}
                    step={1}
                    value={config.seed}
                    onChange={(e) => setConfig({ ...config, seed: parseInt(e.target.value, 10) })}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <button
                  onClick={() => {
                    if (terrainMeshRef.current) {
                      ThreeTerrainStudio.flattenCenterStage(terrainMeshRef.current, 4.0, 3.0, 4.5);
                      syncSculptDeltasToConfig();
                      setAppliedNotification("Flattened Center Actor Stage Corridor (Y=0.0m)!");
                      setTimeout(() => setAppliedNotification(null), 2500);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Flatten Center Stage Corridor
                </button>
              </div>
            )}

            {/* Tab 2: Sculpting */}
            {activeTab === "sculpt" && (
              <div className="space-y-4">
                <label className="text-xs font-medium text-slate-300">Brush Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["raise", "lower", "smooth", "flatten"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setSculptBrush(mode)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-all ${
                        sculptBrush === mode
                          ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                          : "border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Brush Radius</span>
                    <span>{brushRadius}m</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    value={brushRadius}
                    onChange={(e) => setBrushRadius(parseInt(e.target.value, 10))}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Brush Strength</span>
                    <span>{(brushStrength * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={brushStrength}
                    onChange={(e) => setBrushStrength(parseFloat(e.target.value))}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <button
                  onClick={() => {
                    if (terrainMeshRef.current) {
                      ThreeTerrainStudio.flattenCenterStage(terrainMeshRef.current, 4.0, 3.0, 4.5);
                      syncSculptDeltasToConfig();
                      setAppliedNotification("Flattened Center Actor Stage Corridor (Y=0.0m)!");
                      setTimeout(() => setAppliedNotification(null), 2500);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Flatten Center Stage Corridor
                </button>
              </div>
            )}

            {/* Tab 3: Vegetation */}
            {activeTab === "vegetation" && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Vegetation Density</span>
                    <span>{(config.vegetation.density * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={config.vegetation.density}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        vegetation: { ...config.vegetation, density: parseFloat(e.target.value) },
                      })
                    }
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <div className="space-y-2 rounded-xl bg-slate-800/60 p-3 border border-slate-700/60">
                  <span className="text-xs font-medium text-slate-300">Prop Ratios</span>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Trees</span>
                    <span>{(config.vegetation.tree_ratio * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Rocks</span>
                    <span>{(config.vegetation.rock_ratio * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Flowers / Flora</span>
                    <span>{(config.vegetation.flower_ratio * 100).toFixed(0)}%</span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    setConfig({
                      ...config,
                      vegetation: { ...config.vegetation, seed: Math.floor(Math.random() * 99999) },
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Re-Scatter Props
                </button>
              </div>
            )}

            {/* Tab 4: Day/Night Lighting */}
            {activeTab === "lighting" && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Time of Day</span>
                    <span>{config.time_of_day.toFixed(1)}:00</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={0.5}
                    value={config.time_of_day}
                    onChange={(e) => setConfig({ ...config, time_of_day: parseFloat(e.target.value) })}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Water Body Plane</span>
                  <input
                    type="checkbox"
                    checked={config.water_enabled}
                    onChange={(e) => setConfig({ ...config, water_enabled: e.target.checked })}
                    className="h-4 w-4 rounded accent-emerald-500"
                  />
                </div>

                {config.water_enabled && (
                  <div>
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Water Surface Level</span>
                      <span>{config.water_level.toFixed(2)}m</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={3.0}
                      step={0.1}
                      value={config.water_level}
                      onChange={(e) => setConfig({ ...config, water_level: parseFloat(e.target.value) })}
                      className="mt-1 w-full accent-emerald-500"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-800 space-y-2">
              {appliedNotification && (
                <div className="flex items-center gap-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 p-2 text-xs text-emerald-300">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{appliedNotification}</span>
                </div>
              )}
              <button
                onClick={handleApplyToScene}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-lg hover:from-emerald-500 hover:to-teal-500 transition-all"
              >
                <Check className="h-4 w-4" />
                Apply Environment to Scene
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
