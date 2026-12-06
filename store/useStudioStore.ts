import { create } from "zustand";
import {
  Character,
  Scene,
  Voice,
  RenderJobStatus,
  AspectRatioType,
  StylePresetType,
  HealthStatus,
  ScenarioModeType,
  ScriptModeType,
  Project,
  ProjectMetadata,
  AssetItem,
  ColorGradingSettings,
  PBRMaterialSettings,
  VFXAtmosphereSettings,
  AIDirectActionResponse,
  QAValidateResponse,
  QARepairResponse,
  QAIssue,
  Collaborator,
  CollaboratorRole,
  SceneLock,
  ReviewComment,
  CollaborationRoomState,
  KeyframePoint,
  KeyframeChannel,
  CurveEasingType,
  SubMeshMaterialCategory,
  ThreeWayColorWheels,
  WorkerPod,
  RenderFarmJob,
  CloudStorageConfig,
  JobPriority,
  AnimationClipMeta,
  ContinuityReport,
  ProductionPipelineRun,
  OrchestrateProductionRequest,
  RenderStyleMode,
  VideoCodecProfile,
} from "@/types/studio";
import { CollaborationClient } from "@/lib/collaborationClient";
import {
  fetchCharacters,
  saveCharacter,
  deleteCharacter,
  fetchVoices,
  generateScript,
  generateSceneImage,
  generateSceneAudio,
  saveGeminiApiKey,
  renderVideo,
  getRenderStatus,
  fetchGallery,
  fetchHealth,
  deleteGalleryJob,
  fetchProjects,
  getProject,
  saveProject,
  deleteProject,
  exportProjectBundle,
  importProjectBundle,
  fetchAssets,
  uploadAsset,
  deleteAsset,
  executeAiDirectAction,
  validateProjectQa,
  repairProjectQa,
  fetchRenderFarmWorkers,
  fetchRenderFarmQueue,
  dispatchRenderFarmJob,
  cancelRenderFarmJob,
  fetchStorageConfig,
  updateStorageConfig,
  testStorageConnection,
  syncProjectToCloud,
  validateProjectContinuity,
  startProductionPipeline,
  fetchPipelineStatus,
  retryPipelineStage,
  fetchPipelineHistory,
} from "@/lib/api";
import { resolveSceneCharacters } from "@/lib/sceneCast";

export type StudioTab = "creator" | "storyboard" | "player" | "gallery";
export type HybridBackdropMode = "pure_3d" | "matte_vista";
export type ExportQuality = "720p_24" | "1080p_30";
export type CinemaFilter = "pixar_vibrant" | "golden_magic" | "moonlight_noir" | "storybook_soft";

interface StudioState {
  // Global & Health
  health: HealthStatus | null;
  isStudioReady: boolean;
  isTheaterOpen: boolean;
  isSettingsModalOpen: boolean;
  isCameraStudioOpen: boolean;
  setIsCameraStudioOpen: (open: boolean) => void;
  isStoryboardStudioOpen: boolean;
  setIsStoryboardStudioOpen: (open: boolean) => void;
  cameraStudioSceneIndex: number;
  setCameraStudioSceneIndex: (index: number) => void;

  // Visual Director Studios (Stage 6)
  isColorGradingOpen: boolean;
  setIsColorGradingOpen: (open: boolean) => void;
  isMaterialStudioOpen: boolean;
  setIsMaterialStudioOpen: (open: boolean) => void;
  isVFXStudioOpen: boolean;
  setIsVFXStudioOpen: (open: boolean) => void;
  isAudioConsoleOpen: boolean;
  setIsAudioConsoleOpen: (open: boolean) => void;
  colorGrading: ColorGradingSettings;
  setColorGrading: (settings: Partial<ColorGradingSettings>) => void;
  pbrMaterial: PBRMaterialSettings;
  setPbrMaterial: (settings: Partial<PBRMaterialSettings>) => void;
  vfxAtmosphere: VFXAtmosphereSettings;
  setVfxAtmosphere: (settings: Partial<VFXAtmosphereSettings>) => void;
  hasCustomVfx: boolean;
  setHasCustomVfx: (val: boolean) => void;
  hasCustomMaterials: boolean;
  setHasCustomMaterials: (val: boolean) => void;
  activeCurveOverrides: Record<string, boolean>;
  setCurveOverrideActive: (channelId: string, active: boolean) => void;

  activeTab: StudioTab;
  setActiveTab: (tab: StudioTab) => void;
  setIsTheaterOpen: (open: boolean) => void;
  setIsSettingsModalOpen: (open: boolean) => void;

  // Characters
  characters: Character[];
  activeCharacter: Character | null;
  companionCharacter: Character | null;
  storyCast: Character[];
  setStoryCast: (cast: Character[]) => void;
  assignStoryCharacterModel: (castIndex: number, libraryChar: Character) => void;
  addStoryCharacter: (name: string, libraryChar?: Character) => void;
  removeStoryCharacter: (castIndex: number) => void;
  updateStoryCharacterVoice: (castIndex: number, voiceId: string) => void;
  customCharacter: Partial<Character>;
  isCustomizing: boolean;
  setActiveCharacter: (char: Character) => void;
  setCompanionCharacter: (char: Character | null) => void;
  setCustomCharacter: (partial: Partial<Character>) => void;
  setCustomCharacterModel: (fileOrObj: File | { url: string; filename?: string; data?: string }) => Promise<void>;
  clearCustomCharacterModel: () => void;
  randomizeCustomCharacter: () => void;
  editCharacterInStudio: (char: Character, asNewClone?: boolean) => void;
  setIsCustomizing: (val: boolean) => void;
  saveNewCharacter: (snapshotDataUrl?: string) => Promise<void>;
  removeCharacter: (id: string) => Promise<void>;

  // Story & Director Configuration
  storyPrompt: string;
  projectTitle: string;
  projectSummary: string;
  validationReport: Record<string, any> | null;
  targetDuration: number;
  aspectRatio: AspectRatioType;
  stylePreset: StylePresetType;
  scenarioMode: ScenarioModeType;
  language: "en" | "ur";
  endingText: string;
  voiceId: string;
  companionVoiceId: string;
  narratorVoiceId: string;
  voices: Voice[];
  backgroundMusic: string;
  includeSubtitles: boolean;
  subtitleStyle: string;
  scriptMode: ScriptModeType;
  setScriptMode: (mode: ScriptModeType) => void;
  autoCastFromScript: boolean;
  setAutoCastFromScript: (val: boolean) => void;

  setStoryPrompt: (prompt: string) => void;
  setProjectTitle: (title: string) => void;
  setTargetDuration: (dur: number) => void;
  setAspectRatio: (ratio: AspectRatioType) => void;
  setStylePreset: (preset: StylePresetType) => void;
  setScenarioMode: (mode: ScenarioModeType) => void;
  setLanguage: (lang: "en" | "ur") => void;
  setEndingText: (text: string) => void;
  setVoiceId: (id: string) => void;
  setCompanionVoiceId: (id: string) => void;
  setNarratorVoiceId: (id: string) => void;
  setBackgroundMusic: (music: string) => void;
  setIncludeSubtitles: (val: boolean) => void;
  setSubtitleStyle: (style: string) => void;

  // Watermark / Channel Branding
  watermarkEnabled: boolean;
  setWatermarkEnabled: (val: boolean) => void;
  watermarkChannelName: string;
  setWatermarkChannelName: (name: string) => void;
  watermarkHandle: string;
  setWatermarkHandle: (handle: string) => void;
  watermarkPosition: "top_right" | "top_left";
  setWatermarkPosition: (pos: "top_right" | "top_left") => void;

  // Storyboard & Scenes
  scenes: Scene[];
  activeSceneIndex: number;
  isGeneratingScript: boolean;
  aiVisualProgress: string | null;
  hybridBackdropMode: HybridBackdropMode;
  setHybridBackdropMode: (mode: HybridBackdropMode) => void;
  exportQuality: ExportQuality;
  setExportQuality: (q: ExportQuality) => void;
  cinemaFilter: CinemaFilter;
  setCinemaFilter: (f: CinemaFilter) => void;
  enableLetterbox: boolean;
  setEnableLetterbox: (val: boolean) => void;
  enableDofBloom: boolean;
  setEnableDofBloom: (val: boolean) => void;
  saveGeminiKey: (key: string) => Promise<void>;
  regeneratingImageIndex: number | null;
  regeneratingAudioIndex: number | null;
  setActiveSceneIndex: (idx: number) => void;
  setScenes: (scenes: Scene[]) => void;
  generateStoryboard: () => Promise<void>;
  updateScene: (idx: number, updates: Partial<Scene>) => void;
  addScene: () => void;
  duplicateScene: (idx: number) => void;
  toggleLockScene: (idx: number) => void;
  deleteScene: (idx: number) => void;
  reorderScenes: (fromIdx: number, toIdx: number) => void;
  regenerateImage: (idx: number) => Promise<void>;
  regenerateAudio: (idx: number) => Promise<void>;

  // Render & Video Playback
  activeRenderJob: RenderJobStatus | null;
  isRenderModalOpen: boolean;
  isExportCenterOpen: boolean;
  activeVideoUrl: string | null;
  gallery: RenderJobStatus[];
  setIsRenderModalOpen: (open: boolean) => void;
  setIsExportCenterOpen: (open: boolean) => void;
  startRenderingVideo: () => Promise<void>;
  playVideoUrl: (url: string) => void;
  loadGallery: () => Promise<void>;
  deleteGalleryVideo: (jobId: string) => Promise<void>;

