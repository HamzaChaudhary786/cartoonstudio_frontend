import * as THREE from "three";
import { MicroAction } from "@/types/studio";
import { resolveNovel3DProp } from "./threeAssetResolver";
import {
  buildChameleonRigData,
  buildHorseRigData,
  sculptMat,
  sculptTube,
} from "./threeCharacterSculpt";

export interface MagicTreeRig {
  group: THREE.Group;
  doorwayGlow: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  auraLights: THREE.Mesh[];
}

export interface BeatProps3D {
  group: THREE.Group;
  envType?: string;
  easelGroup?: THREE.Group;
  goldenBoxGroup?: THREE.Group;
  goldenBoxLid?: THREE.Group;
  heroCrystalGroup?: THREE.Group;
  goldenFlowerGroup?: THREE.Group;
  skyBeam?: THREE.Group;
  skyBeamRings: THREE.Mesh[];
  magicTreeRig?: MagicTreeRig;
  bridgePlanks: THREE.Mesh[];
  magicBranch?: THREE.Group;
  hairLasso?: THREE.Mesh;
  bloomFlowers: THREE.Group[];
  goldenAuraDome?: THREE.Mesh;
  burstButterflies: THREE.Group[];
  worldMaximus?: ReturnType<typeof buildHorseRigData>;
  shoulderPascal?: ReturnType<typeof buildChameleonRigData>;
  skyLanterns: THREE.Group[];
  moonHalo?: THREE.Mesh;
  goldenKeyGroup?: THREE.Group;
  bananaShoesGroup?: THREE.Group;
  shadowBeastRig?: THREE.Group;
  shadowBeastEyes?: THREE.Mesh[];
  goldenShieldSphere?: THREE.Mesh;
  hologramCrystalGroup?: THREE.Group;
  floatingCastleProp?: THREE.Group;
  stoneTowerStructure?: THREE.Group;
  towerWindowSill?: THREE.Mesh;
  towerAnchorRing?: THREE.Mesh;
  climbingRopeGroup?: THREE.Group;
  ropeHookMesh?: THREE.Mesh;
  ropeSplineMesh?: THREE.Mesh;
  castleArchwayDoorGroup?: THREE.Group;
  castleDoorPivot?: THREE.Group;

  // Leo & Aria - Lost Rainbow Adventure Props
  riverSteppingStonesGroup?: THREE.Group;
  steppingStones?: THREE.Mesh[];
  riverWaterMesh?: THREE.Mesh;
  waterSmileyGroup?: THREE.Group;
  candyForestBlockedGroup?: THREE.Group;
  fallenLogGroup?: THREE.Group;
  goldenPuzzleDoorGroup?: THREE.Group;
  puzzleDoorLeftPivot?: THREE.Group;
  puzzleDoorRightPivot?: THREE.Group;
  puzzleKeyFlower?: THREE.Mesh;
  puzzleKeyCrystal?: THREE.Mesh;
  puzzleKeyStar?: THREE.Mesh;
  shadowCreatureGroup?: THREE.Group;
  shadowCreatureRig?: THREE.Group;
  shadowCreatureEyes?: THREE.Mesh[];
  rainbowHeartMesh?: THREE.Mesh;
  rainbowAltarBeamGroup?: THREE.Group;
  rainbowAltarMachine?: THREE.Group;
  rainbowSkyBeamMesh?: THREE.Mesh;
  rainbowBeamRings?: THREE.Mesh[];
  villageRainbowGroup?: THREE.Group;
  skyRainbowArch?: THREE.Group;
  flyingKiteGroup?: THREE.Group;
  butterflyMessenger?: THREE.Group;
  rainbowBubbleParticles?: THREE.Mesh[];

  // The Little Lion Adventure Props & Environments
  forestForkPathGroup?: THREE.Group;
  forkSignpost?: THREE.Group;
  rockPerchMesh?: THREE.Mesh;
  forestFallenLogGroup?: THREE.Group;
  obstacleFallenLog?: THREE.Group;
  trappedCageHollow?: THREE.Mesh;
  magicalWaterfallGroup?: THREE.Group;
  waterfallCascadeMesh?: THREE.Mesh;
  waterfallPondMesh?: THREE.Mesh;
  waterfallRainbowArch?: THREE.Group;
  flowerMeadowGroup?: THREE.Group;
  meadowButterflies?: THREE.Group[];
  sunsetHillGroup?: THREE.Group;
  sunsetKnollMesh?: THREE.Mesh;
  volcanoIslandGroup?: THREE.Group;
  volcanoLavaCrater?: THREE.Mesh;
  volcanoSmokePuffs?: THREE.Mesh[];
  volcanoLavaStreams?: THREE.Mesh[];
  novelProps?: THREE.Group[];
  novelRoadsideProps?: THREE.Group[];
}

function createSunsetCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0.0, "#4338CA");
  grad.addColorStop(0.42, "#EC4899");
  grad.addColorStop(0.75, "#FB923C");
  grad.addColorStop(1.0, "#FDE047");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);

  // Glowing painted sun
  ctx.beginPath();
  ctx.arc(128, 108, 30, 0, Math.PI * 2);
  ctx.fillStyle = "#FEF08A";
  ctx.fill();

  // Rolling painted silhouette hills & lanterns
  ctx.fillStyle = "#312E81";
  ctx.beginPath();
  ctx.moveTo(0, 192);
  ctx.lineTo(0, 146);
  ctx.quadraticCurveTo(64, 118, 130, 144);
  ctx.quadraticCurveTo(195, 166, 256, 134);
  ctx.lineTo(256, 192);
  ctx.closePath();
  ctx.fill();

  // Tiny painted palace spire & floating lanterns
  ctx.fillStyle = "#1E1B4B";
  ctx.fillRect(190, 96, 18, 52);
  ctx.beginPath();
  ctx.moveTo(186, 96);
  ctx.lineTo(199, 68);
  ctx.lineTo(212, 96);
  ctx.fill();

  for (const [lx, ly] of [
    [54, 48],
    [88, 62],
    [164, 52],
    [212, 42],
  ]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#FDE047";
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeButterflyMesh(color: string): THREE.Group {
  const bf = new THREE.Group();
  const wMat = sculptMat(color, 0.18, 0.08, color, 1.1, true, 0.92);
  for (const sx of [-1, 1]) {
    const upperW = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), wMat);
    upperW.scale.set(1.3, 0.95, 0.08);
    upperW.position.set(sx * 0.065, 0.03, 0);
    const lowerW = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), wMat);
    lowerW.scale.set(1.1, 0.85, 0.08);
    lowerW.position.set(sx * 0.05, -0.04, 0);
    bf.add(upperW, lowerW);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.08, 4, 6), sculptMat("#FEF08A", 0.2, 0.1, "#FEF08A", 0.8));
  bf.add(body);
  return bf;
}

/**
 * Builds stylized Disney/Pixar Stone Tower with window sill at Y=8.12 and iron anchor ring at Y=8.55.
 */
function buildStoneTowerStructure(): {
  group: THREE.Group;
  windowSill: THREE.Mesh;
  anchorRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "StoneTowerStructure";
  group.position.set(0, 0, -1.8);

  // Tower masonry shaft (tapered cylinder: radius 2.5 at top, 3.1 at base, height 14)
  const shaftGeo = new THREE.CylinderGeometry(2.5, 3.1, 14, 24);
  const stoneMat = sculptMat("#64748B", 0.85, 0.08);
  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.position.y = 7.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Decorative stone bands at intervals
  for (const by of [2.8, 6.0, 9.8, 13.8]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.55 + (14 - by) * 0.04, 0.12, 8, 24),
      sculptMat("#475569", 0.75, 0.12)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = by;
    group.add(ring);
  }

  // Fairytale conical slate roof on top
  const roofGeo = new THREE.ConeGeometry(3.2, 5.0, 24);
  const roofMat = sculptMat("#4F46E5", 0.55, 0.1);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 16.5;
  roof.castShadow = true;
  group.add(roof);

  // Rapunzel's arched window balcony sill at Y=8.12, facing Z+
  const sillGeo = new THREE.BoxGeometry(1.6, 0.22, 0.85);
  const sillMat = sculptMat("#E2E8F0", 0.65, 0.1);
  const windowSill = new THREE.Mesh(sillGeo, sillMat);
  windowSill.position.set(0, 8.12, 2.52);
  windowSill.castShadow = true;
  group.add(windowSill);

  // Window frame & arch lintel
  const archFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.12, 10, 20, Math.PI),
    sculptMat("#334155", 0.6, 0.2)
  );
  archFrame.position.set(0, 9.2, 2.45);
  group.add(archFrame);

  // Window warm interior glowing opening
  const interiorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.0),
    sculptMat("#FEF08A", 0.3, 0.0, "#F59E0B", 1.8)
  );
  interiorGlow.position.set(0, 8.8, 2.38);
  group.add(interiorGlow);

  // Sturdy iron anchor ring right above window sill (Y=8.55) for rope/grappling hook
  const ringGeo = new THREE.TorusGeometry(0.18, 0.04, 8, 16);
  const ironMat = sculptMat("#1E293B", 0.4, 0.8, "#64748B", 0.2);
  const anchorRing = new THREE.Mesh(ringGeo, ironMat);
  anchorRing.position.set(0, 8.55, 2.52);
  anchorRing.rotation.y = Math.PI / 2;
  group.add(anchorRing);

  // Ivy vines climbing the stone base
  for (let v = 0; v < 4; v++) {
    const vineAngle = -0.4 + v * 0.28;
    const vineRadius = 2.85;
    const vineGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(vineAngle) * vineRadius, 0.1, Math.cos(vineAngle) * vineRadius),
        new THREE.Vector3(Math.sin(vineAngle + 0.1) * (vineRadius - 0.1), 3.2, Math.cos(vineAngle + 0.1) * (vineRadius - 0.1)),
        new THREE.Vector3(Math.sin(vineAngle - 0.08) * (vineRadius - 0.2), 6.5, Math.cos(vineAngle - 0.08) * (vineRadius - 0.2)),
        new THREE.Vector3(Math.sin(vineAngle) * 2.55, 8.0, Math.cos(vineAngle) * 2.55),
      ]),
      24,
      0.045,
      6,
      false
    );
    const vineMesh = new THREE.Mesh(vineGeo, sculptMat("#166534", 0.7, 0.05));
    group.add(vineMesh);
  }

  return { group, windowSill, anchorRing };
}

/**
 * Builds braided climbing rope and bronze 3-pronged grappling hook anchor.
 */
function buildClimbingRopeGroup(): {
  group: THREE.Group;
  hookMesh: THREE.Mesh;
  splineMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "ClimbingRopeGroup";

  // Heavy bronze grappling hook anchor
  const hookMat = sculptMat("#D97706", 0.35, 0.65, "#F59E0B", 0.25);
  const hookStem = new THREE.CylinderGeometry(0.04, 0.04, 0.32, 10);
  const hookMesh = new THREE.Mesh(hookStem, hookMat);
  hookMesh.position.set(0, 8.55, 2.52);

  // 3 curved prongs on hook
  for (let i = 0; i < 3; i++) {
    const prong = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI * 0.75),
      hookMat
    );
    prong.rotation.z = (i * Math.PI * 2) / 3;
    prong.position.y = 0.08;
    hookMesh.add(prong);
  }
  group.add(hookMesh);

  // Braided climbing rope running from ground Y=0.2 to hook at Y=8.55
  const ropeCurve = new THREE.LineCurve3(
    new THREE.Vector3(0, 0.2, 0.6),
    new THREE.Vector3(0, 8.55, 2.52)
  );
  const ropeGeo = new THREE.TubeGeometry(ropeCurve, 32, 0.035, 8, false);
  const ropeMat = sculptMat("#B45309", 0.8, 0.1);
  const splineMesh = new THREE.Mesh(ropeGeo, ropeMat);
  group.add(splineMesh);

  return { group, hookMesh, splineMesh };
}

/**
 * Builds stone archway with rotating medieval wooden doors on hinge pivot.
 */
function buildCastleArchwayDoorGroup(): {
  group: THREE.Group;
  doorPivot: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = "CastleArchwayDoorGroup";
  group.position.set(0, 0, -1.2);

  // Stone arch masonry frame
  const frameMat = sculptMat("#334155", 0.8, 0.1);
  const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.6), frameMat);
  leftCol.position.set(-1.45, 1.9, 0);
  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.6), frameMat);
  rightCol.position.set(1.45, 1.9, 0);
  const topArch = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.55, 0.65), frameMat);
  topArch.position.set(0, 4.0, 0);
  group.add(leftCol, rightCol, topArch);

  // Rotating hinge pivot at left column edge (-1.22, 0, 0)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.22, 0, 0);

  // Medieval heavy wooden doors attached to pivot
  const doorMat = sculptMat("#78350F", 0.75, 0.15);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.12), doorMat);
  doorPanel.position.set(1.2, 1.8, 0); // centered relative to hinge
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);

  // Iron hinge straps and handle ring
  const ironMat = sculptMat("#1E293B", 0.4, 0.7);
  for (const hy of [0.8, 2.8]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.16), ironMat);
    strap.position.set(0.9, hy, 0);
    doorPivot.add(strap);
  }
  const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12), ironMat);
  handleRing.position.set(2.1, 1.8, 0.08);
  doorPivot.add(handleRing);

  group.add(doorPivot);
  return { group, doorPivot };
}

/**
 * 1. River with Sparkling Water & 5 Floating Stepping Stones
 */
function buildRiverSteppingStonesGroup(): {
  group: THREE.Group;
  steppingStones: THREE.Mesh[];
  riverWaterMesh: THREE.Mesh;
  waterSmileyGroup: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = "RiverSteppingStonesGroup";
  group.position.set(0, 0, 0);

  // Sparkling river water bed (width 16, length 4.5)
  const waterGeo = new THREE.PlaneGeometry(16, 4.2, 24, 8);
  const waterMat = sculptMat("#0284C7", 0.08, 0.45, "#38BDF8", 0.95, true, 0.88);
  const riverWaterMesh = new THREE.Mesh(waterGeo, waterMat);
  riverWaterMesh.rotation.x = -Math.PI / 2;
  riverWaterMesh.position.set(0, 0.04, 0);
  group.add(riverWaterMesh);

  // Riverbanks with lush grass trims
  const bankMat = sculptMat("#16A34A", 0.75, 0.05);
  for (const bz of [-2.2, 2.2]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.22, 0.65), bankMat);
    bank.position.set(0, 0.08, bz);
    group.add(bank);
  }

  // 5 Rounded 3D Stepping Stones across the water
  const stoneMat = sculptMat("#64748B", 0.65, 0.2, "#94A3B8", 0.35);
  const steppingStones: THREE.Mesh[] = [];
  const stoneXs = [-2.2, -1.1, 0.0, 1.1, 2.2];
  const stoneColors = ["#F43F5E", "#F59E0B", "#10B981", "#06B6D4", "#8B5CF6"];

  stoneXs.forEach((sx, idx) => {
    const stoneG = new THREE.CylinderGeometry(0.42, 0.48, 0.22, 16);
    const stone = new THREE.Mesh(stoneG, stoneMat);
    stone.position.set(sx, 0.11, (idx % 2 === 1 ? -0.15 : 0.15));
    stone.receiveShadow = true;

    // Glowing colorful crystal trim on stone rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.04, 8, 16),
      sculptMat(stoneColors[idx], 0.2, 0.1, stoneColors[idx], 1.2)
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.08;
    stone.add(rim);

    group.add(stone);
    steppingStones.push(stone);
  });

  // Friendly water face (smiling eyes and mouth formed on water)
  const waterSmileyGroup = new THREE.Group();
  waterSmileyGroup.position.set(0, 0.06, -0.65);
  const eyeMat = sculptMat("#FFFFFF", 0.1, 0.1, "#67E8F9", 1.8);
  for (const ex of [-0.28, 0.28]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), eyeMat);
    eye.position.set(ex, 0, 0);
    waterSmileyGroup.add(eye);
  }
  const smileCurve = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.028, 6, 16, Math.PI),
    eyeMat
  );
  smileCurve.rotation.x = Math.PI / 2;
  smileCurve.rotation.z = Math.PI;
  smileCurve.position.set(0, 0, 0.12);
  waterSmileyGroup.add(smileCurve);
  group.add(waterSmileyGroup);

  return { group, steppingStones, riverWaterMesh, waterSmileyGroup };
}

/**
 * 2. Candy Forest with Fallen Tree Log Blocking Forest Bridge
 */
function buildCandyForestBlockedGroup(): {
  group: THREE.Group;
  fallenLogGroup: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = "CandyForestBlockedGroup";
  group.position.set(0, 0, 0);

  // Wooden bridge floor across stream
  const bridgeMat = sculptMat("#92400E", 0.78, 0.12);
  for (let b = 0; b < 9; b++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 2.6), bridgeMat);
    plank.position.set((b - 4) * 0.62, 0.16, 0);
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Giant Candy Cane Spiral Trees on sides
  const candyPoles = [-3.8, 3.8];
  candyPoles.forEach((cx) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.35, 4.2, 16),
      sculptMat("#F43F5E", 0.3, 0.1, "#FB7185", 0.4)
    );
    trunk.position.set(cx, 2.1, -1.8);
    const foliage = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.45, 12, 24),
      sculptMat("#EC4899", 0.25, 0.1, "#F472B6", 0.8)
    );
    foliage.rotation.x = Math.PI / 2;
    foliage.position.y = 2.2;
    trunk.add(foliage);
    group.add(trunk);
  });

  // Glowing Polka-dot Mushrooms
  const shroomColors = ["#A855F7", "#EC4899", "#38BDF8"];
  [-2.2, 2.4, -1.5].forEach((sx, idx) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.65, 10), sculptMat("#F8FAFC", 0.5, 0));
    stem.position.set(sx, 0.32, -1.2);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      sculptMat(shroomColors[idx], 0.2, 0.1, shroomColors[idx], 1.2)
    );
    cap.position.y = 0.32;
    stem.add(cap);
    group.add(stem);
  });

  // Fallen heavy tree log blocking bridge
  const fallenLogGroup = new THREE.Group();
  fallenLogGroup.position.set(0, 0.35, 0);
  const logMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 3.2, 14),
    sculptMat("#78350F", 0.82, 0.1)
  );
  logMesh.rotation.z = Math.PI / 2;
  logMesh.castShadow = true;
  fallenLogGroup.add(logMesh);

  // Small branches on log
  for (const bx of [-0.85, 0.0, 0.85]) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8),
      sculptMat("#92400E", 0.85, 0)
    );
    branch.position.set(bx, 0.28, 0.25);
    branch.rotation.x = 0.45;
    branch.rotation.z = bx * 0.3;
    fallenLogGroup.add(branch);
  }
  group.add(fallenLogGroup);

  // 2 cute rabbit observers
  for (const rx of [-2.6, 2.8]) {
    const bunny = new THREE.Group();
    bunny.position.set(rx, 0.24, -0.6);
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sculptMat("#FFFFFF", 0.8, 0));
    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sculptMat("#FFFFFF", 0.8, 0));
    bHead.position.set(0, 0.24, 0.08);
    for (const ex of [-0.06, 0.06]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 6), sculptMat("#FED7AA", 0.6, 0));
      ear.position.set(ex, 0.16, 0);
      bHead.add(ear);
    }
    bunny.add(bBody, bHead);
    bunny.rotation.y = rx < 0 ? 0.6 : -0.6;
    group.add(bunny);
  }

  return { group, fallenLogGroup };
}

/**
 * 3. Golden Puzzle Door & 3 Magical Color Keys (Red Flower, Blue Crystal, Yellow Star)
 */
function buildGoldenPuzzleDoorGroup(): {
  group: THREE.Group;
  puzzleDoorLeftPivot: THREE.Group;
  puzzleDoorRightPivot: THREE.Group;
  puzzleKeyFlower: THREE.Mesh;
  puzzleKeyCrystal: THREE.Mesh;
  puzzleKeyStar: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "GoldenPuzzleDoorGroup";
  group.position.set(0, 0, -1.8);

  // Grand ornate golden stone portal arch
  const portalMat = sculptMat("#334155", 0.75, 0.2, "#F59E0B", 0.2);
  const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 0.8), portalMat);
  leftCol.position.set(-2.2, 2.6, 0);
  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 0.8), portalMat);
  rightCol.position.set(2.2, 2.6, 0);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 0.85), portalMat);
  archTop.position.set(0, 5.2, 0);
  group.add(leftCol, rightCol, archTop);

  // Left & Right door wings on rotating pivots
  const goldDoorMat = sculptMat("#D97706", 0.35, 0.65, "#FBBF24", 0.6);

  const puzzleDoorLeftPivot = new THREE.Group();
  puzzleDoorLeftPivot.position.set(-1.85, 0, 0);
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 4.7, 0.14), goldDoorMat);
  leftWing.position.set(0.92, 2.35, 0);
  puzzleDoorLeftPivot.add(leftWing);

  const puzzleDoorRightPivot = new THREE.Group();
  puzzleDoorRightPivot.position.set(1.85, 0, 0);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 4.7, 0.14), goldDoorMat);
  rightWing.position.set(-0.92, 2.35, 0);
  puzzleDoorRightPivot.add(rightWing);

  group.add(puzzleDoorLeftPivot, puzzleDoorRightPivot);

  // 3 Key Indentations on the door center (Flower, Star, Crystal)
  const socketMat = sculptMat("#1E293B", 0.5, 0.5, "#F59E0B", 0.3);
  [-0.65, 0.0, 0.65].forEach((sx) => {
    const socket = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 16), socketMat);
    socket.position.set(sx, 2.4, 0.08);
    group.add(socket);
  });

  // 3 Floating Pedestals with keys
  const pedMat = sculptMat("#475569", 0.8, 0.1);
  const pedPositions = [
    { x: -1.4, z: 1.4 },
    { x: 0.0, z: 1.6 },
    { x: 1.4, z: 1.4 },
  ];
  pedPositions.forEach((pos) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.95, 12), pedMat);
    ped.position.set(pos.x, 0.48, pos.z);
    group.add(ped);
  });

  // Key 1: Red Glowing Magical Flower
  const puzzleKeyFlower = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.22, 0),
    sculptMat("#EF4444", 0.12, 0.15, "#F87171", 1.8)
  );
  puzzleKeyFlower.position.set(-1.4, 1.25, 1.4);
  group.add(puzzleKeyFlower);

  // Key 2: Yellow Shining Star
  const puzzleKeyStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    sculptMat("#FBBF24", 0.1, 0.1, "#FDE047", 1.9)
  );
  puzzleKeyStar.position.set(0.0, 1.28, 1.6);
  group.add(puzzleKeyStar);

  // Key 3: Blue Sparkling Crystal
  const puzzleKeyCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    sculptMat("#3B82F6", 0.1, 0.15, "#60A5FA", 1.8)
  );
  puzzleKeyCrystal.scale.set(0.85, 1.35, 0.85);
  puzzleKeyCrystal.position.set(1.4, 1.25, 1.4);
  group.add(puzzleKeyCrystal);

  return {
    group,
    puzzleDoorLeftPivot,
    puzzleDoorRightPivot,
    puzzleKeyFlower,
    puzzleKeyCrystal,
    puzzleKeyStar,
  };
}

/**
 * 4. Cute Stylized 3D Shadow Creature holding Glowing 3D Rainbow Heart
 */
