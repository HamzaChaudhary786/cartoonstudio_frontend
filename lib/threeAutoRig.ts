import * as THREE from "three";
import { BoneNode, SkeletalHierarchy, ArmatureType, AutoRigResponse } from "@/types/studio";

/**
 * Standard Humanoid Rig Bone Template definitions.
 */
export const HUMANOID_BONE_TEMPLATE: BoneNode[] = [
  { name: "Hips", parent: null, head: [0, 0.95, 0], tail: [0, 1.05, 0] },
  { name: "Spine", parent: "Hips", head: [0, 1.05, 0], tail: [0, 1.25, 0] },
  { name: "Chest", parent: "Spine", head: [0, 1.25, 0], tail: [0, 1.45, 0] },
  { name: "Neck", parent: "Chest", head: [0, 1.45, 0], tail: [0, 1.55, 0], ik_constraint: "look_at" },
  { name: "Head", parent: "Neck", head: [0, 1.55, 0], tail: [0, 1.75, 0], ik_constraint: "look_at" },
  
  // Left Arm
  { name: "LeftShoulder", parent: "Chest", head: [0.1, 1.4, 0], tail: [0.2, 1.4, 0] },
  { name: "LeftArm", parent: "LeftShoulder", head: [0.2, 1.4, 0], tail: [0.45, 1.4, 0], ik_constraint: "two_bone_ik" },
  { name: "LeftForeArm", parent: "LeftArm", head: [0.45, 1.4, 0], tail: [0.7, 1.4, 0], ik_constraint: "two_bone_ik" },
  { name: "LeftHand", parent: "LeftForeArm", head: [0.7, 1.4, 0], tail: [0.8, 1.4, 0] },

  // Right Arm
  { name: "RightShoulder", parent: "Chest", head: [-0.1, 1.4, 0], tail: [-0.2, 1.4, 0] },
  { name: "RightArm", parent: "RightShoulder", head: [-0.2, 1.4, 0], tail: [-0.45, 1.4, 0], ik_constraint: "two_bone_ik" },
  { name: "RightForeArm", parent: "RightArm", head: [-0.45, 1.4, 0], tail: [-0.7, 1.4, 0], ik_constraint: "two_bone_ik" },
  { name: "RightHand", parent: "RightForeArm", head: [-0.7, 1.4, 0], tail: [-0.8, 1.4, 0] },

  // Left Leg
  { name: "LeftUpLeg", parent: "Hips", head: [0.12, 0.95, 0], tail: [0.12, 0.5, 0], ik_constraint: "two_bone_ik" },
  { name: "LeftLeg", parent: "LeftUpLeg", head: [0.12, 0.5, 0], tail: [0.12, 0.1, 0], ik_constraint: "two_bone_ik" },
  { name: "LeftFoot", parent: "LeftLeg", head: [0.12, 0.1, 0], tail: [0.12, 0.0, 0.15], ik_constraint: "foot_ground" },

  // Right Leg
  { name: "RightUpLeg", parent: "Hips", head: [-0.12, 0.95, 0], tail: [-0.12, 0.5, 0], ik_constraint: "two_bone_ik" },
  { name: "RightLeg", parent: "RightUpLeg", head: [-0.12, 0.5, 0], tail: [-0.12, 0.1, 0], ik_constraint: "two_bone_ik" },
  { name: "RightFoot", parent: "RightLeg", head: [-0.12, 0.1, 0], tail: [-0.12, 0.0, 0.15], ik_constraint: "foot_ground" }
];

/**
 * Standard Quadruped Rig Bone Template (Lion, Dog, Rabbit, etc.).
 */
