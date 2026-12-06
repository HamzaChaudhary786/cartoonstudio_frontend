import * as THREE from "three";
import { CharacterRig3D } from "./threeCartoonEngine";
import { FacialExpressionConfig } from "@/types/studio";

export type FacialEmotionType =
  | "neutral"
  | "happy"
  | "smiling"
  | "crying"
  | "laughing"
  | "angry"
  | "surprised";

export interface FacialPose {
  eyelidScaleY: number; // 0.0 = fully open, 1.0 = fully closed (blink)
  browOffsetY: number;
  browRotationZ: number; // inward / outward tilt
  mouthScaleY: number;   // mouth aperture
  mouthScaleX: number;   // mouth width
  mouthSmileCurve: number; // positive = smile, negative = frown
  irisScale: number;
}

export const EMOTION_PRESETS: Record<FacialEmotionType, FacialPose> = {
  neutral: {
    eyelidScaleY: 0.1,
    browOffsetY: 0.0,
    browRotationZ: 0.0,
    mouthScaleY: 0.1,
    mouthScaleX: 1.0,
    mouthSmileCurve: 0.0,
    irisScale: 1.0,
  },
  happy: {
    eyelidScaleY: 0.2,
    browOffsetY: 0.015,
    browRotationZ: -0.05,
    mouthScaleY: 0.35,
    mouthScaleX: 1.15,
    mouthSmileCurve: 0.8,
    irisScale: 1.05,
  },
  smiling: {
    eyelidScaleY: 0.25,
    browOffsetY: 0.02,
    browRotationZ: -0.08,
    mouthScaleY: 0.45,
    mouthScaleX: 1.25,
    mouthSmileCurve: 1.0,
    irisScale: 1.1,
  },
  crying: {
    eyelidScaleY: 0.7,
    browOffsetY: 0.03,
    browRotationZ: 0.22, // inner brows raised
    mouthScaleY: 0.2,
    mouthScaleX: 0.9,
    mouthSmileCurve: -0.9, // downturned frown
    irisScale: 0.95,
  },
  laughing: {
    eyelidScaleY: 0.65,
    browOffsetY: 0.025,
    browRotationZ: -0.1,
    mouthScaleY: 0.85,
    mouthScaleX: 1.3,
    mouthSmileCurve: 1.0,
    irisScale: 1.0,
  },
  angry: {
    eyelidScaleY: 0.35,
    browOffsetY: -0.02,
    browRotationZ: -0.28, // steep V furrow
    mouthScaleY: 0.15,
    mouthScaleX: 0.95,
    mouthSmileCurve: -0.6,
    irisScale: 0.9,
  },
  surprised: {
    eyelidScaleY: 0.0, // wide open
    browOffsetY: 0.045,
    browRotationZ: 0.05,
    mouthScaleY: 0.95,
    mouthScaleX: 0.85,
    mouthSmileCurve: 0.1,
    irisScale: 1.2,
  },
};

/**
 * Controller class managing dynamic facial expressions, emotion cross-fading,
 * procedural blinking, and emotion-aware phoneme lip-sync.
 */
export class FacialExpressionController {
  public currentPose: FacialPose;
  public targetPose: FacialPose;
  public transitionProgress: number = 1.0;
  public transitionDuration: number = 0.25;

  private blinkTimer: number = 0;
  private nextBlinkInterval: number = 3.5;
  private isBlinking: boolean = false;
  private blinkProgress: number = 0;

  constructor(initialEmotion: FacialEmotionType = "neutral") {
    this.currentPose = { ...EMOTION_PRESETS[initialEmotion] };
    this.targetPose = { ...EMOTION_PRESETS[initialEmotion] };
  }

  /**
   * Smoothly cross-fades toward a new emotional expression preset.
   */
  public setEmotion(emotion: FacialEmotionType, durationSeconds: number = 0.25): void {
    const preset = EMOTION_PRESETS[emotion] || EMOTION_PRESETS.neutral;
    this.targetPose = { ...preset };
    this.transitionDuration = Math.max(0.05, durationSeconds);
    this.transitionProgress = 0.0;
  }