function buildShadowCreatureGroup(): {
  group: THREE.Group;
  shadowCreatureRig: THREE.Group;
  shadowCreatureEyes: THREE.Mesh[];
  rainbowHeartMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "ShadowCreatureGroup";
  group.position.set(0, 0, 0.15);

  const shadowCreatureRig = new THREE.Group();
  shadowCreatureRig.position.set(0, 0.45, 0);

  // Cute smooth dark obsidian body
  const shadowMat = sculptMat("#0F172A", 0.45, 0.1, "#6D28D9", 0.25);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), shadowMat);
  body.scale.set(1.0, 1.15, 0.95);
  shadowCreatureRig.add(body);

  // Head with 2 cute curved shadow hornlets
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), shadowMat);
  head.position.set(0, 0.42, 0.05);
  for (const hx of [-0.14, 0.14]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), shadowMat);
    horn.position.set(hx, 0.25, -0.05);
    horn.rotation.z = hx < 0 ? -0.35 : 0.35;
    head.add(horn);
  }

  // Large expressive glowing golden anime eyes
  const eyeMat = sculptMat("#FFFFFF", 0.1, 0.0, "#FEF08A", 2.2);
  const shadowCreatureEyes: THREE.Mesh[] = [];
  for (const ex of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeMat);
    eye.scale.set(0.85, 1.35, 0.4);
    eye.position.set(ex, 0.04, 0.25);
    head.add(eye);
    shadowCreatureEyes.push(eye);
  }
  shadowCreatureRig.add(head);

  // Tiny shadow hands holding the Rainbow Heart
  const handMat = sculptMat("#1E1B4B", 0.5, 0.1);
  for (const hx of [-0.22, 0.22]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), handMat);
    hand.position.set(hx, 0.16, 0.24);
    shadowCreatureRig.add(hand);
  }

  // Faceted 3D Rainbow Heart held in hands
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.18);
  heartShape.bezierCurveTo(0, 0.32, 0.22, 0.44, 0.36, 0.3);
  heartShape.bezierCurveTo(0.48, 0.16, 0.32, -0.08, 0, -0.28);
  heartShape.bezierCurveTo(-0.32, -0.08, -0.48, 0.16, -0.36, 0.3);
  heartShape.bezierCurveTo(-0.22, 0.44, 0, 0.32, 0, 0.18);

  const extrudeSettings = {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  };
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
  heartGeo.center();
  const rainbowHeartMesh = new THREE.Mesh(
    heartGeo,
    sculptMat("#EC4899", 0.15, 0.2, "#F472B6", 1.8)
  );
  rainbowHeartMesh.scale.setScalar(0.75);
  rainbowHeartMesh.position.set(0, 0.18, 0.34);
  shadowCreatureRig.add(rainbowHeartMesh);

  group.add(shadowCreatureRig);

  return { group, shadowCreatureRig, shadowCreatureEyes, rainbowHeartMesh };
}

/**
 * 5. Golden Altar Machine with Giant Vertical 7-Color Rainbow Sky Beam
 */
function buildRainbowAltarBeamGroup(): {
  group: THREE.Group;
  rainbowAltarMachine: THREE.Group;
  rainbowSkyBeamMesh: THREE.Mesh;
  rainbowBeamRings: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = "RainbowAltarBeamGroup";
  group.position.set(0, 0, -0.8);

  // Stepped golden circular altar machine
  const goldAltarMat = sculptMat("#D97706", 0.3, 0.7, "#FBBF24", 0.6);
  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.32, 24), goldAltarMat);
  baseStep.position.y = 0.16;
  const topAltar = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.65, 20), goldAltarMat);
  topAltar.position.y = 0.62;

  const rainbowAltarMachine = new THREE.Group();
  rainbowAltarMachine.add(baseStep, topAltar);
  group.add(rainbowAltarMachine);

  // Massive vertical cylindrical 7-color rainbow beam (from Y=0.8 to Y=40)
  const beamGeo = new THREE.CylinderGeometry(1.4, 1.8, 38, 32, 1, true);
  const rainbowColors = ["#EF4444", "#F97316", "#FBBF24", "#10B981", "#06B6D4", "#3B82F6", "#8B5CF6"];
  const beamMat = new THREE.MeshBasicMaterial({
    color: "#67E8F9",
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rainbowSkyBeamMesh = new THREE.Mesh(beamGeo, beamMat);
  rainbowSkyBeamMesh.position.set(0, 19.5, 0);
  rainbowSkyBeamMesh.visible = false;
  group.add(rainbowSkyBeamMesh);

  // 4 Concentric horizontal rainbow expanding pulse rings
  const rainbowBeamRings: THREE.Mesh[] = [];
  rainbowColors.slice(0, 4).forEach((col, idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.6 + idx * 0.55, 0.08, 8, 32),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.95;
    ring.visible = false;
    group.add(ring);
    rainbowBeamRings.push(ring);
  });

  return { group, rainbowAltarMachine, rainbowSkyBeamMesh, rainbowBeamRings };
}

/**
 * 6. Village Giant 3D Rainbow, Flying Kite, and Butterfly Messenger
 */
function buildVillageRainbowGroup(): {
  group: THREE.Group;
  skyRainbowArch: THREE.Group;
  flyingKiteGroup: THREE.Group;
  butterflyMessenger: THREE.Group;
  rainbowBubbleParticles: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = "VillageRainbowGroup";
  group.position.set(0, 0, 0);

  // Giant 3D Arched Rainbow spanning across sky
  const skyRainbowArch = new THREE.Group();
  skyRainbowArch.position.set(0, 4.5, -9.0);

  const rainbowHexes = [
    "#EF4444", // Red
    "#F97316", // Orange
    "#FBBF24", // Yellow
    "#22C55E", // Green
    "#06B6D4", // Cyan
    "#3B82F6", // Blue
    "#A855F7", // Violet
  ];

  rainbowHexes.forEach((hex, idx) => {
    const radius = 17.5 - idx * 0.42;
    const bandGeo = new THREE.TorusGeometry(radius, 0.18, 8, 48, Math.PI);
    const bandMat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, 0, -idx * 0.08);
    skyRainbowArch.add(band);
  });
  group.add(skyRainbowArch);

  // Flying Diamond Kite with string and fluttering tail ribbons
  const flyingKiteGroup = new THREE.Group();
  flyingKiteGroup.position.set(1.4, 3.8, 1.2);

  const kiteGeo = new THREE.BufferGeometry();
  const kiteVerts = new Float32Array([
    0, 0.55, 0,   0.4, 0, 0,    0, -0.65, 0,
    0, 0.55, 0,   0, -0.65, 0,  -0.4, 0, 0,
  ]);
  kiteGeo.setAttribute("position", new THREE.BufferAttribute(kiteVerts, 3));
  kiteGeo.computeVertexNormals();
  const kiteMat = sculptMat("#3B82F6", 0.4, 0.1, "#60A5FA", 0.8, true, 0.95);
  const kiteBody = new THREE.Mesh(kiteGeo, kiteMat);
  flyingKiteGroup.add(kiteBody);

  const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 2.8, 4);
  const stringMesh = new THREE.Mesh(stringGeo, sculptMat("#E2E8F0", 0.9, 0));
  stringMesh.position.set(-0.65, -1.35, -0.2);
  stringMesh.rotation.z = 0.45;
  flyingKiteGroup.add(stringMesh);
  group.add(flyingKiteGroup);

  // Golden glowing butterfly messenger carrying mini parchment letter
  const butterflyMessenger = new THREE.Group();
  butterflyMessenger.position.set(0, 1.6, 0.6);
  butterflyMessenger.visible = false;
  const bfWingMat = sculptMat("#FBBF24", 0.2, 0.1, "#FDE047", 1.8);
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bfWingMat);
    wing.scale.set(1.3, 0.85, 0.1);
    wing.position.set(sx * 0.11, 0.05, 0);
    butterflyMessenger.add(wing);
  }
  const scrollMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8),
    sculptMat("#FEF08A", 0.3, 0.1, "#FBBF24", 1.2)
  );
  scrollMesh.rotation.z = Math.PI / 2;
  scrollMesh.position.set(0, -0.12, 0);
  butterflyMessenger.add(scrollMesh);
  group.add(butterflyMessenger);

  // Floating iridescent rainbow bubbles
  const rainbowBubbleParticles: THREE.Mesh[] = [];
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: "#E0E7FF",
    transmission: 0.9,
    opacity: 0.75,
    transparent: true,
    roughness: 0.05,
    ior: 1.33,
    emissive: "#C084FC",
    emissiveIntensity: 0.4,
  });
  for (let i = 0; i < 16; i++) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.075 + (i % 3) * 0.035, 12, 10), bubbleMat);
    bubble.position.set(
      (Math.random() - 0.5) * 4.5,
      0.4 + Math.random() * 2.8,
      (Math.random() - 0.5) * 3.5
    );
    group.add(bubble);
    rainbowBubbleParticles.push(bubble);
  }

  return {
    group,
    skyRainbowArch,
    flyingKiteGroup,
    butterflyMessenger,
    rainbowBubbleParticles,
  };
}

// Volumetric Studio God Ray Beam (soft translucent atmospheric shaft without character washout)
function createGodRayBeam(
  x: number,
  y: number,
  z: number,
  rotZ: number = -0.35,
  length: number = 6.5,
  radius: number = 0.65,
  colorHex: string = "#FEF08A",
  opacity: number = 0.055
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius * 0.22, radius, length, 16, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: opacity,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.z = rotZ;
  return mesh;
}

// 7. Forest Fork Path Group (Two diverging paths, rustic signpost, Coco's stone perch)
function buildForestForkPathGroup(): {
  group: THREE.Group;
  forkSignpost: THREE.Group;
  rockPerchMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "ForestForkPathGroup";

  // Volumetric sunbeam breaking through tree canopy onto the sunlit left path
  const godRay = createGodRayBeam(-3.8, 3.2, -1.8, -0.38, 7.5, 0.95, "#FEF08A", 0.065);
  group.add(godRay);

  // Left path (sunny, bright green grass & blooming golden sunflowers)
  const leftPath = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 2.2), sculptMat("#FDE68A", 0.7, 0.05));
  leftPath.position.set(-5.5, 0.015, -1.5);
  leftPath.rotation.y = 0.35;
  group.add(leftPath);

  // Wildflowers along the sunny left path
  const flColors = ["#F59E0B", "#FBBF24", "#F43F5E", "#38BDF8"];
  for (let f = 0; f < 8; f++) {
    const fl = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      sculptMat(flColors[f % flColors.length], 0.2, 0.1, flColors[f % flColors.length], 0.8)
    );
    fl.position.set(-2.5 - f * 0.9, 0.14, -0.8 - (f % 3) * 0.4);
    group.add(fl);
  }

  // Right path (shadowy, deep forest soil)
  const rightPath = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 2.2), sculptMat("#451A03", 0.85, 0.02));
  rightPath.position.set(5.5, 0.015, -1.5);
  rightPath.rotation.y = -0.35;
  group.add(rightPath);

  // Fork signpost at center
  const forkSignpost = new THREE.Group();
  forkSignpost.position.set(0, 0, -0.6);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.9, 10), sculptMat("#78350F", 0.8, 0.05));
  post.position.y = 0.95;
  forkSignpost.add(post);

  // Sign pointing left: "Sunny Meadow"
  const signL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.20, 0.05), sculptMat("#B45309", 0.65, 0.05));
  signL.position.set(-0.35, 1.62, 0.06);
  signL.rotation.z = 0.14;
  forkSignpost.add(signL);

  // Sign pointing right: "Deep Woods"
  const signR = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.20, 0.05), sculptMat("#92400E", 0.65, 0.05));
  signR.position.set(0.35, 1.35, -0.06);
  signR.rotation.z = -0.14;
  forkSignpost.add(signR);
  group.add(forkSignpost);

  // Mossy rock perch for Coco the bird to land on
  const rockPerchMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48), sculptMat("#475569", 0.82, 0.05));
  rockPerchMesh.scale.set(1.25, 0.85, 1.1);
  rockPerchMesh.position.set(1.15, 0.38, 0.25);
  rockPerchMesh.castShadow = true;
  group.add(rockPerchMesh);

  return { group, forkSignpost, rockPerchMesh };
}

// 8. Forest Fallen Log Group (Heavy tree trunk obstacle, tangled branches, trapped zone)
function buildForestFallenLogGroup(): {
  group: THREE.Group;
  obstacleFallenLog: THREE.Group;
  trappedCageHollow: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "ForestFallenLogGroup";

  // Fallen heavy tree trunk obstacle that Leo pushes
  const obstacleFallenLog = new THREE.Group();
  obstacleFallenLog.position.set(0, 0.28, -0.65);

  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.35, 3.4, 12),
    sculptMat("#5C3A21", 0.85, 0.02)
  );
  trunkMesh.rotation.z = Math.PI / 2;
  trunkMesh.castShadow = true;
  obstacleFallenLog.add(trunkMesh);

  // Mossy patches on fallen log
  for (let m = 0; m < 4; m++) {
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      sculptMat("#15803D", 0.8, 0.0)
    );
    moss.scale.set(1.4, 0.45, 0.9);
    moss.position.set(-1.1 + m * 0.72, 0.25, 0.12);
    obstacleFallenLog.add(moss);
  }

  // Cross branches forming cage
  for (let b = 0; b < 3; b++) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 1.6, 8),
      sculptMat("#78350F", 0.88, 0.0)
    );
    branch.rotation.set(0.35, 0.2, (b - 1) * 0.45);
    branch.position.set((b - 1) * 0.65, 0.45, -0.15);
    obstacleFallenLog.add(branch);
  }
  group.add(obstacleFallenLog);

  // Trapped hollow indicator underneath log (where Benny is trapped)
  const trappedCageHollow = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.5, 0.9),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.15, depthWrite: false })
  );
  trappedCageHollow.position.set(0, 0.25, -0.45);
  group.add(trappedCageHollow);

  return { group, obstacleFallenLog, trappedCageHollow };
}

// 9. Magical Waterfall Group (Rock cliff, turquoise cascade, crystal pool, rainbow arch)
function buildMagicalWaterfallGroup(): {
  group: THREE.Group;
  waterfallCascadeMesh: THREE.Mesh;
  waterfallPondMesh: THREE.Mesh;
  waterfallRainbowArch: THREE.Group;
} {
  const group = new THREE.Group();
  group.name = "MagicalWaterfallGroup";

  // Majestic Rock Cliff Wall
  const cliffWall = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 6.2, 1.6),
    sculptMat("#334155", 0.88, 0.05)
  );
  cliffWall.position.set(0, 2.8, -3.2);
  cliffWall.castShadow = true;
  group.add(cliffWall);

  // Cascading animated waterfall sheet
  const cascadeGeo = new THREE.PlaneGeometry(2.4, 5.6, 16, 24);
  const waterfallCascadeMesh = new THREE.Mesh(
    cascadeGeo,
    sculptMat("#38BDF8", 0.15, 0.2, "#22D3EE", 1.15, true, 0.88)
  );
  waterfallCascadeMesh.position.set(0, 2.7, -2.35);
  waterfallCascadeMesh.castShadow = true;
  group.add(waterfallCascadeMesh);

  // Volumetric Turquoise & Sunlight Shaft shining over the waterfall mist
  const waterfallGodRay = createGodRayBeam(0.8, 3.6, -2.4, -0.22, 8.2, 1.25, "#67E8F9", 0.065);
  group.add(waterfallGodRay);

  // Floating foam splash particles at cascade base
  for (let sp = 0; sp < 8; sp++) {
    const splashParticle = new THREE.Mesh(
      new THREE.SphereGeometry(0.08 + (sp % 3) * 0.04, 8, 8),
      new THREE.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.65 })
    );
    splashParticle.position.set(
      -0.8 + (sp % 4) * 0.52,
      0.15 + (sp % 2) * 0.12,
      -2.0 - (sp % 3) * 0.15
    );
    group.add(splashParticle);
  }

  // Crystal Pool / Pond with ripples
  const pondGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.08, 32);
  const waterfallPondMesh = new THREE.Mesh(
    pondGeo,
    sculptMat("#06B6D4", 0.12, 0.35, "#22D3EE", 0.95, true, 0.82)
  );
  waterfallPondMesh.position.set(0, 0.04, -0.8);
  group.add(waterfallPondMesh);

  // Base foam splash ring
  const splashRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.18, 8, 24),
    sculptMat("#F0FDF4", 0.3, 0.1, "#CCFBF1", 0.8, true, 0.75)
  );
  splashRing.rotation.x = Math.PI / 2;
  splashRing.position.set(0, 0.08, -2.1);
  group.add(splashRing);

  // Glowing Mini Rainbow Arch above waterfall mist
  const waterfallRainbowArch = new THREE.Group();
  waterfallRainbowArch.position.set(0, 3.4, -2.1);
  const rainbowColors = ["#EF4444", "#F97316", "#FBBF24", "#22C55E", "#38BDF8", "#A855F7"];
  rainbowColors.forEach((hex, idx) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 - idx * 0.12, 0.06, 6, 32, Math.PI),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    arch.position.set(0, 0, -idx * 0.03);
    waterfallRainbowArch.add(arch);
  });
  group.add(waterfallRainbowArch);

  return { group, waterfallCascadeMesh, waterfallPondMesh, waterfallRainbowArch };
}

// 10. Flower Meadow Group (Multi-color blossoms, rolling bushes, animated butterflies)
function buildFlowerMeadowGroup(): {
  group: THREE.Group;
  meadowButterflies: THREE.Group[];
} {
  const group = new THREE.Group();
  group.name = "FlowerMeadowGroup";

  const flPalette = ["#F43F5E", "#FBBF24", "#38BDF8", "#C084FC", "#EC4899", "#FB923C"];
  for (let c = 0; c < 12; c++) {
    const cluster = new THREE.Group();
    const cx = -4.5 + (c % 6) * 1.8 + (c % 2 === 0 ? 0.2 : -0.2);
    const cz = -1.2 + Math.floor(c / 6) * 2.2 + (c % 3 === 0 ? 0.25 : -0.15);
    cluster.position.set(cx, 0, cz);

    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.38 + (c % 3) * 0.1, 10, 8),
      sculptMat("#16A34A", 0.75, 0.0)
    );
    bush.scale.set(1.2, 0.6, 1.0);
    bush.position.y = 0.2;
    cluster.add(bush);

    for (let f = 0; f < 4; f++) {
      const col = flPalette[(c + f) % flPalette.length];
      const blossom = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.10, 0),
        sculptMat(col, 0.2, 0.1, col, 0.6)
      );
      blossom.position.set((f - 1.5) * 0.16, 0.42 + (f % 2) * 0.1, (f % 2 - 0.5) * 0.15);
      cluster.add(blossom);
    }
    group.add(cluster);
  }

  const meadowButterflies: THREE.Group[] = [];
  const bfColors = ["#FBBF24", "#38BDF8", "#EC4899", "#A855F7"];
  for (let b = 0; b < 6; b++) {
    const bf = new THREE.Group();
    const bColor = bfColors[b % bfColors.length];
    const bWingMat = sculptMat(bColor, 0.2, 0.1, bColor, 1.2);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bWingMat);
      wing.scale.set(1.2, 0.8, 0.08);
      wing.position.set(sx * 0.08, 0.03, 0);
      bf.add(wing);
    }
    bf.position.set(-3.0 + b * 1.2, 1.1 + (b % 3) * 0.4, (b % 2) * 0.8);
    bf.userData = { baseX: bf.position.x, baseY: bf.position.y, phase: b * 1.1 };
    group.add(bf);
    meadowButterflies.push(bf);
  }

  return { group, meadowButterflies };
}

// 11. Sunset Hill Group (Elevated crest, warm rim light, sunset knoll plateau)
function buildSunsetHillGroup(): {
  group: THREE.Group;
  sunsetKnollMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = "SunsetHillGroup";

  // Flush plateau with upper surface at ground level (Y <= 0.0m) to eliminate character subterranean sinking
  const sunsetKnollMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 5.8, 0.9, 32),
    sculptMat("#65A30D", 0.78, 0.02)
  );
  sunsetKnollMesh.position.set(0, -0.45, -0.4);
  sunsetKnollMesh.receiveShadow = true;
  group.add(sunsetKnollMesh);

  // Warm Golden Sunset Volumetric God Ray descending upon knoll plateau
  const sunsetRay = createGodRayBeam(0.0, 4.2, -2.6, 0.0, 8.8, 1.45, "#F97316", 0.075);
  group.add(sunsetRay);

  for (let r = 0; r < 5; r++) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32 + (r % 2) * 0.12),
      sculptMat("#EA580C", 0.65, 0.1, "#F97316", 0.3)
    );
    const ang = -1.2 + r * 0.6;
    rock.position.set(Math.sin(ang) * 3.4, 0.12, Math.cos(ang) * 2.8 - 0.4);
    group.add(rock);
  }

  return { group, sunsetKnollMesh };
}

// 12. Volcano & Prehistoric Island Group (Active volcanic cone, glowing magma crater, smoke column, cycad palms)
function buildVolcanoIslandGroup(): {
  group: THREE.Group;
  volcanoLavaCrater: THREE.Mesh;
  volcanoSmokePuffs: THREE.Mesh[];
  volcanoLavaStreams: THREE.Mesh[];
} {
  const group = new THREE.Group();
  group.name = "VolcanoIslandGroup";

  // Distant 3D Truncated Volcanic Cone in the background
  const volcanoMat = sculptMat("#1C1917", 0.88, 0.08);
  const volcanoCone = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 6.2, 6.8, 32, 4, true),
    volcanoMat
  );
  volcanoCone.position.set(0, 3.1, -9.2);
  volcanoCone.castShadow = true;
  group.add(volcanoCone);

  // Outer rugged volcanic ridges
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    const ridge = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 5.8, 5),
      volcanoMat
    );
    ridge.position.set(
      Math.sin(ang) * 3.2,
      2.7,
      -9.2 + Math.cos(ang) * 3.2
    );
    ridge.rotation.z = Math.sin(ang) * 0.14;
    ridge.rotation.x = Math.cos(ang) * 0.14;
    group.add(ridge);
  }

  // Molten Glowing Magma / Lava Crater Disc
  const lavaMat = new THREE.MeshStandardMaterial({
    color: "#EA580C",
    emissive: "#DC2626",
    emissiveIntensity: 2.2,
    roughness: 0.35,
    metalness: 0.1,
  });
  const volcanoLavaCrater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.52, 0.25, 24),
    lavaMat
  );
  volcanoLavaCrater.position.set(0, 6.35, -9.2);
  group.add(volcanoLavaCrater);

  // Glowing Lava Streams trickling down mountain slopes
  const volcanoLavaStreams: THREE.Mesh[] = [];
  const streamAngles = [-0.4, 0.1, 0.6];
  streamAngles.forEach((ang, idx) => {
    const pts = [
      new THREE.Vector3(Math.sin(ang) * 1.5, 6.2, -9.2 + Math.cos(ang) * 1.5),
      new THREE.Vector3(Math.sin(ang * 1.3) * 2.8, 4.2, -9.2 + Math.cos(ang * 1.3) * 2.8),
      new THREE.Vector3(Math.sin(ang * 1.6) * 4.4, 2.0, -9.2 + Math.cos(ang * 1.6) * 4.4),
      new THREE.Vector3(Math.sin(ang * 1.8) * 5.6, 0.1, -9.2 + Math.cos(ang * 1.8) * 5.6),
    ];
    const stream = sculptTube(pts, 0.14 - idx * 0.02, lavaMat, 16);
    volcanoLavaStreams.push(stream);
    group.add(stream);
  });

  // Billowing Dark Volcanic Smoke Particle Puffs rising from crater rim
  const volcanoSmokePuffs: THREE.Mesh[] = [];
  const smokeMat = new THREE.MeshStandardMaterial({
    color: "#27272A",
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.68,
  });
  for (let s = 0; s < 14; s++) {
    const rad = 0.45 + (s % 4) * 0.18;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), smokeMat);
    const ang = (s / 14) * Math.PI * 2;
    const bx = Math.sin(ang) * (0.35 + (s % 3) * 0.22);
    const bz = -9.2 + Math.cos(ang) * (0.35 + (s % 3) * 0.22);
    const by = 6.6 + s * 0.42;
    puff.position.set(bx, by, bz);
    puff.userData = {
      baseX: bx,
      baseY: 6.6,
      baseZ: bz,
      phase: s * 0.45,
      baseScale: 1.0 + (s % 3) * 0.25,
    };
    volcanoSmokePuffs.push(puff);
    group.add(puff);
  }

  // Prehistoric Cycad / Fan Palm Trees in midground (Dinosaur era flora)
  const cycadWoodMat = sculptMat("#78350F", 0.75, 0.05);
  const frondMat = sculptMat("#15803D", 0.55, 0.02);

  const makeCycad = (x: number, z: number, h: number) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    for (let seg = 0; seg < 5; seg++) {
      const trunkSeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 - seg * 0.02, 0.22 - seg * 0.02, h / 5, 8),
        cycadWoodMat
      );
      trunkSeg.position.y = (seg + 0.5) * (h / 5);
      trunkSeg.rotation.z = Math.sin(seg * 0.6) * 0.06;
      tree.add(trunkSeg);
    }

    for (let f = 0; f < 8; f++) {
      const frondAng = (f / 8) * Math.PI * 2;
      const frondCurve = sculptTube(
        [
          new THREE.Vector3(0, h, 0),
          new THREE.Vector3(Math.sin(frondAng) * 0.9, h + 0.28, Math.cos(frondAng) * 0.9),
          new THREE.Vector3(Math.sin(frondAng) * 1.8, h - 0.15, Math.cos(frondAng) * 1.8),
        ],
        0.05,
        frondMat,
        10
      );
      tree.add(frondCurve);
    }
    return tree;
  };

  group.add(makeCycad(-4.2, -3.2, 2.8));
  group.add(makeCycad(4.6, -3.8, 3.2));
  group.add(makeCycad(-6.0, -5.5, 3.6));

  // Volcanic basalt boulders around perimeter
  const basaltMat = sculptMat("#292524", 0.75, 0.1);
  for (let b = 0; b < 6; b++) {
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38 + (b % 3) * 0.14),
      basaltMat
    );
    const ang = -1.6 + b * 0.65;
    boulder.position.set(Math.sin(ang) * 4.2, 0.12, Math.cos(ang) * 2.8 - 1.2);
    group.add(boulder);
  }

  return { group, volcanoLavaCrater, volcanoSmokePuffs, volcanoLavaStreams };
}

