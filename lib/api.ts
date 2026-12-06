import {
  Character,
  ScriptRequest,
  ScriptResponse,
  Voice,
  RenderJobStatus,
  RenderVideoRequest,
  HealthStatus,
  FrameRenderSession,
  StoryAnalysisResult,
  Scene,
  BranchChoicesResponse,
  TranslateDubResponse,
  Project,
  ProjectMetadata,
  ProjectBundle,
  AssetItem,
  AssetUploadResponse,
  AssetListResponse,
  AIDirectActionRequest,
  AIDirectActionResponse,
  QAValidateRequest,
  QAValidateResponse,
  QARepairResponse,
  QAIssue,
  WorkerPod,
  RenderFarmJob,
  DispatchRenderFarmRequest,
  CloudStorageConfig,
  StorageTestResponse,
  ProjectSyncResponse,
  ContinuityReport,
  ProductionPipelineRun,
  OrchestrateProductionRequest,
  VideoCodecProfile,
  VideoStreamVerification,
  ProjectSnapshot,
  AuditLogEntry,
  AnalyticsMetricSummary,
  SubtitleExportResponse,
} from "@/types/studio";

export function getApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").trim();
  return raw.replace(/\/+$/, "");
}

export function getWsBaseUrl(): string {
  const base = getApiBaseUrl();
  if (base.startsWith("https://")) {
    return `wss://${base.slice("https://".length)}`;
  }
  if (base.startsWith("http://")) {
    return `ws://${base.slice("http://".length)}`;
  }
  return `ws://${base}`;
}

const API_BASE = getApiBaseUrl();

export function getAssetUrl(path?: string): string {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${API_BASE}/${cleanPath}`;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error("Health check failed");
  return res.json();
}

export async function fetchCharacters(): Promise<Character[]> {
  const res = await fetch(`${API_BASE}/api/characters`);
  if (!res.ok) throw new Error("Failed to load characters");
  return res.json();
}

export async function saveCharacter(character: Partial<Character>): Promise<Character> {
  const isUpdate = character.id && character.id !== "new";
  const url = isUpdate ? `${API_BASE}/api/characters/${character.id}` : `${API_BASE}/api/characters`;
  const method = isUpdate ? "PUT" : "POST";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(character),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(typeof errorData.detail === "string" ? errorData.detail : "Failed to save character");
  }
  return res.json();
}

export async function updateCharacter(charId: string, character: Partial<Character>): Promise<Character> {
  const res = await fetch(`${API_BASE}/api/characters/${charId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(character),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(typeof errorData.detail === "string" ? errorData.detail : "Failed to update character");
  }
  return res.json();
}

export async function deleteCharacter(charId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/characters/${charId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete character");
}

export async function fetchVoices(): Promise<Voice[]> {
  const res = await fetch(`${API_BASE}/api/voices`);
  if (!res.ok) throw new Error("Failed to load voices");
  return res.json();
}

export async function generateScript(request: ScriptRequest): Promise<ScriptResponse> {
  const res = await fetch(`${API_BASE}/api/generate-script`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Script generation failed");
  }
  return res.json();
}

export async function analyzeFullStory(request: ScriptRequest): Promise<StoryAnalysisResult> {
  const res = await fetch(`${API_BASE}/api/story/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Full story analysis failed");
  }
  return res.json();
}

export async function saveGeminiApiKey(
  geminiApiKey: string
): Promise<{ has_gemini_key: boolean; gemini_model: string }> {
  const res = await fetch(`${API_BASE}/api/settings/ai-keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gemini_api_key: geminiApiKey }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to save Gemini API Key");
  }
  return res.json();
}

