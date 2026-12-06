import * as THREE from "three";

export type LocomotionState =
  | "idle"
  | "walk"
  | "run"
  | "jump"
  | "land"
  | "crouch"
  | "wave"
  | "celebrate";

export interface StateBlendWeight {
  currentState: LocomotionState;
  targetState: LocomotionState;
  blendWeight: number; // 0.0 = 100% current, 1.0 = 100% target
}

export class AnimationStateMachine {
  public currentState: LocomotionState = "idle";
  public targetState: LocomotionState = "idle";
  public transitionDuration: number = 0.25; // seconds
  public transitionTimeElapsed: number = 0.25;
  public isTransitioning: boolean = false;

  constructor(initialState: LocomotionState = "idle", transitionDuration: number = 0.25) {
    this.currentState = initialState;
    this.targetState = initialState;
    this.transitionDuration = transitionDuration;
    this.transitionTimeElapsed = transitionDuration;
  }

  /**
   * Requests a transition to a new locomotion state with smooth cubic Hermite cross-fade.
   */
  public transitionTo(newState: LocomotionState, durationSeconds: number = 0.25): void {
    if (newState === this.currentState && !this.isTransitioning) return;
    if (newState === this.targetState && this.isTransitioning) return;

    this.targetState = newState;
    this.transitionDuration = Math.max(0.05, durationSeconds);
    this.transitionTimeElapsed = 0.0;
    this.isTransitioning = true;
  }

  /**
   * Steps the state machine forward in time by deltaTime and returns blended weights.
   */
  public update(deltaTime: number): StateBlendWeight {
    if (this.isTransitioning) {
      this.transitionTimeElapsed += deltaTime;
      const rawProgress = Math.min(1.0, this.transitionTimeElapsed / this.transitionDuration);
      
      // Smooth S-curve (cubic Hermite) blend ease
      const smoothBlend = rawProgress * rawProgress * (3 - 2 * rawProgress);

      if (rawProgress >= 1.0) {
        this.currentState = this.targetState;
        this.isTransitioning = false;
        return {
          currentState: this.currentState,
          targetState: this.currentState,
          blendWeight: 1.0,
        };
      }

      return {
        currentState: this.currentState,
        targetState: this.targetState,
        blendWeight: smoothBlend,
      };
    }

    return {
      currentState: this.currentState,
      targetState: this.currentState,
      blendWeight: 1.0,
    };
  }

  /**
   * Helper to interpolate two limb rotation/position values using current blend weights.
   */
  public static blendValue(valA: number, valB: number, blendWeight: number): number {
    return THREE.MathUtils.lerp(valA, valB, blendWeight);
  }
}
