import * as THREE from "three";
import { sculptMat, sculptTube, createPixarIrisTexture } from "./threeCharacterSculpt";

export interface AnimalRigResult {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  defaultHeadY: number;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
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
}

// Common eye builder helper (Pixar radial iris, clearcoat cornea gloss, & articulated brow)
function makeAnimalEyes(
  headGroup: THREE.Group,
  y: number,
  z: number,
  eyeHex: string,
  spacing = 0.14,
  radius = 0.055,
  isBulging = false
) {
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.18, metalness: 0.0 });
  const irisTex = createPixarIrisTexture(eyeHex || "#1E3A8A", false);
  const irisDiscMat = irisTex
    ? new THREE.MeshBasicMaterial({ map: irisTex })
    : sculptMat(eyeHex || "#1E3A8A", 0.25, 0.02);
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: "#FFFFFF",
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const lidMat = sculptMat("#F8FAFC", 0.55, 0.0);
  const browMat = sculptMat("#1E293B", 0.45, 0.02);

  let leftLid!: THREE.Mesh;
  let rightLid!: THREE.Mesh;
  let leftBrow!: THREE.Mesh;
  let rightBrow!: THREE.Mesh;
  let leftIris!: THREE.Mesh;
  let rightIris!: THREE.Mesh;

  for (const sx of [-1, 1]) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(sx * spacing, y, z);

    if (isBulging) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.25, 14, 12), whiteMat);
      eyeSocket.add(bulb);
    }

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 14), whiteMat);
    eyeball.scale.set(1.0, 1.0, 0.65);

    const irisDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.62, 24), irisDiscMat);
    irisDisc.position.set(0, 0, radius * 0.655);
    irisDisc.userData = { baseX: 0 };

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.02, 16, 12), corneaMat);
    cornea.scale.set(1.0, 1.0, 0.68);
    eyeSocket.userData.pixarCorneaAdded = true;

    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), lidMat);
    eyelid.scale.set(1.0, 1.0, 0.68);
    eyelid.position.set(0, 0, radius * 0.06);
    eyelid.rotation.x = -Math.PI * 0.56;

    const brow = sculptTube(
      [
        new THREE.Vector3(-radius * 0.72, radius * 1.25, radius * 0.35),
        new THREE.Vector3(0, radius * 1.44, radius * 0.48),
        new THREE.Vector3(radius * 0.72, radius * 1.25, radius * 0.35),
      ],
      Math.max(0.008, radius * 0.14),
      browMat,
      10
    );

    eyeSocket.add(eyeball, irisDisc, cornea, eyelid, brow);
    headGroup.add(eyeSocket);

    if (sx < 0) {
      leftLid = eyelid;
      leftBrow = brow;
      leftIris = irisDisc;
    } else {
      rightLid = eyelid;
      rightBrow = brow;
      rightIris = irisDisc;
    }
  }

  headGroup.userData.pixarFaceRefs = { leftBrow, rightBrow, leftIris, rightIris };
  return { leftLid, rightLid, leftBrow, rightBrow, leftIris, rightIris };
}

// Common animated mouth builder helper
function makeAnimalMouth(
  headGroup: THREE.Group,
  y: number,
  z: number,
  width = 0.12,
  depth = 0.08,
  innerHex = "#881337",
  lipHex = "#1E293B"
) {
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, y, z);
  const openMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(width, width * 0.75, depth, 14),
    new THREE.MeshStandardMaterial({ color: innerHex, roughness: 0.65, metalness: 0.0 })
  );
  openMesh.rotation.x = Math.PI * 0.5;
  openMesh.scale.set(1.0, 0.25, 1.0);

  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(width * 0.48, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#FB7185", roughness: 0.38, metalness: 0.0 })
  );
  tongue.scale.set(1.15, 0.42, 0.85);
  tongue.position.set(0, -width * 0.28, depth * 0.16);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.82, width * 0.24, depth * 0.22),
    new THREE.MeshStandardMaterial({ color: "#FFFBEB", roughness: 0.2, metalness: 0.02 })
  );
  teeth.position.set(0, width * 0.28, depth * 0.20);

  mouthOpenGroup.add(openMesh, tongue, teeth);
  mouthOpenGroup.userData.hasPixarMouthDetail = true;
  mouthOpenGroup.visible = false;

  const mouthSmileMesh = new THREE.Mesh(new THREE.TorusGeometry(width * 0.9, 0.016, 6, 14, Math.PI * 0.65), sculptMat(lipHex, 0.40, 0.0));
  mouthSmileMesh.position.set(0, y, z + 0.02);
  mouthSmileMesh.rotation.z = Math.PI * 1.18;
  headGroup.add(mouthOpenGroup, mouthSmileMesh);

  return { mouthOpenGroup, mouthSmileMesh };
}

// 3D Anatomical Dual Whisker Pads & Nose Leather Pad
function makeMuzzleWhiskerPads(
  headGroup: THREE.Group,
  y: number,
  z: number,
  width: number,
  padMat: THREE.Material,
  noseMat: THREE.Material,
  whiskerDots = true
) {
  const muzzleGroup = new THREE.Group();
  muzzleGroup.position.set(0, y, z);

  const dotMat = sculptMat("#0F172A", 0.6, 0.0);
  for (const sx of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(width, 14, 12), padMat);
    pad.scale.set(1.08, 0.85, 1.25);
    pad.position.set(sx * (width * 0.82), 0, 0);

    if (whiskerDots) {
      for (let d = 0; d < 3; d++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(width * 0.09, 6, 6), dotMat);
        dot.position.set(sx * (width * 0.30 + d * width * 0.22), (d % 2 === 0 ? width * 0.15 : -width * 0.15), width * 1.15);
        pad.add(dot);
      }
    }
    muzzleGroup.add(pad);
  }

  // Nose leather with nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(width * 0.62, 12, 10), noseMat);
  nose.scale.set(1.3, 0.8, 0.85);
  nose.position.set(0, width * 0.72, width * 0.95);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(width * 0.14, 6, 6), sculptMat("#020617", 0.3, 0.0));
    nostril.position.set(sx * width * 0.26, -width * 0.12, width * 0.55);
    nose.add(nostril);
  }
  muzzleGroup.add(nose);
  headGroup.add(muzzleGroup);
  return muzzleGroup;
}

// 3D Flared Cheek Tufts / Ruffs
function makeCheekTufts(
  headGroup: THREE.Group,
  y: number,
  z: number,
  spacing: number,
  length: number,
  baseMat: THREE.Material,
  tipMat?: THREE.Material
) {
  for (const sx of [-1, 1]) {
    const tuft1 = new THREE.Mesh(new THREE.ConeGeometry(length * 0.45, length, 6), baseMat);
    tuft1.rotation.z = sx * -1.35;
    tuft1.rotation.y = sx * 0.2;
    tuft1.position.set(sx * spacing, y, z);

    const tuft2 = new THREE.Mesh(new THREE.ConeGeometry(length * 0.35, length * 0.8, 5), tipMat || baseMat);
    tuft2.rotation.z = sx * -1.48;
    tuft2.position.set(sx * (spacing - 0.01), y - length * 0.32, z + 0.02);

    headGroup.add(tuft1, tuft2);
  }
}

// 3D Avian Beak with Upper & Lower Mandibles
function makeAvianBeak(
  headGroup: THREE.Group,
  y: number,
  z: number,
  length: number,
  width: number,
  beakMat: THREE.Material,
  hooked = false
) {
  const beakGroup = new THREE.Group();
  beakGroup.position.set(0, y, z);

  const upper = new THREE.Mesh(
    hooked ? new THREE.ConeGeometry(width, length * 1.15, 12) : new THREE.ConeGeometry(width, length, 12),
    beakMat
  );
  upper.rotation.x = Math.PI * 0.5 + (hooked ? 0.35 : 0.0);
  upper.scale.set(1.0, 1.0, 0.65);
  upper.position.set(0, 0, length * 0.45);

  const lower = new THREE.Mesh(new THREE.ConeGeometry(width * 0.75, length * 0.8, 10), beakMat);
  lower.rotation.x = Math.PI * 0.5;
  lower.scale.set(0.9, 1.0, 0.5);
  lower.position.set(0, -width * 0.35, length * 0.35);

  beakGroup.add(upper, lower);
  headGroup.add(beakGroup);
  return beakGroup;
}


// -------------------------------------------------------------
// 1. BABY ELEPHANT (Trunk, giant flap ears, stout legs)
// -------------------------------------------------------------
export function buildElephantRigData(opts: { skinColor?: string; earColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#94A3B8";
  const earInner = opts.earColor || "#FBCFE8";
  const scale = opts.scale || 1.15;
  const mat = sculptMat(skin, 0.60, 0.02);
  const earMat = sculptMat(earInner, 0.70, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Chubby elephant body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), mat);
  torso.scale.set(1.0, 1.1, 1.15);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), mat);
  skull.position.set(0, 0.06, 0);
  headGroup.add(skull);

  // Twin Biparietal Forehead Domes (distinctive elephant skull lobes)
  for (const sx of [-1, 1]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), mat);
    dome.position.set(sx * 0.09, 0.22, 0.04);
    headGroup.add(dome);
  }

  // Forehead wrinkle ridges
  for (let w = 0; w < 2; w++) {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.09 + w * 0.03, 0.007, 6, 12, Math.PI * 0.6), sculptMat("#64748B", 0.6, 0));
    ridge.rotation.z = Math.PI * 0.2;
    ridge.rotation.x = 0.25;
    ridge.position.set(0, 0.10 + w * 0.04, 0.24 - w * 0.02);
    headGroup.add(ridge);
  }

  // Multi-segment Curved Trunk with wrinkle ribs and flared nostrils
  const trunkPts = [
    new THREE.Vector3(0, 0.04, 0.22),
    new THREE.Vector3(0, -0.09, 0.32),
    new THREE.Vector3(0, -0.22, 0.35),
    new THREE.Vector3(0, -0.30, 0.44),
    new THREE.Vector3(0, -0.27, 0.54),
  ];
  const trunk = sculptTube(trunkPts, 0.065, mat, 14);
  headGroup.add(trunk);

  // Trunk wrinkle rings
  for (let r = 0; r < 4; r++) {
    const t = r / 3;
    const ringY = -0.05 - t * 0.20;
    const ringZ = 0.28 + t * 0.16;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058 - t * 0.012, 0.006, 6, 14), sculptMat("#64748B", 0.6, 0));
    ring.rotation.x = Math.PI * 0.35;
    ring.position.set(0, ringY, ringZ);
    headGroup.add(ring);
  }

  // Trunk nostril openings at tip
  const nostrilMat = sculptMat("#0F172A", 0.4, 0);
  for (const sx of [-1, 1]) {
    const trunkNostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), nostrilMat);
    trunkNostril.position.set(sx * 0.018, -0.26, 0.55);
    headGroup.add(trunkNostril);
  }

  // Giant scalloped fan ears with sculpted cartilage pocket
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.32, 0.08, -0.04);
    earGroup.rotation.y = sx * 0.45;
    earGroup.rotation.z = sx * 0.22;

    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 0.02, 18), mat);
    outer.scale.set(1.0, 0.2, 1.15);
    earGroup.add(outer);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.025, 14), earMat);
    inner.scale.set(0.95, 0.2, 1.1);
    inner.position.set(0, 0, 0.006);
    earGroup.add(inner);

    // Subtle ear cartilage folds
    for (let f = 0; f < 3; f++) {
      const fold = new THREE.Mesh(new THREE.TorusGeometry(0.07 + f * 0.03, 0.005, 4, 10, Math.PI * 0.5), sculptMat("#F472B6", 0.5, 0));
      fold.rotation.z = (f - 1) * 0.3;
      fold.position.set(0, 0, 0.014);
      earGroup.add(fold);
    }
    headGroup.add(earGroup);
  }

  // Curved baby ivory tusks
  const tuskMat = sculptMat("#FFFBEB", 0.25, 0.08);
  for (const sx of [-1, 1]) {
    const tuskCurve = [
      new THREE.Vector3(sx * 0.08, -0.07, 0.24),
      new THREE.Vector3(sx * 0.11, -0.16, 0.30),
      new THREE.Vector3(sx * 0.12, -0.15, 0.38),
    ];
    const tusk = sculptTube(tuskCurve, 0.022, tuskMat, 8);
    headGroup.add(tusk);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.12, 0.22, opts.eyeColor || "#38BDF8", 0.14, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.18, 0.20, 0.10, 0.06);

  // Stout Legs
  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.34, 12), mat);
    legMesh.position.set(0, -0.17, 0);
    p.add(legMesh);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.18, 0.44, 0.12);
  const rightArmPivot = makeLeg(0.18, 0.44, 0.12);
  const leftLegPivot = makeLeg(-0.18, 0.36, -0.14);
  const rightLegPivot = makeLeg(0.18, 0.36, -0.14);

  // Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.46, -0.36);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 8), mat);
  tailMesh.position.set(0, -0.10, -0.05);
  tailGroup.add(tailMesh);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.88, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 2. SMART FOX (Pointed orange snout, white chest, bushy tail)