/**
 * Builds rich scripted props matched to the scene/environment/prop cue.
 */
export function buildBeatProps3D(
  envType: string,
  sceneProp?: string,
  visualDesc: string = "",
  targetObjects?: string[]
): BeatProps3D {
  const group = new THREE.Group();
  const skyBeamRings: THREE.Mesh[] = [];
  const bridgePlanks: THREE.Mesh[] = [];
  const bloomFlowers: THREE.Group[] = [];
  const burstButterflies: THREE.Group[] = [];
  const skyLanterns: THREE.Group[] = [];
  const novelProps: THREE.Group[] = [];
  const novelRoadsideProps: THREE.Group[] = [];

  // Asynchronously resolve and mount novel 3D story props (e.g. giant_mushroom, flying_saucer, magic_portal, dinosaur_skeleton, campfire)
  const prop = sceneProp || "";
  const allTargetObjects = [...(targetObjects || [])];
  if (prop && !allTargetObjects.includes(prop) && !["painting_easel", "golden_box", "crystal_beam", "golden_flower", "maximus_pascal", "moon_flowers", "magic_tree", "maximus_ride", "ancient_tree", "bridge", "suspension_bridge", "crystal_burst", "lantern", "fallen_branch"].includes(prop)) {
    allTargetObjects.push(prop);
  }

  if (allTargetObjects.length > 0) {
    allTargetObjects.forEach((objId, idx) => {
      const propGroup = resolveNovel3DProp(objId, { visualDesc });
      const cleanId = (objId || "").toLowerCase();
      const isFlying = cleanId.includes("saucer") || cleanId.includes("ufo") || cleanId.includes("portal");
      if (isFlying) {
        propGroup.position.set(-1.2 + idx * 2.4, 1.85, -1.2);
      } else {
        // Stagger roadside placement safely behind character walking line (Z <= -0.65m)
        const posX = idx === 0 ? 1.6 : (idx === 1 ? -1.8 : 0.0);
        const posZ = idx === 2 ? -1.1 : -0.75;
        propGroup.position.set(posX, 0.0, posZ);
        novelRoadsideProps.push(propGroup);
      }
      group.add(propGroup);
      novelProps.push(propGroup);
    });
  }
  const isGardenOrBox =
    envType === "royal_garden" ||
    prop === "painting_easel" ||
    prop === "golden_box" ||
    prop === "crystal_beam" ||
    prop === "golden_flower" ||
    prop === "maximus_pascal" ||
    prop === "moon_flowers";
  const isForestOrTree =
    envType === "enchanted_forest" ||
    envType === "ancient_forest" ||
    prop === "magic_tree" ||
    prop === "maximus_ride" ||
    prop === "ancient_tree";
  const isBridge =
    envType === "temple_bridge" ||
    envType === "foggy_canyon_bridge" ||
    prop === "bridge" ||
    prop === "suspension_bridge" ||
    prop === "crystal_burst";
  const isLantern = envType === "lantern_festival" || prop === "lantern";

  // Shared Glowing Crystal + Golden Sundrop Flower (used across Scenes 1, 3, 4, 5)
  const heroCrystalGroup = new THREE.Group();
  heroCrystalGroup.position.set(0, 1.35, 0.35);
  heroCrystalGroup.visible = false;
  const crystalCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.20, 0),
    sculptMat("#67E8F9", 0.08, 0.15, "#38BDF8", 1.7)
  );
  crystalCore.scale.set(0.85, 1.35, 0.85);
  const crystalHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 14),
    new THREE.MeshBasicMaterial({
      color: "#7DD3FC",
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  heroCrystalGroup.add(crystalCore, crystalHalo);
  group.add(heroCrystalGroup);

  const goldenFlowerGroup = new THREE.Group();
  goldenFlowerGroup.position.set(0, 1.35, 0.38);
  goldenFlowerGroup.visible = false;
  const gfStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.30, 8),
    sculptMat("#16A34A", 0.5, 0.05)
  );
  gfStem.position.y = -0.15;
  goldenFlowerGroup.add(gfStem);
  const gfCenter = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 12),
    sculptMat("#FDE047", 0.15, 0.2, "#FACC15", 1.8)
  );
  goldenFlowerGroup.add(gfCenter);
  for (let p = 0; p < 7; p++) {
    const a = (p / 7) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.ConeGeometry(0.068, 0.22, 10),
      sculptMat("#FACC15", 0.18, 0.25, "#FDE047", 1.25)
    );
    petal.rotation.z = -Math.PI / 2.2;
    petal.rotation.y = a;
    petal.position.set(Math.cos(a) * 0.12, 0.03, Math.sin(a) * 0.12);
    goldenFlowerGroup.add(petal);
  }
  group.add(goldenFlowerGroup);

  // Scene 1: Artist Easel & Painted Sunset Canvas + Hinged Golden Chest + Sky Beam
  let easelGroup: THREE.Group | undefined;
  let goldenBoxGroup: THREE.Group | undefined;
  let goldenBoxLid: THREE.Group | undefined;
  let skyBeam: THREE.Group | undefined;

  if (isGardenOrBox) {
    // 1. Artist Wooden Easel with Sunset Canvas
    easelGroup = new THREE.Group();
    const woodMat = sculptMat("#854D0E", 0.72, 0.05);
    for (const [lx, rx, rz] of [
      [-0.30, 0.12, 0.10],
      [0.30, 0.12, -0.10],
      [0.0, -0.22, 0.0],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.030, 1.55, 8), woodMat);
      leg.position.set(lx, 0.76, lx === 0 ? -0.24 : 0.08);
      leg.rotation.x = rx;
      leg.rotation.z = rz;
      leg.castShadow = true;
      easelGroup.add(leg);
    }
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.12), woodMat);
    ledge.position.set(0, 0.82, 0.18);
    const canvasFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.60, 0.04), sculptMat("#FEF3C7", 0.6, 0));
    canvasFrame.position.set(0, 1.14, 0.14);
    canvasFrame.rotation.x = -0.14;
    const paintingFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.70, 0.54),
      new THREE.MeshBasicMaterial({ map: createSunsetCanvasTexture() })
    );
    paintingFace.position.set(0, 1.14, 0.165);
    paintingFace.rotation.x = -0.14;
    easelGroup.add(ledge, canvasFrame, paintingFace);
    easelGroup.position.set(-1.38, 0, 0.35);
    easelGroup.rotation.y = 0.42;
    easelGroup.visible = prop === "painting_easel";
    group.add(easelGroup);

    // 2. Ornate Golden Box with Articulated Hinged Lid
    goldenBoxGroup = new THREE.Group();
    const goldMetal = sculptMat("#F59E0B", 0.22, 0.78, "#D97706", 0.25);
    const trimGold = sculptMat("#FDE047", 0.15, 0.85, "#FACC15", 0.45);
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.32), goldMetal);
    baseBox.castShadow = true;
    const lockGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), sculptMat("#38BDF8", 0.1, 0.2, "#38BDF8", 1.2));
    lockGem.position.set(0, 0.05, 0.17);

    goldenBoxLid = new THREE.Group();
    goldenBoxLid.position.set(0, 0.11, -0.16);
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.34), trimGold);
    lidMesh.position.set(0, 0.045, 0.16);
    goldenBoxLid.add(lidMesh);

    goldenBoxGroup.add(baseBox, lockGem, goldenBoxLid);
    goldenBoxGroup.position.set(0.32, 0.96, 0.32);
    goldenBoxGroup.visible = false;
    group.add(goldenBoxGroup);

    // 3. Sky Beam & Expanding Energy Rings (Crystal Flash Beat)
    skyBeam = new THREE.Group();
    skyBeam.position.set(0, 1.35, 0.35);
    skyBeam.visible = false;
    const beamCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.42, 12.0, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#7DD3FC",
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamCone.position.y = 6.0;
    const innerCoreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, 12.0, 14),
      sculptMat("#FFFFFF", 0.05, 0, "#E0F2FE", 2.0, true, 0.85)
    );
    innerCoreBeam.position.y = 6.0;
    skyBeam.add(beamCone, innerCoreBeam);

    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.45 + r * 0.28, 0.032, 8, 28),
        sculptMat("#38BDF8", 0.1, 0.1, "#7DD3FC", 1.5, true, 0.78)
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2 + r * 1.4;
      skyBeam.add(ring);
      skyBeamRings.push(ring);
    }
    group.add(skyBeam);

    // 4. Moonflowers blooming in clearing (Scene 4 & Royal Garden)
    const flowerPalette = ["#FDE047", "#38BDF8", "#F472B6", "#C084FC"];
    for (let i = 0; i < 14; i++) {
      const fGrp = new THREE.Group();
      const ang = (i / 14) * Math.PI * 2;
      const rad = 1.65 + (i % 3) * 0.65;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * (rad * 0.62) - 0.15;
      const col = flowerPalette[i % flowerPalette.length];

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.035, 0.42, 8),
        sculptMat("#15803D", 0.6, 0)
      );
      stem.position.y = 0.21;
      fGrp.add(stem);

      const petalsPivot = new THREE.Group();
      petalsPivot.position.y = 0.42;
      const budCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        sculptMat("#FEF08A", 0.15, 0.1, "#FACC15", 1.6)
      );
      petalsPivot.add(budCore);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pPivot = new THREE.Group();
        pPivot.rotation.y = pa;
        const petal = new THREE.Mesh(
          new THREE.ConeGeometry(0.075, 0.22, 8),
          sculptMat(col, 0.2, 0.05, col, 1.1)
        );
        petal.position.set(0, 0.10, 0.03);
        petal.rotation.x = 0.25;
        pPivot.add(petal);
        pPivot.userData = { isPetalPivot: true };
        petalsPivot.add(pPivot);
      }
      fGrp.add(petalsPivot);
      fGrp.position.set(fx, 0, fz);
      group.add(fGrp);
      bloomFlowers.push(fGrp);
    }
  }

  // Scene 2: Giant Ancient Magic Tree (Trunk Doorway, Animated Eyes & Mouth, Swirling Gold Aura)
  let magicTreeRig: MagicTreeRig | undefined;
  if (isForestOrTree) {
    const tGrp = new THREE.Group();
    const barkMat = sculptMat("#4A2E1B", 0.88, 0.02);
    const leafMat = sculptMat("#059669", 0.65, 0.0, "#10B981", 0.22);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.65, 4.8, 18), barkMat);
    trunk.position.y = 2.4;
    trunk.castShadow = true;
    tGrp.add(trunk);

    // Gnarled roots spreading outward
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const root = sculptTube(
        [
          new THREE.Vector3(Math.cos(a) * 1.25, 0.85, Math.sin(a) * 1.25),
          new THREE.Vector3(Math.cos(a) * 1.95, 0.24, Math.sin(a) * 1.95),
          new THREE.Vector3(Math.cos(a) * 2.45, 0.06, Math.sin(a) * 2.45),
        ],
        0.22,
        barkMat,
        10
      );
      tGrp.add(root);
    }

    // Lush multilayered ancient canopy
    for (const [cx, cy, cz, cr] of [
      [0, 5.1, 0, 2.7],
      [-1.9, 4.4, 0.3, 1.9],
      [1.9, 4.5, 0.2, 1.9],
      [0, 5.6, -1.0, 2.2],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 18, 14), leafMat);
      puff.scale.set(1.15, 0.78, 1.0);
      puff.position.set(cx, cy, cz);
      tGrp.add(puff);
    }

    // Glowing Arched Doorway inside Tree Trunk
    const doorArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.14, 10, 20, Math.PI),
      barkMat
    );
    doorArch.position.set(0, 1.25, 1.32);
    const doorwayGlow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.56, 0.95, 10, 14),
      sculptMat("#FEF08A", 0.1, 0.0, "#FACC15", 1.55)
    );
    doorwayGlow.scale.set(1.0, 1.0, 0.35);
    doorwayGlow.position.set(0, 0.92, 1.28);
    tGrp.add(doorArch, doorwayGlow);

    // Carved Ancient Eyes + Articulated Eyelids
    const eyeMat = sculptMat("#A5F3FC", 0.08, 0.0, "#22D3EE", 1.85);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), eyeMat);
    eyeL.scale.set(1.25, 0.85, 0.6);
    eyeL.position.set(-0.46, 2.85, 1.15);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.46;

    const lidL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.22), barkMat);
    lidL.position.set(-0.46, 2.98, 1.25);
    const lidR = lidL.clone();
    lidR.position.x = 0.46;

    // Carved speaking mouth on trunk
    const mouthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 10),
      sculptMat("#67E8F9", 0.2, 0.0, "#38BDF8", 1.2)
    );
    mouthMesh.scale.set(1.5, 0.28, 0.35);
    mouthMesh.position.set(0, 2.25, 1.22);

    tGrp.add(eyeL, eyeR, lidL, lidR, mouthMesh);

    // Swirling Golden Lights surrounding Rapunzel when Magic Tree speaks
    const auraLights: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 10),
        sculptMat("#FEF08A", 0.08, 0.0, "#FACC15", 1.9)
      );
      orb.position.set(Math.cos(i) * 0.9, 1.0 + (i % 4) * 0.3, 0.4);
      orb.visible = false;
      group.add(orb);
      auraLights.push(orb);
    }

    tGrp.position.set(0, 0, -3.55);
    tGrp.visible = prop === "magic_tree";
    group.add(tGrp);
    magicTreeRig = {
      group: tGrp,
      doorwayGlow,
      leftEyelid: lidL,
      rightEyelid: lidR,
      mouthMesh,
      auraLights,
    };
  }

  // Scene 3: Floating Rune Bridge Planks, Overhanging Magical Branch, Golden Hair Swing Lasso, Golden Light Dome & Burst Butterflies
  let magicBranch: THREE.Group | undefined;
  let hairLasso: THREE.Mesh | undefined;
  let goldenAuraDome: THREE.Mesh | undefined;

  if (isBridge) {
    for (let p = 0; p < 7; p++) {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.14, 1.85),
        sculptMat("#FDE047", 0.22, 0.15, "#F59E0B", 0.85, true, 0.96)
      );
      plank.position.set((p - 3) * 0.95, 0.32, 0);
      plank.userData = { plankIdx: p, baseY: 0.32 };
      group.add(plank);
      bridgePlanks.push(plank);
    }

    // Overhanging Magical Branch for Rapunzel's Hair Swing
    magicBranch = new THREE.Group();
    const branchCurve = sculptTube(
      [
        new THREE.Vector3(-2.6, 2.2, -1.6),
        new THREE.Vector3(-1.1, 3.15, -0.5),
        new THREE.Vector3(0.4, 3.05, 0.15),
        new THREE.Vector3(1.6, 2.75, 0.3),
      ],
      0.16,
      sculptMat("#4A2E1B", 0.85, 0),
      16
    );
    const branchBloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      sculptMat("#10B981", 0.6, 0, "#34D399", 0.35)
    );
    branchBloom.position.set(1.5, 2.95, 0.3);
    magicBranch.add(branchCurve, branchBloom);
    group.add(magicBranch);

    // Long Luminous Golden Hair Lasso looping over the overhanging branch to rescue Flynn!
    hairLasso = sculptTube(
      [
        new THREE.Vector3(-0.72, 1.48, 0.15),
        new THREE.Vector3(-0.25, 2.45, 0.12),
        new THREE.Vector3(0.10, 3.08, 0.14),
        new THREE.Vector3(0.52, 2.10, 0.12),
        new THREE.Vector3(0.88, 0.42, 0.10),
      ],
      0.068,
      sculptMat("#FEF08A", 0.18, 0.08, "#FACC15", 1.85),
      26
    );
    hairLasso.visible = false;
    group.add(hairLasso);

    // Golden Aura Dome + Burst Butterflies (Crystal Restoration)
    goldenAuraDome = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 2.05, 4.8, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#FDE047",
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    goldenAuraDome.position.set(0, 2.2, 0.15);
    goldenAuraDome.visible = false;
    group.add(goldenAuraDome);

    for (let i = 0; i < 36; i++) {
      const bf = makeButterflyMesh(i % 2 === 0 ? "#FDE047" : "#38BDF8");
      bf.visible = false;
      bf.userData = {
        angle: (i / 36) * Math.PI * 2,
        speed: 0.8 + (i % 5) * 0.28,
        rad: 0.85 + (i % 7) * 0.45,
        phase: i * 0.65,
      };
      group.add(bf);
      burstButterflies.push(bf);
    }
  }

  // World Maximus (for Scene 2 ride & Scene 5 crystal snatch!) & Shoulder Pascal (Scene 5)
  let worldMaximus: ReturnType<typeof buildHorseRigData> | undefined;
  let shoulderPascal: ReturnType<typeof buildChameleonRigData> | undefined;

  if (prop === "maximus_ride" || prop === "maximus_pascal") {
    worldMaximus = buildHorseRigData({
      coatColor: "#F8FAFC",
      maneColor: "#FDE68A",
      saddleColor: "#7E22CE",
      trimColor: "#FACC15",
    });
    worldMaximus.root.scale.setScalar(1.02);
    group.add(worldMaximus.root);
  }

  if (prop === "maximus_pascal") {
    shoulderPascal = buildChameleonRigData(0.38, "#22C55E", "#10B981");
    group.add(shoulderPascal.root);
  }

  // Rising Golden Lanterns (Scene 5 & Lantern Festival)
  if (isLantern || isGardenOrBox) {
    for (let i = 0; i < 32; i++) {
      const lGrp = new THREE.Group();
      const lanternBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.11, 0.28, 12),
        sculptMat("#FEF08A", 0.18, 0.0, "#F59E0B", 1.55)
      );
      const sunEmblem = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        sculptMat("#F97316", 0.2, 0.0, "#FDE047", 1.8)
      );
      sunEmblem.position.z = 0.09;
      lGrp.add(lanternBody, sunEmblem);
      lGrp.position.set(
        Math.sin(i * 4.7) * 5.6,
        0.5 + ((i * 0.6) % 4.8),
        -1.0 - (i % 6) * 1.1
      );
      lGrp.visible = isLantern;
      lGrp.userData = { baseX: lGrp.position.x, baseY: lGrp.position.y, phase: i * 0.72 };
      group.add(lGrp);
      skyLanterns.push(lGrp);
    }
  }

  // --- Magical Forest 3D Beat Props (Leo, Spark & Princess Aria) ---
  // 1. Ornate Floating Golden Key with Sparkling Energy
  const goldenKeyGroup = new THREE.Group();
  const keyMat = sculptMat("#FDE047", 0.15, 0.85, "#F59E0B", 1.35);
  const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 12, 24), keyMat);
  keyBow.position.set(0, 0.22, 0);
  const keyCenterJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 1), sculptMat("#60A5FA", 0.1, 0.0, "#38BDF8", 2.2));
  keyCenterJewel.position.set(0, 0.22, 0);
  const keyStem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 12), keyMat);
  keyStem.position.set(0, 0.04, 0);
  const keyBit1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.026, 0.02), keyMat);
  keyBit1.position.set(0.045, -0.06, 0);
  const keyBit2 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.026, 0.02), keyMat);
  keyBit2.position.set(0.038, -0.105, 0);
  const keySparkle = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 12),
    new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
  );
  keySparkle.position.set(0, 0.06, 0);
  goldenKeyGroup.add(keyBow, keyCenterJewel, keyStem, keyBit1, keyBit2, keySparkle);
  goldenKeyGroup.visible = false;
  group.add(goldenKeyGroup);

  // 2. Comic Giant Banana Shoes (Leo's shoes turned into peeled bananas!)
  const bananaShoesGroup = new THREE.Group();
  const bananaMat = sculptMat("#FACC15", 0.35, 0.05, "#EAB308", 0.45);
  const peelMat = sculptMat("#FEF08A", 0.38, 0.05);
  for (const sx of [-0.22, 0.22]) {
    const singleB = new THREE.Group();
    const curveB = sculptTube([
      new THREE.Vector3(0, 0.06, -0.22),
      new THREE.Vector3(0, 0.03, 0.02),
      new THREE.Vector3(0, 0.14, 0.28),
    ], 0.10, bananaMat, 12);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), sculptMat("#78350F", 0.7, 0.0));
    tip.position.set(0, 0.14, 0.28);
    for (let f = 0; f < 3; f++) {
      const flap = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 6), peelMat);
      flap.rotation.z = (f - 1) * 0.72;
      flap.position.set((f - 1) * 0.06, 0.02, -0.14);
      singleB.add(flap);
    }
    singleB.add(curveB, tip);
    singleB.position.set(sx, 0.04, 0);
    bananaShoesGroup.add(singleB);
  }
  bananaShoesGroup.visible = false;
  group.add(bananaShoesGroup);

  // 3. Shadow Beast Rig with Two Enormous Glowing Red Eyes
  const shadowBeastRig = new THREE.Group();
  const shadowSmokeMat = new THREE.MeshStandardMaterial({
    color: "#0B0F19",
    roughness: 0.95,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const beastBody = new THREE.Mesh(new THREE.SphereGeometry(0.88, 16, 14), shadowSmokeMat);
  beastBody.scale.set(1.5, 0.95, 1.2);
  const beastHead = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), shadowSmokeMat);
  beastHead.position.set(0, 0.48, 0.52);
  const eyeMat = sculptMat("#DC2626", 0.1, 0.05, "#EF4444", 4.5);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyeMat);
  eyeL.position.set(-0.25, 0.55, 0.98);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyeMat);
  eyeR.position.set(0.25, 0.55, 0.98);
  shadowBeastRig.add(beastBody, beastHead, eyeL, eyeR);
  shadowBeastRig.position.set(0, -1.2, -0.2);
  shadowBeastRig.visible = false;
  group.add(shadowBeastRig);
  const shadowBeastEyes = [eyeL, eyeR];

  // 4. Luminous Golden Energy Shield (Awakened Power of the Golden Key)
  const goldenShieldSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: "#FDE047",
      roughness: 0.12,
      metalness: 0.10,
      transmission: 0.72,
      transparent: true,
      opacity: 0.58,
      emissive: new THREE.Color("#F59E0B"),
      emissiveIntensity: 2.1,
      side: THREE.DoubleSide,
    })
  );
  goldenShieldSphere.position.set(0, 0.95, 0.15);
  goldenShieldSphere.visible = false;
  group.add(goldenShieldSphere);

  // 5. Hologram Crystal Projector (Lost Kingdom / Heart of Light projection)
  const hologramCrystalGroup = new THREE.Group();
  const holoBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 1.7, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#38BDF8",
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  holoBeam.rotation.x = Math.PI;
  holoBeam.position.set(0, 0.95, 0);
  const miniCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 1),
    sculptMat("#38BDF8", 0.1, 0.0, "#0284C7", 2.4, true, 0.88)
  );
  miniCrystal.position.set(0, 1.75, 0);
  hologramCrystalGroup.add(holoBeam, miniCrystal);
  hologramCrystalGroup.position.set(0, 0.2, 0.2);
  hologramCrystalGroup.visible = false;
  group.add(hologramCrystalGroup);

  // 6. Floating Ancient Castle Citadel in the Clouds
  const floatingCastleProp = new THREE.Group();
  const rockMat = sculptMat("#334155", 0.85, 0.05);
  const castleStoneMat = sculptMat("#F1F5F9", 0.45, 0.15, "#E2E8F0", 0.2);
  const spireRoofMat = sculptMat("#6366F1", 0.3, 0.1, "#818CF8", 0.9);
  const islandRock = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.8, 14), rockMat);
  islandRock.rotation.x = Math.PI;
  islandRock.position.set(0, 0, 0);
  const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.9, 14), castleStoneMat);
  keep.position.set(0, 0.85, 0);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.85, 14), spireRoofMat);
  spire.position.set(0, 1.72, 0);
  const towerL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.7, 10), castleStoneMat);
  towerL.position.set(-0.75, 0.75, 0);
  const spireL = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 10), spireRoofMat);
  spireL.position.set(-0.75, 1.38, 0);
  const towerR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.7, 10), castleStoneMat);
  towerR.position.set(0.75, 0.75, 0);
  const spireR = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 10), spireRoofMat);
  spireR.position.set(0.75, 1.38, 0);
  const waterfall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 1.6, 8),
    new THREE.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
  );
  waterfall.position.set(-0.45, -0.65, 0.3);
  floatingCastleProp.add(islandRock, keep, spire, towerL, spireL, towerR, spireR, waterfall);
  floatingCastleProp.position.set(0, 2.2, -4.5);
  floatingCastleProp.scale.setScalar(0.75);
  floatingCastleProp.visible = false;
  group.add(floatingCastleProp);

  // Stone Tower & Climbing Rope (Rapunzel's Tower / Flynn Rider Climbing)
  let stoneTowerStructure: THREE.Group | undefined;
  let towerWindowSill: THREE.Mesh | undefined;
  let towerAnchorRing: THREE.Mesh | undefined;
  let climbingRopeGroup: THREE.Group | undefined;
  let ropeHookMesh: THREE.Mesh | undefined;
  let ropeSplineMesh: THREE.Mesh | undefined;

  const isTowerOrRope =
    envType === "rapunzel_stone_tower" ||
    prop.includes("tower") ||
    prop.includes("rope") ||
    prop.includes("climb");

  if (isTowerOrRope) {
    const towerData = buildStoneTowerStructure();
    stoneTowerStructure = towerData.group;
    towerWindowSill = towerData.windowSill;
    towerAnchorRing = towerData.anchorRing;
    stoneTowerStructure.visible = false;
    group.add(stoneTowerStructure);

    const ropeData = buildClimbingRopeGroup();
    climbingRopeGroup = ropeData.group;
    ropeHookMesh = ropeData.hookMesh;
    ropeSplineMesh = ropeData.splineMesh;
    climbingRopeGroup.visible = false;
    group.add(climbingRopeGroup);
  }

  // Ancient Castle & Animated Archway Doors
  let castleArchwayDoorGroup: THREE.Group | undefined;
  let castleDoorPivot: THREE.Group | undefined;

  const isCastleOrDoor =
    envType === "ancient_castle" ||
    prop.includes("door") ||
    prop.includes("archway") ||
    prop.includes("gate") ||
    prop.includes("castle_door");

  if (isCastleOrDoor) {
    const doorData = buildCastleArchwayDoorGroup();
    castleArchwayDoorGroup = doorData.group;
    castleDoorPivot = doorData.doorPivot;
    castleArchwayDoorGroup.visible = false;
    group.add(castleArchwayDoorGroup);
  }

  // 1. River Stepping Stones Group
  const riverData = buildRiverSteppingStonesGroup();
  const riverSteppingStonesGroup = riverData.group;
  const steppingStones = riverData.steppingStones;
  const riverWaterMesh = riverData.riverWaterMesh;
  const waterSmileyGroup = riverData.waterSmileyGroup;
  riverSteppingStonesGroup.visible = false;
  group.add(riverSteppingStonesGroup);

  // 2. Candy Forest Blocked Bridge Group
  const candyData = buildCandyForestBlockedGroup();
  const candyForestBlockedGroup = candyData.group;
  const fallenLogGroup = candyData.fallenLogGroup;
  candyForestBlockedGroup.visible = false;
  group.add(candyForestBlockedGroup);

  // 3. Golden Puzzle Door & 3 Keys Group
  const doorPuzzleData = buildGoldenPuzzleDoorGroup();
  const goldenPuzzleDoorGroup = doorPuzzleData.group;
  const puzzleDoorLeftPivot = doorPuzzleData.puzzleDoorLeftPivot;
  const puzzleDoorRightPivot = doorPuzzleData.puzzleDoorRightPivot;
  const puzzleKeyFlower = doorPuzzleData.puzzleKeyFlower;
  const puzzleKeyCrystal = doorPuzzleData.puzzleKeyCrystal;
  const puzzleKeyStar = doorPuzzleData.puzzleKeyStar;
  goldenPuzzleDoorGroup.visible = false;
  group.add(goldenPuzzleDoorGroup);

  // 4. Shadow Creature & Rainbow Heart Group
  const shadowData = buildShadowCreatureGroup();
  const shadowCreatureGroup = shadowData.group;
  const shadowCreatureRig = shadowData.shadowCreatureRig;
  const shadowCreatureEyes = shadowData.shadowCreatureEyes;
  const rainbowHeartMesh = shadowData.rainbowHeartMesh;
  shadowCreatureGroup.visible = false;
  group.add(shadowCreatureGroup);

  // 5. Golden Altar Machine & Sky Rainbow Beam Group
  const altarData = buildRainbowAltarBeamGroup();
  const rainbowAltarBeamGroup = altarData.group;
  const rainbowAltarMachine = altarData.rainbowAltarMachine;
  const rainbowSkyBeamMesh = altarData.rainbowSkyBeamMesh;
  const rainbowBeamRings = altarData.rainbowBeamRings;
  rainbowAltarBeamGroup.visible = false;
  group.add(rainbowAltarBeamGroup);

  // 6. Village Rainbow Arch, Flying Kite, & Butterfly Messenger Group
  const villageRainbowData = buildVillageRainbowGroup();
  const villageRainbowGroup = villageRainbowData.group;
  const skyRainbowArch = villageRainbowData.skyRainbowArch;
  const flyingKiteGroup = villageRainbowData.flyingKiteGroup;
  const butterflyMessenger = villageRainbowData.butterflyMessenger;
  const rainbowBubbleParticles = villageRainbowData.rainbowBubbleParticles;
  villageRainbowGroup.visible = false;
  group.add(villageRainbowGroup);

  const vLow = (visualDesc || "").toLowerCase();

  // 7. Forest Fork Path Group
  // 7. Forest Fork Path Group
  const forkPathData = buildForestForkPathGroup();
  const forestForkPathGroup = forkPathData.group;
  const forkSignpost = forkPathData.forkSignpost;
  const rockPerchMesh = forkPathData.rockPerchMesh;
  const isForkEnv =
    envType === "forest_fork_path" ||
    vLow.includes("fork in the path") ||
    vLow.includes("diverging paths") ||
    vLow.includes("two paths") ||
    vLow.includes("fork");
  forestForkPathGroup.visible = isForkEnv;
  forestForkPathGroup.userData = { envActive: isForkEnv };
  group.add(forestForkPathGroup);

  // 8. Forest Fallen Log Group (Strictly isolated to forest fallen log environments)
  const fallenLogData = buildForestFallenLogGroup();
  const forestFallenLogGroup = fallenLogData.group;
  const obstacleFallenLog = fallenLogData.obstacleFallenLog;
  const trappedCageHollow = fallenLogData.trappedCageHollow;
  const isLogEnv =
    (envType === "forest_fallen_log" ||
    (envType.includes("forest") && (vLow.includes("fallen log") || vLow.includes("trapped underneath")))) &&
    !envType.includes("volcano") &&
    !envType.includes("prehistoric") &&
    !vLow.includes("dinosaur") &&
    !vLow.includes("island");
  forestFallenLogGroup.visible = isLogEnv;
  forestFallenLogGroup.userData = { envActive: isLogEnv };
  group.add(forestFallenLogGroup);

  // 9. Magical Waterfall Group (Strictly isolated to magical waterfall environments)
  const waterfallData = buildMagicalWaterfallGroup();
  const magicalWaterfallGroup = waterfallData.group;
  const waterfallCascadeMesh = waterfallData.waterfallCascadeMesh;
  const waterfallPondMesh = waterfallData.waterfallPondMesh;
  const waterfallRainbowArch = waterfallData.waterfallRainbowArch;
  const isWaterfallEnv = envType === "magical_waterfall";
  waterfallRainbowArch.visible = Boolean(vLow.includes("rainbow") || envType === "dark_rainbow_castle");
  magicalWaterfallGroup.visible = isWaterfallEnv;
  magicalWaterfallGroup.userData = { envActive: isWaterfallEnv };
  group.add(magicalWaterfallGroup);

  // 10. Flower Meadow Group (Strictly isolated to flower meadow environments)
  const meadowData = buildFlowerMeadowGroup();
  const flowerMeadowGroup = meadowData.group;
  const meadowButterflies = meadowData.meadowButterflies;
  const isMeadowEnv =
    envType === "flower_meadow" ||
    (vLow.includes("flower meadow") && !vLow.includes("island") && !vLow.includes("volcano"));
  flowerMeadowGroup.visible = isMeadowEnv;
  flowerMeadowGroup.userData = { envActive: isMeadowEnv };
  group.add(flowerMeadowGroup);

  // 11. Sunset Hill Group (Strictly isolated to sunset hill environments)
  const sunsetData = buildSunsetHillGroup();
  const sunsetHillGroup = sunsetData.group;
  const sunsetKnollMesh = sunsetData.sunsetKnollMesh;
  const isSunsetEnv =
    envType === "sunset_hill" ||
    envType === "grassy_hill_sunset" ||
    (vLow.includes("sunset hill") && !vLow.includes("island") && !vLow.includes("volcano"));
  sunsetHillGroup.visible = isSunsetEnv;
  sunsetHillGroup.userData = { envActive: isSunsetEnv };
  group.add(sunsetHillGroup);

  // 12. Volcano & Prehistoric Island Group
  const volcanoData = buildVolcanoIslandGroup();
  const volcanoIslandGroup = volcanoData.group;
  const volcanoLavaCrater = volcanoData.volcanoLavaCrater;
  const volcanoSmokePuffs = volcanoData.volcanoSmokePuffs;
  const volcanoLavaStreams = volcanoData.volcanoLavaStreams;
  const isVolcanoEnv =
    envType === "volcano_island" ||
    envType === "volcanic_cavern" ||
    envType === "prehistoric_island" ||
    vLow.includes("volcano") ||
    vLow.includes("lava") ||
    vLow.includes("prehistoric");
  volcanoIslandGroup.visible = isVolcanoEnv;
  volcanoIslandGroup.userData = { envActive: isVolcanoEnv };
  group.add(volcanoIslandGroup);

  return {
    group,
    envType,
    easelGroup,
    goldenBoxGroup,
    goldenBoxLid,
    heroCrystalGroup,
    goldenFlowerGroup,
    skyBeam,
    skyBeamRings,
    magicTreeRig,
    bridgePlanks,
    magicBranch,
    hairLasso,
    bloomFlowers,
    goldenAuraDome,
    burstButterflies,
    worldMaximus,
    shoulderPascal,
    skyLanterns,
    goldenKeyGroup,
    bananaShoesGroup,
    shadowBeastRig,
    shadowBeastEyes,
    goldenShieldSphere,
    hologramCrystalGroup,
    floatingCastleProp,
    stoneTowerStructure,
    towerWindowSill,
    towerAnchorRing,
    climbingRopeGroup,
    ropeHookMesh,
    ropeSplineMesh,
    castleArchwayDoorGroup,
    castleDoorPivot,
    riverSteppingStonesGroup,
    steppingStones,
    riverWaterMesh,
    waterSmileyGroup,
    candyForestBlockedGroup,
    fallenLogGroup,
    goldenPuzzleDoorGroup,
    puzzleDoorLeftPivot,
    puzzleDoorRightPivot,
    puzzleKeyFlower,
    puzzleKeyCrystal,
    puzzleKeyStar,
    shadowCreatureGroup,
    shadowCreatureRig,
    shadowCreatureEyes,
    rainbowHeartMesh,
    rainbowAltarBeamGroup,
    rainbowAltarMachine,
    rainbowSkyBeamMesh,
    rainbowBeamRings,
    villageRainbowGroup,
    skyRainbowArch,
    flyingKiteGroup,
    butterflyMessenger,
    rainbowBubbleParticles,
    forestForkPathGroup,
    forkSignpost,
    rockPerchMesh,
    forestFallenLogGroup,
    obstacleFallenLog,
    trappedCageHollow,
    magicalWaterfallGroup,
    waterfallCascadeMesh,
    waterfallPondMesh,
    waterfallRainbowArch,
    flowerMeadowGroup,
    meadowButterflies,
    sunsetHillGroup,
    sunsetKnollMesh,
    volcanoIslandGroup,
    volcanoLavaCrater,
    volcanoSmokePuffs,
    volcanoLavaStreams,
    novelProps,
    novelRoadsideProps,
  };
}

