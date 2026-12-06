export type CameraMovementType =
  | "zoom_in"
  | "zoom_out"
  | "pan_left"
  | "pan_right"
  | "push_in"
  | "static"
  | "orbit"
  | "crane_down"
  | "crane_up"
  | "pan_tilt"
  | "dolly_follow"
  | "dolly_zoom";
export type RenderStyleMode = "pixar_cinema" | "comic_ink";
export type AspectRatioType = "16:9" | "9:16";
export type StylePresetType = "3d_pixar" | "disney_classic" | "cyber_sci_fi" | "fantasy_magic" | "whimsical_clay";
export type CharacterActionType =
  | "walk"
  | "run"
  | "jump"
  | "wave"
  | "explore"
  | "celebrate"
  | "fly"
  | "talk"
  | "sleep_bed"
  | "sit_bench"
  | "play_slide"
  | "balcony_gaze"
  | "hold_lantern"
  | "bridge_cross"
  | "touch_flower"
  | "open_box"
  | "hold_hands"
  | "ride_horse"
  | "wake_up"
  | "stretch_paws"
  | "push_branch"
  | "cautious_approach"
  | "perch"
  | "idle";
export type EnvironmentType =
  | "sunny_park"
  | "sky_islands"
  | "enchanted_forest"
  | "cyber_space"
  | "magical_castle"
  | "underwater_kingdom"
  | "snowy_wonderland"
  | "castle_balcony"
  | "bedroom_cozy"
  | "playground_park"
  | "temple_bridge"
  | "lantern_festival"
  | "royal_garden"
  | "peaceful_village"
  | "ancient_forest"
  | "foggy_canyon_bridge"
  | "floating_castle"
  | "crystal_cave"
  | "mountain_vista"
  | "rapunzel_stone_tower"
  | "ancient_castle"
  | "dark_forest"
  | "desert_dunes"
  | "deep_ocean"
  | "alien_planet"
  | "medieval_castle"
  | "volcanic_cavern"
  | "volcano_island"
  | "prehistoric_island"
  | "magical_waterfall"
  | "flower_meadow"
  | "sunset_hill"
  | "forest_fork_path"
  | "forest_fallen_log"
  | "cozy_wooden_cabin";
export type InteractionModeType =
  | "solo"
  | "walk_and_talk"
  | "face_to_face"
  | "chase_play"
  | "celebrate_together"
  | "magic_rescue"
  | "explore_duo"
  | "sleep_bed"
  | "sit_bench"
  | "play_slide"
  | "balcony_gaze"
  | "hold_lantern"
  | "bridge_cross"
  | "touch_flower"
  | "hold_hands";
export type ScenarioModeType = "auto" | InteractionModeType;
export type TimeOfDayType = "morning" | "sunset" | "night";
export type WeatherType = "clear" | "sparkles" | "snow" | "bubbles" | "confetti" | "lanterns" | "butterflies" | "rain" | "fireflies";
export type CameraShotType = "auto" | "wide" | "medium" | "closeup" | "over_shoulder" | "low_angle";
export type JobStatusType = "queued" | "processing" | "completed" | "failed";

export interface Character {
  id: string;
  name: string;
  archetype: string;
  gender?: string;
  body_type?: string;
  skin_tone?: string;
  face_shape?: string;
  eye_style?: string;
  hair_style: string;
  hair_color: string;
  eye_color: string;
  outfit_style?: string;
  outfit_description: string;
  primary_color: string;
  secondary_color: string;
  accessory_type?: string;
  signature_accessory: string;
  facial_detail?: string;
  expression?: string;
  voice_id?: string;
  distinctive_features: string;
  anchor_prompt: string;
  species?: string;
  character_type?: "animal" | "human" | "creature" | "robot";
  is_brand?: boolean;
  category?: string;
  preview_image_url?: string;
  preview_image_data?: string;
  model_3d_url?: string;
  custom_model_data?: string;
  custom_model_filename?: string;
  is_custom_model?: boolean;
  created_at?: string;
}

