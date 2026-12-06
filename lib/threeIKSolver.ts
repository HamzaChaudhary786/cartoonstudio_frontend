import * as THREE from "three";
import { CharacterRig3D } from "./threeCartoonEngine";

export interface IKTargetPose {
  leftHand?: THREE.Vector3;
  rightHand?: THREE.Vector3;
  leftFoot?: THREE.Vector3;
  rightFoot?: THREE.Vector3;
  lookAt?: THREE.Vector3;
  groundY?: number;
}

/**
 * Analytical Two-Bone Inverse Kinematics solver.
 * Solves joint rotations for upper limb (shoulder/hip) and lower limb (elbow/knee)
 * toward an arbitrary 3D target coordinate using closed-form Law-of-Cosines.
 */
export function solveTwoBoneIK(
  rootJoint: THREE.Object3D,
  midJoint: THREE.Object3D,
  targetWorldPos: THREE.Vector3,
  poleVector?: THREE.Vector3,
  upperLength: number = 0.22,
  lowerLength: number = 0.20,
  isLeft: boolean = false,
  isLeg: boolean = false
): void {
  rootJoint.updateWorldMatrix(true, false);
  const parent = rootJoint.parent;
  if (!parent) return;

  // Convert target into parent local coordinate space
  const targetLocal = targetWorldPos.clone();
  parent.worldToLocal(targetLocal);

  const dir = targetLocal.clone().sub(rootJoint.position);
  const dist = dir.length();

  // Extension limits: clamp target distance to reachable range
  const maxReach = (upperLength + lowerLength) * 0.999;
  const minReach = Math.abs(upperLength - lowerLength) * 1.001;
  const clampedDist = Math.max(minReach, Math.min(dist, maxReach));

  // Law of Cosines: compute interior angles
  const cosMid =
    (upperLength * upperLength + lowerLength * lowerLength - clampedDist * clampedDist) /
    (2 * upperLength * lowerLength);
  const midAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosMid)));

  const cosRoot =
    (upperLength * upperLength + clampedDist * clampedDist - lowerLength * lowerLength) /
    (2 * upperLength * clampedDist);
  const rootOffsetAngle = Math.acos(Math.max(-1, Math.min(1, cosRoot)));

  // Spatial direction angles
  const yaw = Math.atan2(dir.x, -dir.z);
  const pitch = -Math.asin(Math.max(-1, Math.min(1, dir.y / Math.max(0.001, dist))));
  const sideSign = isLeft ? -1 : 1;

  if (isLeg) {
    // Leg kinematic orientation: knee flexes forward (+X pitch)
    rootJoint.rotation.set(pitch + rootOffsetAngle, yaw * 0.4, 0);
    midJoint.rotation.set(-midAngle, 0, 0);
  } else {
    // Arm kinematic orientation: elbow flexes backward (-X pitch) with lateral flare
    rootJoint.rotation.set(pitch - rootOffsetAngle, yaw * 0.5, sideSign * 0.15);
    midJoint.rotation.set(-midAngle, 0, 0);
  }

  // Pole vector alignment if specified
  if (poleVector) {
    const poleLocal = poleVector.clone();
    parent.worldToLocal(poleLocal);
    const poleDir = poleLocal.sub(rootJoint.position).normalize();
    const rollAngle = Math.atan2(poleDir.x, poleDir.y) * 0.25;
    rootJoint.rotation.z += rollAngle * sideSign;
  }
}

/**
 * Head and Neck Look-At IK Solver.
 * Orientates head pivot toward a 3D target coordinate while enforcing
 * anatomical angular boundaries (yaw +/- 80 deg, pitch +/- 45 deg).
 */
export function solveLookAtIK(
  headJoint: THREE.Object3D,
  targetWorldPos: THREE.Vector3,
  maxYawRad: number = Math.PI * 0.44, // ~79 degrees
  maxPitchRad: number = Math.PI * 0.25 // ~45 degrees
): void {
  headJoint.updateWorldMatrix(true, false);
  const parent = headJoint.parent;
  if (!parent) return;

  const targetLocal = targetWorldPos.clone();
  parent.worldToLocal(targetLocal);

  const dir = targetLocal.clone().sub(headJoint.position);
  const dist = dir.length();
  if (dist < 0.001) return;

  // Compute spherical coordinates in local space
  let yaw = Math.atan2(dir.x, dir.z);
  let pitch = -Math.asin(Math.max(-1, Math.min(1, dir.y / dist)));

  // Smooth biological clamping
  yaw = Math.max(-maxYawRad, Math.min(maxYawRad, yaw));
  pitch = Math.max(-maxPitchRad, Math.min(maxPitchRad, pitch));

  headJoint.rotation.set(pitch * 0.85, yaw * 0.9, 0);
}

