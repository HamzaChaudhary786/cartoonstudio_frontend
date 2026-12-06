import * as THREE from "three";
import { AnimationClipMeta, AnimationCategory } from "@/types/studio";

/**
 * Built-in animation clips metadata for the centralized studio animation library.
 */
export const BUILTIN_ANIMATION_CATALOG: AnimationClipMeta[] = [
  // Locomotion
  {
    clip_id: "anim_walk_cycle_hero",
    name: "Heroic Walk Cycle",
    category: "locomotion",
    duration_seconds: 1.2,
    loop: true,
    species: "human",
    keyframe_count: 36,
    tracks: ["Hips.position", "LeftUpLeg.quaternion", "RightUpLeg.quaternion", "LeftArm.quaternion", "RightArm.quaternion"],
  },
  {
    clip_id: "anim_run_sprint_hero",
    name: "Athletic Sprint",
    category: "locomotion",
    duration_seconds: 0.8,
    loop: true,
    species: "human",
    keyframe_count: 24,
    tracks: ["Hips.position", "LeftUpLeg.quaternion", "RightUpLeg.quaternion", "LeftArm.quaternion", "RightArm.quaternion"],
  },
  {
    clip_id: "anim_sneak_stealth",
    name: "Stealth Prowl",
    category: "locomotion",
    duration_seconds: 2.0,
    loop: true,
    species: "human",
    keyframe_count: 48,
    tracks: ["Hips.position", "Spine.quaternion", "LeftUpLeg.quaternion", "RightUpLeg.quaternion"],
  },
  {
    clip_id: "anim_jump_leap",
    name: "Acrobatic Jump & Land",
    category: "locomotion",
    duration_seconds: 1.5,
    loop: false,
    species: "human",
    keyframe_count: 45,
    tracks: ["Hips.position", "LeftUpLeg.quaternion", "RightUpLeg.quaternion"],
  },
  {
    clip_id: "anim_quadruped_trot",
    name: "Animal Four-Legged Trot",
    category: "locomotion",
    duration_seconds: 1.0,
    loop: true,
    species: "lion",
    keyframe_count: 30,
    tracks: ["Hips.position", "LeftShoulder.quaternion", "RightShoulder.quaternion", "LeftUpLeg.quaternion", "RightUpLeg.quaternion"],
  },

  // Action
  {
    clip_id: "anim_wave_hello",
    name: "Enthusiastic Wave",
    category: "action",
    duration_seconds: 1.8,
    loop: true,
    species: "human",
    keyframe_count: 40,
    tracks: ["RightArm.quaternion", "RightForeArm.quaternion", "RightHand.quaternion", "Head.quaternion"],
  },
  {
    clip_id: "anim_climb_rope",
    name: "Vertical Ascent Climb",
    category: "action",
    duration_seconds: 2.4,
    loop: true,
    species: "human",
    keyframe_count: 60,
    tracks: ["Hips.position", "LeftArm.quaternion", "RightArm.quaternion", "LeftLeg.quaternion", "RightLeg.quaternion"],
  },
  {
    clip_id: "anim_open_chest",
    name: "Treasure Chest Opening",
    category: "action",
    duration_seconds: 2.2,
    loop: false,
    species: "human",
    keyframe_count: 50,
    tracks: ["Spine.quaternion", "LeftArm.quaternion", "RightArm.quaternion"],
  },

  // Acting
  {
    clip_id: "anim_balcony_gaze",
    name: "Reflective Balcony Gaze",
    category: "acting",
    duration_seconds: 3.5,
    loop: true,
    species: "human",
    keyframe_count: 70,
    tracks: ["Spine.quaternion", "Neck.quaternion", "Head.quaternion"],
  },
  {
    clip_id: "anim_thinking_scratch",
    name: "Puzzled Head Scratch",
    category: "acting",
    duration_seconds: 2.6,
    loop: false,
    species: "human",
    keyframe_count: 55,
    tracks: ["RightArm.quaternion", "RightHand.quaternion", "Head.quaternion"],
  },
  {
    clip_id: "anim_celebrate_victory",
    name: "Two-Arm Victory Cheer",
    category: "acting",
    duration_seconds: 2.0,
    loop: true,
    species: "human",
    keyframe_count: 45,
    tracks: ["LeftArm.quaternion", "RightArm.quaternion", "Hips.position", "Head.quaternion"],
  },

  // Dance
  {
    clip_id: "anim_whimsical_jig",
    name: "Whimsical Cartoon Jig",
    category: "dance",
    duration_seconds: 1.6,
    loop: true,
    species: "human",
    keyframe_count: 40,
    tracks: ["Hips.position", "LeftUpLeg.quaternion", "RightUpLeg.quaternion", "LeftArm.quaternion", "RightArm.quaternion"],
  },

  // Idle
  {
    clip_id: "anim_breathing_idle",
    name: "Subtle Breathing Idle",
    category: "idle",
    duration_seconds: 3.0,
    loop: true,
    species: "human",
    keyframe_count: 60,
    tracks: ["Chest.quaternion", "Hips.position", "Head.quaternion"],
  },
];