// -------------------------------------------------------------
export function buildFoxRigData(opts: { furColor?: string; whiteColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const fur = opts.furColor || "#EA580C";
  const white = opts.whiteColor || "#FFFFFF";
  const scale = opts.scale || 1.05;
  const furMat = sculptMat(fur, 0.55, 0.02);
  const whiteMat = sculptMat(white, 0.60, 0.0);
  const blackMat = sculptMat("#0F172A", 0.40, 0.05);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), furMat);
  torso.scale.set(0.92, 1.15, 1.0);
  torso.position.set(0, 0.48, 0);
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), whiteMat);
  bib.scale.set(0.8, 1.0, 0.65);
  bib.position.set(0, 0.48, 0.14);
  bodyGroup.add(torso, bib);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), furMat);
  skull.scale.set(1.05, 0.95, 1.0);
  skull.position.set(0, 0.05, 0);
  headGroup.add(skull);

  // Flared white fox cheek tufts
  makeCheekTufts(headGroup, -0.01, 0.08, 0.23, 0.17, furMat, whiteMat);

  // Dual-tone Fox Snout: orange nasal bridge + white under-jaw
  const snoutBridge = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 12), furMat);
  snoutBridge.rotation.x = Math.PI * 0.48;
  snoutBridge.position.set(0, 0.02, 0.22);

  const whiteJaw = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 10), whiteMat);
  whiteJaw.rotation.x = Math.PI * 0.52;
  whiteJaw.position.set(0, -0.04, 0.19);

  // Black button fox nose with nostrils
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), blackMat);
  noseTip.scale.set(1.2, 0.85, 0.9);
  noseTip.position.set(0, 0.025, 0.32);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), sculptMat("#020617", 0.3, 0));
    nostril.position.set(sx * 0.014, -0.008, 0.03);
    noseTip.add(nostril);
  }
  headGroup.add(snoutBridge, whiteJaw, noseTip);

  // Large Triangular Fox Ears with black tips & white inner fur
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 10), furMat);
    ear.rotation.z = sx * -0.25;
    ear.rotation.y = sx * 0.15;
    ear.position.set(sx * 0.18, 0.24, -0.02);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), whiteMat);
    inner.position.set(0, 0, 0.015);
    // Black ear tip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 8), blackMat);
    tip.position.set(0, 0.08, 0);
    ear.add(inner, tip);
    headGroup.add(ear);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.18, opts.eyeColor || "#10B981", 0.12, 0.048);

  // Feline/Fox Eyeliner Wings
  for (const sx of [-1, 1]) {
    const liner = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.007, 4, 10, Math.PI * 0.7), blackMat);
    liner.position.set(sx * 0.12, 0.10, 0.22);
    liner.rotation.z = sx > 0 ? 0.35 : Math.PI - 0.35;
    headGroup.add(liner);
  }

  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.22, 0.08, 0.04);

  // Limbs
  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 8), furMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.16, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.16, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.15, 0.32, -0.06);
  const rightLegPivot = makeLimb(0.15, 0.32, -0.06);

  // Bushy White-Tipped Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.24);
  const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 14), furMat);
  tailMain.rotation.x = -Math.PI * 0.42;
  tailMain.position.set(0, 0.14, -0.18);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.18, 12), whiteMat);
  tailTip.position.set(0, 0.22, 0);
  tailMain.add(tailTip);
  tailGroup.add(tailMain);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 3. LITTLE PANDA (Black patches, round black ears, cuddly)
// -------------------------------------------------------------
export function buildPandaRigData(opts: { eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const whiteMat = sculptMat("#FFFFFF", 0.55, 0.0);
  const blackMat = sculptMat("#0F172A", 0.50, 0.02);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), whiteMat);
  torso.scale.set(1.0, 1.1, 1.05);
  torso.position.set(0, 0.50, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), whiteMat);
  skull.position.set(0, 0.06, 0);
  headGroup.add(skull);

  // Wide Fluffy Panda Cheek Jowls
  makeCheekTufts(headGroup, 0.0, 0.08, 0.24, 0.07, whiteMat);

  // Iconic Angled Teardrop Panda Eye Patches
  for (const sx of [-1, 1]) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), blackMat);
    patch.scale.set(1.05, 1.25, 0.35);
    patch.rotation.z = sx * -0.42;
    patch.position.set(sx * 0.125, 0.09, 0.19);
    headGroup.add(patch);

    // Large Circular Fluffy Black Ears with inner trim
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.22, 0.26, -0.02);
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), blackMat);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sculptMat("#334155", 0.5, 0));
    earInner.position.set(0, 0, 0.02);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Dual Bulbous Panda Whisker Pads & Muzzle
  const noseMat = sculptMat("#0B0F19", 0.25, 0.1);
  makeMuzzleWhiskerPads(headGroup, 0.01, 0.23, 0.065, whiteMat, noseMat, true);

  // Large Rounded Black Bear Nose Leather Pad with Nostrils
  const pandaNose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), noseMat);
  pandaNose.scale.set(1.2, 0.8, 0.7);
  pandaNose.position.set(0, 0.045, 0.285);
  headGroup.add(pandaNose);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), sculptMat("#020617", 0.4, 0));
    nostril.position.set(sx * 0.016, 0.038, 0.302);
    headGroup.add(nostril);
  }

  // White Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), whiteMat);
  chin.position.set(0, -0.055, 0.22);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.20, opts.eyeColor || "#78350F", 0.13, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.22, 0.09, 0.05);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8), blackMat);
    leg.position.set(0, -0.12, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.20, 0.46, 0.08);
  const rightArmPivot = makeLimb(0.20, 0.46, 0.08);
  const leftLegPivot = makeLimb(-0.18, 0.32, -0.04);
  const rightLegPivot = makeLimb(0.18, 0.32, -0.04);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 4. BABY TIGER (Orange fur, black stripes, feline snout)
// -------------------------------------------------------------
export function buildTigerRigData(opts: { coatColor?: string; stripeColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#F97316";
  const stripe = opts.stripeColor || "#0F172A";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const stripeMat = sculptMat(stripe, 0.60, 0.0);
  const whiteMat = sculptMat("#FEF3C7", 0.60, 0.0);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), coatMat);
  torso.scale.set(0.96, 1.15, 1.05);
  torso.position.set(0, 0.50, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), whiteMat);
  belly.scale.set(0.85, 1.0, 0.8);
  belly.position.set(0, 0.48, 0.12);
  bodyGroup.add(torso, belly);

  // Body Stripes
  for (let s = -2; s <= 2; s++) {
    const str = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.016, 4, 12, Math.PI * 0.9), stripeMat);
    str.rotation.z = Math.PI * 0.5;
    str.position.set(0, 0.50 + s * 0.07, 0);
    bodyGroup.add(str);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), coatMat);
  skull.position.set(0, 0.06, 0);
  headGroup.add(skull);

  // Tiger Ears with authentic black back & white ocelli spot
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), coatMat);
    ear.position.set(sx * 0.19, 0.25, -0.02);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), whiteMat);
    inner.position.set(0, 0, 0.02);
    // Back black patch + white ocelli
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), stripeMat);
    back.position.set(0, 0, -0.025);
    const ocelli = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), sculptMat("#FFFFFF", 0.3, 0));
    ocelli.position.set(0, 0, -0.045);
    ear.add(inner, back, ocelli);
    headGroup.add(ear);
  }

  // Flared white tiger cheek sideburns
  makeCheekTufts(headGroup, -0.02, 0.08, 0.25, 0.17, whiteMat);

  // Iconic Tiger Cheek Stripes (3 per side)
  for (const sx of [-1, 1]) {
    for (let st = 0; st < 3; st++) {
      const stripeMesh = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.007, 4, 8, Math.PI * 0.6), stripeMat);
      stripeMesh.rotation.z = sx * (0.85 + st * 0.3);
      stripeMesh.position.set(sx * (0.20 + st * 0.01), 0.05 - st * 0.04, 0.14);
      headGroup.add(stripeMesh);
    }
  }

  // Forehead "王" Tiger Stripes
  const centerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 0.03), stripeMat);
  centerStripe.position.set(0, 0.21, 0.18);
  const crossStripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.03), stripeMat);
  crossStripe1.position.set(0, 0.23, 0.175);
  const crossStripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.03), stripeMat);
  crossStripe2.position.set(0, 0.18, 0.20);
  headGroup.add(centerStripe, crossStripe1, crossStripe2);

  // Dual Rounded Whisker Pads & Pink Cat Nose Leather
  makeMuzzleWhiskerPads(headGroup, 0.01, 0.22, 0.072, whiteMat, sculptMat("#FB7185", 0.4, 0.0), true);

  // White Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), whiteMat);
  chin.scale.set(1.0, 0.7, 0.9);
  chin.position.set(0, -0.075, 0.20);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.20, opts.eyeColor || "#F59E0B", 0.13, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.22, 0.09, 0.05);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), coatMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.18, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.18, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.16, 0.34, -0.04);
  const rightLegPivot = makeLimb(0.16, 0.34, -0.04);

  // Striped Tiger Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.26);
  const tailPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.10, -0.18), new THREE.Vector3(0, 0.26, -0.32)];
  const tail = sculptTube(tailPts, 0.04, coatMat, 12);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 5. LITTLE GIRAFFE (Long neck, ossicones, spotted coat)