  // Project Management
  isProjectDashboardOpen: boolean;
  setIsProjectDashboardOpen: (open: boolean) => void;
  currentProjectId: string | null;
  projectsList: ProjectMetadata[];
  loadProjectsList: () => Promise<void>;
  openProject: (projectId: string) => Promise<void>;
  saveCurrentProject: (title?: string) => Promise<void>;
  createNewProject: (title?: string) => void;
  deleteSavedProject: (projectId: string) => Promise<void>;

  // Asset Manager
  isAssetManagerOpen: boolean;
  setIsAssetManagerOpen: (open: boolean) => void;
  assetsList: AssetItem[];
  loadAssetsList: (category?: string, search?: string) => Promise<void>;
  deleteAssetItem: (assetId: string, force?: boolean) => Promise<{ success: boolean; message: string }>;

  // AI Assistant & QA Validation Center (Stage 8)
  isAiAssistantOpen: boolean;
  setIsAiAssistantOpen: (open: boolean) => void;
  isValidationCenterOpen: boolean;
  setIsValidationCenterOpen: (open: boolean) => void;
  qaValidationReport: QAValidateResponse | null;
  setQaValidationReport: (report: QAValidateResponse | null) => void;
  executeAiDirective: (prompt: string) => Promise<AIDirectActionResponse>;
  runQaValidation: () => Promise<QAValidateResponse>;
  runQaRepair: () => Promise<QARepairResponse>;

  // Real-Time Collaboration & Presence (Phase 1)
  collaborators: Collaborator[];
  sceneLocks: Record<number, SceneLock>;
  reviewComments: ReviewComment[];
  activeUserRole: CollaboratorRole;
  setActiveUserRole: (role: CollaboratorRole) => void;
  collaborationStatus: "connected" | "connecting" | "disconnected";
  collabClient: CollaborationClient | null;
  initCollaboration: (projectId?: string) => void;
  claimSceneLock: (sceneIndex: number) => void;
  releaseSceneLock: (sceneIndex: number) => void;
  addReviewComment: (comment: Partial<ReviewComment>) => void;

  // Visual Keyframe Curve Editor & Story Node Graph (Phase 3)
  isCurveEditorOpen: boolean;
  setIsCurveEditorOpen: (open: boolean) => void;
  isStoryNodeGraphOpen: boolean;
  setIsStoryNodeGraphOpen: (open: boolean) => void;
  keyframeChannels: Record<string, KeyframeChannel>;
  updateKeyframe: (channelId: string, keyframeId: string, partial: Partial<KeyframePoint>) => void;
  addKeyframe: (channelId: string, point: KeyframePoint) => void;
  deleteKeyframe: (channelId: string, keyframeId: string) => void;
  subMeshMaterials: Record<SubMeshMaterialCategory, PBRMaterialSettings>;
  setSubMeshMaterial: (category: SubMeshMaterialCategory, partial: Partial<PBRMaterialSettings>) => void;

  // Distributed Cloud Render Farm & Cloud Storage Sync (Phase 4)
  isRenderFarmOpen: boolean;
  setIsRenderFarmOpen: (open: boolean) => void;
  renderWorkers: WorkerPod[];
  setRenderWorkers: (workers: WorkerPod[]) => void;
  renderQueue: RenderFarmJob[];
  setRenderQueue: (queue: RenderFarmJob[]) => void;
  cloudStorageConfig: CloudStorageConfig;
  setCloudStorageConfig: (cfg: Partial<CloudStorageConfig>) => void;
  refreshRenderFarm: () => Promise<void>;
  dispatchFarmJob: (priority?: JobPriority) => Promise<RenderFarmJob>;

  // Module 22: Centralized Animation Library
  isAnimationLibraryOpen: boolean;
  setIsAnimationLibraryOpen: (open: boolean) => void;
  selectedAnimationClip: AnimationClipMeta | null;
  setSelectedAnimationClip: (clip: AnimationClipMeta | null) => void;
  animationPlaybackSpeed: number;
  setAnimationPlaybackSpeed: (speed: number) => void;
  blendTrackBId: string;
  setBlendTrackBId: (clipId: string) => void;
  blendRatio: number;
  setBlendRatio: (ratio: number) => void;

  // Render Style & Persistent Export Codec Profile & Audio Console Gains
  renderStyle: RenderStyleMode;
  setRenderStyle: (style: RenderStyleMode) => void;
  exportCodecProfile: VideoCodecProfile;
  setExportCodecProfile: (partial: Partial<VideoCodecProfile>) => void;
  audioChannelGains: Record<string, number>;
  audioChannelMutes: Record<string, boolean>;
  setAudioChannelGain: (id: string, val: number) => void;
  toggleAudioChannelMute: (id: string) => void;

  // Module 34: AI Visual Consistency & Continuity Validator
  isContinuityModalOpen: boolean;
  setIsContinuityModalOpen: (open: boolean) => void;
  continuityReport: ContinuityReport | null;
  setContinuityReport: (report: ContinuityReport | null) => void;
  runContinuityAudit: () => Promise<ContinuityReport>;

  // Module 33: Automated Production Pipeline & Scene Orchestrator
  isOrchestratorModalOpen: boolean;
  setIsOrchestratorModalOpen: (open: boolean) => void;
  activePipelineRun: ProductionPipelineRun | null;
  setActivePipelineRun: (run: ProductionPipelineRun | null) => void;
  pipelineHistory: ProductionPipelineRun[];
  triggerOrchestrator: (script: string) => Promise<ProductionPipelineRun>;
  pollPipelineStatus: (pipelineId: string) => Promise<ProductionPipelineRun>;
  retryStage: (stageId: string) => Promise<ProductionPipelineRun>;
  hydrateFromPipelineRun: (run: ProductionPipelineRun) => void;

  // Module 24: Advanced Environment & World Building Studio
  isWorldBuilderModalOpen: boolean;
  setIsWorldBuilderModalOpen: (open: boolean) => void;

  // Module 37: Performance Profiling & Optimization Center
  isPerformanceHUDOpen: boolean;
  setIsPerformanceHUDOpen: (open: boolean) => void;

  // Module 35: Professional Version Control & Production History
  isVersionHistoryModalOpen: boolean;
  setIsVersionHistoryModalOpen: (open: boolean) => void;

  // Module 42: Production Analytics & Cost Management
  isAnalyticsModalOpen: boolean;
  setIsAnalyticsModalOpen: (open: boolean) => void;

  // Module 41: Accessibility & Subtitle Studio
  isSubtitleModalOpen: boolean;
  setIsSubtitleModalOpen: (open: boolean) => void;
  currentLocale: "en" | "ur";
  setCurrentLocale: (locale: "en" | "ur") => void;

  // Init
  initStudio: () => Promise<void>;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  health: null,
  isStudioReady: false,
  isTheaterOpen: false,
  isCameraStudioOpen: false,
  setIsCameraStudioOpen: (isCameraStudioOpen) => set({ isCameraStudioOpen }),
  isStoryboardStudioOpen: false,
  setIsStoryboardStudioOpen: (isStoryboardStudioOpen) => set({ isStoryboardStudioOpen }),
  cameraStudioSceneIndex: 0,
  setCameraStudioSceneIndex: (cameraStudioSceneIndex) => set({ cameraStudioSceneIndex }),

  // Visual Director Studios Implementation (Stage 6)
  isColorGradingOpen: false,
  setIsColorGradingOpen: (isColorGradingOpen) => set({ isColorGradingOpen }),
  isMaterialStudioOpen: false,
  setIsMaterialStudioOpen: (isMaterialStudioOpen) => set({ isMaterialStudioOpen }),
  isVFXStudioOpen: false,
  setIsVFXStudioOpen: (isVFXStudioOpen) => set({ isVFXStudioOpen }),
  isAudioConsoleOpen: false,
  setIsAudioConsoleOpen: (isAudioConsoleOpen) => set({ isAudioConsoleOpen }),
  colorGrading: {
    exposure: 0.0,
    contrast: 1.0,
    brightness: 0.0,
    saturation: 1.1,
    temperature: 0.0,
    tint: 0.0,
    bloomStrength: 0.14,
    vignetteIntensity: 0.3,
    threeWay: {
      lift: { x: 0, y: 0, offset: 0 },
      gamma: { x: 0, y: 0, offset: 0 },
      gain: { x: 0, y: 0, offset: 0 },
    },
  },
  setColorGrading: (settings) =>
    set((state) => ({ colorGrading: { ...state.colorGrading, ...settings } })),
  pbrMaterial: {
    roughness: 0.6,
    metalness: 0.05,
    clearcoat: 0.1,
    emissiveColor: "#000000",
    emissiveIntensity: 0.0,
    wireframe: false,
    category: "global",
  },
  setPbrMaterial: (settings) =>
    set((state) => ({ pbrMaterial: { ...state.pbrMaterial, ...settings }, hasCustomMaterials: true })),
  hasCustomVfx: false,
  setHasCustomVfx: (hasCustomVfx) => set({ hasCustomVfx }),
  hasCustomMaterials: false,
  setHasCustomMaterials: (hasCustomMaterials) => set({ hasCustomMaterials }),
  activeCurveOverrides: {},
  setCurveOverrideActive: (channelId, active) =>
    set((state) => ({
      activeCurveOverrides: { ...state.activeCurveOverrides, [channelId]: active },
    })),