/**
 * Retimes an animation clip by scaling its keyframe time values by 1 / speedFactor.
 */
export function retimeClip(clip: THREE.AnimationClip, speedMultiplier: number): THREE.AnimationClip {
  const safeSpeed = Math.max(0.1, Math.min(5.0, speedMultiplier));
  const newTracks = clip.tracks.map((track) => {
    const cloned = track.clone();
    for (let i = 0; i < cloned.times.length; i++) {
      cloned.times[i] /= safeSpeed;
    }
    return cloned;
  });

  return new THREE.AnimationClip(
    `${clip.name}_speed_${safeSpeed.toFixed(2)}x`,
    clip.duration / safeSpeed,
    newTracks
  );
}

/**
 * Linearly blends two keyframe tracks into a single interpolated track.
 */
export function blendAnimationTracks(
  clipA: THREE.AnimationClip,
  clipB: THREE.AnimationClip,
  blendRatio: number // 0.0 = 100% clipA, 1.0 = 100% clipB
): THREE.AnimationClip {
  const ratio = Math.max(0, Math.min(1, blendRatio));
  const duration = THREE.MathUtils.lerp(clipA.duration, clipB.duration, ratio);

  // Map tracks from clipB by name
  const tracksB = new Map<string, THREE.KeyframeTrack>();
  for (const t of clipB.tracks) {
    tracksB.set(t.name, t);
  }

  const blendedTracks: THREE.KeyframeTrack[] = [];

  for (const trackA of clipA.tracks) {
    const trackB = tracksB.get(trackA.name);
    if (!trackB || trackA.times.length !== trackB.times.length || trackA.values.length !== trackB.values.length) {
      // If incompatible track counts, retain weighted trackA or trackB
      blendedTracks.push(ratio > 0.5 && trackB ? trackB.clone() : trackA.clone());
      continue;
    }

    const blendedValues = new Float32Array(trackA.values.length);
    for (let v = 0; v < trackA.values.length; v++) {
      blendedValues[v] = THREE.MathUtils.lerp(trackA.values[v], trackB.values[v], ratio);
    }

    const blendedTimes = new Float32Array(trackA.times.length);
    for (let t = 0; t < trackA.times.length; t++) {
      blendedTimes[t] = THREE.MathUtils.lerp(trackA.times[t], trackB.times[t], ratio);
    }

    if (trackA instanceof THREE.QuaternionKeyframeTrack) {
      blendedTracks.push(new THREE.QuaternionKeyframeTrack(trackA.name, blendedTimes, blendedValues));
    } else {
      blendedTracks.push(new THREE.VectorKeyframeTrack(trackA.name, blendedTimes, blendedValues));
    }
  }

  return new THREE.AnimationClip(`${clipA.name}_blended_${clipB.name}`, duration, blendedTracks);
}