// -------------------------------------------------------------
export function buildGiraffeRigData(opts: { coatColor?: string; spotColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#FACC15";
  const spot = opts.spotColor || "#B45309";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const spotMat = sculptMat(spot, 0.60, 0.0);
  const scale = opts.scale || 1.15;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), coatMat);
  torso.scale.set(0.9, 1.1, 1.15);
  torso.position.set(0, 0.54, 0);
  bodyGroup.add(torso);

  // Elongated Neck & Brush Mane
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.42, 14), coatMat);
  neck.position.set(0, 0.82, 0.10);
  neck.rotation.x = -0.15;
  bodyGroup.add(neck);

  // Giraffe Standing Brush Mane along neck
  const maneMat = sculptMat("#92400E", 0.65, 0.0);
  const neckMane = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.40, 0.07), maneMat);
  neckMane.position.set(0, 0.82, 0.03);
  neckMane.rotation.x = -0.15;
  bodyGroup.add(neckMane);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.08, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), coatMat);
  skull.scale.set(0.9, 1.0, 1.25);
  headGroup.add(skull);

  // Giraffe Skull Mane extension
  const headMane = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.06), maneMat);
  headMane.position.set(0, 0.14, -0.08);
  headGroup.add(headMane);

  // Central forehead median bump
  const browBump = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), coatMat);
  browBump.position.set(0, 0.11, 0.14);
  headGroup.add(browBump);

  // Ossicones (Giraffe Horns)
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.13, 8), coatMat);
    post.rotation.x = -0.12;
    post.rotation.z = sx * 0.14;
    post.position.set(sx * 0.06, 0.20, -0.02);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), spotMat);
    knob.position.set(0, 0.065, 0);
    post.add(knob);
    headGroup.add(post);

    // Leaf-shaped ears with white inner fur lining
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.14, 0.08, -0.04);
    earGroup.rotation.z = sx * -Math.PI * 0.42;
    earGroup.rotation.y = sx * 0.2;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), coatMat);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.10, 6), sculptMat("#FFFBEB", 0.6, 0));
    earInner.position.set(0, 0, 0.012);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Sculpted Tapered Muzzle with Dark Snout Patch
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.14, 8, 12), coatMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, -0.01, 0.15);
  headGroup.add(muzzleBridge);

  const muzzlePatch = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), spotMat);
  muzzlePatch.scale.set(0.92, 0.8, 1.15);
  muzzlePatch.position.set(0, -0.04, 0.22);
  headGroup.add(muzzlePatch);

  // Nostril flares
  const nostrilMat = sculptMat("#451A03", 0.5, 0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), nostrilMat);
    nostril.position.set(sx * 0.024, -0.03, 0.28);
    headGroup.add(nostril);
  }

  // Cream Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), sculptMat("#FFFBEB", 0.6, 0));
  chin.position.set(0, -0.09, 0.19);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#78350F", 0.10, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.10, 0.20, 0.07, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 10), coatMat);
    leg.position.set(0, -0.21, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.14, 0.46, 0.08);
  const rightArmPivot = makeLeg(0.14, 0.46, 0.08);
  const leftLegPivot = makeLeg(-0.14, 0.42, -0.10);
  const rightLegPivot = makeLeg(0.14, 0.42, -0.10);

  return { root, bodyGroup, headGroup, defaultHeadY: 1.08, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 6. BABY ZEBRA (Black & white stripes, upright ridge mane)
// -------------------------------------------------------------
export function buildZebraRigData(opts: { coatColor?: string; stripeColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const whiteMat = sculptMat("#F8FAFC", 0.55, 0.0);
  const blackMat = sculptMat("#0F172A", 0.50, 0.02);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), whiteMat);
  torso.scale.set(0.92, 1.1, 1.2);
  torso.position.set(0, 0.50, 0);
  bodyGroup.add(torso);

  // Zebra Body Stripes
  for (let s = -3; s <= 3; s++) {
    const str = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 4, 14, Math.PI * 0.95), blackMat);
    str.rotation.z = Math.PI * 0.5;
    str.position.set(0, 0.50 + s * 0.06, 0);
    bodyGroup.add(str);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), whiteMat);
  skull.scale.set(0.88, 1.05, 1.35);
  skull.position.set(0, 0.04, 0);
  headGroup.add(skull);

  // Alternating Two-Tone Zebra Mohawk Mane
  const maneGroup = new THREE.Group();
  maneGroup.position.set(0, 0.18, -0.06);
  for (let m = 0; m < 5; m++) {
    const isBlk = m % 2 === 0;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.15, 0.07), isBlk ? blackMat : whiteMat);
    seg.position.set(0, 0, (m - 2) * 0.065);
    maneGroup.add(seg);
  }
  headGroup.add(maneGroup);

  // Upright Zebra Ears with Black Tips
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), whiteMat);
    ear.rotation.z = sx * -0.22;
    ear.rotation.x = -0.15;
    ear.position.set(sx * 0.13, 0.22, -0.04);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 8), blackMat);
    tip.position.set(0, 0.055, 0);
    ear.add(tip);
    headGroup.add(ear);

    // Cheek Stripes
    for (let c = 0; c < 3; c++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.08), blackMat);
      stripe.rotation.y = sx * 0.5;
      stripe.rotation.z = sx * (0.2 + c * 0.1);
      stripe.position.set(sx * 0.17, -0.02 + c * 0.035, 0.06 + c * 0.02);
      headGroup.add(stripe);
    }
  }

  // Forehead Zebra Striping
  const browStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.08, 0.015), blackMat);
  browStripe.position.set(0, 0.10, 0.17);
  headGroup.add(browStripe);

  // Velvety Black Muzzle with Sculpted Nostril Flares
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.12, 8, 12), whiteMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, -0.01, 0.18);
  headGroup.add(muzzleBridge);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), blackMat);
  muzzle.scale.set(0.9, 0.75, 1.15);
  muzzle.position.set(0, -0.05, 0.23);
  headGroup.add(muzzle);

  // Flared Nostrils
  const nostrilMat = sculptMat("#020617", 0.3, 0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), nostrilMat);
    nostril.position.set(sx * 0.032, -0.04, 0.29);
    headGroup.add(nostril);
  }

  // Grey Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), sculptMat("#64748B", 0.6, 0));
  chin.position.set(0, -0.09, 0.21);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.14, opts.eyeColor || "#38BDF8", 0.12, 0.048);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.10, 0.22, 0.08, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 10), whiteMat);
    leg.position.set(0, -0.18, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.08, 10), blackMat);
    hoof.position.set(0, -0.34, 0);
    p.add(leg, hoof);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.15, 0.44, 0.10);
  const rightArmPivot = makeLeg(0.15, 0.44, 0.10);
  const leftLegPivot = makeLeg(-0.15, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.15, 0.38, -0.10);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.88, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 7. FUNNY HIPPO (Chubby purple body, wide boxy snout)
// -------------------------------------------------------------
export function buildHippoRigData(opts: { skinColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#C084FC";
  const skinMat = sculptMat(skin, 0.60, 0.02);
  const bellyMat = sculptMat("#F5D0FE", 0.65, 0.0);
  const scale = opts.scale || 1.15;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), skinMat);
  torso.scale.set(1.1, 1.05, 1.15);
  torso.position.set(0, 0.50, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 18, 14), bellyMat);
  belly.scale.set(0.95, 0.95, 0.9);
  belly.position.set(0, 0.46, 0.14);
  bodyGroup.add(torso, belly);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.16);
  bodyGroup.add(headGroup);

  // Sculpted Disney/Pixar Hippo Head & Jowls
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), skinMat);
  skull.scale.set(0.95, 0.95, 1.15);
  skull.position.set(0, 0.06, 0);
  headGroup.add(skull);

  // Wide Bulbous Hippo Cheek Jowls & Muzzle Pad
  const jowlMat = sculptMat(skin, 0.58, 0.02);
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 10, 14), jowlMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, 0.02, 0.22);
  headGroup.add(muzzleBridge);

  for (const sx of [-1, 1]) {
    // Bulbous side cheek pad
    const cheekPad = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), jowlMat);
    cheekPad.scale.set(1.1, 0.85, 1.05);
    cheekPad.position.set(sx * 0.10, -0.02, 0.23);
    headGroup.add(cheekPad);

    // Elevated periscopic nostril dome
    const nostrilDome = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), jowlMat);
    nostrilDome.position.set(sx * 0.065, 0.085, 0.27);
    const nostrilPit = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), sculptMat("#581C87", 0.5, 0));
    nostrilPit.position.set(0, 0.015, 0.025);
    nostrilDome.add(nostrilPit);
    headGroup.add(nostrilDome);

    // Cute cupped ears with pink inner lining
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.20, 0.20, -0.04);
    earGroup.rotation.z = sx * -0.3;
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skinMat);
    earOuter.scale.set(0.7, 1.1, 0.5);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), sculptMat("#F5D0FE", 0.7, 0));
    earInner.scale.set(0.65, 1.0, 0.4);
    earInner.position.set(0, 0, 0.015);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);

    // Cute blunt baby tusk peeking from lower jaw
    const babyTusk = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 6), sculptMat("#FFFBEB", 0.3, 0.1));
    babyTusk.rotation.x = Math.PI * 0.85;
    babyTusk.position.set(sx * 0.08, -0.09, 0.26);
    headGroup.add(babyTusk);
  }

  // Fleshy lower jaw plate
  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), jowlMat);
  lowerJaw.scale.set(1.1, 0.6, 1.1);
  lowerJaw.position.set(0, -0.09, 0.18);
  headGroup.add(lowerJaw);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.16, 0.14, opts.eyeColor || "#1E293B", 0.14, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.10, 0.24, 0.14, 0.06);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.32, 12), skinMat);
    leg.position.set(0, -0.16, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.19, 0.44, 0.12);
  const rightArmPivot = makeLeg(0.19, 0.44, 0.12);
  const leftLegPivot = makeLeg(-0.19, 0.36, -0.12);
  const rightLegPivot = makeLeg(0.19, 0.36, -0.12);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 8. CUTE SQUIRREL (Giant spiral bushy tail, cheek tufts)
// -------------------------------------------------------------
export function buildSquirrelRigData(opts: { furColor?: string; bellyColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const fur = opts.furColor || "#B45309";
  const belly = opts.bellyColor || "#FEF3C7";
  const furMat = sculptMat(fur, 0.55, 0.02);
  const bellyMat = sculptMat(belly, 0.60, 0.0);
  const scale = opts.scale || 0.95;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), furMat);
  torso.scale.set(0.9, 1.15, 1.0);
  torso.position.set(0, 0.45, 0);
  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), bellyMat);
  bellyMesh.scale.set(0.85, 1.0, 0.7);
  bellyMesh.position.set(0, 0.45, 0.12);
  bodyGroup.add(torso, bellyMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), furMat);
  headGroup.add(skull);

  // Chubby Acorn Cheeks & Whisker Pads
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), bellyMat);
    cheek.scale.set(1.15, 0.9, 0.95);
    cheek.position.set(sx * 0.12, -0.04, 0.15);
    headGroup.add(cheek);

    // Fine wire whiskers
    for (let w = -1; w <= 1; w++) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.001, 0.08, 4), sculptMat("#FFFFFF", 0.4, 0));
      whisker.rotation.z = sx * 1.45 + w * 0.2;
      whisker.position.set(sx * 0.15, -0.04 + w * 0.012, 0.17);
      headGroup.add(whisker);
    }

    // Tufted Red Squirrel Ears
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.14, 0.20, 0);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), furMat);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), bellyMat);
    earInner.position.set(0, 0, 0.01);
    const earTuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), furMat);
    earTuft.position.set(0, 0.08, 0);
    earGroup.add(ear, earInner, earTuft);
    headGroup.add(earGroup);
  }

  // Black Button Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), sculptMat("#0F172A", 0.3, 0.1));
  nose.position.set(0, 0.02, 0.24);
  headGroup.add(nose);

  // Cute baby buck teeth
  const toothMat = sculptMat("#FFFFFF", 0.2, 0.1);
  for (const sx of [-1, 1]) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.008), toothMat);
    tooth.position.set(sx * 0.008, -0.05, 0.23);
    headGroup.add(tooth);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.16, opts.eyeColor || "#0F172A", 0.11, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.18, 0.06, 0.04);

  const makeArm = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.14, 0.46, 0.10);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 8), furMat);
    arm.rotation.x = -0.55;
    arm.position.set(0, -0.08, 0.06);
    p.add(arm);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  const makeLeg = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.14, 0.30, -0.02);
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), furMat);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bellyMat);
    foot.scale.set(0.9, 0.5, 1.4);
    foot.position.set(0, -0.16, 0.08);
    p.add(thigh, foot);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  // Giant Spiral Bushy Squirrel Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.38, -0.20);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.20, -0.22),
    new THREE.Vector3(0, 0.48, -0.18),
    new THREE.Vector3(0, 0.65, 0.05),
    new THREE.Vector3(0, 0.58, 0.22),
  ];
  const tail = sculptTube(tailPts, 0.10, furMat, 16);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.76, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 9. BABY DEER / FAWN (Spotted coat, slender legs, doe ears)