  // Visual Keyframe Curve Editor & Story Node Graph (Phase 3)
  isCurveEditorOpen: false,
  setIsCurveEditorOpen: (isCurveEditorOpen) => set({ isCurveEditorOpen }),
  isStoryNodeGraphOpen: false,
  setIsStoryNodeGraphOpen: (isStoryNodeGraphOpen) => set({ isStoryNodeGraphOpen }),

  keyframeChannels: {
    camera_fov: {
      id: "camera_fov",
      name: "Camera Zoom / FOV",
      color: "#06B6D4",
      minValue: 24,
      maxValue: 85,
      unit: "mm",
      keyframes: [
        { id: "kf_fov_0", time: 0.0, value: 35, easing: "ease_in_out" },
        { id: "kf_fov_1", time: 2.0, value: 50, easing: "ease_out" },
        { id: "kf_fov_2", time: 4.5, value: 35, easing: "linear" },
      ],
    },
    hero_pos_x: {
      id: "hero_pos_x",
      name: "Hero Staging X",
      color: "#6366F1",
      minValue: -3.0,
      maxValue: 3.0,
      unit: "m",
      keyframes: [
        { id: "kf_pos_0", time: 0.0, value: -1.2, easing: "ease_in_out" },
        { id: "kf_pos_1", time: 2.5, value: 0.0, easing: "ease_in_out" },
        { id: "kf_pos_2", time: 5.0, value: 1.2, easing: "linear" },
      ],
    },
    lighting_intensity: {
      id: "lighting_intensity",
      name: "Sun / God Rays Intensity",
      color: "#F59E0B",
      minValue: 0.0,
      maxValue: 2.0,
      unit: "x",
      keyframes: [
        { id: "kf_lit_0", time: 0.0, value: 0.6, easing: "ease_in" },
        { id: "kf_lit_1", time: 1.8, value: 1.4, easing: "ease_out" },
        { id: "kf_lit_2", time: 4.0, value: 0.9, easing: "linear" },
      ],
    },
    audio_ducking: {
      id: "audio_ducking",
      name: "BGM Auto-Ducking Volume",
      color: "#10B981",
      minValue: 0.0,
      maxValue: 1.0,
      unit: "vol",
      keyframes: [
        { id: "kf_aud_0", time: 0.0, value: 0.9, easing: "linear" },
        { id: "kf_aud_1", time: 0.8, value: 0.25, easing: "ease_in_out" },
        { id: "kf_aud_2", time: 3.5, value: 0.25, easing: "ease_in_out" },
        { id: "kf_aud_3", time: 4.2, value: 0.9, easing: "linear" },
      ],
    },
  },

  updateKeyframe: (channelId, keyframeId, partial) =>
    set((state) => {
      const ch = state.keyframeChannels[channelId];
      if (!ch) return state;
      const nextKfs = ch.keyframes.map((kf) => (kf.id === keyframeId ? { ...kf, ...partial } : kf));
      return {
        keyframeChannels: {
          ...state.keyframeChannels,
          [channelId]: { ...ch, keyframes: nextKfs },
        },
        activeCurveOverrides: { ...state.activeCurveOverrides, [channelId]: true },
      };
    }),

  addKeyframe: (channelId, point) =>
    set((state) => {
      const ch = state.keyframeChannels[channelId];
      if (!ch) return state;
      const nextKfs = [...ch.keyframes, point].sort((a, b) => a.time - b.time);
      return {
        keyframeChannels: {
          ...state.keyframeChannels,
          [channelId]: { ...ch, keyframes: nextKfs },
        },
        activeCurveOverrides: { ...state.activeCurveOverrides, [channelId]: true },
      };
    }),

  deleteKeyframe: (channelId, keyframeId) =>
    set((state) => {
      const ch = state.keyframeChannels[channelId];
      if (!ch) return state;
      return {
        keyframeChannels: {
          ...state.keyframeChannels,
          [channelId]: {
            ...ch,
            keyframes: ch.keyframes.filter((kf) => kf.id !== keyframeId),
          },
        },
        activeCurveOverrides: { ...state.activeCurveOverrides, [channelId]: true },
      };
    }),

  subMeshMaterials: {
    global: { roughness: 0.6, metalness: 0.05, clearcoat: 0.1, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "global" },
    stage: { roughness: 0.65, metalness: 0.05, clearcoat: 0.1, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "stage" },
    skin: { roughness: 0.75, metalness: 0.0, clearcoat: 0.05, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "skin" },
    outfit: { roughness: 0.45, metalness: 0.2, clearcoat: 0.15, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "outfit" },
    hair: { roughness: 0.85, metalness: 0.02, clearcoat: 0.35, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "hair" },
    hair_cape: { roughness: 0.55, metalness: 0.1, clearcoat: 0.25, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "hair_cape" },
    props: { roughness: 0.35, metalness: 0.5, clearcoat: 0.3, emissiveColor: "#000000", emissiveIntensity: 0.0, wireframe: false, category: "props" },
  },

  setSubMeshMaterial: (category, partial) =>
    set((state) => ({
      subMeshMaterials: {
        ...state.subMeshMaterials,
        [category]: { ...state.subMeshMaterials[category], ...partial },
      },
      pbrMaterial: category === "global" ? { ...state.pbrMaterial, ...partial } : state.pbrMaterial,
      hasCustomMaterials: true,
    })),

  // Distributed Cloud Render Farm & Cloud Storage Sync (Phase 4)
  isRenderFarmOpen: false,
  setIsRenderFarmOpen: (isRenderFarmOpen) => set({ isRenderFarmOpen }),
  renderWorkers: [],
  setRenderWorkers: (renderWorkers) => set({ renderWorkers }),
  renderQueue: [],
  setRenderQueue: (renderQueue) => set({ renderQueue }),
  cloudStorageConfig: {
    provider: "local",
    bucket_name: "anima3d-production-bucket",
    region: "us-east-1",
    is_active: true,
  },
  setCloudStorageConfig: (partial) =>
    set((state) => ({
      cloudStorageConfig: { ...state.cloudStorageConfig, ...partial },
    })),
  refreshRenderFarm: async () => {
    try {
      const [workers, queue, cfg] = await Promise.all([
        fetchRenderFarmWorkers().catch(() => []),
        fetchRenderFarmQueue().catch(() => []),
        fetchStorageConfig().catch(() => null),
      ]);
      set({
        renderWorkers: workers,
        renderQueue: queue,
        ...(cfg ? { cloudStorageConfig: cfg } : {}),
      });
    } catch (e) {
      console.warn("Failed to refresh render farm:", e);
    }
  },
  dispatchFarmJob: async (priority = "normal") => {
    const state = get();
    const res = await dispatchRenderFarmJob({
      project_id: state.currentProjectId || "default_studio_project",
      project_title: state.projectTitle || "Animated Screenplay",
      priority,
      scenes: state.scenes,
      resolution: "1080p",
      fps: 30,
      quality: "broadcast",
    });
    get().refreshRenderFarm();
    return res;
  },

  // Module 22: Centralized Animation Library
  isAnimationLibraryOpen: false,
  setIsAnimationLibraryOpen: (isAnimationLibraryOpen) => set({ isAnimationLibraryOpen }),
  selectedAnimationClip: null,
  setSelectedAnimationClip: (selectedAnimationClip) => set({ selectedAnimationClip }),
  animationPlaybackSpeed: 1.0,
  setAnimationPlaybackSpeed: (animationPlaybackSpeed) => set({ animationPlaybackSpeed }),
  blendTrackBId: "",
  setBlendTrackBId: (blendTrackBId) => set({ blendTrackBId }),
  blendRatio: 0.5,
  setBlendRatio: (blendRatio) => set({ blendRatio: Math.max(0, Math.min(1, blendRatio)) }),

  // Render Style & Persistent Export Codec Profile
  renderStyle: "pixar_cinema",
  setRenderStyle: (renderStyle) => set({ renderStyle }),
  exportCodecProfile: {
    codec: "h264",
    container: "mp4",
    resolution: "1080p",
    fps: 30,
    bitrate_mode: "vbr",
    video_bitrate_mbps: 12.0,
    crf: 18,
    audio_codec: "aac",
    audio_bitrate_kbps: 192,
    hardware_accel: true,
  },
  setExportCodecProfile: (partial) =>
    set((state) => ({
      exportCodecProfile: { ...state.exportCodecProfile, ...partial },
    })),
  audioChannelGains: {
    dialogue: 0.8,
    narration: 0.85,
    bgm: 0.28,
    foley: 0.75,
    ambience: 0.35,
    sfx: 0.8,
    master: 0.85,
  },
  audioChannelMutes: {
    dialogue: false,
    narration: false,
    bgm: false,
    foley: false,
    ambience: false,
    sfx: false,
    master: false,
  },
  setAudioChannelGain: (id, val) =>
    set((state) => ({
      audioChannelGains: { ...state.audioChannelGains, [id]: val },
    })),
  toggleAudioChannelMute: (id) =>
    set((state) => ({
      audioChannelMutes: {
        ...state.audioChannelMutes,
        [id]: !state.audioChannelMutes[id],
      },
    })),

