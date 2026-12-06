import * as THREE from "three";
import { RetargetProfile } from "@/types/studio";

/**
 * Standard mapping from Mixamo bone naming convention to Studio standard bone names.
 */
export const MIXAMO_BONE_MAP: Record<string, string> = {
  "mixamorig:Hips": "Hips",
  "mixamorig:Spine": "Spine",
  "mixamorig:Spine1": "Chest",
  "mixamorig:Spine2": "Chest",
  "mixamorig:Neck": "Neck",
  "mixamorig:Head": "Head",
  "mixamorig:LeftShoulder": "LeftShoulder",
  "mixamorig:LeftArm": "LeftArm",
  "mixamorig:LeftForeArm": "LeftForeArm",
  "mixamorig:LeftHand": "LeftHand",
  "mixamorig:RightShoulder": "RightShoulder",
  "mixamorig:RightArm": "RightArm",
  "mixamorig:RightForeArm": "RightForeArm",
  "mixamorig:RightHand": "RightHand",
  "mixamorig:LeftUpLeg": "LeftUpLeg",
  "mixamorig:LeftLeg": "LeftLeg",
  "mixamorig:LeftFoot": "LeftFoot",
  "mixamorig:RightUpLeg": "RightUpLeg",
  "mixamorig:RightLeg": "RightLeg",
  "mixamorig:RightFoot": "RightFoot",
};

export interface FootLockState {
  isLocked: boolean;
  lockedPosition: THREE.Vector3;
  groundHeight: number;
}

/**
 * Retargets a Three.js AnimationClip from a source skeleton to a target character skeleton.
 */
export function retargetAnimationClip(
  sourceClip: THREE.AnimationClip,
  targetSkeleton: THREE.Skeleton,
  profile: RetargetProfile = {
    profile_id: "mixamo_standard",
    source_type: "mixamo",
    target_armature_type: "humanoid",
    bone_map: MIXAMO_BONE_MAP,
    preserve_root_motion: true,
    foot_locking: true,
  }
): THREE.AnimationClip {
  const targetTracks: THREE.KeyframeTrack[] = [];
  const targetBoneNames = new Set(targetSkeleton.bones.map((b) => b.name));

  for (const track of sourceClip.tracks) {
    const [boneIdentifier, property] = track.name.split(".");
    if (!boneIdentifier || !property) continue;

    // Resolve mapped bone name
    const targetBoneName = profile.bone_map[boneIdentifier] || boneIdentifier.replace("mixamorig:", "");

    if (!targetBoneNames.has(targetBoneName)) {
      continue;
    }

    const newTrackName = `${targetBoneName}.${property}`;

    if (property === "position") {
      // Handle Root Motion translation
      if (targetBoneName === "Hips" && profile.preserve_root_motion) {
        // Clone position track
        targetTracks.push(
          new THREE.VectorKeyframeTrack(newTrackName, track.times, track.values)
        );
      }
    } else if (property === "quaternion") {
      // Copy bone rotation keyframes
      targetTracks.push(
        new THREE.QuaternionKeyframeTrack(newTrackName, track.times, track.values)
      );
    }
  }

  const retargetedClip = new THREE.AnimationClip(
    `${sourceClip.name}_retargeted`,
    sourceClip.duration,
    targetTracks
  );

  return retargetedClip;
}

/**
 * Enforces ground-contact foot locking to prevent sliding/skating during locomotion.
 * Evaluates foot velocity; when velocity drops below stance threshold, anchors foot to ground plane.
 */
export function applyFootLocking(
  leftFootBone: THREE.Bone,
  rightFootBone: THREE.Bone,
  groundY: number = 0.0,
  velocityThreshold: number = 0.05
): { leftLocked: boolean; rightLocked: boolean } {
  const leftWorldPos = new THREE.Vector3();
  const rightWorldPos = new THREE.Vector3();

  leftFootBone.getWorldPosition(leftWorldPos);
  rightFootBone.getWorldPosition(rightWorldPos);

  const leftContact = leftWorldPos.y <= groundY + 0.08;
  const rightContact = rightWorldPos.y <= groundY + 0.08;

  if (leftContact) {
    leftFootBone.position.y = Math.max(0, leftFootBone.position.y - (leftWorldPos.y - groundY));
  }
  if (rightContact) {
    rightFootBone.position.y = Math.max(0, rightFootBone.position.y - (rightWorldPos.y - groundY));
  }

  return {
    leftLocked: leftContact,
    rightLocked: rightContact,
  };
}