export const QUADRUPED_BONE_TEMPLATE: BoneNode[] = [
  { name: "Hips", parent: null, head: [0, 0.6, -0.4], tail: [0, 0.65, -0.2] },
  { name: "Spine", parent: "Hips", head: [0, 0.65, -0.2], tail: [0, 0.68, 0.1] },
  { name: "Chest", parent: "Spine", head: [0, 0.68, 0.1], tail: [0, 0.72, 0.35] },
  { name: "Neck", parent: "Chest", head: [0, 0.72, 0.35], tail: [0, 0.9, 0.45], ik_constraint: "look_at" },
  { name: "Head", parent: "Neck", head: [0, 0.9, 0.45], tail: [0, 1.0, 0.6], ik_constraint: "look_at" },

  // Front Left Leg
  { name: "LeftShoulder", parent: "Chest", head: [0.18, 0.7, 0.3], tail: [0.18, 0.5, 0.28] },
  { name: "LeftArm", parent: "LeftShoulder", head: [0.18, 0.5, 0.28], tail: [0.18, 0.25, 0.25], ik_constraint: "two_bone_ik" },
  { name: "LeftForeArm", parent: "LeftArm", head: [0.18, 0.25, 0.25], tail: [0.18, 0.05, 0.25], ik_constraint: "two_bone_ik" },
  { name: "LeftHand", parent: "LeftForeArm", head: [0.18, 0.05, 0.25], tail: [0.18, 0.0, 0.32], ik_constraint: "foot_ground" },

  // Front Right Leg
  { name: "RightShoulder", parent: "Chest", head: [-0.18, 0.7, 0.3], tail: [-0.18, 0.5, 0.28] },
  { name: "RightArm", parent: "RightShoulder", head: [-0.18, 0.5, 0.28], tail: [-0.18, 0.25, 0.25], ik_constraint: "two_bone_ik" },
  { name: "RightForeArm", parent: "RightArm", head: [-0.18, 0.25, 0.25], tail: [-0.18, 0.05, 0.25], ik_constraint: "two_bone_ik" },
  { name: "RightHand", parent: "RightForeArm", head: [-0.18, 0.05, 0.25], tail: [-0.18, 0.0, 0.32], ik_constraint: "foot_ground" },

  // Back Left Leg
  { name: "LeftUpLeg", parent: "Hips", head: [0.16, 0.6, -0.4], tail: [0.16, 0.4, -0.42], ik_constraint: "two_bone_ik" },
  { name: "LeftLeg", parent: "LeftUpLeg", head: [0.16, 0.4, -0.42], tail: [0.16, 0.15, -0.38], ik_constraint: "two_bone_ik" },
  { name: "LeftFoot", parent: "LeftLeg", head: [0.16, 0.15, -0.38], tail: [0.16, 0.0, -0.32], ik_constraint: "foot_ground" },

  // Back Right Leg
  { name: "RightUpLeg", parent: "Hips", head: [-0.16, 0.6, -0.4], tail: [-0.16, 0.4, -0.42], ik_constraint: "two_bone_ik" },
  { name: "RightLeg", parent: "RightUpLeg", head: [-0.16, 0.4, -0.42], tail: [-0.16, 0.15, -0.38], ik_constraint: "two_bone_ik" },
  { name: "RightFoot", parent: "RightLeg", head: [-0.16, 0.15, -0.38], tail: [-0.16, 0.0, -0.32], ik_constraint: "foot_ground" },

  // Tail
  { name: "Tail_01", parent: "Hips", head: [0, 0.58, -0.45], tail: [0, 0.5, -0.65] },
  { name: "Tail_02", parent: "Tail_01", head: [0, 0.5, -0.65], tail: [0, 0.4, -0.85] }
];

/**
 * Validates skeletal hierarchy structure.
 * Returns array of warning messages if disconnected bones or invalid references are detected.
 */
export function validateBoneHierarchy(bones: BoneNode[]): string[] {
  const warnings: string[] = [];
  const boneMap = new Set<string>();

  for (const b of bones) {
    if (boneMap.has(b.name)) {
      warnings.push(`Duplicate bone identifier detected: "${b.name}"`);
    }
    boneMap.add(b.name);
  }

  for (const b of bones) {
    if (b.parent && !boneMap.has(b.parent)) {
      warnings.push(`Bone "${b.name}" references non-existent parent "${b.parent}"`);
    }
  }

  return warnings;
}

/**
 * Scales and adapts a template bone hierarchy to fit the 3D bounding box of a target mesh.
 */
export function adaptSkeletonToBoundingBox(
  templateBones: BoneNode[],
  bbox: THREE.Box3,
  armatureType: ArmatureType
): BoneNode[] {
  const size = new THREE.Vector3();
  bbox.getSize(size);
  const center = new THREE.Vector3();
  bbox.getCenter(center);

  // Template reference height is ~1.75m for humanoid, ~1.0m for quadruped
  const refHeight = armatureType === "quadruped" ? 1.0 : 1.75;
  const scaleY = size.y > 0 ? size.y / refHeight : 1.0;
  const scaleX = size.x > 0 ? size.x / (refHeight * 0.5) : 1.0;
  const scaleZ = size.z > 0 ? size.z / (refHeight * 0.5) : 1.0;

  return templateBones.map((bone) => {
    return {
      ...bone,
      head: [
        bone.head[0] * scaleX + center.x,
        bone.head[1] * scaleY + bbox.min.y,
        bone.head[2] * scaleZ + center.z,
      ],
      tail: [
        bone.tail[0] * scaleX + center.x,
        bone.tail[1] * scaleY + bbox.min.y,
        bone.tail[2] * scaleZ + center.z,
      ],
    };
  });
}

/**
 * Automatically creates Three.js Bones and builds a connected Three.js Skeleton.
 */