export async function generateSceneImage(
  sceneIndex: number,
  visualPrompt: string,
  characterAnchor?: string,
  aspectRatio: "16:9" | "9:16" = "16:9",
  stylePreset: string = "3d_pixar",
  seed?: number,
  character?: Character | null,
  action: string = "walk",
  environment: string = "sunny_park",
  companionCharacter?: Character | null,
  extra?: {
    visual_cue?: string;
    beat_tag?: string;
    time_of_day?: string;
    weather?: string;
    scenery_only?: boolean;
    story_characters?: Character[];
    scene_characters?: Character[];
  }
): Promise<{ scene_index: number; image_url: string; seed: number; prompt_used: string; ai_provider?: string }> {
  const res = await fetch(`${API_BASE}/api/generate-scene-image`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scene_index: sceneIndex,
      visual_prompt: visualPrompt,
      character_anchor: characterAnchor,
      character: character || undefined,
      companion_character: companionCharacter || undefined,
      story_characters: extra?.story_characters,
      scene_characters: extra?.scene_characters,
      action,
      environment,
      visual_cue: extra?.visual_cue,
      beat_tag: extra?.beat_tag,
      time_of_day: extra?.time_of_day,
      weather: extra?.weather,
      scenery_only: extra?.scenery_only ?? false,
      aspect_ratio: aspectRatio,
      style_preset: stylePreset,
      seed,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Image generation failed");
  }
  return res.json();
}

export async function generateSceneAudio(
  sceneIndex: number,
  text: string,
  voiceId: string = "en-US-GuyNeural"
): Promise<{ scene_index: number; audio_url: string; duration_seconds: number; subtitle_words: any[] }> {
  const res = await fetch(`${API_BASE}/api/generate-scene-audio`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scene_index: sceneIndex,
      text,
      voice_id: voiceId,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Audio generation failed");
  }
  return res.json();
}

export async function renderVideo(request: RenderVideoRequest): Promise<{ job_id: string; status: string; message: string }> {
  const res = await fetch(`${API_BASE}/api/render-video`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Render job dispatch failed");
  }
  return res.json();
}

export async function render3DMovie(
  videoBase64: string,
  renderConfig: RenderVideoRequest
): Promise<RenderJobStatus> {
  const res = await fetch(`${API_BASE}/api/render-3d-movie`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      video_base64: videoBase64,
      render_config: renderConfig,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "3D Movie mastering failed");
  }
  return res.json();
}

export async function startFrameRender(
  renderConfig: RenderVideoRequest,
  fps: number = 24,
  introSeconds: number = 2.4,
  outroSeconds: number = 2.8,
  exportProfile?: VideoCodecProfile
): Promise<FrameRenderSession> {
  const res = await fetch(`${API_BASE}/api/render-frames/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      render_config: renderConfig,
      fps,
      intro_seconds: introSeconds,
      outro_seconds: outroSeconds,
      export_profile: exportProfile,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to initialize HD frame render");
  }
  return res.json();
}

export async function uploadFrameChunk(
  jobId: string,
  startIndex: number,
  frames: string[]
): Promise<{ job_id: string; saved_total: number }> {
  const res = await fetch(`${API_BASE}/api/render-frames/chunk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_id: jobId,
      start_index: startIndex,
      frames,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to upload rendered frame chunk");
  }
  return res.json();
}