// -------------------------------------------------------------
export function buildDeerRigData(opts: { coatColor?: string; spotColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#D97706";
  const spot = opts.spotColor || "#FFFFFF";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const spotMat = sculptMat(spot, 0.60, 0.0);
  const scale = opts.scale || 1.08;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), coatMat);
  torso.scale.set(0.88, 1.05, 1.15);
  torso.position.set(0, 0.52, 0);
  bodyGroup.add(torso);

  // White Fawn Spots
  for (const [sx, sy, sz] of [[-0.12, 0.58, -0.05], [0.12, 0.58, -0.05], [-0.10, 0.54, 0.08], [0.10, 0.54, 0.08], [-0.11, 0.52, -0.16], [0.11, 0.52, -0.16]]) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), spotMat);
    sp.position.set(sx, sy, sz);
    bodyGroup.add(sp);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.14);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), coatMat);
  skull.scale.set(0.9, 1.0, 1.2);
  headGroup.add(skull);

  // Dappled Fawn Spots on Brow & Cheeks (Bambi aesthetic)
  for (const [fx, fy, fz] of [
    [-0.045, 0.12, 0.14],
    [0.045, 0.12, 0.14],
    [-0.08, 0.08, 0.12],
    [0.08, 0.08, 0.12],
    [-0.12, 0.02, 0.08],
    [0.12, 0.02, 0.08],
  ]) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), spotMat);
    spot.position.set(fx, fy, fz);
    headGroup.add(spot);
  }

  // Doe Ears with Cream Fur Lining
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 10), coatMat);
    ear.rotation.z = sx * -0.55;
    ear.rotation.y = sx * 0.15;
    ear.position.set(sx * 0.16, 0.16, -0.04);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 8), spotMat);
    inner.position.set(0, 0, 0.012);
    ear.add(inner);
    headGroup.add(ear);
  }

  // Slender fawn muzzle bridge & white muzzle pad
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.10, 6, 10), coatMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, 0.0, 0.14);
  headGroup.add(muzzleBridge);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), spotMat);
  muzzle.scale.set(0.9, 0.75, 1.15);
  muzzle.position.set(0, -0.04, 0.19);
  headGroup.add(muzzle);

  // Heart-shaped black nose with nostrils
  const noseMat = sculptMat("#0F172A", 0.3, 0);
  const darkNose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), noseMat);
  darkNose.scale.set(1.15, 0.75, 0.8);
  darkNose.position.set(0, 0.02, 0.075);
  muzzle.add(darkNose);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 4), sculptMat("#020617", 0.3, 0));
    nostril.position.set(sx * 0.009, 0.015, 0.088);
    muzzle.add(nostril);
  }

  // Cream Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), spotMat);
  chin.position.set(0, -0.075, 0.17);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#38BDF8", 0.11, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.09, 0.18, 0.06, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.38, 10), coatMat);
    leg.position.set(0, -0.19, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.13, 0.44, 0.08);
  const rightArmPivot = makeLeg(0.13, 0.44, 0.08);
  const leftLegPivot = makeLeg(-0.13, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.13, 0.38, -0.10);

  // Short Fawn Tail with white underside
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.52, -0.22);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 8), coatMat);
  tail.rotation.x = -Math.PI * 0.45;
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.88, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 10. LITTLE WOLF (Grey fluffy coat, ruff collar, pointed ears)
// -------------------------------------------------------------
export function buildWolfRigData(opts: { furColor?: string; ruffColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const fur = opts.furColor || "#64748B";
  const ruff = opts.ruffColor || "#E2E8F0";
  const furMat = sculptMat(fur, 0.55, 0.02);
  const ruffMat = sculptMat(ruff, 0.65, 0.0);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), furMat);
  torso.scale.set(0.94, 1.15, 1.05);
  torso.position.set(0, 0.50, 0);
  bodyGroup.add(torso);

  // Fluffy Neck Ruff Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.065, 8, 16), ruffMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.72, 0.06);
  bodyGroup.add(collar);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.14);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), furMat);
  skull.scale.set(1.02, 0.98, 1.05);
  headGroup.add(skull);

  // Flared Silver Wolf Cheek Tufts
  makeCheekTufts(headGroup, -0.01, 0.08, 0.24, 0.18, furMat, ruffMat);

  // Sculpted Wolf Muzzle Bridge & Chin
  const muzzleBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.20, 10), furMat);
  muzzleBridge.rotation.x = Math.PI * 0.48;
  muzzleBridge.position.set(0, 0.02, 0.20);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), ruffMat);
  chin.scale.set(1.0, 0.7, 1.2);
  chin.position.set(0, -0.05, 0.18);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), sculptMat("#0F172A", 0.2, 0.1));
  nose.scale.set(1.25, 0.85, 0.9);
  nose.position.set(0, 0.035, 0.31);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), sculptMat("#020617", 0.3, 0));
    nostril.position.set(sx * 0.016, -0.01, 0.035);
    nose.add(nostril);
  }
  headGroup.add(muzzleBridge, chin, nose);

  // Wolf Brow Furrows
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.08, 4, 8), furMat);
    brow.rotation.z = sx * 0.38;
    brow.position.set(sx * 0.11, 0.19, 0.16);
    headGroup.add(brow);
  }

  // Pointed Wolf Ears with dark rims and inner fur
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 10), furMat);
    ear.rotation.z = sx * -0.22;
    ear.position.set(sx * 0.16, 0.22, 0);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), ruffMat);
    inner.position.set(0, 0, 0.015);
    ear.add(inner);
    headGroup.add(ear);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.09, 0.16, opts.eyeColor || "#F59E0B", 0.12, 0.048);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.07, 0.20, 0.08, 0.04);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 8), furMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.16, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.16, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.15, 0.34, -0.06);
  const rightLegPivot = makeLimb(0.15, 0.34, -0.06);

  // Wolf Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.44, -0.24);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 12), furMat);
  tail.rotation.x = -Math.PI * 0.38;
  tail.position.set(0, 0.12, -0.15);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 11. BABY PENGUIN (Tuxedo body, flipper wings, orange beak)
// -------------------------------------------------------------
export function buildPenguinRigData(opts: { eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const blackMat = sculptMat("#0F172A", 0.50, 0.02);
  const whiteMat = sculptMat("#FFFFFF", 0.55, 0.0);
  const orangeMat = sculptMat("#F97316", 0.50, 0.0);
  const scale = opts.scale || 1.0;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Chubby Egg-Shaped Penguin Body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), blackMat);
  torso.scale.set(0.95, 1.25, 1.0);
  torso.position.set(0, 0.52, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), whiteMat);
  belly.scale.set(0.85, 1.15, 0.7);
  belly.position.set(0, 0.52, 0.15);
  bodyGroup.add(torso, belly);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 16), blackMat);
  skull.position.set(0, 0.04, 0);
  headGroup.add(skull);

  // Tuxedo Face Mask (White Eye Discs & Bib)
  for (const sx of [-1, 1]) {
    const eyeDisc = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), whiteMat);
    eyeDisc.scale.set(0.95, 1.15, 0.4);
    eyeDisc.rotation.y = sx * 0.35;
    eyeDisc.position.set(sx * 0.085, 0.03, 0.14);
    headGroup.add(eyeDisc);
  }
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), whiteMat);
  bib.scale.set(1.1, 0.6, 0.7);
  bib.position.set(0, -0.09, 0.16);
  headGroup.add(bib);

  // Tapered Two-Tone Penguin Bill with Dorsal Culmen Ridge
  const beakGroup = new THREE.Group();
  beakGroup.position.set(0, 0.015, 0.21);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.15, 10), orangeMat);
  beak.rotation.x = Math.PI * 0.52;
  beakGroup.add(beak);

  // Dark upper ridge
  const culmen = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.02, 0.12), blackMat);
  culmen.position.set(0, 0.025, 0.02);
  beakGroup.add(culmen);
  headGroup.add(beakGroup);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.16, opts.eyeColor || "#0284C7", 0.11, 0.048);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.20, 0.06, 0.04, "#991B1B", "#C2410C");

  // Flipper Wings
  const makeFlipper = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.24, 0.55, 0.02);
    const flipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.28, 4, 8), blackMat);
    flipper.scale.set(1.0, 1.0, 0.35);
    flipper.rotation.z = sx * 0.28;
    flipper.position.set(0, -0.14, 0);
    p.add(flipper);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeFlipper(-1);
  const rightArmPivot = makeFlipper(1);

  // Waddle Feet
  const makeFoot = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.14, 0.18, 0.06);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.18), orangeMat);
    p.add(foot);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeFoot(-1);
  const rightLegPivot = makeFoot(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.86, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, wingsGroup: bodyGroup };
}

// -------------------------------------------------------------
// 12. FUNNY DUCKLING (Yellow body, flat orange duck bill, paddle feet)
// -------------------------------------------------------------
export function buildDucklingRigData(opts: { eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const yellowMat = sculptMat("#FACC15", 0.55, 0.02);
  const orangeMat = sculptMat("#F97316", 0.50, 0.0);
  const scale = opts.scale || 0.95;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), yellowMat);
  torso.scale.set(0.95, 1.15, 1.1);
  torso.position.set(0, 0.46, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), yellowMat);
  skull.position.set(0, 0.05, 0);
  headGroup.add(skull);

  // Chubby Baby Duckling Cheek Tufts
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), yellowMat);
    cheek.scale.set(1.2, 0.85, 0.95);
    cheek.position.set(sx * 0.14, 0.0, 0.08);
    headGroup.add(cheek);
  }

  // Fluffy down head tuft
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), yellowMat);
  tuft.rotation.x = -0.3;
  tuft.position.set(0, 0.26, 0.02);
  headGroup.add(tuft);

  // Broad Spatula Duck Bill with Spoon Tip & Nostril Dents
  const billGroup = new THREE.Group();
  billGroup.position.set(0, -0.01, 0.20);
  const upperBill = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.028, 14), orangeMat);
  upperBill.scale.set(1.25, 1.0, 1.7);
  upperBill.rotation.x = 0.08;
  billGroup.add(upperBill);

  // Bill Spoon Tip
  const spoonTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), orangeMat);
  spoonTip.scale.set(1.5, 0.45, 1.0);
  spoonTip.position.set(0, -0.005, 0.09);
  billGroup.add(spoonTip);

  // Nostril dents
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), sculptMat("#9A3412", 0.5, 0));
    nostril.position.set(sx * 0.022, 0.016, 0.02);
    billGroup.add(nostril);
  }
  headGroup.add(billGroup);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.14, opts.eyeColor || "#0F172A", 0.11, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.20, 0.07, 0.04, "#991B1B", "#C2410C");

  // Tiny Duck Wings
  const makeWing = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.22, 0.48, 0.02);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), yellowMat);
    wing.scale.set(0.4, 0.9, 1.2);
    wing.position.set(0, -0.06, 0);
    p.add(wing);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeWing(-1);
  const rightArmPivot = makeWing(1);

  // Orange Paddle Feet
  const makePaddle = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.12, 0.16, 0.06);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.18), orangeMat);
    p.add(paddle);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makePaddle(-1);
  const rightLegPivot = makePaddle(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.78, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 13. LITTLE KOALA (Fuzzy big round ears, dark leathery nose)
// -------------------------------------------------------------
export function buildKoalaRigData(opts: { furColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const grey = opts.furColor || "#94A3B8";
  const greyMat = sculptMat(grey, 0.60, 0.02);
  const whiteMat = sculptMat("#F8FAFC", 0.65, 0.0);
  const blackMat = sculptMat("#0F172A", 0.25, 0.05);
  const scale = opts.scale || 1.05;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), greyMat);
  torso.scale.set(1.0, 1.15, 1.05);
  torso.position.set(0, 0.48, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), whiteMat);
  belly.scale.set(0.85, 1.0, 0.75);
  belly.position.set(0, 0.48, 0.14);
  bodyGroup.add(torso, belly);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), greyMat);
  skull.scale.set(1.1, 0.95, 1.0);
  headGroup.add(skull);

  // Fluffy Koala Cheek Tufts
  makeCheekTufts(headGroup, -0.02, 0.08, 0.22, 0.07, whiteMat);

  // Big Fuzzy Round Koala Ears with layered white fringe
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.27, 0.16, -0.04);
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), greyMat);
    earOuter.scale.set(1.0, 1.0, 0.38);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), whiteMat);
    earInner.scale.set(0.95, 0.95, 0.35);
    earInner.position.set(0, 0, 0.02);
    earGroup.add(earOuter, earInner);

    // Fluffy ear rim tufts
    for (let f = -1; f <= 1; f++) {
      const rimTuft = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), whiteMat);
      rimTuft.position.set(sx * 0.06 * Math.cos(f * 0.8), 0.09 * Math.sin(f * 0.8), 0.015);
      earGroup.add(rimTuft);
    }
    headGroup.add(earGroup);
  }

  // Giant Leathery Oval Koala Nose with Nostrils
  const noseMat = sculptMat("#0B0F19", 0.3, 0.1);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), noseMat);
  nose.scale.set(0.85, 1.35, 0.9);
  nose.position.set(0, 0.02, 0.23);
  headGroup.add(nose);

  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), sculptMat("#020617", 0.4, 0));
    nostril.position.set(sx * 0.024, -0.02, 0.29);
    headGroup.add(nostril);
  }

  // White Chin Bib
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), whiteMat);
  chin.position.set(0, -0.08, 0.18);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.09, 0.18, opts.eyeColor || "#38BDF8", 0.13, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.10, 0.20, 0.07, 0.04);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), greyMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.18, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.18, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.16, 0.32, -0.04);
  const rightLegPivot = makeLimb(0.16, 0.32, -0.04);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 14. BABY KANGAROO (Pouch belly, large hind hopping legs)