export interface SimpleCharPoseRef {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  defaultHeadY?: number;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftElbowPivot?: THREE.Group;
  rightElbowPivot?: THREE.Group;
  leftKneePivot?: THREE.Group;
  rightKneePivot?: THREE.Group;
  hairBraid?: THREE.Group;
  hairGlowMats?: THREE.MeshPhysicalMaterial[];
  socketHandR?: THREE.Group;
  socketHandL?: THREE.Group;
  socketBack?: THREE.Group;
  socketHead?: THREE.Group;
  socketPelvis?: THREE.Group;
  collisionRadius?: number;
}

/**
 * Resets all joints, positions, and rotations of a character rig to neutral upright baseline.
 * Prevents sleeping, lying, or sitting poses from bleeding into subsequent scenes/beats.
 */
export function resetRigToDefaultPose(rig: SimpleCharPoseRef) {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.bodyGroup.position.set(0, 0, 0);
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.bodyGroup.scale.set(1, 1, 1);

  const defHeadY =
    rig.defaultHeadY ??
    (rig.headGroup.userData && rig.headGroup.userData.defaultY) ??
    (rig.headGroup.position.y > 0.4 ? rig.headGroup.position.y : 1.1);

  if (rig.headGroup.userData && !rig.headGroup.userData.defaultY) {
    rig.headGroup.userData.defaultY = defHeadY;
  }

  rig.headGroup.position.set(0, defHeadY, 0);
  if (typeof rig.headGroup.rotation.order !== "string" || rig.headGroup.rotation.order !== "XYZ") {
    rig.headGroup.rotation.order = "XYZ";
  }
  rig.headGroup.rotation.set(0, 0, 0);

  rig.leftArmPivot.rotation.set(0, 0, -0.16);
  rig.rightArmPivot.rotation.set(0, 0, 0.16);
  rig.leftLegPivot.rotation.set(0, 0, 0);
  rig.rightLegPivot.rotation.set(0, 0, 0);

  if (rig.leftElbowPivot) rig.leftElbowPivot.rotation.set(-0.18, 0, 0);
  if (rig.rightElbowPivot) rig.rightElbowPivot.rotation.set(-0.18, 0, 0);
  if (rig.leftKneePivot) rig.leftKneePivot.rotation.set(0.05, 0, 0);
  if (rig.rightKneePivot) rig.rightKneePivot.rotation.set(0.05, 0, 0);
}

/**
 * Dynamic collision avoidance and physical safe separation solver.
 * Ensures characters never overlap or penetrate each other regardless of screen aspect ratio (9:16 Shorts or 16:9),
 * respecting physical bounding radii (turtle shells, princess gowns, deer antlers, etc.) with safety buffering.
 */
export function enforceDynamicDuoSpacing(
  heroRig: SimpleCharPoseRef,
  companionRig: SimpleCharPoseRef | null,
  isPortrait: boolean = false,
  customMinDist?: number
): void {
  if (!companionRig || !companionRig.root.visible || !heroRig.root.visible) return;

  // If characters are on vastly different vertical levels (e.g. tower window vs ground)
  if (Math.abs(companionRig.root.position.y - heroRig.root.position.y) > 1.2) return;

  const rA = heroRig.collisionRadius ?? 0.48;
  const rB = companionRig.collisionRadius ?? 0.48;
  const padding = isPortrait ? 0.20 : 0.28;
  const minSafeDist = Math.max(isPortrait ? 0.90 : 1.05, customMinDist ?? (rA + rB + padding));

  const heroPos = heroRig.root.position;
  const compPos = companionRig.root.position;

  // 1. Lateral Side-by-Side Separation (X-axis priority):
  // Guarantee characters stand side-by-side across the screen rather than occluding along the Z depth axis.
  const minLateralSpread = isPortrait ? 0.82 : 1.45;
  const curLateralSpread = Math.abs(compPos.x - heroPos.x);
  if (curLateralSpread < minLateralSpread) {
    const neededX = (minLateralSpread - curLateralSpread) * 0.5;
    if (heroPos.x <= compPos.x) {
      heroPos.x -= neededX;
      compPos.x += neededX;
    } else {
      heroPos.x += neededX;
      compPos.x -= neededX;
    }
  }

  // 2. Subtle Micro Z-Depth Stagger (0.06m - 0.10m):
  // Prevents mesh z-fighting while ensuring both characters face the camera side-by-side.
  const targetZDiff = isPortrait ? 0.10 : 0.06;
  const curZDiff = Math.abs(compPos.z - heroPos.z);
  if (curZDiff < targetZDiff) {
    const neededZ = (targetZDiff - curZDiff) * 0.5;
    if (heroPos.z >= compPos.z) {
      heroPos.z += neededZ;
      compPos.z -= neededZ;
    } else {
      heroPos.z -= neededZ;
      compPos.z += neededZ;
    }
  }

  // 3. Collision clearance solver with 90%+ lateral (X) resolution priority:
  let dx = compPos.x - heroPos.x;
  let dz = compPos.z - heroPos.z;
  let dist2D = Math.hypot(dx, dz);

  if (dist2D < 0.001) {
    dx = 0.08;
    dist2D = 0.08;
  }

  if (dist2D < minSafeDist) {
    const overlap = minSafeDist - dist2D;
    // Lateral-first resolution direction:
    let nx = dx >= 0 ? 0.94 : -0.94;
    let nz = dz >= 0 ? 0.12 : -0.12;
    const len = Math.hypot(nx, nz);
    nx /= len;
    nz /= len;

    heroPos.x -= nx * (overlap * 0.5);
    heroPos.z -= nz * (overlap * 0.5);
    compPos.x += nx * (overlap * 0.5);
    compPos.z += nz * (overlap * 0.5);
  }

  // Strict lateral boundary clamping:
  // In portrait mode (9:16), clamp to [-0.75, 0.75]
  // In landscape mode (16:9), clamp to [-2.20, 2.20]
  // This guarantees characters are never pushed past the camera view borders.
  if (isPortrait) {
    heroPos.x = Math.max(-0.75, Math.min(0.75, heroPos.x));
    compPos.x = Math.max(-0.75, Math.min(0.75, compPos.x));
  } else {
    heroPos.x = Math.max(-2.20, Math.min(2.20, heroPos.x));
    compPos.x = Math.max(-2.20, Math.min(2.20, compPos.x));
  }
}

/**
 * Dynamic ensemble collision avoidance solver for N simultaneous characters on stage.
 * Uses relaxation iterations to resolve multi-body spatial crowding and maintain non-overlapping clearances.
 */
export function enforceMultiCharacterSpacing(
  activeRigs: SimpleCharPoseRef[],
  isPortrait: boolean = false,
  customMinDist?: number
): void {
  const visibleRigs = activeRigs.filter((r) => r.root.visible);
  if (visibleRigs.length < 2) return;

  const N = visibleRigs.length;
  // 1. Arrange characters side-by-side in a horizontal arc with guaranteed distinct X corridors:
  visibleRigs.sort((a, b) => a.root.position.x - b.root.position.x);

  const maxTotalSpan = isPortrait ? 1.45 : 3.8;
  const perCharStep = isPortrait ? 0.48 : 1.15;
  const actualSpan = Math.min(maxTotalSpan, (N - 1) * perCharStep);

  for (let idx = 0; idx < N; idx++) {
    const frac = N > 1 ? idx / (N - 1) : 0.5;
    const targetX = -actualSpan / 2 + frac * actualSpan;
    visibleRigs[idx].root.position.x = THREE.MathUtils.lerp(visibleRigs[idx].root.position.x, targetX, 0.65);
    const arcZ = 0.15 - 0.06 * Math.sin(frac * Math.PI) + (idx % 2 === 0 ? 0.03 : -0.03);
    visibleRigs[idx].root.position.z = arcZ;
  }

  const iterations = visibleRigs.length > 2 ? 6 : 4;
  const padding = isPortrait ? 0.18 : 0.25;

  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < visibleRigs.length; i++) {
      for (let j = i + 1; j < visibleRigs.length; j++) {
        const rigA = visibleRigs[i];
        const rigB = visibleRigs[j];
        if (Math.abs(rigB.root.position.y - rigA.root.position.y) > 1.2) continue;

        const rA = rigA.collisionRadius ?? 0.48;
        const rB = rigB.collisionRadius ?? 0.48;
        const minSafeDist = Math.max(isPortrait ? 0.85 : 1.10, customMinDist ?? (rA + rB + padding));

        const posA = rigA.root.position;
        const posB = rigB.root.position;

        let dx = posB.x - posA.x;
        let dz = posB.z - posA.z;
        let dist2D = Math.hypot(dx, dz);

        if (dist2D < 0.001) {
          dx = (j - i) * 0.15 || 0.10;
          dist2D = Math.abs(dx);
        }

        if (dist2D < minSafeDist) {
          const overlap = minSafeDist - dist2D;
          let nx = dx >= 0 ? 0.94 : -0.94;
          let nz = dz >= 0 ? 0.10 : -0.10;
          const len = Math.hypot(nx, nz);
          nx /= len;
          nz /= len;

          posA.x -= nx * (overlap * 0.5);
          posA.z -= nz * (overlap * 0.5);
          posB.x += nx * (overlap * 0.5);
          posB.z += nz * (overlap * 0.5);
        }
      }
    }
  }

  // Constrain all characters within comfortable camera frustum boundaries
  // Clamping to 0.75 in portrait and 2.20 in landscape strictly prevents screen cutting
  for (const rig of visibleRigs) {
    const pos = rig.root.position;
    if (isPortrait) {
      pos.x = Math.max(-0.75, Math.min(0.75, pos.x));
    } else {
      pos.x = Math.max(-2.20, Math.min(2.20, pos.x));
    }
  }
}

/**
 * Ensures props (e.g. fruit baskets, campfire, tables) and characters maintain clear visual clearance,
 * preventing clipping or overlap.
 */