export async function finishFrameRender(
  jobId: string,
  backgroundMusic?: string,
  exportProfile?: VideoCodecProfile,
  audioChannelGains?: Record<string, number>
): Promise<RenderJobStatus> {
  const res = await fetch(`${API_BASE}/api/render-frames/finish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_id: jobId,
      background_music: backgroundMusic,
      export_profile: exportProfile,
      audio_channel_gains: audioChannelGains,
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to assemble HD video");
  }
  return res.json();
}

export async function getRenderStatus(jobId: string): Promise<RenderJobStatus> {
  const res = await fetch(`${API_BASE}/api/render-status/${jobId}`);
  if (!res.ok) throw new Error("Failed to poll render status");
  return res.json();
}

export async function fetchGallery(): Promise<RenderJobStatus[]> {
  const res = await fetch(`${API_BASE}/api/gallery`);
  if (!res.ok) throw new Error("Failed to load gallery");
  return res.json();
}

export async function deleteGalleryJob(jobId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/gallery/${jobId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete video from gallery");
  const data = await res.json();
  return Boolean(data.success);
}

/**
 * Returns the direct server attachment download endpoint URL for a given video path or job ID.
 */
export function getDownloadUrl(videoUrlOrJobId: string, customFilename?: string): string {
  if (!videoUrlOrJobId) return "";
  const isJob = videoUrlOrJobId.startsWith("render_");
  const params = new URLSearchParams();
  if (isJob) {
    params.set("job_id", videoUrlOrJobId);
  } else {
    params.set("url", videoUrlOrJobId);
  }
  if (customFilename) {
    params.set("filename", customFilename);
  }
  return `${API_BASE}/api/download/video?${params.toString()}`;
}

/**
 * Downloads the exact requested video file cleanly and reliably.
 * Fetches the video stream as a Blob and triggers a same-origin download with the unique target filename.
 * Falls back to the backend attachment stream endpoint if Blob creation is blocked.
 */
export async function downloadVideoFile(url: string, filename: string): Promise<void> {
  if (!url) return;
  const fullUrl = getAssetUrl(url);
  const cleanName = filename.endsWith(".mp4") ? filename : `${filename}.mp4`;

  try {
    const res = await fetch(fullUrl, { mode: "cors" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = cleanName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  } catch (err) {
    console.warn("Direct blob download failed, redirecting to server attachment endpoint:", err);
    const dlEndpoint = getDownloadUrl(url, cleanName);
    const a = document.createElement("a");
    a.href = dlEndpoint;
    a.download = cleanName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}


import type { ProviderSettings, SaveSettingsPayload, TestProviderResult } from "@/types/studio";

export async function fetchProviderSettings(): Promise<ProviderSettings> {
  const res = await fetch(`${API_BASE}/api/settings/providers`);
  if (!res.ok) throw new Error("Failed to fetch provider settings");
  return res.json();
}

export async function saveProviderSettings(payload: SaveSettingsPayload): Promise<{ status: string; message: string; settings: any }> {
  const res = await fetch(`${API_BASE}/api/settings/providers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to save settings");
  }
  return res.json();
}

export async function testProviderConnection(provider: string, credentials?: { api_key?: string; account_id?: string; api_token?: string }): Promise<TestProviderResult> {
  const res = await fetch(`${API_BASE}/api/settings/test-provider`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider,
      ...(credentials || {})
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Connection test failed");
  }
  return res.json();
}

export async function fetchBranchChoices(payload: {
  story_summary: string;
  last_scene_text: string;
  language?: string;
  gemini_api_key?: string;
}): Promise<BranchChoicesResponse> {
  const res = await fetch(`${API_BASE}/api/story/branch-choices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate branching choices");
  }
  return res.json();
}

export async function translateAndDubStory(payload: {
  scenes: Scene[];
  characters?: Character[];
  target_language: string;
  gemini_api_key?: string;
}): Promise<TranslateDubResponse> {
  const res = await fetch(`${API_BASE}/api/story/translate-dub`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to translate and dub story");
  }
  return res.json();
}

// =========================================================================
// PROJECT MANAGEMENT API CLIENT
// =========================================================================

export async function fetchProjects(): Promise<ProjectMetadata[]> {
  const res = await fetch(`${API_BASE}/api/projects`);
  if (!res.ok) throw new Error("Failed to load projects list");
  return res.json();
}

export async function getProject(projectId: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}`);
  if (!res.ok) throw new Error(`Failed to load project '${projectId}'`);
  return res.json();
}

export async function saveProject(project: Partial<Project>): Promise<Project> {
  const isUpdate = Boolean(project.project_id);
  const url = isUpdate ? `${API_BASE}/api/projects/${project.project_id}` : `${API_BASE}/api/projects`;
  const method = isUpdate ? "PUT" : "POST";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to save project");
  }
  return res.json();
}

export async function deleteProject(projectId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Failed to delete project '${projectId}'`);
  const data = await res.json();
  return Boolean(data.success);
}

export async function exportProjectBundle(projectId: string): Promise<ProjectBundle> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/export`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(`Failed to export project '${projectId}'`);
  return res.json();
}

export async function importProjectBundle(bundle: any): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bundle),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to import project bundle");
  }
  return res.json();
}

// =========================================================================
// CENTRALIZED ASSET MANAGER API CLIENT
// =========================================================================

