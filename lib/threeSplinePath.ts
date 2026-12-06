import * as THREE from "three";

export interface SplineWaypoint {
  x: number;
  y: number;
  z: number;
}

export interface SplineSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  headingRad: number;
  bankRad: number;
}

export class SplineMotionPath {
  public curve: THREE.CatmullRomCurve3;
  public debugLine: THREE.Line | null = null;
  public waypoints: THREE.Vector3[];
  public handles: THREE.Mesh[] = [];
  public handlesGroup: THREE.Group = new THREE.Group();

  constructor(points: THREE.Vector3[] | [number, number, number][]) {
    if (points.length < 2) {
      // Minimum 2 points for a spline; if only 1 or 0, default to standard linear walk path
      this.waypoints = [
        new THREE.Vector3(-1.8, 0, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1.8, 0, 0)
      ];
    } else {
      this.waypoints = points.map((p) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2])));
    }

    this.curve = new THREE.CatmullRomCurve3(this.waypoints, false, "centripetal", 0.5);
  }

  /**
   * Samples 3D position, forward tangent vector, and rotational heading at normalized progress (0.0 to 1.0).
   */
  public sample(progress: number): SplineSample {
    const clampedProgress = THREE.MathUtils.clamp(progress, 0.0, 1.0);
    const position = this.curve.getPointAt(clampedProgress);
    const tangent = this.curve.getTangentAt(clampedProgress).normalize();

    // Calculate heading angle in radians around Y axis
    const headingRad = Math.atan2(tangent.x, tangent.z);

    // Natural banking tilt when negotiating curves
    const lookAheadProg = Math.min(1.0, clampedProgress + 0.05);
    const lookAheadTangent = this.curve.getTangentAt(lookAheadProg).normalize();
    const curvatureTurn = tangent.x * lookAheadTangent.z - tangent.z * lookAheadTangent.x;
    const bankRad = THREE.MathUtils.clamp(curvatureTurn * -0.45, -0.22, 0.22);

    return {
      position,
      tangent,
      headingRad,
      bankRad,
    };
  }

  /**
   * Generates or updates a luminous neon path line in the 3D scene for director pre-viz.
   */
  public createDebugVisualization(color: number = 0x06b6d4): THREE.Line {
    const points = this.curve.getPoints(60);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    if (!this.debugLine) {
      const material = new THREE.LineBasicMaterial({
        color,
        linewidth: 2,
        transparent: true,
        opacity: 0.85,
      });
      this.debugLine = new THREE.Line(geometry, material);
    } else {
      this.debugLine.geometry.dispose();
      this.debugLine.geometry = geometry;
    }
    return this.debugLine;
  }

  /**
   * Creates interactive 3D handle meshes for each waypoint on the curve.
   */
  public createInteractiveHandles(color: number = 0x38bdf8): THREE.Group {
    this.disposeHandles();
    this.handlesGroup = new THREE.Group();
    this.handlesGroup.name = "spline_handles_group";

    const handleGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const handleMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.2,
    });

    this.waypoints.forEach((pt, idx) => {
      const handle = new THREE.Mesh(handleGeo, handleMat.clone());
      handle.position.copy(pt);
      handle.name = `spline_waypoint_${idx}`;
      handle.userData = {
        isSplineHandle: true,
        waypointIndex: idx,
      };
      this.handles.push(handle);
      this.handlesGroup.add(handle);
    });

    return this.handlesGroup;
  }

  /**
   * Updates an individual waypoint position and refreshes the Catmull-Rom curve & debug line.
   */
  public updateWaypointPosition(index: number, newPos: THREE.Vector3 | [number, number, number]): void {
    if (index < 0 || index >= this.waypoints.length) return;
    const target = newPos instanceof THREE.Vector3 ? newPos : new THREE.Vector3(newPos[0], newPos[1], newPos[2]);
    this.waypoints[index].copy(target);

    // Update handle mesh
    if (this.handles[index]) {
      this.handles[index].position.copy(target);
    }

    // Recompute curve and line
    this.curve.points = this.waypoints;
    this.curve.updateArcLengths();
    if (this.debugLine) {
      this.createDebugVisualization();
    }
  }

  /**
   * Adds a new waypoint to the motion path.
   */
  public addWaypoint(pos?: THREE.Vector3 | [number, number, number]): number {
    let nextPoint: THREE.Vector3;
    if (pos) {
      nextPoint = pos instanceof THREE.Vector3 ? pos.clone() : new THREE.Vector3(pos[0], pos[1], pos[2]);
    } else {
      const last = this.waypoints[this.waypoints.length - 1];
      const prev = this.waypoints[this.waypoints.length - 2] || new THREE.Vector3(0, 0, 0);
      const delta = last.clone().sub(prev).normalize().multiplyScalar(0.8);
      nextPoint = last.clone().add(delta);
    }

    this.waypoints.push(nextPoint);
    this.curve = new THREE.CatmullRomCurve3(this.waypoints, false, "centripetal", 0.5);
    this.createInteractiveHandles();
    if (this.debugLine) {
      this.createDebugVisualization();
    }
    return this.waypoints.length - 1;
  }

  /**
   * Removes a waypoint by index, ensuring a minimum of 2 points remain.
   */
  public removeWaypoint(index: number): boolean {
    if (this.waypoints.length <= 2) return false;
    if (index < 0 || index >= this.waypoints.length) return false;

    this.waypoints.splice(index, 1);
    this.curve = new THREE.CatmullRomCurve3(this.waypoints, false, "centripetal", 0.5);
    this.createInteractiveHandles();
    if (this.debugLine) {
      this.createDebugVisualization();
    }
    return true;
  }

  /**
   * Disposes all handle geometries and materials cleanly.
   */
  public disposeHandles(): void {
    this.handles.forEach((h) => {
      h.geometry.dispose();
      if (Array.isArray(h.material)) {
        h.material.forEach((m) => m.dispose());
      } else {
        h.material.dispose();
      }
    });
    this.handles = [];
    while (this.handlesGroup.children.length > 0) {
      this.handlesGroup.remove(this.handlesGroup.children[0]);
    }
  }
}