export interface SubtitleWord {
  word: string;
  start: number;
  end: number;
  score?: number;
}

export interface DialogueLine {
  dialogue_id?: string;
  speaker: string;
  speaker_id?: string;
  speaker_name?: string;
  character_id?: string;
  lip_sync_target_id?: string | null;
  text: string;
  voice_id: string;
  emotion: string;
  audio_url?: string;
  duration_seconds: number;
  subtitle_words?: SubtitleWord[];
}

export interface MicroAction {
  action_id: string;
  actor_id: string;
  actor_name?: string;
  action_type: "locomotion" | "prop_manipulation" | "climbing" | "interaction" | "posture" | "ride";
  action_name: string;
  description: string;
  start_time: number;
  duration: number;
  target_object_id?: string;
  target_position?: [number, number, number];
  target_rotation?: [number, number, number];
  attachment_socket?: "right_hand" | "left_hand" | "back" | "head" | "saddle" | "ground" | "none";
  trajectory_type?: "linear" | "ballistic" | "spline_climb" | "ik_reach" | "static";
  emotion: "happy" | "excited" | "curious" | "brave" | "surprised" | "fear" | "angry" | "sad" | "neutral";
}

export interface CameraChoreography {
  shot_type:
    | "establishing_wide"
    | "medium_tracking"
    | "close_up"
    | "extreme_close_up"
    | "low_angle"
    | "high_angle"
    | "crane_vertical"
    | "orbit_hero"
    | "over_shoulder"
    | "follow_dolly";
  movement: "static" | "pan_tilt" | "dolly_follow" | "crane_up" | "crane_down" | "orbit" | "dolly_zoom";
  target_actor_id?: string;
  start_pos: [number, number, number];
  end_pos: [number, number, number];
  look_at_pos: [number, number, number];
  fov: number;
  focal_length_mm?: number;
  aperture?: string;
  focus_distance?: number;
  auto_focus_target?: "speaker" | "center" | "manual";
  dutch_tilt_deg?: number;
  handheld_shake?: boolean;
  camera_tracks?: CameraChoreography[];
}

export interface ActionPhase {
  phase_id: string;
  actor_id: string;
  action: string;
  start_progress: number;
  end_progress: number;
  description?: string;
}

export interface StagePlacement {
  character_id: string;
  position: [number, number, number];
  rotation_y?: number;
  action?: string;
  emotion?: string;
  holding_prop?: string;
  facing_target_id?: string;
}

export interface CharacterRelationship {
  source_id: string;
  target_id: string;
  relationship_type: string;
  description: string;
}

export interface StoryAnalysisResult {
  title: string;
  theme: string;
  genre: string;
  summary: string;
  characters: Character[];
  relationships: CharacterRelationship[];
  scenes: Scene[];
  target_duration: number;
  ending_text?: string;
  validation_report?: Record<string, any>;
}

export interface Scene {
  scene_index: number;
  narration_text: string;
  visual_prompt: string;
  camera_movement: CameraMovementType;
  character_id?: string;
  companion_character_id?: string | null;
  action?: CharacterActionType | string;
  companion_action?: CharacterActionType | string;
  interaction?: InteractionModeType | string;
  environment?: EnvironmentType | string;
  time_of_day?: TimeOfDayType | string;
  weather?: WeatherType | string;
  scene_prop?: string;
  beat_tag?: string;
  visual_cue?: string;
  character_emotion?: string;
  camera_shot?: CameraShotType | string;
  dialogue_lines?: DialogueLine[];
  duration_seconds: number;
  image_url?: string;
  ai_provider?: string;
  audio_url?: string;
  subtitle_words?: SubtitleWord[];
  micro_actions?: MicroAction[];
  camera_choreography?: CameraChoreography;
  active_characters?: string[];
  target_objects?: string[];
  stage_placements?: StagePlacement[];
  action_phases?: ActionPhase[];
  active_speaker_id?: string;
  is_locked?: boolean;
  shots?: Shot[];
  terrain_config?: TerrainConfig;
  spline_waypoints?: [number, number, number][];
}