export async function fetchAssets(category?: string, search?: string): Promise<AssetListResponse> {
  const params = new URLSearchParams();
  if (category && category !== "all") params.set("category", category);
  if (search) params.set("search", search);

  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/assets${query}`);
  if (!res.ok) throw new Error("Failed to fetch assets catalog");
  return res.json();
}

export async function uploadAsset(
  file: File,
  category: string = "character",
  name?: string,
  tags?: string
): Promise<AssetUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("category", category);
  if (name) formData.append("name", name);
  if (tags) formData.append("tags", tags);

  const res = await fetch(`${API_BASE}/api/assets/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Asset upload request failed");
  }
  return res.json();
}

export async function deleteAsset(
  assetId: string,
  force: boolean = false
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/assets/${assetId}?force=${force}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to delete asset");
  }
  return res.json();
}

export async function fetchAssetDependencies(assetId: string): Promise<{
  asset_id: string;
  name: string;
  dependencies: string[];
  is_safe_to_delete: boolean;
}> {
  const res = await fetch(`${API_BASE}/api/assets/${assetId}/dependencies`);
  if (!res.ok) throw new Error("Failed to inspect asset dependencies");
  return res.json();
}

// =========================================================================
// AI PRODUCTION ASSISTANT & QA VALIDATION API CLIENT (STAGE 8)
// =========================================================================

export async function executeAiDirectAction(
  prompt: string,
  scenes: Scene[],
  characters?: Character[]
): Promise<AIDirectActionResponse> {
  const res = await fetch(`${API_BASE}/api/ai/direct-action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      scenes,
      characters,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "AI Direct Action execution failed");
  }
  return res.json();
}

export async function validateProjectQa(
  scenes: Scene[],
  characters?: Character[]
): Promise<QAValidateResponse> {
  const res = await fetch(`${API_BASE}/api/qa/validate-project`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenes,
      characters,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "QA project validation failed");
  }
  return res.json();
}

export async function repairProjectQa(
  scenes: Scene[]
): Promise<QARepairResponse> {
  const res = await fetch(`${API_BASE}/api/qa/repair-project`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(scenes),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "QA project auto-repair failed");
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// PHASE 4: DISTRIBUTED CLOUD RENDER FARM & CLOUD STORAGE CLIENT
// ---------------------------------------------------------------------------

export async function fetchRenderFarmWorkers(): Promise<WorkerPod[]> {
  const res = await fetch(`${API_BASE}/api/render-farm/workers`);
  if (!res.ok) throw new Error("Failed to fetch render farm workers");
  return res.json();
}

export async function fetchRenderFarmQueue(): Promise<RenderFarmJob[]> {
  const res = await fetch(`${API_BASE}/api/render-farm/queue`);
  if (!res.ok) throw new Error("Failed to fetch render farm queue");
  return res.json();
}

export async function dispatchRenderFarmJob(
  payload: DispatchRenderFarmRequest
): Promise<RenderFarmJob> {
  const res = await fetch(`${API_BASE}/api/render-farm/dispatch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to dispatch render farm job");
  }
  return res.json();
}

export async function cancelRenderFarmJob(jobId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/render-farm/cancel/${jobId}`, {
    method: "POST",
  });
  return res.ok;
}

export async function fetchRenderFarmStats(): Promise<Record<string, any>> {
  const res = await fetch(`${API_BASE}/api/render-farm/stats`);
  if (!res.ok) throw new Error("Failed to fetch cluster stats");
  return res.json();
}

export async function fetchStorageConfig(): Promise<CloudStorageConfig> {
  const res = await fetch(`${API_BASE}/api/storage/config`);
  if (!res.ok) throw new Error("Failed to fetch storage config");
  return res.json();
}

export async function updateStorageConfig(
  cfg: CloudStorageConfig
): Promise<CloudStorageConfig> {
  const res = await fetch(`${API_BASE}/api/storage/config`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cfg),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to update storage config");
  }
  return res.json();
}

export async function testStorageConnection(
  req: Partial<CloudStorageConfig>
): Promise<StorageTestResponse> {
  const res = await fetch(`${API_BASE}/api/storage/test-connection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to test storage connection");
  }
  return res.json();
}

export async function syncProjectToCloud(
  projectId: string,
  includeRenders: boolean = true,
  includeAudio: boolean = true
): Promise<ProjectSyncResponse> {
  const res = await fetch(`${API_BASE}/api/storage/sync-project`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      project_id: projectId,
      include_renders: includeRenders,
      include_audio: includeAudio,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to sync project to cloud");
  }
  return res.json();
}