export function enforceCharacterPropClearance(
  activeRigs: SimpleCharPoseRef[],
  propPos: THREE.Vector3,
  propRadius: number = 0.38,
  isPortrait: boolean = false
): void {
  const visibleRigs = activeRigs.filter((r) => r.root.visible);
  for (const rig of visibleRigs) {
    const charPos = rig.root.position;
    const charRadius = rig.collisionRadius ?? 0.44;
    const minSafe = charRadius + propRadius + (isPortrait ? 0.14 : 0.20);

    let dx = charPos.x - propPos.x;
    let dz = charPos.z - propPos.z;
    let dist2D = Math.hypot(dx, dz);

    if (dist2D < minSafe) {
      const overlap = minSafe - dist2D;
      let nx = dist2D > 0.001 ? dx / dist2D : 0.7;
      let nz = dist2D > 0.001 ? dz / dist2D : 0.7;
      charPos.x += nx * overlap;
      charPos.z += nz * overlap;
    }
  }
}

/**
 * Prevents characters from clipping or penetrating into 3D environmental obstacles
 * (fallen logs, signposts, boulders, waterfall ponds, perches).
 */
export function enforceCharacterEnvironmentClearance(
  activeRigs: SimpleCharPoseRef[],
  beatProps: BeatProps3D | undefined,
  isPortrait: boolean = false
): void {
  if (!beatProps) return;
  const visibleRigs = activeRigs.filter((r) => r.root.visible);
  if (visibleRigs.length === 0) return;

  for (const rig of visibleRigs) {
    const pos = rig.root.position;
    const r = rig.collisionRadius ?? 0.46;

    // 1. Fork Path Signpost: centered at (0, 0, -0.6) with radius ~0.35m
    if (beatProps.forestForkPathGroup && beatProps.forestForkPathGroup.visible) {
      const spkX = 0;
      const spkZ = -0.6;
      const dist = Math.hypot(pos.x - spkX, pos.z - spkZ);
      const minDist = r + 0.38;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        pos.x += ((pos.x - spkX) / dist) * push;
        pos.z += ((pos.z - spkZ) / dist) * push;
      }
    }

    // 2. Forest Fallen Log Obstacle: log trunk spans X from -1.2 to 1.2, Z around -0.35
    if (beatProps.forestFallenLogGroup && beatProps.forestFallenLogGroup.visible) {
      // If character is Benny in the trapped hollow (Z < -0.35), keep him safe in hollow;
      // otherwise, if character is on main stage (Z > -0.35), prevent intersecting the log (keep Z >= 0.14)
      if (pos.z > -0.30 && pos.z < 0.14 && Math.abs(pos.x) < 1.3) {
        pos.z = 0.16 + (isPortrait ? 0.04 : 0.0);
      }
    }

    // 3. Magical Waterfall Cascade Rock & Pond
    if (beatProps.magicalWaterfallGroup && beatProps.magicalWaterfallGroup.visible) {
      // Pond center is at (0, 0, -1.8). Bank is at Z = -0.42. Prevent characters from walking into the deep water/rock face.
      if (pos.z < -0.42) {
        pos.z = -0.40;
      }
    }

    // 4. Perch Boulder in fork path
    if (beatProps.rockPerchMesh && beatProps.forestForkPathGroup?.visible) {
      const bX = 1.15;
      const bZ = 0.25;
      // Only push away characters standing on ground (Y < 0.3)
      if (pos.y < 0.3) {
        const dist = Math.hypot(pos.x - bX, pos.z - bZ);
        const minDist = r + 0.44;
        if (dist < minDist && dist > 0.001) {
          const push = minDist - dist;
          pos.x += ((pos.x - bX) / dist) * push;
          pos.z += ((pos.z - bZ) / dist) * push;
        }
      }
    }

    // 5. Novel 3D Props Clearance: ensure character never penetrates within radius of novel props
    if (beatProps.novelProps && beatProps.novelProps.length > 0) {
      for (const nProp of beatProps.novelProps) {
        if (!nProp.visible) continue;
        const pX = nProp.position.x;
        const pZ = nProp.position.z;
        const pDist = Math.hypot(pos.x - pX, pos.z - pZ);
        const pMinDist = r + 0.45;
        if (pDist < pMinDist && pDist > 0.001) {
          const push = pMinDist - pDist;
          pos.x += ((pos.x - pX) / pDist) * push * 0.5;
          pos.z += ((pos.z - pZ) / pDist) * push;
        }
      }
    }
  }
}

/**
 * Choreographs exact script visuals per beat_tag on top of base dialogue animation.
 */