// -------------------------------------------------------------
export function buildKangarooRigData(opts: { coatColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#CA8A04";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const bellyMat = sculptMat("#FEF3C7", 0.60, 0.0);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), coatMat);
  torso.scale.set(0.92, 1.2, 1.05);
  torso.position.set(0, 0.52, 0);
  // Belly Pouch
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bellyMat);
  pouch.scale.set(0.85, 0.9, 0.7);
  pouch.position.set(0, 0.42, 0.14);
  bodyGroup.add(torso, pouch);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), coatMat);
  skull.scale.set(0.9, 1.0, 1.2);
  headGroup.add(skull);

  // Long Alert Kangaroo Ears with Peach Inner Pad
  const peachMat = sculptMat("#FBCFE8", 0.6, 0.0);
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.15, 0.22, -0.02);
    earGroup.rotation.z = sx * -0.35;
    earGroup.rotation.x = -0.15;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 10), coatMat);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 8), peachMat);
    earInner.position.set(0, 0, 0.015);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Tapered Kangaroo Muzzle Bridge & Cream Snout
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.12, 8, 10), coatMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, 0.0, 0.15);
  headGroup.add(muzzleBridge);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), bellyMat);
  muzzle.scale.set(0.9, 0.75, 1.15);
  muzzle.position.set(0, -0.04, 0.21);
  headGroup.add(muzzle);

  // Black Nose Leather Pad & Nostrils
  const noseMat = sculptMat("#0F172A", 0.3, 0.05);
  const darkNose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), noseMat);
  darkNose.position.set(0, 0.025, 0.08);
  muzzle.add(darkNose);

  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 4), sculptMat("#020617", 0.3, 0));
    nostril.position.set(sx * 0.010, 0.015, 0.092);
    muzzle.add(nostril);
  }

  // Cream Chin Pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bellyMat);
  chin.position.set(0, -0.08, 0.18);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.15, opts.eyeColor || "#78350F", 0.11, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.18, 0.07, 0.04);

  // Short paws
  const makeArm = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.15, 0.48, 0.10);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 8), coatMat);
    arm.rotation.x = -0.55;
    arm.position.set(0, -0.08, 0.06);
    p.add(arm);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Large Hind Legs with Big Feet
  const makeHindLeg = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.16, 0.34, -0.04);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8), coatMat);
    thigh.position.set(0, -0.10, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.24), coatMat);
    foot.position.set(0, -0.24, 0.08);
    p.add(thigh, foot);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeHindLeg(-1);
  const rightLegPivot = makeHindLeg(1);

  // Long Muscular Counterweight Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.40, -0.24);
  const tailPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.10, -0.24), new THREE.Vector3(0, -0.16, -0.48)];
  const tail = sculptTube(tailPts, 0.065, coatMat, 12);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.88, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 15. CUTE HEDGEHOG (Radiating quill array, soft cute belly)
// -------------------------------------------------------------
export function buildHedgehogRigData(opts: { skinColor?: string; quillColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#FDE047";
  const quills = opts.quillColor || "#78350F";
  const skinMat = sculptMat(skin, 0.60, 0.0);
  const quillMat = sculptMat(quills, 0.50, 0.05);
  const scale = opts.scale || 0.95;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), skinMat);
  torso.scale.set(1.0, 1.1, 1.15);
  torso.position.set(0, 0.46, 0);
  bodyGroup.add(torso);

  // Radiating Quills Array on Dorsal Body
  const quillGroup = new THREE.Group();
  for (let phi = 0.4; phi < Math.PI * 0.9; phi += 0.35) {
    for (let theta = Math.PI * 0.6; theta < Math.PI * 1.8; theta += 0.4) {
      const q = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 6), quillMat);
      const rad = 0.28;
      q.position.set(rad * Math.sin(phi) * Math.cos(theta), 0.46 + rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(theta));
      q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.position.clone().normalize());
      quillGroup.add(q);
    }
  }
  bodyGroup.add(quillGroup);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0.14);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 16), skinMat);
  skull.rotation.x = Math.PI * 0.5;
  headGroup.add(skull);

  // Black Button Nose on Pointed Snout Tip with Nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), sculptMat("#0F172A", 0.25, 0.05));
  nose.position.set(0, 0, 0.155);
  skull.add(nose);

  // Spiky Quill Cowl Framing the Hedgehog Face
  const browCowl = new THREE.Group();
  browCowl.position.set(0, 0.04, 0.02);
  for (let a = -4; a <= 4; a++) {
    const angle = (a / 5) * Math.PI * 0.5;
    const quill = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.09, 5), quillMat);
    quill.rotation.z = -angle * 0.8;
    quill.rotation.x = -0.3;
    quill.position.set(0.16 * Math.sin(angle), 0.14 * Math.cos(angle), -0.02);
    browCowl.add(quill);
  }
  headGroup.add(browCowl);

  // Small Rounded Peach Ears peeking through quill cowl
  const peachMat = sculptMat("#FBCFE8", 0.6, 0.0);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), peachMat);
    ear.scale.set(0.6, 1.0, 0.8);
    ear.position.set(sx * 0.13, 0.07, 0.02);
    headGroup.add(ear);

    // Fine wire whiskers
    for (let w = -1; w <= 1; w += 2) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0008, 0.06, 4), sculptMat("#FFFFFF", 0.4, 0));
      whisker.rotation.z = sx * 1.45 + w * 0.2;
      whisker.position.set(sx * 0.08, -0.02 + w * 0.01, 0.14);
      headGroup.add(whisker);
    }
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.07, 0.12, opts.eyeColor || "#0F172A", 0.09, 0.04);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.15, 0.06, 0.03);

  const makePaw = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    p.add(paw);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makePaw(-0.16, 0.38, 0.10);
  const rightArmPivot = makePaw(0.16, 0.38, 0.10);
  const leftLegPivot = makePaw(-0.16, 0.26, -0.06);
  const rightLegPivot = makePaw(0.16, 0.26, -0.06);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.74, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 16. LITTLE TURTLE (Dome carapace shell, cute flipper legs)
// -------------------------------------------------------------
export function buildTurtleRigData(opts: { skinColor?: string; shellColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#22C55E";
  const shell = opts.shellColor || "#15803D";
  const skinMat = sculptMat(skin, 0.60, 0.02);
  const shellMat = sculptMat(shell, 0.50, 0.05);
  const scale = opts.scale || 1.0;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Domed Carapace Shell
  const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
  carapace.scale.set(1.0, 0.8, 1.15);
  carapace.position.set(0, 0.44, 0);
  const plastron = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 16), sculptMat("#FEF08A", 0.6, 0));
  plastron.scale.set(1.0, 1.0, 1.15);
  plastron.position.set(0, 0.44, 0);
  bodyGroup.add(carapace, plastron);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.26);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  skull.scale.set(0.9, 0.85, 1.15);
  headGroup.add(skull);

  // Recessed Neck Fold Ring (Connecting to shell)
  const neckFold = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14), skinMat);
  neckFold.rotation.x = Math.PI * 0.45;
  neckFold.position.set(0, -0.06, -0.04);
  headGroup.add(neckFold);

  // Beaked Reptilian Mouth Plate & Snout
  const beakPlateMat = sculptMat("#84CC16", 0.55, 0.02);
  const beakPlate = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.10, 8), beakPlateMat);
  beakPlate.rotation.x = Math.PI * 0.52;
  beakPlate.scale.set(1.2, 0.55, 1.0);
  beakPlate.position.set(0, -0.03, 0.17);
  headGroup.add(beakPlate);

  // Turtle Cheek Spot Markings
  const spotMat = sculptMat("#15803D", 0.5, 0.0);
  for (const sx of [-1, 1]) {
    for (let s = 0; s < 2; s++) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), spotMat);
      spot.position.set(sx * 0.15, 0.02 - s * 0.03, 0.06 + s * 0.03);
      headGroup.add(spot);
    }
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.06, 0.12, opts.eyeColor || "#0F172A", 0.10, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.16, 0.07, 0.04);

  // Flipper legs
  const makeFlipper = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const flip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.18), skinMat);
    p.add(flip);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeFlipper(-0.24, 0.40, 0.14);
  const rightArmPivot = makeFlipper(0.24, 0.40, 0.14);
  const leftLegPivot = makeFlipper(-0.22, 0.40, -0.14);
  const rightLegPivot = makeFlipper(0.22, 0.40, -0.14);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.62, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 17. BABY CROCODILE (Textured jaw, dorsal scaly ridges, tail)
