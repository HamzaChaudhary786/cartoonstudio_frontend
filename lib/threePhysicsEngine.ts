import * as THREE from "three";
import {
  RigidBodyConfig,
  JiggleChainConfig,
  PhysicsSimConfig,
  PhysicsBakeResult,
  BakedTrack,
  BakedKeyframe,
} from "@/types/studio";

/**
 * Anima 3D Physics & Rigid Body Engine
 * Module 23: Gravity, Prop Collisions, Verlet Secondary Motion, & Deterministic Baking
 */

export interface SimBody {
  config: RigidBodyConfig;
  position: THREE.Vector3;
  rotation: THREE.Quaternion;
  velocity: THREE.Vector3;
  angularVelocity: THREE.Vector3;
  invMass: number;
  isStatic: boolean;
  mesh?: THREE.Object3D;
}

export interface JiggleNode {
  position: THREE.Vector3;
  prevPosition: THREE.Vector3;
  acceleration: THREE.Vector3;
  lengthToParent: number;
}

export interface SimJiggleChain {
  config: JiggleChainConfig;
  anchor: THREE.Vector3;
  anchorRotation: THREE.Quaternion;
  nodes: JiggleNode[];
}

export class ThreePhysicsEngine {
  private gravity: THREE.Vector3;
  private fixedDelta: number;
  private subSteps: number;
  private groundY: number;
  private bodies: Map<string, SimBody> = new Map();
  private jiggleChains: Map<string, SimJiggleChain> = new Map();

  constructor(config?: Partial<PhysicsSimConfig>) {
    const grav = config?.gravity || [0, -9.81, 0];
    this.gravity = new THREE.Vector3(grav[0], grav[1], grav[2]);
    this.fixedDelta = config?.fixed_time_step || 1 / 60;
    this.subSteps = Math.max(1, config?.sub_steps || 2);
    this.groundY = config?.ground_y ?? 0.0;

    if (config?.props) {
      for (const p of config.props) {
        this.addBody(p);
      }
    }
    if (config?.jiggle_chains) {
      for (const j of config.jiggle_chains) {
        this.addJiggleChain(j);
      }
    }
  }

  public addBody(config: RigidBodyConfig, mesh?: THREE.Object3D): void {
    const isStatic = config.mass <= 0.0;
    const invMass = isStatic ? 0.0 : 1.0 / config.mass;
    const body: SimBody = {
      config,
      position: new THREE.Vector3(...config.position),
      rotation: new THREE.Quaternion(...config.rotation),
      velocity: new THREE.Vector3(...config.velocity),
      angularVelocity: new THREE.Vector3(...config.angular_velocity),
      invMass,
      isStatic,
      mesh,
    };
    this.bodies.set(config.id, body);
  }

  public removeBody(id: string): void {
    this.bodies.delete(id);
  }

  public getBody(id: string): SimBody | undefined {
    return this.bodies.get(id);
  }

  public addJiggleChain(config: JiggleChainConfig, anchorPos?: THREE.Vector3): void {
    const anchor = anchorPos ? anchorPos.clone() : new THREE.Vector3(0, 1.5, 0);
    const nodes: JiggleNode[] = [];
    let current = anchor.clone();

    // Direction vector down-backwards for natural hair/cape/tail hang
    const dir = new THREE.Vector3(0, -1, -0.2).normalize();

    for (let i = 0; i < config.node_count; i++) {
      current = current.clone().addScaledVector(dir, config.segment_length);
      nodes.push({
        position: current.clone(),
        prevPosition: current.clone(),
        acceleration: new THREE.Vector3(0, 0, 0),
        lengthToParent: config.segment_length,
      });
    }

    this.jiggleChains.set(config.id, {
      config,
      anchor,
      anchorRotation: new THREE.Quaternion(),
      nodes,
    });
  }

  public updateAnchor(chainId: string, pos: THREE.Vector3, rot?: THREE.Quaternion): void {
    const chain = this.jiggleChains.get(chainId);
    if (!chain) return;
    chain.anchor.copy(pos);
    if (rot) chain.anchorRotation.copy(rot);
  }