  // Module 34: AI Visual Consistency & Continuity Validator
  isContinuityModalOpen: false,
  setIsContinuityModalOpen: (isContinuityModalOpen) => set({ isContinuityModalOpen }),
  continuityReport: null,
  setContinuityReport: (continuityReport) => set({ continuityReport }),
  runContinuityAudit: async () => {
    const state = get();
    const report = await validateProjectContinuity(state.scenes, state.characters);
    set({ continuityReport: report });
    return report;
  },

  // Module 33: Automated Production Pipeline & Scene Orchestrator
  isOrchestratorModalOpen: false,
  setIsOrchestratorModalOpen: (isOrchestratorModalOpen) => set({ isOrchestratorModalOpen }),
  activePipelineRun: null,
  setActivePipelineRun: (activePipelineRun) => set({ activePipelineRun }),
  pipelineHistory: [],
  triggerOrchestrator: async (script: string) => {
    const res = await startProductionPipeline({
      project_title: get().projectTitle || "Automated Production",
      story_script: script,
      style_preset: get().stylePreset || "3d_pixar",
      aspect_ratio: get().aspectRatio || "16:9",
    });
    set({ activePipelineRun: res });
    return res;
  },
  pollPipelineStatus: async (pipelineId: string) => {
    const res = await fetchPipelineStatus(pipelineId);
    const prevRun = get().activePipelineRun;
    set({ activePipelineRun: res });
    if (
      res.status === "completed" &&
      res.result_payload &&
      res.result_payload.scenes &&
      res.result_payload.scenes.length > 0 &&
      prevRun?.status !== "completed"
    ) {
      get().hydrateFromPipelineRun(res);
    }
    return res;
  },
  hydrateFromPipelineRun: (run: ProductionPipelineRun) => {
    const payload = run.result_payload;
    if (!payload) return;
    const cast: Character[] = Array.isArray(payload.characters) ? payload.characters : [];
    const generatedScenes: Scene[] = Array.isArray(payload.scenes) ? payload.scenes : [];
    set((state) => {
      const mergedChars = [...state.characters];
      for (const c of cast) {
        if (c.id && !mergedChars.some((e) => e.id === c.id)) {
          mergedChars.push(c);
        }
      }
      return {
        projectTitle: payload.title || run.project_title || state.projectTitle,
        projectSummary: payload.summary || state.projectSummary,
        characters: mergedChars,
        storyCast: cast.length > 0 ? cast : state.storyCast,
        activeCharacter: cast[0] || state.activeCharacter,
        companionCharacter: cast[1] || null,
        scenes: generatedScenes.length > 0 ? generatedScenes : state.scenes,
        activeSceneIndex: 0,
        activeTab: generatedScenes.length > 0 ? "storyboard" : state.activeTab,
      };
    });
  },
  retryStage: async (stageId: string) => {
    const active = get().activePipelineRun;
    if (!active) throw new Error("No active pipeline run to retry");
    const res = await retryPipelineStage(active.pipeline_id, stageId);
    set({ activePipelineRun: res });
    return res;
  },
  isWorldBuilderModalOpen: false,
  setIsWorldBuilderModalOpen: (isWorldBuilderModalOpen) => set({ isWorldBuilderModalOpen }),
  isPerformanceHUDOpen: false,
  setIsPerformanceHUDOpen: (isPerformanceHUDOpen) => set({ isPerformanceHUDOpen }),
  isVersionHistoryModalOpen: false,
  setIsVersionHistoryModalOpen: (isVersionHistoryModalOpen) => set({ isVersionHistoryModalOpen }),
  isAnalyticsModalOpen: false,
  setIsAnalyticsModalOpen: (isAnalyticsModalOpen) => set({ isAnalyticsModalOpen }),
  isSubtitleModalOpen: false,
  setIsSubtitleModalOpen: (isSubtitleModalOpen) => set({ isSubtitleModalOpen }),
  currentLocale: "en",
  setCurrentLocale: (currentLocale) => set({ currentLocale }),
  vfxAtmosphere: {
    activeWeather: "sparkles",
    godRaysEnabled: true,
    godRaysIntensity: 0.5,
    fogDensity: 0.012,
    fogColor: "#1E1B4B",
  },
  setVfxAtmosphere: (settings) =>
    set((state) => ({ vfxAtmosphere: { ...state.vfxAtmosphere, ...settings }, hasCustomVfx: true })),

  activeTab: "creator",
  aiVisualProgress: null,
  hybridBackdropMode: "pure_3d",
  setHybridBackdropMode: (hybridBackdropMode) => set({ hybridBackdropMode }),
  exportQuality: "1080p_30",
  setExportQuality: (exportQuality) => set({ exportQuality }),
  cinemaFilter: "pixar_vibrant",
  setCinemaFilter: (cinemaFilter) => set({ cinemaFilter }),
  enableLetterbox: false,
  setEnableLetterbox: (enableLetterbox) => set({ enableLetterbox }),
  enableDofBloom: true,
  setEnableDofBloom: (enableDofBloom) => set({ enableDofBloom }),
  saveGeminiKey: async (key: string) => {
    const res = await saveGeminiApiKey(key);
    set((state) => ({
      health: state.health
        ? { ...state.health, has_gemini_key: res.has_gemini_key, gemini_model: res.gemini_model }
        : state.health,
    }));
  },
  setActiveTab: (tab) => set({ activeTab: tab }),
  setIsTheaterOpen: (isTheaterOpen) => set({ isTheaterOpen }),
  isSettingsModalOpen: false,
  setIsSettingsModalOpen: (isSettingsModalOpen) => set({ isSettingsModalOpen }),

  // Watermark / Channel Branding defaults
  watermarkEnabled: true,
  setWatermarkEnabled: (watermarkEnabled) => set({ watermarkEnabled }),
  watermarkChannelName: "Zunivo Studio",
  setWatermarkChannelName: (watermarkChannelName) => set({ watermarkChannelName }),
  watermarkHandle: "@TheZunivoStudio",
  setWatermarkHandle: (watermarkHandle) => set({ watermarkHandle }),
  watermarkPosition: "top_right",
  setWatermarkPosition: (watermarkPosition) => set({ watermarkPosition }),

  // Characters
  characters: [],
  activeCharacter: null,
  companionCharacter: null,
  storyCast: [],
  setStoryCast: (storyCast) => set({ storyCast }),
  assignStoryCharacterModel: (castIndex, libraryChar) => {
    let current = get().storyCast;
    if (!current || current.length === 0) {
      const hero = get().activeCharacter;
      const comp = get().companionCharacter;
      current = [hero, comp].filter(Boolean) as Character[];
      if (current.length === 0 && get().characters.length > 0) {
        current = [get().characters[0]];
      }
    }
    if (castIndex < 0 || castIndex >= current.length) return;
    const existing = current[castIndex];
    const updated = [...current];
    updated[castIndex] = {
      ...libraryChar,
      id: existing.id || libraryChar.id,
      name: existing.name || libraryChar.name,
      voice_id: libraryChar.voice_id || existing.voice_id || "en-US-GuyNeural",
      primary_color: libraryChar.primary_color || existing.primary_color || "#4F46E5",
    };
    set({
      storyCast: updated,
      activeCharacter: castIndex === 0 ? updated[0] : get().activeCharacter,
      companionCharacter: castIndex === 1 ? updated[1] : get().companionCharacter,
    });
  },
  addStoryCharacter: (name, libraryChar) => {
    const chars = get().characters;
    const base = libraryChar || chars[0] || {
      id: `char_custom_${Date.now()}`,
      name,
      character_type: "human",
      species: "human",
      body_type: "child_boy",
      voice_id: "en-US-GuyNeural",
      primary_color: "#4F46E5",
      anchor_prompt: name,
    };
    const newChar: Character = {
      ...base,
      id: `cast_${name.toLowerCase().replace(/\s+/g, "_")}_${Date.now()}`,
      name,
    };
    const updated = [...get().storyCast, newChar];
    set({
      storyCast: updated,
      activeCharacter: updated[0] || null,
      companionCharacter: updated[1] || null,
    });
  },
  removeStoryCharacter: (castIndex) => {
    const current = get().storyCast;
    if (castIndex < 0 || castIndex >= current.length) return;
    const updated = current.filter((_, idx) => idx !== castIndex);
    set({
      storyCast: updated,
      activeCharacter: updated[0] || null,
      companionCharacter: updated[1] || null,
    });
  },
  updateStoryCharacterVoice: (castIndex, voiceId) => {
    const current = get().storyCast;
    if (castIndex < 0 || castIndex >= current.length) return;
    const updated = [...current];
    updated[castIndex] = { ...updated[castIndex], voice_id: voiceId };
    set({ storyCast: updated });
  },
  isCustomizing: false,
  customCharacter: {
    name: "Aero",
    archetype: "Brave Human Hero",
    body_type: "child_boy",
    skin_tone: "#FCD5B5",
    face_shape: "oval_hero",
    eye_style: "pixar_sparkle",
    hair_style: "spiky_hero",
    hair_color: "Sunburst Blonde",
    eye_color: "Electric Sapphire Blue",
    outfit_style: "adventurer_jacket",
    outfit_description: "Steampunk flight tunic with brass clasps and leather sky-boots",
    primary_color: "#2563EB",
    secondary_color: "#F59E0B",
    accessory_type: "aviator_goggles",
    signature_accessory: "Gold winged compass medallion",
    facial_detail: "freckles",
    expression: "happy",
    voice_id: "en-US-BrianNeural",
    distinctive_features: "Daring confident grin and celestial cheek mark",
  },
  setActiveCharacter: (char) => {
    const lang = get().language;
    if (lang === "ur") {
      const blob = `${char.body_type || ""} ${char.name} ${char.archetype}`.replace(/_/g, " ");
      const isFem = /\b(girl|princess|fairy|woman|female|rapunzel|hina|maya|aria|nova|sana)\b/i.test(blob);
      set({ activeCharacter: char, voiceId: char.voice_id?.startsWith("ur-") ? char.voice_id : isFem ? "ur-PK-UzmaNeural" : "ur-PK-AsadNeural" });
    } else {
      set({ activeCharacter: char, voiceId: char.voice_id || get().voiceId });
    }
  },
  setCompanionCharacter: (char) => {
    const lang = get().language;
    if (!char) {
      set({ companionCharacter: null });
      return;
    }
    if (lang === "ur") {
      const blob = `${char.body_type || ""} ${char.name} ${char.archetype}`.replace(/_/g, " ");
      const isFem = /\b(girl|princess|fairy|woman|female|rapunzel|hina|maya|aria|nova|sana)\b/i.test(blob);
      set({ companionCharacter: char, companionVoiceId: char.voice_id?.startsWith("ur-") ? char.voice_id : isFem ? "ur-PK-UzmaNeural" : "ur-PK-AsadNeural" });
    } else {
      set({ companionCharacter: char, companionVoiceId: char.voice_id || get().companionVoiceId });
    }
  },
  setCustomCharacter: (partial) =>
    set((state) => ({ customCharacter: { ...state.customCharacter, ...partial } })),