// -------------------------------------------------------------
export function buildCrocodileRigData(opts: { skinColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#16A34A";
  const skinMat = sculptMat(skin, 0.55, 0.02);
  const bellyMat = sculptMat("#86EFAC", 0.60, 0.0);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.55, 14), skinMat);
  torso.rotation.x = Math.PI * 0.5;
  torso.position.set(0, 0.44, 0);
  bodyGroup.add(torso);

  // Dorsal ridges
  for (let r = -2; r <= 2; r++) {
    const scute = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), sculptMat("#14532D", 0.5, 0));
    scute.position.set(0, 0.54, r * 0.10);
    bodyGroup.add(scute);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.60, 0.28);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  skull.scale.set(1.0, 0.85, 1.15);
  headGroup.add(skull);

  // Armored Reptilian Brow Ridges over eyes
  for (const sx of [-1, 1]) {
    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.12), sculptMat("#14532D", 0.5, 0));
    browRidge.rotation.z = sx * 0.25;
    browRidge.position.set(sx * 0.10, 0.14, 0.08);
    headGroup.add(browRidge);
  }

  // Broad Flattened Crocodile Snout Assembly
  const snoutGroup = new THREE.Group();
  snoutGroup.position.set(0, -0.035, 0.20);

  const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.065, 0.30), skinMat);
  upperJaw.position.set(0, 0.01, 0);
  snoutGroup.add(upperJaw);

  // Pale Underbelly Lower Jaw Plate
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.28), bellyMat);
  lowerJaw.position.set(0, -0.04, -0.01);
  snoutGroup.add(lowerJaw);

  // Raised Nostril Domes at Snout Tip
  for (const sx of [-1, 1]) {
    const nostrilDome = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), skinMat);
    nostrilDome.position.set(sx * 0.042, 0.045, 0.13);
    const pit = new THREE.Mesh(new THREE.SphereGeometry(0.009, 4, 4), sculptMat("#064E3B", 0.5, 0));
    pit.position.set(0, 0.01, 0.014);
    nostrilDome.add(pit);
    snoutGroup.add(nostrilDome);

    // Protruding Blunt Baby Crocodile Teeth along jawline
    for (let t = 0; t < 4; t++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.028, 4), sculptMat("#FFFFFF", 0.3, 0.1));
      tooth.rotation.x = t % 2 === 0 ? Math.PI : 0;
      tooth.position.set(sx * 0.095, (t % 2 === 0 ? 0.02 : -0.02), -0.08 + t * 0.065);
      snoutGroup.add(tooth);
    }
  }
  headGroup.add(snoutGroup);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.10, opts.eyeColor || "#FACC15", 0.10, 0.045, true);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.09, 0.24, 0.12, 0.05);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.20, 6, 8), skinMat);
    leg.position.set(0, -0.10, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.18, 0.40, 0.14);
  const rightArmPivot = makeLeg(0.18, 0.40, 0.14);
  const leftLegPivot = makeLeg(-0.18, 0.38, -0.16);
  const rightLegPivot = makeLeg(0.18, 0.38, -0.16);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.28);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 10), skinMat);
  tail.rotation.x = -Math.PI * 0.45;
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.60, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 18. FUNNY FROG (Bulbous dorsal eyes, ultra-wide smile, hoppers)
// -------------------------------------------------------------
export function buildFrogRigData(opts: { skinColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#22C55E";
  const skinMat = sculptMat(skin, 0.55, 0.02);
  const bellyMat = sculptMat("#FEF08A", 0.60, 0.0);
  const scale = opts.scale || 0.95;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), skinMat);
  torso.scale.set(1.15, 0.9, 1.05);
  torso.position.set(0, 0.42, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bellyMat);
  belly.scale.set(1.0, 0.85, 0.7);
  belly.position.set(0, 0.40, 0.12);
  bodyGroup.add(torso, belly);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), skinMat);
  skull.scale.set(1.25, 0.75, 1.05);
  headGroup.add(skull);

  // Periscopic Elevated Eye Turrets atop head
  for (const sx of [-1, 1]) {
    const turret = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), skinMat);
    turret.scale.set(1.0, 1.15, 1.0);
    turret.position.set(sx * 0.14, 0.12, 0.05);
    headGroup.add(turret);

    // Subtle nostril bump on snout
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), sculptMat("#15803D", 0.5, 0));
    nostril.position.set(sx * 0.035, 0.04, 0.22);
    headGroup.add(nostril);
  }

  // Dual Vocal Sac / Throat Bulb under jaw
  const vocalSac = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), bellyMat);
  vocalSac.scale.set(1.2, 0.65, 0.85);
  vocalSac.position.set(0, -0.09, 0.11);
  headGroup.add(vocalSac);

  // Big Bulbous Dorsal Eyes Perched on Top
  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.15, 0.08, opts.eyeColor || "#0F172A", 0.14, 0.065, true);
  // Ultra-Wide Smile
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.05, 0.16, 0.16, 0.06);

  const makeArm = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.18, 0.42, 0.10);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 6, 8), skinMat);
    arm.position.set(0, -0.09, 0);
    p.add(arm);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Folded Hopper Legs
  const makeHopper = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.20, 0.32, -0.04);
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skinMat);
    thigh.scale.set(0.7, 1.1, 1.4);
    p.add(thigh);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeHopper(-1);
  const rightLegPivot = makeHopper(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.68, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 19. MAGICAL UNICORN (Spiral horn, pastel flowing mane)
// -------------------------------------------------------------
export function buildUnicornRigData(opts: { coatColor?: string; maneColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const whiteMat = sculptMat("#FFFFFF", 0.40, 0.08);
  const rainbowMat = sculptMat("#EC4899", 0.45, 0.1);
  const goldMat = sculptMat("#FACC15", 0.20, 0.3, "#FDE047", 0.4);
  const scale = opts.scale || 1.15;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), whiteMat);
  torso.scale.set(0.92, 1.1, 1.25);
  torso.position.set(0, 0.52, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.90, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), whiteMat);
  skull.scale.set(0.88, 1.05, 1.35);
  headGroup.add(skull);

  // Pearlescent Spiral Golden Unicorn Horn with Sparkle Ribs
  const hornGroup = new THREE.Group();
  hornGroup.position.set(0, 0.22, 0.16);
  hornGroup.rotation.x = -Math.PI * 0.35;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 12), goldMat);
  hornGroup.add(horn);

  // Spiral rib bands
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.038 - r * 0.008, 0.006, 6, 12), sculptMat("#FFFFFF", 0.2, 0.3, "#FEF08A", 0.4));
    rib.position.set(0, -0.08 + r * 0.06, 0);
    rib.rotation.x = Math.PI * 0.5 + 0.2;
    hornGroup.add(rib);
  }
  headGroup.add(hornGroup);

  // Flowing Pastel Rainbow Mane & Forelock Bangs
  const maneCurve1 = [
    new THREE.Vector3(0, 0.24, 0.08),
    new THREE.Vector3(0.04, 0.18, 0.18),
    new THREE.Vector3(0.06, 0.08, 0.22),
  ];
  const forelock1 = sculptTube(maneCurve1, 0.035, rainbowMat, 10);
  const maneCurve2 = [
    new THREE.Vector3(0, 0.22, -0.04),
    new THREE.Vector3(-0.03, 0.14, -0.14),
    new THREE.Vector3(0, 0.02, -0.22),
  ];
  const manePastel2 = sculptTube(maneCurve2, 0.045, sculptMat("#38BDF8", 0.45, 0.1), 10);
  headGroup.add(forelock1, manePastel2);

  // Alert Unicorn Ears with Pink Lining
  const pinkMat = sculptMat("#FBCFE8", 0.55, 0.0);
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.13, 0.22, -0.04);
    earGroup.rotation.z = sx * -0.25;
    earGroup.rotation.x = -0.15;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), whiteMat);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.12, 6), pinkMat);
    earInner.position.set(0, 0, 0.012);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Equine Muzzle Bridge & Pink Muzzle Pad
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.12, 8, 12), whiteMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, -0.01, 0.18);
  headGroup.add(muzzleBridge);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), pinkMat);
  muzzle.scale.set(0.9, 0.75, 1.15);
  muzzle.position.set(0, -0.05, 0.24);
  headGroup.add(muzzle);

  // Flared Soft Nostrils
  const nostrilMat = sculptMat("#DB2777", 0.4, 0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), nostrilMat);
    nostril.position.set(sx * 0.026, -0.04, 0.30);
    headGroup.add(nostril);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.10, 0.14, opts.eyeColor || "#A855F7", 0.12, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.10, 0.22, 0.08, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.38, 10), whiteMat);
    leg.position.set(0, -0.19, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.08, 10), goldMat);
    hoof.position.set(0, -0.36, 0);
    p.add(leg, hoof);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.15, 0.44, 0.10);
  const rightArmPivot = makeLeg(0.15, 0.44, 0.10);
  const leftLegPivot = makeLeg(-0.15, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.15, 0.38, -0.10);

  // Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.48, -0.26);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 10), rainbowMat);
  tail.rotation.x = -Math.PI * 0.42;
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.90, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 20. BABY OWL (Concentric feather eye discs, beak, wings)
// -------------------------------------------------------------
export function buildOwlRigData(opts: { featherColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const brown = opts.featherColor || "#78350F";
  const brownMat = sculptMat(brown, 0.60, 0.02);
  const creamMat = sculptMat("#FEF3C7", 0.65, 0.0);
  const orangeMat = sculptMat("#F97316", 0.45, 0.0);
  const scale = opts.scale || 1.0;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), brownMat);
  torso.scale.set(1.0, 1.2, 1.05);
  torso.position.set(0, 0.48, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), brownMat);
  headGroup.add(skull);

  // Concentric Facial Feather Discs (Heart-shaped owl face mask)
  const outerDiscMat = sculptMat("#D97706", 0.65, 0.0);
  for (const sx of [-1, 1]) {
    // Outer disc
    const outerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.018, 16), outerDiscMat);
    outerDisc.rotation.x = Math.PI * 0.5;
    outerDisc.position.set(sx * 0.095, 0.07, 0.15);
    headGroup.add(outerDisc);

    // Inner cream disc
    const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.022, 16), creamMat);
    innerDisc.rotation.x = Math.PI * 0.5;
    innerDisc.position.set(sx * 0.095, 0.07, 0.155);
    headGroup.add(innerDisc);

    // Great Horned Owl Feather Ear Tufts
    const tuftPts = [
      new THREE.Vector3(sx * 0.10, 0.16, 0.06),
      new THREE.Vector3(sx * 0.14, 0.25, 0.04),
      new THREE.Vector3(sx * 0.18, 0.31, 0.01),
    ];
    const tuft = sculptTube(tuftPts, 0.032, brownMat, 8);
    headGroup.add(tuft);
  }

  // Hooked Avian Owl Beak using makeAvianBeak helper
  makeAvianBeak(headGroup, 0.02, 0.21, 0.10, 0.048, orangeMat, true);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.18, opts.eyeColor || "#FACC15", 0.10, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.20, 0.06, 0.04);

  const makeWing = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.22, 0.50, 0.02);
    const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 4, 8), brownMat);
    wing.scale.set(1.0, 1.0, 0.35);
    wing.position.set(0, -0.13, 0);
    p.add(wing);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeWing(-1);
  const rightArmPivot = makeWing(1);

  const makeFoot = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.10, 0.18, 0.06);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), orangeMat);
    p.add(foot);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeFoot(-1);
  const rightLegPivot = makeFoot(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, wingsGroup: bodyGroup };
}

// -------------------------------------------------------------
// 21. LITTLE RACCOON (Bandit mask eye patch, ringed striped tail)
// -------------------------------------------------------------
export function buildRaccoonRigData(opts: { furColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const grey = opts.furColor || "#64748B";
  const greyMat = sculptMat(grey, 0.55, 0.02);
  const maskMat = sculptMat("#0F172A", 0.50, 0.0);
  const whiteMat = sculptMat("#F8FAFC", 0.60, 0.0);
  const scale = opts.scale || 1.05;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), greyMat);
  torso.scale.set(0.95, 1.15, 1.05);
  torso.position.set(0, 0.48, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), greyMat);
  skull.scale.set(1.05, 0.95, 1.0);
  headGroup.add(skull);

  // Bushy Raccoon Cheek Tufts
  makeCheekTufts(headGroup, -0.02, 0.08, 0.24, 0.18, greyMat, whiteMat);

  // Curved Ergonomic Bandit Eye Mask
  for (const sx of [-1, 1]) {
    const maskWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10), maskMat);
    maskWing.rotation.z = sx * 0.45;
    maskWing.rotation.y = sx * 0.25;
    maskWing.position.set(sx * 0.11, 0.09, 0.18);
    // White eyebrow highlight bar above bandit mask
    const browHighlight = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.08, 4, 8), whiteMat);
    browHighlight.rotation.z = sx * 0.40;
    browHighlight.position.set(sx * 0.11, 0.16, 0.19);
    headGroup.add(maskWing, browHighlight);
  }

  // Dual Rounded White Whisker Pads with black button nose
  makeMuzzleWhiskerPads(headGroup, 0.0, 0.21, 0.065, whiteMat, maskMat, true);

  // Triangular Raccoon Ears with white outer rim and black interior
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 10), greyMat);
    ear.rotation.z = sx * -0.25;
    ear.rotation.y = sx * 0.12;
    ear.position.set(sx * 0.17, 0.24, -0.01);
    const rim = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.19, 8), whiteMat);
    rim.position.set(0, -0.01, -0.005);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), maskMat);
    inner.position.set(0, 0, 0.015);
    ear.add(rim, inner);
    headGroup.add(ear);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.19, opts.eyeColor || "#38BDF8", 0.12, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.22, 0.07, 0.04);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 8), greyMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.16, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.16, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.15, 0.32, -0.06);
  const rightLegPivot = makeLimb(0.15, 0.32, -0.06);

  // Ringed Striped Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.24);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.40, 12), greyMat);
  tail.rotation.x = -Math.PI * 0.4;
  for (let r = -2; r <= 2; r += 2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 4, 12), maskMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, r * 0.06, 0);
    tail.add(ring);
  }
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 22. CUTE SHEEP (Puffy cloud-wool fleece, floppy ears)
// -------------------------------------------------------------
export function buildSheepRigData(opts: { fleeceColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const fleece = opts.fleeceColor || "#F8FAFC";
  const fleeceMat = sculptMat(fleece, 0.70, 0.0);
  const skinMat = sculptMat("#334155", 0.55, 0.02);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Puffy Cloud Wool Clusters
  const torso = new THREE.Group();
  torso.position.set(0, 0.50, 0);
  for (const [x, y, z, r] of [
    [0, 0, 0, 0.32],
    [-0.14, 0.08, 0, 0.20],
    [0.14, 0.08, 0, 0.20],
    [0, 0.12, -0.12, 0.22],
    [0, 0.12, 0.12, 0.22],
  ] as [number, number, number, number][]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), fleeceMat);
    puff.position.set(x, y, z);
    torso.add(puff);
  }
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 14), skinMat);
  headGroup.add(skull);

  // Sculpted Puffy Cloud-Wool Crown Cap
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.16, 0.02);
  for (const [cx, cy, cz, cr] of [
    [0, 0.04, 0, 0.11],
    [-0.08, 0.02, 0.02, 0.09],
    [0.08, 0.02, 0.02, 0.09],
    [0, 0.03, -0.07, 0.095],
    [-0.05, 0.05, 0.06, 0.08],
    [0.05, 0.05, 0.06, 0.08],
  ] as [number, number, number, number][]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), fleeceMat);
    puff.position.set(cx, cy, cz);
    crownGroup.add(puff);
  }
  headGroup.add(crownGroup);

  // Soft peach/cream lamb muzzle plate & black nose
  const peachMat = sculptMat("#FBCFE8", 0.6, 0.02);
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.09, 8, 10), skinMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, -0.01, 0.14);
  headGroup.add(muzzleBridge);

  const lambMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), peachMat);
  lambMuzzle.scale.set(0.9, 0.75, 1.15);
  lambMuzzle.position.set(0, -0.04, 0.18);
  headGroup.add(lambMuzzle);

  const blackNose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), sculptMat("#0F172A", 0.3, 0));
  blackNose.position.set(0, -0.025, 0.26);
  headGroup.add(blackNose);

  // Velvety Drooping Lamb Ears
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.17, 0.06, 0.02);
    earGroup.rotation.z = sx * -0.55;
    earGroup.rotation.x = 0.2;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), skinMat);
    earOuter.scale.set(1.0, 1.0, 0.5);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.11, 6), peachMat);
    earInner.position.set(0, 0, 0.01);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.06, 0.14, opts.eyeColor || "#0F172A", 0.10, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.16, 0.07, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 8), skinMat);
    leg.position.set(0, -0.16, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.14, 0.42, 0.10);
  const rightArmPivot = makeLeg(0.14, 0.42, 0.10);
  const leftLegPivot = makeLeg(-0.14, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.14, 0.38, -0.10);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 23. BABY GOAT (Horn nubs, playful chin beard)