  /**
   * Applies emotion-modulated viseme lip-sync data to mouth aperture.
   */
  public applyVisemeLipSync(
    visemeAperture: number,
    emotionIntensity: number = 1.0
  ): void {
    const tension = this.targetPose.mouthSmileCurve >= 0 ? 1.1 : 0.85;
    this.currentPose.mouthScaleY = Math.max(
      this.currentPose.mouthScaleY,
      visemeAperture * tension * emotionIntensity
    );
  }

  /**
   * Steps the controller forward in time and applies transformations to CharacterRig3D.
   */
  public update(deltaTime: number, rig: CharacterRig3D): void {
    // 1. Emotion Pose Interpolation
    if (this.transitionProgress < 1.0) {
      this.transitionProgress += deltaTime / this.transitionDuration;
      const t = Math.min(1.0, this.transitionProgress);
      // S-curve Hermite smoothstep
      const smooth = t * t * (3 - 2 * t);

      this.currentPose.eyelidScaleY = THREE.MathUtils.lerp(
        this.currentPose.eyelidScaleY,
        this.targetPose.eyelidScaleY,
        smooth
      );
      this.currentPose.browOffsetY = THREE.MathUtils.lerp(
        this.currentPose.browOffsetY,
        this.targetPose.browOffsetY,
        smooth
      );
      this.currentPose.browRotationZ = THREE.MathUtils.lerp(
        this.currentPose.browRotationZ,
        this.targetPose.browRotationZ,
        smooth
      );
      this.currentPose.mouthScaleY = THREE.MathUtils.lerp(
        this.currentPose.mouthScaleY,
        this.targetPose.mouthScaleY,
        smooth
      );
      this.currentPose.mouthScaleX = THREE.MathUtils.lerp(
        this.currentPose.mouthScaleX,
        this.targetPose.mouthScaleX,
        smooth
      );
      this.currentPose.mouthSmileCurve = THREE.MathUtils.lerp(
        this.currentPose.mouthSmileCurve,
        this.targetPose.mouthSmileCurve,
        smooth
      );
      this.currentPose.irisScale = THREE.MathUtils.lerp(
        this.currentPose.irisScale,
        this.targetPose.irisScale,
        smooth
      );
    }

    // 2. Procedural Eye Blinking Logic
    this.blinkTimer += deltaTime;
    let blinkEyelidOffset = 0;

    if (this.blinkTimer >= this.nextBlinkInterval && !this.isBlinking) {
      this.isBlinking = true;
      this.blinkProgress = 0;
      this.nextBlinkInterval = 2.5 + Math.random() * 2.5; // randomize 2.5-5.0s
    }

    if (this.isBlinking) {
      this.blinkProgress += deltaTime / 0.15; // 150ms full blink cycle
      if (this.blinkProgress <= 0.5) {
        blinkEyelidOffset = this.blinkProgress * 2.0;
      } else if (this.blinkProgress <= 1.0) {
        blinkEyelidOffset = (1.0 - this.blinkProgress) * 2.0;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 0;
      }
    }

    // 3. Apply to CharacterRig3D meshes
    const finalEyelid = Math.min(1.0, this.currentPose.eyelidScaleY + blinkEyelidOffset);

    if (rig.leftEyelid) rig.leftEyelid.scale.y = finalEyelid;
    if (rig.rightEyelid) rig.rightEyelid.scale.y = finalEyelid;

    if (rig.leftBrow) {
      rig.leftBrow.position.y += this.currentPose.browOffsetY;
      rig.leftBrow.rotation.z = this.currentPose.browRotationZ;
    }
    if (rig.rightBrow) {
      rig.rightBrow.position.y += this.currentPose.browOffsetY;
      rig.rightBrow.rotation.z = -this.currentPose.browRotationZ;
    }

    if (rig.leftIris) rig.leftIris.scale.setScalar(this.currentPose.irisScale);
    if (rig.rightIris) rig.rightIris.scale.setScalar(this.currentPose.irisScale);

    if (rig.mouthOpenGroup) {
      rig.mouthOpenGroup.scale.y = Math.max(0.01, this.currentPose.mouthScaleY);
      rig.mouthOpenGroup.scale.x = Math.max(0.1, this.currentPose.mouthScaleX);
    }

    if (rig.mouthSmileMesh) {
      rig.mouthSmileMesh.scale.x = this.currentPose.mouthScaleX;
      // Smile curve controls mesh visibility or curvature
      rig.mouthSmileMesh.visible = this.currentPose.mouthSmileCurve >= -0.2;
    }
  }
}