export function buildThreeSkeleton(bones: BoneNode[]): {
  skeleton: THREE.Skeleton;
  rootBone: THREE.Bone;
  boneMap: Map<string, THREE.Bone>;
} {
  const boneMap = new Map<string, THREE.Bone>();
  const threeBones: THREE.Bone[] = [];
  let rootBone: THREE.Bone | null = null;

  // First pass: create all bone instances
  for (const b of bones) {
    const bone = new THREE.Bone();
    bone.name = b.name;
    bone.position.set(b.head[0], b.head[1], b.head[2]);
    boneMap.set(b.name, bone);
    threeBones.push(bone);
  }

  // Second pass: link parent-child hierarchy
  for (const b of bones) {
    const bone = boneMap.get(b.name)!;
    if (b.parent && boneMap.has(b.parent)) {
      const parentBone = boneMap.get(b.parent)!;
      // Convert position to parent-relative local space
      const localPos = new THREE.Vector3(b.head[0], b.head[1], b.head[2]).sub(
        new THREE.Vector3(parentBone.position.x, parentBone.position.y, parentBone.position.z)
      );
      bone.position.copy(localPos);
      parentBone.add(bone);
    } else {
      if (!rootBone) rootBone = bone;
    }
  }

  if (!rootBone) {
    rootBone = threeBones[0] || new THREE.Bone();
  }

  const skeleton = new THREE.Skeleton(threeBones);
  return { skeleton, rootBone, boneMap };
}

/**
 * Computes smooth normalized skin weights for a mesh buffer based on bone proximities.
 */
export function computeSkinWeights(
  geometry: THREE.BufferGeometry,
  bones: BoneNode[]
): {
  skinIndices: THREE.Float32BufferAttribute;
  skinWeights: THREE.Float32BufferAttribute;
} {
  const posAttr = geometry.getAttribute("position");
  const vertexCount = posAttr.count;

  const skinIndices = new Float32Array(vertexCount * 4);
  const skinWeights = new Float32Array(vertexCount * 4);

  const vertexPos = new THREE.Vector3();

  for (let i = 0; i < vertexCount; i++) {
    vertexPos.fromBufferAttribute(posAttr, i);

    // Calculate distance to each bone segment
    const distances: { boneIndex: number; dist: number }[] = [];

    for (let bIdx = 0; bIdx < bones.length; bIdx++) {
      const b = bones[bIdx];
      const head = new THREE.Vector3(b.head[0], b.head[1], b.head[2]);
      const tail = new THREE.Vector3(b.tail[0], b.tail[1], b.tail[2]);

      // Distance from point to line segment
      const line = new THREE.Line3(head, tail);
      const closestPoint = new THREE.Vector3();
      line.closestPointToPoint(vertexPos, true, closestPoint);
      const dist = vertexPos.distanceTo(closestPoint);

      distances.push({ boneIndex: bIdx, dist });
    }

    // Sort by proximity
    distances.sort((a, b) => a.dist - b.dist);

    // Pick top 4 closest bones and compute inverse distance weights
    let totalWeight = 0;
    const weights: number[] = [];
    const indices: number[] = [];

    for (let k = 0; k < 4; k++) {
      const entry = distances[k];
      const d = Math.max(0.001, entry.dist);
      const w = 1.0 / (d * d); // Inverse-square weighting
      weights.push(w);
      indices.push(entry.boneIndex);
      totalWeight += w;
    }

    // Normalize weights
    for (let k = 0; k < 4; k++) {
      skinIndices[i * 4 + k] = indices[k];
      skinWeights[i * 4 + k] = totalWeight > 0 ? weights[k] / totalWeight : (k === 0 ? 1 : 0);
    }
  }

  return {
    skinIndices: new THREE.Float32BufferAttribute(skinIndices, 4),
    skinWeights: new THREE.Float32BufferAttribute(skinWeights, 4),
  };
}

/**
 * High-level auto-rigging engine for character models.
 */
export function autoRigCharacterModel(
  characterId: string,
  targetMesh: THREE.Mesh | THREE.SkinnedMesh,
  species: string = "human"
): AutoRigResponse {
  const isQuadruped = ["lion", "cat", "dog", "horse", "rabbit", "deer", "creature"].includes(
    species.toLowerCase()
  );
  const armatureType: ArmatureType = isQuadruped ? "quadruped" : "humanoid";
  const template = isQuadruped ? QUADRUPED_BONE_TEMPLATE : HUMANOID_BONE_TEMPLATE;

  targetMesh.geometry.computeBoundingBox();
  const bbox = targetMesh.geometry.boundingBox || new THREE.Box3();

  const adaptedBones = adaptSkeletonToBoundingBox(template, bbox, armatureType);
  const warnings = validateBoneHierarchy(adaptedBones);

  // If mesh is not already a SkinnedMesh, attach skin indices & weights
  const { skinIndices, skinWeights } = computeSkinWeights(targetMesh.geometry, adaptedBones);
  targetMesh.geometry.setAttribute("skinIndex", skinIndices);
  targetMesh.geometry.setAttribute("skinWeight", skinWeights);

  const { skeleton, rootBone } = buildThreeSkeleton(adaptedBones);
  targetMesh.add(rootBone);

  return {
    success: warnings.length === 0,
    character_id: characterId,
    armature_type: armatureType,
    skeleton: {
      armature_type: armatureType,
      root_bone: adaptedBones[0]?.name || "Hips",
      bones: adaptedBones,
      symmetry_axis: "X",
    },
    vertex_count: targetMesh.geometry.getAttribute("position")?.count || 0,
    bone_count: adaptedBones.length,
    has_skin_weights: true,
    warnings,
  };
}