/**
 * Foot Grounding Inverse Kinematics Solver.
 * Aligns character feet flush to the ground plane (Y = groundY), adjusting
 * hip and knee flexion to conform to terrain elevation without sliding.
 */
export function solveFootGroundingIK(
  leftLegPivot: THREE.Object3D,
  leftKneePivot: THREE.Object3D | undefined,
  rightLegPivot: THREE.Object3D,
  rightKneePivot: THREE.Object3D | undefined,
  rootPosition: THREE.Vector3,
  groundY: number = 0.0,
  thighLength: number = 0.24,
  shinLength: number = 0.22
): void {
  const totalLegLen = thighLength + shinLength;
  const desiredGroundDist = Math.max(0.05, rootPosition.y - groundY);

  if (desiredGroundDist < totalLegLen * 0.98) {
    // Need slight knee flexion to accommodate ground contact
    const cosKnee =
      (thighLength * thighLength + shinLength * shinLength - desiredGroundDist * desiredGroundDist) /
      (2 * thighLength * shinLength);
    const kneeAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosKnee)));

    const cosHip =
      (thighLength * thighLength + desiredGroundDist * desiredGroundDist - shinLength * shinLength) /
      (2 * thighLength * desiredGroundDist);
    const hipAngle = Math.acos(Math.max(-1, Math.min(1, cosHip)));

    if (leftKneePivot) leftKneePivot.rotation.x = -kneeAngle * 0.5;
    if (rightKneePivot) rightKneePivot.rotation.x = -kneeAngle * 0.5;
    leftLegPivot.rotation.x += hipAngle * 0.2;
    rightLegPivot.rotation.x += hipAngle * 0.2;
  }
}

/**
 * High-level orchestrator that evaluates and applies active IK targets on a CharacterRig3D.
 */
export function applyRigIK(rig: CharacterRig3D, ikPose?: IKTargetPose): void {
  if (!ikPose) return;

  // 1. Head Look-At
  if (ikPose.lookAt && rig.headGroup) {
    solveLookAtIK(rig.headGroup, ikPose.lookAt);
  }

  // 2. Right Arm IK
  if (ikPose.rightHand && rig.rightArmPivot) {
    const elbow = rig.rightElbowPivot || rig.rightArmPivot;
    solveTwoBoneIK(
      rig.rightArmPivot,
      elbow,
      ikPose.rightHand,
      undefined,
      0.22,
      0.20,
      false,
      false
    );
  }

  // 3. Left Arm IK
  if (ikPose.leftHand && rig.leftArmPivot) {
    const elbow = rig.leftElbowPivot || rig.leftArmPivot;
    solveTwoBoneIK(
      rig.leftArmPivot,
      elbow,
      ikPose.leftHand,
      undefined,
      0.22,
      0.20,
      true,
      false
    );
  }

  // 4. Right Leg IK
  if (ikPose.rightFoot && rig.rightLegPivot) {
    const knee = rig.rightKneePivot || rig.rightLegPivot;
    solveTwoBoneIK(
      rig.rightLegPivot,
      knee,
      ikPose.rightFoot,
      undefined,
      0.24,
      0.22,
      false,
      true
    );
  }

  // 5. Left Leg IK
  if (ikPose.leftFoot && rig.leftLegPivot) {
    const knee = rig.leftKneePivot || rig.leftLegPivot;
    solveTwoBoneIK(
      rig.leftLegPivot,
      knee,
      ikPose.leftFoot,
      undefined,
      0.24,
      0.22,
      true,
      true
    );
  }

  // 6. Foot Grounding
  if (ikPose.groundY !== undefined && rig.leftLegPivot && rig.rightLegPivot && rig.root) {
    solveFootGroundingIK(
      rig.leftLegPivot,
      rig.leftKneePivot,
      rig.rightLegPivot,
      rig.rightKneePivot,
      rig.root.position,
      ikPose.groundY
    );
  }
}