/**
 * Creates standard theatrical motion path presets for quick director choreography.
 */
export function createPresetSplinePath(
  preset: "straight_cross" | "diagonal_approach" | "s_curve_patrol" | "arc_orbit" | "hero_advance",
  scale: number = 1.0
): SplineMotionPath {
  let pts: [number, number, number][] = [];

  switch (preset) {
    case "straight_cross":
      pts = [
        [-2.4 * scale, 0, -0.2],
        [-0.8 * scale, 0, 0.0],
        [0.8 * scale, 0, 0.0],
        [2.4 * scale, 0, -0.2],
      ];
      break;
    case "diagonal_approach":
      pts = [
        [-2.0 * scale, 0, -1.8],
        [-0.8 * scale, 0, -0.8],
        [0.4 * scale, 0, 0.2],
        [1.2 * scale, 0, 0.6],
      ];
      break;
    case "s_curve_patrol":
      pts = [
        [-2.2 * scale, 0, -0.8],
        [-1.0 * scale, 0, 0.6],
        [0.0 * scale, 0, -0.4],
        [1.0 * scale, 0, 0.6],
        [2.2 * scale, 0, -0.8],
      ];
      break;
    case "arc_orbit":
      pts = [
        [-1.8 * scale, 0, 0.8],
        [-1.2 * scale, 0, -0.6],
        [0.0 * scale, 0, -1.2],
        [1.2 * scale, 0, -0.6],
        [1.8 * scale, 0, 0.8],
      ];
      break;
    case "hero_advance":
    default:
      pts = [
        [0.0, 0, -2.5 * scale],
        [0.0, 0, -1.2 * scale],
        [0.0, 0, 0.0],
        [0.0, 0, 0.8 * scale],
      ];
      break;
  }

  return new SplineMotionPath(pts);
}