// -------------------------------------------------------------
export function buildGoatRigData(opts: { coatColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#F1F5F9";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const hornMat = sculptMat("#B45309", 0.40, 0.05);
  const scale = opts.scale || 1.05;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), coatMat);
  torso.scale.set(0.9, 1.1, 1.15);
  torso.position.set(0, 0.50, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.14);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), coatMat);
  skull.scale.set(0.9, 1.0, 1.2);
  headGroup.add(skull);

  // Backward-Arched Ribbed Horns
  for (const sx of [-1, 1]) {
    const hornPts = [
      new THREE.Vector3(sx * 0.065, 0.16, 0.05),
      new THREE.Vector3(sx * 0.08, 0.26, 0.02),
      new THREE.Vector3(sx * 0.09, 0.30, -0.06),
    ];
    const horn = sculptTube(hornPts, 0.026, hornMat, 8);
    headGroup.add(horn);

    // Perky Outward Goat Ears
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.15, 0.12, -0.02);
    earGroup.rotation.z = sx * -Math.PI * 0.38;
    earGroup.rotation.x = -0.15;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 8), coatMat);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.10, 6), sculptMat("#FBCFE8", 0.6, 0));
    earInner.position.set(0, 0, 0.01);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Forehead hair tuft
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), coatMat);
  tuft.position.set(0, 0.16, 0.10);
  headGroup.add(tuft);

  // Slender Goat Muzzle Bridge & Cream Muzzle Dip
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 8, 12), coatMat);
  muzzleBridge.rotation.x = 1.15;
  muzzleBridge.position.set(0, 0.0, 0.15);
  headGroup.add(muzzleBridge);

  const muzzleMat = sculptMat("#FEF3C7", 0.6, 0.02);
  const goatMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), muzzleMat);
  goatMuzzle.scale.set(0.9, 0.75, 1.15);
  goatMuzzle.position.set(0, -0.04, 0.20);
  headGroup.add(goatMuzzle);

  // Nostril slits
  const nostrilMat = sculptMat("#78350F", 0.4, 0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.018, 0.010), nostrilMat);
    nostril.rotation.z = sx * 0.3;
    nostril.position.set(sx * 0.022, -0.03, 0.275);
    headGroup.add(nostril);
  }

  // Playful Sculpted Chin Beard Tuft
  const beardCurve = [
    new THREE.Vector3(0, -0.10, 0.21),
    new THREE.Vector3(0, -0.16, 0.23),
    new THREE.Vector3(0, -0.21, 0.26),
  ];
  const beard = sculptTube(beardCurve, 0.028, coatMat, 8);
  headGroup.add(beard);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#D97706", 0.10, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.18, 0.07, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.36, 8), coatMat);
    leg.position.set(0, -0.18, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.14, 0.44, 0.08);
  const rightArmPivot = makeLeg(0.14, 0.44, 0.08);
  const leftLegPivot = makeLeg(-0.14, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.14, 0.38, -0.10);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 24. BABY CAMEL (Desert hump, curved neck, camel muzzle)
// -------------------------------------------------------------
export function buildCamelRigData(opts: { coatColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const coat = opts.coatColor || "#D97706";
  const coatMat = sculptMat(coat, 0.55, 0.02);
  const scale = opts.scale || 1.15;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), coatMat);
  torso.scale.set(0.9, 1.1, 1.2);
  torso.position.set(0, 0.52, 0);

  // Camel Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), coatMat);
  hump.scale.set(0.85, 1.15, 0.9);
  hump.position.set(0, 0.30, -0.06);
  torso.add(hump);
  bodyGroup.add(torso);

  // Curved Camel Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.35, 12), coatMat);
  neck.position.set(0, 0.78, 0.14);
  neck.rotation.x = -0.28;
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.98, 0.22);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), coatMat);
  skull.scale.set(0.85, 0.95, 1.3);
  headGroup.add(skull);

  // Curly Wool Crown Tuft
  const tuftMat = sculptMat("#B45309", 0.7, 0.0);
  for (const [tx, ty, tz, tr] of [
    [0, 0.18, 0.04, 0.065],
    [-0.04, 0.16, 0.08, 0.05],
    [0.04, 0.16, 0.08, 0.05],
  ] as [number, number, number, number][]) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), tuftMat);
    tuft.position.set(tx, ty, tz);
    headGroup.add(tuft);
  }

  // Camel Muzzle Bridge & Split Drooping Upper Lip
  const muzzleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.14, 8, 12), coatMat);
  muzzleBridge.rotation.x = 1.1;
  muzzleBridge.position.set(0, -0.01, 0.18);
  headGroup.add(muzzleBridge);

  // Split upper lip pads (distinct camel philtrum)
  const lipMat = sculptMat("#FDE68A", 0.6, 0.02);
  const nostrilMat = sculptMat("#78350F", 0.5, 0.0);
  for (const sx of [-1, 1]) {
    const lipPad = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), lipMat);
    lipPad.scale.set(0.95, 1.15, 0.9);
    lipPad.position.set(sx * 0.042, -0.048, 0.25);
    headGroup.add(lipPad);

    // Slit nostril
    const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.012), nostrilMat);
    nostril.rotation.z = sx * 0.35;
    nostril.position.set(sx * 0.035, -0.035, 0.285);
    headGroup.add(nostril);

    // Cupped furry camel ears
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.14, 0.15, -0.06);
    earGroup.rotation.z = sx * -0.4;
    earGroup.rotation.x = -0.2;
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 8), coatMat);
    earOuter.scale.set(1.0, 1.0, 0.6);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 6), lipMat);
    earInner.position.set(0, 0, 0.01);
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Camel lower jaw chin
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), lipMat);
  chin.scale.set(0.9, 0.6, 1.1);
  chin.position.set(0, -0.09, 0.22);
  headGroup.add(chin);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#78350F", 0.11, 0.045);

  // Camel Long Eyelashes over lids
  const lashMat = sculptMat("#1E1B4B", 0.4, 0.0);
  for (const sx of [-1, 1]) {
    for (let l = -1; l <= 1; l++) {
      const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.001, 0.032, 4), lashMat);
      lash.rotation.x = -0.4;
      lash.rotation.z = sx * 0.3 + l * 0.2;
      lash.position.set(sx * 0.08 + l * 0.015, 0.17, 0.12);
      headGroup.add(lash);
    }
  }
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.20, 0.08, 0.04);

  const makeLeg = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.40, 10), coatMat);
    leg.position.set(0, -0.20, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLeg(-0.15, 0.44, 0.08);
  const rightArmPivot = makeLeg(0.15, 0.44, 0.08);
  const leftLegPivot = makeLeg(-0.15, 0.38, -0.10);
  const rightLegPivot = makeLeg(0.15, 0.38, -0.10);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.98, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 25. FUNNY CHICKEN / CHICK (Red comb, yellow down, chick feet)
// -------------------------------------------------------------
export function buildChickenRigData(opts: { featherColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const yellow = opts.featherColor || "#FACC15";
  const yellowMat = sculptMat(yellow, 0.55, 0.02);
  const redMat = sculptMat("#EF4444", 0.50, 0.0);
  const orangeMat = sculptMat("#F97316", 0.50, 0.0);
  const scale = opts.scale || 0.95;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), yellowMat);
  torso.scale.set(0.95, 1.15, 1.1);
  torso.position.set(0, 0.46, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), yellowMat);
  headGroup.add(skull);

  // Scalloped 4-Lobe Erect Red Crown Comb
  const combGroup = new THREE.Group();
  combGroup.position.set(0, 0.18, 0.02);
  for (let l = 0; l < 4; l++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.032 + (l === 1 || l === 2 ? 0.012 : 0), 10, 8), redMat);
    lobe.scale.set(0.35, 1.25, 0.85);
    lobe.position.set(0, 0.035 + (l === 1 || l === 2 ? 0.015 : 0), 0.06 - l * 0.045);
    combGroup.add(lobe);
  }
  headGroup.add(combGroup);

  // Beak & Nostrils
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.11, 8), orangeMat);
  beak.rotation.x = Math.PI * 0.54;
  beak.position.set(0, 0.015, 0.19);
  headGroup.add(beak);

  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 4), sculptMat("#9A3412", 0.5, 0));
    nostril.position.set(sx * 0.014, 0.035, 0.18);
    headGroup.add(nostril);

    // Dual Red Throat Wattles
    const wattle = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), redMat);
    wattle.rotation.x = -Math.PI * 0.15;
    wattle.scale.set(0.6, 1.0, 1.0);
    wattle.position.set(sx * 0.018, -0.055, 0.18);
    headGroup.add(wattle);

    // Puffy cheek tufts
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), yellowMat);
    cheek.scale.set(1.1, 0.8, 0.9);
    cheek.position.set(sx * 0.14, -0.01, 0.08);
    headGroup.add(cheek);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#0F172A", 0.10, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.18, 0.06, 0.04);

  const makeWing = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.20, 0.48, 0.02);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), yellowMat);
    wing.scale.set(0.35, 0.9, 1.1);
    p.add(wing);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeWing(-1);
  const rightArmPivot = makeWing(1);

  const makeFoot = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.10, 0.18, 0.06);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.14), orangeMat);
    p.add(foot);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeFoot(-1);
  const rightLegPivot = makeFoot(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.78, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 26. LITTLE OTTER (Whiskered muzzle, streamlined body, paddle tail)
// -------------------------------------------------------------
export function buildOtterRigData(opts: { furColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const fur = opts.furColor || "#78350F";
  const furMat = sculptMat(fur, 0.55, 0.02);
  const bellyMat = sculptMat("#FEF3C7", 0.60, 0.0);
  const scale = opts.scale || 1.05;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.52, 14), furMat);
  torso.position.set(0, 0.48, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.80, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), furMat);
  skull.scale.set(1.1, 0.9, 1.15);
  headGroup.add(skull);

  // Tiny flat otter ears set low and back
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), furMat);
    ear.scale.set(0.6, 1.0, 0.5);
    ear.position.set(sx * 0.19, 0.06, -0.05);
    headGroup.add(ear);
  }

  // Dual Chubby Cream Whisker Pads with black button nose & nostrils
  makeMuzzleWhiskerPads(headGroup, -0.015, 0.18, 0.065, bellyMat, sculptMat("#0F172A", 0.2, 0.1), true);

  // Cream Chin & Throat Bib
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bellyMat);
  chin.scale.set(1.1, 0.8, 1.0);
  chin.position.set(0, -0.075, 0.15);
  headGroup.add(chin);

  // Thin sculpted whisker hairs
  const whiskerMat = sculptMat("#F8FAFC", 0.4, 0.0);
  for (const sx of [-1, 1]) {
    for (let w = 0; w < 3; w++) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.003, 0.08, 4), whiskerMat);
      wh.rotation.z = sx * (1.25 + w * 0.2);
      wh.position.set(sx * (0.09 + w * 0.01), -0.015 + (w - 1) * 0.012, 0.22);
      headGroup.add(wh);
    }
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#0F172A", 0.11, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.18, 0.07, 0.04);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), furMat);
    leg.position.set(0, -0.09, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.16, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.16, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.16, 0.30, -0.08);
  const rightLegPivot = makeLimb(0.16, 0.30, -0.08);

  // Flat Swimming Paddle Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.38, -0.22);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.38, 10), furMat);
  tail.scale.set(1.4, 1.0, 0.45);
  tail.rotation.x = -Math.PI * 0.4;
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.80, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, tailGroup };
}

