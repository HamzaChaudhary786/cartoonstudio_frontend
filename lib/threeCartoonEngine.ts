import * as THREE from "three";
import { CameraChoreography, Character, MicroAction, StagePlacement, SubtitleWord, TerrainConfig } from "@/types/studio";
import { ThreeTerrainStudio } from "./threeTerrainStudio";
import {
  buildBearRigData,
  buildBirdRigData,
  buildBunnyRigData,
  buildCatKittenRigData,
  buildChameleonRigData,
  buildDinosaurRigData,
  buildDogPuppyRigData,
  buildHorseRigData,
  buildLionCubRigData,
  buildMonkeyRigData,
  buildPterodactylRigData,
  buildElephantRigData,
  buildFoxRigData,
  buildPandaRigData,
  buildTigerRigData,
  buildGiraffeRigData,
  buildZebraRigData,
  buildHippoRigData,
  buildSquirrelRigData,
  buildDeerRigData,
  buildWolfRigData,
  buildPenguinRigData,
  buildDucklingRigData,
  buildKoalaRigData,
  buildKangarooRigData,
  buildHedgehogRigData,
  buildTurtleRigData,
  buildCrocodileRigData,
  buildFrogRigData,
  buildUnicornRigData,
  buildOwlRigData,
  buildRaccoonRigData,
  buildSheepRigData,
  buildGoatRigData,
  buildCamelRigData,
  buildChickenRigData,
  buildOtterRigData,
  buildSealRigData,
  buildRainbowParrotRigData,
  buildDragonRigData,
  createFabricBumpTexture,
  createHairStrandBumpTexture,
  createPixarIrisTexture,
  createPrincessSkirtGeometry,
  createSculptedHand,
  createSculptedHeadGeometry,
  createSculptedVestGeometry,
  createTerrainBumpTexture,
  enhancePixarAnimalFaceRig,
} from "./threeCharacterSculpt";
import {
  animateBeatChoreography3D,
  BeatProps3D,
  buildBeatProps3D,
  enforceDynamicDuoSpacing,
  enforceMultiCharacterSpacing,
  enforceCharacterPropClearance,
  enforceCharacterEnvironmentClearance,
  resetRigToDefaultPose,
  SimpleCharPoseRef,
} from "./threeBeatProps";
import {
  normalizeStageAsset3D,
  parseCustomGLBModel,
  getCachedCustomModel,
  cacheCustomModel,
} from "./threeAssetResolver";

export {
  enforceDynamicDuoSpacing,
  enforceMultiCharacterSpacing,
  enforceCharacterPropClearance,
  enforceCharacterEnvironmentClearance,
  resetRigToDefaultPose,
};

export type VisemeClass = "REST" | "A_E_I" | "E_Y" | "O_U" | "MBP" | "FV";

export interface VisemeSample {
  mouthOpen: number;
  viseme: VisemeClass;
}

function mapCharToViseme(ch: string, nextCh: string): { viseme: VisemeClass; open: number } {
  const pair = ch + nextCh;
  if (pair === "oo" || pair === "ou" || pair === "ow" || ch === "o" || ch === "u" || ch === "w" || ch === "q") {
    return { viseme: "O_U", open: 0.78 };
  }
  if (ch === "m" || ch === "b" || ch === "p") {
    return { viseme: "MBP", open: 0.18 };
  }
  if (ch === "f" || ch === "v" || pair === "ph") {
    return { viseme: "FV", open: 0.36 };
  }
  if (ch === "e" || ch === "i" || ch === "y" || pair === "ee" || pair === "ea") {
    return { viseme: "E_Y", open: 0.62 };
  }
  if (ch === "a" || /[\u0627\u0622\u06CC\u06D2]/.test(ch)) {
    return { viseme: "A_E_I", open: 0.92 };
  }
  // Consonants / open syllable transitional aperture
  return { viseme: "A_E_I", open: 0.56 };
}

/**
 * Samples frame-accurate phoneme viseme class and jaw openness from subtitle_words timing.
 * Ensures live theater playback and offline frame export share identical audio-synced mouth articulation.
 */
export function sampleDialogueVisemeAtTime(
  words: SubtitleWord[] | undefined,
  tCurr: number
): VisemeSample {
  if (!words || words.length === 0) {
    const phase = (tCurr * 11.5) % (Math.PI * 2);
    const cadence = Math.abs(Math.sin(tCurr * 11.5)) * 0.52 + Math.sin(tCurr * 5.8) * 0.24;
    const open = Math.min(0.85, Math.max(0.18, cadence));
    const s = Math.sin(phase);
    const v: VisemeClass = s > 0.45 ? "A_E_I" : s < -0.45 ? "O_U" : Math.cos(tCurr * 7.2) > 0.4 ? "MBP" : "FV";
    return { mouthOpen: open, viseme: v };
  }

  const firstStart = words[0]?.start ?? 0;
  const lastEnd = words[words.length - 1]?.end ?? 0;

  for (const w of words) {
    if (tCurr >= w.start && tCurr <= w.end) {
      const dur = Math.max(0.05, w.end - w.start);
      const localP = Math.max(0, Math.min(0.999, (tCurr - w.start) / dur));
      const clean = (w.word || "").toLowerCase().replace(/[^a-z\u0600-\u06ff]/g, "");
      if (!clean) {
        return { mouthOpen: 0.55 * Math.sin(localP * Math.PI), viseme: "A_E_I" };
      }
      const charIdx = Math.min(clean.length - 1, Math.floor(localP * clean.length));
      const nextCh = clean[charIdx + 1] || "";
      const mapped = mapCharToViseme(clean[charIdx], nextCh);
      const subP = (localP * clean.length) % 1;
      const microEnv = 0.72 + 0.28 * Math.sin(subP * Math.PI);
      const wordEdge = Math.min(1, localP * 6) * Math.min(1, (1 - localP) * 6);
      return {
        mouthOpen: Math.min(1.0, Math.max(0.12, mapped.open * microEnv * (0.45 + 0.55 * wordEdge))),
        viseme: mapped.viseme,
      };
    }
  }

  if (tCurr >= Math.max(0, firstStart - 0.16) && tCurr <= lastEnd + 0.18) {
    return { mouthOpen: 0.06, viseme: "REST" };
  }
  return { mouthOpen: 0.0, viseme: "REST" };
}

function computeDeterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export interface CharacterRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  defaultHeadY?: number;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot?: THREE.Group;
  rightElbowPivot?: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot?: THREE.Group;
  rightKneePivot?: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow?: THREE.Mesh;
  rightBrow?: THREE.Mesh;
  leftIris?: THREE.Mesh;
  rightIris?: THREE.Mesh;
  mouthOpenGroup: THREE.Group;
  mouthSmileMesh: THREE.Mesh;
  wingsGroup?: THREE.Group;
  tailGroup?: THREE.Group;
  capeMesh?: THREE.Mesh;
  hairBraid?: THREE.Group;
  hairGlowMats?: THREE.MeshPhysicalMaterial[];
  handLantern?: THREE.Group;
  socketHandR?: THREE.Group;
  socketHandL?: THREE.Group;
  socketBack?: THREE.Group;
  socketHead?: THREE.Group;
  socketPelvis?: THREE.Group;
  collisionRadius?: number;
  mixer?: THREE.AnimationMixer;
  actions?: Map<string, THREE.AnimationAction>;
  activeActionName?: string;
  skeletalClips?: THREE.AnimationClip[];
  blinkOffset?: number;
  blinkPeriod?: number;
  activeViseme?: VisemeClass;
}

/**
 * Analytical Two-Bone Inverse Kinematics solver.
 * Calculates shoulder and elbow rotations so the hand/wrist cleanly reaches targetWorldPos.
 */
export function solveTwoBoneIK(
  shoulderPivot: THREE.Group,
  elbowPivot: THREE.Group,
  targetWorldPos: THREE.Vector3,
  upperLength: number = 0.22,
  forearmLength: number = 0.2,
  isLeft: boolean = false
): void {
  shoulderPivot.updateWorldMatrix(true, false);
  const parent = shoulderPivot.parent;
  if (!parent) return;

  const targetLocal = targetWorldPos.clone();
  parent.worldToLocal(targetLocal);
  const dir = targetLocal.clone().sub(shoulderPivot.position);
  const dist = dir.length();

  const maxReach = (upperLength + forearmLength) * 0.999;
  const minReach = Math.abs(upperLength - forearmLength) * 1.001;
  const clampedDist = Math.max(minReach, Math.min(dist, maxReach));

  const cosElbow =
    (upperLength * upperLength + forearmLength * forearmLength - clampedDist * clampedDist) /
    (2 * upperLength * forearmLength);
  const elbowAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosElbow)));

  const cosShoulder =
    (upperLength * upperLength + clampedDist * clampedDist - forearmLength * forearmLength) /
    (2 * upperLength * clampedDist);
  const shoulderOffsetAngle = Math.acos(Math.max(-1, Math.min(1, cosShoulder)));

  const yaw = Math.atan2(dir.x, -dir.z);
  const pitch = -Math.asin(Math.max(-1, Math.min(1, dir.y / Math.max(0.001, dist))));
  const sideSign = isLeft ? -1 : 1;

  shoulderPivot.rotation.set(pitch - shoulderOffsetAngle, yaw * 0.5, sideSign * 0.15);
  elbowPivot.rotation.set(-elbowAngle, 0, 0);
}

export interface World3D {
  group: THREE.Group;
  clouds: THREE.Object3D[];
  particles: THREE.Object3D[];
  crystals: THREE.Object3D[];
  sceneryItems: THREE.Object3D[];
  pathTiles: THREE.Object3D[];
  flowerWave?: THREE.Mesh;
  guardianGroup?: THREE.Group;
  beatProps?: BeatProps3D;
  godRaysGroup?: THREE.Group;
  groundTex?: THREE.CanvasTexture;
  waterMesh?: THREE.Mesh;
  waterUniforms?: { uTime: { value: number } };
  grassInstanced?: THREE.InstancedMesh;
  grassUniforms?: { uTime: { value: number }; uScroll: { value: number } };
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  weather: string;
  timeOfDay: string;
}

export interface SceneLightingConfig {
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  exposure: number;
  fogDensity: number;
}

/**
 * Computes film-grade 3-point lighting & tone exposure calibrated to environment, time of day, and color grade.
 */
export function getEnvironmentLightingConfig(
  envType: string = "sunny_park",
  timeOfDay: string = "morning",
  cinemaFilter: string = "pixar_vibrant"
): SceneLightingConfig {
  let cfg: SceneLightingConfig = {
    sunColor: "#FFF5DB",
    sunIntensity: 1.72,
    sunPos: [4.5, 9.5, 7.5],
    hemiSky: "#E0F2FE",
    hemiGround: "#64748B",
    hemiIntensity: 0.85,
    rimColor: "#FEF08A",
    rimIntensity: 1.05,
    exposure: 1.04,
    fogDensity: 0.015,
  };

  if (timeOfDay === "sunset") {
    cfg = {
      sunColor: "#FFAD5A",
      sunIntensity: 1.65,
      sunPos: [6.5, 6.2, 6.8],
      hemiSky: "#FDBA74",
      hemiGround: "#7C2D12",
      hemiIntensity: 0.76,
      rimColor: "#F472B6",
      rimIntensity: 1.12,
      exposure: 1.00,
      fogDensity: 0.018,
    };
  } else if (timeOfDay === "night" || envType === "lantern_festival" || envType === "cyber_space") {
    cfg = {
      sunColor: envType === "cyber_space" ? "#67E8F9" : "#BFDBFE",
      sunIntensity: 1.38,
      sunPos: [-3.5, 9.2, 7.0],
      hemiSky: "#334155",
      hemiGround: "#1E293B",
      hemiIntensity: 0.74,
      rimColor: envType === "lantern_festival" ? "#FBBF24" : envType === "cyber_space" ? "#38BDF8" : "#818CF8",
      rimIntensity: 1.15,
      exposure: 0.96,
      fogDensity: 0.020,
    };
  }

  if (envType === "volcano_island" || envType === "volcanic_cavern" || envType === "prehistoric_island") {
    cfg.sunColor = "#FB923C";
    cfg.sunIntensity = 1.58;
    cfg.sunPos = [4.5, 9.0, 6.8];
    cfg.hemiSky = "#7C2D12";
    cfg.hemiGround = "#292524";
    cfg.hemiIntensity = 0.75;
    cfg.rimColor = "#FB923C";
    cfg.rimIntensity = 1.18;
    cfg.exposure = 0.98;
  } else if (envType === "peaceful_village") {
    cfg.sunColor = "#FFFBEB";
    cfg.sunIntensity = 1.72;
    cfg.hemiSky = "#BAE6FD";
    cfg.hemiGround = "#4ADE80";
    cfg.hemiIntensity = 0.84;
    cfg.rimColor = "#FACC15";
    cfg.rimIntensity = 1.02;
    cfg.exposure = 1.04;
  } else if (envType === "ancient_forest" || envType === "enchanted_forest") {
    cfg.sunColor = "#FEF08A";
    cfg.sunIntensity = 1.56;
    cfg.sunPos = [4.2, 9.5, 7.2];
    cfg.hemiSky = "#6D28D9";
    cfg.hemiGround = "#065F46";
    cfg.hemiIntensity = 0.80;
    cfg.rimColor = "#FBBF24";
    cfg.rimIntensity = 1.08;
    cfg.exposure = 1.02;
    cfg.fogDensity = 0.018;
  } else if (envType === "foggy_canyon_bridge") {
    cfg.sunColor = "#CBD5E1";
    cfg.sunIntensity = 1.36;
    cfg.sunPos = [3.5, 9.0, 6.8];
    cfg.hemiSky = "#64748B";
    cfg.hemiGround = "#1E293B";
    cfg.hemiIntensity = 0.74;
    cfg.rimColor = "#EF4444";
    cfg.rimIntensity = 0.92;
    cfg.exposure = 0.98;
    cfg.fogDensity = 0.026;
  } else if (envType === "floating_castle") {
    cfg.sunColor = "#FFFBEB";
    cfg.sunIntensity = 1.76;
    cfg.hemiSky = "#C7D2FE";
    cfg.hemiGround = "#4338CA";
    cfg.hemiIntensity = 0.84;
    cfg.rimColor = "#FDE047";
    cfg.rimIntensity = 1.00;
    cfg.exposure = 1.04;
    cfg.fogDensity = 0.014;
  } else if (envType === "crystal_cave") {
    cfg.sunColor = "#67E8F9";
    cfg.sunIntensity = 1.38;
    cfg.sunPos = [3.0, 8.8, 6.8];
    cfg.hemiSky = "#38BDF8";
    cfg.hemiGround = "#0F172A";
    cfg.hemiIntensity = 0.76;
    cfg.rimColor = "#C084FC";
    cfg.rimIntensity = 1.08;
    cfg.exposure = 0.98;
    cfg.fogDensity = 0.020;
  } else if (envType === "mountain_vista") {
    cfg.sunColor = "#FF9F43";
    cfg.sunIntensity = 1.68;
    cfg.hemiSky = "#FDBA74";
    cfg.hemiGround = "#78350F";
    cfg.hemiIntensity = 0.80;
    cfg.rimColor = "#FB923C";
    cfg.exposure = 1.02;
  } else if (envType === "rapunzel_stone_tower") {
    cfg.sunColor = "#FEF08A";
    cfg.sunIntensity = 1.74;
    cfg.sunPos = [5, 11, 8];
    cfg.hemiSky = "#C7D2FE";
    cfg.hemiGround = "#22C55E";
    cfg.hemiIntensity = 0.84;
    cfg.rimColor = "#FACC15";
    cfg.rimIntensity = 1.02;
    cfg.exposure = 1.04;
    cfg.fogDensity = 0.014;
  } else if (envType === "ancient_castle") {
    cfg.sunColor = "#E2E8F0";
    cfg.sunIntensity = 1.58;
    cfg.sunPos = [-4.5, 10, 7.5];
    cfg.hemiSky = "#64748B";
    cfg.hemiGround = "#334155";
    cfg.hemiIntensity = 0.78;
    cfg.rimColor = "#F59E0B";
    cfg.rimIntensity = 0.98;
    cfg.exposure = 1.00;
    cfg.fogDensity = 0.018;
  } else if (envType === "dark_forest") {
    cfg.sunColor = "#7DD3FC";
    cfg.sunIntensity = 1.36;
    cfg.sunPos = [-3.2, 9.0, 6.8];
    cfg.hemiSky = "#312E81";
    cfg.hemiGround = "#14532D";
    cfg.hemiIntensity = 0.74;
    cfg.rimColor = "#C084FC";
    cfg.rimIntensity = 1.08;
    cfg.exposure = 0.98;
    cfg.fogDensity = 0.026;
  } else if (envType === "snowy_wonderland") {
    cfg.sunColor = "#F8FAFC";
    cfg.sunIntensity = 1.52;
    cfg.sunPos = [4, 10.5, 7.5];
    cfg.hemiSky = "#E0F2FE";
    cfg.hemiGround = "#CBD5E1";
    cfg.hemiIntensity = 0.76;
    cfg.rimColor = "#38BDF8";
    cfg.rimIntensity = 0.95;
    cfg.exposure = 0.98;
    cfg.fogDensity = 0.016;
  } else if (envType === "bedroom_cozy" || envType === "cozy_wooden_cabin") {
    cfg.sunColor = "#FDE68A";
    cfg.sunIntensity = 1.66;
    cfg.sunPos = [3.5, 8.2, 6.2];
    cfg.hemiSky = "#FEF3C7";
    cfg.hemiGround = "#92400E";
    cfg.hemiIntensity = 0.82;
    cfg.rimColor = "#F97316";
    cfg.rimIntensity = 0.98;
    cfg.exposure = 1.02;
    cfg.fogDensity = 0.012;
  }

  if (cinemaFilter === "golden_magic") {
    cfg.sunColor = "#FCD34D";
    cfg.sunIntensity *= 1.06;
    cfg.rimColor = "#FB923C";
    cfg.exposure += 0.02;
  } else if (cinemaFilter === "moonlight_noir") {
    cfg.sunColor = "#A5B4FC";
    cfg.hemiSky = "#1E1B4B";
    cfg.rimColor = "#38BDF8";
    cfg.exposure -= 0.04;
    cfg.fogDensity += 0.006;
  } else if (cinemaFilter === "storybook_soft") {
    cfg.hemiIntensity += 0.12;
    cfg.sunIntensity *= 0.88;
    cfg.exposure += 0.02;
  }

  return cfg;
}

export function resolveColorName(input?: string, fallback: string = "#3B82F6"): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (trimmed.startsWith("#") && (trimmed.length === 7 || trimmed.length === 4)) {
    return trimmed;
  }
  const low = trimmed.toLowerCase();
  const map: Record<string, string> = {
    blonde: "#F5C842",
    sunburst: "#FACC15",
    gold: "#F59E0B",
    chestnut: "#7A4428",
    brown: "#6E4126",
    auburn: "#9A3412",
    black: "#1E293B",
    white: "#F1F5F9",
    snow: "#F8FAFC",
    silver: "#CBD5E1",
    mint: "#6EE7B7",
    emerald: "#10B981",
    green: "#22C55E",
    jade: "#10B981",
    violet: "#A855F7",
    purple: "#9333EA",
    lavender: "#C084FC",
    indigo: "#4F46E5",
    sapphire: "#2563EB",
    blue: "#3B82F6",
    cyan: "#06B6D4",
    scarlet: "#DC2626",
    ruby: "#E11D48",
    red: "#EF4444",
    ginger: "#EA580C",
    orange: "#F97316",
    amber: "#F59E0B",
    hazel: "#A1763E",
    pink: "#EC4899",
    rose: "#F43F5E",
  };
  for (const [k, hex] of Object.entries(map)) {
    if (low.includes(k)) return hex;
  }
  return fallback;
}

export function inferBodyType(char?: Partial<Character> | null): string {
  if (char?.body_type && char.body_type !== "human") return char.body_type;
  const arch = (char?.archetype || "").toLowerCase();
  const name = (char?.name || "").toLowerCase();
  const species = (char?.species || "").toLowerCase();
  const charType = (char?.character_type || "").toLowerCase();
  const combo = `${arch} ${name} ${species}`;

  // Animal Kingdom 35 Specific Species Recognition
  if (combo.includes("elephant") || species === "elephant") return "baby_elephant";
  if (combo.includes("fox") || species === "fox") return "smart_fox";
  if (combo.includes("panda") || species === "panda") return "little_panda";
  if (combo.includes("tiger") || species === "tiger") return "baby_tiger";
  if (combo.includes("giraffe") || species === "giraffe") return "little_giraffe";
  if (combo.includes("zebra") || species === "zebra") return "baby_zebra";
  if (combo.includes("hippo") || species === "hippo") return "funny_hippo";
  if (combo.includes("squirrel") || combo.includes("chipmunk") || species === "squirrel") return "cute_squirrel";
  if (combo.includes("deer") || combo.includes("fawn") || combo.includes("doe") || species === "deer") return "baby_deer";
  if (combo.includes("wolf") || species === "wolf") return "little_wolf";
  if (combo.includes("penguin") || species === "penguin") return "baby_penguin";
  if (combo.includes("duck") || combo.includes("duckling") || species === "duck") return "funny_duckling";
  if (combo.includes("koala") || species === "koala") return "little_koala";
  if (combo.includes("kangaroo") || combo.includes("joey") || species === "kangaroo") return "baby_kangaroo";
  if (combo.includes("hedgehog") || species === "hedgehog") return "cute_hedgehog";
  if (combo.includes("turtle") || combo.includes("tortoise") || species === "turtle") return "little_turtle";
  if (combo.includes("crocodile") || combo.includes("alligator") || species === "crocodile") return "baby_crocodile";
  if (combo.includes("frog") || combo.includes("toad") || species === "frog") return "funny_frog";
  if (combo.includes("unicorn") || species === "unicorn") return "magical_unicorn";
  if (combo.includes("owl") || species === "owl") return "baby_owl";
  if (combo.includes("raccoon") || species === "raccoon") return "little_raccoon";
  if (combo.includes("sheep") || combo.includes("lamb") || species === "sheep") return "cute_sheep";
  if (combo.includes("goat") || species === "goat") return "baby_goat";
  if (combo.includes("camel") || species === "camel") return "baby_camel";
  if (combo.includes("chicken") || combo.includes("chick") || combo.includes("rooster") || combo.includes("hen") || species === "chicken") return "funny_chicken";
  if (combo.includes("otter") || species === "otter") return "little_otter";
  if (combo.includes("seal") || species === "seal") return "baby_seal";
  if (combo.includes("parrot") || combo.includes("macaw") || species === "parrot") return "rainbow_parrot";
  if (combo.includes("dragon") || combo.includes("drake") || species === "dragon") return "magical_dragon";
  if (combo.includes("lion") || combo.includes("cub") || combo.includes("sher") || species === "lion") return "lion_cub";
  if (combo.includes("bunny") || combo.includes("rabbit") || combo.includes("khargosh") || species === "rabbit") return "bunny";
  if (
    combo.includes("dinosaur") ||
    combo.includes("dino") ||
    combo.includes("rexy") ||
    combo.includes("triceratops") ||
    combo.includes("stegosaurus") ||
    combo.includes("parasaurolophus") ||
    combo.includes("t-rex") ||
    combo.includes("tyrannosaurus") ||
    combo.includes("sauropod") ||
    combo.includes("brachiosaurus") ||
    species === "dinosaur"
  ) {
    return "dinosaur";
  }
  if (combo.includes("monkey") || combo.includes("ape") || combo.includes("chimp") || combo.includes("chimpanzee") || combo.includes("gorilla") || combo.includes("baboon") || combo.includes("bandar") || species === "monkey") return "monkey";
  if (combo.includes("bear") || combo.includes("bhalu") || combo.includes("teddy") || combo.includes("grizzly") || species === "bear") return "cute_bear";
  if (combo.includes("horse") || combo.includes("maximus") || combo.includes("stallion") || combo.includes("pony") || combo.includes("ghoda") || species === "horse") return "horse";
  if (
    combo.includes("pterodactyl") ||
    combo.includes("pterosaur") ||
    combo.includes("pteranodon") ||
    combo.includes("flying reptile") ||
    species === "pterodactyl"
  ) {
    return "pterodactyl";
  }
  if (combo.includes("dog") || combo.includes("puppy") || combo.includes("hound") || combo.includes("canine") || combo.includes("kutta") || combo.includes("pup") || species === "dog") return "dog";
  if (combo.includes("cat") || combo.includes("kitten") || combo.includes("kitty") || combo.includes("billi") || combo.includes("feline") || species === "cat") return "cat";
  if (combo.includes("bird") || combo.includes("coco") || combo.includes("songbird") || combo.includes("chidiya") || combo.includes("sparrow") || species === "bird") return "bird";
  if (combo.includes("chameleon") || combo.includes("pascal") || combo.includes("lizard") || combo.includes("gecko") || species === "chameleon") return "chameleon";
  if (combo.includes("robot") || combo.includes("cyber") || combo.includes("bot")) return "robot";
  if (combo.includes("fairy") || combo.includes("sprite") || combo.includes("pixie")) return "fairy";
  if (combo.includes("princess") || combo.includes("queen")) return "princess";
  if (combo.includes("wizard") || combo.includes("mage") || combo.includes("sorcerer")) return "wizard";
  if (combo.includes("superhero") || combo.includes("guardian")) return "superhero";
  if (combo.includes("astronaut") || combo.includes("space")) return "astronaut";
  if (combo.includes("professor") || combo.includes("scientist")) return "professor";
  if (combo.includes("girl") || combo.includes("cosmic") || char?.gender === "girl") return "child_girl";

  // Strict biological guard: If character_type is animal, NEVER default to child_boy!
  if (charType === "animal") {
    return "cute_bear";
  }
  return "child_boy";
}

function mat(
  color: string | number,
  roughness = 0.42,
  metalness = 0.05,
  emissive?: string | number,
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent,
    opacity,
    ...(emissive ? { emissive, emissiveIntensity } : {}),
  });
}

function createDisneyIrisTexture(irisHex: string, hasGoldHalo = false): THREE.CanvasTexture {
  const tex = createPixarIrisTexture(irisHex, hasGoldHalo);
  if (tex) return tex;
  const fallback = document.createElement("canvas");
  fallback.width = 4;
  fallback.height = 4;
  return new THREE.CanvasTexture(fallback);
}

function createSkinFaceTexture(skinHex: string, softBlush = true, hasFreckles = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // SphereGeometry wraps seam at U=0/1; front face (+Z) is around U = 0.25 -> wait:
  // In Three.js SphereGeometry with thetaStart=0, +Z is at phi = Math.PI/2 => U = 0.25 (x=64) or x=192 depending on rotation,
  // wait: x=R*cos(u*2pi)*sin(v), z=R*sin(u*2pi)*sin(v) -> default SphereGeometry U=0.25 is -X/+Z!
  // Keeping texture centered subtly & cleanly by drawing soft warm vertical gradient + nose warmth only if needed,
  // while leaving dedicated smooth 3D cheek glow discs so orientation never misaligns!
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0, "rgba(255, 245, 235, 0.14)");
  vGrad.addColorStop(0.5, "rgba(255, 225, 205, 0.04)");
  vGrad.addColorStop(1, "rgba(210, 145, 120, 0.12)");
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 256, 256);

  if (softBlush) {
    // Subtle overall porcelain warmth
    ctx.fillStyle = "rgba(255, 175, 165, 0.05)";
    ctx.fillRect(0, 110, 256, 70);
  }
  if (hasFreckles) {
    ctx.fillStyle = "rgba(165, 95, 55, 0.12)";
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc((i * 37) % 256, 130 + ((i * 19) % 24), 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCurvedTube(pts: THREE.Vector3[], radius: number, material: THREE.Material, segs = 18): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false), material);
}

export function applyStudioEnvironment3D(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#F1F5F9");

    // Bright neutral-warm Pixar studio IBL softbox dome so characters look luminous without background sky glare
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(24, 24, 16),
      new THREE.MeshBasicMaterial({ color: "#E2E8F0", side: THREE.BackSide })
    );
    const warmFloorBounce = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshBasicMaterial({ color: "#94A3B8" })
    );
    warmFloorBounce.rotation.x = -Math.PI / 2;
    warmFloorBounce.position.y = -6;

    // Overhead diffuse softbox canopy
    const overheadSoftbox = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshBasicMaterial({ color: "#FFFFFF", side: THREE.DoubleSide })
    );
    overheadSoftbox.position.set(0, 14, 2);
    overheadSoftbox.rotation.x = Math.PI / 2;

    // Warm Key Panel (front-right studio modifier)
    const warmKeyPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 6),
      new THREE.MeshBasicMaterial({ color: "#FEF3C7", side: THREE.DoubleSide })
    );
    warmKeyPanel.position.set(10, 8, 9);
    warmKeyPanel.lookAt(0, 1, 0);

    // Cool Sky Fill Panel (front-left)
    const coolFillPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 5),
      new THREE.MeshBasicMaterial({ color: "#BAE6FD", side: THREE.DoubleSide })
    );
    coolFillPanel.position.set(-10, 5, 7);
    coolFillPanel.lookAt(0, 1, 0);

    // Aqua Rim Kicker (back-left)
    const coolRim = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 4),
      new THREE.MeshBasicMaterial({ color: "#38BDF8", side: THREE.DoubleSide })
    );
    coolRim.position.set(-6, 7, -11);
    coolRim.lookAt(0, 1, 0);

    envScene.add(skyDome, warmFloorBounce, overheadSoftbox, warmKeyPanel, coolFillPanel, coolRim);
    const rt = pmrem.fromScene(envScene, 0.035);
    scene.environment = rt.texture;
    if ("environmentIntensity" in scene) {
      (scene as any).environmentIntensity = 0.72;
    }
    pmrem.dispose();
  } catch {
    // Fallback cleanly if WebGL context does not support PMREM
  }
}

function createMeadowTexture(baseHex: string, isCyber = false, isSnow = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const base = new THREE.Color(baseHex);
  ctx.fillStyle = base.getStyle();
  ctx.fillRect(0, 0, 512, 512);

  const lighter = base.clone().lerp(new THREE.Color("#FFFFFF"), 0.16).getStyle();
  const darker = base.clone().multiplyScalar(0.82).getStyle();

  for (let i = 0; i < 420; i++) {
    const x = ((i * 73) % 512);
    const y = ((i * 137) % 512);
    const r = 10 + (i % 24);
    ctx.fillStyle = i % 2 === 0 ? lighter : darker;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = isCyber ? 0.35 : 0.65;
  if (!isSnow && !isCyber) {
    const petals = ["#FEF08A", "#F9A8D4", "#93C5FD", "#FFFFFF"];
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = petals[i % petals.length];
      ctx.beginPath();
      ctx.arc((i * 89) % 512, (i * 53) % 512, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isCyber) {
    ctx.strokeStyle = "#06B6D4";
    ctx.lineWidth = 2;
    for (let g = 0; g <= 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCobblePathTexture(baseHex: string, isCyber = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 128);
  const stoneTone = new THREE.Color(baseHex);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const sx = col * 52 + (row % 2) * 24;
      const sy = row * 31 + 4;
      ctx.fillStyle = stoneTone.clone().lerp(new THREE.Color(isCyber ? "#22D3EE" : "#FFFBEB"), (col + row) % 3 === 0 ? 0.25 : -0.05).getStyle();
      ctx.beginPath();
      ctx.roundRect(sx, sy, 44, 24, 9);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome(topColor: string, horizonColor: string): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.58, horizonColor);
  grad.addColorStop(1, horizonColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(55, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
}

/**
 * Procedural volumetric god rays light beams for cinematic morning and sunset scenes.
 */
export function createVolumetricLightBeams(
  sunColor: THREE.Color | string = "#FDE047",
  intensity: number = 0.6
): THREE.Group {
  const group = new THREE.Group();
  group.name = "volumetric_god_rays";
  group.userData.vfxIntensity = Math.min(0.45, intensity);

  const beamGeo = new THREE.CylinderGeometry(0.32, 2.1, 13, 16, 1, true);
  beamGeo.translate(0, -6.5, 0);

  // Subtle background atmospheric scattering without AdditiveBlending washout over foreground characters
  const beamMat = new THREE.MeshBasicMaterial({
    color: sunColor,
    transparent: true,
    opacity: 0.025 * intensity,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const angles = [
    { x: -1.1, z: -1.4, rotZ: 0.22, rotX: 0.06 },
    { x: 1.2, z: -1.6, rotZ: -0.18, rotX: -0.05 },
  ];

  angles.forEach((cfg, i) => {
    const beam = new THREE.Mesh(beamGeo, beamMat.clone());
    beam.position.set(cfg.x * 4.5, 9.5, cfg.z * 4.5 - 3.5);
    beam.rotation.z = cfg.rotZ;
    beam.rotation.x = cfg.rotX;
    beam.rotation.y = (i * Math.PI) / 3;
    group.add(beam);
  });

  return group;
}

/**
 * Universal Custom Rig Adapter for user-imported 3D Models (.glb / .gltf).
 * Normalizes stage height to ~1.5m, centers horizontally, grounds at Y=0,
 * and provides proxy pivots for head, arms, legs, mouth visemes, and eyes
 * so all cartoon theater animations, camera shots, and locomotion execute cleanly.
 */
export function buildCustomModelRigAdapter(
  modelObject: THREE.Object3D,
  opts: { targetHeight?: number } = {}
): CharacterRig3D {
  const root = new THREE.Group();
  root.name = "custom_character_rig_root";

  const bodyGroup = new THREE.Group();
  bodyGroup.name = "custom_character_body";

  const targetHeight = opts.targetHeight || 1.5;
  const normalized = normalizeStageAsset3D(modelObject, {
    targetHeight,
    groundFlush: true,
  });
  bodyGroup.add(normalized);
  root.add(bodyGroup);

  // Determine head pivot height based on target height
  const defaultHeadY = targetHeight * 0.75;
  const headGroup = new THREE.Group();
  headGroup.name = "custom_character_head";
  headGroup.position.set(0, defaultHeadY, 0);
  bodyGroup.add(headGroup);

  // Invisible proxy pivots and meshes to satisfy CharacterRig3D contract
  const dummyGeo = new THREE.BufferGeometry();
  const dummyMat = new THREE.MeshBasicMaterial({ visible: false });

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-targetHeight * 0.25, targetHeight * 0.65, 0);
  bodyGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(targetHeight * 0.25, targetHeight * 0.65, 0);
  bodyGroup.add(rightArmPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-targetHeight * 0.15, targetHeight * 0.35, 0);
  bodyGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(targetHeight * 0.15, targetHeight * 0.35, 0);
  bodyGroup.add(rightLegPivot);

  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, defaultHeadY * 0.9, targetHeight * 0.15);
  bodyGroup.add(mouthOpenGroup);

  const mouthSmileMesh = new THREE.Mesh(dummyGeo, dummyMat);
  mouthOpenGroup.add(mouthSmileMesh);

  const leftEyelid = new THREE.Mesh(dummyGeo, dummyMat);
  const rightEyelid = new THREE.Mesh(dummyGeo, dummyMat);
  const leftBrow = new THREE.Mesh(dummyGeo, dummyMat);
  const rightBrow = new THREE.Mesh(dummyGeo, dummyMat);
  const leftIris = new THREE.Mesh(dummyGeo, dummyMat);
  const rightIris = new THREE.Mesh(dummyGeo, dummyMat);

  headGroup.add(leftEyelid);
  headGroup.add(rightEyelid);
  headGroup.add(leftBrow);
  headGroup.add(rightBrow);
  headGroup.add(leftIris);
  headGroup.add(rightIris);

  const rig: CharacterRig3D = {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    leftIris,
    rightIris,
    mouthOpenGroup,
    mouthSmileMesh,
  };

  const anims: THREE.AnimationClip[] = (modelObject as any).animations || (normalized as any).animations || [];
  if (anims.length > 0) {
    rig.skeletalClips = anims;
    const mixer = new THREE.AnimationMixer(normalized);
    const actions = new Map<string, THREE.AnimationAction>();
    anims.forEach((clip) => {
      const act = mixer.clipAction(clip);
      act.setLoop(THREE.LoopRepeat, Infinity);
      const low = clip.name.toLowerCase();
      actions.set(low, act);
      if (low.includes("walk")) actions.set("walk", act);
      if (low.includes("run")) actions.set("run", act);
      if (low.includes("sneak")) actions.set("sneak", act);
      if (low.includes("dance")) actions.set("dance", act);
      if (low.includes("cheer") || low.includes("celebrat") || low.includes("victory")) actions.set("celebrate", act);
      if (low.includes("idle") || low.includes("stand")) actions.set("idle", act);
    });
    rig.mixer = mixer;
    rig.actions = actions;
    rig.activeActionName = "idle";
    const defaultAct = actions.get("idle") || actions.get("walk") || actions.values().next().value;
    if (defaultAct) defaultAct.play();
  } else {
    setupSkeletalLocomotion(rig);
  }

  return rig;
}

/**
 * Generates smooth AAA procedural skeletal mocap animation clips for CharacterRig3D.
 * Creates walk, run, sneak, celebrate, and idle clips with joint spline weights.
 */
function eulerToQuatArray(eulerList: number[]): number[] {
  const quatValues: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "XYZ");
  for (let i = 0; i < eulerList.length; i += 3) {
    e.set(eulerList[i], eulerList[i + 1], eulerList[i + 2], "XYZ");
    q.setFromEuler(e);
    quatValues.push(q.x, q.y, q.z, q.w);
  }
  return quatValues;
}

const PROCEDURAL_POSE_ONLY_ACTIONS = new Set([
  "sleep_bed",
  "wake_up",
  "stretch_paws",
  "push_branch",
  "push_obstacle",
  "cautious_approach",
  "perch",
  "sit_hillside",
  "relax_grass",
  "collect_nuts",
  "gather_food",
  "harvest_carrots",
  "carry_basket",
  "eat_carrot",
  "shiver_cold",
  "knock_door",
  "sit_fireplace",
  "feast_share",
  "wave_friends",
  "play_slide",
  "hold_lantern",
  "hold_hands",
  "open_box",
  "crouch",
  "duck",
  "pick_up",
  "lift_object",
  "grab",
  "cheer",
  "applaud",
  "scared_tremble",
  "shiver",
  "tremble",
  "climb",
  "swim_paddle",
  "swim",
  "eat_nibble",
  "eat",
]);

function setRigMixerMute(rig: CharacterRig3D, muted: boolean): void {
  if (!rig.actions) return;
  rig.actions.forEach((act) => {
    if (muted) {
      act.setEffectiveWeight(0);
    }
  });
}

export function mapClipIdToActionName(clipIdOrName?: string | null): string {
  const s = (clipIdOrName || "").toLowerCase();
  if (!s) return "idle";
  if (s.includes("walk") || s.includes("trot")) return "walk";
  if (s.includes("run") || s.includes("sprint")) return "run";
  if (s.includes("sneak") || s.includes("prowl") || s.includes("stealth")) return "sneak";
  if (s.includes("jump") || s.includes("leap")) return "jump";
  if (s.includes("wave")) return "wave";
  if (s.includes("climb")) return "climb";
  if (s.includes("open_chest") || s.includes("open_box")) return "open_box";
  if (s.includes("balcony")) return "balcony_gaze";
  if (s.includes("think") || s.includes("scratch") || s.includes("inspect")) return "inspect";
  if (s.includes("celebrat") || s.includes("victory")) return "celebrate";
  if (s.includes("jig") || s.includes("dance")) return "dance";
  if (s.includes("fly")) return "fly";
  if (s.includes("sit")) return "sit_bench";
  if (s.includes("push")) return "push_branch";
  return "idle";
}

/**
 * Applies explicit primary & secondary blended skeletal tracks from the Animation Library
 * with custom speed retiming onto any rigged character.
 */
export function applySkeletalClipOverride(
  rig: CharacterRig3D,
  primaryClipId?: string | null,
  speed: number = 1.0,
  blendClipId?: string | null,
  blendRatio: number = 0.5,
  dt: number = 0.016
): boolean {
  if (!primaryClipId && !blendClipId) return false;
  if (!rig.mixer || !rig.actions) {
    setupSkeletalLocomotion(rig);
  }
  if (!rig.mixer || !rig.actions) return false;

  const primName = mapClipIdToActionName(primaryClipId);
  const primAct = rig.actions.get(primName) || rig.actions.get("idle");
  const blendName = blendClipId ? mapClipIdToActionName(blendClipId) : "";
  const blendAct = blendName ? rig.actions.get(blendName) : undefined;

  rig.mixer.timeScale = Math.max(0.2, Math.min(2.5, speed || 1.0));
  rig.actions.forEach((act) => {
    if (act !== primAct && act !== blendAct) {
      act.setEffectiveWeight(0);
    }
  });

  if (primAct && blendAct && blendAct !== primAct) {
    const wB = THREE.MathUtils.clamp(blendRatio, 0, 1);
    const wA = 1 - wB;
    primAct.enabled = true;
    primAct.play();
    primAct.setEffectiveWeight(wA);
    blendAct.enabled = true;
    blendAct.play();
    blendAct.setEffectiveWeight(wB);
  } else if (primAct) {
    primAct.enabled = true;
    primAct.play();
    primAct.setEffectiveWeight(1.0);
  }

  rig.mixer.update(dt);
  return true;
}

/**
 * Generates smooth AAA procedural skeletal mocap animation clips for CharacterRig3D.
 * Creates walk, run, sneak, celebrate, idle, fly, jump, dance, wave, talk, sit_bench, push_branch, & inspect clips.
 * CRITICAL: Uses QuaternionKeyframeTrack on .quaternion to prevent Euler order corruption!
 */
export function buildProceduralSkeletalClips(rig: CharacterRig3D): THREE.AnimationClip[] {
  rig.bodyGroup.name = rig.bodyGroup.name || "rig_body";
  rig.headGroup.name = rig.headGroup.name || "rig_head";
  rig.leftArmPivot.name = rig.leftArmPivot.name || "rig_arm_l";
  rig.rightArmPivot.name = rig.rightArmPivot.name || "rig_arm_r";
  rig.leftLegPivot.name = rig.leftLegPivot.name || "rig_leg_l";
  rig.rightLegPivot.name = rig.rightLegPivot.name || "rig_leg_r";

  // 1. Walk Cycle (1.0s loop)
  const walkTimes = [0.0, 0.25, 0.5, 0.75, 1.0];
  const walkTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      walkTimes,
      [0, 0, 0, 0, 0.04, 0, 0, 0, 0, 0, 0.04, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftLegPivot.name}.quaternion`,
      walkTimes,
      eulerToQuatArray([0, 0, 0, 0.48, 0, 0, 0, 0, 0, -0.48, 0, 0, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightLegPivot.name}.quaternion`,
      walkTimes,
      eulerToQuatArray([0, 0, 0, -0.48, 0, 0, 0, 0, 0, 0.48, 0, 0, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      walkTimes,
      eulerToQuatArray([0, 0, 0, -0.42, 0, 0.05, 0, 0, 0, 0.42, 0, 0.05, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      walkTimes,
      eulerToQuatArray([0, 0, 0, 0.42, 0, -0.05, 0, 0, 0, -0.42, 0, -0.05, 0, 0, 0])
    ),
  ];
  const walkClip = new THREE.AnimationClip("walk", 1.0, walkTracks);

  // 2. Run Sprint Cycle (0.65s dynamic loop)
  const runTimes = [0.0, 0.16, 0.32, 0.48, 0.65];
  const runTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      runTimes,
      [0, 0, 0.05, 0, 0.08, 0.05, 0, 0, 0.05, 0, 0.08, 0.05, 0, 0, 0.05]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftLegPivot.name}.quaternion`,
      runTimes,
      eulerToQuatArray([0, 0, 0, 0.82, 0, 0, 0, 0, 0, -0.75, 0, 0, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightLegPivot.name}.quaternion`,
      runTimes,
      eulerToQuatArray([0, 0, 0, -0.75, 0, 0, 0, 0, 0, 0.82, 0, 0, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      runTimes,
      eulerToQuatArray([0, 0, 0.1, -0.78, 0, 0.1, 0, 0, 0.1, 0.65, 0, 0.1, 0, 0, 0.1])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      runTimes,
      eulerToQuatArray([0, 0, -0.1, 0.65, 0, -0.1, 0, 0, -0.1, -0.78, 0, -0.1, 0, 0, -0.1])
    ),
  ];
  const runClip = new THREE.AnimationClip("run", 0.65, runTracks);

  // 3. Sneak / Stealth Stalk (1.4s loop)
  const sneakTimes = [0.0, 0.35, 0.7, 1.05, 1.4];
  const sneakTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      sneakTimes,
      [0, -0.12, 0, 0, -0.14, 0, 0, -0.12, 0, 0, -0.14, 0, 0, -0.12, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftLegPivot.name}.quaternion`,
      sneakTimes,
      eulerToQuatArray([0, 0, 0, 0.35, 0, 0, 0, 0, 0, -0.35, 0, 0, 0, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightLegPivot.name}.quaternion`,
      sneakTimes,
      eulerToQuatArray([0, 0, 0, -0.35, 0, 0, 0, 0, 0, 0.35, 0, 0, 0, 0, 0])
    ),
  ];
  const sneakClip = new THREE.AnimationClip("sneak", 1.4, sneakTracks);

  // 4. Celebrate Victory (1.2s loop)
  const cheerTimes = [0.0, 0.3, 0.6, 0.9, 1.2];
  const cheerTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      cheerTimes,
      [0, 0, 0, 0, 0.28, 0, 0, 0.02, 0, 0, 0.28, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      cheerTimes,
      eulerToQuatArray([0, 0, 0.2, 0, 0, 2.2, 0, 0, 1.8, 0, 0, 2.4, 0, 0, 0.2])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      cheerTimes,
      eulerToQuatArray([0, 0, -0.2, 0, 0, -2.2, 0, 0, -1.8, 0, 0, -2.4, 0, 0, -0.2])
    ),
  ];
  const celebrateClip = new THREE.AnimationClip("celebrate", 1.2, cheerTracks);

  // 5. Idle Breathing (2.0s loop)
  const idleTimes = [0.0, 1.0, 2.0];
  const idleTracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      idleTimes,
      [0, 0, 0, 0, 0.015, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.headGroup.name}.quaternion`,
      idleTimes,
      eulerToQuatArray([0, 0, 0, 0.04, 0.03, 0, 0, 0, 0])
    ),
  ];
  const idleClip = new THREE.AnimationClip("idle", 2.0, idleTracks);

  // 6. Jump Arc (1.0s loop)
  const jumpTimes = [0.0, 0.2, 0.5, 0.8, 1.0];
  const jumpClip = new THREE.AnimationClip("jump", 1.0, [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      jumpTimes,
      [0, 0, 0, 0, -0.08, 0, 0, 0.55, 0, 0, 0.04, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      jumpTimes,
      eulerToQuatArray([0, 0, 0.15, 0.3, 0, 0.3, -0.35, 0, 2.1, 0, 0, 0.4, 0, 0, 0.15])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      jumpTimes,
      eulerToQuatArray([0, 0, -0.15, 0.3, 0, -0.3, -0.35, 0, -2.1, 0, 0, -0.4, 0, 0, -0.15])
    ),
  ]);

  // 7. Dance / Whimsical Jig (1.2s loop)
  const danceTimes = [0.0, 0.3, 0.6, 0.9, 1.2];
  const danceClip = new THREE.AnimationClip("dance", 1.2, [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      danceTimes,
      [0, 0, 0, 0, 0.12, 0, 0, 0.02, 0, 0, 0.12, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      danceTimes,
      eulerToQuatArray([0, 0, 0.9, 0.15, 0, 1.4, 0, 0, 0.7, -0.25, 0, 1.5, 0, 0, 0.9])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      danceTimes,
      eulerToQuatArray([0, 0, -0.9, -0.15, 0, -1.5, 0, 0, -0.7, 0.25, 0, -1.4, 0, 0, -0.9])
    ),
  ]);

  // 8. Wave Greeting (1.2s loop)
  const waveTimes = [0.0, 0.3, 0.6, 0.9, 1.2];
  const waveClip = new THREE.AnimationClip("wave", 1.2, [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      waveTimes,
      [0, 0, 0, 0, 0.03, 0, 0, 0, 0, 0, 0.03, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      waveTimes,
      eulerToQuatArray([0, 0, 2.2, 0, 0, 2.55, 0, 0, 2.15, 0, 0, 2.55, 0, 0, 2.2])
    ),
  ]);

  // 9. Talk Conversational Gestures (1.6s loop)
  const talkTimes = [0.0, 0.4, 0.8, 1.2, 1.6];
  const talkClip = new THREE.AnimationClip("talk", 1.6, [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      talkTimes,
      [0, 0, 0, 0, 0.02, 0, 0, 0, 0, 0, 0.02, 0, 0, 0, 0]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      talkTimes,
      eulerToQuatArray([-0.2, 0, 0.12, -0.48, 0.1, 0.25, -0.25, 0, 0.1, -0.4, 0, 0.2, -0.2, 0, 0.12])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      talkTimes,
      eulerToQuatArray([-0.25, 0, -0.12, -0.52, -0.1, -0.28, -0.3, 0, -0.15, -0.45, 0, -0.2, -0.25, 0, -0.12])
    ),
  ]);

  // 10. Fly Gliding & Wing Stroke (0.9s loop)
  const flyTimes = [0.0, 0.22, 0.45, 0.68, 0.9];
  const flyClip = new THREE.AnimationClip("fly", 0.9, [
    new THREE.QuaternionKeyframeTrack(
      `${rig.bodyGroup.name}.quaternion`,
      flyTimes,
      eulerToQuatArray([0.24, 0, 0, 0.28, 0, 0, 0.24, 0, 0, 0.28, 0, 0, 0.24, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      flyTimes,
      eulerToQuatArray([-0.4, 0, 0.8, -0.6, 0, 1.4, -0.4, 0, 0.8, -0.2, 0, 0.2, -0.4, 0, 0.8])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      flyTimes,
      eulerToQuatArray([-0.4, 0, -0.8, -0.6, 0, -1.4, -0.4, 0, -0.8, -0.2, 0, -0.2, -0.4, 0, -0.8])
    ),
  ]);

  // 11. Sit Bench Posture (2.0s loop)
  const sitTimes = [0.0, 1.0, 2.0];
  const sitClip = new THREE.AnimationClip("sit_bench", 2.0, [
    new THREE.VectorKeyframeTrack(
      `${rig.bodyGroup.name}.position`,
      sitTimes,
      [0, -0.22, 0.04, 0, -0.21, 0.04, 0, -0.22, 0.04]
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftLegPivot.name}.quaternion`,
      sitTimes,
      eulerToQuatArray([-1.42, 0, 0, -1.36, 0, 0, -1.42, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightLegPivot.name}.quaternion`,
      sitTimes,
      eulerToQuatArray([-1.36, 0, 0, -1.42, 0, 0, -1.36, 0, 0])
    ),
  ]);

  // 12. Push Obstacle / Strain (1.2s loop)
  const pushTimes = [0.0, 0.3, 0.6, 0.9, 1.2];
  const pushClip = new THREE.AnimationClip("push_branch", 1.2, [
    new THREE.QuaternionKeyframeTrack(
      `${rig.bodyGroup.name}.quaternion`,
      pushTimes,
      eulerToQuatArray([0.42, 0, 0, 0.56, 0, 0, 0.44, 0, 0, 0.56, 0, 0, 0.42, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      pushTimes,
      eulerToQuatArray([-1.35, 0, 0, -1.62, 0, 0, -1.38, 0, 0, -1.62, 0, 0, -1.35, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      pushTimes,
      eulerToQuatArray([-1.35, 0, 0, -1.62, 0, 0, -1.38, 0, 0, -1.62, 0, 0, -1.35, 0, 0])
    ),
  ]);

  // 13. Inspect / Examine Object (1.8s loop)
  const inspectTimes = [0.0, 0.45, 0.9, 1.35, 1.8];
  const inspectClip = new THREE.AnimationClip("inspect", 1.8, [
    new THREE.QuaternionKeyframeTrack(
      `${rig.bodyGroup.name}.quaternion`,
      inspectTimes,
      eulerToQuatArray([0.22, 0, 0, 0.28, 0.08, 0, 0.24, -0.08, 0, 0.28, 0.05, 0, 0.22, 0, 0])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.leftArmPivot.name}.quaternion`,
      inspectTimes,
      eulerToQuatArray([-0.75, 0.2, 0.15, -0.9, 0.25, 0.2, -0.8, 0.2, 0.15, -0.88, 0.25, 0.18, -0.75, 0.2, 0.15])
    ),
    new THREE.QuaternionKeyframeTrack(
      `${rig.rightArmPivot.name}.quaternion`,
      inspectTimes,
      eulerToQuatArray([-0.75, -0.2, -0.15, -0.88, -0.25, -0.2, -0.8, -0.2, -0.15, -0.9, -0.25, -0.18, -0.75, -0.2, -0.15])
    ),
  ]);

  return [
    walkClip,
    runClip,
    sneakClip,
    celebrateClip,
    idleClip,
    jumpClip,
    danceClip,
    waveClip,
    talkClip,
    flyClip,
    sitClip,
    pushClip,
    inspectClip,
  ];
}

/**
 * Initializes and binds Three.js AnimationMixer to CharacterRig3D.
 */
export function setupSkeletalLocomotion(rig: CharacterRig3D): void {
  // Attach Pixar radial irises, cornea clearcoat catchlights, eyebrows, & tongue/teeth mouth detail across all animal rigs
  enhancePixarAnimalFaceRig(rig);
  if (rig.blinkOffset === undefined) {
    const seed = computeDeterministicHash(rig.root.name || rig.root.uuid || "animal_rig");
    rig.blinkOffset = (seed % 41) * 0.11;
    rig.blinkPeriod = 2.8 + ((seed % 18) * 0.1);
  }
  if (rig.mixer && rig.actions && rig.actions.size > 0) return;

  const mixer = new THREE.AnimationMixer(rig.root);
  const actions = new Map<string, THREE.AnimationAction>();
  const clips = rig.skeletalClips && rig.skeletalClips.length > 0
    ? rig.skeletalClips
    : buildProceduralSkeletalClips(rig);

  clips.forEach((clip) => {
    const act = mixer.clipAction(clip);
    act.setLoop(THREE.LoopRepeat, Infinity);
    actions.set(clip.name.toLowerCase(), act);
  });

  rig.mixer = mixer;
  rig.actions = actions;
  rig.skeletalClips = clips;

  const defaultAction = actions.get("idle") || actions.get("walk");
  if (defaultAction) {
    defaultAction.play();
    rig.activeActionName = "idle";
  }
}

/**
 * Smoothly cross-fades between skeletal mocap locomotion actions.
 */
export function playSkeletalAction(
  rig: CharacterRig3D,
  actionName: string,
  crossFadeDuration: number = 0.25
): boolean {
  if (!rig.mixer || !rig.actions) {
    setupSkeletalLocomotion(rig);
  }
  if (!rig.mixer || !rig.actions) return false;

  const cleanName = (actionName || "idle").toLowerCase();
  let targetAction = rig.actions.get(cleanName);
  if (!targetAction) {
    if (cleanName.includes("walk") || cleanName.includes("explore") || cleanName.includes("step") || cleanName === "bridge_cross") {
      targetAction = rig.actions.get("walk");
    } else if (cleanName.includes("run") || cleanName.includes("sprint") || cleanName.includes("dash")) {
      targetAction = rig.actions.get("run");
    } else if (cleanName.includes("sneak") || cleanName.includes("crouch") || cleanName.includes("stalk")) {
      targetAction = rig.actions.get("sneak");
    } else if (cleanName.includes("jump") || cleanName.includes("leap")) {
      targetAction = rig.actions.get("jump") || rig.actions.get("celebrate");
    } else if (cleanName.includes("dance") || cleanName.includes("twirl") || cleanName.includes("jig")) {
      targetAction = rig.actions.get("dance") || rig.actions.get("celebrate");
    } else if (cleanName.includes("wave")) {
      targetAction = rig.actions.get("wave") || rig.actions.get("celebrate");
    } else if (cleanName.includes("fly") || cleanName.includes("glide")) {
      targetAction = rig.actions.get("fly") || rig.actions.get("idle");
    } else if (cleanName.includes("sit_bench") || cleanName === "sit") {
      targetAction = rig.actions.get("sit_bench") || rig.actions.get("idle");
    } else if (cleanName.includes("push")) {
      targetAction = rig.actions.get("push_branch") || rig.actions.get("idle");
    } else if (cleanName.includes("inspect") || cleanName.includes("examine")) {
      targetAction = rig.actions.get("inspect") || rig.actions.get("idle");
    } else if (cleanName.includes("talk") || cleanName.includes("balcony") || cleanName.includes("flower")) {
      targetAction = rig.actions.get("talk") || rig.actions.get("idle");
    } else if (cleanName.includes("cheer") || cleanName.includes("celebrat")) {
      targetAction = rig.actions.get("celebrate");
    } else {
      targetAction = rig.actions.get("idle");
    }
  }

  if (!targetAction) return false;

  rig.actions.forEach((act) => {
    if (act === targetAction) {
      act.enabled = true;
      act.setEffectiveWeight(1.0);
    }
  });

  if (rig.activeActionName && rig.activeActionName !== cleanName) {
    const currentAction = rig.actions.get(rig.activeActionName);
    if (currentAction && currentAction !== targetAction) {
      currentAction.enabled = true;
      targetAction.reset().fadeIn(crossFadeDuration).play();
      currentAction.fadeOut(crossFadeDuration);
    } else {
      targetAction.play();
    }
  } else {
    targetAction.play();
  }

  rig.activeActionName = cleanName;
  return true;
}

export function buildCartoonCharacter3D(char?: Partial<Character> | null): CharacterRig3D {
  // Check if character uses a custom 3D model (.glb / .gltf)
  if (char?.is_custom_model || char?.model_3d_url || char?.custom_model_data) {
    const cacheKey = char.id || char.model_3d_url || "custom_model_active";
    const cached = getCachedCustomModel(cacheKey);
    if (cached) {
      return buildCustomModelRigAdapter(cached.clone());
    }

    // Create custom rig with stylized capsule placeholder while loading/parsing
    const placeholder = new THREE.Group();
    placeholder.name = "custom_model_placeholder";
    const bodyBox = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.65, 8, 16),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(resolveColorName(char?.primary_color, "#6366F1")),
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    bodyBox.position.y = 0.65;
    bodyBox.castShadow = true;
    placeholder.add(bodyBox);

    const rig = buildCustomModelRigAdapter(placeholder);

    const source = char.custom_model_data || char.model_3d_url;
    if (typeof window !== "undefined" && source) {
      parseCustomGLBModel(source)
        .then((normalizedGroup) => {
          cacheCustomModel(cacheKey, normalizedGroup);
          // Swap in normalized custom model
          rig.bodyGroup.remove(placeholder);
          rig.bodyGroup.add(normalizedGroup.clone());
        })
        .catch((err) => {
          console.warn(`[Custom 3D Rig] Could not parse custom GLB model for ${char.name || "character"}:`, err);
        });
    }

    return rig;
  }

  const bodyType = inferBodyType(char);
  const faceShape = char?.face_shape || "oval_hero";
  const eyeStyle = char?.eye_style || (bodyType === "robot" ? "cyber_visor" : bodyType === "child_girl" || bodyType === "princess" || bodyType === "fairy" ? "almond_grace" : "pixar_sparkle");
  const hairStyle = char?.hair_style || (bodyType === "cat" ? "cat_ears_whiskers" : bodyType === "dragon" ? "dragon_horns" : bodyType === "robot" ? "robot_antenna" : bodyType === "child_girl" || bodyType === "princess" ? "long_wavy" : "spiky_hero");
  const outfitStyle = char?.outfit_style || (bodyType === "princess" ? "princess_dress" : bodyType === "wizard" ? "wizard_robe" : bodyType === "superhero" ? "superhero_cape" : bodyType === "astronaut" ? "space_astronaut" : "adventurer_jacket");
  const accType = char?.accessory_type || "none";
  const facialDetail = char?.facial_detail || "rosy_cheeks";
  const expression = char?.expression || "happy";

  const defaultSkin =
    bodyType === "robot" ? "#E2E8F0"
    : bodyType === "dragon" ? "#EF4444"
    : bodyType === "lion_cub" ? "#F59E0B"
    : bodyType === "bird" ? "#38BDF8"
    : bodyType === "cat" ? "#F59E0B"
    : bodyType === "bunny" ? "#F8FAFC"
    : bodyType === "squirrel" ? "#D97706"
    : bodyType === "deer" ? "#C68642"
    : bodyType === "turtle" ? "#22C55E"
    : bodyType === "owl" ? "#92400E"
    : "#FCD5B5";

  const skinHex = char?.skin_tone || defaultSkin;
  const primaryHex = resolveColorName(char?.primary_color, "#2563EB");
  const secondaryHex = resolveColorName(char?.secondary_color, "#F59E0B");
  const hairHex = resolveColorName(char?.hair_color, "#7A4428");
  const eyeHex = resolveColorName(char?.eye_color, "#2563EB");

  // ── Animal Kingdom 35 Dedicated Biological Sculpt Rigs ──

  // 1. Little Lion
  if (bodyType === "lion_cub" || bodyType === "lion" || bodyType === "little_lion") {
    const furColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#FBBF24");
    const muzzleColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF3C7";
    const rig = buildLionCubRigData({ furColor, muzzleColor, bellyColor: muzzleColor, eyeColor: eyeHex || "#B45309", scale: 1.1 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 2. Funny Rabbit
  if (bodyType === "bunny" || bodyType === "rabbit" || bodyType === "funny_rabbit") {
    const furColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#F8FAFC");
    const bellyColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF9C3";
    const rig = buildBunnyRigData({ furColor, bellyColor, innerEarColor: "#FDA4AF", eyeColor: eyeHex || "#38BDF8", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 3. Baby Elephant
  if (bodyType === "baby_elephant" || bodyType === "elephant") {
    const rig = buildElephantRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#94A3B8"), earColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#CBD5E1", eyeColor: eyeHex || "#1E3A8A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 4. Smart Fox
  if (bodyType === "smart_fox" || bodyType === "fox") {
    const rig = buildFoxRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#EA580C"), whiteColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#FFFFFF", eyeColor: eyeHex || "#15803D", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 5. Little Panda
  if (bodyType === "little_panda" || bodyType === "panda") {
    const rig = buildPandaRigData({ eyeColor: eyeHex || "#1E293B", scale: 1.1 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 6. Baby Dinosaur
  if (bodyType === "baby_dinosaur" || bodyType === "dinosaur") {
    const dinoSkin = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#22C55E");
    const dinoBelly = secondaryHex !== "#F59E0B" ? secondaryHex : new THREE.Color(dinoSkin).lerp(new THREE.Color("#FEF08A"), 0.55).getStyle();
    const rig = buildDinosaurRigData({ skinColor: dinoSkin, bellyColor: dinoBelly, plateColor: new THREE.Color(dinoSkin).multiplyScalar(0.7).getStyle(), eyeColor: eyeHex || "#2563EB", scale: 1.15 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 7. Naughty Monkey
  if (bodyType === "naughty_monkey" || bodyType === "monkey") {
    const furColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#78350F");
    const faceColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FDE68A";
    const rig = buildMonkeyRigData({ furColor, faceColor, eyeColor: eyeHex || "#1E293B", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 8. Cute Bear
  if (bodyType === "cute_bear" || bodyType === "bear") {
    const furColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#78350F");
    const bellyColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF3C7";
    const rig = buildBearRigData({ furColor, bellyColor, snoutColor: bellyColor, eyeColor: eyeHex || "#1E3A8A", scale: 1.15 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 9. Baby Tiger
  if (bodyType === "baby_tiger" || bodyType === "tiger") {
    const rig = buildTigerRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#F97316"), stripeColor: "#1E293B", eyeColor: eyeHex || "#059669", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 10. Magical Dragon
  if (bodyType === "magical_dragon" || bodyType === "dragon") {
    const rig = buildDragonRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#8B5CF6"), eyeColor: eyeHex || "#F59E0B", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 11. Little Giraffe
  if (bodyType === "little_giraffe" || bodyType === "giraffe") {
    const rig = buildGiraffeRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#FBBF24"), spotColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#B45309", eyeColor: eyeHex || "#78350F", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 12. Baby Zebra
  if (bodyType === "baby_zebra" || bodyType === "zebra") {
    const rig = buildZebraRigData({ coatColor: char?.skin_tone || "#FFFFFF", stripeColor: "#0F172A", eyeColor: eyeHex || "#3B82F6", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 13. Funny Hippo
  if (bodyType === "funny_hippo" || bodyType === "hippo") {
    const rig = buildHippoRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#A855F7"), eyeColor: eyeHex || "#1E1B4B", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 14. Cute Squirrel
  if (bodyType === "cute_squirrel" || bodyType === "squirrel") {
    const rig = buildSquirrelRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#D97706"), bellyColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF3C7", eyeColor: eyeHex || "#451A03", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 15. Baby Deer
  if (bodyType === "baby_deer" || bodyType === "deer") {
    const rig = buildDeerRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#B45309"), spotColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF3C7", eyeColor: eyeHex || "#1E3A8A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 16. Little Wolf
  if (bodyType === "little_wolf" || bodyType === "wolf") {
    const rig = buildWolfRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#64748B"), ruffColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#E2E8F0", eyeColor: eyeHex || "#F59E0B", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 17. Baby Penguin
  if (bodyType === "baby_penguin" || bodyType === "penguin") {
    const rig = buildPenguinRigData({ eyeColor: eyeHex || "#38BDF8", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 18. Funny Duckling
  if (bodyType === "funny_duckling" || bodyType === "duckling" || bodyType === "duck") {
    const rig = buildDucklingRigData({ eyeColor: eyeHex || "#1E3A8A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 19. Little Koala
  if (bodyType === "little_koala" || bodyType === "koala") {
    const rig = buildKoalaRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#94A3B8"), eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 20. Baby Kangaroo
  if (bodyType === "baby_kangaroo" || bodyType === "kangaroo") {
    const rig = buildKangarooRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#D97706"), eyeColor: eyeHex || "#3B82F6", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 21. Cute Hedgehog
  if (bodyType === "cute_hedgehog" || bodyType === "hedgehog") {
    const rig = buildHedgehogRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#FDE047"), quillColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#78350F", eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 22. Little Turtle
  if (bodyType === "little_turtle" || bodyType === "turtle") {
    const rig = buildTurtleRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#22C55E"), shellColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#15803D", eyeColor: eyeHex || "#065F46", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 23. Baby Crocodile
  if (bodyType === "baby_crocodile" || bodyType === "crocodile") {
    const rig = buildCrocodileRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#16A34A"), eyeColor: eyeHex || "#EAB308", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 24. Funny Frog
  if (bodyType === "funny_frog" || bodyType === "frog") {
    const rig = buildFrogRigData({ skinColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#22C55E"), eyeColor: eyeHex || "#15803D", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 25. Magical Unicorn
  if (bodyType === "magical_unicorn" || bodyType === "unicorn") {
    const rig = buildUnicornRigData({ coatColor: char?.skin_tone || "#FFFFFF", maneColor: hairHex || "#EC4899", eyeColor: eyeHex || "#A855F7", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 26. Baby Owl
  if (bodyType === "baby_owl" || bodyType === "owl") {
    const rig = buildOwlRigData({ featherColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#92400E"), eyeColor: eyeHex || "#F59E0B", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 27. Little Raccoon
  if (bodyType === "little_raccoon" || bodyType === "raccoon") {
    const rig = buildRaccoonRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#64748B"), eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 28. Cute Sheep
  if (bodyType === "cute_sheep" || bodyType === "sheep") {
    const rig = buildSheepRigData({ fleeceColor: char?.skin_tone || "#F8FAFC", eyeColor: eyeHex || "#1E3A8A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 29. Baby Goat
  if (bodyType === "baby_goat" || bodyType === "goat") {
    const rig = buildGoatRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#FEF3C7"), eyeColor: eyeHex || "#78350F", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 30. Little Horse
  if (bodyType === "little_horse" || bodyType === "horse") {
    const rig = buildHorseRigData({ coatColor: char?.skin_tone || "#92400E", maneColor: hairHex || "#451A03", saddleColor: primaryHex || "#B45309", trimColor: secondaryHex || "#F59E0B" });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 31. Baby Camel
  if (bodyType === "baby_camel" || bodyType === "camel") {
    const rig = buildCamelRigData({ coatColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#D97706"), eyeColor: eyeHex || "#78350F", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 32. Funny Chicken
  if (bodyType === "funny_chicken" || bodyType === "chicken") {
    const rig = buildChickenRigData({ featherColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#FBBF24"), eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 33. Little Otter
  if (bodyType === "little_otter" || bodyType === "otter") {
    const rig = buildOtterRigData({ furColor: char?.skin_tone || (primaryHex !== "#2563EB" ? primaryHex : "#78350F"), eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 34. Baby Seal
  if (bodyType === "baby_seal" || bodyType === "seal") {
    const rig = buildSealRigData({ skinColor: char?.skin_tone || "#F8FAFC", eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // 35. Rainbow Parrot
  if (bodyType === "rainbow_parrot" || bodyType === "parrot") {
    const rig = buildRainbowParrotRigData({ eyeColor: eyeHex || "#0F172A", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  // ── Secondary Animal Rigs & Companions ──
  if (bodyType === "chameleon") {
    const rig = buildChameleonRigData(1.15, char?.skin_tone || primaryHex || "#22C55E", secondaryHex || "#10B981");
    setupSkeletalLocomotion(rig);
    return rig;
  }

  if (bodyType === "pterodactyl") {
    const pteroSkin = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#38BDF8");
    const rig = buildPterodactylRigData({ bodyColor: pteroSkin, wingColor: secondaryHex !== "#F59E0B" ? secondaryHex : "#7DD3FC", beakColor: "#F59E0B", eyeColor: eyeHex || "#1E3A8A", scale: 1.1 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  if (bodyType === "dog") {
    const coatColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#D97706");
    const patchColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FEF3C7";
    const rig = buildDogPuppyRigData({ coatColor, patchColor, muzzleColor: patchColor, eyeColor: eyeHex || "#1E3A8A", scale: 1.1 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  if (bodyType === "cat") {
    const coatColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#F97316");
    const bellyColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#FFFBEB";
    const rig = buildCatKittenRigData({ coatColor, bellyColor, muzzleColor: bellyColor, eyeColor: eyeHex || "#10B981", scale: 1.05 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  if (bodyType === "bird") {
    const featherColor = char?.skin_tone && char.skin_tone !== "#FCD5B5" ? char.skin_tone : (primaryHex !== "#2563EB" ? primaryHex : "#0284C7");
    const wingColor = secondaryHex !== "#F59E0B" ? secondaryHex : "#38BDF8";
    const rig = buildBirdRigData({ featherColor, wingColor, bellyColor: "#FEF08A", beakColor: "#F59E0B", eyeColor: eyeHex || "#0F172A", scale: 1.0 });
    setupSkeletalLocomotion(rig);
    return rig;
  }

  const isChibi = bodyType === "chibi_hero" || faceShape === "chibi_sweet";
  const isTeen = bodyType === "teen_hero" || bodyType === "superhero";
  const isSlimFemale = bodyType === "child_girl" || bodyType === "princess" || bodyType === "fairy";
  const isRapunzel =
    (char?.id || "").includes("rapunzel") ||
    hairStyle === "rapunzel_braid" ||
    (char?.name || "").toLowerCase().includes("rapunzel");
  const isFlynn =
    (char?.id || "").includes("flynn") ||
    hairStyle === "flynn_charm" ||
    (char?.name || "").toLowerCase().includes("flynn");

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const warmSkinHex =
    bodyType === "robot" || bodyType === "dragon" || bodyType === "cat" || bodyType === "bunny" || bodyType === "squirrel" || bodyType === "deer" || bodyType === "turtle" || bodyType === "owl" || bodyType === "lion_cub" || bodyType === "bird"
      ? skinHex
      : new THREE.Color(skinHex).lerp(new THREE.Color("#F3B491"), 0.35).getStyle();

  const skinTex = createSkinFaceTexture(warmSkinHex, isSlimFemale || isChibi, facialDetail === "freckles");
  const skinMat =
    bodyType === "robot"
      ? mat(skinHex, 0.25, 0.65)
      : new THREE.MeshPhysicalMaterial({
          color: "#FFFFFF",
          map: skinTex,
          roughness: 0.56,
          metalness: 0.0,
          sheen: 0.22,
          sheenRoughness: 0.72,
          sheenColor: new THREE.Color("#FDBA74"),
        });
  const fabricBump = createFabricBumpTexture();
  const hairBump = createHairStrandBumpTexture();

  const skinSolidMat = mat(warmSkinHex, 0.54, 0.02);
  const primaryMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    roughness: 0.50,
    metalness: 0.05,
    ...(fabricBump ? { bumpMap: fabricBump, bumpScale: 0.008 } : {}),
  });
  const secondaryMat = mat(secondaryHex, 0.34, 0.22);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairHex,
    roughness: isRapunzel ? 0.30 : 0.42,
    metalness: 0.04,
    sheen: 0.82,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(isRapunzel ? "#FEF08A" : "#FFFFFF"),
    ...(hairBump ? { bumpMap: hairBump, bumpScale: 0.012 } : {}),
  });
  const darkPantsMat = mat(isFlynn ? "#3E322C" : "#1E293B", 0.65, 0.05);
  const whiteMat = mat("#FFFFFF", 0.16, 0.02);

  // Body proportions per model type
  const isLionCub = bodyType === "lion_cub";
  const isBird = bodyType === "bird";
  const legLength = isBird ? 0.20 : isLionCub ? 0.28 : isChibi ? 0.24 : isTeen ? 0.43 : isRapunzel ? 0.38 : 0.32;
  const torsoRadius = isBird ? 0.24 : isLionCub ? 0.29 : isSlimFemale ? 0.23 : isTeen ? 0.30 : 0.28;
  const torsoHeight = isBird ? 0.28 : isLionCub ? 0.32 : isChibi ? 0.29 : isTeen ? 0.48 : isRapunzel ? 0.42 : 0.36;
  const hipY = isBird ? 0.44 : isLionCub ? 0.48 : isChibi ? 0.52 : isTeen ? 0.72 : 0.64;
  const torsoY = hipY + torsoHeight * 0.88;
  const shoulderY = torsoY + torsoHeight * 0.54;
  const headY = shoulderY + (isBird ? 0.40 : isLionCub ? 0.48 : isChibi ? 0.47 : 0.54);

  const hairGlowMats: THREE.MeshPhysicalMaterial[] = [hairMat];

  // 1. Two-Segment Articulated Legs (Thigh -> KneePivot -> Shin -> Boot/Slipper)
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, hipY, 0);

    const legColorMat = isBird
      ? mat("#F59E0B", 0.45, 0.08)
      : isLionCub
        ? skinSolidMat
        : outfitStyle === "space_astronaut" ? whiteMat : darkPantsMat;
    const upperLen = legLength * 0.52;
    const lowerLen = legLength * 0.50;
    const legR = isBird ? 0.036 : isLionCub ? 0.088 : isSlimFemale ? 0.080 : 0.096;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(legR, upperLen, 8, 16), legColorMat);
    thigh.position.y = -upperLen * 0.52 - 0.03;
    thigh.castShadow = true;
    pivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -upperLen - 0.08, 0);
    pivot.add(kneePivot);

    const shinMat = isBird ? legColorMat : isLionCub ? skinSolidMat : isFlynn ? mat("#5C3A21", 0.52, 0.06) : isRapunzel ? skinSolidMat : legColorMat;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(legR * 0.88, lowerLen, 8, 14), shinMat);
    shin.position.y = -lowerLen * 0.55;
    shin.castShadow = true;
    kneePivot.add(shin);

    const shoeY = -lowerLen - 0.08;

    if (isBird) {
      // Slender avian talons (3 front spread toes + 1 back talon)
      const birdFoot = new THREE.Group();
      birdFoot.position.set(0, shoeY, 0.02);
      const talonMat = mat("#F59E0B", 0.40, 0.1);
      for (const tox of [-0.035, 0, 0.035]) {
        const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.10, 6), talonMat);
        toe.rotation.x = Math.PI / 2;
        toe.position.set(tox, 0, 0.04);
        birdFoot.add(toe);
      }
      const backTalon = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.07, 6), talonMat);
      backTalon.rotation.x = -Math.PI / 2 + 0.3;
      backTalon.position.set(0, 0, -0.03);
      birdFoot.add(backTalon);
      kneePivot.add(birdFoot);
    } else if (isLionCub) {
      // Soft rounded golden lion cub paw with cream toe pads
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), skinSolidMat);
      paw.scale.set(1.05, 0.65, 1.35);
      paw.position.set(0, shoeY, 0.05);
      paw.castShadow = true;
      kneePivot.add(paw);

      const toePadMat = mat("#FEF3C7", 0.5, 0.0);
      for (const tox of [-0.045, 0, 0.045]) {
        const toePad = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), toePadMat);
        toePad.scale.set(0.9, 0.6, 1.1);
        toePad.position.set(tox, shoeY - 0.015, 0.10);
        kneePivot.add(toePad);
      }
    } else {
      const shoeMat = isFlynn ? mat("#5C3A21", 0.55, 0.08) : isRapunzel ? mat("#A855F7", 0.35, 0.1) : secondaryMat;
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), shoeMat);
      shoe.scale.set(0.92, 0.62, 1.48);
      shoe.position.set(0, shoeY, 0.065);
      shoe.castShadow = true;
      kneePivot.add(shoe);

      if (isFlynn) {
        const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.104, 0.075, 16), mat("#7C4E2D", 0.58, 0.05));
        bootCuff.position.y = -0.02;
        kneePivot.add(bootCuff);
      } else {
        const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.042, 16), whiteMat);
        sole.scale.set(0.92, 1, 1.44);
        sole.position.set(0, shoeY - 0.052, 0.065);
        kneePivot.add(sole);
      }
    }

    return { pivot, kneePivot };
  };

  const leftLegData = makeLeg(isSlimFemale ? -0.14 : -0.16);
  const rightLegData = makeLeg(isSlimFemale ? 0.14 : 0.16);
  const leftLegPivot = leftLegData.pivot;
  const rightLegPivot = rightLegData.pivot;
  const leftKneePivot = leftLegData.kneePivot;
  const rightKneePivot = rightLegData.kneePivot;
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Smooth sculpted Neck & Clavicle Join
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.22, 16), skinSolidMat);
  neck.position.set(0, shoulderY + 0.12, 0.01);
  neck.castShadow = true;
  bodyGroup.add(neck);

  // 2. Torso & Distinct 3D Outfit Geometry
  const torsoBaseMat = isFlynn ? mat("#F8FAFC", 0.62, 0.02) : isLionCub ? skinSolidMat : primaryMat;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(torsoRadius, torsoHeight, 12, 22), torsoBaseMat);
  torso.position.y = torsoY;
  torso.scale.set(isTeen ? 1.12 : isSlimFemale ? 0.94 : 1.03, 1.0, 0.80);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  if (isLionCub) {
    const cubChest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), mat("#FEF3C7", 0.55, 0.02));
    cubChest.scale.set(0.95, 1.25, 0.42);
    cubChest.position.set(0, torsoY + 0.02, torsoRadius * 0.72);
    bodyGroup.add(cubChest);
  } else if (isBird) {
    const birdBreast = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mat("#FBBF24", 0.45, 0.05));
    birdBreast.scale.set(0.90, 1.2, 0.45);
    birdBreast.position.set(0, torsoY + 0.01, torsoRadius * 0.74);
    bodyGroup.add(birdBreast);
  }

  // Outfit-specific 3D geometry
  let capeMesh: THREE.Mesh | undefined;
  if (isFlynn) {
    // Flynn Rider: Contoured Sculpted Slate-Teal Open Vest over Cream Linen Shirt + Diagonal Satchel Strap
    const vestMat = new THREE.MeshPhysicalMaterial({
      color: primaryHex || "#0F766E",
      roughness: 0.52,
      metalness: 0.06,
      sheen: 0.45,
      sheenColor: new THREE.Color("#99F6E4"),
    });
    const leatherMat = mat("#5C3A21", 0.48, 0.14);

    const sculptedVest = new THREE.Mesh(
      createSculptedVestGeometry(torsoRadius, torsoHeight),
      vestMat
    );
    vestMat.side = THREE.DoubleSide;
    sculptedVest.position.set(0, torsoY + 0.01, 0);
    sculptedVest.rotation.y = 0;
    sculptedVest.castShadow = true;
    bodyGroup.add(sculptedVest);

    for (const sx of [-1, 1]) {
      const collarLapel = makeCurvedTube(
        [
          new THREE.Vector3(sx * 0.09, torsoY + 0.04, 0.22),
          new THREE.Vector3(sx * 0.14, shoulderY - 0.01, 0.19),
          new THREE.Vector3(sx * 0.11, shoulderY + 0.05, 0.02),
        ],
        0.042,
        vestMat,
        10
      );
      bodyGroup.add(collarLapel);
    }
    // Shirt V-neck lace ties
    for (const ly of [0.06, 0.12]) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.018), leatherMat);
      tie.position.set(0, torsoY + ly, 0.232);
      bodyGroup.add(tie);
    }
    // Diagonal brown satchel strap across chest + pouch at hip
    const strap = makeCurvedTube(
      [
        new THREE.Vector3(-0.24, shoulderY + 0.04, -0.18),
        new THREE.Vector3(-0.18, shoulderY + 0.04, 0.20),
        new THREE.Vector3(0.05, torsoY - 0.04, 0.265),
        new THREE.Vector3(0.28, hipY + 0.06, 0.16),
      ],
      0.028,
      leatherMat
    );
    const pouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.08, 8, 12), leatherMat);
    pouch.scale.set(1.0, 1.15, 0.85);
    pouch.position.set(0.30, hipY - 0.02, 0.08);
    const pouchFlap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mat("#7C4E2D", 0.5, 0.1));
    pouchFlap.scale.set(1.0, 0.52, 0.9);
    pouchFlap.position.set(0.30, hipY + 0.05, 0.09);
    bodyGroup.add(strap, pouch, pouchFlap);
  } else if (outfitStyle === "princess_dress" || bodyType === "princess") {
    // Layered Tangled-inspired Violet Velvet Corset & Sculpted Pleated Lilac Gown
    const bodiceMat = new THREE.MeshPhysicalMaterial({
      color: primaryHex || "#9333EA",
      roughness: 0.42,
      metalness: 0.04,
      sheen: 0.55,
      sheenColor: new THREE.Color("#F5D0FE"),
      side: THREE.DoubleSide,
    });
    const lilacSkirtMat = new THREE.MeshPhysicalMaterial({
      color: "#C084FC",
      roughness: 0.46,
      metalness: 0.04,
      sheen: 0.60,
      sheenColor: new THREE.Color("#FCE7F3"),
      side: THREE.DoubleSide,
    });
    const pinkLaceMat = mat("#F472B6", 0.32, 0.08);

    const skirtOuter = new THREE.Mesh(
      createPrincessSkirtGeometry(0.21, 0.52, 0.72),
      lilacSkirtMat
    );
    skirtOuter.position.y = hipY - 0.14;
    skirtOuter.castShadow = true;
    skirtOuter.receiveShadow = true;
    bodyGroup.add(skirtOuter);

    const overskirt = new THREE.Mesh(
      createPrincessSkirtGeometry(0.22, 0.42, 0.42),
      bodiceMat
    );
    overskirt.position.y = hipY + 0.04;
    bodyGroup.add(overskirt);

    // Sweetheart corset lacing front panel
    const corsetPanel = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.16, 8, 14), mat("#F5D0FE", 0.45, 0.05));
    corsetPanel.scale.set(1.02, 1.0, 0.30);
    corsetPanel.position.set(0, torsoY - 0.01, torsoRadius * 0.72);
    bodyGroup.add(corsetPanel);
    for (let r = 0; r < 3; r++) {
      const ly = torsoY - 0.08 + r * 0.062;
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.013, 0.016), pinkLaceMat);
      cross1.position.set(0, ly, torsoRadius * 0.79);
      cross1.rotation.z = 0.28;
      const cross2 = cross1.clone();
      cross2.rotation.z = -0.28;
      bodyGroup.add(cross1, cross2);
    }

    const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.022, 10, 36), secondaryMat);
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.y = hipY - 0.49;
    bodyGroup.add(skirtTrim);

    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), mat("#FDE047", 0.15, 0.4, "#FACC15", 0.45));
    chestGem.position.set(0, torsoY + 0.14, torsoRadius * 0.76);
    bodyGroup.add(chestGem);
  } else if (outfitStyle === "wizard_robe" || bodyType === "wizard") {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 24), primaryMat);
    robe.position.y = hipY + 0.04;
    robe.castShadow = true;
    bodyGroup.add(robe);

    const starBelt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 10, 24), secondaryMat);
    starBelt.rotation.x = Math.PI / 2;
    starBelt.position.y = hipY + 0.12;
    bodyGroup.add(starBelt);
  } else if (outfitStyle === "superhero_cape" || bodyType === "superhero") {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), secondaryMat);
    crest.scale.set(1.2, 1.1, 0.4);
    crest.position.set(0, torsoY + 0.08, 0.26);
    bodyGroup.add(crest);

    capeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.85, 0.04),
      mat(secondaryHex, 0.55, 0.05)
    );
    capeMesh.position.set(0, torsoY - 0.08, -0.26);
    capeMesh.rotation.x = 0.18;
    capeMesh.castShadow = true;
    bodyGroup.add(capeMesh);
  } else if (outfitStyle === "space_astronaut" || bodyType === "astronaut") {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.50, 0.22), whiteMat);
    pack.position.set(0, torsoY + 0.04, -0.24);
    pack.castShadow = true;
    bodyGroup.add(pack);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16),
      mat("#22D3EE", 0.15, 0.3, "#22D3EE", 0.85)
    );
    core.rotation.x = Math.PI / 2;
    core.position.set(0, torsoY + 0.08, 0.25);
    bodyGroup.add(core);
  } else if (outfitStyle === "royal_tunic") {
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), secondaryMat);
      pauldron.scale.set(1.2, 0.7, 1.0);
      pauldron.position.set(sx * 0.35, shoulderY + 0.04, 0);
      bodyGroup.add(pauldron);
    }
  } else if (outfitStyle === "detective_coat") {
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.40, 0.45, 20), primaryMat);
    coatSkirt.position.y = hipY + 0.02;
    bodyGroup.add(coatSkirt);
  } else if (outfitStyle === "sporty_hoodie") {
    const hoodBack = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 20, Math.PI), primaryMat);
    hoodBack.rotation.x = Math.PI / 2 + 0.4;
    hoodBack.position.set(0, shoulderY + 0.02, -0.08);
    bodyGroup.add(hoodBack);
  }

  // Collar / Neckline & Belt
  if (!isFlynn && !isRapunzel && !isLionCub && !isBird) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(torsoRadius * 0.80, 0.055, 12, 24), secondaryMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, shoulderY + 0.04, 0.01);
    scarf.castShadow = true;
    bodyGroup.add(scarf);
  }

  if (!isRapunzel && !isLionCub && !isBird) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(torsoRadius * 1.05, torsoRadius * 1.05, 0.07, 24), mat(isFlynn ? "#5C3A21" : "#334155", 0.5, 0.2));
    belt.scale.set(1.03, 1, 0.82);
    belt.position.y = hipY + 0.1;
    bodyGroup.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.05), secondaryMat);
    buckle.position.set(0, hipY + 0.1, torsoRadius * 0.85);
    bodyGroup.add(buckle);
  }

  // Backpack prop on back
  if (accType === "backpack") {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.20), secondaryMat);
    bp.position.set(0, torsoY, -0.26);
    bp.castShadow = true;
    bodyGroup.add(bp);
  }

  // 3. Two-Segment Articulated Arms (Upper Arm -> ElbowPivot -> Forearm -> Sculpted Hand)
  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (torsoRadius + (isSlimFemale ? 0.05 : 0.07)), shoulderY - 0.02, 0);

    const sleeveMat = isBird
      ? mat("#0284C7", 0.45, 0.05)
      : isLionCub
        ? skinSolidMat
        : isFlynn
          ? mat("#F8FAFC", 0.6, 0.02)
          : isRapunzel
            ? mat("#DDA0DD", 0.45, 0.04)
            : primaryMat;

    if (isBird) {
      // Articulated avian wing blade on shoulder pivot
      const upperWing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.16), sleeveMat);
      upperWing.position.set(side * 0.03, -0.09, 0);
      upperWing.rotation.z = -side * 0.18;
      upperWing.castShadow = true;
      pivot.add(upperWing);
    } else if (isRapunzel || outfitStyle === "princess_dress") {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), mat("#C084FC", 0.42, 0.05));
      puff.scale.set(1.0, 1.12, 1.0);
      puff.position.y = -0.04;
      pivot.add(puff);
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 8, 12), sleeveMat);
      upperArm.position.y = -0.14;
      upperArm.castShadow = true;
      pivot.add(upperArm);
    } else if (isFlynn) {
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.15, 8, 14), sleeveMat);
      upperArm.position.y = -0.12;
      upperArm.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.048, 12), sleeveMat);
      cuff.position.y = -0.20;
      pivot.add(upperArm, cuff);
    } else {
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(isLionCub ? 0.080 : isSlimFemale ? 0.064 : 0.074, 0.14, 8, 14), sleeveMat);
      upperArm.position.y = -0.12;
      upperArm.castShadow = true;
      pivot.add(upperArm);
    }

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.22, 0);
    pivot.add(elbowPivot);

    const forearmMat = isBird ? mat("#38BDF8", 0.45, 0.05) : isLionCub ? skinSolidMat : isFlynn ? skinSolidMat : sleeveMat;

    if (isBird) {
      // Articulated flight feathers attached to wing tip (flaps with arm pivot)
      const flightMat1 = mat("#0284C7", 0.45, 0.05);
      const flightMat2 = mat("#38BDF8", 0.45, 0.05);
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.20 + f * 0.03, 0.08), f % 2 === 0 ? flightMat1 : flightMat2);
        feather.position.set(side * (0.02 + f * 0.025), -0.08 - f * 0.035, -f * 0.025);
        feather.rotation.z = -side * (0.25 + f * 0.12);
        feather.castShadow = true;
        elbowPivot.add(feather);
      }
    } else if (isLionCub) {
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.13, 8, 12), forearmMat);
      forearm.position.y = -0.08;
      forearm.castShadow = true;
      elbowPivot.add(forearm);

      // Cute golden cub front paw
      const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinSolidMat);
      frontPaw.scale.set(1.0, 0.75, 1.25);
      frontPaw.position.set(0, -0.18, 0.03);
      frontPaw.castShadow = true;
      elbowPivot.add(frontPaw);

      const toeMat = mat("#FEF3C7", 0.5, 0.0);
      for (const tox of [-0.032, 0, 0.032]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), toeMat);
        toe.position.set(tox, -0.185, 0.08);
        elbowPivot.add(toe);
      }
    } else {
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(isSlimFemale ? 0.052 : 0.060, 0.14, 8, 12), forearmMat);
      forearm.position.y = -0.09;
      forearm.castShadow = true;
      elbowPivot.add(forearm);

      const hand = createSculptedHand(side, skinSolidMat, isSlimFemale ? 0.95 : 1.06);
      hand.position.y = -0.20;
      elbowPivot.add(hand);
    }

    // Magic wand in right hand
    if (side === 1 && (accType === "magic_wand" || (char?.signature_accessory || "").toLowerCase().includes("wand"))) {
      const wandStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 10), mat("#78350F", 0.4, 0.1));
      wandStick.rotation.x = Math.PI / 2.3;
      wandStick.position.set(0.02, -0.22, 0.18);
      elbowPivot.add(wandStick);

      const wandStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        mat("#FDE047", 0.1, 0.3, "#FACC15", 0.85)
      );
      wandStar.position.set(0.02, -0.25, 0.38);
      elbowPivot.add(wandStar);
    }

    // Hand attachment socket for props
    const socket = new THREE.Group();
    socket.name = side === 1 ? "socketHandR" : "socketHandL";
    socket.position.set(0, -0.22, 0.05);
    elbowPivot.add(socket);

    return { pivot, elbowPivot, socket };
  };

  const leftArmData = makeArm(-1);
  const rightArmData = makeArm(1);
  const leftArmPivot = leftArmData.pivot;
  const rightArmPivot = rightArmData.pivot;
  const leftElbowPivot = leftArmData.elbowPivot;
  const rightElbowPivot = rightArmData.elbowPivot;
  const socketHandL = leftArmData.socket;
  const socketHandR = rightArmData.socket;
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Body sockets for props, accessories & mounting
  const socketBack = new THREE.Group();
  socketBack.name = "socketBack";
  socketBack.position.set(0, shoulderY - 0.05, -0.20);
  bodyGroup.add(socketBack);

  const socketPelvis = new THREE.Group();
  socketPelvis.name = "socketPelvis";
  socketPelvis.position.set(0, hipY, 0);
  bodyGroup.add(socketPelvis);

  // Optional glowing hand lantern attached to right forearm/hand (shown during hold_lantern)
  const handLantern = new THREE.Group();
  handLantern.position.set(0.04, -0.24, 0.20);
  handLantern.visible = false;
  const hlHandle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 6, 12, Math.PI), mat("#F59E0B", 0.3, 0.6));
  hlHandle.position.y = 0.08;
  const hlBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.075, 0.16, 12),
    mat("#FDE047", 0.2, 0.1, "#FBBF24", 0.95, true, 0.88)
  );
  const hlCoreFlower = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.042, 0),
    mat("#38BDF8", 0.1, 0.2, "#60A5FA", 1.2)
  );
  handLantern.add(hlHandle, hlBody, hlCoreFlower);
  rightElbowPivot.add(handLantern);

  // Wings (Fairy / Dragon)
  let wingsGroup: THREE.Group | undefined;
  if (bodyType === "fairy" || bodyType === "dragon" || (char?.signature_accessory || "").toLowerCase().includes("wing")) {
    wingsGroup = new THREE.Group();
    wingsGroup.position.set(0, torsoY + 0.1, -0.25);
    const isFairy = bodyType === "fairy";
    const wingMat = new THREE.MeshStandardMaterial({
      color: isFairy ? "#A5F3FC" : secondaryHex,
      transparent: true,
      opacity: isFairy ? 0.65 : 0.95,
      roughness: 0.2,
      emissive: isFairy ? "#38BDF8" : "#000000",
      emissiveIntensity: 0.38,
    });
    const lWing = new THREE.Mesh(new THREE.SphereGeometry(isFairy ? 0.42 : 0.38, 14, 12), wingMat);
    lWing.scale.set(1.25, 0.78, 0.10);
    lWing.position.set(-0.38, 0.14, 0);
    lWing.rotation.z = 0.42;

    const rWing = lWing.clone();
    rWing.position.set(0.38, 0.14, 0);
    rWing.rotation.z = -0.42;
    wingsGroup.add(lWing, rWing);

    if (isFairy) {
      const lLower = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), wingMat);
      lLower.scale.set(1.1, 0.7, 0.09);
      lLower.position.set(-0.28, -0.12, 0);
      lLower.rotation.z = -0.3;
      const rLower = lLower.clone();
      rLower.position.set(0.28, -0.12, 0);
      rLower.rotation.z = 0.3;
      wingsGroup.add(lLower, rLower);
    }
    bodyGroup.add(wingsGroup);
  }

  // Tail (Cat / Dragon / Bunny / Squirrel / Deer / Lion Cub / Bird)
  let tailGroup: THREE.Group | undefined;
  if (bodyType === "cat" || bodyType === "dragon" || bodyType === "bunny" || bodyType === "squirrel" || bodyType === "deer" || bodyType === "lion_cub" || bodyType === "bird") {
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, hipY + 0.04, -0.26);
    if (bodyType === "bunny") {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), whiteMat);
      puff.position.set(0, 0.04, -0.05);
      tailGroup.add(puff);
    } else if (bodyType === "squirrel") {
      const sTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.54, 10, 16), mat("#D97706", 0.65, 0.0));
      sTail.rotation.x = 0.85;
      sTail.position.set(0, 0.28, -0.15);
      tailGroup.add(sTail);
    } else if (bodyType === "deer") {
      const deerTail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), mat("#C68642", 0.6, 0.0));
      deerTail.rotation.x = -0.55;
      deerTail.position.set(0, 0.04, -0.05);
      tailGroup.add(deerTail);
    } else if (bodyType === "lion_cub") {
      // Swishing lion cub tail with fluffy tuft
      const tailMat = skinSolidMat;
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.42, 8, 12), tailMat);
      tail.rotation.x = -0.75;
      tail.position.set(0, 0.12, -0.18);
      tailGroup.add(tail);

      const tuftMat = mat("#B45309", 0.65, 0.02);
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), tuftMat);
      tuft.scale.set(1.0, 1.4, 0.9);
      tuft.position.set(0, 0.28, -0.32);
      tailGroup.add(tuft);
    } else if (bodyType === "bird") {
      // Fan tail feathers
      const featherMat1 = mat("#0284C7", 0.45, 0.05);
      const featherMat2 = mat("#38BDF8", 0.45, 0.05);
      for (let f = -1; f <= 1; f++) {
        const feather = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.02), f === 0 ? featherMat1 : featherMat2);
        feather.position.set(f * 0.06, 0.08, -0.10);
        feather.rotation.set(-0.65, 0, f * 0.22);
        tailGroup.add(feather);
      }
    } else {
      const tailMat = bodyType === "dragon" ? secondaryMat : skinMat;
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.48, 8, 12), tailMat);
      tail.rotation.x = -0.95;
      tail.position.set(0, 0.08, -0.22);
      tailGroup.add(tail);
    }
    bodyGroup.add(tailGroup);
  }

  // Shell on back for Turtle
  if (bodyType === "turtle") {
    const turtleShell = new THREE.Mesh(new THREE.SphereGeometry(0.40, 16, 14), mat("#78350F", 0.65, 0.05));
    turtleShell.scale.set(0.95, 1.25, 0.65);
    turtleShell.position.set(0, torsoY - 0.05, -0.22);
    bodyGroup.add(turtleShell);
  }

  // 4. Sculpted Disney/Pixar Head Group (Single Seamless Vertex-Sculpted Mesh + Soft Subsurface)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headY, 0);
  headGroup.userData.defaultY = headY;
  bodyGroup.add(headGroup);

  const socketHead = new THREE.Group();
  socketHead.name = "socketHead";
  socketHead.position.set(0, 0.44, 0);
  headGroup.add(socketHead);

  const resolvedShape = isRapunzel
    ? "heart_anime"
    : isFlynn
      ? "square_strong"
      : faceShape;
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(resolvedShape), skinMat);
  if (faceShape === "fox_clever") {
    headMesh.scale.set(1.03, 0.98, 1.00);
  }
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Ears per species / model (with subtle inner helix curve)
  if (bodyType === "cat") {
    for (const sx of [-1, 1]) {
      const catEar = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.30, 12), skinSolidMat);
      catEar.position.set(sx * 0.26, 0.39, 0);
      catEar.rotation.z = -sx * 0.32;
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), mat("#FDA4AF", 0.5, 0.0));
      innerEar.position.set(sx * 0.26, 0.37, 0.06);
      innerEar.rotation.z = -sx * 0.32;
      headGroup.add(catEar, innerEar);
    }
  } else if (bodyType === "bunny") {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 8, 12), skinSolidMat);
      ear.position.set(sx * 0.18, 0.62, -0.02);
      ear.rotation.z = -sx * 0.12;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.30, 6, 10), mat("#F9A8D4", 0.5, 0.0));
      inner.position.set(sx * 0.18, 0.62, 0.045);
      inner.rotation.z = -sx * 0.12;
      headGroup.add(ear, inner);
    }
  } else if (bodyType === "fairy") {
    for (const sx of [-1, 1]) {
      const elfEar = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 10), skinSolidMat);
      elfEar.position.set(sx * 0.44, 0.02, 0);
      elfEar.rotation.z = -sx * 1.15;
      headGroup.add(elfEar);
    }
  } else if (bodyType === "squirrel") {
    for (const sx of [-1, 1]) {
      const sEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), skinSolidMat);
      sEar.position.set(sx * 0.22, 0.42, 0);
      sEar.rotation.z = -sx * 0.25;
      headGroup.add(sEar);
    }
  } else if (bodyType === "deer") {
    for (const sx of [-1, 1]) {
      const deerEar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 10), skinSolidMat);
      deerEar.position.set(sx * 0.32, 0.36, -0.05);
      deerEar.rotation.z = -sx * 0.65;
      headGroup.add(deerEar);
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 8), mat("#B45309", 0.6, 0.0));
      antler.position.set(sx * 0.16, 0.52, 0.04);
      antler.rotation.z = -sx * 0.2;
      headGroup.add(antler);
    }
  } else if (bodyType === "owl") {
    for (const sx of [-1, 1]) {
      const owlTuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.20, 8), skinSolidMat);
      owlTuft.position.set(sx * 0.25, 0.45, 0);
      owlTuft.rotation.z = -sx * 0.35;
      headGroup.add(owlTuft);
    }
  } else if (bodyType === "lion_cub") {
    for (const sx of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skinSolidMat);
      earOuter.scale.set(0.9, 0.85, 0.45);
      earOuter.position.set(sx * 0.30, 0.34, 0.05);
      earOuter.rotation.z = -sx * 0.25;
      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mat("#FDA4AF", 0.5, 0.0));
      earInner.scale.set(0.85, 0.8, 0.35);
      earInner.position.set(sx * 0.30, 0.33, 0.08);
      earInner.rotation.z = -sx * 0.25;
      headGroup.add(earOuter, earInner);
    }
  } else if (bodyType === "bird") {
    // Avian crest plumes on crown
    const crestMat = mat("#0284C7", 0.4, 0.05);
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.20 + cIdx * 0.04, 8), crestMat);
      crest.position.set(0, 0.40 + cIdx * 0.03, -0.04 - cIdx * 0.04);
      crest.rotation.x = -0.55 - cIdx * 0.15;
      headGroup.add(crest);
    }
  } else {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinSolidMat);
      ear.scale.set(0.55, 1.05, 0.55);
      ear.position.set(sx * 0.405, -0.02, 0.01);
      headGroup.add(ear);
    }
  }

  // 5. Distinct Disney Hairstyles & Grooming (including Authentic Tangled Rapunzel & Flynn Rider!)
  let hairBraid: THREE.Group | undefined;
  if (bodyType === "robot" || hairStyle === "robot_antenna") {
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.30, 0.16), mat("#0F172A", 0.2, 0.6));
    visorFrame.position.set(0, 0.04, 0.34);
    headGroup.add(visorFrame);

    const antennaStick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 10), secondaryMat);
    antennaStick.position.set(0, 0.50, 0);
    const antennaBall = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mat("#22D3EE", 0.15, 0.3, "#22D3EE", 0.95));
    antennaBall.position.set(0, 0.64, 0);
    headGroup.add(antennaStick, antennaBall);
  } else if (bodyType === "dragon" || hairStyle === "dragon_horns") {
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 12), secondaryMat);
      horn.position.set(sx * 0.22, 0.42, -0.02);
      horn.rotation.z = -sx * 0.25;
      headGroup.add(horn);
    }
  } else if (bodyType === "lion_cub" || bodyType === "bird") {
    // Animals have natural smooth fur/feather coats sculpted directly on the head
  } else {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.435, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairCap.position.set(0, 0.03, -0.03);
    hairCap.rotation.x = -0.26;
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    if (isRapunzel || hairStyle === "rapunzel_braid") {
      // Swept parted golden Tangled curtain bangs framing cheeks
      for (const sx of [-1, 1]) {
        const bangSweep = makeCurvedTube(
          [
            new THREE.Vector3(0, 0.39, 0.24),
            new THREE.Vector3(sx * 0.22, 0.32, 0.31),
            new THREE.Vector3(sx * 0.38, 0.08, 0.21),
            new THREE.Vector3(sx * 0.40, -0.18, 0.08),
          ],
          0.072,
          hairMat
        );
        bangSweep.castShadow = true;
        headGroup.add(bangSweep);
      }
      // Lush back hair crown
      const backVolume = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), hairMat);
      backVolume.scale.set(1.06, 1.08, 0.72);
      backVolume.position.set(0, 0.06, -0.22);
      headGroup.add(backVolume);

      // Iconic thick flower-woven golden Tangled braid draping over left shoulder & down!
      hairBraid = new THREE.Group();
      const goldBraidMat = new THREE.MeshPhysicalMaterial({
        color: hairHex,
        roughness: 0.30,
        metalness: 0.04,
        sheen: 0.85,
        sheenColor: new THREE.Color("#FEF08A"),
        emissive: "#FACC15",
        emissiveIntensity: 0.10,
      });
      hairGlowMats.push(goldBraidMat);
      const flowerColors = ["#F472B6", "#C084FC", "#38BDF8", "#FB7185", "#FDE047", "#A78BFA"];
      const braidPts = [
        new THREE.Vector3(-0.18, -0.12, -0.28),
        new THREE.Vector3(-0.34, -0.28, -0.06),
        new THREE.Vector3(-0.32, -0.46, 0.18),
        new THREE.Vector3(-0.24, -0.68, 0.22),
        new THREE.Vector3(-0.22, -0.92, 0.16),
        new THREE.Vector3(-0.25, -1.14, 0.10),
      ];
      for (let b = 0; b < 9; b++) {
        const u = b / 8;
        const p = new THREE.CatmullRomCurve3(braidPts).getPoint(u);
        const r = 0.095 - u * 0.032;
        const link = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), goldBraidMat);
        link.scale.set(1.0, 1.18, 0.85);
        link.position.copy(p);
        link.castShadow = true;
        hairBraid.add(link);

        // Woven colorful 5-petal Tangled flowers
        if (b >= 1 && b <= 7 && b % 2 === 1) {
          const flowerGrp = new THREE.Group();
          flowerGrp.position.set(p.x - 0.02, p.y, p.z + r * 0.72);
          const fCol = flowerColors[b % flowerColors.length];
          const petalMat = mat(fCol, 0.3, 0.05, fCol, 0.22);
          for (let pt = 0; pt < 5; pt++) {
            const a = (pt / 5) * Math.PI * 2;
            const petal = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), petalMat);
            petal.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0);
            flowerGrp.add(petal);
          }
          const coreDot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), mat("#FDE047", 0.2, 0.1));
          coreDot.position.z = 0.01;
          flowerGrp.add(coreDot);
          hairBraid.add(flowerGrp);
        }
      }
      headGroup.add(hairBraid);
    } else if (isFlynn || hairStyle === "flynn_charm") {
      // Flynn Rider's sculpted center-parted tousled chestnut Disney hero hair
      for (const sx of [-1, 1]) {
        const frontLock = makeCurvedTube(
          [
            new THREE.Vector3(sx * 0.02, 0.43, 0.23),
            new THREE.Vector3(sx * 0.17, 0.36, 0.31),
            new THREE.Vector3(sx * 0.33, 0.22, 0.23),
            new THREE.Vector3(sx * 0.40, 0.05, 0.06),
          ],
          0.078,
          hairMat
        );
        const sideLock = makeCurvedTube(
          [
            new THREE.Vector3(sx * 0.14, 0.44, 0.04),
            new THREE.Vector3(sx * 0.36, 0.30, -0.02),
            new THREE.Vector3(sx * 0.41, 0.08, -0.12),
          ],
          0.072,
          hairMat
        );
        frontLock.castShadow = true;
        headGroup.add(frontLock, sideLock);
      }
      const crownWave = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hairMat);
      crownWave.scale.set(1.45, 0.52, 1.15);
      crownWave.position.set(0, 0.40, 0.04);
      const backNape = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.16, 10, 14), hairMat);
      backNape.scale.set(1.25, 0.9, 0.65);
      backNape.position.set(0, -0.02, -0.26);
      headGroup.add(crownWave, backNape);

      // Neat sculpted Flynn Rider goatee & thin trim mustache
      const goateeCurve = makeCurvedTube(
        [
          new THREE.Vector3(-0.042, -0.255, 0.30),
          new THREE.Vector3(0, -0.325, 0.31),
          new THREE.Vector3(0.042, -0.255, 0.30),
        ],
        0.015,
        hairMat
      );
      const chinPoint = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 10), hairMat);
      chinPoint.rotation.x = Math.PI * 0.9;
      chinPoint.position.set(0, -0.34, 0.29);
      const stache = makeCurvedTube(
        [
          new THREE.Vector3(-0.072, -0.125, 0.355),
          new THREE.Vector3(0, -0.112, 0.378),
          new THREE.Vector3(0.072, -0.125, 0.355),
        ],
        0.013,
        hairMat
      );
      headGroup.add(goateeCurve, chinPoint, stache);
    } else if (hairStyle === "bob_cute") {
      for (const sx of [-1, 1]) {
        const sideLock = makeCurvedTube(
          [
            new THREE.Vector3(sx * 0.26, 0.34, 0.14),
            new THREE.Vector3(sx * 0.42, 0.06, 0.12),
            new THREE.Vector3(sx * 0.37, -0.18, 0.04),
          ],
          0.088,
          hairMat
        );
        headGroup.add(sideLock);
      }
      const bangs = makeCurvedTube(
        [
          new THREE.Vector3(-0.28, 0.22, 0.30),
          new THREE.Vector3(0, 0.27, 0.36),
          new THREE.Vector3(0.28, 0.22, 0.30),
        ],
        0.065,
        hairMat
      );
      headGroup.add(bangs);
    } else if (hairStyle === "twin_tails") {
      for (const sx of [-1, 1]) {
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.42, 8, 12), hairMat);
        tail.position.set(sx * 0.46, 0.04, -0.06);
        tail.rotation.z = sx * 0.38;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.024, 8, 14), secondaryMat);
        band.position.set(sx * 0.39, 0.22, -0.05);
        headGroup.add(tail, band);
      }
    } else if (hairStyle === "long_wavy") {
      const backCurtain = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.48, 10, 16), hairMat);
      backCurtain.scale.set(1.15, 1.0, 0.65);
      backCurtain.position.set(0, -0.18, -0.22);
      headGroup.add(backCurtain);
      for (const sx of [-1, 1]) {
        const wave = makeCurvedTube(
          [
            new THREE.Vector3(0, 0.38, 0.24),
            new THREE.Vector3(sx * 0.28, 0.26, 0.26),
            new THREE.Vector3(sx * 0.38, -0.10, 0.10),
          ],
          0.068,
          hairMat
        );
        headGroup.add(wave);
      }
    } else if (hairStyle === "curly_afro") {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), hairMat);
        puff.position.set(Math.cos(ang) * 0.35, 0.18 + (i % 2) * 0.14, Math.sin(ang) * 0.28 - 0.05);
        headGroup.add(puff);
      }
      const topPuff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), hairMat);
      topPuff.position.set(0, 0.40, -0.02);
      headGroup.add(topPuff);
    } else if (hairStyle === "ponytail") {
      const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.44, 8, 12), hairMat);
      pony.position.set(0, 0.05, -0.46);
      pony.rotation.x = 0.45;
      headGroup.add(pony);
    } else if (hairStyle === "royal_bun") {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 14), hairMat);
      bun.position.set(0, 0.46, -0.14);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 18), secondaryMat);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.set(0, 0.40, -0.14);
      headGroup.add(bun, ribbon);
    } else if (hairStyle === "side_sweep") {
      const sweep = makeCurvedTube(
        [
          new THREE.Vector3(-0.22, 0.36, 0.24),
          new THREE.Vector3(0.06, 0.37, 0.31),
          new THREE.Vector3(0.32, 0.24, 0.22),
        ],
        0.095,
        hairMat
      );
      headGroup.add(sweep);
    } else if (hairStyle === "mohawk_punk") {
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 10), hairMat);
        spike.position.set(0, 0.46 - i * 0.03, 0.16 - i * 0.12);
        spike.rotation.x = -i * 0.25;
        headGroup.add(spike);
      }
    } else if (hairStyle === "braids_twin") {
      for (const sx of [-1, 1]) {
        const frontWave = makeCurvedTube(
          [
            new THREE.Vector3(0, 0.36, 0.27),
            new THREE.Vector3(sx * 0.22, 0.30, 0.29),
            new THREE.Vector3(sx * 0.36, 0.14, 0.16),
          ],
          0.068,
          hairMat
        );
        headGroup.add(frontWave);
        for (let b = 0; b < 5; b++) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075 - b * 0.009, 10, 10), hairMat);
          bead.position.set(sx * 0.37, 0.02 - b * 0.11, 0.04);
          headGroup.add(bead);
        }
        const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), secondaryMat);
        bow.scale.set(1.5, 0.8, 0.5);
        bow.position.set(sx * 0.37, -0.44, 0.05);
        headGroup.add(bow);
      }
    } else if (hairStyle === "wizard_beard") {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 14), hairMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.34, 0.24);
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 6, 10), hairMat);
      stache.rotation.z = Math.PI / 2;
      stache.position.set(0, -0.09, 0.40);
      headGroup.add(beard, stache);
    } else {
      // Modern stylized spiky/swept boy hair (curved locks instead of spheres!)
      for (const sx of [-1, 0, 1]) {
        const lock = makeCurvedTube(
          [
            new THREE.Vector3(sx * 0.12, 0.40, 0.02),
            new THREE.Vector3(sx * 0.18, 0.41, 0.22),
            new THREE.Vector3(sx * 0.22, 0.27, 0.33),
          ],
          0.078,
          hairMat
        );
        lock.castShadow = true;
        headGroup.add(lock);
      }
    }
  }

  // 6. High-Detail Disney/Pixar Expressive Eyes + Curved Eyelashes + Arched Brows
  const irisTex = createDisneyIrisTexture(eyeHex, isRapunzel || isSlimFemale);
  const corneaGlassMat = new THREE.MeshPhysicalMaterial({
    color: "#FFFFFF",
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const eyeRigRefs: {
    eyelid: THREE.Mesh;
    brow: THREE.Mesh;
    iris?: THREE.Mesh;
  }[] = [];

  const makeEye = (sx: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx * 0.152, 0.038, 0.342);
    eyeGroup.rotation.y = sx * 0.14;

    if (eyeStyle === "cyber_visor") {
      const led = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.06, 8, 12),
        mat(eyeHex, 0.1, 0.2, eyeHex, 0.95)
      );
      led.rotation.z = Math.PI / 2;
      led.position.set(0, 0, 0.04);
      eyeGroup.add(led);

      const eyelid = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mat("#0F172A", 0.3, 0.5)
      );
      eyelid.rotation.x = -Math.PI * 0.6;
      eyeGroup.add(eyelid);
      const dummyBrow = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), skinSolidMat);
      dummyBrow.visible = false;
      eyeGroup.add(dummyBrow);
      headGroup.add(eyeGroup);
      eyeRigRefs.push({ eyelid, brow: dummyBrow });
      return eyelid;
    }

    const eyeScaleY =
      eyeStyle === "wide_wonder" ? 1.24
      : eyeStyle === "almond_grace" || isRapunzel ? 1.06
      : eyeStyle === "hero_determined" ? 0.92
      : 1.12;
    const eyeScaleX =
      eyeStyle === "almond_grace" || isRapunzel ? 1.10
      : eyeStyle === "wide_wonder" ? 1.08
      : 0.98;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.095, 22, 18), whiteMat);
    sclera.scale.set(eyeScaleX, eyeScaleY, 0.54);
    eyeGroup.add(sclera);

    // Textured radial multi-layer Disney iris disc hugging front of sclera
    const irisDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.063, 28),
      new THREE.MeshBasicMaterial({ map: irisTex })
    );
    irisDisc.scale.set(eyeScaleX, eyeScaleY * 0.96, 1);
    irisDisc.position.set(-sx * 0.004, 0, 0.050);
    irisDisc.userData = { baseX: -sx * 0.004 };
    eyeGroup.add(irisDisc);

    // Glossy clearcoat cornea dome for wet Disney highlight reflection
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.096, 18, 14), corneaGlassMat);
    cornea.scale.set(eyeScaleX, eyeScaleY, 0.56);
    eyeGroup.add(cornea);

    // Curved Upper Eyelash Arch & Outer Wing Lashes
    const lashColor = mat("#1E1B18", 0.45, 0.0);
    const upperLash = makeCurvedTube(
      [
        new THREE.Vector3(-0.095 * eyeScaleX, 0.015, 0.032),
        new THREE.Vector3(0, 0.094 * eyeScaleY, 0.052),
        new THREE.Vector3(0.095 * eyeScaleX, 0.025, 0.032),
      ],
      isRapunzel || isSlimFemale ? 0.012 : 0.009,
      lashColor
    );
    eyeGroup.add(upperLash);

    if (eyeStyle === "almond_grace" || eyeStyle === "starry_anime" || isSlimFemale || isRapunzel) {
      for (const w of [0, 1]) {
        const wing = makeCurvedTube(
          [
            new THREE.Vector3(sx * 0.088 * eyeScaleX, 0.028 + w * 0.014, 0.034),
            new THREE.Vector3(sx * (0.118 + w * 0.01) * eyeScaleX, 0.052 + w * 0.022, 0.024),
          ],
          0.007,
          lashColor,
          8
        );
        eyeGroup.add(wing);
      }
    }

    // Smooth Skin Eyelid for natural blinking (tucked neatly above eye when open!)
    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.100, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      skinSolidMat
    );
    eyelid.scale.set(eyeScaleX * 1.03, eyeScaleY * 1.03, 0.58);
    eyelid.rotation.x = -Math.PI * 0.55;
    eyeGroup.add(eyelid);

    // Sculpted Curved Eyebrow (Flynn's smolder / Rapunzel's gentle arch)
    const browPts = [
      new THREE.Vector3(-0.062, 0.118, 0.030),
      new THREE.Vector3(0, 0.136, 0.045),
      new THREE.Vector3(0.062, 0.118, 0.030),
    ];
    if (isFlynn && sx === 1) {
      browPts[1].y += 0.022;
      browPts[2].y += 0.012;
    } else if (expression === "brave" || expression === "cool") {
      browPts[sx === 1 ? 0 : 2].y -= 0.016;
      browPts[1].y += 0.01;
    } else if (expression === "surprised" || expression === "excited") {
      browPts[1].y += 0.022;
    }
    const brow = makeCurvedTube(browPts, isSlimFemale ? 0.010 : 0.015, hairMat, 12);
    eyeGroup.add(brow);

    headGroup.add(eyeGroup);
    eyeRigRefs.push({ eyelid, brow, iris: irisDisc });
    return eyelid;
  };

  const leftEyelid = makeEye(-1);
  const rightEyelid = makeEye(1);
  const leftBrow = eyeRigRefs[0]?.brow;
  const rightBrow = eyeRigRefs[1]?.brow;
  const leftIris = eyeRigRefs[0]?.iris;
  const rightIris = eyeRigRefs[1]?.iris;

  // 7. Soft Radial Cheek Blush & Facial Details
  if (facialDetail === "rosy_cheeks" || facialDetail === "blush_glow" || isRapunzel || isSlimFemale) {
    const blushMat = new THREE.MeshBasicMaterial({
      color: "#FB7185",
      transparent: true,
      opacity: facialDetail === "blush_glow" ? 0.30 : 0.20,
      depthWrite: false,
    });
    for (const sx of [-1, 1]) {
      const cheekGlow = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), blushMat);
      cheekGlow.scale.set(1.25, 0.72, 0.25);
      cheekGlow.position.set(sx * 0.225, -0.072, 0.325);
      cheekGlow.rotation.y = sx * 0.42;
      headGroup.add(cheekGlow);
    }
  }
  if (facialDetail === "freckles") {
    const freckleMat = mat("#B45309", 0.6, 0.0);
    for (const sx of [-1, 1]) {
      for (const [fx, fy] of [[0.17, -0.055], [0.205, -0.078], [0.235, -0.052]]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), freckleMat);
        dot.position.set(sx * fx, fy, 0.365);
        headGroup.add(dot);
      }
    }
  } else if (facialDetail === "cheek_star") {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.030, 0),
      mat("#FACC15", 0.2, 0.2, "#FDE047", 0.6)
    );
    star.scale.set(1, 1, 0.4);
    star.position.set(-0.23, -0.07, 0.34);
    headGroup.add(star);
  } else if (facialDetail === "bandaid") {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.036, 0.015), mat("#FEF3C7", 0.7, 0.0));
    band.rotation.z = 0.28;
    band.position.set(0.21, -0.06, 0.35);
    headGroup.add(band);
  }

  // Whiskers for cat / lion_cub / whiskers facial detail
  if (bodyType === "cat" || bodyType === "lion_cub" || facialDetail === "whiskers") {
    const wMat = mat("#FFFFFF", 0.3, 0.0);
    for (const sx of [-1, 1]) {
      for (const wy of [-0.04, -0.09]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 6), wMat);
        w.rotation.z = Math.PI / 2 + sx * (wy === -0.04 ? 0.15 : -0.12);
        w.position.set(sx * 0.28, wy, 0.34);
        headGroup.add(w);
      }
    }
  }

  // 8. Sculpted Cute Disney Nose / Snout / Beak
  let birdLowerBeak: THREE.Mesh | undefined;
  if (bodyType === "lion_cub") {
    // Soft rounded golden lion cub muzzle snout
    const muzzleMat = mat("#FEF3C7", 0.55, 0.02);
    for (const sx of [-1, 1]) {
      const cheekPuff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), muzzleMat);
      cheekPuff.scale.set(1.15, 0.88, 1.05);
      cheekPuff.position.set(sx * 0.072, -0.065, 0.37);
      headGroup.add(cheekPuff);
    }
    // Dark triangular lion nose pad
    const lionNose = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.045, 6), mat("#451A03", 0.4, 0.05));
    lionNose.rotation.x = Math.PI;
    lionNose.position.set(0, -0.025, 0.435);
    headGroup.add(lionNose);

    // Lion cub collar mane fringe around neck
    const maneMat = mat("#D97706", 0.6, 0.02);
    const maneCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 20), maneMat);
    maneCollar.rotation.x = Math.PI / 2;
    maneCollar.position.set(0, -0.22, 0.04);
    headGroup.add(maneCollar);
  } else if (bodyType === "bird") {
    // Golden pointed bird beak
    const beakMat = mat("#FBBF24", 0.35, 0.1);
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.20, 10), beakMat);
    upperBeak.rotation.x = Math.PI / 2 + 0.1;
    upperBeak.position.set(0, -0.03, 0.44);
    headGroup.add(upperBeak);

    birdLowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 10), beakMat);
    birdLowerBeak.rotation.x = Math.PI / 2 - 0.05;
    birdLowerBeak.position.set(0, 0.04, 0.04);
  } else if (bodyType === "cat" || bodyType === "bunny") {
    const cuteNose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), mat("#F472B6", 0.35, 0.0));
    cuteNose.scale.set(1.2, 0.75, 0.95);
    cuteNose.position.set(0, -0.042, 0.405);
    headGroup.add(cuteNose);
  } else if (bodyType === "dragon") {
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skinSolidMat);
    snout.scale.set(1.2, 0.78, 1.15);
    snout.position.set(0, -0.08, 0.37);
    headGroup.add(snout);
  } else if (bodyType !== "robot") {
    // Organic nasal bridge + soft button tip matching character skin tone
    const bridgeColor = new THREE.Color(skinHex).lerp(new THREE.Color("#E89A82"), 0.18).getStyle();
    const noseMat = new THREE.MeshPhysicalMaterial({
      color: bridgeColor,
      roughness: 0.48,
      sheen: 0.45,
      sheenColor: new THREE.Color("#FFB4A2"),
    });
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.055, 8, 12), noseMat);
    bridge.rotation.x = -0.34;
    bridge.position.set(0, -0.015, 0.395);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(isFlynn ? 0.029 : 0.025, 14, 12), noseMat);
    tip.scale.set(1.05, 0.88, 1.12);
    tip.position.set(0, -0.052, 0.415);
    headGroup.add(bridge, tip);
  }

  // 9. Sculpted Disney Cupid's-Bow Smile & Animated Lip-Sync Mouth Rig
  const lipColor = isRapunzel || isSlimFemale ? "#D96B78" : "#BA7064";
  const lipMat = mat(lipColor, 0.32, 0.04);
  const smileWidth = isFlynn ? 0.082 : isRapunzel ? 0.072 : 0.078;
  const mouthSmileMesh = makeCurvedTube(
    [
      new THREE.Vector3(-smileWidth, 0.014, 0),
      new THREE.Vector3(-smileWidth * 0.45, -0.008, 0.018),
      new THREE.Vector3(0, isRapunzel ? -0.012 : -0.015, 0.024),
      new THREE.Vector3(smileWidth * 0.45, isFlynn ? 0.002 : -0.008, 0.018),
      new THREE.Vector3(smileWidth, isFlynn ? 0.026 : 0.014, 0),
    ],
    isRapunzel || isSlimFemale ? 0.011 : 0.0095,
    lipMat,
    18
  );
  mouthSmileMesh.position.set(0, -0.162, 0.365);
  headGroup.add(mouthSmileMesh);

  // Subtle soft lower lip cushion under resting smile
  const lowerLipTint = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 12, 10),
    mat(lipColor, 0.35, 0.02)
  );
  lowerLipTint.scale.set(1.35, 0.45, 0.5);
  lowerLipTint.position.set(0, -0.184, 0.376);
  headGroup.add(lowerLipTint);

  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.168, 0.372);

  const mouthInterior = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mat("#7F1D1D", 0.7, 0.0));
  mouthInterior.scale.set(1.22, 0.85, 0.35);
  mouthOpenGroup.add(mouthInterior);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mat("#FB7185", 0.38, 0.0));
  tongue.scale.set(1.1, 0.5, 0.4);
  tongue.position.set(0, -0.022, 0.010);
  mouthOpenGroup.add(tongue);

  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.018), whiteMat);
  teeth.position.set(0, 0.026, 0.014);
  mouthOpenGroup.add(teeth);

  mouthOpenGroup.visible = false;
  if (birdLowerBeak) {
    mouthOpenGroup.add(birdLowerBeak);
  }
  headGroup.add(mouthOpenGroup);

  // 10. Signature 3D Head & Body Props / Accessories (including Tangled Filigree Tiara!)
  const accLow = `${accType} ${char?.signature_accessory || ""}`.toLowerCase();
  if (accType === "aviator_goggles" || accLow.includes("goggle")) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.025, 8, 28), mat("#78350F", 0.6, 0.1));
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.22, -0.01);
    headGroup.add(strap);
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 10, 20), secondaryMat);
      rim.position.set(sx * 0.14, 0.23, 0.36);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16), mat("#38BDF8", 0.1, 0.4, "#38BDF8", 0.35));
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx * 0.14, 0.23, 0.355);
      headGroup.add(rim, lens);
    }
  } else if (accType === "round_glasses" || accLow.includes("glass") || accLow.includes("spectacle")) {
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.013, 8, 20), mat("#D97706", 0.3, 0.6));
      rim.position.set(sx * 0.152, 0.038, 0.405);
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.014), mat("#D97706", 0.3, 0.6));
    bridge.position.set(0, 0.048, 0.41);
    headGroup.add(bridge);
  } else if (accType === "royal_crown" || accLow.includes("crown") || accLow.includes("tiara")) {
    const goldMetal = mat("#FACC15", 0.18, 0.78, "#FDE047", 0.15);
    const tiaraArc = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 8, 22, Math.PI * 1.15), goldMetal);
    tiaraArc.rotation.x = Math.PI / 2.25;
    tiaraArc.rotation.z = -Math.PI * 0.075;
    tiaraArc.position.set(0, 0.41, 0.12);
    headGroup.add(tiaraArc);
    for (const [tx, ty, h] of [[-0.09, 0.46, 0.06], [0, 0.49, 0.095], [0.09, 0.46, 0.06]]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.024, h, 8), goldMetal);
      spire.position.set(tx, ty, 0.22);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), mat("#38BDF8", 0.1, 0.3, "#38BDF8", 0.5));
      gem.position.set(tx, ty - 0.01, 0.242);
      headGroup.add(spire, gem);
    }
  } else if (accType === "wizard_hat" || accLow.includes("wizard") || accLow.includes("hat")) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 24), primaryMat);
    brim.position.set(0, 0.40, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 20), primaryMat);
    cone.position.set(0, 0.68, -0.03);
    cone.rotation.x = -0.12;
    headGroup.add(brim, cone);
  } else if (accType === "cat_headphones") {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 8, 24, Math.PI), secondaryMat);
    arc.position.set(0, 0.05, 0);
    headGroup.add(arc);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 16), mat("#0F172A", 0.3, 0.4));
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * 0.45, 0.03, 0);
      const earBud = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 8), secondaryMat);
      earBud.position.set(sx * 0.33, 0.44, 0);
      earBud.rotation.z = -sx * 0.45;
      headGroup.add(cup, earBud);
    }
  } else if (accType === "hero_mask") {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.15, 0.10), secondaryMat);
    mask.position.set(0, 0.04, 0.38);
    headGroup.add(mask);
  } else if (accType === "halo_ring") {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 24), mat("#FDE047", 0.1, 0.2, "#FDE047", 0.85));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.62, 0);
    headGroup.add(halo);
  } else if (accType === "bowtie") {
    const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), secondaryMat);
    bow.scale.set(1.6, 0.7, 0.4);
    bow.position.set(0, shoulderY + 0.02, 0.25);
    bodyGroup.add(bow);
  }

  const collisionRadius =
    bodyType === "lion_cub" ? 0.52
    : bodyType === "bird" ? 0.40
    : bodyType === "bunny" ? 0.46
    : bodyType === "squirrel" ? 0.42
    : bodyType === "turtle" ? 0.50
    : (outfitStyle === "princess_dress" || bodyType === "princess") ? 0.55
    : bodyType === "deer" ? 0.52
    : bodyType === "dragon" ? 0.56
    : 0.46;

  if (char && char.id) {
    root.name = char.id;
    (root as any).charId = char.id;
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftElbowPivot,
    rightElbowPivot,
    leftLegPivot,
    rightLegPivot,
    leftKneePivot,
    rightKneePivot,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    leftIris,
    rightIris,
    mouthOpenGroup,
    mouthSmileMesh,
    wingsGroup,
    tailGroup,
    capeMesh,
    hairBraid,
    hairGlowMats,
    handLantern,
    socketHandR,
    socketHandL,
    socketBack,
    socketHead,
    socketPelvis,
    collisionRadius,
    blinkOffset: (computeDeterministicHash(char?.id || char?.name || root.uuid) % 41) * 0.11,
    blinkPeriod: 2.8 + ((computeDeterministicHash(char?.id || char?.name || root.uuid) % 18) * 0.1),
    defaultHeadY: headY,
  };
}

export interface VisualDirectives {
  environment: string;
  timeOfDay: string;
  weather: string;
  heroAction: string;
  companionAction: string;
  interaction: string;
  sceneProp?: string;
  targetObjects: string[];
  hasMotionCue: boolean;
  scrollSpeed: number;
}

function inferActionFromVisualClause(clause: string, fallback: string = "walk"): string {
  const c = clause.toLowerCase();
  if (/\b(sleep|sleeping|asleep|nap|napping)\b/.test(c)) return "sleep_bed";
  if (/\b(wake|wakes|waking|opens?\s+(?:his|her|their)\s+eyes|yawn)\b/.test(c)) return "wake_up";
  if (/\b(stretch|stretches|stretching)\b/.test(c)) return "stretch_paws";
  if (/\b(push|pushes|pushing|heave|shove|lift|lifts|freeing)\b/.test(c)) return "push_branch";
  if (/\b(crouch|crouches|crouching|sneak|sneaks|sneaking|tiptoe|creep|creeping|cautious)\b/.test(c)) return "cautious_approach";
  if (/\b(bench|sitting\s+on\s+bench|sits?\s+together)\b/.test(c)) return "sit_bench";
  if (/\b(slide|sliding\s+down|playground)\b/.test(c)) return "play_slide";
  if (/\b(bridge|crosses?\s+the\s+bridge|crossing)\b/.test(c)) return "bridge_cross";
  if (/\b(lantern|holding\s+a?\s*lantern)\b/.test(c)) return "hold_lantern";
  if (/\b(balcony|gazing\s+at\s+stars)\b/.test(c)) return "balcony_gaze";
  if (/\b(gallop|riding|maximus)\b/.test(c)) return "ride_horse";
  if (/\b(fly|flies|flying|soar|soars|soaring|flap|flaps|flapping|hover|hovering)\b/.test(c)) return "fly";
  if (/\b(run|runs|running|sprint|sprints|dash|dashes|dashing|chase|chases|chasing|race|racing)\b/.test(c)) return "run";
  if (/\b(jump|jumps|jumping|leap|leaps|hop|hops|bounce)\b/.test(c)) return "jump";
  if (/\b(dance|dances|dancing|twirl|spin)\b/.test(c)) return "celebrate";
  if (/\b(celebrat|cheer|cheers|cheering|rejoic|victory)\b/.test(c)) return "celebrate";
  if (/\b(wave|waves|waving|greet|greets)\b/.test(c)) return "wave";
  if (/\b(hold\s+hands|holding\s+hands)\b/.test(c)) return "hold_hands";
  if (/\b(explor|inspect|inspects|search|look\s+around|discover|gaze|wanders?)\b/.test(c)) return "explore";
  if (/\b(walk|walks|walking|stroll|strolling|march|marching|hike|hiking|journey|trail|path)\b/.test(c)) return "walk";
  if (/\b(talk|talks|talking|speak|speaks|whisper|discuss|chat)\b/.test(c)) return "talk";
  return fallback;
}

export function resolveVisualDirectives(
  visualDesc: string = "",
  defaults: {
    environment?: string;
    timeOfDay?: string;
    weather?: string;
    heroAction?: string;
    companionAction?: string;
    interaction?: string;
    sceneProp?: string;
    targetObjects?: string[];
  } = {}
): VisualDirectives {
  const v = (visualDesc || "").trim();
  const vLow = v.toLowerCase();

  // 1. Visual-first environment inference (respecting indoor cozy interiors and directional seasonal transitions)
  let environment = defaults.environment || "sunny_park";
  let inferredSceneProp = defaults.sceneProp;
  if (vLow) {
    const isIndoorCozy =
      vLow.includes("interior of") ||
      vLow.includes("inside the house") ||
      vLow.includes("cozy wooden house") ||
      vLow.includes("stone fireplace") ||
      vLow.includes("fireplace flames");
    const isSpringMelting =
      vLow.includes("into spring") ||
      vLow.includes("snow gradually melting") ||
      vLow.includes("melting snow") ||
      (vLow.includes("spring") && (vLow.includes("flower") || vLow.includes("garden")));

    if (isIndoorCozy && !inferredSceneProp) {
      inferredSceneProp = "warm_fireplace_feast";
    } else if (vLow.includes("garden") && vLow.includes("vegetable") && !inferredSceneProp) {
      inferredSceneProp = "spring_carrot_garden";
    }

    const inferredEnv =
      (vLow.includes("volcano") || vLow.includes("lava") || vLow.includes("magma")) ? "volcano_island"
      : isIndoorCozy ? "bedroom_cozy"
      : isSpringMelting ? "flower_meadow"
      : (vLow.includes("waterfall") && vLow.includes("rainbow")) ? "magical_waterfall"
      : vLow.includes("waterfall") ? "magical_waterfall"
      : (vLow.includes("desert") || vLow.includes("sand dune") || vLow.includes("dunes")) ? "desert_dunes"
      : (vLow.includes("snow") || vLow.includes("blizzard") || vLow.includes("frozen") || vLow.includes("ice cave")) ? "snowy_wonderland"
      : (vLow.includes("underwater") || vLow.includes("ocean") || vLow.includes("coral reef") || vLow.includes("deep sea")) ? "underwater_kingdom"
      : (vLow.includes("crystal cave") || vLow.includes("cavern")) ? "crystal_cave"
      : (vLow.includes("floating castle") || vLow.includes("cloud citadel")) ? "floating_castle"
      : (vLow.includes("castle") || vLow.includes("palace") || vLow.includes("throne")) ? "magical_castle"
      : (vLow.includes("lantern festival") || vLow.includes("floating lanterns")) ? "lantern_festival"
      : (vLow.includes("flower meadow") || vLow.includes("wildflower") || vLow.includes("rainbow")) ? "flower_meadow"
      : vLow.includes("sunset hill") ? "sunset_hill"
      : (vLow.includes("dark forest") || vLow.includes("spooky forest") || vLow.includes("shadowy woods")) ? "dark_forest"
      : (vLow.includes("canyon") && vLow.includes("bridge")) ? "foggy_canyon_bridge"
      : (vLow.includes("mountain") || vLow.includes("cliff") || vLow.includes("peak")) ? "mountain_vista"
      : (vLow.includes("village") || vLow.includes("cottage") || vLow.includes("town")) ? "peaceful_village"
      : (vLow.includes("alien") || vLow.includes("outer space") || vLow.includes("spaceship") || vLow.includes("planet")) ? "alien_planet"
      : (vLow.includes("bedroom") || vLow.includes("cozy bed") || vLow.includes("cabin")) ? "bedroom_cozy"
      : (vLow.includes("playground") || vLow.includes("slide")) ? "playground_park"
      : (vLow.includes("bridge") || vLow.includes("river")) ? "temple_bridge"
      : (vLow.includes("forest") || vLow.includes("woods") || vLow.includes("jungle")) ? "enchanted_forest"
      : "";

    const isGenericDefault = !defaults.environment || defaults.environment === "sunny_park" || defaults.environment === "ancient_forest";
    if (inferredEnv && (isGenericDefault || inferredEnv !== "enchanted_forest")) {
      environment = inferredEnv;
    }
  }

  // 2. Time of day from visual
  let timeOfDay = defaults.timeOfDay || "morning";
  if (/\b(night|midnight|moonlight|starlight|starry|under the stars)\b/.test(vLow)) {
    timeOfDay = "night";
  } else if (/\b(sunset|dusk|golden hour|twilight|evening sky|amber sky)\b/.test(vLow)) {
    timeOfDay = "sunset";
  } else if (/\b(sunrise|morning|dawn|daylight)\b/.test(vLow)) {
    timeOfDay = "morning";
  }

  // 3. Weather / atmospheric particles from visual
  let weather = defaults.weather || "sparkles";
  if (/\b(rain|rainy|raining|storm|downpour|thunder)\b/.test(vLow)) {
    weather = "rain";
  } else if (/\b(snow|snowing|snowfall|blizzard|frost)\b/.test(vLow)) {
    weather = "snow";
  } else if (/butterfl/.test(vLow)) {
    weather = "butterflies";
  } else if (/firefl/.test(vLow)) {
    weather = "fireflies";
  } else if (/\blanterns?\b/.test(vLow)) {
    weather = "lanterns";
  } else if (/\bbubbles?\b/.test(vLow) || environment === "underwater_kingdom" || environment === "deep_ocean") {
    weather = "bubbles";
  } else if (/\b(confetti|festival|party)\b/.test(vLow)) {
    weather = "confetti";
  }

  // 4. Multi-clause per-actor action resolution from collected visual
  const clauses = v
    ? v.split(/\bwhile\b|\bmeanwhile\b|\band then\b|[,;]/i).map((s) => s.trim()).filter(Boolean)
    : [];
  const primaryClause = clauses[0] || v;
  const secondaryClause = clauses.length > 1 ? clauses.slice(1).join(" ") : v;

  const visHeroAction = v ? inferActionFromVisualClause(primaryClause, "") || inferActionFromVisualClause(v, "") : "";
  const visCompAction = v ? inferActionFromVisualClause(secondaryClause, "") : "";

  const isGenericHero = !defaults.heroAction || defaults.heroAction === "idle" || defaults.heroAction === "talk" || defaults.heroAction === "walk";
  const heroAction = (visHeroAction && (isGenericHero || (visHeroAction !== "talk" && visHeroAction !== "walk")))
    ? visHeroAction
    : (defaults.heroAction || "walk");

  const isGenericComp = !defaults.companionAction || defaults.companionAction === "idle" || defaults.companionAction === "talk" || defaults.companionAction === "walk";
  let companionAction = defaults.companionAction || heroAction;
  if (visCompAction && (isGenericComp || visCompAction !== "walk")) {
    companionAction = visCompAction;
  } else if (companionAction === "idle" && (heroAction === "walk" || heroAction === "run" || heroAction === "explore")) {
    companionAction = heroAction;
  }

  // 5. Interaction mode derived from resolved actions
  let interaction = defaults.interaction || "walk_and_talk";
  if (interaction !== "solo") {
    if (heroAction === "hold_hands") interaction = "hold_hands";
    else if (heroAction === "bridge_cross") interaction = "bridge_cross";
    else if (heroAction === "sit_bench") interaction = "sit_bench";
    else if (heroAction === "play_slide") interaction = "play_slide";
    else if (heroAction === "sleep_bed") interaction = "sleep_bed";
    else if (heroAction === "run" || companionAction === "run") interaction = "chase_play";
    else if (heroAction === "celebrate" && companionAction === "celebrate") interaction = "celebrate_together";
    else if (heroAction === "walk" || heroAction === "explore" || companionAction === "walk" || companionAction === "explore") {
      interaction = "walk_and_talk";
    }
  }

  // 6. Novel objects & props from visual
  const targetObjects = [...(defaults.targetObjects || [])];
  const addTarget = (id: string) => {
    if (!targetObjects.includes(id)) targetObjects.push(id);
  };
  if (/mushroom|shroom|fungus/.test(vLow)) addTarget("giant_mushroom");
  if (/fountain|pearl/.test(vLow)) addTarget("pearl_fountain");
  if (/\btower\b|spire/.test(vLow)) addTarget("ancient_tower");
  if (/crystal|shrine/.test(vLow)) addTarget("moon_crystal");
  if (/ufo|flying saucer|spaceship/.test(vLow)) addTarget("flying_saucer");
  if (/portal|vortex|gateway/.test(vLow)) addTarget("magic_portal");
  if (/skeleton|fossil|bones/.test(vLow)) addTarget("dinosaur_skeleton");
  if (/campfire|bonfire|fire\s*pit/.test(vLow)) addTarget("campfire");
  if (/treasure chest|golden chest/.test(vLow)) addTarget("treasure_chest");
  if (/statue|monument/.test(vLow)) addTarget("ancient_statue");
  if (/fallen\s+log|fallen\s+branch/.test(vLow)) addTarget("fallen_branch");

  const sceneProp = inferredSceneProp || (vLow.includes("bench") ? "bench" : vLow.includes("slide") ? "slide" : vLow.includes("rainbow") ? "rainbow_hill" : undefined);

  const locomotionSet = new Set(["walk", "run", "explore", "bridge_cross", "fly", "jump", "celebrate", "push_branch", "cautious_approach", "stretch_paws", "ride_horse"]);
  const hasMotionCue =
    locomotionSet.has(heroAction) ||
    locomotionSet.has(companionAction) ||
    /\b(walk|run|sprint|fly|soar|swim|flow|stream|river|wind|breeze|drift|chase|explore|travel|journey|cross|move|dance|jump|bounce)\b/.test(vLow);

  const scrollSpeed =
    heroAction === "run" || companionAction === "run" ? 1.4
    : heroAction === "fly" || companionAction === "fly" ? 1.2
    : heroAction === "walk" || heroAction === "explore" || heroAction === "bridge_cross" || companionAction === "walk" ? 0.70
    : hasMotionCue ? 0.35
    : 0;

  return {
    environment,
    timeOfDay,
    weather,
    heroAction,
    companionAction,
    interaction,
    sceneProp,
    targetObjects: targetObjects.slice(0, 4),
    hasMotionCue,
    scrollSpeed,
  };
}

export function resolveScenePhaseActions(
  actionPhases: { actor_id?: string; action?: string; start_progress?: number; end_progress?: number }[] | undefined,
  progress: number,
  fallbackHeroAction: string,
  fallbackCompanionAction: string
): { heroAction: string; companionAction: string } {
  if (!actionPhases || actionPhases.length === 0) {
    return { heroAction: fallbackHeroAction, companionAction: fallbackCompanionAction };
  }
  const p = Math.max(0, Math.min(1, progress));
  let heroAction = fallbackHeroAction;
  let companionAction = fallbackCompanionAction;

  const activePhases = actionPhases.filter(
    (ph) => p >= (ph.start_progress ?? 0) && p <= (ph.end_progress ?? 1) + 0.0001
  );
  for (const ph of activePhases) {
    if (!ph.action) continue;
    const actor = (ph.actor_id || "hero").toLowerCase();
    if (actor === "companion" || actor.includes("comp")) {
      companionAction = ph.action;
    } else {
      heroAction = ph.action;
    }
  }
  return { heroAction, companionAction };
}

export function buildEnvironment3D(
  envType: string = "sunny_park",
  timeOfDay: string = "morning",
  weather: string = "sparkles",
  sceneProp?: string,
  visualDesc: string = "",
  targetObjects?: string[],
  terrainConfig?: TerrainConfig
): World3D {
  const group = new THREE.Group();
  const clouds: THREE.Object3D[] = [];
  const particles: THREE.Object3D[] = [];
  const crystals: THREE.Object3D[] = [];
  const sceneryItems: THREE.Object3D[] = [];
  const pathTiles: THREE.Object3D[] = [];

  const vLow = (visualDesc || "").toLowerCase();
  const effectiveWeather =
    /\b(rain|storm|downpour)\b/.test(vLow) ? "rain"
    : /\b(snow|blizzard|frost)\b/.test(vLow) ? "snow"
    : vLow.includes("butterfl") ? "butterflies"
    : vLow.includes("firefl") ? "fireflies"
    : weather;

  const envColors: Record<string, { sky: string; horizon: string; fog: string; ground: string; path: string }> = {
    sunny_park: { sky: "#0284C7", horizon: "#BAE6FD", fog: "#BAE6FD", ground: "#4ADE80", path: "#FDE68A" },
    peaceful_village: { sky: "#0284C7", horizon: "#BAE6FD", fog: "#BAE6FD", ground: "#22C55E", path: "#FDE68A" },
    ancient_forest: { sky: "#0F172A", horizon: "#312E81", fog: "#1E1B4B", ground: "#065F46", path: "#047857" },
    foggy_canyon_bridge: { sky: "#020617", horizon: "#1E293B", fog: "#334155", ground: "#1E293B", path: "#78350F" },
    floating_castle: { sky: "#312E81", horizon: "#E0E7FF", fog: "#C7D2FE", ground: "#6366F1", path: "#FDE047" },
    crystal_cave: { sky: "#020617", horizon: "#0F172A", fog: "#1E1B4B", ground: "#090D16", path: "#06B6D4" },
    mountain_vista: { sky: "#7C2D12", horizon: "#FB923C", fog: "#FDBA74", ground: "#78350F", path: "#FEF08A" },
    sky_islands: { sky: "#312E81", horizon: "#C4B5FD", fog: "#A78BFA", ground: "#34D399", path: "#E0E7FF" },
    enchanted_forest: { sky: "#1E1B4B", horizon: "#6D28D9", fog: "#4C1D95", ground: "#10B981", path: "#6EE7B7" },
    cyber_space: { sky: "#020617", horizon: "#1E1B4B", fog: "#0F172A", ground: "#0F172A", path: "#06B6D4" },
    magical_castle: { sky: "#3730A3", horizon: "#FDBA74", fog: "#F59E0B", ground: "#22C55E", path: "#FDE047" },
    underwater_kingdom: { sky: "#0C4A6E", horizon: "#22D3EE", fog: "#0284C7", ground: "#0EA5E9", path: "#FDE68A" },
    snowy_wonderland: { sky: "#1E3A8A", horizon: "#E0F2FE", fog: "#CBD5E1", ground: "#F1F5F9", path: "#93C5FD" },
    bedroom_cozy: { sky: "#0F172A", horizon: "#312E81", fog: "#1E1B4B", ground: "#B45309", path: "#FDE68A" },
    playground_park: { sky: "#0EA5E9", horizon: "#E0F2FE", fog: "#BAE6FD", ground: "#4ADE80", path: "#FBBF24" },
    royal_garden: { sky: "#312E81", horizon: "#F472B6", fog: "#7C3AED", ground: "#16A34A", path: "#E2E8F0" },
    temple_bridge: { sky: "#0F172A", horizon: "#0E7490", fog: "#164E63", ground: "#065F46", path: "#38BDF8" },
    castle_balcony: { sky: "#020617", horizon: "#312E81", fog: "#1E1B4B", ground: "#475569", path: "#CBD5E1" },
    lantern_festival: { sky: "#020617", horizon: "#4C1D95", fog: "#1E1B4B", ground: "#064E3B", path: "#FDE68A" },
    rapunzel_stone_tower: { sky: "#1E1B4B", horizon: "#818CF8", fog: "#4F46E5", ground: "#15803D", path: "#CBD5E1" },
    ancient_castle: { sky: "#0F172A", horizon: "#475569", fog: "#334155", ground: "#334155", path: "#64748B" },
    dark_forest: { sky: "#050811", horizon: "#1E1B4B", fog: "#0F172A", ground: "#064E3B", path: "#047857" },
    candy_forest: { sky: "#F472B6", horizon: "#FBCFE8", fog: "#FDF2F8", ground: "#F43F5E", path: "#FDE047" },
    sparkling_river_stones: { sky: "#0284C7", horizon: "#7DD3FC", fog: "#BAE6FD", ground: "#10B981", path: "#38BDF8" },
    cloud_mountain: { sky: "#312E81", horizon: "#C7D2FE", fog: "#EEF2FF", ground: "#64748B", path: "#FDE047" },
    dark_rainbow_castle: { sky: "#1E1B4B", horizon: "#581C87", fog: "#3B0764", ground: "#312E81", path: "#A855F7" },
    village_colors: { sky: "#0EA5E9", horizon: "#BAE6FD", fog: "#E0F2FE", ground: "#22C55E", path: "#FBBF24" },
    grassy_hill_sunset: { sky: "#9A3412", horizon: "#F97316", fog: "#FED7AA", ground: "#65A30D", path: "#FEF08A" },
    forest_fork_path: { sky: "#0284C7", horizon: "#BAE6FD", fog: "#BAE6FD", ground: "#16A34A", path: "#FDE68A" },
    forest_fallen_log: { sky: "#0F172A", horizon: "#1E293B", fog: "#334155", ground: "#065F46", path: "#78350F" },
    magical_waterfall: { sky: "#0284C7", horizon: "#67E8F9", fog: "#A5F3FC", ground: "#10B981", path: "#38BDF8" },
    flower_meadow: { sky: "#38BDF8", horizon: "#BAE6FD", fog: "#E0F2FE", ground: "#22C55E", path: "#FDE047" },
    sunset_hill: { sky: "#7C2D12", horizon: "#EA580C", fog: "#FB923C", ground: "#65A30D", path: "#FEF08A" },
    desert_dunes: { sky: "#0284C7", horizon: "#FEF08A", fog: "#FEF3C7", ground: "#EAB308", path: "#CA8A04" },
    deep_ocean: { sky: "#082F49", horizon: "#0284C7", fog: "#0C4A6E", ground: "#0369A1", path: "#38BDF8" },
    alien_planet: { sky: "#020617", horizon: "#4C1D95", fog: "#1E1B4B", ground: "#312E81", path: "#06B6D4" },
    medieval_castle: { sky: "#1E1B4B", horizon: "#475569", fog: "#334155", ground: "#475569", path: "#64748B" },
    volcanic_cavern: { sky: "#450A0A", horizon: "#DC2626", fog: "#7F1D1D", ground: "#1C1917", path: "#EA580C" },
    volcano_island: { sky: "#450A0A", horizon: "#EA580C", fog: "#7F1D1D", ground: "#1C1917", path: "#DC2626" },
    prehistoric_island: { sky: "#0369A1", horizon: "#38BDF8", fog: "#BAE6FD", ground: "#15803D", path: "#FDE68A" },
    cozy_wooden_cabin: { sky: "#1E1B4B", horizon: "#78350F", fog: "#451A03", ground: "#78350F", path: "#D97706" },
  };

  // Dynamic procedural fallback matching narrative keywords for arbitrary custom stories
  let baseCfg = envColors[envType];
  if (!baseCfg) {
    if (vLow.includes("desert") || vLow.includes("sand") || vLow.includes("dune") || envType.includes("desert")) {
      baseCfg = envColors.desert_dunes;
    } else if (vLow.includes("ocean") || vLow.includes("underwater") || vLow.includes("sea") || envType.includes("ocean") || envType.includes("sea")) {
      baseCfg = envColors.deep_ocean;
    } else if (vLow.includes("snow") || vLow.includes("ice") || vLow.includes("winter") || envType.includes("snow") || envType.includes("ice")) {
      baseCfg = envColors.snowy_wonderland;
    } else if (vLow.includes("space") || vLow.includes("alien") || vLow.includes("planet") || envType.includes("space") || envType.includes("alien")) {
      baseCfg = envColors.alien_planet;
    } else if (vLow.includes("volcano") || vLow.includes("lava") || envType.includes("volcan")) {
      baseCfg = envColors.volcano_island;
    } else if (vLow.includes("dinosaur") || vLow.includes("prehistoric") || envType.includes("prehistoric")) {
      baseCfg = envColors.prehistoric_island;
    } else if (vLow.includes("castle") || vLow.includes("palace") || envType.includes("castle")) {
      baseCfg = envColors.medieval_castle;
    } else if (vLow.includes("cave") || vLow.includes("cavern") || envType.includes("cave")) {
      baseCfg = envColors.crystal_cave;
    } else if (vLow.includes("mountain") || envType.includes("mountain")) {
      baseCfg = envColors.mountain_vista;
    } else if (vLow.includes("forest") || vLow.includes("jungle") || envType.includes("forest")) {
      baseCfg = envColors.enchanted_forest;
    } else {
      baseCfg = envColors.sunny_park;
    }
  }

  let skyTop = baseCfg.sky;
  let skyHorizon = baseCfg.horizon;
  let fogHex = baseCfg.fog;
  if (timeOfDay === "sunset" || vLow.includes("sunset") || envType === "sunset_hill" || envType === "grassy_hill_sunset") {
    skyTop = "#7C2D12";
    skyHorizon = "#FB923C";
    fogHex = "#FDBA74";
  } else if (timeOfDay === "night" || vLow.includes("night") || vLow.includes("moonlight")) {
    skyTop = "#020617";
    skyHorizon = "#1E1B4B";
    fogHex = "#0F172A";
  } else if (vLow.includes("dark forest") || vLow.includes("spooky") || envType === "dark_forest") {
    skyTop = "#050811";
    skyHorizon = "#1E1B4B";
    fogHex = "#0F172A";
  } else if (vLow.includes("waterfall") || envType === "magical_waterfall") {
    skyTop = "#0284C7";
    skyHorizon = "#67E8F9";
    fogHex = "#A5F3FC";
  } else if (vLow.includes("flower meadow") || envType === "flower_meadow") {
    skyTop = "#38BDF8";
    skyHorizon = "#BAE6FD";
    fogHex = "#E0F2FE";
  }

  // Gradient Sky Dome
  group.add(createSkyDome(skyTop, skyHorizon));

  // Twinkling stars at night / cyber_space / festival / explicit starry visual cues
  if (timeOfDay === "night" || vLow.includes("starry") || vLow.includes("stars") || envType === "cyber_space" || envType === "lantern_festival" || envType === "castle_balcony") {
    for (let s = 0; s < 55; s++) {
      const star = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 6),
        mat("#FFFFFF", 0.1, 0.0, "#FEF08A", 0.95)
      );
      const ang = (s * 1.73) % (Math.PI * 2);
      const elev = 4 + (s % 12) * 1.25;
      star.position.set(Math.cos(ang) * 26, elev, Math.sin(ang) * 26 - 8);
      group.add(star);
    }
  }

  // Textured Lush Disney Ground Plane
  const groundTex = createMeadowTexture(
    baseCfg.ground,
    envType === "cyber_space",
    envType === "snowy_wonderland"
  );
  groundTex.wrapS = THREE.RepeatWrapping;
  groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(8, 8);
  const terrainBump = createTerrainBumpTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    color: envType === "snowy_wonderland" || vLow.includes("snow") ? "#CFDDE8" : "#D4E0CE",
    map: groundTex,
    roughness: 0.94,
    metalness: 0.0,
    ...(terrainBump ? { bumpMap: terrainBump, bumpScale: 0.065 } : {}),
  });
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(32, 32, 0.8, 56), groundMat);
  ground.position.y = -0.4;
  ground.receiveShadow = true;

  let customWaterMesh: THREE.Mesh | undefined;
  let waterUniforms: { uTime: { value: number } } | undefined;

  if (terrainConfig) {
    const customTerrain = ThreeTerrainStudio.createTerrainMesh(terrainConfig);
    customTerrain.position.set(0, -0.05, 0);
    customTerrain.receiveShadow = true;
    group.add(customTerrain);
    if (terrainConfig.water_enabled) {
      waterUniforms = { uTime: { value: 0 } };
      const waterGeo = new THREE.PlaneGeometry(terrainConfig.width || 80, terrainConfig.depth || 80, 48, 48);
      const waterMat = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: waterUniforms.uTime,
          uDeepColor: { value: new THREE.Color("#0369A1") },
          uShallowColor: { value: new THREE.Color("#38BDF8") },
          uFoamColor: { value: new THREE.Color("#E0F2FE") },
        },
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float w1 = sin(pos.x * 0.55 + uTime * 2.1) * cos(pos.y * 0.45 + uTime * 1.7);
            float w2 = sin((pos.x + pos.y) * 0.95 - uTime * 2.8) * 0.5;
            vWave = (w1 + w2) * 0.08;
            pos.z += vWave;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            float crest = smoothstep(0.03, 0.11, vWave);
            vec3 col = mix(uDeepColor, uShallowColor, 0.5 + vWave * 3.2);
            col = mix(col, uFoamColor, crest * 0.72);
            gl_FragColor = vec4(col, 0.78);
          }
        `,
      });
      const waterPlane = new THREE.Mesh(waterGeo, waterMat);
      waterPlane.rotation.x = -Math.PI / 2;
      waterPlane.position.y = (terrainConfig.water_level || 0.6) - 0.15;
      group.add(waterPlane);
      customWaterMesh = waterPlane;
    }
  } else {
    group.add(ground);
  }

  // Story-Authentic Main Path & Ground Architecture
  const isVolcanicBiome = envType === "volcano_island" || envType === "volcanic_cavern" || vLow.includes("volcano") || vLow.includes("lava");
  const isDesertBiome = envType === "desert_dunes" || vLow.includes("desert") || vLow.includes("dune");
  const isOceanBiome = envType === "deep_ocean" || envType === "underwater_kingdom" || vLow.includes("underwater");
  const isSnowBiome = envType === "snowy_wonderland" || vLow.includes("snow") || vLow.includes("ice");

  const cobbleTex = createCobblePathTexture(baseCfg.path, envType === "cyber_space");
  const pathMat = isVolcanicBiome
    ? new THREE.MeshStandardMaterial({
        color: "#1C1917",
        roughness: 0.90,
        metalness: 0.05,
        emissive: "#DC2626",
        emissiveIntensity: 0.55,
      })
    : isDesertBiome
    ? new THREE.MeshStandardMaterial({
        color: "#FEF08A",
        roughness: 0.95,
        metalness: 0.01,
      })
    : isSnowBiome
    ? new THREE.MeshStandardMaterial({
        color: "#93C5FD",
        roughness: 0.35,
        metalness: 0.15,
      })
    : new THREE.MeshStandardMaterial({
        color: "#FFFFFF",
        map: cobbleTex,
        roughness: 0.72,
        metalness: 0.05,
        ...(envType === "cyber_space" ? { emissive: "#06B6D4", emissiveIntensity: 0.25 } : {}),
      });

  // Sinuous Organic Ribbon Path (naturally winding S-curve rather than rigid box bar)
  const pathGeo = new THREE.PlaneGeometry(38, 2.85, 48, 2);
  pathGeo.rotateX(-Math.PI / 2);
  const pPos = pathGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const pz = pPos.getZ(i);
    const windZ = Math.sin(px * 0.22) * 0.42;
    pPos.setZ(i, pz + windZ);
    pPos.setY(i, 0.014 + Math.cos(pz * 1.1) * 0.008);
  }
  pathGeo.computeVertexNormals();
  const path = new THREE.Mesh(pathGeo, pathMat);
  path.receiveShadow = true;
  if (!isOceanBiome) {
    group.add(path);
  }

  // Scrolling Stepping Stones / Natural Terrain Slabs along path (shows real foot motion while walking!)
  const tileColor =
    isVolcanicBiome ? "#292524"
    : isDesertBiome ? "#CA8A04"
    : isSnowBiome ? "#E0F2FE"
    : envType === "cyber_space" ? "#22D3EE"
    : envType === "bedroom_cozy" ? "#F59E0B"
    : "#FFFBEB";

  const tileEmissive =
    isVolcanicBiome ? "#EA580C"
    : envType === "cyber_space" ? "#06B6D4"
    : undefined;
  const tileEmissiveIntensity =
    isVolcanicBiome ? 0.35
    : envType === "cyber_space" ? 0.45
    : 0;

  for (let i = 0; i < 18; i++) {
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.06, i % 2 === 0 ? 1.85 : 1.45),
      mat(tileColor, 0.65, 0.05, tileEmissive, tileEmissiveIntensity)
    );
    const bx = -16 + i * 1.9;
    tile.position.set(bx, 0.025, (i % 2 === 0 ? 0.15 : -0.15));
    tile.userData = { baseX: bx, range: 34.2, speedFactor: 1.0 };
    tile.receiveShadow = true;
    group.add(tile);
    pathTiles.push(tile);
  }

  // Synchronized Roadside Rocks, Boulders & Pebbles along path edges (1:1 lockstep with path tiles!)
  if (envType !== "bedroom_cozy") {
    const rockColor =
      envType === "volcano_island" || envType === "prehistoric_island" ? "#292524"
      : envType === "cyber_space" ? "#1E1B4B"
      : envType === "desert_dunes" ? "#CA8A04"
      : "#475569";
    const roadsideRockMat = mat(rockColor, 0.85, 0.05, envType === "volcano_island" ? "#EA580C" : undefined, envType === "volcano_island" ? 0.15 : 0);

    for (let r = 0; r < 20; r++) {
      const rockGeo = r % 3 === 0
        ? new THREE.DodecahedronGeometry(0.18 + (r % 4) * 0.06)
        : new THREE.SphereGeometry(0.14 + (r % 3) * 0.05, 7, 6);
      const roadsideRock = new THREE.Mesh(rockGeo, roadsideRockMat);
      // Anti-Clipping Scenery Clearance Corridor:
      // Roadside rocks are strictly anchored along the rear perimeter of the pathway
      // (Z <= -1.28m) so they NEVER cross between characters and camera (Z > 0)
      const rbx = -16.5 + r * 1.75;
      const rbz = -1.28 - (r % 4) * 0.28;
      roadsideRock.position.set(rbx, 0.06 + (r % 3) * 0.02, rbz);
      roadsideRock.rotation.set((r * 0.7) % 3, (r * 1.3) % 3, (r * 0.4) % 3);
      roadsideRock.scale.set(1.0 + (r % 2) * 0.3, 0.75, 1.0);
      roadsideRock.castShadow = true;
      roadsideRock.receiveShadow = true;
      roadsideRock.userData = { baseX: rbx, range: 35.0, speedFactor: 1.0 };
      group.add(roadsideRock);
      sceneryItems.push(roadsideRock);
    }
  }

  // Rolling Hills in Background (slow parallax layer)
  const hillColor =
    envType === "cyber_space" ? "#312E81"
    : envType === "snowy_wonderland" ? "#E2E8F0"
    : envType === "underwater_kingdom" ? "#0369A1"
    : envType === "bedroom_cozy" ? "#475569"
    : "#22C55E";
  if (envType !== "bedroom_cozy") {
    const hillPositions = [
      [-11, -0.3, -7.0, 3.9],
      [-4.2, -0.4, -8.5, 4.8],
      [3.5, -0.3, -7.2, 4.1],
      [11, -0.3, -8.0, 4.5],
    ];
    for (const [hx, hy, hz, hr] of hillPositions) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 28, 18), mat(hillColor, 0.88, 0.0));
      hill.scale.set(1.45, 0.65, 1.0);
      hill.position.set(hx, hy, hz);
      hill.userData = { baseX: hx, range: 28, speedFactor: 0.25 };
      hill.receiveShadow = true;
      group.add(hill);
      sceneryItems.push(hill);
    }

    // Far Cinematic Mountain Ridge Silhouettes for deep atmospheric parallax
    const mountainCol =
      envType === "cyber_space" ? "#1E1B4B"
      : envType === "snowy_wonderland" ? "#CBD5E1"
      : timeOfDay === "night" ? "#0F172A"
      : timeOfDay === "sunset" ? "#6D28D9"
      : "#0E7490";
    for (let m = 0; m < 6; m++) {
      const mx = -16 + m * 6.4;
      const mH = 4.2 + (m % 3) * 1.4;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(3.8 + (m % 2) * 0.9, mH, 7),
        mat(mountainCol, 0.95, 0.0)
      );
      peak.position.set(mx, mH * 0.36, -15.5 - (m % 2) * 2.2);
      peak.userData = { baseX: mx, range: 38, speedFactor: 0.08 };
      group.add(peak);
      sceneryItems.push(peak);
    }
  }

  // Distant Sky Sun / Moon Orb (non-glare sky backdrop element, zero character washout)
  const sunColor = timeOfDay === "night" ? "#FEF9C3" : timeOfDay === "sunset" ? "#F97316" : envType === "cyber_space" ? "#22D3EE" : "#FDE047";
  const showSkySun = envType !== "crystal_cave" && envType !== "volcanic_cavern" && envType !== "bedroom_cozy";
  if (showSkySun) {
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 20), mat(sunColor, 0.35, 0.0, sunColor, 0.38));
    sun.position.set(10.5, 8.0, -18.5);
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 20, 16),
      new THREE.MeshBasicMaterial({
        color: sunColor,
        transparent: true,
        opacity: 0.08,
        blending: THREE.NormalBlending,
        depthWrite: false,
      })
    );
    sunHalo.position.copy(sun.position);
    group.add(sun, sunHalo);
  }

  // Fluffy 3D Clouds (skip underwater & bedroom)
  if (envType !== "underwater_kingdom" && envType !== "bedroom_cozy") {
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      const cColor = envType === "cyber_space" ? "#6366F1" : timeOfDay === "sunset" ? "#FED7AA" : "#FFFFFF";
      const cMat = mat(cColor, 0.7, 0.0);
      for (const [cx, cy, cr] of [[-0.55, 0, 0.42], [0, 0.18, 0.56], [0.58, 0.02, 0.40]]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 12), cMat);
        puff.position.set(cx, cy, 0);
        cloud.add(puff);
      }
      cloud.position.set(-10 + i * 3.8, 4.1 + (i % 2) * 0.75, -6.2 - (i % 3));
      cloud.userData = { baseX: cloud.position.x };
      group.add(cloud);
      clouds.push(cloud);
    }
  }

  // Diverse Scrolling Scenery Landmarks (Trees, Lamps, Cottages, Arches, Flowers, Fountains, Crystals!)
  const makeLandmark = (idx: number, px: number, pz: number) => {
    const item = new THREE.Group();
    const variant = idx % 6;

    if (envType === "crystal_cave") {
      // Giant Glowing Bioluminescent Crystals & Stalactites
      const crystalCol = idx % 2 === 0 ? "#22D3EE" : "#A855F7";
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.72 + (variant % 3) * 0.2, 0),
        mat(crystalCol, 0.1, 0.2, crystalCol, 1.25)
      );
      crystal.position.y = 1.1;
      crystal.scale.set(0.65, 1.75, 0.65);
      const stalactite = new THREE.Mesh(
        new THREE.ConeGeometry(0.35, 1.8, 8),
        mat("#1E293B", 0.9, 0.1)
      );
      stalactite.rotation.x = Math.PI;
      stalactite.position.y = 3.6;
      item.add(crystal, stalactite);
      crystals.push(crystal);
    } else if (envType === "foggy_canyon_bridge") {
      // Craggy Canyon Rock Cliffs & Weathered Timber Posts
      const crag = new THREE.Mesh(
        new THREE.ConeGeometry(0.85 + (variant % 2) * 0.4, 2.8, 6),
        mat("#1E293B", 0.95, 0.05)
      );
      crag.position.y = 1.4;
      const ropePost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.10, 1.6, 8),
        mat("#78350F", 0.8, 0.05)
      );
      ropePost.position.set(0.45, 0.8, 0);
      item.add(crag, ropePost);
    } else if (envType === "peaceful_village") {
      if (variant % 2 === 0) {
        // Village Cottage with Chimney
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), mat("#FEF3C7", 0.75, 0.0));
        wall.position.y = 0.6;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.95, 4), mat("#EA580C", 0.55, 0.05));
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 1.62;
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.24), mat("#64748B", 0.85, 0.02));
        chimney.position.set(0.38, 1.85, -0.2);
        item.add(wall, roof, chimney);
      } else {
        // Village Stone Well with Wood Roof & Wildflower Bed
        const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.65, 12, 1, true), mat("#94A3B8", 0.8, 0.05));
        wellBase.position.y = 0.32;
        const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.45, 4), mat("#78350F", 0.7, 0.05));
        wellRoof.position.y = 1.25;
        wellRoof.rotation.y = Math.PI / 4;
        item.add(wellBase, wellRoof);
      }
    } else if (envType === "ancient_forest") {
      // Giant Ancient Gnarled Tree Trunk with Glowing Runes
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 2.2, 12), mat("#451A03", 0.88, 0.0));
      trunk.position.y = 1.1;
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 14), mat("#064E3B", 0.75, 0.0));
      canopy.position.set(0, 2.4, 0);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.04), mat("#FDE047", 0.1, 0.0, "#FACC15", 1.8));
      rune.position.set(0, 1.1, 0.32);
      item.add(trunk, canopy, rune);
    } else if (envType === "cyber_space" || envType === "sky_islands") {
      if (variant % 2 === 0) {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.62, 0),
          mat(idx % 2 === 0 ? "#22D3EE" : "#F472B6", 0.15, 0.3, idx % 2 === 0 ? "#22D3EE" : "#F472B6", 0.65)
        );
        crystal.position.y = 1.25;
        item.add(crystal);
        crystals.push(crystal);
      } else {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.10, 10, 24, Math.PI), mat("#38BDF8", 0.2, 0.4, "#22D3EE", 0.6));
        arch.position.y = 0.9;
        item.add(arch);
      }
    } else if (envType === "underwater_kingdom") {
      const coral = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.5, 10),
        mat(idx % 2 === 0 ? "#EC4899" : "#F97316", 0.5, 0.0, idx % 2 === 0 ? "#EC4899" : "#F97316", 0.25)
      );
      coral.position.y = 0.75;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), mat("#E0F2FE", 0.1, 0.3, "#67E8F9", 0.6));
      pearl.position.set(0.35, 0.2, 0.2);
      item.add(coral, pearl);
    } else if (envType === "snowy_wonderland") {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.8, 10), mat("#78350F", 0.8, 0));
      trunk.position.y = 0.4;
      const pine1 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.4, 12), mat("#0F766E", 0.65, 0));
      pine1.position.y = 1.4;
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.60, 0.85, 12), mat("#F8FAFC", 0.5, 0));
      snowCap.position.y = 1.95;
      item.add(trunk, pine1, snowCap);
    } else if (envType === "desert_dunes" || vLow.includes("desert") || vLow.includes("dune")) {
      if (variant % 2 === 0) {
        // Desert Palm Tree (curved trunk + lush palm fan fronds)
        const palmTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.2, 10), mat("#92400E", 0.85, 0.0));
        palmTrunk.position.y = 1.1;
        palmTrunk.rotation.z = -0.12;
        item.add(palmTrunk);
        for (let fr = 0; fr < 6; fr++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 5), mat("#15803D", 0.7, 0.0));
          frond.rotation.z = 1.1;
          frond.rotation.y = (fr * Math.PI) / 3;
          frond.position.set(0, 2.2, 0);
          item.add(frond);
        }
      } else {
        // Sandstone Ancient Obelisk / Mini Pyramid
        const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 4), mat("#CA8A04", 0.75, 0.05));
        obelisk.position.y = 1.2;
        obelisk.rotation.y = Math.PI / 4;
        item.add(obelisk);
      }
    } else if (envType === "alien_planet" || vLow.includes("alien")) {
      // Floating Bioluminescent Spore Pods & Spire
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.6, 6), mat("#4C1D95", 0.3, 0.2, "#8B5CF6", 0.8));
      spire.position.y = 1.3;
      const spore = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), mat("#22D3EE", 0.1, 0.4, "#06B6D4", 1.4));
      spore.position.set(0.4, 2.2, 0.2);
      item.add(spire, spore);
      crystals.push(spore);
    } else if (envType === "medieval_castle" || vLow.includes("castle")) {
      // Stone Turret Battlement
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 2.4, 12), mat("#475569", 0.85, 0.05));
      turret.position.y = 1.2;
      const battlements = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.65, 0.45, 12), mat("#334155", 0.9, 0.05));
      battlements.position.y = 2.45;
      item.add(turret, battlements);
    } else if (envType === "deep_ocean") {
      const kelp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.6, 8), mat("#047857", 0.5, 0.1, "#10B981", 0.35));
      kelp.position.y = 1.3;
      kelp.rotation.z = 0.15;
      const anemone = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat("#EC4899", 0.2, 0.2, "#F43F5E", 0.85));
      anemone.position.set(0.3, 0.35, 0.2);
      item.add(kelp, anemone);
    } else if (envType === "magical_waterfall") {
      // Cascading Waterfall Rocks & Crystal Splash
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 + (variant % 3) * 0.3), mat("#334155", 0.85, 0.05));
      rock.position.y = 0.85;
      const waterSplash = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.12, 8, 16), mat("#67E8F9", 0.2, 0.4, "#22D3EE", 0.75));
      waterSplash.rotation.x = Math.PI / 2;
      waterSplash.position.y = 0.2;
      item.add(rock, waterSplash);
    } else if (envType === "flower_meadow") {
      // Lush multi-colored flower bushes with fluttering blossoms
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), mat("#22C55E", 0.75, 0));
      bush.scale.set(1.3, 0.7, 1.1);
      bush.position.y = 0.35;
      item.add(bush);
      const flColors = ["#F43F5E", "#FBBF24", "#38BDF8", "#C084FC", "#EC4899"];
      for (let f = 0; f < 5; f++) {
        const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat(flColors[f], 0.25, 0.1, flColors[f], 0.5));
        blossom.position.set(-0.35 + f * 0.18, 0.62 + (f % 2) * 0.15, 0.15);
        item.add(blossom);
      }
    } else if (envType === "forest_fork_path") {
      if (variant % 2 === 0) {
        // Signpost at fork
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 1.8, 8), mat("#78350F", 0.8, 0.05));
        post.position.y = 0.9;
        const signL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.04), mat("#B45309", 0.7, 0.0));
        signL.position.set(-0.25, 1.5, 0.05);
        signL.rotation.z = 0.12;
        const signR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.04), mat("#92400E", 0.7, 0.0));
        signR.position.set(0.25, 1.25, -0.05);
        signR.rotation.z = -0.12;
        item.add(post, signL, signR);
      } else {
        // Mossy perch boulder
        const boulder = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mat("#475569", 0.85, 0.05));
        boulder.scale.set(1.2, 0.7, 1.0);
        boulder.position.y = 0.35;
        item.add(boulder);
      }
    } else if (envType === "forest_fallen_log") {
      // Mossy fallen obstacle tree trunk and tangled branches
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.30, 2.4, 10), mat("#451A03", 0.9, 0.0));
      log.rotation.z = Math.PI / 2.2;
      log.position.set(0, 0.32, 0);
      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat("#15803D", 0.85, 0.0));
      moss.scale.set(1.4, 0.5, 0.8);
      moss.position.set(0.2, 0.45, 0.1);
      item.add(log, moss);
    } else if (envType === "sunset_hill") {
      // Sunset grassy knoll crest with warm golden stones
      const knoll = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), mat("#65A30D", 0.8, 0.0));
      knoll.scale.set(1.6, 0.5, 1.2);
      knoll.position.y = 0.25;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28), mat("#EA580C", 0.7, 0.1));
      rock.position.set(0.4, 0.52, 0.1);
      item.add(knoll, rock);
    } else if (envType === "volcano_island" || envType === "volcanic_cavern" || vLow.includes("volcano") || vLow.includes("lava")) {
      if (variant % 3 === 0) {
        // Volcanic Basalt Fumarole Vent with Glowing Magma Rim & Ash Plume
        const vent = new THREE.Mesh(new THREE.ConeGeometry(0.75 + (variant % 2) * 0.3, 2.2, 7), mat("#1C1917", 0.9, 0.05));
        vent.position.y = 1.1;
        const magmaRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.08, 8, 16), mat("#EA580C", 0.3, 0.1, "#DC2626", 1.8));
        magmaRim.rotation.x = Math.PI / 2;
        magmaRim.position.y = 2.15;
        const ashGlow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mat("#F97316", 0.1, 0.0, "#EA580C", 1.5, true, 0.65));
        ashGlow.position.y = 2.45;
        item.add(vent, magmaRim, ashGlow);
      } else if (variant % 3 === 1) {
        // Prehistoric Volcanic Cycad Palm / Giant Fern with Fan Fronds
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.4, 8), mat("#451A03", 0.9, 0.0));
        trunk.position.y = 1.2;
        item.add(trunk);
        for (let fr = 0; fr < 6; fr++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.8, 5), mat("#15803D", 0.75, 0.0));
          frond.scale.set(1.0, 1.0, 0.18);
          frond.rotation.z = 1.15;
          frond.rotation.y = (fr * Math.PI) / 3;
          frond.position.set(0, 2.35, 0);
          item.add(frond);
        }
      } else {
        // Jagged Obsidian Basalt Crags
        const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 + (variant % 2) * 0.4), mat("#292524", 0.85, 0.05, "#DC2626", 0.15));
        crag.scale.set(0.9, 1.6, 0.9);
        crag.position.y = 1.1;
        item.add(crag);
      }
    } else if (envType === "prehistoric_island" || vLow.includes("prehistoric") || vLow.includes("dinosaur")) {
      if (variant % 2 === 0) {
        // Prehistoric Giant Cycad Palm Tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 2.8, 8), mat("#78350F", 0.85, 0.0));
        trunk.position.y = 1.4;
        item.add(trunk);
        for (let fr = 0; fr < 7; fr++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), mat("#16A34A", 0.70, 0.0));
          frond.scale.set(1.0, 1.0, 0.2);
          frond.rotation.z = 1.2;
          frond.rotation.y = (fr * Math.PI * 2) / 7;
          frond.position.set(0, 2.75, 0);
          item.add(frond);
        }
      } else {
        // Prehistoric Ancient Mossy Boulders & Fern Cluster
        const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95), mat("#334155", 0.85, 0.05));
        boulder.position.y = 0.75;
        const fern = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 5), mat("#22C55E", 0.7, 0.0));
        fern.position.set(0.35, 0.85, 0.2);
        item.add(boulder, fern);
      }
    } else if ((envType === "candy_forest" || vLow.includes("mushroom") || vLow.includes("shroom")) && (variant === 0 || variant === 2 || variant === 5)) {
      // Giant Magical Cartoon Mushroom Landmark (Disney/Pixar style)
      const shroomCol = variant === 0 ? "#EC4899" : variant === 2 ? "#8B5CF6" : "#06B6D4";
      const shroomDotCol = variant === 0 ? "#FDE047" : "#FFFFFF";
      const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.8, 12), mat("#FDFBF7", 0.6, 0.05));
      mStem.position.y = 0.9;
      mStem.castShadow = true;
      const mCap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), mat(shroomCol, 0.25, 0.1, shroomCol, 0.35));
      mCap.position.y = 1.75;
      mCap.scale.set(1.15, 0.72, 1.15);
      mCap.castShadow = true;
      item.add(mStem, mCap);
      // Glowing Polka Dots
      for (const [dx, dy, dz] of [[-0.45, 2.1, 0.35], [0.45, 2.05, -0.3], [0.1, 2.3, 0.45], [-0.3, 2.15, -0.4]] as [number, number, number][]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mat(shroomDotCol, 0.2, 0.1, shroomDotCol, 0.8));
        dot.position.set(dx, dy, dz);
        item.add(dot);
      }
    } else if (variant === 0) {
      // Multi-Cluster Lush Pixar Stylized Tree (flared trunk + 4 asymmetric canopy lobes)
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 1.35, 12), mat("#78350F", 0.85, 0.0));
      trunk.position.y = 0.68;
      trunk.castShadow = true;
      const leafMain = envType === "enchanted_forest" ? "#A855F7" : "#16A34A";
      const leafHi = envType === "enchanted_forest" ? "#38BDF8" : "#4ADE80";
      const leafWarm = envType === "enchanted_forest" ? "#C084FC" : "#22C55E";
      const clusters: [number, number, number, number, string][] = [
        [0, 1.62, 0, 0.78, leafMain],
        [-0.36, 1.48, 0.14, 0.56, leafWarm],
        [0.38, 1.54, -0.10, 0.58, leafHi],
        [0.08, 2.08, 0.06, 0.52, leafHi],
      ];
      item.add(trunk);
      for (const [cx, cy, cz, cr, col] of clusters) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(cr, 16, 14), mat(col, 0.68, 0.0));
        lobe.position.set(cx, cy, cz);
        lobe.castShadow = true;
        item.add(lobe);
      }
    } else if (variant === 1) {
      const isVillageOrPark = envType === "peaceful_village" || envType.includes("village") || envType === "sunny_park" || envType === "playground_park" || envType === "lantern_festival";
      if (isVillageOrPark) {
        // Decorative Fairytale Lamp Post + Warm Lantern Crown
        const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.24, 10), mat("#1E293B", 0.45, 0.55));
        basePedestal.position.y = 0.12;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.25, 10), mat("#334155", 0.4, 0.55));
        pole.position.y = 1.15;
        pole.castShadow = true;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mat("#FEF08A", 0.1, 0.1, "#FBBF24", 1.25));
        globe.position.y = 2.34;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 10), mat("#1E293B", 0.4, 0.6));
        cap.position.y = 2.55;
        item.add(basePedestal, pole, globe, cap);
        if ((timeOfDay === "night" || timeOfDay === "sunset") && idx <= 6) {
          const glow = new THREE.PointLight("#FBBF24", 1.1, 5.5, 2);
          glow.position.set(0, 2.2, 0.2);
          item.add(glow);
        }
      } else {
        // Natural Forest Stone & Wildflower Outcrop (NO artificial lamp post in nature!)
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65), mat("#475569", 0.85, 0.05));
        rock.position.y = 0.45;
        const flora = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat("#22C55E", 0.7, 0.0));
        flora.position.set(0.25, 0.55, 0.1);
        item.add(rock, flora);
      }
    } else if (variant === 2) {
      const isVillageOrPark = envType === "peaceful_village" || envType.includes("village") || envType === "sunny_park" || envType === "playground_park" || envType === "lantern_festival";
      if (isVillageOrPark) {
        // Fairytale Cottage with Glowing Warm Windows & Stone Chimney
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.18, 1.18), mat("#FEF3C7", 0.72, 0.0));
        wall.position.y = 0.59;
        wall.castShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.24, 1.02, 4), mat("#E11D48", 0.48, 0.06));
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 1.66;
        roof.castShadow = true;
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.24), mat("#94A3B8", 0.85, 0.02));
        chimney.position.set(0.38, 1.85, -0.2);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.64, 0.06), mat("#78350F", 0.7, 0.0));
        door.position.set(0, 0.32, 0.58);
        const winMat = mat("#FEF08A", 0.15, 0.0, "#FBBF24", 0.95);
        const winL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.05), winMat);
        winL.position.set(-0.42, 0.68, 0.58);
        const winR = winL.clone();
        winR.position.x = 0.42;
        item.add(wall, roof, chimney, door, winL, winR);
      } else {
        // Multi-Lobe Organic Pixar Tree Canopy (3 asymmetric clusters + flared roots)
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 1.55, 10), mat("#451A03", 0.88, 0.0));
        trunk.position.y = 0.77;
        trunk.castShadow = true;
        const lobeMain = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 14), mat("#15803D", 0.72, 0.0));
        lobeMain.scale.set(1.12, 0.95, 1.05);
        lobeMain.position.set(0, 1.98, 0);
        lobeMain.castShadow = true;
        const lobeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), mat("#16A34A", 0.68, 0.0));
        lobeLeft.position.set(-0.56, 1.72, 0.22);
        const lobeRight = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), mat("#22C55E", 0.65, 0.0));
        lobeRight.position.set(0.52, 1.78, -0.18);
        item.add(trunk, lobeMain, lobeLeft, lobeRight);
      }
    } else if (variant === 3) {
      // Glowing Flower Bed Cluster
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), mat("#16A34A", 0.7, 0));
      bush.scale.set(1.4, 0.65, 1.0);
      bush.position.y = 0.25;
      item.add(bush);
      const flColors = ["#F43F5E", "#FACC15", "#38BDF8", "#C084FC"];
      for (let f = 0; f < 4; f++) {
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat(flColors[f], 0.2, 0.1, flColors[f], 0.6));
        fl.position.set(-0.35 + f * 0.23, 0.52 + (f % 2) * 0.12, 0.18);
        item.add(fl);
      }
    } else if (variant === 4) {
      // Stone Garden Archway / Signpost
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 1.8, 10), mat("#CBD5E1", 0.6, 0.05));
      postL.position.set(-0.55, 0.9, 0);
      const postR = postL.clone();
      postR.position.x = 0.55;
      const topArch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.10, 8, 16, Math.PI), mat("#CBD5E1", 0.6, 0.05));
      topArch.position.y = 1.78;
      item.add(postL, postR, topArch);
    } else {
      // Glowing Mushrooms / Crystal Garden
      for (const [mx, mh, mr, col] of [[-0.25, 0.55, 0.32, "#A855F7"], [0.22, 0.38, 0.22, "#22D3EE"]] as [number, number, number, string][]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, mh, 8), mat("#F8FAFC", 0.7, 0));
        stem.position.set(mx, mh / 2, 0);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(mr, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(col, 0.3, 0, col, 0.45));
        cap.position.set(mx, mh, 0);
        item.add(stem, cap);
      }
    }

    item.position.set(px, 0, pz);
    const isRoadside = Math.abs(pz) < 3.2;
    item.userData = {
      baseX: px,
      range: 36,
      speedFactor: isRoadside ? 1.0 : (pz < -3.5 ? 0.65 : 0.92),
      isBreezeSway: variant === 0 || variant === 3 || variant === 5,
    };
    group.add(item);
    sceneryItems.push(item);
  };

  if (envType !== "bedroom_cozy") {
    const isSpecialBeatEnv =
      envType === "forest_fork_path" ||
      envType === "forest_fallen_log" ||
      envType === "magical_waterfall" ||
      envType === "flower_meadow" ||
      envType === "sunset_hill" ||
      envType === "grassy_hill_sunset";

    for (let i = 0; i < 14; i++) {
      const px = -16.5 + i * 2.6;
      // All landmarks are strictly anchored in midground and background (Z <= -1.55m)
      // to keep the entire character staging corridor clear of obstructions
      let pz = i % 3 === 0 ? -4.8 : i % 3 === 1 ? -2.8 : -1.55;
      if (isSpecialBeatEnv && Math.abs(px) < 3.2 && Math.abs(pz) < 2.5) {
        pz = -4.6;
      }
      makeLandmark(i, px, pz);
    }

    // Dynamic Story-Visual Props Synthesizer: builds environment props directly from collected visual words!
    if ((vLow.includes("river") || vLow.includes("stream") || vLow.includes("creek") || vLow.includes("pond")) && envType !== "temple_bridge" && envType !== "magical_waterfall") {
      if (!waterUniforms) {
        waterUniforms = { uTime: { value: 0 } };
      }
      const streamMat = new THREE.MeshStandardMaterial({
        color: "#0284C7",
        roughness: 0.14,
        metalness: 0.18,
        emissive: "#0369A1",
        emissiveIntensity: 0.18,
      });
      const streamGeo = new THREE.PlaneGeometry(36, 2.4, 24, 4);
      streamGeo.rotateX(-Math.PI / 2);
      const stream = new THREE.Mesh(streamGeo, streamMat);
      stream.position.set(0, 0.025, -4.1);
      group.add(stream);
      for (let rs = 0; rs < 10; rs++) {
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (rs % 2) * 0.1), mat("#64748B", 0.85, 0.05));
        const sx = -14 + rs * 3.1;
        stone.position.set(sx, 0.14, -2.85 + (rs % 2) * 0.2);
        stone.userData = { baseX: sx, speedFactor: 0.85 };
        group.add(stone);
        sceneryItems.push(stone);
      }
    }

    if (vLow.includes("flower") || vLow.includes("blossom") || vLow.includes("meadow") || vLow.includes("petal")) {
      const fPalette = ["#F43F5E", "#FBBF24", "#A855F7", "#38BDF8", "#FB7185"];
      for (let fi = 0; fi < 12; fi++) {
        const fCluster = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.35, 6), mat("#16A34A", 0.7, 0));
        stem.position.y = 0.18;
        const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat(fPalette[fi % fPalette.length], 0.35, 0.05, fPalette[fi % fPalette.length], 0.2));
        blossom.position.y = 0.36;
        fCluster.add(stem, blossom);
        const fx = -14 + fi * 2.55;
        const fz = fi % 2 === 0 ? -2.0 : 2.1;
        fCluster.position.set(fx, 0, fz);
        fCluster.userData = { baseX: fx, speedFactor: 0.92, isBreezeSway: true };
        group.add(fCluster);
        sceneryItems.push(fCluster);
      }
    }

    if (vLow.includes("boulder") || vLow.includes("cliff") || vLow.includes("ruin") || vLow.includes("ancient stone")) {
      for (let bi = 0; bi < 6; bi++) {
        const bx = -13 + bi * 5.0;
        const pillar = new THREE.Mesh(
          vLow.includes("ruin") ? new THREE.CylinderGeometry(0.32, 0.38, 1.8 + (bi % 2) * 0.6, 10) : new THREE.DodecahedronGeometry(0.75 + (bi % 2) * 0.25),
          mat("#475569", 0.88, 0.04)
        );
        pillar.position.set(bx, vLow.includes("ruin") ? 0.9 : 0.45, -5.2 - (bi % 2) * 1.4);
        pillar.userData = { baseX: bx, speedFactor: 0.58 };
        group.add(pillar);
        sceneryItems.push(pillar);
      }
    }

    if (vLow.includes("rainbow") && sceneProp !== "rainbow_hill" && sceneProp !== "rainbow_hillside") {
      const rColors = ["#EF4444", "#F59E0B", "#FACC15", "#22C55E", "#38BDF8", "#8B5CF6"];
      rColors.forEach((rc, ri) => {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(9.0 - ri * 0.26, 0.11, 10, 44, Math.PI),
          mat(rc, 0.35, 0, rc, 0.28, true, 0.72)
        );
        arc.position.set(0, 0.8, -14.5);
        group.add(arc);
      });
    }
  }

  // Castle towers for magical_castle & royal_garden
  if (envType === "magical_castle" || envType === "royal_garden") {
    for (const tx of [-3.4, 0, 3.4]) {
      const h = tx === 0 ? 4.4 : 3.3;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, h, 16), mat("#E2E8F0", 0.6, 0.05));
      tower.position.set(tx, h / 2, -6.8);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.3, 16), mat(tx === 0 ? "#EC4899" : "#6366F1", 0.4, 0.1));
      roof.position.set(tx, h + 0.65, -6.8);
      group.add(tower, roof);
    }
  }

  // ==================== INTERACTIVE 3D PROPS (BED, BENCH, SLIDE, BOX/CRYSTAL, MAGIC TREE, BRIDGE, BALCONY) ====================
  const activeProp = sceneProp || (
    envType === "bedroom_cozy" ? "bed"
    : envType === "cozy_wooden_cabin" ? "warm_fireplace_feast"
    : envType === "playground_park" ? "slide"
    : envType === "temple_bridge" ? "bridge"
    : envType === "castle_balcony" ? "balcony"
    : envType === "royal_garden" ? "golden_box"
    : ""
  );

  if (activeProp === "bed" || (envType === "bedroom_cozy" && (!activeProp || activeProp === "bed"))) {
    // Cozy bedroom rug, wall window & twin 3D beds
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.03, 32), mat("#C084FC", 0.85, 0));
    rug.position.set(0, 0.02, -0.1);
    group.add(rug);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 0.25), mat("#312E81", 0.85, 0));
    wall.position.set(0, 2.5, -2.5);
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 0.12), mat("#1E1B4B", 0.3, 0.1, "#38BDF8", 0.35));
    windowFrame.position.set(0, 2.7, -2.35);
    const moonLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat("#FEF08A", 0.1, 0, "#FACC15", 0.95));
    moonLamp.position.set(0, 0.95, -0.8);
    const nightStand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.52), mat("#78350F", 0.7, 0));
    nightStand.position.set(0, 0.36, -0.8);
    group.add(wall, windowFrame, nightStand, moonLamp);

    const bedColors = ["#38BDF8", "#F472B6"];
    [-1.15, 1.15].forEach((bx, bi) => {
      const bed = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.38, 2.15), mat("#78350F", 0.7, 0.05));
      frame.position.y = 0.22;
      const headBoard = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.88, 0.14), mat("#92400E", 0.65, 0.05));
      headBoard.position.set(0, 0.52, -1.04);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.98), mat("#F8FAFC", 0.6, 0));
      mattress.position.y = 0.48;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.25), mat(bedColors[bi], 0.7, 0));
      blanket.position.set(0, 0.57, 0.34);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.42), mat("#FEF3C7", 0.7, 0));
      pillow.position.set(0, 0.64, -0.70);
      bed.add(frame, headBoard, mattress, blanket, pillow);
      bed.position.set(bx, 0, -0.35);
      group.add(bed);
    });
  } else if (activeProp === "harvest_basket" || activeProp === "harvest_nuts_fruit") {
    // 3D Harvest Basket with Acorns, Nuts, Berries & Woven Wicker Details
    const basketGroup = new THREE.Group();
    basketGroup.name = "HarvestBasketProp";

    // Cute soft moss patch underneath
    const mossPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.36, 0.02, 18),
      mat("#15803D", 0.9, 0.0)
    );
    mossPatch.position.y = 0.01;
    basketGroup.add(mossPatch);

    // Tapered woven wicker basket body
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.18, 0.28, 18),
      mat("#92400E", 0.65, 0.05)
    );
    basket.position.set(0, 0.15, 0);
    basketGroup.add(basket);

    // Woven upper rim
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.024, 8, 22),
      mat("#78350F", 0.60, 0.05)
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.position.set(0, 0.29, 0);
    basketGroup.add(topRim);

    // Base rim
    const baseRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.016, 6, 18),
      mat("#78350F", 0.60, 0.05)
    );
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.set(0, 0.02, 0);
    basketGroup.add(baseRim);

    // Arched overhead wicker handle
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.022, 8, 24, Math.PI),
      mat("#B45309", 0.55, 0.05)
    );
    handle.position.set(0, 0.29, 0);
    handle.rotation.z = Math.PI;
    handle.rotation.y = 0.25;
    basketGroup.add(handle);

    // Acorns with caps, hazelnuts, shiny red berries & forest nuts piled inside
    for (let ni = 0; ni < 16; ni++) {
      const angle = ni * 0.95;
      const radius = 0.06 + ((ni % 4) * 0.04);
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const py = 0.24 + ((ni % 3) * 0.035);

      if (ni % 4 === 0) {
        // High-detail cartoon acorn (nut + dark cap)
        const acornGroup = new THREE.Group();
        acornGroup.position.set(px, py, pz);
        const acornBody = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), mat("#D97706", 0.45, 0));
        acornBody.scale.set(0.9, 1.25, 0.9);
        const acornCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.035, 0.025, 8), mat("#451A03", 0.85, 0));
        acornCap.position.y = 0.04;
        acornGroup.add(acornBody, acornCap);
        acornGroup.rotation.z = (ni - 2) * 0.25;
        basketGroup.add(acornGroup);
      } else if (ni % 4 === 1) {
        // Vibrant glossy forest berry
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat("#EF4444", 0.25, 0.1, "#DC2626", 0.3));
        berry.position.set(px, py, pz);
        basketGroup.add(berry);
      } else if (ni % 4 === 2) {
        // Purple wild blackberry
        const pBerry = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mat("#8B5CF6", 0.3, 0.05));
        pBerry.position.set(px, py, pz);
        basketGroup.add(pBerry);
      } else {
        // Golden hazelnut
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat("#F59E0B", 0.45, 0));
        nut.position.set(px, py, pz);
        basketGroup.add(nut);
      }
    }

    // A crisp red apple nestled on the basket rim
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mat("#DC2626", 0.3, 0.05));
    apple.position.set(0.14, 0.29, 0.06);
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 5), mat("#22C55E", 0.4, 0));
    leaf.position.set(0.14, 0.36, 0.06);
    leaf.rotation.z = 0.5;
    basketGroup.add(apple, leaf);

    // Positioned safely in center foreground with ample clearance from both characters!
    basketGroup.position.set(0.05, 0, 0.48);
    basketGroup.rotation.y = 0.15;
    group.add(basketGroup);
  } else if (activeProp === "carrot_fruit_basket") {
    // 3D Fruit & Carrot Basket with Woven Texture, Plump Carrots & Apples
    const cGroup = new THREE.Group();
    cGroup.name = "CarrotFruitBasketProp";

    // Cute soft grass base
    const grassBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.36, 0.02, 18),
      mat("#166534", 0.9, 0.0)
    );
    grassBase.position.y = 0.01;
    cGroup.add(grassBase);

    // Tapered wicker basket
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.19, 0.28, 18),
      mat("#B45309", 0.65, 0.05)
    );
    b.position.set(0, 0.15, 0);
    cGroup.add(b);

    // Upper woven rim
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.025, 8, 22),
      mat("#92400E", 0.60, 0.05)
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.position.set(0, 0.29, 0);
    cGroup.add(topRim);

    // Base rim
    const baseRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.016, 6, 18),
      mat("#92400E", 0.60, 0.05)
    );
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.set(0, 0.02, 0);
    cGroup.add(baseRim);

    // Overhead wicker handle
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 8, 24, Math.PI),
      mat("#78350F", 0.55, 0.05)
    );
    handle.position.set(0, 0.29, 0);
    handle.rotation.z = Math.PI;
    handle.rotation.y = -0.25;
    cGroup.add(handle);

    // Plump cartoon carrots fanned out naturally with fresh leafy greens
    for (let ci = 0; ci < 4; ci++) {
      const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 10), mat("#F97316", 0.35, 0.02));
      carrot.rotation.x = 0.35 + (ci % 2) * 0.15;
      carrot.rotation.z = (ci - 1.5) * 0.28;
      carrot.position.set((ci - 1.5) * 0.09, 0.26, -0.02 + (ci % 2) * 0.05);

      const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.15, 6), mat("#22C55E", 0.4, 0));
      leaf1.position.set((ci - 1.5) * 0.09, 0.40, -0.02);
      leaf1.rotation.z = (ci - 1.5) * 0.25;

      const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.12, 6), mat("#16A34A", 0.4, 0));
      leaf2.position.set((ci - 1.5) * 0.09 + 0.02, 0.38, 0.01);
      leaf2.rotation.x = 0.2;

      cGroup.add(carrot, leaf1, leaf2);
    }

    // 2 shiny red apples + 1 golden pear + purple berries
    const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mat("#DC2626", 0.28, 0.05));
    apple1.position.set(-0.12, 0.26, 0.10);
    const apple2 = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mat("#EF4444", 0.28, 0.05));
    apple2.position.set(0.11, 0.26, 0.10);

    const pear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat("#FACC15", 0.35, 0.05));
    pear.scale.set(0.85, 1.25, 0.85);
    pear.position.set(0.0, 0.27, 0.12);

    cGroup.add(apple1, apple2, pear);

    for (let bi = 0; bi < 6; bi++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mat("#7C3AED", 0.3, 0.05));
      berry.position.set(Math.cos(bi * 1.1) * 0.14, 0.28, Math.sin(bi * 1.1) * 0.08);
      cGroup.add(berry);
    }

    // Positioned safely in center foreground with ample clearance from both characters!
    cGroup.position.set(0.05, 0, 0.48);
    cGroup.rotation.y = -0.15;
    group.add(cGroup);
  } else if (activeProp === "warm_fireplace_feast" || activeProp === "warm_fireplace_table") {
    // 3D Warm Stone Fireplace with Hearth & Feast Table
    const fpGroup = new THREE.Group();
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.65), mat("#475569", 0.8, 0));
    mantle.position.set(0, 0.9, -1.8);
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 0.45), mat("#0F172A", 0.9, 0));
    firebox.position.set(0, 0.55, -1.65);
    // Glowing warm flames
    const flames = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.72, 8),
      mat("#F59E0B", 0.1, 0, "#EF4444", 1.8)
    );
    flames.position.set(0, 0.52, -1.55);
    // Feast table with food platters
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.95), mat("#78350F", 0.65, 0));
    table.position.set(0, 0.42, -0.45);
    fpGroup.add(mantle, firebox, flames, table);
    group.add(fpGroup);
  } else if (activeProp === "cozy_wooden_cabin") {
    // 3D Rustic Log Cabin with Warm Glowing Window
    const cabin = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 0.35), mat("#78350F", 0.8, 0));
    wall.position.set(0.8, 2.1, -1.8);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.15), mat("#FEF08A", 0.1, 0, "#F59E0B", 1.4));
    win.position.set(1.6, 2.2, -1.65);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.15), mat("#92400E", 0.7, 0));
    door.position.set(-0.6, 1.15, -1.65);
    cabin.add(wall, win, door);
    group.add(cabin);
  } else if (activeProp === "spring_carrot_garden") {
    // 3D Spring Garden Patch with Sprouting Carrots & Wildflowers
    const garden = new THREE.Group();
    const soil = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 2.2), mat("#451A03", 0.9, 0));
    soil.position.set(0, 0.05, 0.1);
    garden.add(soil);
    for (let gx = -1.6; gx <= 1.6; gx += 0.55) {
      for (let gz = -0.6; gz <= 0.6; gz += 0.55) {
        const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), mat("#22C55E", 0.4, 0));
        sprout.position.set(gx + (Math.random() - 0.5) * 0.1, 0.18, gz);
        garden.add(sprout);
      }
    }
    group.add(garden);
  } else if (activeProp === "rainbow_hill" || activeProp === "rainbow_hillside") {
    // 3D Arching Vibrant Rainbow
    const rGroup = new THREE.Group();
    const rColors = ["#EF4444", "#F59E0B", "#FACC15", "#22C55E", "#38BDF8", "#8B5CF6"];
    rColors.forEach((rc, ri) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(8.2 - ri * 0.28, 0.14, 12, 48, Math.PI),
        mat(rc, 0.2, 0, rc, 0.85, true, 0.85)
      );
      ring.position.set(0, 0.5, -9.5);
      rGroup.add(ring);
    });
    group.add(rGroup);
  } else if (activeProp === "bench") {
    // Detailed 3D Wooden & Wrought-Iron Park Bench
    const bench = new THREE.Group();
    const woodMat = mat("#B45309", 0.65, 0.05);
    const ironMat = mat("#1E293B", 0.4, 0.7);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.10, 0.72), woodMat);
    seat.position.set(0, 0.52, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.52, 0.10), woodMat);
    back.position.set(0, 0.88, -0.32);
    back.rotation.x = -0.15;
    bench.add(seat, back);
    for (const lx of [-1.08, 1.08]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.52, 0.62), ironMat);
      legF.position.set(lx, 0.26, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.68), ironMat);
      arm.position.set(lx, 0.72, 0);
      bench.add(legF, arm);
    }
    bench.position.set(0, 0, -0.18);
    group.add(bench);
  } else if (activeProp === "slide" || envType === "playground_park") {
    // Colorful 3D Playground Rainbow Slide
    const slideGroup = new THREE.Group();
    const frameMat = mat("#2563EB", 0.45, 0.1);
    const chuteMat = mat("#F59E0B", 0.25, 0.1);
    // Support posts
    for (const [px, pz] of [[-1.35, -0.35], [-1.35, 0.35], [-0.75, -0.35], [-0.75, 0.35]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.05, 10), frameMat);
      post.position.set(px, 1.02, pz);
      slideGroup.add(post);
    }
    // Top platform
    const plat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.82), mat("#EC4899", 0.4, 0.1));
    plat.position.set(-1.05, 1.85, 0);
    slideGroup.add(plat);
    // Ladder rungs
    for (let r = 0; r < 5; r++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.70, 8), mat("#FACC15", 0.3, 0.2));
      rung.rotation.x = Math.PI / 2;
      rung.position.set(-1.38, 0.35 + r * 0.34, 0);
      slideGroup.add(rung);
    }
    // Inclined slide chute
    const chute = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.10, 0.76), chuteMat);
    chute.position.set(0.32, 1.04, 0);
    chute.rotation.z = -0.62;
    slideGroup.add(chute);
    for (const sz of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 0.06), mat("#EF4444", 0.4, 0.1));
      rail.position.set(0.32, 1.14, sz);
      rail.rotation.z = -0.62;
      slideGroup.add(rail);
    }
    slideGroup.position.set(0, 0, 0.15);
    group.add(slideGroup);
  } else if (activeProp === "bridge" || envType === "temple_bridge") {
    // Shimmering Magical River below the Floating Rune Bridge (Scene 3)
    const river = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.08, 6.0),
      mat("#0284C7", 0.16, 0.25, "#38BDF8", 0.55)
    );
    river.position.set(0, 0.02, 0.3);
    group.add(river);
  } else if (activeProp === "balcony" || envType === "castle_balcony") {
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 0.18), mat("#CBD5E1", 0.5, 0.1));
    railBar.position.set(0, 0.92, 0.65);
    group.add(railBar);
    for (let px = -3.0; px <= 3.0; px += 0.75) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.90, 10), mat("#94A3B8", 0.5, 0.1));
      baluster.position.set(px, 0.45, 0.65);
      group.add(baluster);
    }
  }

  // Attach Rich Scripted 3D Beat Props (Easel, Golden Chest, Crystal + SkyBeam, Magic Tree, Floating Planks, Hair Lasso, Bloom Flowers, Maximus, Pascal, Lanterns, Novel 3D Props)
  const beatProps = buildBeatProps3D(envType, activeProp, visualDesc, targetObjects);
  group.add(beatProps.group);

  // Weather Particles & Biome-Adaptive Atmospheric Ambient Dynamics
  const isVolcanic = envType.includes("volcano") || envType.includes("volcanic") || vLow.includes("lava");
  const isForestMeadow = envType.includes("forest") || envType === "flower_meadow" || envType === "royal_garden";
  const isCosmicMagic = envType.includes("cyber") || envType === "crystal_cave" || envType.includes("sky");

  const baseAtmosphereCount = isVolcanic ? 26 : isForestMeadow ? 22 : isCosmicMagic ? 24 : 16;
  const particleCount = effectiveWeather === "clear" ? baseAtmosphereCount : effectiveWeather === "butterflies" ? 28 : effectiveWeather === "lanterns" ? 22 : 36;
  const confettiPalette = ["#F43F5E", "#FACC15", "#22D3EE", "#A855F7", "#4ADE80"];
  for (let i = 0; i < particleCount; i++) {
    if (effectiveWeather === "butterflies") {
      const bf = new THREE.Group();
      const bCol = i % 3 === 0 ? "#FACC15" : "#38BDF8";
      const bMat = mat(bCol, 0.15, 0.1, bCol, 0.95);
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.015), bMat);
      wL.position.x = -0.06;
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.015), bMat);
      wR.position.x = 0.06;
      bf.add(wL, wR);
      bf.position.set(Math.sin(i * 5.7) * 5.2, 0.6 + ((i * 0.41) % 3.0), Math.cos(i * 4.3) * 3.5);
      bf.userData = { baseX: bf.position.x, baseY: bf.position.y, phase: i * 0.8, isButterfly: true };
      group.add(bf);
      particles.push(bf);
      continue;
    }

    if (weather === "lanterns") {
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.28, 12),
        mat("#FDE047", 0.2, 0.0, "#F59E0B", 1.15)
      );
      lantern.position.set(Math.sin(i * 6.1) * 6.5, 0.6 + ((i * 0.55) % 4.5), -1.5 - (i % 5) * 1.4);
      lantern.userData = { baseX: lantern.position.x, baseY: lantern.position.y, phase: i * 0.7, isLantern: true };
      group.add(lantern);
      particles.push(lantern);
      continue;
    }

    const isEmber = isVolcanic && effectiveWeather === "clear";
    const isPollen = isForestMeadow && effectiveWeather === "clear";
    const isStardust = isCosmicMagic && effectiveWeather === "clear";

    const pColor =
      isEmber ? (i % 2 === 0 ? "#F97316" : "#FBBF24")
      : isPollen ? (i % 3 === 0 ? "#FDE047" : "#FEF08A")
      : isStardust ? (i % 2 === 0 ? "#38BDF8" : "#C084FC")
      : effectiveWeather === "snow" ? "#FFFFFF"
      : effectiveWeather === "rain" ? "#93C5FD"
      : effectiveWeather === "fireflies" ? "#FDE047"
      : effectiveWeather === "bubbles" ? "#A5F3FC"
      : effectiveWeather === "confetti" ? confettiPalette[i % confettiPalette.length]
      : i % 2 === 0 ? "#FEF08A" : "#67E8F9";

    const geom = effectiveWeather === "confetti"
      ? new THREE.BoxGeometry(0.11, 0.07, 0.02)
      : effectiveWeather === "rain"
      ? new THREE.BoxGeometry(0.018, 0.28, 0.018)
      : new THREE.SphereGeometry(effectiveWeather === "bubbles" ? 0.09 : (isEmber || isPollen || effectiveWeather === "fireflies" ? 0.048 : 0.055), 8, 8);
    const sp = new THREE.Mesh(
      geom,
      mat(pColor, 0.15, 0.0, pColor, isEmber ? 2.2 : effectiveWeather === "fireflies" ? 2.0 : isPollen ? 1.5 : isStardust ? 1.8 : effectiveWeather === "sparkles" ? 0.9 : 0.35, effectiveWeather === "bubbles" || effectiveWeather === "rain", effectiveWeather === "bubbles" ? 0.65 : effectiveWeather === "rain" ? 0.72 : 1)
    );
    sp.position.set(
      Math.sin(i * 7.3) * 6.0,
      0.5 + ((i * 0.43) % 3.6),
      Math.cos(i * 5.1) * 4.2
    );
    sp.userData = { baseX: sp.position.x, baseY: sp.position.y, phase: i * 0.7, isEmber, isPollen, isStardust, isFirefly: effectiveWeather === "fireflies", isRain: effectiveWeather === "rain" };
    group.add(sp);
    particles.push(sp);
  }

  // 6b. Instanced Wind-Swaying 3D Grass Tufts & Wildflora Outside Stage Corridor
  let grassInstanced: THREE.InstancedMesh | undefined;
  let grassUniforms: { uTime: { value: number }; uScroll: { value: number } } | undefined;
  if (!isOceanBiome && envType !== "bedroom_cozy" && envType !== "cyber_space" && !isVolcanicBiome) {
    const tuftCount = 320;
    const tuftGeo = new THREE.ConeGeometry(0.055, 0.34, 5);
    tuftGeo.translate(0, 0.17, 0);
    grassUniforms = { uTime: { value: 0 }, uScroll: { value: 0 } };
    const tuftColor = isSnowBiome ? "#E0F2FE" : isDesertBiome ? "#CA8A04" : "#22C55E";
    const tuftMat = new THREE.MeshStandardMaterial({
      color: tuftColor,
      roughness: 0.72,
      metalness: 0.02,
    });
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassUniforms!.uTime;
      shader.uniforms.uScroll = grassUniforms!.uScroll;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uScroll;\n` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float hWeight = clamp(position.y / 0.34, 0.0, 1.0);
           vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           transformed.x += sin(uTime * 2.4 + instPos.x * 0.7 + instPos.z * 0.5) * 0.09 * hWeight;
           transformed.z += cos(uTime * 1.9 + instPos.z * 0.6) * 0.05 * hWeight;`
        );
    };
    grassInstanced = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < tuftCount * 2 && placed < tuftCount; i++) {
      const gx = ((Math.sin(i * 19.31) * 0.5 + 0.5) * 30) - 15;
      const gz = (i % 2 === 0 ? -1 : 1) * (1.75 + ((Math.cos(i * 11.7) * 0.5 + 0.5) * 10.5));
      // Keep strict scenery exclusion corridor clear
      if (gz > -0.95 && gz < 2.0 && Math.abs(gx) < 2.8) continue;
      dummy.position.set(gx, 0.0, gz);
      dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
      const sc = 0.75 + (i % 5) * 0.16;
      dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.25), sc);
      dummy.updateMatrix();
      grassInstanced.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    grassInstanced.count = placed;
    grassInstanced.instanceMatrix.needsUpdate = true;
    grassInstanced.receiveShadow = true;
    group.add(grassInstanced);
  }

  // 7. Subtle peripheral rays ONLY when sunset or explicitly described in story visuals (never constant glare)
  let godRaysGroup: THREE.Group | undefined;
  const wantsSunRays = timeOfDay === "sunset" || vLow.includes("sunbeam") || vLow.includes("sunray") || vLow.includes("god ray") || vLow.includes("light beam");
  if (wantsSunRays) {
    const lCfg = getEnvironmentLightingConfig(envType, timeOfDay);
    godRaysGroup = createVolumetricLightBeams(lCfg.sunColor, 0.28);
    group.add(godRaysGroup);
  }

  return {
    group,
    clouds,
    particles,
    crystals,
    sceneryItems,
    pathTiles,
    beatProps,
    godRaysGroup,
    groundTex,
    waterMesh: customWaterMesh,
    waterUniforms,
    grassInstanced,
    grassUniforms,
    skyColor: new THREE.Color(skyTop),
    fogColor: new THREE.Color(fogHex),
    weather,
    timeOfDay,
  };
}

function applySingleActionPose(
  rig: CharacterRig3D,
  action: string,
  t: number,
  mouthOpen: number,
  emotion: string = "happy"
) {
  resetRigToDefaultPose(rig);
  if (rig.handLantern) {
    rig.handLantern.visible = action === "hold_lantern";
  }

  let forceEyesClosed = false;

  const actLow = (action || "idle").toLowerCase();
  const isLibraryOverride = Boolean((rig as any)._libraryClipOverrideActive);
  const needsProceduralLimbPose = !rig.mixer || (PROCEDURAL_POSE_ONLY_ACTIONS.has(actLow) && !isLibraryOverride);

  const isTerrestrialFly =
    actLow === "fly" &&
    !Boolean(
      rig.wingsGroup ||
      rig.root.name.toLowerCase().includes("pterodactyl") ||
      rig.root.name.toLowerCase().includes("bird") ||
      rig.root.name.toLowerCase().includes("sky") ||
      rig.root.name.toLowerCase().includes("coco") ||
      rig.root.name.toLowerCase().includes("dragon") ||
      rig.root.name.toLowerCase().includes("fairy") ||
      rig.root.name.toLowerCase().includes("flint") ||
      rig.root.name.toLowerCase().includes("luna") ||
      (rig as any).charId?.toLowerCase().includes("pterodactyl") ||
      (rig as any).charId?.toLowerCase().includes("bird")
    );

  const runProceduralPose = needsProceduralLimbPose || isTerrestrialFly;
  if (rig.mixer) {
    setRigMixerMute(rig, runProceduralPose);
  }

  // Single-Authority Grounding Lock:
  // When skeletal mixer owns locomotion tracks (walk/run/sneak/celebrate/expanded clips), skip procedural limb overrides
  // so keyframe tracks preserve pure kinematics without limb/root conflicts; for special poses, mute mixer & run procedural limbs!
  if (runProceduralPose) {
    if (action === "sleep_bed") {
      // Peaceful upright resting on feet: character stands grounded, eyes closed, gentle breathing
      rig.bodyGroup.rotation.set(0, 0, 0);
      rig.bodyGroup.position.set(0, Math.sin(t * 2.2) * 0.02, 0);
      rig.leftArmPivot.rotation.set(0.2, 0, 0.15);
      rig.rightArmPivot.rotation.set(0.2, 0, -0.15);
      rig.headGroup.rotation.set(0.16, 0, 0.06);
      forceEyesClosed = mouthOpen <= 0.16;
    } else if (action === "wake_up") {
      // Natural upright morning stretch: character stands grounded, opens eyes, stretches arms upward
      const wakeCycle = (t * 0.5) % 1.0;
      const eyeOpenFactor = Math.min(1.0, wakeCycle * 1.5);
      forceEyesClosed = eyeOpenFactor < 0.40;
      const stretchArm = Math.sin(wakeCycle * Math.PI);
      rig.bodyGroup.position.set(0, stretchArm * 0.03, 0);
      rig.bodyGroup.rotation.set(0, 0, 0);
      rig.headGroup.rotation.set(-0.10 + eyeOpenFactor * 0.22, 0, 0);
      rig.leftArmPivot.rotation.set(-0.4 - stretchArm * 0.85, 0, 0.25);
      rig.rightArmPivot.rotation.set(-0.4 - stretchArm * 0.85, 0, -0.25);
    } else if (action === "stretch_paws") {
    // Satisfying quadruped / cub stretch: front paws extended forward, back arched, head tilted up
    const stretchPulse = Math.sin(t * 1.8);
    const stretchAmp = Math.max(0, stretchPulse);
    rig.bodyGroup.position.set(0, -0.18 - stretchAmp * 0.12, -stretchAmp * 0.15);
    rig.bodyGroup.rotation.x = 0.35 + stretchAmp * 0.45;
    rig.leftArmPivot.rotation.x = -1.35 - stretchAmp * 0.45;
    rig.rightArmPivot.rotation.x = -1.35 - stretchAmp * 0.45;
    rig.leftLegPivot.rotation.x = 0.45 + stretchAmp * 0.35;
    rig.rightLegPivot.rotation.x = 0.45 + stretchAmp * 0.35;
    rig.headGroup.rotation.x = -0.35 - stretchAmp * 0.25;
  } else if (action === "push_branch" || action === "push_obstacle") {
    // Hero straining and pushing a heavy fallen branch with physical force
    const pushHeave = Math.sin(t * 4.2);
    rig.bodyGroup.position.set(0, -0.12 + Math.max(0, pushHeave) * 0.08, 0.22);
    rig.bodyGroup.rotation.x = 0.52 + pushHeave * 0.18;
    rig.leftArmPivot.rotation.x = -1.55 - pushHeave * 0.25;
    rig.rightArmPivot.rotation.x = -1.55 - pushHeave * 0.25;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.45;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.45;
    rig.leftLegPivot.rotation.x = 0.65;
    rig.rightLegPivot.rotation.x = -0.45;
    rig.headGroup.rotation.x = 0.25 - pushHeave * 0.12;
  } else if (action === "cautious_approach") {
    // Stealthy creeping footsteps, low crouch, watchful scanning
    const stalk = Math.sin(t * 4.5);
    rig.bodyGroup.position.set(0, -0.16 + Math.abs(stalk) * 0.04, 0);
    rig.bodyGroup.rotation.x = 0.22;
    rig.leftLegPivot.rotation.x = stalk * 0.52;
    rig.rightLegPivot.rotation.x = -stalk * 0.52;
    rig.leftArmPivot.rotation.x = -stalk * 0.45;
    rig.rightArmPivot.rotation.x = stalk * 0.45;
    rig.headGroup.rotation.y = Math.sin(t * 2.2) * 0.35;
  } else if (action === "perch") {
    // Avian perching pose: wings folded tightly to sides, talons gripping rock, head attentive
    rig.bodyGroup.position.set(0, 0.05 + Math.sin(t * 2.5) * 0.02, 0);
    rig.bodyGroup.rotation.x = 0.18;
    rig.leftLegPivot.rotation.x = -0.85;
    rig.rightLegPivot.rotation.x = -0.85;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = 1.15;
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = 1.15;
    rig.leftArmPivot.rotation.set(-0.25, 0, 0.45);
    rig.rightArmPivot.rotation.set(-0.25, 0, -0.45);
    rig.headGroup.rotation.y = Math.sin(t * 1.6) * 0.45;
  } else if (action === "sit_hillside") {
    // Seated comfortably on a hill slope gazing out at the sunset/horizon
    rig.bodyGroup.position.set(0, -0.28, 0.05);
    rig.bodyGroup.rotation.x = -0.32;
    rig.leftLegPivot.rotation.x = -1.15;
    rig.rightLegPivot.rotation.x = -1.15;
    rig.leftArmPivot.rotation.x = -0.65;
    rig.rightArmPivot.rotation.x = -0.65;
    rig.headGroup.rotation.x = -0.18;
    rig.headGroup.rotation.y = Math.sin(t * 1.2) * 0.18;
  } else if (action === "relax_grass") {
    // Relaxing comfortably upright on grass: peaceful upright posture
    rig.bodyGroup.position.set(0, 0, 0.12);
    rig.bodyGroup.rotation.x = -0.08;
    rig.leftLegPivot.rotation.x = -0.45;
    rig.rightLegPivot.rotation.x = -0.45;
    rig.leftArmPivot.rotation.x = -0.45 + Math.sin(t * 1.5) * 0.10;
    rig.rightArmPivot.rotation.x = -0.45 - Math.sin(t * 1.5) * 0.10;
    rig.headGroup.rotation.y = Math.sin(t * 1.4) * 0.18;
  } else if (action === "collect_nuts" || action === "gather_food" || action === "harvest_carrots") {
    // Bending down, picking up nuts/carrots from ground, joyful gathering
    const gatherCycle = Math.sin(t * 3.2);
    rig.bodyGroup.position.y = -0.22 + Math.max(0, gatherCycle) * 0.15;
    rig.bodyGroup.rotation.x = 0.45 + Math.max(0, gatherCycle) * 0.35;
    rig.leftArmPivot.rotation.x = -1.1 + gatherCycle * 0.45;
    rig.rightArmPivot.rotation.x = -1.1 - gatherCycle * 0.45;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = 0.5;
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = 0.5;
    rig.headGroup.rotation.x = 0.25 + Math.max(0, gatherCycle) * 0.2;
  } else if (action === "carry_basket" || action === "eat_carrot") {
    // Holding basket or munching on a delicious carrot
    rig.bodyGroup.position.y = Math.sin(t * 2.2) * 0.03;
    rig.rightArmPivot.rotation.x = -1.35 + Math.sin(t * 6.0) * 0.12 * Math.min(1, mouthOpen * 3.0);
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.85;
    rig.leftArmPivot.rotation.x = -0.75;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.45;
    rig.headGroup.rotation.x = Math.sin(t * 4.0) * 0.08;
  } else if (action === "shiver_cold") {
    // Shivering in freezing cold, arms wrapped around body, rapid chatter
    const shiver = Math.sin(t * 35.0) * 0.025;
    rig.bodyGroup.position.set(shiver, Math.sin(t * 2.5) * 0.02, 0);
    rig.bodyGroup.rotation.z = Math.sin(t * 30.0) * 0.04;
    rig.leftArmPivot.rotation.z = 0.85 + Math.sin(t * 30.0) * 0.05;
    rig.rightArmPivot.rotation.z = -0.85 - Math.sin(t * 30.0) * 0.05;
    rig.leftArmPivot.rotation.x = -0.65;
    rig.rightArmPivot.rotation.x = -0.65;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -1.2;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -1.2;
    rig.headGroup.rotation.y = Math.sin(t * 28.0) * 0.06;
  } else if (action === "knock_door") {
    // Raising right paw/hand and knocking
    rig.bodyGroup.position.y = Math.sin(t * 2.5) * 0.03;
    const knockPulse = Math.abs(Math.sin(t * 7.0));
    rig.rightArmPivot.rotation.x = -1.45 + knockPulse * 0.35;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.95;
    rig.leftArmPivot.rotation.z = -0.25;
    rig.headGroup.rotation.y = -0.15;
  } else if (action === "sit_fireplace" || action === "feast_share") {
    // Cozy sitting sharing food near fireplace
    rig.bodyGroup.position.set(0, -0.32, 0.06);
    rig.leftLegPivot.rotation.x = -1.2;
    rig.rightLegPivot.rotation.x = -1.2;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = 1.1;
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = 1.1;
    rig.leftArmPivot.rotation.x = -0.55 + Math.sin(t * 3.5) * 0.15;
    rig.rightArmPivot.rotation.x = -0.75 - Math.sin(t * 3.5) * 0.15;
    rig.headGroup.rotation.y = Math.sin(t * 1.8) * 0.15;
  } else if (action === "wave_friends") {
    // Smiling and waving warmly to camera
    rig.bodyGroup.position.y = Math.sin(t * 3.2) * 0.04;
    rig.rightArmPivot.rotation.z = 2.45 + Math.sin(t * 7.5) * 0.28;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.z = 0.45 + Math.sin(t * 7.5) * 0.22;
    rig.leftArmPivot.rotation.z = -0.85 + Math.sin(t * 3.0) * 0.15;
    rig.headGroup.rotation.z = Math.sin(t * 3.0) * 0.10;
  } else if (action === "sit_bench") {
    rig.bodyGroup.position.set(0, -0.26, 0.04);
    rig.leftLegPivot.rotation.x = -Math.PI / 2.15;
    rig.rightLegPivot.rotation.x = -Math.PI / 2.15;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = 1.35;
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = 1.35;
    rig.leftArmPivot.rotation.x = -0.35 + Math.sin(t * 3.0) * 0.12 * Math.min(1, mouthOpen * 2.5);
    rig.rightArmPivot.rotation.x = -0.35 - Math.sin(t * 3.0) * 0.12 * Math.min(1, mouthOpen * 2.5);
    rig.headGroup.rotation.y = Math.sin(t * 1.6) * 0.16;
  } else if (action === "play_slide") {
    rig.leftLegPivot.rotation.x = -1.25;
    rig.rightLegPivot.rotation.x = -1.25;
    rig.leftArmPivot.rotation.z = 2.1 + Math.sin(t * 10) * 0.25;
    rig.rightArmPivot.rotation.z = -2.1 - Math.sin(t * 10) * 0.25;
    rig.bodyGroup.rotation.x = -0.18;
  } else if (action === "hold_lantern") {
    rig.bodyGroup.position.y = Math.sin(t * 2.5) * 0.03;
    rig.rightArmPivot.rotation.x = -0.95 + Math.sin(t * 2.2) * 0.08;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.55;
    rig.leftArmPivot.rotation.z = 0.25;
  } else if (action === "hold_hands") {
    rig.bodyGroup.position.y = Math.sin(t * 2.4) * 0.03;
    rig.leftArmPivot.rotation.z = 0.72;
    rig.rightArmPivot.rotation.z = -0.72;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.32;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.32;
    rig.headGroup.rotation.y = Math.sin(t * 1.8) * 0.12;
  } else if (action === "open_box") {
    rig.bodyGroup.position.y = Math.sin(t * 3.0) * 0.04;
    rig.leftArmPivot.rotation.x = -0.68;
    rig.rightArmPivot.rotation.x = -0.68;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.62;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.62;
    rig.headGroup.rotation.x = 0.16;
  } else if (action === "walk" || action === "explore" || action === "bridge_cross") {
    const freq = action === "walk" ? 5.4 : 4.6;
    const swing = Math.sin(t * freq) * 0.52;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = Math.max(0.04, -swing * 0.65);
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = Math.max(0.04, swing * 0.65);
    rig.leftArmPivot.rotation.x = -swing * 0.65;
    rig.rightArmPivot.rotation.x = swing * 0.65;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.32 + Math.max(0, swing * 0.20);
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.32 + Math.max(0, -swing * 0.20);
    // Natural grounded pelvic weight transfer (subtle ~0.016m bobbing, no violent jumping!)
    rig.bodyGroup.position.y = -Math.abs(Math.sin(t * freq)) * 0.016;
    // Walk heading: face 3/4 along horizontal travel vector (0.42 rad) with subtle sway
    rig.bodyGroup.rotation.y = 0.42 + Math.sin(t * freq) * 0.04;
    rig.bodyGroup.rotation.z = Math.sin(t * freq) * 0.02;
    // Head counter-rotation toward audience so face is clearly visible (-0.15 rad)
    rig.headGroup.rotation.y = -0.15 + Math.sin(t * 1.5) * 0.08;
  } else if (action === "run") {
    const runFreq = 8.5;
    const swing = Math.sin(t * runFreq) * 0.85;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = Math.max(0.12, -swing * 0.85);
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = Math.max(0.12, swing * 0.85);
    rig.leftArmPivot.rotation.x = -swing * 0.85;
    rig.rightArmPivot.rotation.x = swing * 0.85;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.85;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.85;
    // Grounded dynamic running bounce (subtle ~0.024m bounce)
    rig.bodyGroup.position.y = Math.sin(t * runFreq * 2) * 0.024;
    rig.bodyGroup.rotation.x = 0.14;
    // Run heading: 0.42 rad body orientation, counter-rotated head toward camera
    rig.bodyGroup.rotation.y = 0.42 + Math.sin(t * runFreq) * 0.05;
    rig.headGroup.rotation.y = -0.15;
  } else if (action === "jump") {
    const jumpArc = Math.abs(Math.sin(t * 3.8));
    rig.bodyGroup.position.y = jumpArc * 0.9;
    rig.leftArmPivot.rotation.z = -0.4 - jumpArc * 2.0;
    rig.rightArmPivot.rotation.z = 0.4 + jumpArc * 2.0;
    rig.leftLegPivot.rotation.x = -jumpArc * 0.45;
    rig.rightLegPivot.rotation.x = jumpArc * 0.35;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = jumpArc * 0.7;
  } else if (action === "wave") {
    rig.bodyGroup.position.y = Math.sin(t * 3.5) * 0.04;
    rig.rightArmPivot.rotation.z = 2.45 + Math.sin(t * 8.0) * 0.25;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.z = 0.35 + Math.sin(t * 8.0) * 0.20;
    rig.headGroup.rotation.z = Math.sin(t * 3.5) * 0.08;
    rig.leftArmPivot.rotation.z = -0.22;
  } else if (action === "celebrate") {
    const bounce = Math.abs(Math.sin(t * 6.0));
    rig.bodyGroup.position.y = bounce * 0.42;
    rig.leftArmPivot.rotation.z = -2.4 - Math.sin(t * 10.0) * 0.3;
    rig.rightArmPivot.rotation.z = 2.4 + Math.sin(t * 10.0) * 0.3;
  } else if (action === "fly") {
    // Flight Guard: Only biological winged/avian rigs should elevate in air!
    // Non-winged terrestrial rigs dispatched with "fly" remain grounded (Y = 0.0m) with upward gaze/pointing pose
    const isWinged = Boolean(
      rig.wingsGroup ||
      rig.root.name.toLowerCase().includes("pterodactyl") ||
      rig.root.name.toLowerCase().includes("bird") ||
      rig.root.name.toLowerCase().includes("sky") ||
      rig.root.name.toLowerCase().includes("coco") ||
      rig.root.name.toLowerCase().includes("dragon") ||
      rig.root.name.toLowerCase().includes("fairy") ||
      rig.root.name.toLowerCase().includes("flint") ||
      rig.root.name.toLowerCase().includes("luna") ||
      (rig as any).charId?.toLowerCase().includes("pterodactyl") ||
      (rig as any).charId?.toLowerCase().includes("bird") ||
      (rig as any).charId?.toLowerCase().includes("sky") ||
      (rig as any).charId?.toLowerCase().includes("coco") ||
      (rig as any).charId?.toLowerCase().includes("dragon") ||
      (rig as any).charId?.toLowerCase().includes("fairy") ||
      (rig as any).charId?.toLowerCase().includes("flint") ||
      (rig as any).charId?.toLowerCase().includes("luna")
    );
    if (!isWinged) {
      // Grounded upward wonder gaze / point gesture instead of levitation!
      rig.root.position.y = 0.0;
      rig.bodyGroup.position.y = Math.sin(t * 2.2) * 0.03;
      rig.bodyGroup.rotation.x = -0.15;
      rig.headGroup.rotation.x = -0.32 + Math.sin(t * 1.8) * 0.06;
      rig.rightArmPivot.rotation.x = -1.25;
      rig.rightArmPivot.rotation.z = 0.35;
      if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.45;
      rig.leftArmPivot.rotation.z = -0.25;
    } else {
      rig.bodyGroup.position.y = 0.75 + Math.sin(t * 3.2) * 0.28;
      rig.bodyGroup.rotation.x = 0.32;
      rig.leftArmPivot.rotation.x = -1.4;
      rig.rightArmPivot.rotation.x = -1.4;
    }
  } else if (action === "crouch" || action === "duck") {
    rig.bodyGroup.position.set(0, -0.28, 0.12);
    rig.bodyGroup.rotation.x = 0.38;
    rig.leftLegPivot.rotation.x = 0.55;
    rig.rightLegPivot.rotation.x = 0.55;
    if (rig.leftKneePivot) rig.leftKneePivot.rotation.x = 0.85;
    if (rig.rightKneePivot) rig.rightKneePivot.rotation.x = 0.85;
    rig.leftArmPivot.rotation.x = -0.45;
    rig.rightArmPivot.rotation.x = -0.45;
    rig.headGroup.rotation.x = -0.15;
  } else if (action === "inspect" || action === "examine" || action === "look_close") {
    rig.bodyGroup.position.set(0, -0.15, 0.18);
    rig.bodyGroup.rotation.x = 0.28;
    rig.headGroup.rotation.x = 0.35 + Math.sin(t * 1.5) * 0.08;
    rig.headGroup.rotation.y = Math.sin(t * 1.8) * 0.15;
    rig.leftArmPivot.rotation.set(-0.85, 0.3, 0.2);
    rig.rightArmPivot.rotation.set(-0.85, -0.3, -0.2);
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.65;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.65;
  } else if (action === "pick_up" || action === "lift_object" || action === "grab") {
    const reachProgress = Math.sin(t * 3.0);
    rig.bodyGroup.position.set(0, -0.22 * Math.max(0, reachProgress), 0.15 * Math.max(0, reachProgress));
    rig.bodyGroup.rotation.x = 0.35 * Math.max(0, reachProgress);
    rig.leftArmPivot.rotation.x = -1.25 * Math.max(0, reachProgress);
    rig.rightArmPivot.rotation.x = -1.25 * Math.max(0, reachProgress);
    rig.headGroup.rotation.x = 0.25 * Math.max(0, reachProgress);
  } else if (action === "dance" || action === "twirl") {
    const danceBeat = Math.sin(t * 5.0);
    rig.bodyGroup.position.y = Math.abs(danceBeat) * 0.18;
    rig.root.rotation.y = Math.sin(t * 3.5) * 0.45;
    rig.leftArmPivot.rotation.z = -1.2 + Math.sin(t * 6.0) * 0.4;
    rig.rightArmPivot.rotation.z = 1.2 - Math.sin(t * 6.0) * 0.4;
    rig.headGroup.rotation.z = Math.sin(t * 4.0) * 0.15;
  } else if (action === "cheer" || action === "applaud") {
    const clap = Math.sin(t * 8.0);
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 5.0)) * 0.15;
    rig.leftArmPivot.rotation.set(-1.6, 0.4 + clap * 0.2, 0.3);
    rig.rightArmPivot.rotation.set(-1.6, -0.4 - clap * 0.2, -0.3);
    rig.headGroup.rotation.x = -0.25;
  } else if (action === "scared_tremble" || action === "shiver" || action === "tremble") {
    const jitter = Math.sin(t * 26.0) * 0.05;
    rig.bodyGroup.position.set(jitter * 0.5, -0.08, -0.1);
    rig.bodyGroup.rotation.x = 0.22;
    rig.leftArmPivot.rotation.set(-0.65, 0, 0.4 + jitter);
    rig.rightArmPivot.rotation.set(-0.65, 0, -0.4 - jitter);
    rig.headGroup.rotation.set(0.18, jitter * 1.5, jitter);
  } else if (action === "climb") {
    const climbC = Math.sin(t * 3.5);
    rig.bodyGroup.position.y = 0.12 + Math.sin(t * 2.5) * 0.05;
    rig.leftArmPivot.rotation.x = -1.8 + climbC * 0.5;
    rig.rightArmPivot.rotation.x = -1.8 - climbC * 0.5;
    rig.leftLegPivot.rotation.x = -0.45 - climbC * 0.35;
    rig.rightLegPivot.rotation.x = -0.45 + climbC * 0.35;
  } else if (action === "swim_paddle" || action === "swim") {
    const stroke = Math.sin(t * 4.0);
    rig.bodyGroup.rotation.x = 0.65;
    rig.bodyGroup.position.set(0, -0.15, 0.1);
    rig.leftArmPivot.rotation.x = -1.4 + stroke * 0.6;
    rig.rightArmPivot.rotation.x = -1.4 - stroke * 0.6;
    rig.leftLegPivot.rotation.x = stroke * 0.4;
    rig.rightLegPivot.rotation.x = -stroke * 0.4;
  } else if (action === "eat_nibble" || action === "eat") {
    const chew = Math.sin(t * 7.0);
    rig.bodyGroup.position.set(0, -0.05, 0.08);
    rig.headGroup.rotation.x = 0.18 + Math.abs(chew) * 0.08;
    rig.leftArmPivot.rotation.set(-0.9, 0.25, 0.2);
    rig.rightArmPivot.rotation.set(-0.9, -0.25, -0.2);
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.7;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.7;
  } else {
    // talk / balcony_gaze / touch_flower / idle
    rig.bodyGroup.position.y = Math.sin(t * 2.6) * 0.035;
    const talkAmp = Math.min(1, mouthOpen * 2.4);
    rig.leftArmPivot.rotation.x = Math.sin(t * 4.2) * 0.22 * talkAmp - 0.15 * talkAmp;
    rig.rightArmPivot.rotation.x = -Math.sin(t * 4.2) * 0.28 * talkAmp - 0.22 * talkAmp;
    if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.x = -0.35 - 0.35 * talkAmp;
    if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.x = -0.45 - 0.40 * talkAmp;
    rig.headGroup.rotation.x = Math.sin(t * 5.0) * 0.07 * mouthOpen;
    rig.headGroup.rotation.y = Math.sin(t * 1.4) * 0.14;
  }

  // Wing & tail animation
  if (rig.wingsGroup) {
    rig.wingsGroup.children.forEach((w, idx) => {
      const sign = idx % 2 === 0 ? 1 : -1;
      w.rotation.y = sign * Math.sin(t * 14.0) * 0.45;
    });
  }
  if (rig.tailGroup) {
    rig.tailGroup.rotation.y = Math.sin(t * 5.5) * 0.32;
  }
  if (rig.capeMesh) {
    rig.capeMesh.rotation.x = 0.18 + Math.abs(Math.sin(t * 4.5)) * 0.14;
  }
  if (rig.hairBraid) {
    rig.hairBraid.rotation.z = Math.sin(t * 3.2) * 0.08;
  }
  // Clamp procedural body height so characters never sink below ground
  rig.bodyGroup.position.y = Math.max(0.0, rig.bodyGroup.position.y);
  } else {
    // Skeletal Mixer Active: Keep bodyGroup anchored flush at (0, 0, 0) while layering talk head & facing
    rig.bodyGroup.position.set(0, 0, 0);
    rig.bodyGroup.rotation.set(0, 0, 0);
    if (actLow === "walk" || actLow === "explore" || actLow === "bridge_cross") {
      rig.bodyGroup.rotation.y = 0.42;
      rig.headGroup.rotation.y = -0.15 + Math.sin(t * 1.5) * 0.06;
    } else if (actLow === "run") {
      rig.bodyGroup.rotation.y = 0.42;
      rig.headGroup.rotation.y = -0.15;
    } else if (mouthOpen > 0.05) {
      rig.headGroup.rotation.x = Math.sin(t * 5.0) * 0.06 * mouthOpen;
      rig.headGroup.rotation.y = Math.sin(t * 1.4) * 0.12;
    }
  }

  // Asynchronous Per-Character Eye Blinking + Natural Emotional Squint
  const blinkKey = rig.root.name || (rig as any).charId || rig.root.uuid;
  const bHash = computeDeterministicHash(blinkKey);
  const bOffset = rig.blinkOffset ?? ((bHash % 41) * 0.11);
  const bPeriod = rig.blinkPeriod ?? (2.8 + ((bHash % 18) * 0.1));
  const blinkCycle = (t + bOffset) % bPeriod;
  let blinkFactor = 0;
  if (forceEyesClosed) {
    blinkFactor = 1;
  } else if (blinkCycle > bPeriod - 0.18) {
    blinkFactor = Math.sin(((blinkCycle - (bPeriod - 0.18)) / 0.18) * Math.PI);
  }
  const emoSquint = emotion === "laughing" || emotion === "excited" ? 0.12 : emotion === "cool" ? 0.08 : 0;
  const lidAngle = -Math.PI * 0.56 + Math.max(emoSquint, blinkFactor) * 0.62;
  rig.leftEyelid.rotation.x = lidAngle;
  rig.rightEyelid.rotation.x = lidAngle;

  // 1. Pixar Expressive Eyebrows with Full Emotional Architecture
  const isScared = emotion === "fear" || emotion === "scared" || emotion === "surprised";
  const isAngry = emotion === "angry" || emotion === "determined" || emotion === "fierce";
  const isHappy = emotion === "happy" || emotion === "excited" || emotion === "celebrate" || action === "celebrate";
  const isCurious = emotion === "curious";

  const emoBrowLift = isScared ? 0.026 : isHappy ? 0.016 : isAngry ? -0.014 : isCurious ? 0.014 : 0;
  const browLift = Math.min(0.034, mouthOpen * 0.018 + emoBrowLift);

  if (rig.leftBrow) {
    rig.leftBrow.position.y = browLift;
    // Scared: inner up (rotZ negative on left). Angry: angled down toward nose. Happy: arched up.
    rig.leftBrow.rotation.z = isScared ? -0.22 : isAngry ? 0.24 : isHappy ? 0.12 : isCurious ? 0.18 : 0;
  }
  if (rig.rightBrow) {
    rig.rightBrow.position.y = browLift + (isCurious ? -0.008 : 0);
    rig.rightBrow.rotation.z = isScared ? 0.22 : isAngry ? -0.24 : isHappy ? -0.12 : 0;
  }

  // 2. Alive Eyes: Saccadic Micro-Darting (quick natural focal shifts every ~2.6s)
  const saccadePeriod = 2.6;
  const saccadeCycle = Math.floor(t / saccadePeriod);
  const saccadeTime = t % saccadePeriod;
  const sPhase = Math.sin(saccadeCycle * 12.9898) * 43758.5453;
  const targetGazeX = ((sPhase - Math.floor(sPhase)) - 0.5) * 0.024;
  const targetGazeY = Math.sin(saccadeCycle * 3.7) * 0.009;
  const snap = Math.min(1.0, saccadeTime / 0.14);
  const smoothSnap = snap * snap * (3 - 2 * snap);
  const prevPhase = Math.sin((saccadeCycle - 1) * 12.9898) * 43758.5453;
  const prevGazeX = ((prevPhase - Math.floor(prevPhase)) - 0.5) * 0.024;
  const saccadeX = THREE.MathUtils.lerp(prevGazeX, targetGazeX, smoothSnap) + Math.sin(t * 0.6) * 0.004;
  const saccadeY = targetGazeY * smoothSnap + (mouthOpen > 0.1 ? 0.004 : 0);

  if (rig.leftIris) {
    const bx = rig.leftIris.userData?.baseX ?? 0;
    rig.leftIris.position.x = bx + saccadeX;
    rig.leftIris.position.y = saccadeY;
  }
  if (rig.rightIris) {
    const bx = rig.rightIris.userData?.baseX ?? 0;
    rig.rightIris.position.x = bx + saccadeX;
    rig.rightIris.position.y = saccadeY;
  }

  // Subtle Natural Breathing & Emotional Squash-and-Stretch
  const breath = Math.sin(t * 2.4) * 0.012;
  rig.bodyGroup.scale.set(1 + breath * 0.4, 1 - breath * 0.35, 1 + breath * 0.4);

  // 3. Advanced 6-Viseme Mouth Shape Articulation (A/I, O/U, E/Y, M/B/P, F/V, Rest)
  const clampedMouth = Math.max(0, Math.min(1, mouthOpen));
  const openBlend = Math.min(1, Math.max(0, (clampedMouth - 0.02) / 0.12));

  if (clampedMouth > 0.025) {
    rig.mouthOpenGroup.visible = true;

    let visemeScaleX = 1.0;
    let visemeScaleY = 1.0;
    let visemeScaleZ = 1.0;

    const explicitViseme = rig.activeViseme;
    if (explicitViseme && explicitViseme !== "REST") {
      if (explicitViseme === "A_E_I") {
        // A / I: Wide Open Vowel
        visemeScaleX = 1.12;
        visemeScaleY = 1.32 * clampedMouth;
        visemeScaleZ = 1.0;
      } else if (explicitViseme === "O_U") {
        // O / U: Rounded Puckered Circle
        visemeScaleX = 0.58;
        visemeScaleY = 0.98 * clampedMouth;
        visemeScaleZ = 1.35;
      } else if (explicitViseme === "E_Y") {
        // E / Y: Horizontal Wide Stretch
        visemeScaleX = 1.36;
        visemeScaleY = 0.54 * clampedMouth;
        visemeScaleZ = 0.95;
      } else if (explicitViseme === "MBP") {
        // M / B / P: Compressed Bilabial Closure
        visemeScaleX = 1.22;
        visemeScaleY = 0.16 * clampedMouth;
        visemeScaleZ = 0.9;
      } else {
        // F / V: Labiodental Tucked Bite & Rest: Neutral Baseline
        visemeScaleX = 1.08;
        visemeScaleY = 0.38 * clampedMouth;
        visemeScaleZ = 0.95;
      }
    } else {
      // Fallback when phoneme metadata unavailable (Rest: Neutral Baseline)
      const visemePhase = (t * 13.5) % (Math.PI * 2);
      const visemeSelector = Math.sin(visemePhase);
      const visemeHarmonic = Math.cos(t * 7.2);

      if (visemeSelector > 0.45) {
        visemeScaleX = 1.12;
        visemeScaleY = 1.30 * clampedMouth;
        visemeScaleZ = 1.0;
      } else if (visemeSelector < -0.45 && visemeHarmonic > 0) {
        visemeScaleX = 0.58;
        visemeScaleY = 0.95 * clampedMouth;
        visemeScaleZ = 1.35;
      } else if (visemeSelector < -0.45 && visemeHarmonic <= 0) {
        visemeScaleX = 1.36;
        visemeScaleY = 0.52 * clampedMouth;
        visemeScaleZ = 0.95;
      } else if (visemeHarmonic > 0.5) {
        visemeScaleX = 1.22;
        visemeScaleY = 0.15 * clampedMouth;
        visemeScaleZ = 0.9;
      } else {
        visemeScaleX = 1.08;
        visemeScaleY = 0.38 * clampedMouth;
        visemeScaleZ = 0.95;
      }
    }

    const scaleY = (0.10 + visemeScaleY * 1.15) * openBlend + 0.10 * (1 - openBlend);
    const scaleX = visemeScaleX * (0.92 + (emotion === "laughing" || emotion === "happy" ? 0.14 : 0));
    rig.mouthOpenGroup.scale.set(scaleX, scaleY, visemeScaleZ);

    // Keep smile edge subtly tapering into open mouth instead of snapping abruptly
    rig.mouthSmileMesh.visible = openBlend < 0.70;
    rig.mouthSmileMesh.scale.set(1 - openBlend * 0.25, 1 - openBlend * 0.5, 1);
  } else {
    // 6. Rest: Neutral Baseline
    rig.mouthOpenGroup.visible = false;
    rig.mouthSmileMesh.visible = true;
    const smileSpread = emotion === "laughing" || emotion === "excited" ? 1.15 : isAngry ? 0.88 : 1.0;
    rig.mouthSmileMesh.scale.set(smileSpread, 1, 1);
  }
}

function wrapCoord(val: number, min: number, max: number): number {
  const span = max - min;
  return ((((val - min) % span) + span) % span) + min;
}

function animateWorldParticles(world: World3D | null, t: number, scrollSpeed: number = 0) {
  if (!world) return;
  if (world.waterUniforms) {
    world.waterUniforms.uTime.value = t;
  }
  if (world.grassUniforms) {
    world.grassUniforms.uTime.value = t;
    world.grassUniforms.uScroll.value = scrollSpeed > 0 ? t * scrollSpeed : 0;
  }
  if (world.groundTex) {
    world.groundTex.offset.x = scrollSpeed > 0 ? ((t * scrollSpeed * 0.085) % 1.0) : 0;
  }
  // Scroll path tiles & diverse background scenery horizontally when walking!
  if (scrollSpeed > 0) {
    world.pathTiles.forEach((tile) => {
      const { baseX } = tile.userData;
      tile.position.x = wrapCoord(baseX - t * scrollSpeed, -17.1, 17.1);
    });
    world.sceneryItems.forEach((item) => {
      const { baseX, speedFactor } = item.userData;
      item.position.x = wrapCoord(baseX - t * scrollSpeed * (speedFactor || 0.8), -18, 18);
      // Frustum & Clearance Culling: If any scenery item enters the character foreground line-of-sight
      // (Z in [-0.8m, +3.5m] and |X| < 2.6m), hide it so it never slices character legs or body
      if (item.position.z > -0.8 && item.position.z < 3.5 && Math.abs(item.position.x) < 2.6) {
        item.visible = false;
      } else {
        item.visible = true;
      }
    });
    if (world.beatProps?.novelRoadsideProps) {
      world.beatProps.novelRoadsideProps.forEach((prop) => {
        if (prop.userData.baseX === undefined) {
          prop.userData.baseX = prop.position.x;
        }
        prop.position.x = wrapCoord(prop.userData.baseX - t * scrollSpeed * 0.95, -12, 12);
      });
    }
  } else {
    world.pathTiles.forEach((tile) => {
      tile.position.x = tile.userData.baseX;
    });
    world.sceneryItems.forEach((item) => {
      item.position.x = item.userData.baseX;
      if (item.userData.isBreezeSway) {
        item.rotation.z = Math.sin(t * 1.45 + (item.userData.baseX || 0) * 0.45) * 0.032;
      }
    });
    if (world.beatProps?.novelRoadsideProps) {
      world.beatProps.novelRoadsideProps.forEach((prop) => {
        if (prop.userData.baseX !== undefined) {
          prop.position.x = prop.userData.baseX;
        }
      });
    }
  }

  world.clouds.forEach((c, idx) => {
    const bx = c.userData.baseX ?? c.position.x;
    const drift = t * (0.28 + (idx % 2) * 0.14 + scrollSpeed * 0.12);
    c.position.x = wrapCoord(bx - drift, -11, 11);
  });
  world.crystals.forEach((cr, idx) => {
    cr.rotation.y = t * 1.4 + idx;
    cr.position.y += Math.sin(t * 2.5 + idx) * 0.002;
  });
  if (world.godRaysGroup) {
    world.godRaysGroup.rotation.y = t * 0.03;
    const gIntensity = world.godRaysGroup.userData?.vfxIntensity !== undefined ? world.godRaysGroup.userData.vfxIntensity : 0.35;
    world.godRaysGroup.children.forEach((c: any, i) => {
      if (c.material) {
        c.material.opacity = (0.018 + 0.01 * Math.sin(t * 1.4 + i)) * gIntensity;
      }
    });
  }
  world.particles.forEach((p, idx) => {
    const { baseX, baseY, phase, isButterfly, isLantern } = p.userData;
    if (isButterfly) {
      p.position.y = baseY + Math.sin(t * 2.4 + phase) * 0.45;
      p.position.x = wrapCoord(baseX + Math.sin(t * 1.1 + phase) * 1.1 - t * scrollSpeed * 0.3, -7, 7);
      p.rotation.y = Math.sin(t * 1.6 + phase) * 0.6;
      if (p.children.length >= 2) {
        const flap = Math.sin(t * 15 + phase) * 0.65;
        p.children[0].rotation.z = flap;
        p.children[1].rotation.z = -flap;
      }
    } else if (isLantern) {
      p.position.y = ((baseY + t * 0.52) % 5.2) + 0.4;
      p.position.x = baseX + Math.sin(t * 1.2 + phase) * 0.32;
    } else if (p.userData.isRain || world.weather === "rain") {
      p.position.y = wrapCoord(baseY - t * 5.2, 0.1, 4.8);
      p.position.x = baseX - (t * 0.85 % 0.6);
    } else if (p.userData.isFirefly || world.weather === "fireflies") {
      p.position.y = baseY + Math.sin(t * 1.8 + phase) * 0.42;
      p.position.x = baseX + Math.sin(t * 1.3 + phase) * 0.55;
    } else if (p.userData.isEmber) {
      p.position.y = ((baseY + t * 0.85) % 4.8) + 0.2;
      p.position.x = baseX + Math.sin(t * 2.2 + phase) * 0.35;
    } else if (p.userData.isPollen) {
      p.position.y = baseY + Math.sin(t * 1.5 + phase) * 0.45;
      p.position.x = wrapCoord(baseX + Math.sin(t * 0.9 + phase) * 0.65 - t * scrollSpeed * 0.15, -9, 9);
    } else if (p.userData.isStardust) {
      p.position.y = baseY + Math.sin(t * 2.8 + phase) * 0.25;
      p.position.x = baseX + Math.cos(t * 1.8 + phase) * 0.35;
    } else if (world.weather === "snow") {
      p.position.y = ((baseY - t * 0.8 + 4.5) % 4.2) + 0.2;
      p.position.x = baseX + Math.sin(t * 1.4 + phase) * 0.35;
    } else if (world.weather === "bubbles") {
      p.position.y = ((baseY + t * 0.65) % 4.0) + 0.2;
      p.position.x = baseX + Math.sin(t * 2.0 + phase) * 0.22;
    } else if (world.weather === "confetti") {
      p.position.y = ((baseY - t * 0.95 + 4.5) % 4.2) + 0.2;
      p.position.x = baseX + Math.cos(t * 2.5 + phase) * 0.4;
      p.rotation.z = t * 4 + idx;
      p.rotation.x = t * 3 + idx;
    } else {
      p.position.y = baseY + Math.sin(t * 1.8 + phase) * 0.35;
      p.position.x = baseX + Math.cos(t * 1.3 + phase) * 0.25;
    }
  });
}

export function animateCharacterAndWorld3D(
  rig: CharacterRig3D,
  world: World3D | null,
  action: string,
  t: number,
  progress: number,
  mouthOpen: number,
  moveAcrossScene: boolean = true,
  emotion: string = "happy",
  isPortrait: boolean = false
) {
  resetRigToDefaultPose(rig);
  rig.root.visible = true;

  // Single-Authority Vertical Grounding Lock:
  // Root Y is strictly grounded at 0.0m on terrain (unless flying winged avian/dragon/fairy/flight action)
  const nameLowRoot = (rig.root.name || (rig as any).charId || "").toLowerCase();
  const isFlyer = Boolean(
    rig.wingsGroup ||
    nameLowRoot.includes("bird") ||
    nameLowRoot.includes("pterodactyl") ||
    nameLowRoot.includes("coco") ||
    nameLowRoot.includes("dragon") ||
    nameLowRoot.includes("fairy") ||
    nameLowRoot.includes("flint") ||
    nameLowRoot.includes("luna")
  );
  if (action === "fly") {
    rig.root.position.y = isFlyer ? (1.35 + Math.sin(t * 2.2) * 0.18) : (0.85 + Math.sin(t * 2.2) * 0.15);
  } else if (action === "play_slide") {
    // Controlled by slide cycle
  } else {
    rig.root.position.y = 0.0;
  }

  applySingleActionPose(rig, action, t, mouthOpen, emotion);
  const actLower = (action || "idle").toLowerCase();
  const isLibraryOverride = Boolean((rig as any)._libraryClipOverrideActive);
  if (rig.mixer && !isLibraryOverride && !PROCEDURAL_POSE_ONLY_ACTIONS.has(actLower)) {
    playSkeletalAction(rig, action);
    rig.mixer.update(0.016);
  }

  let scrollSpeed = 0;

  if (action === "sleep_bed") {
    rig.root.position.set(isPortrait ? -0.42 : -0.85, 0, 0.15);
    rig.root.rotation.y = 0;
  } else if (action === "sit_bench") {
    rig.root.position.set(0, 0, -0.05);
    rig.root.rotation.y = 0.1;
  } else if (action === "play_slide") {
    const cyc = (t * 0.38) % 1;
    if (cyc < 0.72) {
      const s = cyc / 0.72;
      const slideStart = isPortrait ? -0.55 : -0.95;
      const slideSpan = isPortrait ? 1.45 : 2.35;
      rig.root.position.set(slideStart + s * slideSpan, 1.88 - s * 1.65, 0.15);
      rig.root.rotation.y = Math.PI * 0.45;
    } else {
      const s = (cyc - 0.72) / 0.28;
      rig.root.position.set((isPortrait ? 0.9 : 1.4) + s * 0.4, Math.sin(s * Math.PI) * 0.35, 0.15);
      rig.root.rotation.y = 0.2;
      applySingleActionPose(rig, "celebrate", t, mouthOpen);
    }
  } else if (action === "walk" || action === "explore" || action === "bridge_cross") {
    scrollSpeed = action === "walk" ? 0.70 : 0.60;
    rig.root.rotation.y = 0.42;
    // Smooth progressive forward traversal or stable centered treadmill walk
    if (moveAcrossScene) {
      const walkSpan = isPortrait ? 0.55 : 1.4;
      rig.root.position.x = (isPortrait ? -0.25 : -0.65) + progress * walkSpan;
    } else {
      rig.root.position.x = 0;
    }
    if (world) {
      world.group.position.x = 0;
    }
  } else if (action === "run") {
    scrollSpeed = 1.4;
    rig.root.rotation.y = 0.42;
    if (moveAcrossScene) {
      const runSpan = isPortrait ? 0.55 : 1.15;
      rig.root.position.x = (isPortrait ? -0.27 : -0.55) + progress * runSpan;
    }
  } else if (action === "cautious_approach" || action === "push_branch" || action === "push_obstacle") {
    scrollSpeed = action === "cautious_approach" ? 0.45 : 0.15;
    rig.root.rotation.y = 0.42;
    if (moveAcrossScene && action === "cautious_approach") {
      const creepSpan = isPortrait ? 0.35 : 0.75;
      rig.root.position.x = (isPortrait ? -0.18 : -0.38) + progress * creepSpan;
    }
  } else if (moveAcrossScene) {
    if (action === "jump") {
      const jumpSpan = isPortrait ? 0.35 : 0.8;
      rig.root.position.x = Math.sin(progress * Math.PI * 2) * jumpSpan;
    } else if (action === "celebrate") {
      rig.root.rotation.y = Math.sin(t * 2.2) * 0.35;
      rig.root.position.x = Math.sin(progress * Math.PI * 2) * (isPortrait ? 0.15 : 0.32);
    } else if (action === "fly" && isFlyer) {
      scrollSpeed = 1.4;
      rig.root.rotation.y = 0.42;
      rig.root.position.x = (isPortrait ? -0.22 : -0.45) + progress * (isPortrait ? 0.44 : 0.90);
    }
  }

  animateWorldParticles(world, t, scrollSpeed);

  // Reset world group x-offset when not walking (parallax only active on walk)
  if (action !== "walk" && action !== "explore" && action !== "run" && action !== "bridge_cross" && world) {
    world.group.position.x = 0;
  }
}

export interface DuoAnimationOptions {
  interaction: string;
  heroAction: string;
  companionAction: string;
  activeSpeaker: "hero" | "companion" | "narrator" | "none";
  heroMouth: number;
  companionMouth: number;
  heroViseme?: VisemeClass;
  companionViseme?: VisemeClass;
  t: number;
  progress: number;
  moveAcrossScene?: boolean;
  beatTag?: string;
  heroEmotion?: string;
  companionEmotion?: string;
  microActions?: MicroAction[];
  cameraChoreography?: CameraChoreography;
  isPortrait?: boolean;
}

export type StageRoster3D = Map<string, CharacterRig3D>;

export interface MultiCharacterAnimationOptions extends DuoAnimationOptions {
  stagePlacements?: StagePlacement[];
  activeCharacters?: string[];
  activeSpeakerId?: string;
  speakerMouthMap?: Record<string, number>;
  speakerVisemeMap?: Record<string, VisemeClass>;
}

/**
 * Conversational Turn-to-Speaker Gaze & Body Tracking:
 * Whenever any character speaks, all non-speaking characters dynamically turn their body and head directly toward
 * the speaker with natural attentive listening posture and micro-nods.
 */
export function applySpeakerGazeTracking(
  activeRigs: (CharacterRig3D | SimpleCharPoseRef)[],
  activeSpeakerId: string | null | undefined,
  activeSpeakerTag: "hero" | "companion" | "none" | "narrator" = "none",
  t: number = 0
): void {
  if (!activeSpeakerId && activeSpeakerTag === "none") return;
  if (activeSpeakerTag === "narrator") return;

  const visibleRigs = activeRigs.filter((r) => r.root.visible);
  if (visibleRigs.length < 2) return;

  // Find speaker rig by character ID or tag
  let speakerRig: (CharacterRig3D | SimpleCharPoseRef) | undefined;
  if (activeSpeakerId) {
    speakerRig = visibleRigs.find((r) => r.root.name === activeSpeakerId || (r as any).charId === activeSpeakerId);
  }
  if (!speakerRig) {
    if (activeSpeakerTag === "hero") speakerRig = visibleRigs[0];
    else if (activeSpeakerTag === "companion" && visibleRigs.length > 1) speakerRig = visibleRigs[1];
  }
  if (!speakerRig) return;

  const spkPos = speakerRig.root.position;

  // Dynamic speaker subtle speaking motion: natural head nod and micro gesture with Euler order defense
  if (typeof speakerRig.headGroup.rotation.order !== "string" || speakerRig.headGroup.rotation.order !== "XYZ") {
    speakerRig.headGroup.rotation.order = "XYZ";
  }
  speakerRig.headGroup.rotation.y += Math.sin(t * 3.5) * 0.08;
  speakerRig.headGroup.rotation.x += Math.sin(t * 5.0) * 0.05;

  // All other characters turn to face the speaker!
  for (const listener of visibleRigs) {
    if (listener === speakerRig) continue;

    const listPos = listener.root.position;
    const dx = spkPos.x - listPos.x;
    const dz = spkPos.z - listPos.z;
    const dist2D = Math.hypot(dx, dz);
    if (dist2D < 0.05) continue;

    // Target azimuth angle from listener to speaker
    const targetAngle = Math.atan2(dx, dz);

    // Turn listener body smoothly toward speaker
    const currentBodyY = listener.root.rotation.y;
    const angleDiff = THREE.MathUtils.euclideanModulo(targetAngle - currentBodyY + Math.PI, Math.PI * 2) - Math.PI;
    const bodyTurn = THREE.MathUtils.clamp(angleDiff * 0.50, -0.65, 0.65);
    listener.root.rotation.y += bodyTurn;

    // Turn listener head directly toward speaker with attentive slight upward/downward tilt
    const relHeadAngle = THREE.MathUtils.clamp(angleDiff - bodyTurn, -0.75, 0.75);
    const dy = (speakerRig.headGroup.position.y || 1.2) - (listener.headGroup.position.y || 1.2);
    const pitchAngle = THREE.MathUtils.clamp(Math.atan2(dy, dist2D) * 0.5, -0.35, 0.35);

    // Subtle attentive listening micro-movements: slight listening head tilt and gentle breathing nod
    const microTilt = Math.sin(t * 1.8) * 0.03;
    const microNod = Math.sin(t * 2.2) * 0.025;

    // Strict Euler order defense: ensure order is always 'XYZ'
    if (typeof listener.headGroup.rotation.order !== "string" || listener.headGroup.rotation.order !== "XYZ") {
      listener.headGroup.rotation.order = "XYZ";
    }

    listener.headGroup.rotation.y = relHeadAngle + microTilt;
    listener.headGroup.rotation.x = pitchAngle + microNod;
    listener.headGroup.rotation.z = -relHeadAngle * 0.12; // curious attentive head tilt toward speaker
  }
}

/**
 * Advanced Multi-Character 3D Stage Choreography Solver.
 * Animates N simultaneous characters on stage using calculated 3D stage placements,
 * automated eye-contact head tracking toward the active speaker, and radial collision avoidance.
 */
export function animateMultiCharacterStage3D(
  stageRoster: StageRoster3D,
  world: World3D | null,
  opts: MultiCharacterAnimationOptions
) {
  const {
    stagePlacements = [],
    activeCharacters = [],
    activeSpeakerId,
    speakerMouthMap = {},
    heroMouth,
    t,
    isPortrait = false,
  } = opts;

  const activeRigs: CharacterRig3D[] = [];
  const placementMap = new Map<string, StagePlacement>();
  stagePlacements.forEach((p) => placementMap.set(p.character_id, p));

  let index = 0;
  stageRoster.forEach((rig, charId) => {
    resetRigToDefaultPose(rig);

    const isExplicitlyActive = activeCharacters.length === 0 || activeCharacters.includes(charId);
    if (!isExplicitlyActive) {
      rig.root.visible = false;
      return;
    }

    rig.root.visible = true;
    (rig as any).charId = charId;
    rig.root.name = charId;
    activeRigs.push(rig);
    index++;

    const placement = placementMap.get(charId);
    const allowLipSync = opts.activeSpeaker !== "narrator" && opts.activeSpeaker !== "none" && Boolean(activeSpeakerId);
    const isSpeaking = Boolean(allowLipSync && activeSpeakerId === charId);
    const mouth = allowLipSync && speakerMouthMap[charId] !== undefined ? speakerMouthMap[charId] : 0;
    rig.activeViseme = opts.speakerVisemeMap?.[charId] ?? (isSpeaking ? opts.heroViseme : "REST");

    if (placement) {
      rig.root.position.set(placement.position[0], placement.position[1], placement.position[2]);
      const act = (placement.action || (isSpeaking ? "talk" : "idle")).toLowerCase();
      const isLocomotion = act === "walk" || act === "run" || act === "explore" || act === "bridge_cross";
      rig.root.rotation.y = placement.rotation_y !== undefined && Math.abs(placement.rotation_y) > 0.05
        ? placement.rotation_y
        : (isLocomotion ? 0.42 : 0);
      applySingleActionPose(
        rig,
        placement.action || (isSpeaking ? "talk" : "idle"),
        t + index * 0.25,
        mouth,
        placement.emotion || "happy"
      );
      if (rig.mixer) {
        playSkeletalAction(rig, placement.action || (isSpeaking ? "talk" : "idle"));
        rig.mixer.update(0.016);
      }
    } else {
      // Fallback: staggered arc positioning if no custom placement provided
      const numActive = Math.max(1, activeCharacters.length || stageRoster.size);
      const span = isPortrait ? 1.25 : 2.2;
      const step = span / Math.max(1, numActive - 1);
      const posX = -span / 2 + (index - 1) * step;
      const posZ = 0.10 - 0.08 * Math.sin(((index - 1) / Math.max(1, numActive - 1)) * Math.PI);
      rig.root.position.set(posX, 0, posZ);
      rig.root.rotation.y = -0.4 + ((index - 1) / Math.max(1, numActive - 1)) * 0.8;
      applySingleActionPose(
        rig,
        isSpeaking ? "talk" : "idle",
        t + index * 0.25,
        mouth,
        "happy"
      );
      if (rig.mixer) {
        playSkeletalAction(rig, isSpeaking ? "talk" : "idle");
        rig.mixer.update(0.016);
      }
    }
  });

  // 1. If a beat choreography is active (e.g. fallen log rescue, fork perch, waterfall rainbow, etc.), run it on hero and companion
  if ((opts.beatTag || (opts.microActions && opts.microActions.length > 0)) && world?.beatProps && activeRigs.length > 0) {
    const heroRig = activeRigs[0];
    const companionRig = activeRigs.length > 1 ? activeRigs[1] : null;
    animateBeatChoreography3D(
      opts.beatTag,
      heroRig,
      companionRig,
      world.beatProps,
      t,
      opts.progress,
      opts.activeSpeaker,
      opts.microActions,
      isPortrait
    );
  }

  // 2. Dynamic ensemble relaxation collision avoidance across all active stage characters
  // CRITICAL: Runs AFTER action poses & beat choreographies to strictly guarantee zero collisions!
  enforceMultiCharacterSpacing(activeRigs, isPortrait);

  // 3. Environmental obstacle clearance check (fallen logs, boulders, waterfall pond, signposts)
  if (world?.beatProps) {
    enforceCharacterEnvironmentClearance(activeRigs, world.beatProps, isPortrait);
  }

  // 4. Conversational Turn-to-Speaker Gaze & Body Tracking:
  // All non-speaking characters rotate their body and head to face the active speaker
  applySpeakerGazeTracking(activeRigs, opts.activeSpeakerId, opts.activeSpeaker, t);

  // 5. Clearance check for scene props (e.g. fruit baskets, carrot basket, feast table)
  if (world?.group) {
    const basketProp =
      world.group.getObjectByName("HarvestBasketProp") ||
      world.group.getObjectByName("CarrotFruitBasketProp");
    if (basketProp) {
      enforceCharacterPropClearance(activeRigs, basketProp.position, 0.36, isPortrait);
    }
  }

  // 6. Dynamic environment parallax scroll speed based on active locomotion actions
  let dynamicScrollSpeed = 0;
  for (const pl of opts.stagePlacements || []) {
    const act = (pl.action || "").toLowerCase();
    if (act === "run") {
      dynamicScrollSpeed = Math.max(dynamicScrollSpeed, 1.4);
    } else if (act === "walk" || act === "explore" || act === "bridge_cross") {
      dynamicScrollSpeed = Math.max(dynamicScrollSpeed, 0.70);
    }
  }
  if (dynamicScrollSpeed === 0 && opts.beatTag) {
    const bt = opts.beatTag.toLowerCase();
    if (bt.includes("walk") || bt.includes("march") || bt.includes("journey") || bt.includes("explore")) {
      dynamicScrollSpeed = 0.70;
    } else if (bt.includes("run") || bt.includes("ride")) {
      dynamicScrollSpeed = 1.4;
    }
  }
  if (dynamicScrollSpeed === 0 && (opts.heroAction === "walk" || opts.companionAction === "walk" || opts.heroAction === "explore" || opts.companionAction === "explore")) {
    dynamicScrollSpeed = 0.70;
  } else if (dynamicScrollSpeed === 0 && (opts.heroAction === "fly" || opts.companionAction === "fly")) {
    dynamicScrollSpeed = 1.2;
  } else if (dynamicScrollSpeed === 0 && (opts.heroAction === "cautious_approach" || opts.companionAction === "cautious_approach")) {
    dynamicScrollSpeed = 0.45;
  }

  // Animate world atmosphere particles & continuous terrain/prop parallax
  animateWorldParticles(world, t, dynamicScrollSpeed);
}

export function animateDuoCharacters3D(
  heroRig: CharacterRig3D,
  companionRig: CharacterRig3D | null,
  world: World3D | null,
  opts: DuoAnimationOptions
) {
  const {
    interaction,
    heroAction,
    companionAction,
    activeSpeaker,
    heroMouth,
    companionMouth,
    t,
    progress,
    moveAcrossScene = true,
    beatTag,
    heroEmotion = "happy",
    companionEmotion = "happy",
    microActions,
    isPortrait = false,
  } = opts;

  // Always reset hero and companion rig to clean neutral upright baseline before applying any action
  resetRigToDefaultPose(heroRig);
  heroRig.activeViseme = opts.heroViseme;
  heroRig.root.visible = true;

  if (companionRig) {
    resetRigToDefaultPose(companionRig);
    companionRig.activeViseme = opts.companionViseme;
    companionRig.root.visible = interaction !== "solo";
  }

  // Check if Beat Choreography or Micro-Actions override base actions (even for solo actors)
  if ((beatTag || (microActions && microActions.length > 0)) && world?.beatProps) {
    const hPose = heroAction && heroAction !== "talk" ? heroAction : (activeSpeaker === "hero" ? "talk" : (heroAction || "talk"));
    applySingleActionPose(
      heroRig,
      hPose,
      t,
      heroMouth,
      heroEmotion
    );
    if (heroRig.mixer) {
      playSkeletalAction(heroRig, hPose);
      heroRig.mixer.update(0.016);
    }
    if (companionRig) {
      const cPose = companionAction && companionAction !== "talk" ? companionAction : (activeSpeaker === "companion" ? "talk" : (companionAction || "talk"));
      applySingleActionPose(
        companionRig,
        cPose,
        t + 0.35,
        companionMouth,
        companionEmotion
      );
      if (companionRig.mixer) {
        playSkeletalAction(companionRig, cPose);
        companionRig.mixer.update(0.016);
      }
    }
    const handled = animateBeatChoreography3D(
      beatTag,
      heroRig,
      companionRig,
      world.beatProps,
      t,
      progress,
      activeSpeaker,
      microActions,
      isPortrait
    );
    if (handled) {
      const duoRigs = companionRig ? [heroRig, companionRig] : [heroRig];
      enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
      if (world?.beatProps) {
        enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
      }
      applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
      let scrollSpd = beatTag === "ride_maximus_forest" ? 3.2 : 0;
      if (scrollSpd === 0) {
        const hAct = (heroAction || "").toLowerCase();
        const cAct = (companionAction || "").toLowerCase();
        if (hAct === "run" || cAct === "run") scrollSpd = 3.6;
        else if (hAct === "walk" || cAct === "walk" || hAct === "explore" || cAct === "explore") scrollSpd = 2.2;
      }
      animateWorldParticles(world, t, scrollSpd);
      return;
    }
  }

  if (!companionRig || interaction === "solo") {
    if (companionRig) companionRig.root.visible = false;
    heroRig.root.visible = true;
    animateCharacterAndWorld3D(heroRig, world, heroAction, t, progress, heroMouth, moveAcrossScene, heroEmotion, isPortrait);
    return;
  }

  heroRig.root.visible = true;
  companionRig.root.visible = true;
  heroRig.root.position.set(0, 0, 0);
  heroRig.root.rotation.set(0, 0, 0);
  companionRig.root.position.set(0, 0, 0);
  companionRig.root.rotation.set(0, 0, 0);

  const syncRigMixerInDuo = (r: CharacterRig3D | null, actName: string) => {
    if (!r || !r.mixer || (r as any)._libraryClipOverrideActive) return;
    const low = (actName || "idle").toLowerCase();
    if (!PROCEDURAL_POSE_ONLY_ACTIONS.has(low)) {
      playSkeletalAction(r, actName);
      r.mixer.update(0.016);
    }
  };

  let scrollSpeed = 0;

  // Bedtime Sleeping Duo
  if (interaction === "sleep_bed" || heroAction === "sleep_bed") {
    applySingleActionPose(heroRig, "sleep_bed", t, heroMouth);
    applySingleActionPose(companionRig, "sleep_bed", t + 0.5, companionMouth);
    const bedDist = isPortrait ? 0.65 : 1.15;
    heroRig.root.position.set(-bedDist, 0, -0.35);
    companionRig.root.position.set(bedDist, 0, -0.35);
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Relaxing on Grass while Companion Collects Food / Nuts
  if (interaction === "relax_grass" || heroAction === "relax_grass" || companionAction === "collect_nuts") {
    applySingleActionPose(heroRig, heroAction || "relax_grass", t, heroMouth);
    applySingleActionPose(companionRig, companionAction || "collect_nuts", t + 0.3, companionMouth);
    const duoDist = isPortrait ? 0.58 : 0.95;
    const heroZ = isPortrait ? 0.35 : 0.30;
    const compZ = isPortrait ? -0.35 : -0.30;
    heroRig.root.position.set(-duoDist, 0, heroZ);
    companionRig.root.position.set(duoDist, 0, compZ);
    heroRig.root.rotation.y = 0.40;
    companionRig.root.rotation.y = -0.40;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Wise Turtle carrying basket while Benny eats carrot / talks
  if (heroAction === "eat_carrot" || companionAction === "carry_basket") {
    applySingleActionPose(heroRig, heroAction || "eat_carrot", t, heroMouth);
    applySingleActionPose(companionRig, companionAction || "carry_basket", t + 0.2, companionMouth);
    const dist = isPortrait ? 0.56 : 0.92;
    const heroZ = isPortrait ? 0.32 : 0.28;
    const compZ = isPortrait ? -0.32 : -0.28;
    heroRig.root.position.set(-dist, 0, heroZ);
    companionRig.root.position.set(dist, 0, compZ);
    heroRig.root.rotation.y = 0.45;
    companionRig.root.rotation.y = -0.45;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Cozy Fireplace Sharing Feast
  if (interaction === "sit_fireplace" || heroAction === "sit_fireplace" || companionAction === "feast_share") {
    applySingleActionPose(heroRig, "sit_fireplace", t, heroMouth);
    applySingleActionPose(companionRig, "feast_share", t + 0.3, companionMouth);
    const fpDist = isPortrait ? 0.48 : 0.72;
    const heroZ = isPortrait ? 0.28 : 0.24;
    const compZ = isPortrait ? -0.28 : -0.24;
    heroRig.root.position.set(-fpDist, 0, heroZ);
    companionRig.root.position.set(fpDist, 0, compZ);
    heroRig.root.rotation.y = 0.4;
    companionRig.root.rotation.y = -0.4;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Finale Smiling & Waving to Camera together
  if (heroAction === "wave_friends" || companionAction === "wave_friends") {
    applySingleActionPose(heroRig, "wave_friends", t, heroMouth);
    applySingleActionPose(companionRig, "wave_friends", t + 0.4, companionMouth);
    const waveDist = isPortrait ? 0.52 : 0.82;
    const heroZ = isPortrait ? 0.28 : 0.24;
    const compZ = isPortrait ? -0.28 : -0.24;
    heroRig.root.position.set(-waveDist, 0, heroZ);
    companionRig.root.position.set(waveDist, 0, compZ);
    heroRig.root.rotation.y = 0.15;
    companionRig.root.rotation.y = -0.15;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Sitting Side-by-Side on 3D Park Bench
  if (interaction === "sit_bench" || heroAction === "sit_bench") {
    applySingleActionPose(heroRig, "sit_bench", t, heroMouth);
    applySingleActionPose(companionRig, "sit_bench", t + 0.3, companionMouth);
    const benchDist = isPortrait ? 0.46 : 0.62;
    const heroZ = isPortrait ? 0.15 : 0.12;
    const compZ = isPortrait ? -0.15 : -0.12;
    heroRig.root.position.set(-benchDist, 0, heroZ);
    companionRig.root.position.set(benchDist, 0, compZ);
    heroRig.root.rotation.y = 0.25;
    companionRig.root.rotation.y = -0.25;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Playing Together on 3D Playground Slide
  if (interaction === "play_slide" || heroAction === "play_slide") {
    const cyc1 = (t * 0.36) % 1;
    const cyc2 = (cyc1 + 0.5) % 1;
    const placeOnSlide = (rig: CharacterRig3D, cyc: number, mouth: number) => {
      if (cyc < 0.65) {
        const s = cyc / 0.65;
        applySingleActionPose(rig, "play_slide", t, mouth);
        const sStart = isPortrait ? -0.55 : -0.98;
        const sSpan = isPortrait ? 1.45 : 2.38;
        rig.root.position.set(sStart + s * sSpan, 1.88 - s * 1.66, 0.15);
        rig.root.rotation.y = Math.PI * 0.45;
      } else {
        const s = (cyc - 0.65) / 0.35;
        applySingleActionPose(rig, "celebrate", t, mouth);
        rig.root.position.set((isPortrait ? 0.95 : 1.45) - s * 0.4, Math.sin(s * Math.PI) * 0.25, 0.55);
        rig.root.rotation.y = -0.3;
      }
    };
    placeOnSlide(heroRig, cyc1, heroMouth);
    placeOnSlide(companionRig, cyc2, companionMouth);
    animateWorldParticles(world, t, 0);
    return;
  }

  // Bridge Crossing
  if (interaction === "bridge_cross" || heroAction === "bridge_cross") {
    applySingleActionPose(heroRig, "bridge_cross", t, heroMouth);
    applySingleActionPose(companionRig, "bridge_cross", t + 0.35, companionMouth);
    const rawBx = moveAcrossScene ? (isPortrait ? -0.32 + progress * 0.64 : -0.85 + progress * 1.70) : 0;
    const bx = isPortrait ? Math.max(-0.32, Math.min(0.32, rawBx)) : rawBx;
    const bSep = isPortrait ? 0.44 : 0.62;
    heroRig.root.position.set(bx - bSep, 0.35, isPortrait ? 0.35 : 0.28);
    companionRig.root.position.set(bx + bSep, 0.35, isPortrait ? -0.35 : -0.28);
    heroRig.root.rotation.y = 0.42;
    companionRig.root.rotation.y = 0.42;
    const duoRigs = [heroRig, companionRig];
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
    if (world?.beatProps) {
      enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
    }
    applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
    animateWorldParticles(world, t, 0.70);
    return;
  }

  if (interaction === "walk_and_talk" || interaction === "explore_duo") {
    // True horizontal Walk & Talk with continuous scrolling path + diverse background visuals!
    const hAct = heroAction === "talk" ? "walk" : heroAction || "walk";
    const cAct = companionAction === "talk" ? "walk" : companionAction || "walk";
    applySingleActionPose(heroRig, hAct, t, heroMouth, heroEmotion);
    applySingleActionPose(companionRig, cAct, t + 0.42, companionMouth, companionEmotion);
    syncRigMixerInDuo(heroRig, hAct);
    syncRigMixerInDuo(companionRig, cAct);

    scrollSpeed = interaction === "walk_and_talk" ? 0.70 : 0.60;

    // Staggered horizontal side-by-side walking formation (facing right + 3/4 toward camera)
    // In 9:16 portrait, use depth-staggered positioning (+-0.35m Z) with balanced X separation (0.54m)
    // to provide visual breathing room without pushing characters into lateral clipping zones
    const walkSep = isPortrait ? 0.54 : 0.58;
    const gentleFloat = moveAcrossScene ? Math.sin(progress * Math.PI) * (isPortrait ? 0.14 : 0.48) - (isPortrait ? 0.07 : 0.24) : 0;
    const heroZ = isPortrait ? 0.35 : 0.38;
    const compZ = isPortrait ? -0.35 : -0.32;
    heroRig.root.position.set(gentleFloat - walkSep, 0, heroZ);
    companionRig.root.position.set(gentleFloat + walkSep, 0, compZ);
    heroRig.root.rotation.y = 0.42;
    companionRig.root.rotation.y = 0.42;

    // Active speaker turns head naturally toward partner & gestures while walking
    if (activeSpeaker === "hero") {
      heroRig.headGroup.rotation.y = -0.38 + Math.sin(t * 3.0) * 0.08;
      heroRig.rightArmPivot.rotation.x = -0.55 + Math.sin(t * 6.0) * 0.25;
      companionRig.headGroup.rotation.y = 0.32 + Math.sin(t * 2.2) * 0.06;
    } else if (activeSpeaker === "companion") {
      companionRig.headGroup.rotation.y = 0.40 + Math.sin(t * 3.0) * 0.08;
      companionRig.leftArmPivot.rotation.x = -0.55 + Math.sin(t * 6.0) * 0.25;
      heroRig.headGroup.rotation.y = -0.32 + Math.sin(t * 2.2) * 0.06;
    }
  } else if (interaction === "face_to_face" || interaction === "hold_hands") {
    const hUse = (heroAction === "hold_hands" || interaction === "hold_hands")
      ? "hold_hands"
      : (heroAction && heroAction !== "talk" ? heroAction : (activeSpeaker === "hero" ? "talk" : (heroAction || "wave")));
    const cUse = (companionAction === "hold_hands" || interaction === "hold_hands")
      ? "hold_hands"
      : (companionAction && companionAction !== "talk" ? companionAction : (activeSpeaker === "companion" ? "talk" : (companionAction || "talk")));
    applySingleActionPose(heroRig, hUse, t, heroMouth, heroEmotion);
    applySingleActionPose(companionRig, cUse, t + 0.4, companionMouth, companionEmotion);
    syncRigMixerInDuo(heroRig, hUse);
    syncRigMixerInDuo(companionRig, cUse);

    const spread = hUse === "hold_hands" ? 0.46 : (isPortrait ? 0.54 : 0.92);
    const heroFaceZ = isPortrait ? 0.32 : 0.26;
    const compFaceZ = isPortrait ? -0.32 : -0.26;
    heroRig.root.position.set(-spread, 0, heroFaceZ);
    companionRig.root.position.set(spread, 0, compFaceZ);
    heroRig.root.rotation.y = hUse === "hold_hands" ? 0.55 : 0.72;
    companionRig.root.rotation.y = hUse === "hold_hands" ? -0.55 : -0.72;

    if (activeSpeaker === "hero") {
      heroRig.headGroup.rotation.y = 0.18;
      companionRig.headGroup.rotation.x = Math.sin(t * 3.2) * 0.07;
    } else if (activeSpeaker === "companion") {
      companionRig.headGroup.rotation.y = -0.18;
      heroRig.headGroup.rotation.x = Math.sin(t * 3.2) * 0.07;
    }
  } else if (interaction === "chase_play") {
    applySingleActionPose(heroRig, heroAction || "run", t, heroMouth, heroEmotion);
    applySingleActionPose(companionRig, companionAction || "jump", t + 0.25, companionMouth, companionEmotion);
    syncRigMixerInDuo(heroRig, heroAction || "run");
    syncRigMixerInDuo(companionRig, companionAction || "jump");
    scrollSpeed = 1.4;
    const chaseLead = isPortrait ? 0.42 : 0.75;
    const chaseFollow = isPortrait ? -0.42 : -0.75;
    heroRig.root.position.set(chaseLead, 0, isPortrait ? 0.32 : 0.28);
    companionRig.root.position.set(chaseFollow, 0, isPortrait ? -0.32 : -0.28);
    heroRig.root.rotation.y = 0.42;
    companionRig.root.rotation.y = 0.42;
    if (activeSpeaker === "hero") {
      heroRig.headGroup.rotation.y = -0.65;
    }
  } else if (interaction === "celebrate_together") {
    applySingleActionPose(heroRig, "celebrate", t, heroMouth, heroEmotion);
    applySingleActionPose(companionRig, companionAction || "jump", t + 0.3, companionMouth, companionEmotion);
    syncRigMixerInDuo(heroRig, "celebrate");
    syncRigMixerInDuo(companionRig, companionAction || "jump");
    const celebDist = isPortrait ? 0.52 : 0.82;
    const celebHeroZ = isPortrait ? 0.32 : 0.28;
    const celebCompZ = isPortrait ? -0.32 : -0.28;
    heroRig.root.position.set(-celebDist, 0, celebHeroZ);
    companionRig.root.position.set(celebDist, 0, celebCompZ);
    heroRig.root.rotation.y = Math.sin(t * 2.2) * 0.28 + 0.15;
    companionRig.root.rotation.y = -Math.sin(t * 2.2) * 0.28 - 0.15;
  } else {
    applySingleActionPose(heroRig, heroAction || "fly", t, heroMouth, heroEmotion);
    applySingleActionPose(companionRig, companionAction || "fly", t + 0.3, companionMouth, companionEmotion);
    syncRigMixerInDuo(heroRig, heroAction || "fly");
    syncRigMixerInDuo(companionRig, companionAction || "fly");
    scrollSpeed = heroAction === "fly" ? 1.4 : 0;
    const flyDist = isPortrait ? 0.52 : 0.82;
    const flyHeroZ = isPortrait ? 0.32 : 0.28;
    const flyCompZ = isPortrait ? -0.32 : -0.28;
    heroRig.root.position.set(-flyDist, 0, flyHeroZ);
    companionRig.root.position.set(flyDist, 0, flyCompZ);
  }

  if (scrollSpeed === 0) {
    const hLow = (heroAction || "").toLowerCase();
    const cLow = (companionAction || "").toLowerCase();
    if (hLow === "run" || cLow === "run") scrollSpeed = 1.4;
    else if (hLow === "fly" || cLow === "fly") scrollSpeed = 1.2;
    else if (hLow === "walk" || cLow === "walk" || hLow === "bridge_cross" || cLow === "bridge_cross") scrollSpeed = 0.70;
    else if (hLow === "explore" || cLow === "explore" || hLow === "cautious_approach" || cLow === "cautious_approach") scrollSpeed = 0.55;
  }

  const duoRigs = companionRig ? [heroRig, companionRig] : [heroRig];
  enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
  if (world?.beatProps) {
    enforceCharacterEnvironmentClearance(duoRigs, world.beatProps, isPortrait);
  }
  applySpeakerGazeTracking(duoRigs, undefined, activeSpeaker, t);
  animateWorldParticles(world, t, scrollSpeed);

  // Reset world group x-offset when not walking (parallax only active on walk)
  const isWalkingDuo =
    scrollSpeed > 0 ||
    interaction === "walk_and_talk" ||
    interaction === "explore_duo" ||
    heroAction === "walk" ||
    heroAction === "explore" ||
    companionAction === "walk" ||
    companionAction === "explore";
  if (!isWalkingDuo && world) {
    world.group.position.x = 0;
  }
}

/**
 * Computes the accurate vertical center of the character's face/eyes in world space.
 * Accounts for root elevation, dynamic walking bob, head bone anchor, and species scale
 * so camera close-up framing and zoom always frames the complete face without clipping.
 */
export function getRigFaceCenterY(rig: CharacterRig3D, isVert: boolean = false): number {
  const rootY = rig.root?.position?.y || 0;
  const bodyBobY = (rig.bodyGroup?.position?.y || 0) * 0.40;
  let headY = 1.15;

  if (rig.defaultHeadY && rig.defaultHeadY > 0) {
    headY = rig.defaultHeadY;
  } else if (rig.headGroup?.position?.y) {
    headY = rig.headGroup.position.y;
  }

  // Eye-level is slightly above the head origin (~+0.04m)
  const actualFaceY = rootY + bodyBobY + headY + 0.04;
  // Safe clamping: allow tall animal sculpts (Giraffe, Dinosaur, Elephant, Dragon) up to 2.45m without clipping
  return Math.max(0.65, Math.min(2.45, actualFaceY));
}

/**
 * Real-time Normalized Device Coordinate (NDC) soft boundary guard for 9:16 Shorts and 16:9 Widescreen.
 * Ensures characters never get clipped off at the lateral edges or cut off at subtitles/headroom.
 * Enforces:
 * - Lateral safe margin: |x_ndc| <= 0.72 in portrait (0.82 in widescreen), guaranteeing >= 28% edge clearance.
 * - Headroom clearance: y_ndc <= 0.80, ensuring >= 20% margin above ears/horns.
 * - Subtitle clearance: y_ndc >= -0.72 in portrait, ensuring >= 28% bottom margin for dynamic caption subtitles.
 */
export function enforceFrustumNDCSafeBounds(
  camera: THREE.PerspectiveCamera,
  activeRigs: (CharacterRig3D | SimpleCharPoseRef)[],
  isVert: boolean = false,
  choreography?: CameraChoreography,
  t: number = 0
): void {
  const visible = activeRigs.filter((r) => r.root && r.root.visible);
  if (visible.length === 0) return;

  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();

  const maxNdcX = isVert ? 0.72 : 0.82;
  const maxNdcY = isVert ? 0.80 : 0.84;
  const minNdcY = isVert ? -0.72 : -0.80;

  let worstExcessX = 0;
  let worstExcessYTop = 0;
  let worstExcessYBottom = 0;

  const tempV = new THREE.Vector3();

  for (const rig of visible) {
    const rx = rig.root.position.x;
    const ry = rig.root.position.y;
    const rz = rig.root.position.z;
    const faceY = getRigFaceCenterY(rig as CharacterRig3D, isVert);
    const radius = rig.collisionRadius ?? 0.46;

    // Test lateral bounding points (left and right shoulder/accessories/extremities)
    tempV.set(rx - radius, ry + 0.8, rz).project(camera);
    if (Math.abs(tempV.x) > maxNdcX) worstExcessX = Math.max(worstExcessX, Math.abs(tempV.x) - maxNdcX);

    tempV.set(rx + radius, ry + 0.8, rz).project(camera);
    if (Math.abs(tempV.x) > maxNdcX) worstExcessX = Math.max(worstExcessX, Math.abs(tempV.x) - maxNdcX);

    // Test top of head / horns / ears (20% headroom clearance)
    tempV.set(rx, faceY + 0.38, rz).project(camera);
    if (tempV.y > maxNdcY) worstExcessYTop = Math.max(worstExcessYTop, tempV.y - maxNdcY);

    // Test feet (subtitle clearance buffer)
    tempV.set(rx, ry + 0.05, rz).project(camera);
    if (tempV.y < minNdcY) worstExcessYBottom = Math.max(worstExcessYBottom, minNdcY - tempV.y);
  }

  // If any boundary is exceeded, gently back up camera along Z and adjust Y
  if (worstExcessX > 0) {
    const backDist = worstExcessX * (isVert ? 3.5 : 2.5);
    camera.position.z += backDist;
  }
  if (worstExcessYTop > 0) {
    camera.position.y += worstExcessYTop * 0.85;
    camera.position.z += worstExcessYTop * 1.6;
  }
  if (worstExcessYBottom > 0) {
    camera.position.y -= worstExcessYBottom * 0.65;
    camera.position.z += worstExcessYBottom * 1.3;
  }

  // If any boundary is exceeded, back out proportionally along the active view ray
  // so oblique / orbital angles retain their azimuth rather than skewing straight back along +Z!
  let sumX = 0, sumY = 0, sumZ = 0;
  for (const rig of visible) {
    sumX += rig.root.position.x;
    sumY += (rig.root.position.y + getRigFaceCenterY(rig as CharacterRig3D, isVert) * 0.5);
    sumZ += rig.root.position.z;
  }
  const avgX = sumX / visible.length;
  const avgY = sumY / visible.length;
  const avgZ = sumZ / visible.length;

  const backOutRay = new THREE.Vector3(
    camera.position.x - avgX,
    0,
    camera.position.z - avgZ
  );
  if (backOutRay.lengthSq() < 0.01) backOutRay.set(0, 0, 1);
  backOutRay.normalize();

  if (worstExcessX > 0) {
    const backDist = worstExcessX * (isVert ? 3.5 : 2.5);
    camera.position.addScaledVector(backOutRay, backDist);
  }
  if (worstExcessYTop > 0) {
    camera.position.y += worstExcessYTop * 0.85;
    camera.position.addScaledVector(backOutRay, worstExcessYTop * 1.6);
  }
  if (worstExcessYBottom > 0) {
    camera.position.y -= worstExcessYBottom * 0.65;
    camera.position.addScaledVector(backOutRay, worstExcessYBottom * 1.3);
  }

  if (worstExcessX > 0 || worstExcessYTop > 0 || worstExcessYBottom > 0) {
    camera.lookAt(avgX, avgY, avgZ);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
  }

  if (choreography) {
    applyOpticalCameraEffects(camera, choreography, t);
  }
}

interface CinemaCameraDampState {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  lastT: number;
  lastProgress: number;
}

function applyDampedCameraPose(
  camera: THREE.PerspectiveCamera,
  desiredPos: THREE.Vector3,
  desiredLook: THREE.Vector3,
  desiredFov: number,
  progress: number,
  t: number
): void {
  const ud = (camera.userData = camera.userData || {});
  let st = ud.__cinemaCamState as CinemaCameraDampState | undefined;
  const dt = st ? Math.max(0.001, Math.min(0.1, t - st.lastT)) : 0.016;
  const isJump =
    !st ||
    Math.abs(progress - st.lastProgress) > 0.25 ||
    t < st.lastT - 0.1 ||
    desiredPos.distanceTo(st.pos) > 7.5;

  if (isJump || !st) {
    st = {
      pos: desiredPos.clone(),
      look: desiredLook.clone(),
      fov: desiredFov,
      lastT: t,
      lastProgress: progress,
    };
    ud.__cinemaCamState = st;
  } else {
    const alpha = 1 - Math.exp(-8.5 * dt);
    const fovAlpha = 1 - Math.exp(-7.0 * dt);
    st.pos.lerp(desiredPos, alpha);
    st.look.lerp(desiredLook, alpha);
    st.fov = THREE.MathUtils.lerp(st.fov, desiredFov, fovAlpha);
    st.lastT = t;
    st.lastProgress = progress;
  }

  if (Math.abs(camera.fov - st.fov) > 0.08) {
    camera.fov = st.fov;
    camera.updateProjectionMatrix();
  }
  camera.position.copy(st.pos);
  camera.lookAt(st.look);
}

export function applyOpticalCameraEffects(
  camera: THREE.PerspectiveCamera,
  choreography?: CameraChoreography,
  t: number = 0
) {
  if (!choreography) return;

  if (choreography.dutch_tilt_deg !== undefined && choreography.dutch_tilt_deg !== 0) {
    camera.rotation.z = (choreography.dutch_tilt_deg * Math.PI) / 180;
  }

  if (choreography.handheld_shake) {
    const shakeX = Math.sin(t * 4.2) * 0.015 + Math.cos(t * 7.1) * 0.008;
    const shakeY = Math.cos(t * 3.8) * 0.015 + Math.sin(t * 8.4) * 0.007;
    camera.position.x += shakeX;
    camera.position.y += shakeY;
  }
}

export function updateCamera3D(
  camera: THREE.PerspectiveCamera,
  rig: CharacterRig3D,
  movement: string,
  progress: number,
  t: number,
  isPortrait?: boolean
) {
  updateCameraDuo3D(camera, rig, null, movement, progress, t, false, "auto", "hero", undefined, isPortrait);
}

export function updateCameraDuo3D(
  camera: THREE.PerspectiveCamera,
  heroRig: CharacterRig3D,
  companionRig: CharacterRig3D | null,
  movement: string,
  progress: number,
  t: number,
  hasCompanion: boolean = false,
  shotPreset: string = "auto",
  activeSpeaker: "hero" | "companion" | "narrator" | "none" = "hero",
  cameraChoreography?: CameraChoreography,
  isPortrait?: boolean
) {
  const isVert = isPortrait !== undefined ? isPortrait : camera.aspect < 1.0;
  const showTwo = hasCompanion && companionRig && companionRig.root.visible;
  const smoothEase = progress * progress * (3 - 2 * progress);

  let targetFov = isVert ? (showTwo ? 58 : 52) : 45;
  if (cameraChoreography?.focal_length_mm) {
    const opticalFov = Math.round(2 * Math.atan(14 / cameraChoreography.focal_length_mm) * (180 / Math.PI));
    targetFov = THREE.MathUtils.clamp(isVert ? Math.min(85, opticalFov + 8) : opticalFov, 20, 88);
  } else if (cameraChoreography?.fov) {
    targetFov = THREE.MathUtils.clamp(cameraChoreography.fov, 20, 88);
  }

  const duoRigs = showTwo && companionRig ? [heroRig, companionRig] : [heroRig];
  const choreoMov = (cameraChoreography?.movement || movement || "zoom_in").toLowerCase();
  const choreoShot = cameraChoreography?.shot_type;

  // Map explicit CameraStudio shot_type cleanly even when HUD preset is "auto"
  const effectiveShot =
    shotPreset && shotPreset !== "auto"
      ? shotPreset
      : choreoShot === "close_up" || choreoShot === "extreme_close_up"
      ? "closeup"
      : choreoShot === "over_shoulder"
      ? "over_shoulder"
      : choreoShot === "low_angle"
      ? "low_angle"
      : choreoShot === "high_angle"
      ? "high_angle"
      : choreoShot === "establishing_wide"
      ? "wide"
      : choreoShot === "orbit_hero"
      ? "orbit_hero"
      : "auto";

  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  // Horizontal rig span & safe frustum calculation
  const currentSpread = showTwo && companionRig
    ? Math.abs(companionRig.root.position.x - heroRig.root.position.x) + 0.95
    : 1.0;
  const hFovTan = Math.max(0.24, camera.aspect * Math.tan((targetFov * Math.PI) / 360));
  const safeFrustumDist = (currentSpread * 0.5) / (0.78 * hFovTan);
  const spreadDistFactor = isVert ? Math.max(safeFrustumDist, currentSpread * 2.85) : 1.0;

  const targetX = showTwo
    ? (heroRig.root.position.x + companionRig!.root.position.x) * 0.5
    : heroRig.root.position.x * (isVert ? 0.50 : 0.65);
  const targetZ = showTwo
    ? (heroRig.root.position.z + companionRig!.root.position.z) * 0.5
    : heroRig.root.position.z;
  let targetY = (isVert ? 1.38 : 1.24) + heroRig.bodyGroup.position.y * 0.30;
  const baseDist = isVert ? (showTwo ? Math.max(6.85, spreadDistFactor * 1.15) : 5.65) : (showTwo ? 5.25 : 4.55);

  const focusRig = showTwo && activeSpeaker === "companion" && companionRig ? companionRig : heroRig;
  const listenerRig = focusRig === heroRig ? companionRig : heroRig;
  const fx = focusRig.root.position.x;
  const fz = focusRig.root.position.z;
  const faceY = getRigFaceCenterY(focusRig, isVert);

  // 1. Vertical Crane Up (Climbing / Tower Elevation)
  if (choreoMov === "crane_up" || choreoShot === "crane_vertical" || movement === "crane_vertical" || heroRig.root.position.y > 1.2) {
    const climbY = heroRig.root.position.y;
    const camY = Math.max(1.8, climbY + 0.85);
    const camDist = (isVert ? 6.2 : 5.2) - Math.min(1.2, climbY * 0.12);
    const angle = 0.25 + smoothEase * 0.22;
    desiredPos.set(
      heroRig.root.position.x * 0.35 + Math.sin(angle) * camDist * 0.32,
      camY,
      heroRig.root.position.z + Math.cos(angle) * camDist
    );
    desiredLook.set(heroRig.root.position.x * 0.5, climbY + (isVert ? 0.65 : 0.5), heroRig.root.position.z);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 2. Crane Down Sweep (Elevated Establishing Arrival)
  if (choreoMov === "crane_down") {
    const arcY = THREE.MathUtils.lerp(3.95, 1.52, smoothEase);
    const arcAz = THREE.MathUtils.lerp(-0.48, 0.18, smoothEase);
    const dist = THREE.MathUtils.lerp(baseDist + 1.3, baseDist * 0.86, smoothEase);
    desiredPos.set(targetX + Math.sin(arcAz) * dist, arcY, targetZ + Math.cos(arcAz) * dist);
    desiredLook.set(targetX, faceY * 0.82, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 3. Spherical 360 / Multi-Angle Orbit Hero Sweep
  if (choreoMov === "orbit" || effectiveShot === "orbit_hero") {
    const orbitAzimuth = isVert ? (-0.52 + smoothEase * 1.04) : (-0.95 + smoothEase * 1.9);
    const orbitRadius = baseDist * (isVert ? 1.05 : 0.88);
    desiredPos.set(
      targetX + Math.sin(orbitAzimuth) * orbitRadius,
      faceY + 0.38 + Math.sin(progress * Math.PI) * 0.28,
      targetZ + Math.cos(orbitAzimuth) * orbitRadius
    );
    desiredLook.set(targetX, faceY - 0.05, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 4. Hitchcock Dolly Zoom (Counter-zoom FOV + Distance)
  if (choreoMov === "dolly_zoom") {
    const dzFov = THREE.MathUtils.lerp(isVert ? 68 : 62, isVert ? 36 : 30, smoothEase);
    const dzDist = THREE.MathUtils.lerp(baseDist * 0.72, baseDist * 1.38, smoothEase);
    desiredPos.set(fx * 0.7 + Math.sin(t * 0.35) * 0.15, faceY + 0.06, fz + dzDist);
    desiredLook.set(fx, faceY - 0.02, fz);
    applyDampedCameraPose(camera, desiredPos, desiredLook, dzFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 5. High Angle Bird's Eye Overview
  if (effectiveShot === "high_angle") {
    const highDist = baseDist * 1.08;
    const az = Math.sin(t * 0.3) * 0.28 + 0.25;
    desiredPos.set(targetX + Math.sin(az) * highDist * 0.65, isVert ? 3.9 : 3.65, targetZ + Math.cos(az) * highDist);
    desiredLook.set(targetX, faceY * 0.65, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 6. Close-Up / Extreme Close-Up (3/4 Oblique Pixar Portrait)
  if (effectiveShot === "closeup" || effectiveShot === "extreme_close_up") {
    const isECU = effectiveShot === "extreme_close_up";
    const closeZ = isVert ? (showTwo ? 4.75 : isECU ? 3.1 : 3.85) : (showTwo ? 3.25 : isECU ? 2.15 : 2.58);
    const easeZ = isVert ? 0.15 : 0.28;
    const obliqueSign = fx >= targetX ? 1 : -1;
    const obliqueOffset = showTwo ? obliqueSign * 0.42 : Math.sin(t * 0.42) * 0.32 + 0.28;
    const lookX = showTwo ? THREE.MathUtils.lerp(targetX, fx * 0.65 + targetX * 0.35, 0.75) : fx;

    desiredPos.set(
      lookX + obliqueOffset,
      faceY + (isVert ? 0.12 : 0.04),
      fz + closeZ - smoothEase * easeZ
    );
    desiredLook.set(fx, faceY - 0.02, fz);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    if (desiredPos.distanceTo(camera.position) < 0.05) {
      camera.lookAt(fx, faceY - 0.02, fz);
    }
    return;
  }

  // 7. Over-the-Shoulder Reverse Coverage (180-degree dialogue axis)
  if (effectiveShot === "over_shoulder" && showTwo && listenerRig) {
    const dir = fx >= listenerRig.root.position.x ? 1 : -1;
    const shoulderX = listenerRig.root.position.x - dir * (isVert ? 0.85 : 1.28);
    const shoulderZ = Math.max(listenerRig.root.position.z, fz) + (isVert ? 4.65 : 2.48);
    desiredPos.set(shoulderX, isVert ? 1.72 : 1.66, shoulderZ);
    desiredLook.set(fx, faceY - 0.04, fz);
    applyDampedCameraPose(camera, desiredPos, desiredLook, Math.min(targetFov, isVert ? 54 : 40), progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 8. Low Angle Heroic Vista
  if (effectiveShot === "low_angle") {
    const focusX = showTwo ? targetX : heroRig.root.position.x * 0.5;
    const lowDist = isVert ? (showTwo ? Math.max(6.2, spreadDistFactor * 1.05) : 5.15) : (showTwo ? 4.35 : 3.65);
    const az = -0.32 + smoothEase * 0.56;
    desiredPos.set(focusX + Math.sin(az) * (isVert ? 0.55 : 1.15), 0.68, targetZ + lowDist - smoothEase * 0.4);
    desiredLook.set(focusX, isVert ? 1.65 : 1.58, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 9. Establishing Wide Angle
  if (effectiveShot === "wide") {
    const focusX = showTwo ? targetX : heroRig.root.position.x * 0.4;
    const wideDist = isVert ? Math.max(9.0, spreadDistFactor * 1.45) : 6.75;
    const az = -0.38 + smoothEase * 0.72;
    desiredPos.set(
      focusX + Math.sin(az) * (isVert ? 0.8 : 1.85),
      isVert ? 2.35 : 2.15,
      targetZ + Math.cos(az) * (wideDist - smoothEase * 0.45)
    );
    desiredLook.set(focusX, isVert ? 1.42 : 1.28, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 10. Medium 3/4 Two-Shot
  if (effectiveShot === "medium" || effectiveShot === "medium_tracking") {
    const focusX = showTwo ? targetX : heroRig.root.position.x * (isVert ? 0.45 : 0.65);
    const medDist = isVert ? (showTwo ? Math.max(6.2, spreadDistFactor * 1.05) : 5.05) : (showTwo ? 3.95 : 3.45);
    const az = choreoMov === "pan_tilt" ? (-0.42 + smoothEase * 0.84) : (Math.sin(t * 0.38) * (isVert ? 0.14 : 0.34) + 0.18);
    desiredPos.set(focusX + Math.sin(az) * medDist * 0.42, isVert ? 1.68 : 1.56, targetZ + Math.cos(az) * medDist);
    desiredLook.set(focusX, isVert ? 1.48 : 1.38, targetZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
    return;
  }

  // 11. Intelligent Multi-Angle 3-Phase Hollywood Coverage in "auto" Mode:
  // Executes wide diagonal reveal -> dynamic speaker Shot-Reverse-Shot / 3/4 tracking -> oblique portrait close-up!
  if (effectiveShot === "auto" && (choreoMov === "dolly_follow" || choreoMov === "zoom_in" || choreoMov === "push_in")) {
    if (progress < 0.22) {
      // Phase 1: Establishing Wide Shot
      const p1 = Math.min(1.0, progress / 0.22);
      const wideDist = isVert ? (showTwo ? Math.max(8.6, spreadDistFactor * 1.35) : 7.2) : (showTwo ? 6.1 : 5.1);
      const medDist = isVert ? (showTwo ? Math.max(6.2, spreadDistFactor * 1.05) : 4.85) : (showTwo ? 4.0 : 3.4);
      const curDist = THREE.MathUtils.lerp(wideDist, medDist, p1 * 0.42);
      const az = THREE.MathUtils.lerp(-0.42, -0.14, p1);
      desiredPos.set(targetX * 0.45 + Math.sin(az) * curDist * 0.55, THREE.MathUtils.lerp(2.35, isVert ? 1.82 : 1.68, p1), targetZ + curDist);
      desiredLook.set(targetX * 0.4, isVert ? 1.46 : 1.34, targetZ);
      applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
      enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
      return;
    } else if (progress < 0.68) {
      // Phase 2: Dynamic Medium Tracking Shot
      const p2 = (progress - 0.22) / 0.46;
      // Shot-Reverse-Shot diagonal angle tracking active dialogue speaker!
      if (showTwo && listenerRig && activeSpeaker !== "narrator" && activeSpeaker !== "none") {
        const dir = fx >= listenerRig.root.position.x ? 1 : -1;
        const otsX = listenerRig.root.position.x - dir * (isVert ? 0.72 : 1.15);
        const otsZ = Math.max(listenerRig.root.position.z, fz) + (isVert ? 5.15 : 3.15);
        desiredPos.set(otsX + Math.sin(t * 0.35) * 0.12, isVert ? 1.68 : 1.58, otsZ - p2 * 0.22);
        desiredLook.set(THREE.MathUtils.lerp(targetX, fx, 0.68), faceY - 0.04, fz);
      } else {
        const medDist = isVert ? (showTwo ? Math.max(6.1, spreadDistFactor * 1.05) : 4.85) : (showTwo ? 3.9 : 3.3);
        const trackAz = THREE.MathUtils.lerp(-0.18, 0.34, p2);
        desiredPos.set(targetX * 0.65 + Math.sin(trackAz) * medDist * 0.45, isVert ? 1.66 : 1.54, targetZ + Math.cos(trackAz) * (medDist - p2 * 0.25));
        desiredLook.set(targetX * 0.6, isVert ? 1.44 : 1.32, targetZ);
      }
      applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
      enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
      return;
    } else {
      // Phase 3: Hero Close-Up / Dialogue Punch-in
      const p3 = Math.min(1.0, (progress - 0.68) / 0.32);
      const medDist = isVert ? (showTwo ? 6.1 : 4.5) : (showTwo ? 3.8 : 3.1);
      const closeDist = isVert ? (showTwo ? 4.75 : 3.85) : (showTwo ? 3.25 : 2.55);
      const curDist = THREE.MathUtils.lerp(medDist, closeDist, p3);
      const lookX = showTwo ? THREE.MathUtils.lerp(targetX, fx * 0.55 + targetX * 0.45, p3) : fx;
      const portraitAz = (fx >= targetX ? 0.24 : -0.24) * p3;
      desiredPos.set(lookX + Math.sin(portraitAz) * curDist * 0.45, THREE.MathUtils.lerp(isVert ? 1.68 : 1.54, faceY + (isVert ? 0.12 : 0.04), p3), fz + curDist);
      desiredLook.set(lookX, faceY - 0.02, fz);
      applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
      enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
      return;
    }
  }

  // 12. Explicit Movement Trajectory Framing (zoom_in, zoom_out, pan_left, pan_right, pan_tilt, static)
  if (choreoMov === "zoom_in") {
    const zoomAmt = isVert ? 0.85 : 1.45;
    const zoomFaceY = getRigFaceCenterY(heroRig, isVert);
    desiredPos.set(targetX * 0.65 + 0.35, THREE.MathUtils.lerp(isVert ? 1.58 : 1.52, zoomFaceY + 0.05, smoothEase), baseDist + 0.20 - smoothEase * zoomAmt);
    targetY = THREE.MathUtils.lerp(targetY, zoomFaceY - 0.02, smoothEase);
  } else if (choreoMov === "zoom_out") {
    const zoomAmt = isVert ? 0.95 : 1.65;
    desiredPos.set(targetX * 0.65 - 0.35, isVert ? 1.72 : 1.78, baseDist - 0.55 + smoothEase * zoomAmt);
  } else if (choreoMov === "pan_left") {
    const az = 0.48 - smoothEase * 0.96;
    desiredPos.set(targetX + Math.sin(az) * baseDist * 0.65, isVert ? 1.64 : 1.60, targetZ + Math.cos(az) * baseDist);
  } else if (choreoMov === "pan_right") {
    const az = -0.48 + smoothEase * 0.96;
    desiredPos.set(targetX + Math.sin(az) * baseDist * 0.65, isVert ? 1.64 : 1.60, targetZ + Math.cos(az) * baseDist);
  } else if (choreoMov === "pan_tilt") {
    const az = -0.35 + smoothEase * 0.7;
    const tiltY = THREE.MathUtils.lerp(1.15, 2.05, smoothEase);
    desiredPos.set(targetX + Math.sin(az) * baseDist * 0.55, tiltY, targetZ + baseDist * 0.92);
  } else if (choreoMov === "static") {
    desiredPos.set(targetX * 0.68 + 0.22, isVert ? 1.58 : 1.52, baseDist);
  } else {
    const swayX = isVert ? 0.18 : 0.48;
    desiredPos.set(Math.sin(t * 0.48) * swayX + targetX * 0.68, isVert ? 1.60 : 1.56, baseDist);
  }

  desiredLook.set(targetX, targetY, targetZ);
  applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
  enforceFrustumNDCSafeBounds(camera, duoRigs, isVert, cameraChoreography, t);
}

/**
 * Cinematic Multi-Character Camera Director.
 * Computes bounding-box framing across all active cast members,
 * speaker-aware focus, orbital/crane/OTS shot framing, and damped transitions.
 */
export function updateCameraMultiStage3D(
  camera: THREE.PerspectiveCamera,
  stageRoster: StageRoster3D,
  movement: string,
  progress: number,
  t: number,
  activeSpeakerId?: string | null,
  shotPreset: string = "auto",
  choreography?: CameraChoreography,
  isPortrait?: boolean
) {
  const isVert = isPortrait !== undefined ? isPortrait : camera.aspect < 1.0;
  const visibleRigs: CharacterRig3D[] = [];
  let speakerRig: CharacterRig3D | null = null;

  stageRoster.forEach((rig, id) => {
    if (rig.root.visible) {
      visibleRigs.push(rig);
      if (id === activeSpeakerId) speakerRig = rig;
    }
  });

  if (visibleRigs.length === 0) return;
  if (!speakerRig && visibleRigs.length > 0) speakerRig = visibleRigs[0];

  // If 1 or 2 characters, delegate to battle-tested updateCameraDuo3D
  if (visibleRigs.length <= 2) {
    const duoSpeaker: "hero" | "companion" | "none" =
      speakerRig === visibleRigs[1] ? "companion" : "hero";
    updateCameraDuo3D(
      camera,
      visibleRigs[0],
      visibleRigs[1] || null,
      movement,
      progress,
      t,
      visibleRigs.length > 1,
      shotPreset,
      duoSpeaker,
      choreography,
      isVert
    );
    return;
  }

  // Multi-character (3+ characters) ensemble multi-angle framing
  const smoothEase = progress * progress * (3 - 2 * progress);

  let minX = Infinity;
  let maxX = -Infinity;
  let sumY = 0;
  let sumZ = 0;

  for (const rig of visibleRigs) {
    const px = rig.root.position.x;
    const py = rig.root.position.y + 1.25;
    const pz = rig.root.position.z;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    sumY += py;
    sumZ += pz;
  }

  const spread = Math.max(1.2, maxX - minX);
  const midX = (minX + maxX) * 0.5;
  const midY = sumY / visibleRigs.length;
  const midZ = sumZ / visibleRigs.length;

  let targetFov = isVert ? 58 : 46;
  if (choreography?.focal_length_mm) {
    const opt = Math.round(2 * Math.atan(14 / choreography.focal_length_mm) * (180 / Math.PI));
    targetFov = THREE.MathUtils.clamp(isVert ? Math.min(85, opt + 8) : opt, 20, 88);
  } else if (choreography?.fov) {
    targetFov = THREE.MathUtils.clamp(choreography.fov, 20, 88);
  }

  const effShot =
    shotPreset && shotPreset !== "auto"
      ? shotPreset
      : choreography?.shot_type || "auto";
  const effMov = (choreography?.movement || movement || "zoom_in").toLowerCase();

  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3(midX, midY, midZ);

  const baseDist = isVert
    ? Math.max(7.4, spread * 2.35 + 2.5)
    : Math.max(5.2, spread * 0.95 + 1.2);

  if ((effShot === "closeup" || effShot === "close_up" || effShot === "extreme_close_up") && speakerRig) {
    const spkRig = speakerRig as CharacterRig3D;
    const spkX = spkRig.root.position.x;
    const spkZ = spkRig.root.position.z;
    const faceY = getRigFaceCenterY(spkRig, isVert);
    const closeDist = isVert ? 4.75 : 2.75;
    const az = spkX >= midX ? 0.25 : -0.25;
    desiredPos.set(spkX + Math.sin(az) * 0.65, faceY + (isVert ? 0.12 : 0.04), spkZ + closeDist - smoothEase * 0.25);
    desiredLook.set(spkX, faceY - 0.02, spkZ);
    applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
    enforceFrustumNDCSafeBounds(camera, visibleRigs, isVert, choreography, t);
    return;
  }

  let camX = midX;
  let camY = midY + (isVert ? 0.38 : 0.22);
  let camZ = midZ + baseDist;

  if (effShot === "wide" || effShot === "establishing_wide") {
    camZ += isVert ? 1.8 : 1.5;
    camY += 0.42;
  } else if (effShot === "high_angle") {
    camY += 1.95;
  } else if (effShot === "low_angle") {
    camY = 0.72;
  } else if (effShot === "medium" || effShot === "medium_tracking") {
    camZ -= isVert ? 0.4 : 0.5;
  }

  if (effMov === "orbit" || effShot === "orbit_hero") {
    const az = -0.65 + smoothEase * 1.3;
    const r = baseDist * 0.95;
    camX = midX + Math.sin(az) * r;
    camZ = midZ + Math.cos(az) * r;
  } else if (effMov === "crane_down") {
    camY = THREE.MathUtils.lerp(3.8, midY + 0.35, smoothEase);
    camX = midX + THREE.MathUtils.lerp(-1.2, 0.5, smoothEase);
  } else if (effMov === "zoom_in") {
    camZ -= smoothEase * (isVert ? 0.85 : 1.25);
  } else if (effMov === "zoom_out") {
    camZ += smoothEase * (isVert ? 0.95 : 1.45);
  } else if (effMov === "pan_left") {
    const pan = isVert ? 0.45 : 1.1;
    camX += pan - smoothEase * (pan * 2);
  } else if (effMov === "pan_right") {
    const pan = isVert ? 0.45 : 1.1;
    camX += -pan + smoothEase * (pan * 2);
  } else if (effMov === "push_in" || effMov === "dolly_follow") {
    const az = THREE.MathUtils.lerp(-0.28, 0.28, smoothEase);
    camZ -= smoothEase * (isVert ? 0.75 : 1.1);
    camX += Math.sin(az) * baseDist * 0.35;
  } else if (effMov !== "static") {
    camX += Math.sin(t * 0.45) * (isVert ? 0.14 : 0.38);
  }

  desiredPos.set(camX, camY, camZ);
  applyDampedCameraPose(camera, desiredPos, desiredLook, targetFov, progress, t);
  enforceFrustumNDCSafeBounds(camera, visibleRigs, isVert, choreography, t);
}