  setCustomCharacterModel: async (fileOrObj) => {
    if (typeof window !== "undefined" && fileOrObj instanceof File) {
      const filename = fileOrObj.name;
      const objectUrl = URL.createObjectURL(fileOrObj);

      const reader = new FileReader();
      reader.onload = async (e) => {
        const buffer = e.target?.result as ArrayBuffer;
        if (buffer) {
          try {
            const { parseCustomGLBModel, cacheCustomModel } = await import("@/lib/threeAssetResolver");
            const normalized = await parseCustomGLBModel(buffer);
            const { customCharacter } = get();
            const cacheKey = customCharacter.id || objectUrl;
            cacheCustomModel(cacheKey, normalized);
          } catch (err) {
            console.warn("[Custom 3D Model] Pre-parse warning:", err);
          }
        }
      };
      reader.readAsArrayBuffer(fileOrObj);

      set((state) => ({
        customCharacter: {
          ...state.customCharacter,
          is_custom_model: true,
          model_3d_url: objectUrl,
          custom_model_filename: filename,
        },
      }));
    } else if (fileOrObj && !(fileOrObj instanceof File)) {
      set((state) => ({
        customCharacter: {
          ...state.customCharacter,
          is_custom_model: true,
          model_3d_url: fileOrObj.url,
          custom_model_filename: fileOrObj.filename,
          custom_model_data: fileOrObj.data,
        },
      }));
    }
  },