export function animateBeatChoreography3D(
  beatTag: string | undefined,
  heroRig: SimpleCharPoseRef,
  companionRig: SimpleCharPoseRef | null,
  beatProps: BeatProps3D | undefined,
  t: number,
  progress: number,
  activeSpeaker: "hero" | "companion" | "narrator" | "none",
  microActions?: MicroAction[],
  isPortrait: boolean = false
): boolean {
  if (!beatTag || !beatProps) return false;

  // Always reset hero and companion rig to clean neutral upright baseline before applying beat pose
  resetRigToDefaultPose(heroRig);
  if (companionRig) {
    resetRigToDefaultPose(companionRig);
    companionRig.root.visible = true;
  }

  const setHairGlow = (rig: SimpleCharPoseRef, intensity: number) => {
    rig.hairGlowMats?.forEach((m) => {
      m.emissive.set("#FACC15");
      m.emissiveIntensity = intensity;
    });
  };
  setHairGlow(heroRig, 0.10);
  if (companionRig) setHairGlow(companionRig, 0.0);

  // Reset prop visibility cleanly before activating beat props
  if (beatProps.easelGroup) beatProps.easelGroup.visible = false;
  if (beatProps.goldenBoxGroup) beatProps.goldenBoxGroup.visible = false;
  if (beatProps.heroCrystalGroup) beatProps.heroCrystalGroup.visible = false;
  if (beatProps.goldenFlowerGroup) beatProps.goldenFlowerGroup.visible = false;
  if (beatProps.skyBeam) beatProps.skyBeam.visible = false;
  if (beatProps.hairLasso) beatProps.hairLasso.visible = false;
  if (beatProps.goldenAuraDome) beatProps.goldenAuraDome.visible = false;
  if (beatProps.goldenKeyGroup) beatProps.goldenKeyGroup.visible = false;
  if (beatProps.bananaShoesGroup) beatProps.bananaShoesGroup.visible = false;
  if (beatProps.shadowBeastRig) beatProps.shadowBeastRig.visible = false;
  if (beatProps.goldenShieldSphere) beatProps.goldenShieldSphere.visible = false;
  if (beatProps.hologramCrystalGroup) beatProps.hologramCrystalGroup.visible = false;
  if (beatProps.floatingCastleProp) beatProps.floatingCastleProp.visible = false;
  if (beatProps.stoneTowerStructure) beatProps.stoneTowerStructure.visible = false;
  if (beatProps.climbingRopeGroup) beatProps.climbingRopeGroup.visible = false;
  if (beatProps.castleArchwayDoorGroup) beatProps.castleArchwayDoorGroup.visible = false;
  if (beatProps.riverSteppingStonesGroup) beatProps.riverSteppingStonesGroup.visible = false;
  if (beatProps.candyForestBlockedGroup) beatProps.candyForestBlockedGroup.visible = false;
  if (beatProps.goldenPuzzleDoorGroup) beatProps.goldenPuzzleDoorGroup.visible = false;
  if (beatProps.shadowCreatureGroup) beatProps.shadowCreatureGroup.visible = false;
  if (beatProps.rainbowAltarBeamGroup) beatProps.rainbowAltarBeamGroup.visible = false;
  if (beatProps.villageRainbowGroup) beatProps.villageRainbowGroup.visible = false;
  // Check if microActions route to tower climbing or door opening
  let resolvedTag = beatTag;
  if (microActions && microActions.length > 0) {
    const hasClimb = microActions.some((m) =>
      m.action_name.includes("climb") || m.action_name.includes("rope") || m.action_name.includes("tower")
    );
    if (hasClimb) {
      resolvedTag = "climb_tower_rope";
    }
    const hasDoor = microActions.some((m) =>
      m.action_name.includes("door") || m.action_name.includes("castle") || m.action_name.includes("gate")
    );
    if (hasDoor) {
      resolvedTag = "open_castle_door";
    }
  }

  // Preserve story environment group visibility persistently across the entire scene
  if (beatProps.forestForkPathGroup) {
    beatProps.forestForkPathGroup.visible = Boolean(
      beatProps.forestForkPathGroup.userData?.envActive ||
      resolvedTag === "coco_fork_perch"
    );
  }
  if (beatProps.forestFallenLogGroup) {
    beatProps.forestFallenLogGroup.visible = Boolean(
      beatProps.forestFallenLogGroup.userData?.envActive ||
      resolvedTag === "benny_trapped_branch" ||
      resolvedTag === "leo_pushes_branch_rescue"
    );
  }
  if (beatProps.magicalWaterfallGroup) {
    beatProps.magicalWaterfallGroup.visible = Boolean(
      beatProps.magicalWaterfallGroup.userData?.envActive ||
      resolvedTag === "magical_waterfall_rainbow"
    );
  }
  if (beatProps.flowerMeadowGroup) {
    beatProps.flowerMeadowGroup.visible = Boolean(
      beatProps.flowerMeadowGroup.userData?.envActive ||
      resolvedTag === "flower_meadow_journey"
    );
  }
  if (beatProps.sunsetHillGroup) {
    beatProps.sunsetHillGroup.visible = Boolean(
      beatProps.sunsetHillGroup.userData?.envActive ||
      resolvedTag === "sunset_hill_triumph" ||
      resolvedTag === "hillside_sunset_bubbles"
    );
  }

  // Always animate continuous ambient dynamics for visible environment groups on every frame:
  if (beatProps.magicalWaterfallGroup?.visible && beatProps.waterfallCascadeMesh) {
    beatProps.waterfallCascadeMesh.position.y = 2.7 + Math.sin(t * 6.0) * 0.03;
    if (beatProps.waterfallPondMesh) {
      beatProps.waterfallPondMesh.rotation.y = t * 0.25;
    }
  }
  if (beatProps.flowerMeadowGroup?.visible && beatProps.meadowButterflies) {
    beatProps.meadowButterflies.forEach((bf) => {
      const { baseX, baseY, phase } = bf.userData;
      bf.position.x = baseX + Math.sin(t * 2.2 + phase) * 0.45;
      bf.position.y = baseY + Math.cos(t * 3.1 + phase) * 0.25;
      bf.rotation.y = Math.sin(t * 2.2 + phase) * 0.65;
    });
  }

  // Animate Volcano crater lava pulsation and rising smoke particle columns
  if (beatProps.volcanoIslandGroup?.visible) {
    if (beatProps.volcanoLavaCrater) {
      const lavaMat = beatProps.volcanoLavaCrater.material as THREE.MeshStandardMaterial;
      if (lavaMat && "emissiveIntensity" in lavaMat) {
        lavaMat.emissiveIntensity = 2.0 + Math.sin(t * 3.5) * 0.5;
      }
    }
    if (beatProps.volcanoSmokePuffs) {
      beatProps.volcanoSmokePuffs.forEach((puff) => {
        const { baseX, baseY, baseZ, phase, baseScale } = puff.userData;
        const progress = ((t * 0.9 + phase) % 5.0) / 5.0;
        puff.position.y = baseY + progress * 5.2;
        puff.position.x = baseX + Math.sin(t * 0.8 + phase) * (0.35 + progress * 0.8);
        puff.position.z = baseZ + Math.cos(t * 0.6 + phase) * (0.2 + progress * 0.5);
        puff.scale.setScalar(baseScale * (1.0 + progress * 1.6));
      });
    }
  }

  // Always softly sway lanterns when present
  beatProps.skyLanterns.forEach((l) => {
    if (!l.visible) return;
    const { baseX, baseY, phase } = l.userData;
    l.position.x = baseX + Math.sin(t * 0.7 + phase) * 0.35;
    l.position.y = ((baseY + t * 0.52) % 5.5) + 0.6;
  });

  const handled = (() => {
    switch (resolvedTag) {
    case "climb_tower_rope":
    case "throw_rope_tower":
    case "flynn_climb_tower": {
      if (beatProps.stoneTowerStructure) beatProps.stoneTowerStructure.visible = true;
      if (beatProps.climbingRopeGroup) beatProps.climbingRopeGroup.visible = true;

      // Rapunzel standing at tower window sill if companion present
      if (companionRig) {
        companionRig.root.position.set(0, 8.12, 1.95);
        companionRig.root.rotation.set(0, 0, 0);
        companionRig.headGroup.rotation.x = 0.32; // gazing down at Flynn
        companionRig.headGroup.rotation.y = Math.sin(t * 1.5) * 0.12;
        companionRig.leftArmPivot.rotation.set(-0.85, 0, 0.25);
        companionRig.rightArmPivot.rotation.set(-0.85, 0, -0.25);
        if (companionRig.hairBraid) {
          companionRig.hairBraid.rotation.x = 0.45;
        }
      }

      // Flynn climbs tower in 8 distinct physical sequential stages across progress:
      if (progress < 0.15) {
        // 1. Walk to tower base
        const p1 = progress / 0.15;
        const walkSwing = Math.sin(t * 10.0) * 0.65;
        heroRig.root.position.set(-2.8 + p1 * 2.6, 0, 2.0 - p1 * 1.4);
        heroRig.root.rotation.y = Math.atan2(0.2, 0.6 - heroRig.root.position.z);
        heroRig.leftLegPivot.rotation.x = walkSwing;
        heroRig.rightLegPivot.rotation.x = -walkSwing;
        heroRig.leftArmPivot.rotation.x = -walkSwing * 0.7;
        heroRig.rightArmPivot.rotation.x = walkSwing * 0.7;
        heroRig.bodyGroup.position.y = Math.abs(Math.sin(t * 10.0)) * 0.08;
      } else if (progress < 0.25) {
        // 2. Uncoil and equip climbing rope
        const p2 = (progress - 0.15) / 0.1;
        heroRig.root.position.set(-0.2, 0, 0.6);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.headGroup.rotation.x = -0.55; // looking up at high tower
        heroRig.rightArmPivot.rotation.set(-1.1 + p2 * 0.6, 0, 0.25);
        if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.85 + p2 * 0.3;
        heroRig.leftArmPivot.rotation.set(-0.35, 0, -0.25);
      } else if (progress < 0.42) {
        // 3. Throw rope with ballistic trajectory
        const p3 = (progress - 0.25) / 0.17;
        heroRig.root.position.set(-0.2, 0, 0.6);
        heroRig.root.rotation.set(0, 0, 0);
        if (p3 < 0.35) {
          // Windup
          const wP = p3 / 0.35;
          heroRig.bodyGroup.rotation.x = -0.25 * wP;
          heroRig.rightArmPivot.rotation.set(0.85 * wP, 0, 0.3);
          if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -1.1 * wP;
        } else {
          // Whipping release & launch
          const throwP = (p3 - 0.35) / 0.65;
          heroRig.bodyGroup.rotation.x = 0.18;
          heroRig.rightArmPivot.rotation.set(-2.2, 0, 0.15);
          if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.25;
          heroRig.headGroup.rotation.x = -0.65;

          // Parabolic ballistic arc for grappling hook
          if (beatProps.ropeHookMesh) {
            const hookX = THREE.MathUtils.lerp(-0.15, 0, throwP);
            const hookZ = THREE.MathUtils.lerp(0.65, 2.52, throwP);
            const hookY = THREE.MathUtils.lerp(1.35, 8.55, throwP) + Math.sin(throwP * Math.PI) * 4.5;
            beatProps.ropeHookMesh.position.set(hookX, hookY, hookZ);
            beatProps.ropeHookMesh.rotation.x = t * 12.0;
          }
        }
      } else if (progress < 0.5) {
        // 4. Rope hook latches & pull test
        const p4 = (progress - 0.42) / 0.08;
        if (beatProps.ropeHookMesh) {
          beatProps.ropeHookMesh.position.set(0, 8.55, 2.52);
          beatProps.ropeHookMesh.rotation.set(0, 0, 0);
        }
        heroRig.root.position.set(0, 0, 0.6);
        const pullTug = Math.sin(p4 * Math.PI * 4) * 0.18;
        heroRig.leftArmPivot.rotation.set(-0.75 + pullTug, 0, 0.15);
        heroRig.rightArmPivot.rotation.set(-0.95 + pullTug, 0, -0.15);
        heroRig.bodyGroup.position.y = -Math.abs(pullTug) * 0.12;
      } else if (progress < 0.58) {
        // 5. Dual-hand rope grip
        heroRig.root.position.set(0, 0, 0.6);
        heroRig.leftArmPivot.rotation.set(-1.85, 0, 0.22);
        heroRig.rightArmPivot.rotation.set(-1.95, 0, -0.18);
        if (heroRig.leftElbowPivot) heroRig.leftElbowPivot.rotation.x = -0.45;
        if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.45;
        heroRig.headGroup.rotation.x = -0.55;
      } else if (progress < 0.82) {
        // 6. Physical vertical rope climb!
        const climbP = (progress - 0.58) / 0.24;
        const climbY = THREE.MathUtils.lerp(0.15, 7.85, climbP);
        heroRig.root.position.set(Math.sin(t * 5.0) * 0.08, climbY, 0.6 + climbP * 1.7);
        heroRig.root.rotation.set(0.15, 0, 0);

        const climbCycle = Math.sin(t * 7.5);
        heroRig.leftArmPivot.rotation.set(-1.9 + climbCycle * 0.55, 0, 0.25);
        heroRig.rightArmPivot.rotation.set(-1.9 - climbCycle * 0.55, 0, -0.25);
        if (heroRig.leftElbowPivot) heroRig.leftElbowPivot.rotation.x = -0.65 - climbCycle * 0.35;
        if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.65 + climbCycle * 0.35;

        heroRig.leftLegPivot.rotation.set(-0.55 - climbCycle * 0.35, 0, -0.12);
        heroRig.rightLegPivot.rotation.set(-0.55 + climbCycle * 0.35, 0, 0.12);
        if (heroRig.leftKneePivot) heroRig.leftKneePivot.rotation.x = 0.95 + climbCycle * 0.4;
        if (heroRig.rightKneePivot) heroRig.rightKneePivot.rotation.x = 0.95 - climbCycle * 0.4;
        heroRig.headGroup.rotation.x = -0.35;
      } else if (progress < 0.92) {
        // 7. Reach window ledge & grab stone sill
        const p7 = (progress - 0.82) / 0.1;
        heroRig.root.position.set(0, 8.05 + p7 * 0.15, 2.38);
        heroRig.root.rotation.set(0.08, 0, 0);
        heroRig.leftArmPivot.rotation.set(-1.25, 0, 0.35);
        heroRig.rightArmPivot.rotation.set(-1.25, 0, -0.35);
        if (heroRig.leftElbowPivot) heroRig.leftElbowPivot.rotation.x = -0.85;
        if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.85;
        heroRig.headGroup.rotation.x = 0.25;
      } else {
        // 8. Climb inside window & stand in Rapunzel's tower!
        const p8 = (progress - 0.92) / 0.08;
        heroRig.root.position.set(0, 8.2 + Math.sin(p8 * Math.PI) * 0.25, 2.38 - p8 * 0.85);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.leftLegPivot.rotation.set(0, 0, 0);
        heroRig.rightLegPivot.rotation.set(0, 0, 0);
        heroRig.leftArmPivot.rotation.set(-0.35, 0, 0.15);
        heroRig.rightArmPivot.rotation.set(-0.45, 0, -0.15);
        heroRig.headGroup.rotation.set(0, Math.sin(t * 1.8) * 0.15, 0);
      }
      return true;
    }

    case "open_castle_door":
    case "enter_ancient_castle": {
      if (beatProps.castleArchwayDoorGroup) beatProps.castleArchwayDoorGroup.visible = true;
      const doorOpen = Math.min(1.48, progress * 2.2);
      if (beatProps.castleDoorPivot) {
        beatProps.castleDoorPivot.rotation.y = doorOpen;
      }
      const hz = THREE.MathUtils.lerp(1.8, -1.6, progress);
      heroRig.root.position.set(0, 0, hz);
      heroRig.root.rotation.set(0, 0, 0);
      const walkSwing = Math.sin(t * 8.5) * 0.6;
      heroRig.leftLegPivot.rotation.x = walkSwing;
      heroRig.rightLegPivot.rotation.x = -walkSwing;
      heroRig.bodyGroup.position.y = Math.abs(Math.sin(t * 8.5)) * 0.07;
      if (progress < 0.45) {
        heroRig.rightArmPivot.rotation.set(-1.1, 0, 0.15);
        if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.45;
        heroRig.leftArmPivot.rotation.x = -walkSwing * 0.6;
      } else {
        heroRig.leftArmPivot.rotation.x = -walkSwing * 0.6;
        heroRig.rightArmPivot.rotation.x = walkSwing * 0.6;
      }
      return true;
    }
    case "painting_sunset": {
      if (beatProps.easelGroup) beatProps.easelGroup.visible = true;
      if (beatProps.goldenBoxGroup) {
        beatProps.goldenBoxGroup.visible = true;
        if (beatProps.goldenBoxLid) beatProps.goldenBoxLid.rotation.x = 0;
      }
      // Rapunzel paints on left easel while Flynn walks toward her from right carrying box
      heroRig.root.position.set(-0.92, 0, 0.25);
      heroRig.root.rotation.y = -0.35;
      heroRig.rightArmPivot.rotation.x = -1.05 + Math.sin(t * 6.5) * 0.18;
      heroRig.rightArmPivot.rotation.z = -0.22 + Math.cos(t * 5.2) * 0.14;
      if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.55;

      if (companionRig) {
        const walkIn = Math.min(1, progress * 1.4);
        const cx = 1.65 - walkIn * 0.85;
        companionRig.root.position.set(cx, 0, 0.25);
        companionRig.root.rotation.y = -0.68;
        companionRig.leftArmPivot.rotation.x = -0.82;
        companionRig.rightArmPivot.rotation.x = -0.82;
        if (beatProps.goldenBoxGroup) {
          beatProps.goldenBoxGroup.position.set(cx - 0.32, 0.96, 0.32);
        }
      }
      return true;
    }

    case "open_golden_box": {
      const boxSpacing = isPortrait ? 0.48 : 0.78;
      heroRig.root.position.set(-boxSpacing, 0, 0.18);
      heroRig.root.rotation.y = 0.65;
      if (companionRig) {
        companionRig.root.position.set(boxSpacing, 0, 0.18);
        companionRig.root.rotation.y = -0.65;
        companionRig.leftArmPivot.rotation.x = -0.88;
        companionRig.rightArmPivot.rotation.x = -0.88;
      }
      if (beatProps.goldenBoxGroup) {
        beatProps.goldenBoxGroup.visible = true;
        beatProps.goldenBoxGroup.position.set(0.28, 0.96, 0.24);
        if (beatProps.goldenBoxLid) {
          beatProps.goldenBoxLid.rotation.x = -Math.min(1.55, progress * 2.4 + 0.45);
        }
      }
      if (beatProps.heroCrystalGroup) {
        beatProps.heroCrystalGroup.visible = true;
        const floatY = 1.24 + Math.min(0.42, progress * 0.55) + Math.sin(t * 3.5) * 0.05;
        beatProps.heroCrystalGroup.position.set(0.28, floatY, 0.28);
        beatProps.heroCrystalGroup.rotation.y = t * 1.9;
      }
      return true;
    }

    case "crystal_beam_sky": {
      heroRig.root.position.set(-0.88, 0, 0.2);
      heroRig.root.rotation.y = 0.55;
      heroRig.headGroup.rotation.x = -0.45;
      heroRig.leftArmPivot.rotation.z = 0.7;
      heroRig.rightArmPivot.rotation.z = -0.7;
      if (companionRig) {
        companionRig.root.position.set(0.88, 0, 0.2);
        companionRig.root.rotation.y = -0.55;
        companionRig.headGroup.rotation.x = -0.45;
        companionRig.leftArmPivot.rotation.z = 0.55;
        companionRig.rightArmPivot.rotation.z = -0.55;
      }
      if (beatProps.heroCrystalGroup) {
        beatProps.heroCrystalGroup.visible = true;
        beatProps.heroCrystalGroup.position.set(0, 1.72 + Math.sin(t * 6) * 0.06, 0.30);
        beatProps.heroCrystalGroup.rotation.y = t * 4.5;
        beatProps.heroCrystalGroup.scale.setScalar(1.25 + Math.sin(t * 14) * 0.12);
      }
      if (beatProps.skyBeam) {
        beatProps.skyBeam.visible = true;
        beatProps.skyBeam.position.set(0, 1.72, 0.30);
        beatProps.skyBeamRings.forEach((r, idx) => {
          const cycle = ((t * 1.4 + idx * 0.25) % 1);
          r.position.y = cycle * 5.2;
          r.scale.setScalar(0.8 + cycle * 2.2);
        });
      }
      return true;
    }

    case "ride_maximus_forest": {
      const horse = beatProps.worldMaximus;
      const travelX = -1.6 + progress * 3.2;
      const gallopBounce = Math.abs(Math.sin(t * 7.8)) * 0.14;
      if (horse) {
        horse.root.visible = true;
        horse.root.position.set(travelX, gallopBounce * 0.35, 0.05);
        horse.root.rotation.y = Math.PI * 0.44;
        const g1 = Math.sin(t * 7.8) * 0.65;
        const g2 = Math.sin(t * 7.8 + 0.6) * 0.65;
        horse.leftArmPivot.rotation.x = g1;
        horse.rightArmPivot.rotation.x = g2;
        horse.leftLegPivot.rotation.x = -g1;
        horse.rightLegPivot.rotation.x = -g2;
        if (horse.leftElbowPivot) horse.leftElbowPivot.rotation.x = Math.max(0, -g1 * 0.8);
        if (horse.rightElbowPivot) horse.rightElbowPivot.rotation.x = Math.max(0, -g2 * 0.8);
        if (horse.leftKneePivot) horse.leftKneePivot.rotation.x = Math.min(0, -g1 * 0.6);
        if (horse.rightKneePivot) horse.rightKneePivot.rotation.x = Math.min(0, -g2 * 0.6);
        horse.neckGroup.rotation.x = Math.sin(t * 7.8) * 0.10;
        if (horse.tailGroup) horse.tailGroup.rotation.x = 0.35 + Math.sin(t * 6) * 0.15;
      }
      // Seat Rapunzel & Flynn astride Maximus's saddle!
      heroRig.root.position.set(travelX - 0.14, 0.88 + gallopBounce * 0.45, 0.08);
      heroRig.root.rotation.y = Math.PI * 0.44;
      heroRig.leftLegPivot.rotation.x = -0.65;
      heroRig.rightLegPivot.rotation.x = -0.65;
      heroRig.leftLegPivot.rotation.z = 0.25;
      heroRig.rightLegPivot.rotation.z = -0.25;
      if (companionRig) {
        companionRig.root.position.set(travelX + 0.26, 0.90 + gallopBounce * 0.45, 0.02);
        companionRig.root.rotation.y = Math.PI * 0.44;
        companionRig.leftLegPivot.rotation.x = -0.7;
        companionRig.rightLegPivot.rotation.x = -0.7;
        companionRig.leftLegPivot.rotation.z = 0.28;
        companionRig.rightLegPivot.rotation.z = -0.28;
        companionRig.leftArmPivot.rotation.x = -0.65;
        companionRig.rightArmPivot.rotation.x = -0.65;
      }
      return true;
    }

    case "ancient_tree_doorway":
    case "tree_opens_eyes": {
      const tree = beatProps.magicTreeRig;
      if (tree) {
        tree.group.visible = true;
        const openAmt = beatTag === "tree_opens_eyes" ? 1 : Math.min(1, progress * 1.5);
        tree.doorwayGlow.scale.set(0.4 + openAmt * 0.6, 1, 0.35);
        // Animate carved Magic Tree eyelids lifting & trunk mouth speaking!
        tree.leftEyelid.position.y = 2.86 + openAmt * 0.24;
        tree.rightEyelid.position.y = 2.86 + openAmt * 0.24;
        const speakOpen = activeSpeaker === "narrator" ? 0.28 + Math.abs(Math.sin(t * 14)) * 0.55 : 0.22;
        tree.mouthMesh.scale.y = speakOpen;

        if (beatTag === "tree_opens_eyes") {
          setHairGlow(heroRig, 0.95);
          tree.auraLights.forEach((orb, idx) => {
            orb.visible = true;
            const a = t * 2.6 + (idx / 12) * Math.PI * 2;
            orb.position.set(
              -0.78 + Math.cos(a) * 0.85,
              0.75 + ((idx % 4) * 0.34) + Math.sin(t * 3 + idx) * 0.18,
              0.22 + Math.sin(a) * 0.65
            );
          });
        }
      }
      heroRig.root.position.set(-0.78, 0, 0.25);
      heroRig.root.rotation.y = 0.22;
      heroRig.headGroup.rotation.x = -0.24;
      if (companionRig) {
        companionRig.root.position.set(0.78, 0, 0.25);
        companionRig.root.rotation.y = -0.22;
        companionRig.headGroup.rotation.x = -0.24;
      }
      return true;
    }

    case "floating_bridge_appear": {
      heroRig.root.position.set(-1.35, 0.32, 0.15);
      heroRig.root.rotation.y = Math.PI * 0.38;
      if (companionRig) {
        companionRig.root.position.set(-0.65, 0.32, -0.15);
        companionRig.root.rotation.y = Math.PI * 0.38;
      }
      beatProps.bridgePlanks.forEach((pl, idx) => {
        pl.visible = true;
        const appear = Math.max(0, Math.min(1, progress * 1.8 - idx * 0.12));
        pl.scale.setScalar(appear);
        pl.position.y = 0.32 + Math.sin(t * 2.2 + idx * 0.6) * 0.04;
      });
      return true;
    }

    case "bridge_disappear_slip": {
      // Flynn steps onto middle plank -> plank fades & drops -> Flynn falls waving arms!
      beatProps.bridgePlanks.forEach((pl, idx) => {
        if (idx === 4) {
          const vanish = Math.min(1, progress * 1.7);
          pl.position.y = 0.32 - vanish * 1.4;
          pl.scale.setScalar(Math.max(0.05, 1 - vanish));
          pl.visible = vanish < 0.95;
        } else {
          pl.visible = true;
          pl.scale.setScalar(1);
          pl.position.y = 0.32 + Math.sin(t * 2.5 + idx) * 0.03;
        }
      });
      heroRig.root.position.set(-0.92, 0.32, 0.15);
      heroRig.root.rotation.y = Math.PI * 0.44;
      heroRig.leftArmPivot.rotation.x = -1.25;
      heroRig.rightArmPivot.rotation.x = -1.25;

      if (companionRig) {
        const dropY = 0.32 - Math.min(0.95, progress * 1.35);
        companionRig.root.position.set(0.85, dropY, 0.12);
        companionRig.root.rotation.y = -0.35;
        companionRig.leftArmPivot.rotation.z = 2.6 + Math.sin(t * 16) * 0.25;
        companionRig.rightArmPivot.rotation.z = -2.6 - Math.sin(t * 16) * 0.25;
        companionRig.leftLegPivot.rotation.x = Math.sin(t * 15) * 0.6;
        companionRig.rightLegPivot.rotation.x = -Math.sin(t * 15) * 0.6;
      }
      return true;
    }

    case "hair_swing_rescue": {
      // Rapunzel's golden hair glows radiant gold, swings over the magic branch & pulls Flynn up!
      setHairGlow(heroRig, 1.85);
      beatProps.bridgePlanks.forEach((pl, idx) => {
        pl.visible = idx !== 4;
        pl.scale.setScalar(1);
        pl.position.y = 0.32;
      });
      if (beatProps.hairLasso) {
        beatProps.hairLasso.visible = true;
      }
      heroRig.root.position.set(-0.92, 0.32, 0.15);
      heroRig.root.rotation.y = Math.PI * 0.42;
      heroRig.bodyGroup.rotation.z = 0.14;
      heroRig.rightArmPivot.rotation.x = -1.35;
      if (companionRig) {
        const pullEase = progress * progress * (3 - 2 * progress);
        companionRig.root.position.set(
          0.95 - pullEase * 0.95,
          -0.45 + pullEase * 0.80,
          0.12
        );
        companionRig.root.rotation.y = -0.45;
        companionRig.rightArmPivot.rotation.z = -2.85;
        companionRig.leftArmPivot.rotation.z = 1.9;
      }
      return true;
    }

    case "bridge_center_crystal": {
      beatProps.bridgePlanks.forEach((pl) => {
        pl.visible = true;
        pl.scale.setScalar(1);
        pl.position.y = 0.32;
      });
      heroRig.root.position.set(-0.56, 0.32, 0.12);
      heroRig.root.rotation.y = 0.58;
      heroRig.rightArmPivot.rotation.x = -1.05;
      if (heroRig.rightElbowPivot) heroRig.rightElbowPivot.rotation.x = -0.35;

      if (companionRig) {
        companionRig.root.position.set(0.56, 0.32, 0.12);
        companionRig.root.rotation.y = -0.58;
        companionRig.leftArmPivot.rotation.x = -1.05;
        if (companionRig.leftElbowPivot) companionRig.leftElbowPivot.rotation.x = -0.35;
      }
      if (beatProps.heroCrystalGroup) {
        beatProps.heroCrystalGroup.visible = true;
        beatProps.heroCrystalGroup.position.set(0, 1.56 + Math.sin(t * 3) * 0.04, 0.32);
        beatProps.heroCrystalGroup.rotation.y = t * 2.5;
      }
      return true;
    }

    case "crystal_butterfly_burst": {
      setHairGlow(heroRig, 1.3);
      beatProps.bridgePlanks.forEach((pl) => {
        pl.visible = true;
        pl.scale.setScalar(1);
        pl.position.y = 0.32;
      });
      heroRig.root.position.set(-0.58, 0.32, 0.12);
      heroRig.root.rotation.y = 0.55;
      heroRig.rightArmPivot.rotation.x = -1.05;
      if (companionRig) {
        companionRig.root.position.set(0.58, 0.32, 0.12);
        companionRig.root.rotation.y = -0.55;
        companionRig.leftArmPivot.rotation.x = -1.05;
      }
      if (beatProps.heroCrystalGroup) {
        beatProps.heroCrystalGroup.visible = true;
        beatProps.heroCrystalGroup.position.set(0, 1.66, 0.32);
        beatProps.heroCrystalGroup.scale.setScalar(1.38 + Math.sin(t * 8) * 0.12);
        beatProps.heroCrystalGroup.rotation.y = t * 3.8;
      }
      if (beatProps.goldenAuraDome) {
        beatProps.goldenAuraDome.visible = true;
      }
      beatProps.burstButterflies.forEach((bf) => {
        bf.visible = true;
        const { angle, speed, rad, phase } = bf.userData;
        const spin = angle + t * speed;
        const lift = ((progress * 2.4 + (phase % 1.0)) % 1.4);
        bf.position.set(
          Math.cos(spin) * (0.4 + lift * rad),
          1.15 + lift * 2.8 + Math.sin(t * 5 + phase) * 0.25,
          Math.sin(spin) * (0.3 + lift * rad * 0.7)
        );
        const flap = Math.sin(t * 16 + phase) * 0.75;
        if (bf.children[0]) bf.children[0].rotation.y = flap;
        if (bf.children[1]) bf.children[1].rotation.y = -flap;
      });
      return true;
    }

    case "garden_flowers_bloom": {
      const bloomAmt = Math.min(1, progress * 1.45);
      beatProps.bloomFlowers.forEach((fGrp, idx) => {
        fGrp.scale.setScalar(0.55 + bloomAmt * 0.65);
        const petalsPivot = fGrp.children[1];
        if (petalsPivot) {
          petalsPivot.children.forEach((ch) => {
            if (ch.userData?.isPetalPivot) {
              ch.rotation.x = bloomAmt * 0.78 + Math.sin(t * 2 + idx) * 0.05;
            }
          });
        }
      });
      heroRig.root.position.set(-0.74, 0, 0.18);
      heroRig.root.rotation.y = 0.45;
      if (companionRig) {
        companionRig.root.position.set(0.74, 0, 0.18);
        companionRig.root.rotation.y = -0.45;
      }
      return true;
    }

    case "romantic_push_hand": {
      const nudge = Math.sin(Math.min(1, progress * 2) * Math.PI);
      heroRig.root.position.set(-0.52 + nudge * 0.14, Math.abs(Math.sin(t * 5)) * 0.03, 0.16);
      heroRig.root.rotation.y = 0.62;
      heroRig.rightArmPivot.rotation.z = -0.95 * nudge;
      heroRig.rightArmPivot.rotation.x = -0.95 * nudge;
      if (companionRig) {
        companionRig.root.position.set(0.52 + nudge * 0.14, 0, 0.16);
        companionRig.root.rotation.y = -0.62;
        companionRig.bodyGroup.rotation.z = -0.14 * nudge;
      }
      return true;
    }

    case "romantic_take_hand":
    case "romantic_moon_laugh":
    case "holding_hands_finale": {
      heroRig.root.position.set(-0.46, 0, 0.16);
      heroRig.root.rotation.y = 0.50;
      heroRig.rightArmPivot.rotation.z = -0.78;
      heroRig.rightArmPivot.rotation.x = -0.24;
      if (companionRig) {
        companionRig.root.position.set(0.46, 0, 0.16);
        companionRig.root.rotation.y = -0.50;
        companionRig.leftArmPivot.rotation.z = 0.78;
        companionRig.leftArmPivot.rotation.x = -0.24;
      }
      if (beatTag === "holding_hands_finale") {
        beatProps.skyLanterns.forEach((l) => {
          l.visible = true;
        });
      }
      return true;
    }

    case "crystal_to_flower": {
      heroRig.root.position.set(-0.78, 0, 0.15);
      heroRig.root.rotation.y = 0.55;
      if (companionRig) {
        companionRig.root.position.set(0.78, 0, 0.15);
        companionRig.root.rotation.y = -0.55;
      }
      const morphT = Math.max(0, Math.min(1, progress * 1.3));
      if (beatProps.heroCrystalGroup && morphT < 0.75) {
        beatProps.heroCrystalGroup.visible = true;
        beatProps.heroCrystalGroup.position.set(0, 1.48, 0.34);
        beatProps.heroCrystalGroup.rotation.y = t * 4.0;
        beatProps.heroCrystalGroup.scale.setScalar(Math.max(0.05, 1 - morphT * 1.25));
      }
      if (beatProps.goldenFlowerGroup && morphT > 0.25) {
        beatProps.goldenFlowerGroup.visible = true;
        beatProps.goldenFlowerGroup.position.set(0, 1.48 + Math.sin(t * 2.8) * 0.04, 0.34);
        beatProps.goldenFlowerGroup.rotation.y = t * 1.4;
        beatProps.goldenFlowerGroup.scale.setScalar(Math.min(1.25, (morphT - 0.25) * 1.65));
      }
      return true;
    }

    case "flynn_camera_smirk": {
      heroRig.root.position.set(-0.92, 0, -0.05);
      heroRig.root.rotation.y = 0.45;
      if (companionRig) {
        // Flynn steps forward facing DIRECTLY at the camera with classic smirk!
        companionRig.root.position.set(0.32, 0, 0.65);
        companionRig.root.rotation.y = 0.0;
        companionRig.headGroup.rotation.y = 0.0;
        companionRig.headGroup.rotation.z = -0.08;
        companionRig.leftArmPivot.rotation.z = 0.32;
        companionRig.rightArmPivot.rotation.z = -0.45;
      }
      if (beatProps.goldenFlowerGroup) {
        beatProps.goldenFlowerGroup.visible = true;
        beatProps.goldenFlowerGroup.position.set(-0.35, 1.45, 0.15);
      }
      return true;
    }

    case "maximus_snatches_crystal": {
      const horse = beatProps.worldMaximus;
      heroRig.root.position.set(-0.95, 0, 0.15);
      heroRig.root.rotation.y = 0.45;
      if (companionRig) {
        companionRig.root.position.set(0.95, 0, 0.15);
        companionRig.root.rotation.y = -0.55;
        companionRig.leftArmPivot.rotation.z = 2.1;
        companionRig.rightArmPivot.rotation.z = -2.1;
      }
      const dash = Math.min(1, progress * 1.45);
      if (horse) {
        horse.root.visible = true;
        // Maximus trots briskly into center to snatch the crystal/flower!
        const hx = 2.6 - dash * 2.45;
        horse.root.position.set(hx, Math.abs(Math.sin(t * 9)) * 0.08, 0.35);
        horse.root.rotation.y = -Math.PI * 0.46;
        const g1 = Math.sin(t * 10) * 0.65;
        horse.leftArmPivot.rotation.x = g1;
        horse.rightArmPivot.rotation.x = -g1;
        horse.leftLegPivot.rotation.x = -g1;
        horse.rightLegPivot.rotation.x = g1;
      }
      if (beatProps.goldenFlowerGroup) {
        beatProps.goldenFlowerGroup.visible = true;
        if (dash < 0.72) {
          beatProps.goldenFlowerGroup.position.set(0, 1.42, 0.36);
        } else {
          beatProps.goldenFlowerGroup.position.set(0.05, 1.56, 0.45);
        }
      }
      return true;
    }

    case "maximus_runs_pascal_laughs": {
      const horse = beatProps.worldMaximus;
      if (horse) {
        horse.root.visible = true;
        const runX = -0.2 + progress * 3.8;
        horse.root.position.set(runX, Math.abs(Math.sin(t * 10)) * 0.10, -0.35);
        horse.root.rotation.y = Math.PI * 0.48;
        const g1 = Math.sin(t * 11) * 0.72;
        horse.leftArmPivot.rotation.x = g1;
        horse.rightArmPivot.rotation.x = -g1;
        horse.leftLegPivot.rotation.x = -g1;
        horse.rightLegPivot.rotation.x = g1;
        if (beatProps.goldenFlowerGroup) {
          beatProps.goldenFlowerGroup.visible = true;
          beatProps.goldenFlowerGroup.position.set(runX + 0.65, 1.52, -0.35);
          beatProps.goldenFlowerGroup.scale.setScalar(0.85);
        }
      }
      heroRig.root.position.set(-0.62, 0, 0.25);
      heroRig.root.rotation.y = 0.42;
      if (companionRig) {
        companionRig.root.position.set(0.62, 0, 0.25);
        companionRig.root.rotation.y = -0.42;
      }
      // Pascal sits right on Rapunzel's right shoulder & laughs!
      if (beatProps.shoulderPascal) {
        beatProps.shoulderPascal.root.visible = true;
        beatProps.shoulderPascal.root.position.set(
          -0.36,
          1.34 + Math.abs(Math.sin(t * 9)) * 0.045,
          0.32
        );
        beatProps.shoulderPascal.root.rotation.y = 0.25 + Math.sin(t * 4) * 0.18;
        beatProps.shoulderPascal.mouthOpenGroup.visible = Math.sin(t * 12) > 0;
        beatProps.shoulderPascal.mouthSmileMesh.visible = !beatProps.shoulderPascal.mouthOpenGroup.visible;
      }
      return true;
    }

    case "lantern_sky_finale": {
      heroRig.root.position.set(-0.60, 0, 0.20);
      heroRig.root.rotation.y = 0.42;
      heroRig.headGroup.rotation.x = -0.22;
      if (companionRig) {
        companionRig.root.position.set(0.60, 0, 0.20);
        companionRig.root.rotation.y = -0.42;
        companionRig.headGroup.rotation.x = -0.22;
      }
      beatProps.skyLanterns.forEach((l) => {
        l.visible = true;
      });
      return true;
    }

    // --- The Secret of the Magical Forest Beat Choreography (Leo & Spark & Princess Aria) ---
    case "village_cottage_morning": {
      heroRig.root.position.set(-0.55 + progress * 0.45, 0, 0.20);
      heroRig.root.rotation.y = 0.28;
      heroRig.leftArmPivot.rotation.x = Math.sin(t * 3.5) * 0.35;
      heroRig.rightArmPivot.rotation.x = -Math.sin(t * 3.5) * 0.35;
      if (companionRig) companionRig.root.visible = false;
      return true;
    }

    case "leo_running_stairs": {
      heroRig.root.position.set(-1.1 + progress * 1.8, 0, 0.25);
      heroRig.root.rotation.y = 0.85;
      heroRig.leftArmPivot.rotation.x = Math.sin(t * 9.0) * 0.75;
      heroRig.rightArmPivot.rotation.x = -Math.sin(t * 9.0) * 0.75;
      heroRig.leftLegPivot.rotation.x = -Math.sin(t * 9.0) * 0.65;
      heroRig.rightLegPivot.rotation.x = Math.sin(t * 9.0) * 0.65;
      if (companionRig) companionRig.root.visible = false;
      return true;
    }

    case "ancient_tree_symbols": {
      if (beatProps.magicTreeRig) {
        beatProps.magicTreeRig.group.visible = true;
        beatProps.magicTreeRig.auraLights.forEach((o, i) => {
          o.visible = true;
          (o.material as any).opacity = 0.45 + Math.sin(t * 4 + i) * 0.35;
        });
      }
      heroRig.root.position.set(-0.75 + progress * 0.4, 0, 0.25);
      heroRig.root.rotation.y = 0.45;
      heroRig.rightArmPivot.rotation.x = -0.75;
      if (companionRig) companionRig.root.visible = false;
      return true;
    }

    case "tree_earthquake_shake": {
      if (beatProps.magicTreeRig) {
        beatProps.magicTreeRig.group.visible = true;
        beatProps.magicTreeRig.group.position.x = Math.sin(t * 24) * 0.045;
        beatProps.magicTreeRig.auraLights.forEach((o) => {
          o.visible = true;
          (o.material as any).opacity = 0.9;
        });
      }
      heroRig.root.position.set(-0.55 + Math.sin(t * 22) * 0.035, 0, 0.22);
      heroRig.headGroup.rotation.x = -0.35;
      heroRig.leftArmPivot.rotation.z = 0.85;
      heroRig.rightArmPivot.rotation.z = -0.85;
      if (companionRig) companionRig.root.visible = false;
      return true;
    }

    case "golden_key_floating": {
      if (beatProps.magicTreeRig) beatProps.magicTreeRig.group.visible = true;
      if (beatProps.goldenKeyGroup) {
        beatProps.goldenKeyGroup.visible = true;
        const keyFloatY = 1.15 + Math.sin(t * 4.2) * 0.08;
        const keyX = progress < 0.6 ? 0.15 : 0.15 - (progress - 0.6) * 0.7;
        beatProps.goldenKeyGroup.position.set(keyX, keyFloatY, 0.30);
        beatProps.goldenKeyGroup.rotation.y = t * 2.8;
      }
      heroRig.root.position.set(-0.65, 0, 0.20);
      heroRig.root.rotation.y = 0.68;
      heroRig.rightArmPivot.rotation.x = -0.92;
      heroRig.rightArmPivot.rotation.z = -0.25;
      if (companionRig) companionRig.root.visible = false;
      return true;
    }

    case "golden_fox_appears": {
      if (companionRig) {
        companionRig.root.visible = true;
        const jumpY = Math.abs(Math.sin(t * 5.5)) * 0.22;
        companionRig.root.position.set(0.68, jumpY, 0.25);
        companionRig.root.rotation.y = -0.75;
        companionRig.leftArmPivot.rotation.x = -0.45 + Math.sin(t * 6) * 0.25;
        companionRig.rightArmPivot.rotation.x = -0.45 - Math.sin(t * 6) * 0.25;
      }
      heroRig.root.position.set(-0.75, 0, 0.20);
      heroRig.root.rotation.y = 0.75;
      heroRig.headGroup.rotation.x = -0.22;
      return true;
    }

    case "banana_shoes_magic": {
      if (beatProps.bananaShoesGroup) {
        beatProps.bananaShoesGroup.visible = true;
        beatProps.bananaShoesGroup.position.copy(heroRig.root.position);
      }
      heroRig.root.position.set(-0.70, 0, 0.20);
      heroRig.root.rotation.y = 0.55;
      heroRig.headGroup.rotation.x = 0.38;
      heroRig.leftArmPivot.rotation.z = 0.95;
      heroRig.rightArmPivot.rotation.z = -0.95;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.70, 0, 0.20);
        companionRig.root.rotation.y = -0.65;
        companionRig.rightArmPivot.rotation.z = -0.85 + Math.sin(t * 12) * 0.25;
      }
      return true;
    }

    case "banana_shoes_laugh": {
      if (beatProps.bananaShoesGroup) {
        beatProps.bananaShoesGroup.visible = true;
        beatProps.bananaShoesGroup.position.copy(heroRig.root.position);
      }
      heroRig.root.position.set(-0.65, 0, 0.20);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.x = 0.35;
      heroRig.leftLegPivot.rotation.x = Math.sin(t * 4) * 0.25;
      heroRig.rightLegPivot.rotation.x = -Math.sin(t * 4) * 0.25;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, Math.abs(Math.sin(t * 7)) * 0.16, 0.20);
        companionRig.root.rotation.y = -0.65;
        companionRig.headGroup.rotation.x = -0.35 + Math.sin(t * 9) * 0.15;
      }
      return true;
    }

    case "golden_key_hologram": {
      if (beatProps.goldenKeyGroup) {
        beatProps.goldenKeyGroup.visible = true;
        beatProps.goldenKeyGroup.position.set(0, 1.25 + Math.sin(t * 3) * 0.05, 0.25);
        beatProps.goldenKeyGroup.rotation.y = t * 1.8;
      }
      if (beatProps.hologramCrystalGroup) {
        beatProps.hologramCrystalGroup.visible = true;
        beatProps.hologramCrystalGroup.position.set(0, 0.35, 0.25);
        beatProps.hologramCrystalGroup.rotation.y = t * 1.5;
      }
      heroRig.root.position.set(-0.75, 0, 0.20);
      heroRig.root.rotation.y = 0.55;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.75, 0, 0.20);
        companionRig.root.rotation.y = -0.55;
      }
      return true;
    }

    case "dark_foggy_bridge": {
      heroRig.root.position.set(-0.75 + progress * 0.35, 0.32, 0.15);
      heroRig.root.rotation.y = 0.85;
      heroRig.headGroup.rotation.x = 0.22;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.15 + progress * 0.35, 0.32, 0.15);
        companionRig.root.rotation.y = 0.85;
      }
      return true;
    }

    case "bridge_plank_breaks": {
      if (beatProps.bridgePlanks.length > 3) {
        const dropPlank = beatProps.bridgePlanks[3];
        const dropFrac = Math.min(1.0, progress * 1.8);
        dropPlank.position.y = 0.32 - dropFrac * 2.8;
        dropPlank.rotation.z = dropFrac * 1.6;
      }
      heroRig.root.position.set(-0.45, 0.32, 0.15);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.x = 0.45;
      heroRig.leftArmPivot.rotation.z = 0.85;
      heroRig.rightArmPivot.rotation.z = -0.85;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.05, 0.32, 0.15);
        companionRig.root.rotation.y = 0.85;
      }
      return true;
    }

    case "shadow_beast_red_eyes": {
      if (beatProps.shadowBeastRig) {
        beatProps.shadowBeastRig.visible = true;
        beatProps.shadowBeastRig.position.set(0.2, -0.65 + Math.sin(t * 3) * 0.08, -0.35);
        beatProps.shadowBeastEyes?.forEach((eye) => {
          eye.scale.setScalar(1.0 + Math.sin(t * 5) * 0.18);
        });
      }
      heroRig.root.position.set(-0.65, 0.32, 0.15);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.x = 0.35;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.15, 0.32, 0.15);
        companionRig.root.rotation.y = 0.65;
      }
      return true;
    }

    case "shadow_beast_chase": {
      if (beatProps.shadowBeastRig) {
        beatProps.shadowBeastRig.visible = true;
        const lungeX = 0.85 - progress * 0.95;
        beatProps.shadowBeastRig.position.set(lungeX, -0.25, 0.15);
        beatProps.shadowBeastRig.rotation.y = -0.45;
      }
      heroRig.root.position.set(-0.75, 0.32, 0.15);
      heroRig.root.rotation.y = 0.95;
      heroRig.headGroup.rotation.x = -0.35;
      heroRig.rightArmPivot.rotation.x = -0.85;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.15, 0.32, 0.15);
        companionRig.root.rotation.y = 0.95;
      }
      return true;
    }

    case "golden_shield_burst": {
      if (beatProps.goldenShieldSphere) {
        beatProps.goldenShieldSphere.visible = true;
        const shieldScale = Math.min(1.0, 0.35 + progress * 0.85) + Math.sin(t * 12) * 0.04;
        beatProps.goldenShieldSphere.scale.setScalar(shieldScale);
        beatProps.goldenShieldSphere.position.set(-0.25, 0.85, 0.20);
      }
      if (beatProps.goldenKeyGroup) {
        beatProps.goldenKeyGroup.visible = true;
        beatProps.goldenKeyGroup.position.set(-0.25, 1.35, 0.25);
        beatProps.goldenKeyGroup.rotation.y = t * 3.5;
      }
      if (beatProps.shadowBeastRig) {
        beatProps.shadowBeastRig.visible = true;
        const recoilX = 0.85 + progress * 1.5;
        beatProps.shadowBeastRig.position.set(recoilX, -0.45, 0.15);
        beatProps.shadowBeastRig.scale.setScalar(Math.max(0.1, 1.0 - progress * 0.8));
      }
      heroRig.root.position.set(-0.65, 0.32, 0.20);
      heroRig.root.rotation.y = 0.55;
      heroRig.rightArmPivot.rotation.x = -1.25;
      heroRig.leftArmPivot.rotation.x = -1.25;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.05, 0.32, 0.20);
        companionRig.root.rotation.y = 0.55;
      }
      return true;
    }

    case "floating_castle_clouds": {
      if (beatProps.floatingCastleProp) {
        beatProps.floatingCastleProp.visible = true;
        beatProps.floatingCastleProp.position.y = 2.1 + Math.sin(t * 2.2) * 0.08;
      }
      heroRig.root.position.set(-0.65, 0, 0.20);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.x = -0.42;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, 0, 0.20);
        companionRig.root.rotation.y = -0.45;
        companionRig.headGroup.rotation.x = -0.42;
      }
      return true;
    }

    case "princess_aria_confrontation": {
      if (beatProps.floatingCastleProp) beatProps.floatingCastleProp.visible = true;
      if (beatProps.goldenKeyGroup) {
        beatProps.goldenKeyGroup.visible = true;
        beatProps.goldenKeyGroup.position.set(-0.45, 0.95 + Math.sin(t * 8) * 0.04, 0.30);
        beatProps.goldenKeyGroup.rotation.y = t * 2.2;
      }
      heroRig.root.position.set(-0.75, 0, 0.20);
      heroRig.root.rotation.y = 0.65;
      heroRig.rightArmPivot.rotation.x = -0.85;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-1.15, 0, 0.20);
        companionRig.root.rotation.y = 0.65;
        companionRig.headGroup.rotation.x = -0.25;
      }
      return true;
    }

    case "sky_black_shadow_finale": {
      if (beatProps.shadowBeastRig) {
        beatProps.shadowBeastRig.visible = true;
        beatProps.shadowBeastRig.position.set(0, 0.85, 0.2);
        beatProps.shadowBeastEyes?.forEach((eye) => {
          eye.scale.setScalar(1.4 + Math.sin(t * 6) * 0.2);
        });
      }
      heroRig.root.position.set(-0.65, 0, 0.20);
      heroRig.root.rotation.y = 0.55;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, 0, 0.20);
        companionRig.root.rotation.y = -0.55;
      }
      return true;
    }

    // ==========================================
    // LEO & ARIA: THE MYSTERY OF THE LOST RAINBOW
    // ==========================================

    case "river_stepping_stones":
    case "jump_stepping_stones": {
      if (beatProps.riverSteppingStonesGroup) {
        beatProps.riverSteppingStonesGroup.visible = true;
      }
      // 5 stepping stones across X: [-2.2, -1.1, 0, 1.1, 2.2]
      const stoneXs = [-2.2, -1.1, 0.0, 1.1, 2.2];
      const totalHops = 4;

      // Hero Leo physical hop trajectory from stone to stone
      const heroCycle = Math.min(3.99, progress * totalHops);
      const hIdx = Math.floor(heroCycle);
      const hFrac = heroCycle - hIdx;
      const sX = stoneXs[hIdx];
      const eX = stoneXs[Math.min(stoneXs.length - 1, hIdx + 1)];
      const curX = sX + (eX - sX) * hFrac;
      const hopY = Math.sin(hFrac * Math.PI) * 0.72; // parabolic jump physics

      heroRig.root.position.set(curX - 0.22, hopY, (hIdx % 2 === 1 ? -0.15 : 0.15));
      heroRig.root.rotation.y = Math.PI * 0.45; // facing right towards next stone
      if (hopY > 0.15) {
        // Airborne jump pose
        heroRig.leftLegPivot.rotation.x = -0.45;
        heroRig.rightLegPivot.rotation.x = 0.55;
        heroRig.leftArmPivot.rotation.x = -0.85;
        heroRig.rightArmPivot.rotation.x = 0.65;
      } else {
        // Landing plant on stone
        heroRig.leftLegPivot.rotation.x = 0.12;
        heroRig.rightLegPivot.rotation.x = -0.12;
        heroRig.leftArmPivot.rotation.x = 0.25;
        heroRig.rightArmPivot.rotation.x = -0.25;
      }

      // Companion Aria hops gracefully following Leo
      if (companionRig) {
        companionRig.root.visible = true;
        const compProg = Math.max(0, progress - 0.22);
        const compCycle = Math.min(3.99, compProg * totalHops);
        const cIdx = Math.floor(compCycle);
        const cFrac = compCycle - cIdx;
        const csX = stoneXs[cIdx];
        const ceX = stoneXs[Math.min(stoneXs.length - 1, cIdx + 1)];
        const cCurX = csX + (ceX - csX) * cFrac;
        const cHopY = Math.sin(cFrac * Math.PI) * 0.65;

        companionRig.root.position.set(cCurX - 0.45, cHopY, (cIdx % 2 === 1 ? 0.15 : -0.15));
        companionRig.root.rotation.y = Math.PI * 0.45;
        if (cHopY > 0.15) {
          companionRig.leftLegPivot.rotation.x = 0.55;
          companionRig.rightLegPivot.rotation.x = -0.45;
          companionRig.leftArmPivot.rotation.x = 0.75;
          companionRig.rightArmPivot.rotation.x = -0.75;
        } else {
          companionRig.leftLegPivot.rotation.x = 0.1;
          companionRig.rightLegPivot.rotation.x = -0.1;
        }
      }

      // Friendly water smiley face glows & pulses with smiling ripples
      if (beatProps.waterSmileyGroup) {
        beatProps.waterSmileyGroup.scale.setScalar(1.0 + Math.sin(t * 3.5) * 0.08);
      }
      return true;
    }

    case "candy_forest_blocked":
    case "push_branch": {
      if (beatProps.candyForestBlockedGroup) {
        beatProps.candyForestBlockedGroup.visible = beatProps.envType === "candy_forest";
      }
      if (beatProps.fallenLogGroup) {
        beatProps.fallenLogGroup.visible = beatProps.envType !== "candy_forest";
      }
      // Leo pushes the heavy log with both hands braced forward
      heroRig.root.position.set(-0.85 + progress * 0.55, 0, 0.25);
      heroRig.root.rotation.y = 0.35;
      heroRig.bodyGroup.rotation.x = 0.28; // leaning body forward
      heroRig.leftArmPivot.rotation.x = -1.25; // two hands pushing forward
      heroRig.rightArmPivot.rotation.x = -1.25;
      heroRig.leftLegPivot.rotation.x = -0.45; // braced back leg
      heroRig.rightLegPivot.rotation.x = 0.55;

      // Aria clearing smaller branches with gentle hand sweeps
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, 0, -0.15);
        companionRig.root.rotation.y = -0.45;
        companionRig.rightArmPivot.rotation.x = -0.85 + Math.sin(t * 5.0) * 0.35;
        companionRig.leftArmPivot.rotation.x = -0.45 + Math.sin(t * 5.0 + 1.0) * 0.25;
      }

      // Heavy log physically slides & rolls aside!
      if (beatProps.fallenLogGroup) {
        const slideFrac = Math.max(0, Math.min(1, (progress - 0.2) / 0.75));
        beatProps.fallenLogGroup.position.x = -0.2 + slideFrac * 2.2;
        beatProps.fallenLogGroup.position.z = -slideFrac * 0.8;
        beatProps.fallenLogGroup.rotation.z = Math.PI / 2 + slideFrac * 1.5;
      }
      return true;
    }

    case "cloud_mountain_door": {
      if (beatProps.goldenPuzzleDoorGroup) {
        beatProps.goldenPuzzleDoorGroup.visible = beatProps.envType === "cloud_mountain";
      }
      heroRig.root.position.set(-0.65, 0, 0.85);
      heroRig.root.rotation.y = 0.25;
      heroRig.headGroup.rotation.x = -0.38; // looking up at the door
      heroRig.rightArmPivot.rotation.x = -0.75 + Math.sin(t * 2.5) * 0.15; // pointing at door

      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, 0, 0.85);
        companionRig.root.rotation.y = -0.25;
        companionRig.headGroup.rotation.x = -0.38;
      }
      return true;
    }

    case "unlock_puzzle_door": {
      if (beatProps.goldenPuzzleDoorGroup) {
        beatProps.goldenPuzzleDoorGroup.visible = beatProps.envType === "cloud_mountain";
      }
      // 3 Keys float up from pedestals and slot into the golden door
      const keyFlyFrac = Math.max(0, Math.min(1, progress * 1.4));

      if (beatProps.puzzleKeyFlower) {
        beatProps.puzzleKeyFlower.position.set(
          -1.4 + (-0.65 - -1.4) * keyFlyFrac,
          1.25 + (2.4 - 1.25) * keyFlyFrac,
          1.4 + (0.08 - 1.4) * keyFlyFrac
        );
        beatProps.puzzleKeyFlower.rotation.y = t * 3.5;
      }
      if (beatProps.puzzleKeyStar) {
        beatProps.puzzleKeyStar.position.set(
          0.0,
          1.28 + (2.4 - 1.28) * keyFlyFrac,
          1.6 + (0.08 - 1.6) * keyFlyFrac
        );
        beatProps.puzzleKeyStar.rotation.z = t * 4.0;
      }
      if (beatProps.puzzleKeyCrystal) {
        beatProps.puzzleKeyCrystal.position.set(
          1.4 + (0.65 - 1.4) * keyFlyFrac,
          1.25 + (2.4 - 1.25) * keyFlyFrac,
          1.4 + (0.08 - 1.4) * keyFlyFrac
        );
        beatProps.puzzleKeyCrystal.rotation.y = t * 3.5;
      }

      // Door wings swing open after keys slot in!
      if (progress > 0.55) {
        const openFrac = Math.min(1, (progress - 0.55) / 0.45);
        if (beatProps.puzzleDoorLeftPivot) {
          beatProps.puzzleDoorLeftPivot.rotation.y = -openFrac * 1.52;
        }
        if (beatProps.puzzleDoorRightPivot) {
          beatProps.puzzleDoorRightPivot.rotation.y = openFrac * 1.52;
        }
      }

      heroRig.root.position.set(-0.75, 0, 0.95);
      heroRig.root.rotation.y = 0.35;
      heroRig.rightArmPivot.rotation.x = -0.95; // reaching forward
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.75, 0, 0.95);
        companionRig.root.rotation.y = -0.35;
        companionRig.leftArmPivot.rotation.x = -0.95;
      }
      return true;
    }

    case "dark_castle_shadow": {
      if (beatProps.shadowCreatureGroup) {
        beatProps.shadowCreatureGroup.visible = true;
        beatProps.shadowCreatureGroup.position.set(0, 0.1, -0.6);
      }
      if (beatProps.rainbowHeartMesh) {
        const pulse = 0.75 + Math.sin(t * 5.0) * 0.12;
        beatProps.rainbowHeartMesh.scale.setScalar(pulse);
      }

      heroRig.root.position.set(-0.95, 0, 0.65);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.y = 0.25;

      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.95, 0, 0.65);
        companionRig.root.rotation.y = -0.45;
        companionRig.headGroup.rotation.y = -0.25;
      }
      return true;
    }

    case "comfort_shadow_friend": {
      if (beatProps.shadowCreatureGroup) {
        beatProps.shadowCreatureGroup.visible = true;
        beatProps.shadowCreatureGroup.position.set(0, 0.1, -0.4);
      }
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.48, 0, -0.15);
        companionRig.root.rotation.y = -0.75;
        companionRig.leftArmPivot.rotation.x = -0.85; // reaching out hand
        companionRig.headGroup.rotation.x = 0.22;
      }
      heroRig.root.position.set(-0.85, 0, 0.25);
      heroRig.root.rotation.y = 0.55;
      heroRig.rightArmPivot.rotation.x = -1.1 + Math.sin(t * 5.0) * 0.2; // friendly wave

      if (beatProps.shadowCreatureRig) {
        beatProps.shadowCreatureRig.position.y = 0.45 + Math.sin(t * 3.0) * 0.04;
      }
      return true;
    }

    case "rainbow_beam_blast": {
      if (beatProps.rainbowAltarBeamGroup) {
        beatProps.rainbowAltarBeamGroup.visible = true;
      }
      if (beatProps.shadowCreatureGroup) {
        beatProps.shadowCreatureGroup.visible = true;
        beatProps.shadowCreatureGroup.position.set(0.75, 0.05, -0.5);
      }

      if (beatProps.rainbowSkyBeamMesh) {
        beatProps.rainbowSkyBeamMesh.visible = true;
        const beamScale = Math.min(1.0, progress * 3.0);
        beatProps.rainbowSkyBeamMesh.scale.set(1.0 + Math.sin(t * 8.0) * 0.15, beamScale, 1.0 + Math.sin(t * 8.0) * 0.15);
        beatProps.rainbowSkyBeamMesh.rotation.y = t * 2.5;
      }

      beatProps.rainbowBeamRings?.forEach((ring, idx) => {
        ring.visible = true;
        const ringProg = (progress * 3.0 + idx * 0.25) % 1.0;
        ring.scale.setScalar(1.0 + ringProg * 2.5);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - ringProg * 0.85);
      });

      heroRig.root.position.set(-1.15, 0, 0.35);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.x = -0.55; // gazing up
      heroRig.leftArmPivot.rotation.x = -1.55;
      heroRig.rightArmPivot.rotation.x = -1.55;

      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(-0.55, 0, 0.55);
        companionRig.root.rotation.y = 0.25;
        companionRig.headGroup.rotation.x = -0.55;
        companionRig.leftArmPivot.rotation.x = -1.45;
        companionRig.rightArmPivot.rotation.x = -1.45;
      }
      return true;
    }

    case "village_rainbow_celebrate": {
      if (beatProps.villageRainbowGroup) {
        beatProps.villageRainbowGroup.visible = true;
      }
      if (beatProps.shadowCreatureGroup) {
        beatProps.shadowCreatureGroup.visible = true;
        beatProps.shadowCreatureGroup.position.set(0.0, 0.05, 0.45);
      }
      const danceHop = Math.abs(Math.sin(t * 6.5)) * 0.24;
      const danceX = isPortrait ? 0.42 : 0.85;
      heroRig.root.position.set(-danceX, danceHop, 0.15);
      heroRig.root.rotation.y = Math.sin(t * 3.5) * 0.45;
      heroRig.rightArmPivot.rotation.x = -1.6 + Math.sin(t * 7.0) * 0.35;
      heroRig.leftArmPivot.rotation.x = -0.4 + Math.sin(t * 7.0) * 0.25;

      if (companionRig) {
        companionRig.root.visible = true;
        const cDanceHop = Math.abs(Math.sin(t * 6.5 + 1.5)) * 0.24;
        companionRig.root.position.set(danceX, cDanceHop, 0.15);
        companionRig.root.rotation.y = -Math.sin(t * 3.5) * 0.45;
        companionRig.leftArmPivot.rotation.x = -1.6 + Math.sin(t * 7.0 + 1.0) * 0.35;
        companionRig.rightArmPivot.rotation.x = -0.4 + Math.sin(t * 7.0 + 1.0) * 0.25;
      }
      return true;
    }

    case "hillside_sunset_bubbles": {
      if (beatProps.villageRainbowGroup) {
        beatProps.villageRainbowGroup.visible = true;
      }
      if (beatProps.shadowCreatureGroup) {
        beatProps.shadowCreatureGroup.visible = true;
        beatProps.shadowCreatureGroup.position.set(0.0, -0.05, 0.25);
      }
      const hillX = isPortrait ? 0.38 : 0.68;
      heroRig.root.position.set(-hillX, 0.18, 0.25);
      heroRig.root.rotation.y = 0.28;
      heroRig.leftLegPivot.rotation.x = 1.45; // seated legs
      heroRig.rightLegPivot.rotation.x = 1.45;
      heroRig.leftArmPivot.rotation.x = 0.35;
      heroRig.rightArmPivot.rotation.x = 0.35;

      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(hillX, 0.18, 0.25);
        companionRig.root.rotation.y = -0.28;
        companionRig.leftLegPivot.rotation.x = 1.45;
        companionRig.rightLegPivot.rotation.x = 1.45;
        companionRig.leftArmPivot.rotation.x = 0.35;
        companionRig.rightArmPivot.rotation.x = 0.35;
      }

      beatProps.rainbowBubbleParticles?.forEach((bubble, idx) => {
        bubble.position.y = (bubble.position.y + 0.015) % 4.2;
        bubble.position.x += Math.sin(t * 2.0 + idx) * 0.005;
      });
      return true;
    }

    case "village_kite_rainbow": {
      if (beatProps.villageRainbowGroup) {
        beatProps.villageRainbowGroup.visible = true;
      }
      if (beatProps.flyingKiteGroup) {
        beatProps.flyingKiteGroup.position.y = 3.6 + Math.sin(t * 2.8) * 0.28;
        beatProps.flyingKiteGroup.position.x = 1.2 + Math.cos(t * 2.2) * 0.22;
        beatProps.flyingKiteGroup.rotation.z = Math.sin(t * 3.0) * 0.12;
      }

      heroRig.root.position.set(-0.55, 0, 0.25);
      heroRig.root.rotation.y = 0.25;
      heroRig.rightArmPivot.rotation.x = -1.45; // arm raised holding kite string
      heroRig.leftArmPivot.rotation.x = 0.25;

      if (companionRig) {
        companionRig.root.visible = true;
        const runHop = Math.abs(Math.sin(t * 7.5)) * 0.18;
        companionRig.root.position.set(1.4 - progress * 0.8, runHop, 0.15);
        companionRig.root.rotation.y = -Math.PI * 0.45;
        companionRig.leftLegPivot.rotation.x = Math.sin(t * 7.5) * 0.65;
        companionRig.rightLegPivot.rotation.x = -Math.sin(t * 7.5) * 0.65;
        companionRig.leftArmPivot.rotation.x = -Math.sin(t * 7.5) * 0.55;
        companionRig.rightArmPivot.rotation.x = Math.sin(t * 7.5) * 0.55;
      }

      if (beatProps.skyRainbowArch) {
        const fadeFrac = Math.max(0.1, 1.0 - progress * 0.85);
        beatProps.skyRainbowArch.traverse((c) => {
          if (c instanceof THREE.Mesh && c.material) {
            c.material.opacity = fadeFrac;
          }
        });
      }
      return true;
    }

    case "butterfly_map_letter": {
      if (beatProps.villageRainbowGroup) {
        beatProps.villageRainbowGroup.visible = true;
      }
      if (beatProps.butterflyMessenger) {
        beatProps.butterflyMessenger.visible = true;
        const flyFrac = Math.min(1.0, progress * 1.5);
        const bfX = -1.8 + (0.55 - -1.8) * flyFrac;
        const bfY = 2.4 + (1.25 - 2.4) * flyFrac + Math.sin(t * 9.0) * 0.12;
        const bfZ = -0.5 + (0.35 - -0.5) * flyFrac;
        beatProps.butterflyMessenger.position.set(bfX, bfY, bfZ);
      }

      heroRig.root.position.set(-0.65, 0, 0.25);
      heroRig.root.rotation.y = 0.45;
      heroRig.headGroup.rotation.y = 0.35;

      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(0.65, 0, 0.25);
        companionRig.root.rotation.y = -0.45;
        companionRig.leftArmPivot.rotation.x = -1.15;
        companionRig.headGroup.rotation.y = -0.25;
      }
      return true;
    }

    case "benny_sleeping_tree": {
      if (progress < 0.4) {
        // Stage 1: resting under tree with gentle chest breathing
        heroRig.root.position.set(isPortrait ? -0.12 : -0.25, 0.12, 0.15);
        heroRig.root.rotation.x = -1.15;
        heroRig.root.rotation.z = 0.25;
        heroRig.leftArmPivot.rotation.z = 0.45;
        heroRig.rightArmPivot.rotation.z = -0.45;
        heroRig.headGroup.rotation.y = 0.20;
        heroRig.bodyGroup.position.y = Math.sin(t * 2.0) * 0.02;
      } else if (progress < 0.7) {
        // Stage 2: yawning and stretching ears
        const p2 = (progress - 0.4) / 0.3;
        heroRig.root.position.set(isPortrait ? -0.12 : -0.25, 0.08, 0.15);
        heroRig.root.rotation.x = -1.15 * (1 - p2);
        heroRig.leftArmPivot.rotation.set(-0.8 * p2, 0, 0.3);
        heroRig.rightArmPivot.rotation.set(-0.8 * p2, 0, -0.3);
        heroRig.headGroup.rotation.x = -0.3 * p2;
      } else {
        // Stage 3: comfortably sitting upright, looking around happily
        heroRig.root.position.set(isPortrait ? -0.12 : -0.25, 0, 0.15);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.leftLegPivot.rotation.x = -0.6;
        heroRig.rightLegPivot.rotation.x = -0.6;
        heroRig.headGroup.rotation.y = Math.sin(t * 1.5) * 0.25;
        heroRig.rightArmPivot.rotation.x = -1.2 + Math.sin(t * 4.0) * 0.2;
      }
      if (companionRig) {
        companionRig.root.visible = false;
      }
      return true;
    }

    case "forest_food_gathering": {
      // Dynamic foraging with active reaching and basket collection
      const heroX = isPortrait ? -0.48 : -0.75;
      const reach = Math.sin(t * 4.0) * 0.25;
      heroRig.root.position.set(heroX, 0, 0.10);
      heroRig.root.rotation.y = 0.45;
      heroRig.leftLegPivot.rotation.x = 0;
      heroRig.rightLegPivot.rotation.x = 0;
      heroRig.rightArmPivot.rotation.set(-0.65 + reach, 0, 0.15);
      heroRig.leftArmPivot.rotation.set(-0.45, 0, -0.2);
      if (companionRig) {
        companionRig.root.visible = true;
        const hop = Math.abs(Math.sin(t * 8.0)) * 0.18;
        const compBaseX = isPortrait ? 0.52 : 0.85;
        const compSway = isPortrait ? 0.08 : 0.18;
        companionRig.root.position.set(compBaseX + Math.sin(t * 2.0) * compSway, hop, 0.10);
        companionRig.root.rotation.y = -0.45;
        companionRig.rightArmPivot.rotation.x = Math.sin(t * 8.0) * 0.6;
        companionRig.leftArmPivot.rotation.x = -Math.sin(t * 8.0) * 0.6;
        enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
      }
      return true;
    }

    case "turtle_wise_lesson": {
      heroRig.root.position.set(isPortrait ? -0.54 : -0.88, 0, 0.10);
      heroRig.root.rotation.y = 0.45;
      heroRig.rightArmPivot.rotation.x = -1.35 + Math.sin(t * 3.5) * 0.15;
      if (companionRig) {
        companionRig.root.visible = true;
        const turtleStartX = isPortrait ? 0.85 : 1.30;
        const maxWalk = isPortrait ? 0.22 : 0.35;
        const slowWalk = Math.min(maxWalk, progress * (isPortrait ? 0.20 : 0.32));
        const minX = isPortrait ? 0.58 : 0.90;
        const turtleX = Math.max(minX, turtleStartX - slowWalk);
        companionRig.root.position.set(turtleX, 0, 0.10);
        companionRig.root.rotation.y = -0.45;
        companionRig.rightArmPivot.rotation.x = Math.sin(t * 2.2) * 0.25;
        enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
      }
      return true;
    }

    case "snowy_winter_freezing": {
      const shiver = Math.sin(t * 32.0) * 0.025;
      heroRig.root.position.set(shiver, 0, 0.2);
      heroRig.leftArmPivot.rotation.z = 0.85;
      heroRig.rightArmPivot.rotation.z = -0.85;
      heroRig.leftArmPivot.rotation.x = -0.65;
      heroRig.rightArmPivot.rotation.x = -0.65;
      heroRig.headGroup.rotation.x = 0.25;
      if (companionRig) {
        companionRig.root.visible = false;
      }
      return true;
    }

    case "squirrel_cozy_cabin_knock": {
      heroRig.root.position.set(isPortrait ? -0.42 : -0.45, 0, 0.2);
      heroRig.root.rotation.y = 0.25;
      heroRig.rightArmPivot.rotation.x = -1.55 + Math.sin(t * 14.0) * 0.2;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(isPortrait ? 0.52 : 0.75, 0, 0.1);
        companionRig.root.rotation.y = -0.35;
        companionRig.rightArmPivot.rotation.x = -1.25;
      }
      return true;
    }

    case "fireplace_friends_sharing": {
      const fpX = isPortrait ? 0.48 : 0.55;
      heroRig.root.position.set(-fpX, 0.2, 0.15);
      heroRig.root.rotation.y = 0.45;
      heroRig.leftLegPivot.rotation.x = -1.1;
      heroRig.rightLegPivot.rotation.x = -1.1;
      heroRig.rightArmPivot.rotation.x = -0.85 + Math.sin(t * 3.0) * 0.15;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(fpX, 0.2, 0.15);
        companionRig.root.rotation.y = -0.45;
        companionRig.leftLegPivot.rotation.x = -1.1;
        companionRig.rightLegPivot.rotation.x = -1.1;
        companionRig.rightArmPivot.rotation.x = -1.15;
      }
      return true;
    }

    case "spring_blooming_hardwork": {
      const runHop = Math.abs(Math.sin(t * 8.5)) * 0.25;
      const heroBaseX = isPortrait ? -0.46 : -0.6;
      const heroSway = isPortrait ? 0.12 : 0.4;
      heroRig.root.position.set(heroBaseX + Math.sin(t * 3.0) * heroSway, runHop, 0.2);
      heroRig.rightArmPivot.rotation.x = Math.sin(t * 8.5) * 0.75;
      heroRig.leftArmPivot.rotation.x = -Math.sin(t * 8.5) * 0.75;
      heroRig.leftLegPivot.rotation.x = Math.sin(t * 8.5) * 0.85;
      heroRig.rightLegPivot.rotation.x = -Math.sin(t * 8.5) * 0.85;
      if (companionRig) {
        companionRig.root.visible = true;
        const compHop = Math.abs(Math.sin(t * 7.5 + 1.0)) * 0.2;
        companionRig.root.position.set(isPortrait ? 0.52 : 0.85, compHop, 0.15);
        companionRig.rightArmPivot.rotation.x = -1.2;
      }
      return true;
    }

    case "rainbow_sunset_finale": {
      const waveSpacing = isPortrait ? 0.46 : 0.45;
      heroRig.root.position.set(-waveSpacing, 0, 0.25);
      heroRig.root.rotation.y = 0.15;
      heroRig.rightArmPivot.rotation.x = -1.85 + Math.sin(t * 6.0) * 0.35;
      if (companionRig) {
        companionRig.root.visible = true;
        companionRig.root.position.set(waveSpacing, 0, 0.25);
        companionRig.root.rotation.y = -0.15;
        companionRig.leftArmPivot.rotation.x = -1.85 + Math.sin(t * 6.0 + 1.2) * 0.35;
      }
      return true;
    }

    // === The Little Lion Who Learned to Be Brave Production Choreography ===

    case "leo_wake_up_forest": {
      // Leo wake-up sequence: standing upright -> gentle breathing -> opening eyes -> upward stretch -> joyful look around
      if (progress < 0.25) {
        // Phase 1: standing peacefully upright with rhythmic chest breathing
        const breath = Math.sin(t * 3.5) * 0.05;
        heroRig.root.position.set(0, 0, 0.10);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.bodyGroup.scale.set(1.0, 1.0 + breath, 1.0 + breath);
        heroRig.leftArmPivot.rotation.set(0.15, 0, 0.25);
        heroRig.rightArmPivot.rotation.set(0.15, 0, -0.25);
        heroRig.headGroup.rotation.set(0.16, 0.15, 0);
      } else if (progress < 0.45) {
        // Phase 2: eyes blinking open, head lifting upright
        const p2 = (progress - 0.25) / 0.20;
        heroRig.root.position.set(0, 0, 0.10);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.headGroup.rotation.set(-0.15 * p2, 0, 0);
        heroRig.leftArmPivot.rotation.set(-0.25 * p2, 0, 0.25);
        heroRig.rightArmPivot.rotation.set(-0.25 * p2, 0, -0.25);
      } else if (progress < 0.65) {
        // Phase 3: front paw feline upright stretch
        const p3 = (progress - 0.45) / 0.20;
        heroRig.root.position.set(0, 0, 0.10);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.bodyGroup.rotation.set(0, 0, 0);
        heroRig.leftArmPivot.rotation.set(-1.15 * Math.sin(p3 * Math.PI), 0, 0.15);
        heroRig.rightArmPivot.rotation.set(-1.15 * Math.sin(p3 * Math.PI), 0, -0.15);
        heroRig.headGroup.rotation.set(-0.25 * Math.sin(p3 * Math.PI), 0, 0);
      } else if (progress < 0.85) {
        // Phase 4: standing tall with proud upright posture
        const p4 = (progress - 0.65) / 0.20;
        heroRig.root.position.set(0, 0, 0.10);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.bodyGroup.rotation.set(0, 0, 0);
        heroRig.leftLegPivot.rotation.set(0, 0, 0);
        heroRig.rightLegPivot.rotation.set(0, 0, 0);
        heroRig.leftArmPivot.rotation.set(0, 0, -0.16);
        heroRig.rightArmPivot.rotation.set(0, 0, 0.16);
        heroRig.headGroup.rotation.set(-0.10 * (1 - p4), Math.sin(t * 2.0) * 0.15, 0);
      } else {
        // Phase 5: joyful look around, ready for adventure!
        heroRig.root.position.set(0, 0, 0.10);
        heroRig.root.rotation.set(0, 0, 0);
        heroRig.headGroup.rotation.set(0, Math.sin(t * 2.5) * 0.35, 0);
        heroRig.rightArmPivot.rotation.set(-0.85 + Math.sin(t * 4.0) * 0.25, 0, 0.2);
        heroRig.leftArmPivot.rotation.set(-0.25, 0, -0.2);
      }
      if (companionRig) {
        companionRig.root.visible = false;
      }
      return true;
    }

    case "coco_fork_perch": {
      if (beatProps.forestForkPathGroup) beatProps.forestForkPathGroup.visible = true;

      // Leo on the ground looking up attentively
      const leoX = isPortrait ? -0.45 : -0.75;
      heroRig.root.position.set(leoX, 0, 0.15);
      heroRig.root.rotation.set(0, 0.45, 0);
      heroRig.headGroup.rotation.set(-0.28, 0.25, 0);
      if (activeSpeaker === "hero") {
        heroRig.rightArmPivot.rotation.set(-0.85 + Math.sin(t * 5.0) * 0.2, 0, 0.25);
      }

      // Coco flight & landing on stone perch rock
      if (companionRig) {
        companionRig.root.visible = true;
        const perchX = isPortrait ? 0.52 : 1.15;
        const perchY = 0.48;
        if (progress < 0.40) {
          const p1 = progress / 0.40;
          const flyY = 2.4 - p1 * (2.4 - perchY);
          const flyX = 2.2 - p1 * (2.2 - perchX);
          const flap = Math.sin(t * 18.0) * 0.85;
          companionRig.root.position.set(flyX, flyY, 0.25);
          companionRig.root.rotation.set(0.18, -0.55, 0);
          companionRig.leftArmPivot.rotation.set(0, 0, flap);
          companionRig.rightArmPivot.rotation.set(0, 0, -flap);
        } else if (progress < 0.65) {
          companionRig.root.position.set(perchX, perchY, 0.25);
          companionRig.root.rotation.set(0, -0.45, 0);
          companionRig.leftArmPivot.rotation.set(0, 0, -0.35);
          companionRig.rightArmPivot.rotation.set(0, 0, 0.35);
          companionRig.headGroup.rotation.set(0, -0.35, 0);
        } else {
          const hop = Math.abs(Math.sin(t * 4.0)) * 0.04;
          companionRig.root.position.set(perchX, perchY + hop, 0.25);
          companionRig.root.rotation.set(0, -0.45, 0);
          companionRig.headGroup.rotation.set(0, -0.45 + Math.sin(t * 3.0) * 0.2, 0);
          if (activeSpeaker === "companion") {
            companionRig.leftArmPivot.rotation.set(Math.sin(t * 8.0) * 0.3, 0, -0.45);
          }
        }
      }
      return true;
    }

    case "dark_forest_brave": {
      const walkP = Math.sin(t * 7.0) * 0.65;
      const heroX = isPortrait ? -0.35 : -0.55;
      heroRig.root.position.set(heroX, Math.abs(Math.sin(t * 7.0)) * 0.08, 0.2);
      heroRig.root.rotation.set(0, 0.2, 0);
      heroRig.leftLegPivot.rotation.x = walkP;
      heroRig.rightLegPivot.rotation.x = -walkP;
      heroRig.leftArmPivot.rotation.x = -walkP * 0.7;
      heroRig.rightArmPivot.rotation.x = walkP * 0.7;
      heroRig.headGroup.rotation.set(-0.12, Math.sin(t * 2.0) * 0.25, 0);

      if (companionRig) {
        companionRig.root.visible = true;
        const compX = isPortrait ? 0.42 : 0.75;
        const flutter = Math.sin(t * 12.0) * 0.45;
        companionRig.root.position.set(compX, 1.2 + Math.sin(t * 3.0) * 0.15, 0.1);
        companionRig.root.rotation.set(0, -0.3, 0);
        companionRig.leftArmPivot.rotation.set(0, 0, flutter);
        companionRig.rightArmPivot.rotation.set(0, 0, -flutter);
      }
      return true;
    }

    case "benny_trapped_branch": {
      if (beatProps.forestFallenLogGroup) beatProps.forestFallenLogGroup.visible = true;

      const approachX = isPortrait ? -0.45 : -0.75;
      heroRig.root.position.set(approachX, 0, 0.15);
      heroRig.root.rotation.set(0, 0.35, 0);
      heroRig.headGroup.rotation.set(0.15, 0.2, 0);
      heroRig.leftArmPivot.rotation.set(-0.45, 0, 0.2);
      heroRig.rightArmPivot.rotation.set(-0.45, 0, -0.2);

      if (companionRig) {
        companionRig.root.visible = true;
        const struggle = Math.sin(t * 12.0) * 0.06;
        companionRig.root.position.set(0.15 + struggle, 0.05, -0.45);
        companionRig.root.rotation.set(-0.65, 0.25, 0);
        companionRig.leftArmPivot.rotation.set(-0.85 + Math.sin(t * 10.0) * 0.3, 0, 0.3);
        companionRig.rightArmPivot.rotation.set(-0.85 - Math.sin(t * 10.0) * 0.3, 0, -0.3);
        companionRig.headGroup.rotation.set(-0.25, -0.35, 0);
      }
      return true;
    }

    case "leo_pushes_branch_rescue": {
      if (beatProps.forestFallenLogGroup) beatProps.forestFallenLogGroup.visible = true;

      const logObj = beatProps.obstacleFallenLog;

      if (progress < 0.35) {
        heroRig.root.position.set(-0.45, 0, 0.15);
        heroRig.root.rotation.set(0, 0.35, 0);
        heroRig.leftArmPivot.rotation.set(-1.15, 0, 0.15);
        heroRig.rightArmPivot.rotation.set(-1.15, 0, -0.15);
        if (companionRig) {
          companionRig.root.visible = true;
          companionRig.root.position.set(0.15, 0.05, -0.45);
          companionRig.root.rotation.set(-0.65, 0.25, 0);
        }
      } else if (progress < 0.75) {
        const pushP = (progress - 0.35) / 0.40;
        heroRig.root.position.set(-0.35 + pushP * 0.1, 0, 0.15);
        heroRig.root.rotation.set(0, 0.45, 0);
        heroRig.bodyGroup.rotation.set(-0.32, 0, 0);
        heroRig.leftArmPivot.rotation.set(-1.45, 0, 0.2);
        heroRig.rightArmPivot.rotation.set(-1.45, 0, -0.2);
        heroRig.headGroup.rotation.set(0.15, 0, 0);

        if (logObj) {
          logObj.position.y = 0.35 + pushP * 0.75;
          logObj.rotation.z = Math.PI / 2 + pushP * 0.35;
        }

        if (companionRig) {
          companionRig.root.visible = true;
          companionRig.root.position.set(0.15 + pushP * 0.45, 0.05 + pushP * 0.1, -0.45 + pushP * 0.3);
          companionRig.root.rotation.set(-0.35 * (1 - pushP), 0.25, 0);
        }
      } else {
        heroRig.root.position.set(-0.25, 0, 0.15);
        heroRig.root.rotation.set(0, 0.2, 0);
        heroRig.bodyGroup.rotation.set(0, 0, 0);
        heroRig.rightArmPivot.rotation.set(-1.25 + Math.sin(t * 6.0) * 0.3, 0, 0.25);
        heroRig.leftArmPivot.rotation.set(-0.25, 0, -0.2);

        if (logObj) {
          logObj.position.y = 1.1;
          logObj.rotation.z = Math.PI / 2 + 0.35;
        }

        if (companionRig) {
          companionRig.root.visible = true;
          const cheerHop = Math.abs(Math.sin(t * 10.0)) * 0.28;
          const compX = isPortrait ? 0.55 : 0.95;
          companionRig.root.position.set(compX, cheerHop, 0.2);
          companionRig.root.rotation.set(0, -0.45, 0);
          companionRig.leftArmPivot.rotation.set(-1.75 + Math.sin(t * 10.0) * 0.35, 0, 0.35);
          companionRig.rightArmPivot.rotation.set(-1.75 + Math.sin(t * 10.0 + 1) * 0.35, 0, -0.35);
        }
      }
      return true;
    }

    case "magical_waterfall_rainbow": {
      if (beatProps.magicalWaterfallGroup) beatProps.magicalWaterfallGroup.visible = true;

      if (beatProps.waterfallCascadeMesh) {
        beatProps.waterfallCascadeMesh.position.y = 2.7 + Math.sin(t * 6.0) * 0.03;
      }
      if (beatProps.waterfallPondMesh) {
        beatProps.waterfallPondMesh.rotation.y = t * 0.25;
      }

      const heroX = isPortrait ? -0.42 : -0.70;
      heroRig.root.position.set(heroX, 0, 0.25);
      heroRig.root.rotation.set(0, 0.35, 0);
      heroRig.headGroup.rotation.set(-0.22, 0.15, 0);
      heroRig.rightArmPivot.rotation.set(-1.1 + Math.sin(t * 3.0) * 0.15, 0, 0.2);

      if (companionRig) {
        companionRig.root.visible = true;
        const compX = isPortrait ? 0.45 : 0.70;
        companionRig.root.position.set(compX, 0, 0.25);
        companionRig.root.rotation.set(0, -0.35, 0);
        companionRig.headGroup.rotation.set(-0.25, -0.15, 0);
        companionRig.leftArmPivot.rotation.set(-1.1 + Math.sin(t * 3.0 + 1) * 0.15, 0, -0.2);
      }
      return true;
    }

    case "flower_meadow_journey": {
      if (beatProps.flowerMeadowGroup) beatProps.flowerMeadowGroup.visible = true;

      if (beatProps.meadowButterflies) {
        beatProps.meadowButterflies.forEach((bf) => {
          const { baseX, baseY, phase } = bf.userData;
          bf.position.x = baseX + Math.sin(t * 2.2 + phase) * 0.45;
          bf.position.y = baseY + Math.cos(t * 3.1 + phase) * 0.25;
          bf.rotation.y = Math.sin(t * 2.2 + phase) * 0.65;
        });
      }

      const hop = Math.abs(Math.sin(t * 7.5)) * 0.16;
      const heroX = isPortrait ? -0.38 : -0.65;
      heroRig.root.position.set(heroX, hop, 0.2);
      heroRig.rightArmPivot.rotation.x = Math.sin(t * 7.5) * 0.65;
      heroRig.leftArmPivot.rotation.x = -Math.sin(t * 7.5) * 0.65;
      heroRig.leftLegPivot.rotation.x = Math.sin(t * 7.5) * 0.75;
      heroRig.rightLegPivot.rotation.x = -Math.sin(t * 7.5) * 0.75;

      if (companionRig) {
        companionRig.root.visible = true;
        const compHop = Math.abs(Math.sin(t * 7.5 + 1.2)) * 0.18;
        const compX = isPortrait ? 0.45 : 0.75;
        companionRig.root.position.set(compX, compHop, 0.2);
        companionRig.rightArmPivot.rotation.x = -Math.sin(t * 7.5 + 1.2) * 0.65;
        companionRig.leftArmPivot.rotation.x = Math.sin(t * 7.5 + 1.2) * 0.65;
      }
      return true;
    }

    case "sunset_hill_triumph": {
      if (beatProps.sunsetHillGroup) beatProps.sunsetHillGroup.visible = true;

      const heroX = isPortrait ? -0.36 : -0.60;
      heroRig.root.position.set(heroX, 0.35, 0.20);
      heroRig.root.rotation.set(0, 0.25, 0);
      heroRig.headGroup.rotation.set(-0.15, 0.15, 0);
      heroRig.rightArmPivot.rotation.set(-1.85 + Math.sin(t * 5.0) * 0.25, 0, 0.3);

      if (companionRig) {
        companionRig.root.visible = true;
        const compX = isPortrait ? 0.42 : 0.65;
        companionRig.root.position.set(compX, 0.35, 0.20);
        companionRig.root.rotation.set(0, -0.25, 0);
        companionRig.headGroup.rotation.set(-0.15, -0.15, 0);
        companionRig.leftArmPivot.rotation.set(-1.85 + Math.sin(t * 5.0 + 1) * 0.25, 0, -0.3);
      }
      return true;
    }

    default:
      return false;
  }
  })();

  if (handled && companionRig && companionRig.root.visible && resolvedTag !== "ride_maximus_forest") {
    enforceDynamicDuoSpacing(heroRig, companionRig, isPortrait);
  }

  return handled;
}