export async function validateProjectContinuity(
  scenes: Scene[],
  characters: Character[] = []
): Promise<ContinuityReport> {
  const res = await fetch(`${API_BASE}/api/qa/continuity`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenes, characters }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to validate project continuity");
  }
  return res.json();
}

export async function startProductionPipeline(
  req: OrchestrateProductionRequest
): Promise<ProductionPipelineRun> {
  const res = await fetch(`${API_BASE}/api/production/orchestrate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to start production pipeline");
  }
  return res.json();
}

export async function fetchPipelineStatus(
  pipelineId: string
): Promise<ProductionPipelineRun> {
  const res = await fetch(`${API_BASE}/api/production/status/${pipelineId}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to fetch pipeline status");
  }
  return res.json();
}

export async function retryPipelineStage(
  pipelineId: string,
  stageId: string
): Promise<ProductionPipelineRun> {
  const res = await fetch(`${API_BASE}/api/production/retry/${pipelineId}/${stageId}`, {
    method: "POST",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to retry pipeline stage");
  }
  return res.json();
}

export async function fetchPipelineHistory(): Promise<ProductionPipelineRun[]> {
  const res = await fetch(`${API_BASE}/api/production/history`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to fetch pipeline history");
  }
  return res.json();
}

// =========================================================================
// MODULE 32: VIDEO EXPORT & CODEC VALIDATION API CLIENT
// =========================================================================

export async function verifyVideoStream(videoPath: string): Promise<VideoStreamVerification> {
  const res = await fetch(`${API_BASE}/api/video/verify-stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_path: videoPath }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to verify video stream");
  }
  return res.json();
}

export async function fetchExportProfileArgs(profile: VideoCodecProfile): Promise<{ ffmpeg_args: string[]; container: string; codec: string }> {
  const res = await fetch(`${API_BASE}/api/video/export-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate export parameters");
  }
  return res.json();
}

// =========================================================================
// MODULE 35 & 38: PROJECT SNAPSHOTS & AUDIT LOGS API CLIENT
// =========================================================================

export async function createProjectSnapshot(projectId: string, tag: string, description: string = ""): Promise<ProjectSnapshot> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/snapshots`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tag, description }),
  });
  if (!res.ok) throw new Error("Failed to create project snapshot");
  return res.json();
}

export async function fetchProjectSnapshots(projectId: string): Promise<ProjectSnapshot[]> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/snapshots`);
  if (!res.ok) return [];
  return res.json();
}

export async function restoreProjectSnapshot(projectId: string, snapshotId: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/snapshots/${snapshotId}/restore`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to restore project snapshot");
  return res.json();
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const res = await fetch(`${API_BASE}/api/security/audit-logs`);
  if (!res.ok) return [];
  return res.json();
}

// =========================================================================
// MODULE 42: PRODUCTION ANALYTICS & COST ENGINE API CLIENT
// =========================================================================

export async function fetchProjectAnalytics(
  projectId: string,
  budgetLimit: number = 50.0
): Promise<AnalyticsMetricSummary> {
  const res = await fetch(
    `${API_BASE}/api/analytics/${projectId}?budget_limit=${budgetLimit}`
  );
  if (!res.ok) {
    throw new Error("Failed to fetch project analytics");
  }
  return res.json();
}

export async function recordProjectUsage(
  projectId: string,
  usage: {
    render_seconds?: number;
    is_gpu?: boolean;
    tokens_used?: number;
    scene_index?: number;
  }
): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/analytics/${projectId}/record-usage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(usage),
  });
  if (!res.ok) throw new Error("Failed to record usage");
  return res.json();
}

// =========================================================================
// MODULE 41: SUBTITLE & CLOSED CAPTION EXPORT API CLIENT
// =========================================================================

export async function exportProjectSubtitles(
  projectId: string,
  format: "srt" | "vtt" = "srt",
  language: string = "en"
): Promise<SubtitleExportResponse> {
  const res = await fetch(
    `${API_BASE}/api/projects/${projectId}/subtitles/export?format=${format}&language=${language}`
  );
  if (!res.ok) throw new Error("Failed to export subtitles");
  return res.json();
}