  clearCustomCharacterModel: () => {
    const { customCharacter } = get();
    if (customCharacter.model_3d_url && customCharacter.model_3d_url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(customCharacter.model_3d_url);
      } catch (e) {}
    }
    set((state) => ({
      customCharacter: {
        ...state.customCharacter,
        is_custom_model: false,
        model_3d_url: undefined,
        custom_model_data: undefined,
        custom_model_filename: undefined,
      },
    }));
  },
  randomizeCustomCharacter: () => {
    const names = ["Milo", "Zara", "Kiko", "Luna", "Toby", "Maya", "Finn", "Bella", "Arjun", "Elena", "Pip", "Rex"];
    const bodies = [
      "child_boy", "child_girl", "chibi_hero", "teen_hero",
      "fairy", "princess", "wizard", "superhero",
      "astronaut", "robot", "dragon", "cat", "bunny", "professor"
    ];
    const faces = ["oval_hero", "round_cute", "heart_anime", "square_strong", "chibi_sweet", "fox_clever"];
    const eyes = ["pixar_sparkle", "hero_determined", "almond_grace", "wide_wonder", "starry_anime"];
    const hairs = [
      "spiky_hero", "bob_cute", "twin_tails", "curly_afro",
      "long_wavy", "ponytail", "royal_bun", "side_sweep",
      "mohawk_punk", "braids_twin"
    ];
    const outfits = [
      "adventurer_jacket", "princess_dress", "superhero_cape", "space_astronaut",
      "wizard_robe", "sporty_hoodie", "royal_tunic", "detective_coat"
    ];
    const accs = [
      "aviator_goggles", "royal_crown", "round_glasses", "wizard_hat",
      "cat_headphones", "backpack", "magic_wand", "hero_mask", "halo_ring", "bowtie"
    ];
    const details = ["freckles", "rosy_cheeks", "cheek_star", "dimples", "blush_glow", "bandaid"];
    const expressions = ["happy", "excited", "curious", "brave", "laughing", "cool"];
    const skins = ["#FDE2C8", "#FCD5B5", "#E8B48A", "#C68642", "#8D5524", "#FFE4D6"];
    const colors = ["#2563EB", "#EC4899", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#06B6D4", "#6366F1"];
    const hairColors = ["Chestnut Brown", "Sunburst Blonde", "Black", "Neon Violet", "Ginger", "Mint Green", "Ruby Red", "Snow White"];
    const eyeColors = ["Sapphire Blue", "Emerald Green", "Warm Amber", "Deep Indigo", "Hazel", "Cyan Glow"];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const body = pick(bodies);
    const hairStyle =
      body === "cat" ? "cat_ears_whiskers"
      : body === "dragon" ? "dragon_horns"
      : body === "robot" ? "robot_antenna"
      : body === "professor" ? "wizard_beard"
      : pick(hairs);
    const eyeStyle = body === "robot" ? "cyber_visor" : pick(eyes);
    const outfitStyle =
      body === "princess" ? "princess_dress"
      : body === "wizard" ? "wizard_robe"
      : body === "superhero" ? "superhero_cape"
      : body === "astronaut" ? "space_astronaut"
      : pick(outfits);
    set({
      customCharacter: {
        name: pick(names),
        archetype:
          body === "fairy" ? "Forest Fairy Sprite"
          : body === "princess" ? "Royal Disney Princess"
          : body === "wizard" ? "Arcane Young Mage"
          : body === "superhero" ? "Sky Guardian Hero"
          : body === "astronaut" ? "Galactic Space Cadet"
          : body === "robot" ? "Cyber Companion Bot"
          : body === "dragon" ? "Playful Baby Dragon"
          : body === "cat" ? "Clever Cat Adventurer"
          : body === "bunny" ? "Cheerful Bunny Hopper"
          : body === "professor" ? "Wise Inventor Scholar"
          : "Brave Disney Kid Hero",
        body_type: body,
        skin_tone: body === "robot" ? "#E2E8F0" : body === "dragon" ? "#EF4444" : body === "cat" ? "#F59E0B" : body === "bunny" ? "#F8FAFC" : pick(skins),
        face_shape: pick(faces),
        eye_style: eyeStyle,
        hair_style: hairStyle,
        hair_color: pick(hairColors),
        eye_color: pick(eyeColors),
        outfit_style: outfitStyle,
        outfit_description: `Custom ${outfitStyle.replace(/_/g, " ")} outfit`,
        primary_color: pick(colors),
        secondary_color: pick(colors),
        accessory_type: pick(accs),
        signature_accessory: "Custom 3D Disney Prop",
        facial_detail: pick(details),
        expression: pick(expressions),
        voice_id: ["child_girl", "fairy", "princess", "bunny"].includes(body) ? "en-GB-MaisieNeural" : "en-US-BrianNeural",
        distinctive_features: "Unique sculpted 3D Disney face & expression",
      },
    });
  },
  editCharacterInStudio: (char, asNewClone = false) =>
    set({
      customCharacter: {
        ...char,
        id: asNewClone ? "" : char.id,
        name: asNewClone ? `${char.name} (Copy)` : char.name,
      },
      isCustomizing: true,
    }),
  setIsCustomizing: (val) => set({ isCustomizing: val }),

  saveNewCharacter: async (snapshotDataUrl?: string) => {
    const { customCharacter } = get();
    if (!customCharacter.name?.trim()) return;
    const payload = snapshotDataUrl
      ? { ...customCharacter, preview_image_data: snapshotDataUrl }
      : customCharacter;
    const saved = await saveCharacter(payload);
    set((state) => {
      const idx = state.characters.findIndex((c) => c.id === saved.id);
      const updatedList = idx >= 0
        ? state.characters.map((c, i) => (i === idx ? saved : c))
        : [saved, ...state.characters];
      return {
        characters: updatedList,
        activeCharacter: state.activeCharacter?.id === saved.id ? saved : state.activeCharacter,
        companionCharacter: state.companionCharacter?.id === saved.id ? saved : state.companionCharacter,
        isCustomizing: false,
      };
    });
    // Immediately re-fetch from GET /api/characters to ensure 100% sync
    try {
      const synced = await fetchCharacters();
      if (Array.isArray(synced) && synced.length > 0) {
        set({ characters: synced });
      }
    } catch (e) {
      console.warn("Background character refresh warning:", e);
    }
  },

  removeCharacter: async (id: string) => {
    await deleteCharacter(id);
    try {
      const synced = await fetchCharacters();
      set((state) => {
        const remaining = synced.length > 0 ? synced : state.characters.filter((c) => c.id !== id);
        return {
          characters: remaining,
          activeCharacter: state.activeCharacter?.id === id ? remaining[0] || null : state.activeCharacter,
          companionCharacter: state.companionCharacter?.id === id ? remaining[1] || null : state.companionCharacter,
        };
      });
    } catch {
      set((state) => {
        const remaining = state.characters.filter((c) => c.id !== id);
        return {
          characters: remaining,
          activeCharacter: state.activeCharacter?.id === id ? remaining[0] || null : state.activeCharacter,
        };
      });
    }
  },

  // Story & Director
  storyPrompt: "An intrepid hero discovers a hidden crystal portal on a floating sky island that transports them into a vibrant neon cartoon universe.",
  projectTitle: "The Crystal Sky Islands",
  projectSummary: "A breathtaking 3D Disney Pixar adventure through floating realms.",
  validationReport: null,
  targetDuration: 30,
  aspectRatio: "16:9",
  stylePreset: "3d_pixar",
  scenarioMode: "auto",
  language: "en",
  endingText: "",
  voiceId: "en-US-BrianNeural",
  companionVoiceId: "en-GB-MaisieNeural",
  narratorVoiceId: "en-US-ChristopherNeural",
  voices: [],
  backgroundMusic: "pixar_wonder",
  includeSubtitles: true,
  subtitleStyle: "cartoon_bold",
  setSubtitleStyle: (subtitleStyle) => set({ subtitleStyle }),
  scriptMode: "ai_story",
  setScriptMode: (scriptMode) => set({ scriptMode }),
  autoCastFromScript: true,
  setAutoCastFromScript: (autoCastFromScript) => set({ autoCastFromScript }),

  setStoryPrompt: (storyPrompt) => set({ storyPrompt }),
  setProjectTitle: (projectTitle) => set({ projectTitle }),
  setTargetDuration: (targetDuration) => set({ targetDuration }),
  setAspectRatio: (aspectRatio) => set({ aspectRatio }),
  setStylePreset: (stylePreset) => set({ stylePreset }),
  setScenarioMode: (scenarioMode) => set({ scenarioMode }),
  setLanguage: (language) => {
    const hero = get().activeCharacter;
    const comp = get().companionCharacter;
    const femRe = /\b(girl|princess|fairy|woman|female|rapunzel|hina|maya|aria|nova|sana)\b/i;
    if (language === "ur") {
      const heroFem = hero ? femRe.test(`${hero.body_type || ""} ${hero.name} ${hero.archetype}`.replace(/_/g, " ")) : true;
      const compFem = comp ? femRe.test(`${comp.body_type || ""} ${comp.name} ${comp.archetype}`.replace(/_/g, " ")) : false;
      set({
        language,
        voiceId: heroFem ? "ur-PK-UzmaNeural" : "ur-PK-AsadNeural",
        companionVoiceId: compFem ? "ur-PK-UzmaNeural" : "ur-PK-AsadNeural",
        narratorVoiceId: "ur-IN-SalmanNeural",
      });
    } else {
      set({
        language,
        voiceId: hero?.voice_id || "en-US-JennyNeural",
        companionVoiceId: comp?.voice_id || "en-US-GuyNeural",
        narratorVoiceId: "en-US-ChristopherNeural",
      });
    }
  },
  setEndingText: (endingText) => set({ endingText }),
  setVoiceId: (voiceId) => set({ voiceId }),
  setCompanionVoiceId: (companionVoiceId) => set({ companionVoiceId }),
  setNarratorVoiceId: (narratorVoiceId) => set({ narratorVoiceId }),
  setBackgroundMusic: (backgroundMusic) => set({ backgroundMusic }),
  setIncludeSubtitles: (includeSubtitles) => set({ includeSubtitles }),

  // Storyboard & Scenes
  scenes: [],
  activeSceneIndex: 0,
  isGeneratingScript: false,
  regeneratingImageIndex: null,
  regeneratingAudioIndex: null,

  setActiveSceneIndex: (activeSceneIndex) => set({ activeSceneIndex }),
  setScenes: (scenes) => set({ scenes }),

  generateStoryboard: async () => {
    const {
      storyPrompt,
      activeCharacter,
      companionCharacter,
      characters,
      storyCast: userAssignedCast,
      targetDuration,
      aspectRatio,
      voiceId,
      companionVoiceId,
      narratorVoiceId,
      stylePreset,
      scenarioMode,
      language,
      scriptMode,
      autoCastFromScript,
    } = get();
    set({ isGeneratingScript: true });
    try {
      const script = await generateScript({
        story_prompt: storyPrompt,
        character_id: activeCharacter?.id,
        character: activeCharacter || undefined,
        companion_character_id: companionCharacter?.id,
        companion_character: companionCharacter || undefined,
        story_characters: userAssignedCast && userAssignedCast.length > 0 ? userAssignedCast : undefined,
        target_duration: targetDuration,
        aspect_ratio: aspectRatio,
        voice_id: voiceId,
        companion_voice_id: companionVoiceId,
        narrator_voice_id: narratorVoiceId,
        style_preset: stylePreset,
        scenario_mode: scenarioMode,
        language,
        script_mode: scriptMode,
        auto_cast_from_script: autoCastFromScript,
      });

      // Preserve user assigned cast if present, otherwise use returned cast
      const finalCast = (userAssignedCast && userAssignedCast.length > 0)
        ? userAssignedCast
        : (script.story_characters && script.story_characters.length > 0
          ? script.story_characters
          : [script.character, script.companion_character].filter((c): c is Character => Boolean(c)));

      set({
        activeCharacter: finalCast[0] || script.character,
        companionCharacter: finalCast[1] || script.companion_character || null,
        storyCast: finalCast,
      });

      set({
        projectTitle: script.title,
        projectSummary: script.summary,
        scenes: script.scenes,
        endingText: script.ending_text || "",
        validationReport: (script as any).validation_report || null,
        activeSceneIndex: 0,
        activeTab: "storyboard",
      });

      // 1. Synthesize multi-speaker dialogue audio lines for crisp lip-sync (pure-visual scenes keep silent music beat)
      const scenesCopy = [...script.scenes];
      for (let i = 0; i < scenesCopy.length; i++) {
        try {
          if (scenesCopy[i].dialogue_lines && scenesCopy[i].dialogue_lines!.length > 0) {
            let sumDur = 0;
            const lines = [...scenesCopy[i].dialogue_lines!];
            for (let li = 0; li < lines.length; li++) {
              const line = lines[li];
              if (!line.text?.trim()) continue;
              const fallbackVoice = line.speaker === "companion" ? companionVoiceId : line.speaker === "narrator" ? narratorVoiceId : voiceId;
              const aud = await generateSceneAudio(i * 10 + li, line.text, line.voice_id || fallbackVoice);
              lines[li] = {
                ...line,
                audio_url: aud.audio_url,
                duration_seconds: aud.duration_seconds,
                subtitle_words: aud.subtitle_words,
              };
              sumDur += aud.duration_seconds;
            }
            scenesCopy[i].dialogue_lines = lines;
            scenesCopy[i].audio_url = lines[0]?.audio_url;
            scenesCopy[i].subtitle_words = lines[0]?.subtitle_words;
            scenesCopy[i].duration_seconds = Math.max(2.6, Number(sumDur.toFixed(1)));
          } else if (!scenesCopy[i].audio_url && scenesCopy[i].narration_text?.trim()) {
            const narTrim = scenesCopy[i].narration_text.trim().toLowerCase();
            const visRef = `${scenesCopy[i].visual_cue || ""} ${scenesCopy[i].visual_prompt || ""}`.trim().toLowerCase();
            if (!(narTrim.length > 15 && visRef.includes(narTrim))) {
              const audRes = await generateSceneAudio(i, scenesCopy[i].narration_text, narratorVoiceId || voiceId);
              scenesCopy[i].audio_url = audRes.audio_url;
              scenesCopy[i].duration_seconds = audRes.duration_seconds;
              scenesCopy[i].subtitle_words = audRes.subtitle_words;
            }
          }
          set({ scenes: [...scenesCopy] });
        } catch (e) {
          console.error("Initial scene asset generation error:", e);
        }
      }

      // 2. Finalize Pure 3D Storyboard (no 2D image generation loop needed - 100% Three.js procedural worlds)
      set({
        scenes: [...scenesCopy],
        aiVisualProgress: null,
      });
    } catch (err: any) {
      alert(`Script Generation Failed: ${err.message}`);
    } finally {
      set({ isGeneratingScript: false, aiVisualProgress: null });
    }
  },

  updateScene: (idx, updates) => {
    set((state) => {
      const updated = [...state.scenes];
      if (updated[idx]) {
        updated[idx] = { ...updated[idx], ...updates };
      }
      return { scenes: updated };
    });
  },

  addScene: () => {
    set((state) => {
      const newIdx = state.scenes.length;
      const char = state.activeCharacter;
      const comp = state.companionCharacter;
      const envs = ["sunny_park", "sky_islands", "enchanted_forest", "magical_castle", "underwater_kingdom", "snowy_wonderland", "cyber_space"];
      const nextEnv = envs[newIdx % envs.length];
      const newScene: Scene = {
        scene_index: newIdx,
        narration_text: comp
          ? `${char?.name || "Hero"}: Look at this magical new place, ${comp.name}! ${comp.name}: Let us explore it together!`
          : `And then, ${char?.name || "our hero"} stepped into the next astonishing stage of the quest!`,
        visual_prompt: `${char?.anchor_prompt || "Hero"}, dynamic wide-angle action pose in ${nextEnv}, colorful 3D Disney Pixar animated environment, octane render 8k`,
        camera_movement: "pan_right",
        action: "walk",
        companion_action: "walk",
        interaction: comp ? "walk_and_talk" : "solo",
        environment: nextEnv,
        time_of_day: newIdx % 3 === 2 ? "sunset" : "morning",
        weather: nextEnv === "snowy_wonderland" ? "snow" : nextEnv === "underwater_kingdom" ? "bubbles" : "sparkles",
        dialogue_lines: comp
          ? [
              {
                speaker: "hero",
                speaker_name: char?.name || "Hero",
                text: `Look at this incredible new world, ${comp.name}! Let us walk together!`,
                voice_id: state.voiceId,
                emotion: "happy",
                duration_seconds: 3.5,
              },
              {
                speaker: "companion",
                speaker_name: comp.name,
                text: `Every step with you is an adventure, ${char?.name || "friend"}!`,
                voice_id: state.companionVoiceId,
                emotion: "excited",
                duration_seconds: 3.5,
              },
            ]
          : undefined,
        duration_seconds: comp ? 7.0 : 5.0,
      };
      return { scenes: [...state.scenes, newScene], activeSceneIndex: newIdx };
    });
  },

  duplicateScene: (idx) => {
    set((state) => {
      if (idx < 0 || idx >= state.scenes.length) return state;
      const target = state.scenes[idx];
      const cloned: Scene = {
        ...JSON.parse(JSON.stringify(target)),
        scene_index: idx + 1,
        is_locked: false,
      };
      if (cloned.dialogue_lines) {
        cloned.dialogue_lines = cloned.dialogue_lines.map((line, lIdx) => ({
          ...line,
          dialogue_id: `dlg_${Date.now()}_${lIdx}`,
        }));
      }
      const updated = [...state.scenes];
      updated.splice(idx + 1, 0, cloned);
      const reindexed = updated.map((sc, i) => ({ ...sc, scene_index: i }));
      return { scenes: reindexed, activeSceneIndex: idx + 1 };
    });
  },

  toggleLockScene: (idx) => {
    set((state) => {
      const updated = [...state.scenes];
      if (updated[idx]) {
        updated[idx] = { ...updated[idx], is_locked: !updated[idx].is_locked };
      }
      return { scenes: updated };
    });
  },

  deleteScene: (idx) => {
    set((state) => {
      const filtered = state.scenes.filter((_, i) => i !== idx).map((sc, i) => ({ ...sc, scene_index: i }));
      return {
        scenes: filtered,
        activeSceneIndex: Math.max(0, Math.min(state.activeSceneIndex, filtered.length - 1)),
      };
    });
  },

  reorderScenes: (fromIdx, toIdx) => {
    set((state) => {
      const list = [...state.scenes];
      const [removed] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, removed);
      return { scenes: list.map((sc, i) => ({ ...sc, scene_index: i })) };
    });
  },

  regenerateImage: async (idx) => {
    const { scenes, activeCharacter, companionCharacter, characters, storyCast, aspectRatio, stylePreset } = get();
    const scene = scenes[idx];
    if (!scene) return;

    set({ regeneratingImageIndex: idx });
    try {
      const poolChars = storyCast && storyCast.length > 0
        ? Array.from(new Map([...storyCast, ...characters].map((c) => [c.id, c])).values())
        : characters;
      const { primaryChar, companionChar } = resolveSceneCharacters(
        scene,
        activeCharacter,
        companionCharacter,
        poolChars
      );

      const res = await generateSceneImage(
        idx,
        scene.visual_prompt,
        primaryChar?.anchor_prompt || activeCharacter?.anchor_prompt,
        aspectRatio,
        stylePreset,
        Math.floor(Math.random() * 900000 + 100000),
        primaryChar || activeCharacter,
        scene.action || "walk",
        scene.environment || "sunny_park",
        companionChar,
        {
          visual_cue: scene.visual_cue,
          beat_tag: scene.beat_tag,
          time_of_day: scene.time_of_day,
          weather: scene.weather,
          scenery_only: false,
          story_characters: storyCast,
        }
      );
      const updated = [...scenes];
      updated[idx] = {
        ...updated[idx],
        image_url: res.image_url,
        ai_provider: res.ai_provider,
      };
      set({ scenes: updated });
    } catch (err: any) {
      alert(`Scene Image Regeneration Failed: ${err.message}`);
    } finally {
      set({ regeneratingImageIndex: null });
    }
  },

  regenerateAudio: async (idx) => {
    const { scenes, voiceId, companionVoiceId, narratorVoiceId } = get();
    const scene = scenes[idx];
    if (!scene) return;

    set({ regeneratingAudioIndex: idx });
    try {
      const updated = [...scenes];
      if (scene.dialogue_lines && scene.dialogue_lines.length > 0) {
        let sumDur = 0;
        const lines = [...scene.dialogue_lines];
        for (let li = 0; li < lines.length; li++) {
          const line = lines[li];
          const vId = line.voice_id || (line.speaker === "companion" ? companionVoiceId : line.speaker === "narrator" ? narratorVoiceId : voiceId);
          const aud = await generateSceneAudio(idx * 10 + li, line.text, vId);
          lines[li] = {
            ...line,
            audio_url: aud.audio_url,
            duration_seconds: aud.duration_seconds,
            subtitle_words: aud.subtitle_words,
          };
          sumDur += aud.duration_seconds;
        }
        updated[idx].dialogue_lines = lines;
        updated[idx].audio_url = lines[0].audio_url;
        updated[idx].subtitle_words = lines[0].subtitle_words;
        updated[idx].duration_seconds = Math.max(3.0, Number(sumDur.toFixed(1)));
      } else if (scene.narration_text?.trim()) {
        const narTrim = scene.narration_text.trim().toLowerCase();
        const visRef = `${scene.visual_cue || ""} ${scene.visual_prompt || ""}`.trim().toLowerCase();
        if (!(narTrim.length > 15 && visRef.includes(narTrim))) {
          const res = await generateSceneAudio(idx, scene.narration_text, narratorVoiceId || voiceId);
          updated[idx].audio_url = res.audio_url;
          updated[idx].duration_seconds = res.duration_seconds;
          updated[idx].subtitle_words = res.subtitle_words;
        }
      }
      set({ scenes: updated });
    } catch (err: any) {
      alert(`Scene Audio Regeneration Failed: ${err.message}`);
    } finally {
      set({ regeneratingAudioIndex: null });
    }
  },

  // Render & Video Playback
  activeRenderJob: null,
  isRenderModalOpen: false,
  isExportCenterOpen: false,
  activeVideoUrl: null,
  gallery: [],

  setIsRenderModalOpen: (isRenderModalOpen) => set({ isRenderModalOpen }),
  setIsExportCenterOpen: (isExportCenterOpen) => set({ isExportCenterOpen }),

  startRenderingVideo: async () => {
    const {
      projectTitle,
      aspectRatio,
      voiceId,
      companionVoiceId,
      narratorVoiceId,
      activeCharacter,
      companionCharacter,
      storyCast,
      scenes,
      backgroundMusic,
      subtitleStyle,
      includeSubtitles,
      watermarkEnabled,
      watermarkChannelName,
      watermarkHandle,
      watermarkPosition,
    } = get();

    if (!activeCharacter) {
      alert("Please select a character first!");
      return;
    }
    if (scenes.length === 0) {
      alert("No scenes found in storyboard to render!");
      return;
    }

    set({ isRenderModalOpen: true });
    try {
      const res = await renderVideo({
        project_title: projectTitle,
        aspect_ratio: aspectRatio,
        voice_id: voiceId,
        companion_voice_id: companionVoiceId,
        narrator_voice_id: narratorVoiceId,
        character: activeCharacter,
        companion_character: companionCharacter,
        story_characters: storyCast,
        scenes,
        background_music: backgroundMusic,
        subtitle_style: subtitleStyle,
        include_subtitles: includeSubtitles,
        watermark_enabled: watermarkEnabled,
        watermark_channel_name: watermarkChannelName,
        watermark_handle: watermarkHandle,
        watermark_position: watermarkPosition,
      });

      const initialJob: RenderJobStatus = {
        job_id: res.job_id,
        status: "queued",
        progress: 5,
        current_stage: "Submitting render task to open-source pipeline...",
        created_at: new Date().toISOString(),
        scenes_count: scenes.length,
      };
      set({ activeRenderJob: initialJob });

      // Begin polling
      const pollInterval = setInterval(async () => {
        try {
          const status = await getRenderStatus(res.job_id);
          set({ activeRenderJob: status });

          if (status.status === "completed") {
            clearInterval(pollInterval);
            if (status.video_url) {
              set({ activeVideoUrl: status.video_url });
            }
            get().loadGallery();
          } else if (status.status === "failed") {
            clearInterval(pollInterval);
          }
        } catch (e) {
          console.error("Polling error:", e);
        }
      }, 1500);
    } catch (err: any) {
      alert(`Render Failed to start: ${err.message}`);
      set({ isRenderModalOpen: false });
    }
  },

  playVideoUrl: (url) => set({ activeVideoUrl: url, activeTab: "player" }),

  loadGallery: async () => {
    try {
      const list = await fetchGallery();
      set({ gallery: list });
    } catch (e) {
      console.error("Failed to load gallery:", e);
    }
  },

  deleteGalleryVideo: async (jobId: string) => {
    try {
      const { deleteGalleryJob } = await import("@/lib/api");
      await deleteGalleryJob(jobId);
      set((state) => ({
        gallery: state.gallery.filter((g) => g.job_id !== jobId),
      }));
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  },

  // Project Management Implementation
  isProjectDashboardOpen: false,
  setIsProjectDashboardOpen: (isProjectDashboardOpen) => set({ isProjectDashboardOpen }),
  currentProjectId: null,
  projectsList: [],
  loadProjectsList: async () => {
    try {
      const list = await fetchProjects();
      set({ projectsList: list });
    } catch (e) {
      console.error("Failed to load projects:", e);
    }
  },
  openProject: async (projectId: string) => {
    try {
      const proj = await getProject(projectId);
      set({
        currentProjectId: proj.project_id,
        projectTitle: proj.metadata?.title || "Untitled Project",
        storyPrompt: proj.story_prompt || "",
        storyCast: proj.character_cast || [],
        scenes: proj.scenes || [],
        aspectRatio: proj.metadata?.aspect_ratio || "16:9",
        stylePreset: proj.metadata?.style_preset || "3d_pixar",
        language: (proj.metadata?.language as any) || "en",
        isProjectDashboardOpen: false,
      });
    } catch (e: any) {
      alert(`Failed to load project: ${e.message}`);
    }
  },
  saveCurrentProject: async (title?: string) => {
    const s = get();
    const projTitle = title || s.projectTitle || "Untitled 3D Movie";
    const proj: Partial<Project> = {
      project_id: s.currentProjectId || undefined,
      metadata: {
        project_id: s.currentProjectId || "",
        title: projTitle,
        description: s.projectSummary || "",
        scenes_count: s.scenes.length,
        total_duration: s.scenes.reduce((acc, sc) => acc + (sc.duration_seconds || 3.0), 0),
        aspect_ratio: s.aspectRatio,
        style_preset: s.stylePreset,
        language: s.language,
        created_at: "",
        updated_at: "",
      },
      story_prompt: s.storyPrompt,
      character_cast: s.storyCast,
      scenes: s.scenes,
      settings: {
        hybridBackdropMode: s.hybridBackdropMode,
        exportQuality: s.exportQuality,
        cinemaFilter: s.cinemaFilter,
      },
    };
    try {
      const saved = await saveProject(proj);
      set({
        currentProjectId: saved.project_id,
        projectTitle: saved.metadata.title,
      });
      await get().loadProjectsList();
    } catch (e: any) {
      alert(`Failed to save project: ${e.message}`);
    }
  },
  createNewProject: (title?: string) => {
    set({
      currentProjectId: null,
      projectTitle: title || "New Movie Project",
      storyPrompt: "",
      projectSummary: "",
      scenes: [],
      storyCast: [],
      isProjectDashboardOpen: false,
    });
  },
  deleteSavedProject: async (projectId: string) => {
    try {
      await deleteProject(projectId);
      set((state) => ({
        projectsList: state.projectsList.filter((p) => p.project_id !== projectId),
        currentProjectId: state.currentProjectId === projectId ? null : state.currentProjectId,
      }));
    } catch (e: any) {
      alert(`Failed to delete project: ${e.message}`);
    }
  },

  // Asset Manager Implementation
  isAssetManagerOpen: false,
  setIsAssetManagerOpen: (isAssetManagerOpen) => set({ isAssetManagerOpen }),
  assetsList: [],
  loadAssetsList: async (category?: string, search?: string) => {
    try {
      const res = await fetchAssets(category, search);
      set({ assetsList: res.assets || [] });
    } catch (e) {
      console.error("Failed to load assets:", e);
    }
  },
  deleteAssetItem: async (assetId: string, force: boolean = false) => {
    try {
      const res = await deleteAsset(assetId, force);
      if (res.success) {
        set((state) => ({
          assetsList: state.assetsList.filter((a) => a.asset_id !== assetId),
        }));
      }
      return res;
    } catch (e: any) {
      return { success: false, message: e.message || "Failed to delete asset" };
    }
  },

  // AI Assistant & QA Validation Implementation (Stage 8)
  isAiAssistantOpen: false,
  setIsAiAssistantOpen: (isAiAssistantOpen) => set({ isAiAssistantOpen }),
  isValidationCenterOpen: false,
  setIsValidationCenterOpen: (isValidationCenterOpen) => set({ isValidationCenterOpen }),
  qaValidationReport: null,
  setQaValidationReport: (qaValidationReport) => set({ qaValidationReport }),

  executeAiDirective: async (prompt: string) => {
    const { scenes, characters } = get();
    const res = await executeAiDirectAction(prompt, scenes, characters);
    if (res && res.modified_scenes && res.modified_scenes.length > 0) {
      set({ scenes: res.modified_scenes });
    }
    return res;
  },

  runQaValidation: async () => {
    const { scenes, characters } = get();
    const res = await validateProjectQa(scenes, characters);
    set({ qaValidationReport: res });
    return res;
  },

  runQaRepair: async () => {
    const { scenes } = get();
    const res = await repairProjectQa(scenes);
    if (res && res.repaired_scenes) {
      set({ scenes: res.repaired_scenes });
      // Re-run validation to update report with fresh score
      const updatedReport = await validateProjectQa(res.repaired_scenes, get().characters);
      set({ qaValidationReport: updatedReport });
    }
    return res;
  },

  // Real-Time Collaboration Implementation (Phase 1)
  collaborators: [],
  sceneLocks: {},
  reviewComments: [],
  activeUserRole: "director",
  setActiveUserRole: (activeUserRole) => set({ activeUserRole }),
  collaborationStatus: "disconnected",
  collabClient: null,

  initCollaboration: (projectId?: string) => {
    const pId = projectId || get().currentProjectId || "default_studio_project";
    const existing = get().collabClient;
    if (existing) {
      existing.disconnect();
    }

    let userId = "user_guest";
    if (typeof window !== "undefined") {
      userId = localStorage.getItem("anima_collab_uid") || `user_${Math.random().toString(36).substring(2, 7)}`;
      localStorage.setItem("anima_collab_uid", userId);
    }

    const client = new CollaborationClient({
      projectId: pId,
      userId,
      userName: `Creator ${userId.substring(5, 9)}`,
      userRole: get().activeUserRole,
      onStatusChange: (status) => set({ collaborationStatus: status }),
      onRoomState: (state) => {
        const locksMap: Record<number, SceneLock> = {};
        (state.locks || []).forEach((l) => { locksMap[l.scene_index] = l; });
        set({
          collaborators: state.collaborators || [],
          sceneLocks: locksMap,
          reviewComments: state.comments || [],
        });
      },
      onUserJoined: (user) => {
        set((s) => ({
          collaborators: [...s.collaborators.filter((c) => c.user_id !== user.user_id), user],
        }));
      },
      onUserLeft: (uid, releasedIndices) => {
        set((s) => {
          const nextLocks = { ...s.sceneLocks };
          (releasedIndices || []).forEach((idx) => { delete nextLocks[idx]; });
          return {
            collaborators: s.collaborators.filter((c) => c.user_id !== uid),
            sceneLocks: nextLocks,
          };
        });
      },
      onSceneLocked: (lock) => {
        set((s) => ({
          sceneLocks: { ...s.sceneLocks, [lock.scene_index]: lock },
        }));
      },
      onSceneUnlocked: (scIdx) => {
        set((s) => {
          const nextLocks = { ...s.sceneLocks };
          delete nextLocks[scIdx];
          return { sceneLocks: nextLocks };
        });
      },
      onCommentAdded: (comment) => {
        set((s) => ({
          reviewComments: [...s.reviewComments, comment],
        }));
      },
    });

    client.connect();
    set({ collabClient: client });
  },

  claimSceneLock: (sceneIndex: number) => {
    get().collabClient?.claimLock(sceneIndex);
  },

  releaseSceneLock: (sceneIndex: number) => {
    get().collabClient?.releaseLock(sceneIndex);
  },

  addReviewComment: (comment: Partial<ReviewComment>) => {
    get().collabClient?.addComment(comment);
  },

  initStudio: async () => {
    try {
      const [health, chars, voices, gallery] = await Promise.all([
        fetchHealth().catch(() => null),
        fetchCharacters().catch(() => []),
        fetchVoices().catch(() => []),
        fetchGallery().catch(() => []),
      ]);

      const completedList = (gallery || []).filter((j) => j.status === "completed" && j.video_url);
      const latestVideo = completedList.length > 0 ? completedList[0].video_url : null;

      set({
        health,
        characters: chars,
        activeCharacter: chars[0] || null,
        companionCharacter: chars[2] || chars[1] || null,
        voices,
        gallery,
        activeVideoUrl: get().activeVideoUrl || latestVideo,
        isStudioReady: true,
      });

      // Initialize real-time multi-user collaboration presence
      get().initCollaboration();
    } catch (e) {
      console.error("Error initializing studio:", e);
      set({ isStudioReady: true });
    }
  },
}));