export interface Shot {
  shot_id: string;
  shot_number: number;
  duration_seconds: number;
  camera_shot: CameraShotType | string;
  camera_choreography?: CameraChoreography;
  description: string;
  active_characters: string[];
  dialogue_line_ids: string[];
  micro_actions: MicroAction[];
}

export interface Sequence {
  sequence_id: string;
  sequence_number: number;
  title: string;
  description?: string;
  scene_indices: number[];
}

export interface ProjectMetadata {
  project_id: string;
  title: string;
  description?: string;
  scenes_count: number;
  total_duration: number;
  aspect_ratio: AspectRatioType;
  style_preset: StylePresetType;
  language: "en" | "ur";
  thumbnail_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  project_id: string;
  metadata: ProjectMetadata;
  story_prompt: string;
  character_cast: Character[];
  characters?: Character[];
  scenes: Scene[];
  sequences?: Sequence[];
  settings?: Record<string, any>;
}

export type AssetCategoryType = "character" | "prop" | "environment" | "audio" | "texture";

export interface AssetItem {
  asset_id: string;
  name: string;
  category: AssetCategoryType;
  file_path: string;
  file_size: number;
  format: string;
  tags: string[];
  thumbnail_url?: string;
  dependencies: string[];
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface AssetUploadResponse {
  success: boolean;
  asset?: AssetItem;
  message: string;
}

export interface AssetListResponse {
  assets: AssetItem[];
  total: number;
}

export interface ProjectBundle {
  version: string;
  project: Project;
  exported_at: string;
  client_version?: string;
}

export interface ThreeWayWheel {
  x: number;
  y: number;
  offset: number;
}

export interface ThreeWayColorWheels {
  lift: ThreeWayWheel; // Shadows
  gamma: ThreeWayWheel; // Midtones
  gain: ThreeWayWheel; // Highlights
}

export interface ColorGradingSettings {
  exposure: number;
  contrast: number;
  brightness: number;
  saturation: number;
  temperature: number;
  tint: number;
  bloomStrength: number;
  vignetteIntensity: number;
  threeWay?: ThreeWayColorWheels;
  colorSpace?: "sRGB" | "ACEScg" | "Rec709" | "DCI-P3";
  toneMapping?: "ACESFilmic" | "Cineon" | "Reinhard" | "AgX" | "Linear";
  lutName?: string;
  lutData?: string;
}

export type SubMeshMaterialCategory = "global" | "stage" | "skin" | "outfit" | "hair" | "hair_cape" | "props";

export interface PBRMaterialSettings {
  roughness: number;
  metalness: number;
  clearcoat: number;
  emissiveColor: string;
  emissiveIntensity: number;
  wireframe: boolean;
  category?: SubMeshMaterialCategory;
}

export type CurveEasingType = "linear" | "ease_in" | "ease_out" | "ease_in_out" | "custom";

export interface KeyframePoint {
  id: string;
  time: number;
  value: number;
  easing: CurveEasingType;
  handleIn?: { x: number; y: number };
  handleOut?: { x: number; y: number };
}

export interface KeyframeChannel {
  id: string;
  name: string;
  color: string;
  minValue: number;
  maxValue: number;
  unit?: string;
  keyframes: KeyframePoint[];
}

export interface VFXAtmosphereSettings {
  activeWeather: string;
  godRaysEnabled: boolean;
  godRaysIntensity: number;
  fogDensity: number;
  fogColor: string;
}

export interface AIDirectActionRequest {
  prompt: string;
  scenes: Scene[];
  characters?: Character[];
  gemini_api_key?: string;
}

export interface AIDirectActionResponse {
  summary: string;
  modified_scenes: Scene[];
  changes_applied: string[];
  confidence: number;
}

export interface QAIssue {
  id: string;
  severity: "high" | "medium" | "info";
  category: "story" | "spatial" | "audio" | "camera";
  message: string;
  scene_index?: number;
  auto_fixable: boolean;
}

export interface QAValidateRequest {
  scenes: Scene[];
  characters?: Character[];
}

export interface QAValidateResponse {
  overall_score: number;
  passed: boolean;
  issues: QAIssue[];
  category_scores: Record<string, number>;
}

export interface QARepairResponse {
  repaired_scenes: Scene[];
  repairs_applied: string[];
  new_score: number;
}

export type CollaboratorRole = "director" | "animator" | "audio" | "viewer";

export interface Collaborator {
  user_id: string;
  name: string;
  avatar_color: string;
  role: CollaboratorRole;
  is_idle: boolean;
  connected_at: string;
  last_active: string;
}

export interface SceneLock {
  scene_index: number;
  user_id: string;
  user_name: string;
  avatar_color: string;
  role?: string;
  locked_at: string;
  expires_at: string;
}

export interface ReviewComment {
  comment_id: string;
  id?: string;
  scene_index?: number;
  user_id: string;
  user_name: string;
  role: string;
  text: string;
  approval_status?: "draft" | "in_review" | "approved";
  created_at: string | number;
}

export interface CollaborationMessage {
  type: string;
  payload: Record<string, any>;
  sender_id?: string;
  timestamp: string;
}

export interface CollaborationRoomState {
  project_id: string;
  collaborators: Collaborator[];
  locks: SceneLock[];
  comments: ReviewComment[];
}

export interface FrameTimelineLine {
  dialogue_id?: string;
  line_index: number;
  speaker: string;
  speaker_id?: string;
  speaker_name?: string;
  character_id?: string;
  lip_sync_target_id?: string | null;
  text: string;
  audio_url?: string;
  subtitle_words: SubtitleWord[];
  start_frame: number;
  frames: number;
}

export interface FrameTimelineScene {
  scene_index: number;
  start_frame: number;
  total_frames: number;
  duration_seconds: number;
  lines: FrameTimelineLine[];
}

export interface FrameRenderSession {
  job_id: string;
  fps: number;
  intro_frames: number;
  outro_frames: number;
  total_frames: number;
  scenes_timeline: FrameTimelineScene[];
}

export type ScriptModeType = "ai_story" | "custom_script";

export interface ScriptRequest {
  story_prompt: string;
  character_id?: string;
  character?: Character;
  companion_character_id?: string;
  companion_character?: Character;
  story_characters?: Character[];
  target_duration: number;
  aspect_ratio: AspectRatioType;
  voice_id: string;
  companion_voice_id?: string;
  narrator_voice_id?: string;
  style_preset: StylePresetType;
  scenario_mode?: string;
  language?: "en" | "ur";
  script_mode?: ScriptModeType;
  auto_cast_from_script?: boolean;
}

export interface ScriptResponse {
  title: string;
  summary: string;
  character: Character;
  companion_character?: Character | null;
  story_characters?: Character[];
  stage_placements_enabled?: boolean;
  scenes: Scene[];
  ending_text?: string;
  target_duration: number;
  aspect_ratio: AspectRatioType;
  voice_id: string;
  style_preset: StylePresetType;
}

export interface Voice {
  id: string;
  name: string;
  gender: string;
  locale: string;
  description: string;
  default_pitch: string;
  default_rate: string;
}

export interface RenderJobStatus {
  job_id: string;
  status: JobStatusType;
  progress: number;
  current_stage: string;
  video_url?: string;
  thumbnail_url?: string;
  error_message?: string;
  created_at: string;
  duration_seconds?: number;
  scenes_count?: number;
}

export interface RenderVideoRequest {
  project_title: string;
  aspect_ratio: AspectRatioType;
  voice_id: string;
  companion_voice_id?: string;
  narrator_voice_id?: string;
  character: Character;
  companion_character?: Character | null;
  story_characters?: Character[];
  stage_placements_enabled?: boolean;
  scenes: Scene[];
  background_music: string;
  subtitle_style: string;
  include_subtitles: boolean;
  ending_text?: string;
  watermark_enabled?: boolean;
  watermark_channel_name?: string;
  watermark_handle?: string;
  watermark_position?: "top_right" | "top_left";
}

export interface HealthStatus {
  status: string;
  service: string;
  has_hf_token: boolean;
  has_gemini_key?: boolean;
  gemini_model?: string;
  hf_models: {
    llm: string;
    image: string;
  };
  system_tools: {
    ffmpeg: boolean;
    ffprobe: boolean;
  };
  voices_count: number;
  archetypes_count: number;
}

export interface ProviderSettings {
  preferred_provider: string;
  pollinations: {
    is_free: boolean;
    model: string;
    has_api_key: boolean;
    masked_key: string;
  };
  cloudflare: {
    has_credentials: boolean;
    account_id_masked: string;
    token_masked: string;
    free_tier: string;
    model: string;
  };
  gemini: {
    has_key: boolean;
    masked_key: string;
    free_tier: string;
    model: string;
  };
  leonardo: {
    has_key: boolean;
    masked_key: string;
    model: string;
  };
  huggingface: {
    has_token: boolean;
    masked_token: string;
  };
  video_fps: number;
  video_quality: string;
  watermark_enabled?: boolean;
  watermark_channel_name?: string;
  watermark_handle?: string;
  watermark_position?: "top_right" | "top_left";
}

export interface SaveSettingsPayload {
  preferred_provider?: string;
  gemini_api_key?: string;
  cloudflare_account_id?: string;
  cloudflare_api_token?: string;
  leonardo_api_key?: string;
  pollinations_api_key?: string;
  hf_token?: string;
  video_fps?: number;
  video_quality?: string;
  watermark_enabled?: boolean;
  watermark_channel_name?: string;
  watermark_handle?: string;
  watermark_position?: "top_right" | "top_left";
}

export interface TestProviderResult {
  provider: string;
  success: boolean;
  latency_ms: number;
  message: string;
}

export interface BranchChoice {
  id: string;
  title: string;
  description: string;
  action?: string;
  environment?: string;
}

export interface BranchChoicesResponse {
  choices: BranchChoice[];
}

export interface TranslateDubResponse {
  scenes: Scene[];
  target_language: string;
}

// ---------------------------------------------------------------------------
// PHASE 4: DISTRIBUTED CLOUD RENDER FARM & CLOUD STORAGE TYPES
// ---------------------------------------------------------------------------

export type WorkerPodStatus = "idle" | "busy" | "offline";
export type JobPriority = "high" | "normal" | "batch";
export type FarmJobStatus = "queued" | "rendering" | "completed" | "failed" | "cancelled";
export type StorageProvider = "s3" | "cloudflare_r2" | "minio" | "local";

export interface WorkerPod {
  id: string;
  name: string;
  region: string;
  status: WorkerPodStatus;
  gpu_device: string;
  cpu_usage_pct: number;
  memory_usage_mb: number;
  active_job_id?: string | null;
  completed_jobs: number;
  render_fps: number;
  last_heartbeat: string;
}

export interface RenderFarmJob {
  job_id: string;
  project_title: string;
  priority: JobPriority;
  status: FarmJobStatus;
  progress_pct: number;
  current_frame: number;
  total_frames: number;
  assigned_worker_id?: string | null;
  created_at: string;
  eta_seconds: number;
  video_url?: string | null;
}

export interface DispatchRenderFarmRequest {
  project_id?: string;
  project_title: string;
  priority?: JobPriority;
  scenes?: any[];
  resolution?: string;
  fps?: number;
  quality?: string;
}

export interface CloudStorageConfig {
  provider: StorageProvider;
  bucket_name: string;
  region: string;
  endpoint_url?: string;
  access_key_id?: string;
  secret_access_key?: string;
  is_active: boolean;
}

export interface StorageTestResponse {
  success: boolean;
  provider: string;
  bucket: string;
  latency_ms: number;
  message: string;
}

export interface ProjectSyncResponse {
  success: boolean;
  project_id: string;
  provider: string;
  bucket: string;
  synced_files: number;
  total_bytes: number;
  cloud_url: string;
  timestamp: string;
}

// -------------------------------------------------------------
// Module 19, 20, 21, 22: Rigging, Mocap & Animation Types
// -------------------------------------------------------------

export type ArmatureType = "humanoid" | "quadruped" | "avian" | "creature" | "custom";
export type AnimationCategory = "locomotion" | "action" | "acting" | "dance" | "combat" | "idle";

export interface BoneNode {
  name: string;
  parent?: string | null;
  head: [number, number, number];
  tail: [number, number, number];
  rotation?: [number, number, number, number];
  ik_constraint?: "two_bone_ik" | "look_at" | "foot_ground" | null;
}

export interface SkeletalHierarchy {
  armature_type: ArmatureType;
  root_bone: string;
  bones: BoneNode[];
  symmetry_axis?: string;
}

export interface AutoRigRequest {
  character_id: string;
  model_url?: string;
  species?: string;
  armature_type?: ArmatureType;
  generate_weights?: boolean;
}

export interface AutoRigResponse {
  success: boolean;
  character_id: string;
  armature_type: ArmatureType;
  skeleton: SkeletalHierarchy;
  vertex_count: number;
  bone_count: number;
  has_skin_weights: boolean;
  warnings?: string[];
}

export interface RetargetProfile {
  profile_id: string;
  source_type: "mixamo" | "bvh" | "vrm" | "custom";
  target_armature_type: ArmatureType;
  bone_map: Record<string, string>;
  preserve_root_motion: boolean;
  foot_locking: boolean;
}

export interface AnimationClipMeta {
  clip_id: string;
  name: string;
  category: AnimationCategory;
  duration_seconds: number;
  loop: boolean;
  species?: string;
  keyframe_count: number;
  tracks?: string[];
}

export interface FacialExpressionConfig {
  emotion: string;
  intensity: number;
  eyebrow_elevation: number;
  eye_squint: number;
  mouth_tension: number;
  viseme_aperture: number;
}

// -------------------------------------------------------------
// Module 34: AI Visual Consistency & Continuity Types
// -------------------------------------------------------------

export interface ContinuityIssue {
  issue_id: string;
  severity: "low" | "medium" | "high" | "critical";
  category: "character_appearance" | "outfit_accessory" | "scale_consistency" | "environment_match" | "prop_continuity" | "spatial_teleport";
  scene_a: number;
  scene_b: number;
  entity_id: string;
  message: string;
  suggested_fix: string;
}

export interface ContinuityReport {
  project_id: string;
  passed: boolean;
  consistency_score: number;
  total_scenes_checked: number;
  issues: ContinuityIssue[];
  verified_at: string;
}

// -------------------------------------------------------------
// Module 33: Production Orchestrator Types
// -------------------------------------------------------------

export type PipelineStageStatus = "pending" | "running" | "completed" | "failed";

export interface PipelineStage {
  stage_id: string;
  name: string;
  status: PipelineStageStatus;
  progress_pct: number;
  details: string;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface ProductionPipelineRun {
  pipeline_id: string;
  project_title: string;
  status: "running" | "completed" | "failed" | "paused";
  overall_progress: number;
  current_stage_id: string;
  stages: PipelineStage[];
  scenes_generated: number;
  audio_stems_generated: number;
  created_at: string;
  completed_at?: string | null;
  render_job_id?: string | null;
  result_payload?: {
    title?: string;
    theme?: string;
    summary?: string;
    characters?: Character[];
    scenes?: Scene[];
    qa_score?: number;
    continuity_score?: number;
    foley_cues?: any[];
  } | null;
}

export interface OrchestrateProductionRequest {
  project_title?: string;
  story_script: string;
  style_preset?: string;
  aspect_ratio?: string;
  auto_render?: boolean;
}

// -------------------------------------------------------------
// Module 23, 24, 27, 28: Physics, Terrain, Rendering & Color
// -------------------------------------------------------------

export interface RigidBodyConfig {
  id: string;
  mass: number;
  restitution: number;
  friction: number;
  collider_type: "box" | "sphere" | "plane" | "capsule";
  dimensions: [number, number, number];
  position: [number, number, number];
  rotation: [number, number, number, number]; // quaternion [x, y, z, w]
  velocity: [number, number, number];
  angular_velocity: [number, number, number];
}

export interface JiggleChainConfig {
  id: string;
  target_bone_or_mesh: string;
  chain_type: "hair" | "tail" | "ears" | "cape";
  node_count: number;
  segment_length: number;
  stiffness: number;
  damping: number;
  gravity_scale: number;
  wind_influence: number;
}

export interface PhysicsSimConfig {
  gravity: [number, number, number];
  fixed_time_step: number;
  sub_steps: number;
  ground_y: number;
  props: RigidBodyConfig[];
  jiggle_chains: JiggleChainConfig[];
}

export interface BakedKeyframe {
  time: number;
  position: [number, number, number];
  rotation: [number, number, number, number];
}

export interface BakedTrack {
  target_id: string;
  keyframes: BakedKeyframe[];
}

export interface PhysicsBakeResult {
  duration_seconds: number;
  fps: number;
  total_frames: number;
  tracks: BakedTrack[];
}

export type BiomeType = "meadow_green" | "alpine_snow" | "desert_dunes" | "cyber_grid" | "autumn_forest" | "rocky_canyon";

export interface VegetationScatterConfig {
  density: number;
  tree_ratio: number;
  rock_ratio: number;
  flower_ratio: number;
  seed: number;
}

export interface TerrainConfig {
  seed: number;
  width: number;
  depth: number;
  resolution: number;
  max_height: number;
  octaves: number;
  roughness: number;
  amplitude: number;
  biome: BiomeType;
  water_enabled: boolean;
  water_level: number;
  time_of_day: number;
  sun_intensity: number;
  fog_density: number;
  sky_preset: string;
  vegetation: VegetationScatterConfig;
  sculpt_deltas?: number[];
  stage_clearing_enabled?: boolean;
}

export interface RenderPipelineConfig {
  profile_name: string;
  shadow_map_resolution: number;
  soft_shadows: boolean;
  shadow_bias: number;
  ssao_enabled: boolean;
  ssao_radius: number;
  ssao_kernel_size: number;
  ssr_enabled: boolean;
  bloom_enabled: boolean;
  bloom_strength: number;
  bloom_threshold: number;
  tone_mapping: "ACESFilmic" | "Cineon" | "Reinhard" | "AgX" | "Linear";
  anti_aliasing: "FXAA" | "SMAA" | "TAA_1x" | "TAA_2x";
  hdr_exposure: number;
}

export interface ColorProfileConfig {
  color_space: "sRGB" | "ACEScg" | "Rec709" | "DCI-P3";
  exposure_ev: number;
  contrast: number;
  saturation: number;
  temperature: number;
  tint: number;
  lut_name?: string | null;
  lut_cube_data?: string | null;
}

// -------------------------------------------------------------
// Module 29, 30, 31: Audio Mastering, Voice Identity & Foley
// -------------------------------------------------------------

export interface CharacterVoiceProfile {
  character_id: string;
  voice_id: string;
  pitch_offset: string;
  rate_offset: string;
  emotion_intensity: number;
  timbre_descriptor: string;
  pronunciation_lexicon: Record<string, string>;
}

export interface ParametricEQBand {
  band_type: "low_shelf" | "peaking" | "high_shelf" | "low_pass" | "high_pass";
  frequency: number;
  gain_db: number;
  q: number;
}

export interface AudioMasteringConfig {
  eq_bands: ParametricEQBand[];
  compressor_threshold_db: number;
  compressor_ratio: number;
  compressor_attack_ms: number;
  compressor_release_ms: number;
  limiter_ceiling_db: number;
  stereo_width: number;
  target_lufs: number;
  normalize: boolean;
}

export interface FoleyAudioCue {
  cue_id: string;
  scene_index: number;
  time_offset: number;
  cue_type: "footstep" | "action_sfx" | "ambient_loop" | "impact";
  surface?: string;
  sound_key: string;
  volume: number;
}

// -------------------------------------------------------------
// Module 32: Advanced Video Export & Multi-Codec Management
// -------------------------------------------------------------

export type VideoCodecType = "h264" | "hevc" | "vp9" | "av1" | "prores422";
export type VideoContainerType = "mp4" | "webm" | "mov";
export type VideoResolutionType = "720p" | "1080p" | "1440p" | "4k";

export interface VideoCodecProfile {
  codec: VideoCodecType;
  container: VideoContainerType;
  resolution: VideoResolutionType;
  fps: number;
  bitrate_mode: "cbr" | "vbr";
  video_bitrate_mbps: number;
  crf: number;
  audio_codec: "aac" | "opus" | "pcm";
  audio_bitrate_kbps: number;
  hardware_accel?: boolean;
}

export interface VideoStreamVerification {
  is_valid: boolean;
  format_name: string;
  codec_name: string;
  width: number;
  height: number;
  duration_seconds: number;
  frame_count: number;
  sha256_checksum: string;
  error_message?: string | null;
}

// -------------------------------------------------------------
// Module 36, 37: Asset Pipeline Optimization & Performance
// -------------------------------------------------------------

export interface AssetValidationReport {
  asset_id: string;
  file_path: string;
  sha256: string;
  is_duplicate: boolean;
  duplicate_of?: string | null;
  triangle_count: number;
  vertex_count: number;
  texture_count: number;
  missing_textures: string[];
  has_unsupported_materials: boolean;
  lod_levels_available: number[];
}

export interface PerformanceTelemetry {
  fps: number;
  frame_time_ms: number;
  draw_calls: number;
  triangle_count: number;
  geometry_count: number;
  texture_count: number;
  complexity_tier: "optimal" | "balanced" | "heavy" | "critical";
  recommendations: string[];
}

// -------------------------------------------------------------
// Module 35, 38, 39: Version Control, Security & Distributed Queue
// -------------------------------------------------------------

export interface ProjectSnapshot {
  snapshot_id: string;
  project_id: string;
  tag: string;
  description: string;
  created_at: string;
  scenes_count: number;
  data_json: string;
}

export interface SceneDiffResult {
  scene_index: number;
  has_changes: boolean;
  changed_fields: string[];
  details: Record<string, any>;
}

export type UserRoleType = "Owner" | "Director" | "Animator" | "Viewer";

export interface AuditLogEntry {
  log_id: string;
  timestamp: string;
  user_id: string;
  user_role: UserRoleType;
  action: string;
  resource_type: string;
  resource_id: string;
  ip_address: string;
  status: "success" | "denied" | "error";
}

export interface DistributedTask {
  task_id: string;
  idempotent_key: string;
  task_type: string;
  payload: Record<string, any>;
  status: "queued" | "running" | "completed" | "failed";
  assigned_worker_id?: string | null;
  created_at: string;
  updated_at: string;
  retry_count: number;
}

export interface SceneCostItem {
  scene_index: number;
  duration_seconds: number;
  render_time_seconds: number;
  ai_tokens_used: number;
  estimated_cost_usd: number;
}

export interface AnalyticsMetricSummary {
  project_id: string;
  total_render_duration_seconds: number;
  gpu_compute_hours: number;
  cpu_compute_hours: number;
  total_ai_tokens: number;
  estimated_cost_usd: number;
  cost_per_animation_minute: number;
  budget_limit_usd: number;
  is_budget_exceeded: boolean;
  scene_cost_breakdown: SceneCostItem[];
}

export interface SubtitleExportResponse {
  format: "srt" | "vtt";
  content: string;
  track_count: number;
  language: string;
}