// -------------------------------------------------------------
// 27. BABY SEAL (Smooth white/grey teardrop body, flippers)
// -------------------------------------------------------------
export function buildSealRigData(opts: { skinColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#E2E8F0";
  const skinMat = sculptMat(skin, 0.45, 0.05);
  const scale = opts.scale || 1.05;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Teardrop seal body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), skinMat);
  torso.scale.set(0.9, 1.25, 1.05);
  torso.position.set(0, 0.48, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), skinMat);
  headGroup.add(skull);

  // Blubber neck/chin roll
  const neckRoll = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), skinMat);
  neckRoll.rotation.x = Math.PI * 0.45;
  neckRoll.position.set(0, -0.14, 0.02);
  headGroup.add(neckRoll);

  // Chubby baby seal snout & whisker pads
  const padMat = sculptMat("#FFFFFF", 0.6, 0.02);
  const noseMat = sculptMat("#0B0F19", 0.25, 0.12);
  makeMuzzleWhiskerPads(headGroup, -0.038, 0.17, 0.065, padMat, noseMat, false);

  // Heart-shaped black seal nose with nostrils
  const sealNose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), noseMat);
  sealNose.scale.set(1.2, 0.75, 0.7);
  sealNose.position.set(0, -0.012, 0.205);
  headGroup.add(sealNose);
  const nostrilMat = sculptMat("#020617", 0.3, 0.0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), nostrilMat);
    nostril.position.set(sx * 0.014, -0.016, 0.22);
    headGroup.add(nostril);

    // Fine white whisker strands
    for (const wy of [-0.01, 0.008]) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0012, 0.09, 4), sculptMat("#FFFFFF", 0.4, 0.1));
      whisker.rotation.z = sx * 1.45 + (wy * 3);
      whisker.rotation.y = sx * 0.3;
      whisker.position.set(sx * 0.08, -0.035 + wy, 0.18);
      headGroup.add(whisker);
    }
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#0F172A", 0.11, 0.055);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.18, 0.07, 0.04);

  // Side Flippers
  const makeFlipper = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.22, 0.44, 0.08);
    const flip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.22), skinMat);
    flip.rotation.z = sx * 0.4;
    p.add(flip);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeFlipper(-1);
  const rightArmPivot = makeFlipper(1);

  // Rear Flukes
  const makeFluke = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.10, 0.18, -0.16);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.18), skinMat);
    p.add(f);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeFluke(-1);
  const rightLegPivot = makeFluke(1);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh };
}

// -------------------------------------------------------------
// 28. RAINBOW PARROT (Hooked beak, rainbow wings, tail feathers)
// -------------------------------------------------------------
export function buildRainbowParrotRigData(opts: { eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const redMat = sculptMat("#EF4444", 0.55, 0.02);
  const blueMat = sculptMat("#0284C7", 0.55, 0.02);
  const yellowMat = sculptMat("#FACC15", 0.55, 0.02);
  const greenMat = sculptMat("#22C55E", 0.55, 0.02);
  const beakMat = sculptMat("#1E293B", 0.35, 0.05);
  const scale = opts.scale || 1.0;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Red body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), redMat);
  torso.scale.set(0.9, 1.2, 1.0);
  torso.position.set(0, 0.48, 0);
  bodyGroup.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), redMat);
  headGroup.add(skull);

  // White Macaw Bare Facial Eye Skin Patches
  const eyePatchMat = sculptMat("#FFFFFF", 0.5, 0.0);
  for (const sx of [-1, 1]) {
    const eyePatch = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), eyePatchMat);
    eyePatch.scale.set(0.9, 1.15, 0.35);
    eyePatch.position.set(sx * 0.09, 0.06, 0.14);
    eyePatch.rotation.y = sx * 0.35;
    headGroup.add(eyePatch);

    // Cheek feather ruff
    const cheekFeather = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), yellowMat);
    cheekFeather.rotation.z = sx * -1.2;
    cheekFeather.position.set(sx * 0.17, -0.04, 0.08);
    headGroup.add(cheekFeather);
  }

  // Hooked Macaw Beak (Sculpted Ivory Culmen with Dark Mandible)
  const culmenMat = sculptMat("#FEF3C7", 0.35, 0.04);
  const cereMat = sculptMat("#F8FAFC", 0.45, 0.0);
  // Cere at base
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), cereMat);
  cere.scale.set(1.1, 0.65, 0.8);
  cere.position.set(0, 0.06, 0.18);
  headGroup.add(cere);

  // Overhanging hooked upper culmen
  const topBeak = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.15, 12), culmenMat);
  topBeak.rotation.x = Math.PI * 0.68;
  topBeak.position.set(0, 0.015, 0.21);
  headGroup.add(topBeak);

  // Lower black mandible
  const botBeak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 10), beakMat);
  botBeak.rotation.x = Math.PI * 0.42;
  botBeak.position.set(0, -0.04, 0.20);
  headGroup.add(botBeak);

  // Dynamic Multi-Color Feather Crest
  const crestColors = [yellowMat, blueMat, redMat, yellowMat, greenMat];
  for (let c = 0; c < 5; c++) {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13 + c * 0.02, 6), crestColors[c]);
    plume.rotation.x = -0.30 - c * 0.14;
    plume.rotation.z = (c % 2 === 0 ? 1 : -1) * 0.08;
    plume.position.set(0, 0.18 + c * 0.015, 0.04 - c * 0.045);
    headGroup.add(plume);
  }

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.08, 0.14, opts.eyeColor || "#0F172A", 0.11, 0.045);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.06, 0.18, 0.06, 0.04);

  // Articulated Rainbow Wings (Red, Yellow, Blue, Green layers)
  const makeRainbowWing = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.20, 0.52, 0.02);
    const w1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), redMat);
    w1.scale.set(1.0, 1.0, 0.35);
    w1.position.set(0, -0.10, 0);
    const w2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.20, 4, 8), yellowMat);
    w2.scale.set(1.0, 1.0, 0.35);
    w2.position.set(0, -0.12, 0.02);
    const w3 = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 4, 8), blueMat);
    w3.scale.set(1.0, 1.0, 0.35);
    w3.position.set(0, -0.14, 0.04);
    p.add(w1, w2, w3);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeRainbowWing(-1);
  const rightArmPivot = makeRainbowWing(1);

  const makeClaw = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx * 0.09, 0.18, 0.06);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), beakMat);
    p.add(claw);
    bodyGroup.add(p);
    return p;
  };
  const leftLegPivot = makeClaw(-1);
  const rightLegPivot = makeClaw(1);

  // Long Rainbow Tail Feathers
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.36, -0.18);
  const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.45, 8), blueMat);
  tail1.rotation.x = -Math.PI * 0.35;
  const tail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.38, 8), greenMat);
  tail2.rotation.x = -Math.PI * 0.38;
  tailGroup.add(tail1, tail2);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.82, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, wingsGroup: bodyGroup, tailGroup };
}

// -------------------------------------------------------------
// 29. MAGICAL DRAGON (Wings, horns, dorsal scales, spade tail)
// -------------------------------------------------------------
export function buildDragonRigData(opts: { skinColor?: string; eyeColor?: string; scale?: number } = {}): AnimalRigResult {
  const skin = opts.skinColor || "#8B5CF6";
  const skinMat = sculptMat(skin, 0.55, 0.02);
  const bellyMat = sculptMat("#F472B6", 0.60, 0.0);
  const goldMat = sculptMat("#FACC15", 0.30, 0.1);
  const scale = opts.scale || 1.1;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), skinMat);
  torso.scale.set(0.95, 1.15, 1.05);
  torso.position.set(0, 0.50, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), bellyMat);
  belly.scale.set(0.85, 1.0, 0.75);
  belly.position.set(0, 0.48, 0.12);
  bodyGroup.add(torso, belly);

  // Dorsal Spines
  for (let s = -2; s <= 2; s++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), goldMat);
    spine.position.set(0, 0.54, s * 0.08);
    bodyGroup.add(spine);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), skinMat);
  skull.scale.set(0.95, 0.95, 1.2);
  headGroup.add(skull);

  // Arched Curved Golden Dragon Horns
  for (const sx of [-1, 1]) {
    const hornCurve = [
      new THREE.Vector3(sx * 0.08, 0.16, 0.02),
      new THREE.Vector3(sx * 0.13, 0.28, -0.03),
      new THREE.Vector3(sx * 0.16, 0.35, -0.12),
    ];
    const horn = sculptTube(hornCurve, 0.032, goldMat, 8);
    headGroup.add(horn);

    // Temple Winglet Horn / Frill
    const templeFrill = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 5), goldMat);
    templeFrill.rotation.z = sx * -1.2;
    templeFrill.rotation.x = -0.3;
    templeFrill.position.set(sx * 0.18, 0.08, -0.04);
    headGroup.add(templeFrill);

    // Armored Brow Ridge
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.10), goldMat);
    brow.rotation.z = sx * 0.2;
    brow.position.set(sx * 0.11, 0.13, 0.10);
    headGroup.add(brow);

    // Flared Dragon Nostril
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), sculptMat("#4C1D95", 0.5, 0));
    nostril.position.set(sx * 0.045, 0.02, 0.28);
    headGroup.add(nostril);
  }

  // Golden Nasal Snout Horn
  const snoutHorn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), goldMat);
  snoutHorn.rotation.x = -0.35;
  snoutHorn.position.set(0, 0.07, 0.25);
  headGroup.add(snoutHorn);

  // Golden Chin Barb / Spike
  const chinSpike = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.065, 5), goldMat);
  chinSpike.rotation.x = Math.PI * 0.8;
  chinSpike.position.set(0, -0.11, 0.18);
  headGroup.add(chinSpike);

  const { leftLid, rightLid } = makeAnimalEyes(headGroup, 0.09, 0.16, opts.eyeColor || "#F59E0B", 0.12, 0.05);
  const { mouthOpenGroup, mouthSmileMesh } = makeAnimalMouth(headGroup, -0.08, 0.20, 0.09, 0.05);

  const makeLimb = (x: number, y: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 8), skinMat);
    leg.position.set(0, -0.11, 0);
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeLimb(-0.16, 0.44, 0.08);
  const rightArmPivot = makeLimb(0.16, 0.44, 0.08);
  const leftLegPivot = makeLimb(-0.16, 0.34, -0.06);
  const rightLegPivot = makeLimb(0.16, 0.34, -0.06);

  // Dragon Wings
  const wingsGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.02), bellyMat);
    wing.position.set(sx * 0.22, 0.58, -0.12);
    wing.rotation.y = sx * 0.4;
    wingsGroup.add(wing);
  }
  bodyGroup.add(wingsGroup);

  // Spade Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.24);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.38, 8), skinMat);
  tail.rotation.x = -Math.PI * 0.4;
  const spade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), goldMat);
  spade.position.set(0, 0.20, 0);
  tail.add(spade);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  return { root, bodyGroup, headGroup, defaultHeadY: 0.84, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, leftEyelid: leftLid, rightEyelid: rightLid, mouthOpenGroup, mouthSmileMesh, wingsGroup, tailGroup };
}