  public getJiggleChainNodes(chainId: string): JiggleNode[] | undefined {
    return this.jiggleChains.get(chainId)?.nodes;
  }

  /**
   * Advance simulation by dt seconds with sub-stepping for numerical stability
   */
  public step(dt: number, windVector?: THREE.Vector3): void {
    const subDt = dt / this.subSteps;
    for (let step = 0; step < this.subSteps; step++) {
      this.stepSub(subDt, windVector);
    }

    // Sync meshes if attached
    for (const body of this.bodies.values()) {
      if (body.mesh) {
        body.mesh.position.copy(body.position);
        body.mesh.quaternion.copy(body.rotation);
      }
    }
  }

  private stepSub(dt: number, windVector?: THREE.Vector3): void {
    // 1. Rigid Bodies: integrate gravity and linear/angular velocity
    for (const body of this.bodies.values()) {
      if (body.isStatic) continue;

      // Integrate velocity: v += g * dt
      body.velocity.addScaledVector(this.gravity, dt);

      // Simple damping
      body.velocity.multiplyScalar(0.998);
      body.angularVelocity.multiplyScalar(0.98);

      // Integrate position: x += v * dt
      body.position.addScaledVector(body.velocity, dt);

      // Integrate rotation: q += 0.5 * w * q * dt
      const w = body.angularVelocity;
      const omega = new THREE.Quaternion(w.x * dt * 0.5, w.y * dt * 0.5, w.z * dt * 0.5, 0);
      omega.multiply(body.rotation);
      body.rotation.x += omega.x;
      body.rotation.y += omega.y;
      body.rotation.z += omega.z;
      body.rotation.w += omega.w;
      body.rotation.normalize();

      // Ground plane collision resolution
      const halfHeight = body.config.dimensions[1] * 0.5;
      const bottomY = body.position.y - halfHeight;
      if (bottomY < this.groundY) {
        body.position.y = this.groundY + halfHeight;
        if (body.velocity.y < 0) {
          // Invert velocity with restitution
          body.velocity.y = -body.velocity.y * body.config.restitution;
          // Apply surface friction to horizontal motion
          const frictionFactor = Math.max(0, 1.0 - body.config.friction * dt * 10);
          body.velocity.x *= frictionFactor;
          body.velocity.z *= frictionFactor;
          body.angularVelocity.multiplyScalar(0.8);
        }
      }
    }

    // 2. Body-to-body collisions (Sphere-sphere and box AABB approximation)
    const bodyList = Array.from(this.bodies.values());
    for (let i = 0; i < bodyList.length; i++) {
      for (let j = i + 1; j < bodyList.length; j++) {
        this.resolvePairCollision(bodyList[i], bodyList[j]);
      }
    }

    // 3. Jiggle Chains (Verlet Integration + Distance Constraints)
    const wind = windVector || new THREE.Vector3(0, 0, 0);
    for (const chain of this.jiggleChains.values()) {
      const { config, anchor, nodes } = chain;
      const grav = this.gravity.clone().multiplyScalar(config.gravity_scale);

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        // Velocity from Verlet: v = (pos - prevPos) * damping
        const vel = node.position.clone().sub(node.prevPosition).multiplyScalar(config.damping);

        // Forces: gravity + wind
        const forces = grav.clone().addScaledVector(wind, config.wind_influence);
        node.prevPosition.copy(node.position);

        // Verlet step
        node.position.add(vel).addScaledVector(forces, dt * dt);
      }

      // Distance constraints relaxation (multiple iterations for stiffness)
      const iterations = 5;
      for (let it = 0; it < iterations; it++) {
        let prevPos = anchor;
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const delta = node.position.clone().sub(prevPos);
          const dist = delta.length();
          if (dist > 0.0001) {
            const diff = (dist - node.lengthToParent) / dist;
            // First node is anchored, only node moves
            if (i === 0) {
              node.position.sub(delta.multiplyScalar(diff * config.stiffness));
            } else {
              const prevNode = nodes[i - 1];
              const halfCorrection = delta.multiplyScalar(diff * 0.5 * config.stiffness);
              node.position.sub(halfCorrection);
              prevNode.position.add(halfCorrection);
            }
          }
          prevPos = node.position;
        }
      }
    }
  }

  private resolvePairCollision(a: SimBody, b: SimBody): void {
    if (a.isStatic && b.isStatic) return;

    // Use bounding spheres for fast robust collision response
    const rA = Math.max(...a.config.dimensions) * 0.5;
    const rB = Math.max(...b.config.dimensions) * 0.5;
    const minDistance = rA + rB;

    const delta = a.position.clone().sub(b.position);
    const distSq = delta.lengthSq();

    if (distSq < minDistance * minDistance && distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      const normal = delta.clone().divideScalar(dist);
      const penetration = minDistance - dist;

      // Position separation
      const totalInvMass = a.invMass + b.invMass;
      if (totalInvMass > 0) {
        if (!a.isStatic) a.position.addScaledVector(normal, penetration * (a.invMass / totalInvMass));
        if (!b.isStatic) b.position.addScaledVector(normal, -penetration * (b.invMass / totalInvMass));
      }

      // Relative velocity along normal
      const relVel = a.velocity.clone().sub(b.velocity);
      const velAlongNormal = relVel.dot(normal);

      if (velAlongNormal < 0) {
        const restitution = Math.min(a.config.restitution, b.config.restitution);
        const impulseMag = -(1 + restitution) * velAlongNormal / totalInvMass;
        const impulse = normal.clone().multiplyScalar(impulseMag);

        if (!a.isStatic) a.velocity.addScaledVector(impulse, a.invMass);
        if (!b.isStatic) b.velocity.addScaledVector(impulse, -b.invMass);
      }
    }
  }

  /**
   * Deterministic Offline Physics Baking
   * Simulates full duration and captures keyframe positions & rotations for playback.
   */
  public bakeSimulation(durationSeconds: number, fps: number = 30): PhysicsBakeResult {
    const totalFrames = Math.ceil(durationSeconds * fps);
    const dt = 1.0 / fps;

    // Initialize track collectors
    const bodyTracks: Map<string, BakedKeyframe[]> = new Map();
    for (const id of this.bodies.keys()) {
      bodyTracks.set(id, []);
    }
    const jiggleTracks: Map<string, BakedKeyframe[]> = new Map();
    for (const id of this.jiggleChains.keys()) {
      jiggleTracks.set(id, []);
    }

    for (let f = 0; f < totalFrames; f++) {
      const t = f * dt;

      // Capture bodies
      for (const [id, body] of this.bodies.entries()) {
        bodyTracks.get(id)!.push({
          time: Number(t.toFixed(4)),
          position: [
            Number(body.position.x.toFixed(4)),
            Number(body.position.y.toFixed(4)),
            Number(body.position.z.toFixed(4)),
          ],
          rotation: [
            Number(body.rotation.x.toFixed(4)),
            Number(body.rotation.y.toFixed(4)),
            Number(body.rotation.z.toFixed(4)),
            Number(body.rotation.w.toFixed(4)),
          ],
        });
      }

      // Capture jiggle tip
      for (const [id, chain] of this.jiggleChains.entries()) {
        const tipNode = chain.nodes[chain.nodes.length - 1];
        jiggleTracks.get(id)!.push({
          time: Number(t.toFixed(4)),
          position: [
            Number(tipNode.position.x.toFixed(4)),
            Number(tipNode.position.y.toFixed(4)),
            Number(tipNode.position.z.toFixed(4)),
          ],
          rotation: [0, 0, 0, 1],
        });
      }

      // Step simulation
      this.step(dt);
    }

    const tracks: BakedTrack[] = [];
    for (const [id, kfs] of bodyTracks.entries()) {
      tracks.push({ target_id: id, keyframes: kfs });
    }
    for (const [id, kfs] of jiggleTracks.entries()) {
      tracks.push({ target_id: `jiggle_${id}`, keyframes: kfs });
    }

    return {
      duration_seconds: durationSeconds,
      fps,
      total_frames: totalFrames,
      tracks,
    };
  }
}
