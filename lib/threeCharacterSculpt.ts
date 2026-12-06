import * as THREE from "three";

let _fabricBumpTex: THREE.CanvasTexture | null = null;
let _hairBumpTex: THREE.CanvasTexture | null = null;
let _terrainBumpTex: THREE.CanvasTexture | null = null;

/**
 * Generates a tileable fine woven fabric micro-bump texture for tactile Pixar clothing shaders.
 */
export function createFabricBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (_fabricBumpTex) return _fabricBumpTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)";
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _fabricBumpTex = tex;
  return tex;
}

/**
 * Generates an anisotropic hair-strand bump map for silky Disney/Pixar hair highlights.
 */
export function createHairStrandBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (_hairBumpTex) return _hairBumpTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    const shade = 105 + Math.floor(Math.sin(x * 0.7) * 38 + (x % 6 === 0 ? 22 : -14));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 1.5, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  _hairBumpTex = tex;
  return tex;
}

/**
 * Generates an organic multi-frequency ground/terrain bump map for lush grass, stone & snow shading.
 */
export function createTerrainBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  if (_terrainBumpTex) return _terrainBumpTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 2 + (i % 6);
    const val = i % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.14)";
    ctx.fillStyle = val;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 8);
  _terrainBumpTex = tex;
  return tex;
}

export function sculptMat(
  color: string | number,
  roughness = 0.42,
  metalness = 0.05,
  emissive?: string | number,
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1
) {
  if (!transparent && metalness <= 0.1 && roughness >= 0.42 && emissive === undefined) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      sheen: 0.34,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color("#FDBA74"),
      transparent,
      opacity,
    });
  }
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent,
    opacity,
    ...(emissive !== undefined ? { emissive, emissiveIntensity } : {}),
  });
}

let _sharedCorneaGlassMat: THREE.MeshPhysicalMaterial | null = null;
function getSharedCorneaGlassMat(): THREE.MeshPhysicalMaterial {
  if (!_sharedCorneaGlassMat) {
    _sharedCorneaGlassMat = new THREE.MeshPhysicalMaterial({
      color: "#FFFFFF",
      roughness: 0.04,
      metalness: 0.0,
      transparent: true,
      opacity: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
  }
  return _sharedCorneaGlassMat;
}

const _pixarIrisCache = new Map<string, THREE.CanvasTexture>();

export function createPixarIrisTexture(irisHex: string, hasGoldHalo = false): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cacheKey = `${irisHex}_${hasGoldHalo ? "gold" : "std"}`;
  const existing = _pixarIrisCache.get(cacheKey);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const c = new THREE.Color(irisHex);
  const darkCol = c.clone().multiplyScalar(0.45).getStyle();
  const midCol = c.getStyle();
  const brightCol = c.clone().lerp(new THREE.Color("#FFFFFF"), 0.35).getStyle();

  const cx = 64;
  const cy = 64;
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 62);
  grad.addColorStop(0.0, "#090D16");
  grad.addColorStop(0.32, "#090D16");
  grad.addColorStop(0.36, hasGoldHalo ? "#FDE047" : brightCol);
  grad.addColorStop(0.56, midCol);
  grad.addColorStop(0.88, darkCol);
  grad.addColorStop(1.0, "#0F172A");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 36; i++) {
    ctx.rotate((Math.PI * 2) / 36);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(54, 0);
    ctx.stroke();
  }
  ctx.restore();

  const lidShadow = ctx.createLinearGradient(0, 0, 0, 72);
  lidShadow.addColorStop(0, "rgba(15, 23, 42, 0.52)");
  lidShadow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = lidShadow;
  ctx.fillRect(0, 0, 128, 72);

  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.beginPath();
  ctx.ellipse(46, 44, 10, 12, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.beginPath();
  ctx.arc(82, 82, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _pixarIrisCache.set(cacheKey, tex);
  return tex;
}

export interface PixarAnimalFaceTargets {
  root: THREE.Group;
  headGroup: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow?: THREE.Mesh;
  rightBrow?: THREE.Mesh;
  leftIris?: THREE.Mesh;
  rightIris?: THREE.Mesh;
  mouthOpenGroup: THREE.Group;
}

/**
 * Upgrades any animal rig's eye sockets, cornea reflection layer, eyebrow expression pivots,
 * and open mouth tongue/teeth geometry to uniform Pixar film fidelity.
 */
export function enhancePixarAnimalFaceRig(
  rig: PixarAnimalFaceTargets,
  irisHex: string = "#1E3A8A",
  browHex: string = "#1E293B"
): void {
  const pre = rig.headGroup.userData?.pixarFaceRefs as
    | { leftBrow?: THREE.Mesh; rightBrow?: THREE.Mesh; leftIris?: THREE.Mesh; rightIris?: THREE.Mesh }
    | undefined;
  if (pre) {
    if (!rig.leftBrow && pre.leftBrow) rig.leftBrow = pre.leftBrow;
    if (!rig.rightBrow && pre.rightBrow) rig.rightBrow = pre.rightBrow;
    if (!rig.leftIris && pre.leftIris) rig.leftIris = pre.leftIris;
    if (!rig.rightIris && pre.rightIris) rig.rightIris = pre.rightIris;
  }

  const irisTex = createPixarIrisTexture(irisHex, false);
  const corneaMat = getSharedCorneaGlassMat();
  const browMat = sculptMat(browHex, 0.45, 0.04);

  const lids: Array<{ lid: THREE.Mesh; side: "left" | "right" }> = [
    { lid: rig.leftEyelid, side: "left" },
    { lid: rig.rightEyelid, side: "right" },
  ];

  for (const { lid, side } of lids) {
    const anchor = lid?.parent;
    if (!anchor || anchor.userData?.isCustomModel) continue;

    // Infer ocular radius safely from lid or sclera geometry
    let r = (lid.geometry as THREE.SphereGeometry)?.parameters?.radius || 0.055;
    let scleraZScale = 0.65;
    const sclera = anchor.children.find(
      (c): c is THREE.Mesh =>
        c instanceof THREE.Mesh &&
        c !== lid &&
        (c.geometry as THREE.SphereGeometry)?.type === "SphereGeometry" &&
        ((c.geometry as THREE.SphereGeometry).parameters?.radius || 0) >= r * 0.72
    );
    if (sclera) {
      r = (sclera.geometry as THREE.SphereGeometry).parameters?.radius || r;
      scleraZScale = Math.max(0.52, sclera.scale.z || 1.0);
    }

    // Add cornea glass dome if not already added
    if (!anchor.userData.pixarCorneaAdded) {
      const cornea = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 16, 12), corneaMat);
      cornea.scale.set(sclera ? sclera.scale.x : 1.0, sclera ? sclera.scale.y : 1.0, scleraZScale * 1.04);
      anchor.add(cornea);
      anchor.userData.pixarCorneaAdded = true;
    }

    // Add radial iris disc if missing
    const existingIris = side === "left" ? rig.leftIris : rig.rightIris;
    if (!existingIris && irisTex) {
      anchor.children.forEach((c) => {
        if (
          c instanceof THREE.Mesh &&
          c !== lid &&
          c !== sclera &&
          c.position.z > r * 0.22 &&
          ((c.geometry as THREE.SphereGeometry)?.parameters?.radius || 0) <= r * 0.75
        ) {
          c.visible = false;
        }
      });
      const irisDisc = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.62, 24),
        new THREE.MeshBasicMaterial({ map: irisTex })
      );
      irisDisc.position.set(0, 0, r * scleraZScale * 0.99);
      irisDisc.userData = { baseX: 0 };
      anchor.add(irisDisc);
      if (side === "left") rig.leftIris = irisDisc;
      else rig.rightIris = irisDisc;
    }

    // Add articulated expression brow above eye anchor if missing
    const existingBrow = side === "left" ? rig.leftBrow : rig.rightBrow;
    if (!existingBrow) {
      const brow = sculptTube(
        [
          new THREE.Vector3(-r * 0.72, r * 1.24, r * 0.35),
          new THREE.Vector3(0, r * 1.42, r * 0.48),
          new THREE.Vector3(r * 0.72, r * 1.24, r * 0.35),
        ],
        Math.max(0.009, r * 0.14),
        browMat,
        10
      );
      anchor.add(brow);
      if (side === "left") rig.leftBrow = brow;
      else rig.rightBrow = brow;
    }
  }

  // Upgrade mouth open group with inner tongue & cute cartoon teeth highlight
  if (rig.mouthOpenGroup && !rig.mouthOpenGroup.userData.hasPixarMouthDetail) {
    let baseW = 0.07;
    if (rig.mouthOpenGroup.children.length > 0) {
      const box = new THREE.Box3().setFromObject(rig.mouthOpenGroup);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      if (sz.x > 0.01) baseW = Math.min(0.14, sz.x * 0.45);
    }
    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(baseW * 0.56, 10, 8),
      sculptMat("#FB7185", 0.38, 0.0)
    );
    tongue.scale.set(1.15, 0.42, 0.85);
    tongue.position.set(0, -baseW * 0.32, baseW * 0.25);

    const teeth = new THREE.Mesh(
      new THREE.BoxGeometry(baseW * 0.95, baseW * 0.28, baseW * 0.28),
      sculptMat("#FFFBEB", 0.2, 0.02)
    );
    teeth.position.set(0, baseW * 0.35, baseW * 0.28);

    rig.mouthOpenGroup.add(tongue, teeth);
    rig.mouthOpenGroup.userData.hasPixarMouthDetail = true;
  }
}

export function sculptTube(
  pts: THREE.Vector3[],
  radius: number,
  material: THREE.Material,
  segs = 18
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 12, false), material);
}

/**
 * Generates a single continuous, seamless vertex-sculpted Disney-Pixar head geometry
 * with natural eye socket recesses, soft cheek volume, brow ridge, and tailored jaw/chin.
 */
export function createSculptedHeadGeometry(faceShape: string): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.42, 48, 36);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  const isHeart = faceShape === "heart_anime" || faceShape === "almond_grace";
  const isStrong = faceShape === "square_strong" || faceShape === "hero_determined";
  const isRound = faceShape === "round_cute" || faceShape === "chibi_sweet";

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / 0.42;
    const ny = v.y / 0.42;
    const nz = v.z / 0.42;

    // Gentle cranial proportions
    if (isHeart) {
      v.x *= 0.96;
      v.y *= 1.03;
      v.z *= 0.95;
    } else if (isStrong) {
      v.x *= 0.99;
      v.y *= 1.07;
      v.z *= 0.97;
    } else if (isRound) {
      v.x *= faceShape === "chibi_sweet" ? 1.10 : 1.04;
      v.y *= 0.97;
      v.z *= 0.99;
    }

    // Soft inward temple taper near upper sides
    if (ny > 0.08 && Math.abs(nx) > 0.55) {
      const temple = Math.max(0, Math.min(1, (ny - 0.08) * 1.4)) * Math.max(0, Math.abs(nx) - 0.55);
      v.x -= Math.sign(v.x) * temple * 0.055;
    }

    // Smooth cheek fullness (front-lower-lateral area, seamless with skull)
    if (nz > 0.1) {
      const cheekDistL = Math.hypot(nx + 0.46, ny + 0.22, nz - 0.72);
      const cheekDistR = Math.hypot(nx - 0.46, ny + 0.22, nz - 0.72);
      const cheekBell = Math.exp(-cheekDistL * cheekDistL * 6.5) + Math.exp(-cheekDistR * cheekDistR * 6.5);
      const cheekAmt = isHeart ? 0.028 : isRound ? 0.042 : 0.022;
      v.z += cheekBell * cheekAmt;
      v.x += Math.sign(v.x) * cheekBell * cheekAmt * 0.45;
    }

    // Subtle eye socket recess so spherical eyeballs sit naturally inside sockets
    if (nz > 0.25) {
      const sockL = Math.hypot(nx + 0.36, ny - 0.09, nz - 0.85);
      const sockR = Math.hypot(nx - 0.36, ny - 0.09, nz - 0.85);
      const recess = Math.exp(-sockL * sockL * 14.0) + Math.exp(-sockR * sockR * 14.0);
      v.z -= recess * 0.028;
    }

    // Brow ridge fullness (especially strong hero)
    if (nz > 0.35 && ny > 0.22 && ny < 0.52 && Math.abs(nx) < 0.68) {
      const browFactor = Math.exp(-Math.pow((ny - 0.34) * 5.0, 2));
      v.z += browFactor * (isStrong ? 0.024 : 0.012);
    }

    // Sculpted Jawline & Chin taper
    if (ny < -0.10) {
      const jawT = Math.min(1, (-ny - 0.10) / 0.85);
      if (isHeart) {
        // Taper gracefully into a delicate princess heart chin
        v.x *= 1 - jawT * 0.34;
        v.z *= 1 - jawT * 0.14;
        // Soft pointed chin forward push
        const chinSpot = Math.exp(-nx * nx * 6.0) * Math.max(0, nz);
        v.z += chinSpot * jawT * 0.036;
        v.y -= chinSpot * jawT * 0.018;
      } else if (isStrong) {
        // Defined Flynn-style masculine jaw & hero chin
        const lateralJaw = Math.exp(-Math.pow((Math.abs(nx) - 0.55) * 3.0, 2)) * Math.max(0, nz + 0.2);
        v.x += Math.sign(v.x) * lateralJaw * jawT * 0.028;
        v.x *= 1 - jawT * 0.14;
        const chinSpot = Math.exp(-nx * nx * 5.0) * Math.max(0, nz);
        v.z += chinSpot * jawT * 0.048;
        v.y -= jawT * 0.025;
      } else {
        v.x *= 1 - jawT * 0.22;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Draped Tangled-style flared princess gown skirt built with smooth LatheGeometry.
 */
export function createPrincessSkirtGeometry(hipRadius = 0.22, bottomRadius = 0.52, height = 0.68): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  // Ascending Y (bottom -> top) gives Three.js LatheGeometry outward-facing front normals!
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; // 0 = bottom hem, 1 = waist
    const fromTop = 1 - u;
    const r = hipRadius + Math.pow(fromTop, 0.72) * (bottomRadius - hipRadius) + Math.sin(fromTop * Math.PI) * 0.032;
    const y = (u - 0.5) * height;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = Math.max(0, Math.min(1, (0.5 * height - y) / height));
    const ripple = Math.sin(ang * 10) * 0.016 * t * t;
    const len = Math.hypot(x, z) || 1;
    pos.setX(i, x + (x / len) * ripple);
    pos.setZ(i, z + (z / len) * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tailored contoured vest half for Flynn Rider — eliminates blocky BoxGeometry vests.
 */
export function createSculptedVestGeometry(torsoRadius: number, torsoHeight: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(torsoRadius * 1.12, torsoRadius * 1.06, torsoHeight * 1.08, 32, 8, false, 0.34, Math.PI * 2 - 0.68);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Athletic chest taper & waist contour
    const normY = (y + torsoHeight * 0.54) / (torsoHeight * 1.08);
    const chestScale = 0.92 + Math.sin(normY * Math.PI) * 0.14 + (normY > 0.65 ? (normY - 0.65) * 0.35 : 0);
    pos.setX(i, x * chestScale * 1.08);
    pos.setZ(i, z * chestScale * 0.84);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted cartoon hand with discrete thumb and gentle finger mitt curve.
 */
export function createSculptedHand(
  side: number,
  skinMat: THREE.Material,
  scale = 1.0
): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 16, 14), skinMat);
  palm.scale.set(0.90, 1.02, 0.68);
  palm.castShadow = true;
  hand.add(palm);

  // Sculpted thumb pointing inward
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.020 * scale, 0.044 * scale, 6, 10), skinMat);
  thumb.position.set(-side * 0.048 * scale, 0.004 * scale, 0.028 * scale);
  thumb.rotation.z = side * 0.65;
  thumb.rotation.x = 0.35;
  hand.add(thumb);

  // Subtle 3 grouped fingers for clean silhouette
  for (const [fx, fy, len] of [
    [-0.024, -0.056, 0.046],
    [0.0, -0.064, 0.052],
    [0.024, -0.055, 0.044],
  ]) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.015 * scale, len * scale, 6, 8),
      skinMat
    );
    finger.position.set(fx * scale, fy * scale, 0.008 * scale);
    finger.rotation.x = 0.12;
    hand.add(finger);
  }
  return hand;
}

/**
 * Full Articulated 3D Horse Rig (Maximus from Tangled!)
 */
export function buildHorseRigData(opts: {
  coatColor?: string;
  maneColor?: string;
  saddleColor?: string;
  trimColor?: string;
}) {
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: opts.coatColor || "#F8FAFC",
    roughness: 0.42,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color("#FFFFFF"),
  });
  const muzzleSkinMat = sculptMat("#E2D5CE", 0.52, 0.02);
  const maneMat = new THREE.MeshPhysicalMaterial({
    color: opts.maneColor || "#FDE68A",
    roughness: 0.38,
    sheen: 0.75,
    sheenColor: new THREE.Color("#FEF9C3"),
  });
  const hoofMat = sculptMat("#334155", 0.45, 0.15);
  const leatherMat = sculptMat("#5C3A21", 0.55, 0.12);
  const royalBlanketMat = sculptMat(opts.saddleColor || "#7E22CE", 0.48, 0.08);
  const goldMat = sculptMat(opts.trimColor || "#FACC15", 0.22, 0.78, "#FDE047", 0.18);

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Barrel Chest & Muscular Quarters (forward along +Z in local space)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), coatMat);
  chest.scale.set(0.86, 0.96, 1.18);
  chest.position.set(0, 1.06, 0.26);
  chest.castShadow = true;

  const midBarrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.78, 12, 20), coatMat);
  midBarrel.rotation.x = Math.PI / 2;
  midBarrel.position.set(0, 1.05, -0.02);
  midBarrel.castShadow = true;

  const hindQuarters = new THREE.Mesh(new THREE.SphereGeometry(0.41, 22, 18), coatMat);
  hindQuarters.scale.set(0.88, 0.96, 1.12);
  hindQuarters.position.set(0, 1.07, -0.34);
  hindQuarters.castShadow = true;
  bodyGroup.add(chest, midBarrel, hindQuarters);

  // Royal Corona Saddle Blanket, Leather Saddle & Stirrups + Rider Mount
  const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.56, 24, 1, false, -0.7, Math.PI + 1.4), royalBlanketMat);
  blanket.rotation.z = Math.PI / 2;
  blanket.rotation.y = Math.PI / 2;
  blanket.position.set(0, 1.09, -0.02);
  const goldTrimBand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.58), goldMat);
  goldTrimBand.position.set(0, 1.02, -0.02);
  const saddleSeat = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.26, 8, 14), leatherMat);
  saddleSeat.rotation.x = Math.PI / 2;
  saddleSeat.scale.set(1.2, 1.0, 0.65);
  saddleSeat.position.set(0, 1.38, -0.04);
  bodyGroup.add(blanket, saddleSeat);

  // Flowing Cream Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.24, -0.72);
  const tailLock1 = sculptTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.08, -0.26),
      new THREE.Vector3(0, -0.45, -0.36),
      new THREE.Vector3(0, -0.78, -0.28),
    ],
    0.09,
    maneMat,
    18
  );
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.30, 12), maneMat);
  tailTip.rotation.x = Math.PI - 0.15;
  tailTip.position.set(0, -0.88, -0.25);
  tailGroup.add(tailLock1, tailTip);
  bodyGroup.add(tailGroup);

  // Arched Muscular Neck & HeadGroup
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 1.22, 0.48);
  bodyGroup.add(neckGroup);

  const neckMesh = sculptTube(
    [
      new THREE.Vector3(0, -0.05, -0.05),
      new THREE.Vector3(0, 0.34, 0.16),
      new THREE.Vector3(0, 0.68, 0.28),
    ],
    0.20,
    coatMat,
    16
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  // Layered Flowing Horse Mane along crest
  for (let m = 0; m < 6; m++) {
    const t = m / 5;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 10), maneMat);
    tuft.position.set(0.10, 0.08 + t * 0.58, -0.08 + t * 0.28);
    tuft.rotation.z = -1.15;
    tuft.rotation.x = -0.3;
    neckGroup.add(tuft);
  }

  // Head Group (attached cleanly at top of neck)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.30);
  neckGroup.add(headGroup);

  // Cranium + Elongated Noble Equine Muzzle
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), coatMat);
  cranium.scale.set(0.88, 1.0, 1.05);
  cranium.castShadow = true;
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.32, 10, 16), coatMat);
  bridge.rotation.x = 1.18;
  bridge.position.set(0, -0.14, 0.24);
  bridge.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), muzzleSkinMat);
  muzzle.scale.set(0.95, 0.85, 1.15);
  muzzle.position.set(0, -0.25, 0.44);
  headGroup.add(cranium, bridge, muzzle);

  // White Forehead Star Blaze
  const starBlazeMat = sculptMat("#FFFFFF", 0.3, 0.0);
  const starBlaze = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 4), starBlazeMat);
  starBlaze.rotation.x = 0.55;
  starBlaze.scale.set(1.0, 1.0, 0.25);
  starBlaze.position.set(0, 0.06, 0.24);
  headGroup.add(starBlaze);

  // Flared Equine Nostrils
  const nostrilMat = sculptMat("#26150F", 0.4, 0);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), nostrilMat);
    nostril.scale.set(0.7, 1.15, 0.6);
    nostril.position.set(sx * 0.048, -0.23, 0.53);
    headGroup.add(nostril);
  }

  // Flowing forelock mane swoops
  const forelock1 = sculptTube(
    [
      new THREE.Vector3(0, 0.24, 0.02),
      new THREE.Vector3(0.05, 0.19, 0.18),
      new THREE.Vector3(0.08, 0.05, 0.24),
    ],
    0.055,
    maneMat,
    12
  );
  const forelock2 = sculptTube(
    [
      new THREE.Vector3(-0.02, 0.23, 0.04),
      new THREE.Vector3(-0.06, 0.16, 0.20),
      new THREE.Vector3(-0.04, 0.08, 0.22),
    ],
    0.042,
    maneMat,
    10
  );
  headGroup.add(forelock1, forelock2);

  // Alert Horse Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 10), coatMat);
    ear.position.set(sx * 0.12, 0.27, -0.04);
    ear.rotation.z = -sx * 0.18;
    ear.rotation.x = 0.2;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), sculptMat("#FDA4AF", 0.5, 0));
    inner.position.set(sx * 0.12, 0.26, -0.01);
    inner.rotation.z = -sx * 0.18;
    inner.rotation.x = 0.22;
    headGroup.add(ear, inner);
  }

  // Royal Golden Bridle & Reins
  const noseBand = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 20), leatherMat);
  noseBand.rotation.x = 1.25;
  noseBand.position.set(0, -0.18, 0.34);
  const bridleRingL = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 14), goldMat);
  bridleRingL.rotation.y = Math.PI / 2;
  bridleRingL.position.set(-0.15, -0.22, 0.35);
  const bridleRingR = bridleRingL.clone();
  bridleRingR.position.x = 0.15;
  headGroup.add(noseBand, bridleRingL, bridleRingR);

  // Big Expressive Disney Horse Eyes + Comic Brows
  const whiteMat = sculptMat("#FFFFFF", 0.12, 0.02);
  const darkIris = sculptMat("#451A03", 0.15, 0.05);
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), coatMat);
  const rightEyelid = leftEyelid.clone();
  let leftBrow!: THREE.Mesh;
  let rightBrow!: THREE.Mesh;

  for (const sx of [-1, 1]) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(sx * 0.145, 0.03, 0.16);
    eyeGrp.rotation.y = sx * 0.65;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 14), whiteMat);
    sclera.scale.set(0.95, 1.08, 0.72);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), darkIris);
    pupil.position.set(0, 0, 0.030);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), whiteMat);
    glint.position.set(0.014, 0.016, 0.062);

    const brow = sculptTube(
      [
        new THREE.Vector3(-0.055, 0.068, 0.02),
        new THREE.Vector3(0, 0.088, 0.03),
        new THREE.Vector3(0.055, 0.062, 0.02),
      ],
      0.014,
      maneMat,
      10
    );
    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.56;
    eyeGrp.add(sclera, pupil, glint, lid, brow);
    headGroup.add(eyeGrp);
    if (sx === -1) leftBrow = brow;
    else rightBrow = brow;
  }

  // Sculpted Smile & Muzzle Mouth (plus mouth-carry anchor for crystal snatch in Scene 5!)
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.08, -0.28, 0.47),
      new THREE.Vector3(0, -0.30, 0.53),
      new THREE.Vector3(0.08, -0.28, 0.47),
    ],
    0.011,
    sculptMat("#6B4235", 0.4, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.29, 0.51);
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), sculptMat("#7F1D1D", 0.7, 0));
  mouthCavity.scale.set(1.2, 0.75, 0.6);
  mouthOpenGroup.add(mouthCavity);
  mouthOpenGroup.visible = false;

  const mouthCarryAnchor = new THREE.Group();
  mouthCarryAnchor.position.set(0, -0.28, 0.59);
  headGroup.add(mouthSmileMesh, mouthOpenGroup, mouthCarryAnchor);

  // Four Articulated Two-Segment Horse Legs
  const makeHorseLeg = (x: number, z: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.88, z);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 12), coatMat);
    upper.position.y = -0.20;
    upper.castShadow = true;
    hip.add(upper);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 8, 12), coatMat);
    lower.position.y = -0.20;
    lower.castShadow = true;
    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), maneMat);
    fetlock.position.y = -0.37;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.090, 0.085, 14), hoofMat);
    hoof.position.set(0, -0.42, 0.015);
    knee.add(lower, fetlock, hoof);

    bodyGroup.add(hip);
    return { hip, knee };
  };

  const frontLeft = makeHorseLeg(-0.22, 0.36);
  const frontRight = makeHorseLeg(0.22, 0.36);
  const backLeft = makeHorseLeg(-0.22, -0.44);
  const backRight = makeHorseLeg(0.22, -0.44);

  return {
    root,
    bodyGroup,
    neckGroup,
    headGroup,
    leftArmPivot: frontLeft.hip,
    rightArmPivot: frontRight.hip,
    leftLegPivot: backLeft.hip,
    rightLegPivot: backRight.hip,
    leftElbowPivot: frontLeft.knee,
    rightElbowPivot: frontRight.knee,
    leftKneePivot: backLeft.knee,
    rightKneePivot: backRight.knee,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
    mouthCarryAnchor,
  };
}

/**
 * Full Articulated 3D Chameleon Rig (Pascal from Tangled!)
 */
export function buildChameleonRigData(scale = 1.0, primaryHex = "#22C55E", secondaryHex = "#10B981") {
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    roughness: 0.36,
    metalness: 0.02,
    sheen: 0.4,
    sheenColor: new THREE.Color("#BEF264"),
  });
  const bellyMat = sculptMat("#BEF264", 0.45, 0);
  const crestMat = sculptMat(secondaryHex, 0.4, 0.05);
  const whiteMat = sculptMat("#FFFFFF", 0.15, 0);
  const pupilMat = sculptMat("#0F172A", 0.1, 0.1);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Compact Rounded Reptile Body & Mint Belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), skinMat);
  torso.scale.set(0.85, 0.92, 1.38);
  torso.position.set(0, 0.42, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), bellyMat);
  belly.scale.set(0.82, 0.65, 1.25);
  belly.position.set(0, 0.33, 0.02);
  bodyGroup.add(torso, belly);

  // Cute Dorsal Ridge Spines along spine
  for (let s = 0; s < 5; s++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), crestMat);
    spike.position.set(0, 0.66 - s * 0.025, 0.10 - s * 0.095);
    spike.rotation.x = -0.35;
    bodyGroup.add(spike);
  }

  // Curled Spiral Prehensile Chameleon Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.36, -0.34);
  const tailPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 2.1;
    const rad = 0.22 * (1 - (i / 18) * 0.65);
    tailPts.push(new THREE.Vector3(0, Math.sin(a) * rad + 0.08, -Math.cos(a) * rad * 0.9 - 0.12));
  }
  const spiralTail = sculptTube(tailPts, 0.038, skinMat, 22);
  tailGroup.add(spiralTail);
  bodyGroup.add(tailGroup);

  // Chameleon Head with Helmet Crest & Independent Turret Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0.36);
  bodyGroup.add(headGroup);

  const headSkull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 22, 18), skinMat);
  headSkull.scale.set(1.04, 0.92, 1.12);
  headSkull.castShadow = true;
  const casque = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 12), crestMat);
  casque.position.set(0, 0.20, -0.06);
  casque.rotation.x = -0.55;
  headGroup.add(headSkull, casque);

  // Big Independent Chameleon Turret Eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), skinMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const turret = new THREE.Group();
    turret.position.set(sx * 0.18, 0.06, 0.06);
    const cone = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 14), skinMat);
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), whiteMat);
    cornea.position.set(sx * 0.04, 0, 0.075);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), pupilMat);
    pupil.position.set(sx * 0.05, 0, 0.122);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), whiteMat);
    glint.position.set(sx * 0.062, 0.015, 0.152);
    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.56;
    turret.add(cone, cornea, pupil, glint, lid);
    headGroup.add(turret);
  }

  // Cheery Wide Chameleon Smile & Open Laughing Mouth
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.14, -0.04, 0.18),
      new THREE.Vector3(0, -0.08, 0.26),
      new THREE.Vector3(0.14, -0.04, 0.18),
    ],
    0.012,
    sculptMat("#14532D", 0.5, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.24);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), sculptMat("#991B1B", 0.7, 0));
  cavity.scale.set(1.3, 0.85, 0.5);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), sculptMat("#FB7185", 0.4, 0));
  tongue.position.set(0, -0.03, 0.02);
  mouthOpenGroup.add(cavity, tongue);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Cute Gripping Legs
  const makeFoot = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.30, z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.20, 6, 10), skinMat);
    leg.position.y = -0.14;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), crestMat);
    paw.scale.set(1.1, 0.65, 1.3);
    paw.position.set(0, -0.26, 0.03);
    p.add(leg, paw);
    bodyGroup.add(p);
    return p;
  };
  const leftArmPivot = makeFoot(-0.18, 0.18);
  const rightArmPivot = makeFoot(0.18, 0.18);
  const leftLegPivot = makeFoot(-0.18, -0.18);
  const rightLegPivot = makeFoot(0.18, -0.18);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Dinosaur Rig (Pixar-style cute baby dino: Rexy, Triceratops, Stegosaurus).
 */
export function buildDinosaurRigData(opts: {
  skinColor?: string;
  bellyColor?: string;
  plateColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const skinHex = opts.skinColor || "#22C55E";
  const bellyHex = opts.bellyColor || "#BEF264";
  const plateHex = opts.plateColor || "#15803D";
  const eyeHex = opts.eyeColor || "#2563EB";
  const scale = opts.scale || 1.15;

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: 0.44,
    metalness: 0.02,
    sheen: 0.45,
    sheenColor: new THREE.Color(bellyHex),
  });
  const bellyMat = sculptMat(bellyHex, 0.48, 0);
  const plateMat = sculptMat(plateHex, 0.40, 0.06);
  const whiteMat = sculptMat("#FFFFFF", 0.15, 0);
  const pupilMat = sculptMat("#0F172A", 0.1, 0.1);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0);
  const tongueMat = sculptMat("#FB7185", 0.4, 0);
  const clawMat = sculptMat("#FEF08A", 0.35, 0.1);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Chubby baby dinosaur torso & belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), skinMat);
  torso.scale.set(0.92, 1.15, 1.05);
  torso.position.set(0, 0.50, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), bellyMat);
  belly.scale.set(0.85, 1.02, 0.95);
  belly.position.set(0, 0.48, 0.14);
  bodyGroup.add(torso, belly);

  // Soft dorsal plates along back & neck
  for (let s = 0; s < 6; s++) {
    const plate = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), plateMat);
    plate.scale.set(0.65, 1.0, 1.25);
    plate.position.set(0, 0.74 - s * 0.06, 0.08 - s * 0.09);
    plate.rotation.x = -0.45;
    bodyGroup.add(plate);
  }

  // Tapering dinosaur tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.40, -0.28);
  const tailPts: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.04, -0.16),
    new THREE.Vector3(0, 0.02, -0.34),
    new THREE.Vector3(0, 0.10, -0.48),
  ];
  const dinoTail = sculptTube(tailPts, 0.08, skinMat, 16);
  tailGroup.add(dinoTail);
  for (let t = 0; t < 3; t++) {
    const tipSpike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), plateMat);
    tipSpike.position.set(0, -0.01 + t * 0.04, -0.18 - t * 0.12);
    tipSpike.rotation.x = -0.5;
    tailGroup.add(tipSpike);
  }
  bodyGroup.add(tailGroup);

  // Baby Dino Head with rounded friendly snout
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.16);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), skinMat);
  skull.scale.set(0.96, 0.92, 1.02);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Broad cute dinosaur snout
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), skinMat);
  snout.scale.set(0.92, 0.74, 1.25);
  snout.position.set(0, -0.02, 0.18);
  headGroup.add(skull, snout);

  // Little Snout Horn Nub (cute baby ceratopsian / Rexy nasal horn)
  const snoutHorn = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 6), plateMat);
  snoutHorn.rotation.x = -0.3;
  snoutHorn.position.set(0, 0.08, 0.28);
  headGroup.add(snoutHorn);

  // Reptilian Brow Crest Ridges & Temple Scutes
  for (const sx of [-1, 1]) {
    const browScute = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 5), plateMat);
    browScute.rotation.z = sx * -0.4;
    browScute.rotation.x = -0.2;
    browScute.position.set(sx * 0.13, 0.22, 0.08);
    headGroup.add(browScute);

    // Cheek scale
    const cheekScale = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), plateMat);
    cheekScale.position.set(sx * 0.18, 0.01, 0.12);
    headGroup.add(cheekScale);
  }

  // Cute Nostrils
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), sculptMat("#14532D", 0.6, 0));
    nostril.position.set(sx * 0.06, 0.05, 0.34);
    headGroup.add(nostril);
  }

  // Large expressive Pixar Dino Eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.096, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), skinMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.14, 0.12, 0.12);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), irisMat);
    iris.position.set(0, 0, 0.062);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.088);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.016, 0.018, 0.108);

    // Pixar Cornea Sparkle Highlight & Sculpted Eyebrow
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 10),
      new THREE.MeshPhysicalMaterial({
        color: "#FFFFFF",
        roughness: 0.04,
        metalness: 0.0,
        transparent: true,
        opacity: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      })
    );
    cornea.scale.set(1.0, 1.0, 0.56);

    const brow = sculptTube(
      [
        new THREE.Vector3(-0.06, 0.09, 0.04),
        new THREE.Vector3(0, 0.11, 0.05),
        new THREE.Vector3(0.06, 0.09, 0.04),
      ],
      0.014,
      plateMat,
      8
    );

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, cornea, brow, lid);
    headGroup.add(eyeAnchor);
  }

  // Friendly Smile & Mouth Cavity
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.13, -0.06, 0.22),
      new THREE.Vector3(0, -0.10, 0.32),
      new THREE.Vector3(0.13, -0.06, 0.22),
    ],
    0.012,
    sculptMat("#14532D", 0.5, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.08, 0.26);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mouthInnerMat);
  cavity.scale.set(1.15, 0.75, 0.6);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tongueMat);
  tongue.position.set(0, -0.02, 0.02);
  mouthOpenGroup.add(cavity, tongue);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Front Arms (cute bipedal grasping dino paws)
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.22, 0.58, 0.12);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 8), skinMat);
    arm.position.set(0, -0.08, 0.04);
    arm.rotation.x = 0.45;
    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.045, 6), clawMat);
      claw.position.set((c - 1) * 0.025, -0.18, 0.10);
      claw.rotation.x = 0.8;
      pivot.add(claw);
    }
    pivot.add(arm);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Hind Legs & Feet (strong chubby dinosaur feet)
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.22, 0.40, -0.04);

    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skinMat);
    thigh.scale.set(0.9, 1.25, 1.1);
    thigh.position.set(0, -0.05, 0);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 8), skinMat);
    shin.position.set(0, -0.22, 0.02);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), skinMat);
    foot.scale.set(1.15, 0.65, 1.45);
    foot.position.set(0, -0.34, 0.06);

    for (let c = 0; c < 3; c++) {
      const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.06, 6), clawMat);
      toeClaw.position.set((c - 1) * 0.055, -0.35, 0.18);
      toeClaw.rotation.x = 0.9;
      pivot.add(toeClaw);
    }

    pivot.add(thigh, shin, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.78,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Pterodactyl / Flying Reptile Rig (Sky from Dinosaur Island!).
 */
export function buildPterodactylRigData(opts: {
  bodyColor?: string;
  wingColor?: string;
  beakColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const bodyHex = opts.bodyColor || "#38BDF8";
  const wingHex = opts.wingColor || "#7DD3FC";
  const beakHex = opts.beakColor || "#F59E0B";
  const eyeHex = opts.eyeColor || "#1E3A8A";
  const scale = opts.scale || 1.1;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.38,
    metalness: 0.04,
    sheen: 0.5,
    sheenColor: new THREE.Color("#BAE6FD"),
  });
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: wingHex,
    roughness: 0.42,
    metalness: 0.02,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  });
  const beakMat = sculptMat(beakHex, 0.32, 0.05);
  const crestMat = sculptMat(new THREE.Color(bodyHex).multiplyScalar(0.8).getStyle(), 0.35, 0.05);
  const whiteMat = sculptMat("#FFFFFF", 0.15, 0);
  const pupilMat = sculptMat("#0F172A", 0.1, 0.1);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const clawMat = sculptMat("#475569", 0.4, 0.1);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Aerodynamic streamlined body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), bodyMat);
  torso.scale.set(0.85, 1.25, 0.85);
  torso.position.set(0, 0.56, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Short aerodynamic tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.44, -0.16);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), bodyMat);
  tailMesh.position.set(0, 0, -0.08);
  tailMesh.rotation.x = -1.25;
  tailGroup.add(tailMesh);
  bodyGroup.add(tailGroup);

  // Head with sweeping backward crest
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), bodyMat);
  skull.scale.set(0.9, 0.88, 1.1);

  // Dramatic backward aerodynamic crest
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 12), crestMat);
  crest.scale.set(0.65, 1.0, 1.2);
  crest.position.set(0, 0.12, -0.20);
  crest.rotation.x = -1.15;
  headGroup.add(skull, crest);

  // Sleek golden beak tapering forward
  const beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 10), beakMat);
  beakUpper.scale.set(0.8, 1.0, 1.0);
  beakUpper.position.set(0, -0.02, 0.24);
  beakUpper.rotation.x = 1.35;
  headGroup.add(beakUpper);

  // Expressive Pterodactyl Eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), bodyMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.11, 0.06, 0.06);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), irisMat);
    iris.position.set(0, 0, 0.046);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), pupilMat);
    pupil.position.set(0, 0, 0.064);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), whiteMat);
    glint.position.set(0.012, 0.014, 0.080);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Smiling Beak Line & Laughing Mouth
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.06, -0.04, 0.16),
      new THREE.Vector3(0, -0.06, 0.34),
      new THREE.Vector3(0.06, -0.04, 0.16),
    ],
    0.008,
    sculptMat("#78350F", 0.5, 0),
    10
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.20);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), sculptMat("#991B1B", 0.6, 0));
  cavity.scale.set(1.0, 0.6, 0.8);
  mouthOpenGroup.add(cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Articulated Wings (leftArmPivot, rightArmPivot) with broad flight membrane
  const makeWing = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.18, 0.68, 0.02);

    const armBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.32, 6, 8), bodyMat);
    armBone.position.set(sx * 0.18, 0.02, 0);
    armBone.rotation.z = -sx * 0.85;

    const fingerBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.42, 6, 8), bodyMat);
    fingerBone.position.set(sx * 0.44, 0.16, 0);
    fingerBone.rotation.z = -sx * 1.35;

    const membraneShape = new THREE.Shape();
    membraneShape.moveTo(0, 0);
    membraneShape.lineTo(sx * 0.34, 0.22);
    membraneShape.lineTo(sx * 0.68, 0.32);
    membraneShape.lineTo(sx * 0.58, -0.16);
    membraneShape.lineTo(sx * 0.22, -0.22);
    membraneShape.closePath();
    const membraneGeo = new THREE.ShapeGeometry(membraneShape);
    const membraneMesh = new THREE.Mesh(membraneGeo, wingMat);
    membraneMesh.position.set(0, 0, -0.01);

    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 6), clawMat);
    thumbClaw.position.set(sx * 0.32, 0.22, 0.03);
    thumbClaw.rotation.z = sx * 0.7;

    pivot.add(armBone, fingerBone, membraneMesh, thumbClaw);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeWing(-1);
  const rightArmPivot = makeWing(1);

  // Slim perching legs & talons
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.10, 0.42, -0.04);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.20, 6, 8), bodyMat);
    leg.position.set(0, -0.10, 0);

    const talonGroup = new THREE.Group();
    talonGroup.position.set(0, -0.22, 0.02);
    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 6), clawMat);
      claw.position.set((c - 1) * 0.025, 0, 0.03);
      claw.rotation.x = 0.8;
      talonGroup.add(claw);
    }
    pivot.add(leg, talonGroup);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.82,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Bear Rig (Teddy / Grizzly / Panda / Polar).
 */
export function buildBearRigData(opts: {
  furColor?: string;
  bellyColor?: string;
  snoutColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const furHex = opts.furColor || "#78350F";
  const bellyHex = opts.bellyColor || "#FEF3C7";
  const snoutHex = opts.snoutColor || "#FDE68A";
  const eyeHex = opts.eyeColor || "#1E3A8A";
  const scale = opts.scale || 1.15;

  const furMat = sculptMat(furHex, 0.65, 0.02);
  const bellyMat = sculptMat(bellyHex, 0.70, 0.0);
  const snoutMat = sculptMat(snoutHex, 0.60, 0.0);
  const noseMat = sculptMat("#0F172A", 0.20, 0.1);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.30, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);
  const tongueMat = sculptMat("#FB7185", 0.45, 0.0);
  const pawPadMat = sculptMat("#451A03", 0.75, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Plump pear-shaped bear torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), furMat);
  torso.scale.set(0.96, 1.15, 1.05);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), bellyMat);
  belly.scale.set(0.90, 1.02, 0.95);
  belly.position.set(0, 0.49, 0.12);
  bodyGroup.add(torso, belly);

  // Stubby cute bear tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.38, -0.28);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), furMat);
  tailGroup.add(tail);
  bodyGroup.add(tailGroup);

  // Bear Head & Muzzle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), furMat);
  skull.scale.set(1.02, 0.96, 1.0);
  skull.position.set(0, 0.08, 0);
  skull.castShadow = true;

  // Round bear ears with inner pad
  for (const sx of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), furMat);
    earOuter.scale.set(1.0, 1.0, 0.45);
    earOuter.position.set(sx * 0.20, 0.26, 0.02);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), snoutMat);
    earInner.scale.set(1.0, 1.0, 0.35);
    earInner.position.set(sx * 0.20, 0.26, 0.05);
    headGroup.add(earOuter, earInner);
  }

  // Fluffy bear cheek tufts
  for (const sx of [-1, 1]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), furMat);
    tuft.rotation.z = sx * -1.35;
    tuft.position.set(sx * 0.25, 0.02, 0.06);
    headGroup.add(tuft);
  }

  // 3D Sculpted Bear Snout & Nasal Bridge
  const snoutBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.16, 10), furMat);
  snoutBridge.rotation.x = 0.95;
  snoutBridge.position.set(0, 0.10, 0.14);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), snoutMat);
  snout.scale.set(1.15, 0.85, 1.25);
  snout.position.set(0, 0.02, 0.20);

  // Large glossy black bear nose with nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), noseMat);
  nose.scale.set(1.3, 0.85, 0.95);
  nose.position.set(0, 0.085, 0.32);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), sculptMat("#020617", 0.3, 0.0));
    nostril.position.set(sx * 0.022, -0.012, 0.042);
    nose.add(nostril);
  }

  // Fur brow ridges over eyes
  for (const sx of [-1, 1]) {
    const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 4, 8), furMat);
    browRidge.rotation.z = sx * 0.35;
    browRidge.rotation.y = sx * 0.15;
    browRidge.position.set(sx * 0.12, 0.23, 0.16);
    headGroup.add(browRidge);
  }

  headGroup.add(skull, snoutBridge, snout, nose);

  // Big expressive cartoon eyes with eyelids
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), furMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.12, 0.16, 0.16);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.084, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), irisMat);
    iris.position.set(0, 0, 0.056);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.080);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.015, 0.016, 0.098);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Animated mouth smile & open group
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.10, -0.04, 0.22),
      new THREE.Vector3(0, -0.08, 0.29),
      new THREE.Vector3(0.10, -0.04, 0.22),
    ],
    0.012,
    sculptMat("#2A1205", 0.6, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.24);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mouthInnerMat);
  cavity.scale.set(1.1, 0.7, 0.6);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), tongueMat);
  tongue.position.set(0, -0.02, 0.02);
  mouthOpenGroup.add(cavity, tongue);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Arms / Forepaws with paw pads
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.25, 0.62, 0.04);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 8, 10), furMat);
    arm.position.set(0, -0.14, 0.04);
    arm.rotation.x = 0.35;
    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pawPadMat);
    pawPad.scale.set(1.0, 1.2, 0.3);
    pawPad.position.set(0, -0.28, 0.09);
    pivot.add(arm, pawPad);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Sturdy Bear Legs / Feet
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.36, -0.02);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 8, 10), furMat);
    thigh.position.set(0, -0.12, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), furMat);
    foot.scale.set(0.9, 0.65, 1.4);
    foot.position.set(0, -0.26, 0.06);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.84,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Puppy / Dog Rig.
 */
export function buildDogPuppyRigData(opts: {
  coatColor?: string;
  patchColor?: string;
  muzzleColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const coatHex = opts.coatColor || "#D97706";
  const patchHex = opts.patchColor || "#FEF3C7";
  const muzzleHex = opts.muzzleColor || "#FFFBEB";
  const eyeHex = opts.eyeColor || "#1E3A8A";
  const scale = opts.scale || 1.1;

  const coatMat = sculptMat(coatHex, 0.58, 0.02);
  const patchMat = sculptMat(patchHex, 0.62, 0.0);
  const muzzleMat = sculptMat(muzzleHex, 0.55, 0.0);
  const noseMat = sculptMat("#0F172A", 0.18, 0.1);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.28, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);
  const tongueMat = sculptMat("#FB7185", 0.40, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Playful puppy torso with soft chest patch
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), coatMat);
  torso.scale.set(0.92, 1.12, 1.10);
  torso.position.set(0, 0.48, 0);
  torso.castShadow = true;
  const chestPatch = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), patchMat);
  chestPatch.scale.set(0.85, 1.05, 0.9);
  chestPatch.position.set(0, 0.48, 0.12);
  bodyGroup.add(torso, chestPatch);

  // Wagging puppy tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.44, -0.24);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.12),
    new THREE.Vector3(0, 0.18, -0.22),
  ];
  const tailMesh = sculptTube(tailPts, 0.045, coatMat, 12);
  tailGroup.add(tailMesh);
  bodyGroup.add(tailGroup);

  // Puppy Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), coatMat);
  skull.scale.set(0.98, 0.95, 1.02);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Floppy Puppy Ears hanging down on sides
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.18, 0.18, -0.02);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 8), coatMat);
    ear.rotation.set(0.3, 0, sx * 0.45);
    ear.position.set(sx * 0.04, -0.10, 0);
    earGroup.add(ear);
    headGroup.add(earGroup);
  }

  // Tapered cute canine muzzle & black nose
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), muzzleMat);
  muzzle.scale.set(0.90, 0.75, 1.35);
  muzzle.position.set(0, 0.0, 0.16);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), noseMat);
  nose.scale.set(1.2, 0.85, 1.0);
  nose.position.set(0, 0.06, 0.28);
  headGroup.add(skull, muzzle, nose);

  // Expressive Puppy Eyes with eyelids
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), coatMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.11, 0.13, 0.13);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), irisMat);
    iris.position.set(0, 0, 0.052);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.074);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.014, 0.015, 0.092);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Mouth smile & open cavity
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.09, -0.04, 0.20),
      new THREE.Vector3(0, -0.07, 0.26),
      new THREE.Vector3(0.09, -0.04, 0.20),
    ],
    0.010,
    sculptMat("#1E293B", 0.6, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.05, 0.22);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mouthInnerMat);
  cavity.scale.set(1.1, 0.7, 0.6);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), tongueMat);
  tongue.position.set(0, -0.02, 0.02);
  mouthOpenGroup.add(cavity, tongue);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Front Paws
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.18, 0.54, 0.06);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), coatMat);
    leg.position.set(0, -0.11, 0.02);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), patchMat);
    paw.scale.set(1.0, 0.65, 1.25);
    paw.position.set(0, -0.22, 0.05);
    pivot.add(leg, paw);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Hind Legs
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.14, 0.34, -0.04);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 6, 8), coatMat);
    thigh.position.set(0, -0.09, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), patchMat);
    foot.scale.set(0.9, 0.65, 1.35);
    foot.position.set(0, -0.22, 0.05);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.78,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Cat / Kitten Rig.
 */
export function buildCatKittenRigData(opts: {
  coatColor?: string;
  bellyColor?: string;
  muzzleColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const coatHex = opts.coatColor || "#F97316";
  const bellyHex = opts.bellyColor || "#FFFBEB";
  const muzzleHex = opts.muzzleColor || "#FFFBEB";
  const eyeHex = opts.eyeColor || "#10B981";
  const scale = opts.scale || 1.05;

  const coatMat = sculptMat(coatHex, 0.50, 0.02);
  const bellyMat = sculptMat(bellyHex, 0.60, 0.0);
  const muzzleMat = sculptMat(muzzleHex, 0.55, 0.0);
  const noseMat = sculptMat("#F472B6", 0.30, 0.0);
  const earInnerMat = sculptMat("#FDA4AF", 0.45, 0.0);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sleek agile cat torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), coatMat);
  torso.scale.set(0.88, 1.15, 1.05);
  torso.position.set(0, 0.48, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), bellyMat);
  belly.scale.set(0.80, 1.05, 0.9);
  belly.position.set(0, 0.46, 0.10);
  bodyGroup.add(torso, belly);

  // Curling feline tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.22);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08, -0.14),
    new THREE.Vector3(0, 0.22, -0.24),
    new THREE.Vector3(0, 0.32, -0.18),
  ];
  const catTail = sculptTube(tailPts, 0.038, coatMat, 16);
  tailGroup.add(catTail);
  bodyGroup.add(tailGroup);

  // Cat Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), coatMat);
  skull.scale.set(1.05, 0.92, 0.98);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Triangular Cat Ears with pink inner lining
  for (const sx of [-1, 1]) {
    const earGeo = new THREE.ConeGeometry(0.08, 0.16, 4);
    const earOuter = new THREE.Mesh(earGeo, coatMat);
    earOuter.position.set(sx * 0.14, 0.22, 0.02);
    earOuter.rotation.set(-0.15, 0, -sx * 0.35);
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 4), earInnerMat);
    earInner.position.set(sx * 0.14, 0.21, 0.04);
    earInner.rotation.set(-0.15, 0, -sx * 0.35);
    headGroup.add(earOuter, earInner);
  }

  // Cute Feline Muzzle pads & pink nose
  for (const sx of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), muzzleMat);
    pad.position.set(sx * 0.05, -0.01, 0.16);
    headGroup.add(pad);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.035, 3), noseMat);
  nose.rotation.z = Math.PI;
  nose.position.set(0, 0.03, 0.19);
  headGroup.add(skull, nose);

  // Large almond cat eyes with eyelids
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), coatMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.10, 0.11, 0.12);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), irisMat);
    iris.position.set(0, 0, 0.048);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.068);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), whiteMat);
    glint.position.set(0.012, 0.014, 0.084);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Mouth smile & open group
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.07, -0.05, 0.17),
      new THREE.Vector3(0, -0.07, 0.20),
      new THREE.Vector3(0.07, -0.05, 0.17),
    ],
    0.008,
    sculptMat("#7C2D12", 0.6, 0),
    10
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.18);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mouthInnerMat);
  cavity.scale.set(1.1, 0.65, 0.5);
  mouthOpenGroup.add(cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Front Paws
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.52, 0.04);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.20, 6, 8), coatMat);
    leg.position.set(0, -0.10, 0.02);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), muzzleMat);
    paw.scale.set(1.0, 0.6, 1.2);
    paw.position.set(0, -0.20, 0.04);
    pivot.add(leg, paw);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Hind Legs
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.13, 0.32, -0.03);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 8), coatMat);
    thigh.position.set(0, -0.08, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), muzzleMat);
    foot.scale.set(0.9, 0.6, 1.3);
    foot.position.set(0, -0.20, 0.04);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.78,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Bunny / Rabbit Rig.
 */
export function buildBunnyRigData(opts: {
  furColor?: string;
  bellyColor?: string;
  innerEarColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const furHex = opts.furColor || "#F8FAFC";
  const bellyHex = opts.bellyColor || "#FEF9C3";
  const innerEarHex = opts.innerEarColor || "#FDA4AF";
  const eyeHex = opts.eyeColor || "#38BDF8";
  const scale = opts.scale || 1.05;

  const furMat = sculptMat(furHex, 0.60, 0.02);
  const bellyMat = sculptMat(bellyHex, 0.65, 0.0);
  const innerEarMat = sculptMat(innerEarHex, 0.50, 0.0);
  const noseMat = sculptMat("#F472B6", 0.30, 0.0);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Plump bunny torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), furMat);
  torso.scale.set(0.95, 1.15, 1.05);
  torso.position.set(0, 0.46, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), bellyMat);
  belly.scale.set(0.85, 1.05, 0.95);
  belly.position.set(0, 0.44, 0.10);
  bodyGroup.add(torso, belly);

  // Fluffy round cotton-ball tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.36, -0.24);
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), furMat);
  tailGroup.add(puff);
  bodyGroup.add(tailGroup);

  // Bunny Head & Long Ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 18), furMat);
  skull.scale.set(1.02, 0.95, 1.0);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Long upright floppy bunny ears
  for (const sx of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.10, 0.22, 0);
    const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.36, 6, 8), furMat);
    earOuter.scale.set(1.0, 1.0, 0.55);
    earOuter.position.set(sx * 0.02, 0.18, 0);
    earOuter.rotation.z = -sx * 0.18;
    const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.28, 6, 8), innerEarMat);
    earInner.scale.set(1.0, 1.0, 0.45);
    earInner.position.set(sx * 0.02, 0.16, 0.02);
    earInner.rotation.z = -sx * 0.18;
    earGroup.add(earOuter, earInner);
    headGroup.add(earGroup);
  }

  // Puffy rabbit cheek whisker pads & heart-shaped pink nose
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), furMat);
    cheek.scale.set(1.15, 0.9, 0.95);
    cheek.position.set(sx * 0.065, -0.02, 0.15);
    headGroup.add(cheek);

    // Fine white whisker strands
    for (let w = -1; w <= 1; w += 2) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0008, 0.08, 4), sculptMat("#FFFFFF", 0.4, 0));
      whisker.rotation.z = sx * 1.45 + w * 0.18;
      whisker.position.set(sx * 0.11, -0.02 + w * 0.01, 0.17);
      headGroup.add(whisker);
    }
  }

  // Pink button nose with nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), noseMat);
  nose.scale.set(1.15, 0.8, 0.75);
  nose.position.set(0, 0.025, 0.19);
  headGroup.add(skull, nose);

  // Baby buck front teeth
  const toothMat = sculptMat("#FFFFFF", 0.2, 0.1);
  for (const sx of [-1, 1]) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.008), toothMat);
    tooth.position.set(sx * 0.007, -0.05, 0.185);
    headGroup.add(tooth);
  }

  // Big cute bunny eyes with eyelids
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), furMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.11, 0.11, 0.12);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), irisMat);
    iris.position.set(0, 0, 0.050);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.030, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.070);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), whiteMat);
    glint.position.set(0.014, 0.015, 0.088);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Smile & mouth cavity
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.06, -0.06, 0.16),
      new THREE.Vector3(0, -0.08, 0.18),
      new THREE.Vector3(0.06, -0.06, 0.16),
    ],
    0.008,
    sculptMat("#475569", 0.6, 0),
    10
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.17);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mouthInnerMat);
  cavity.scale.set(1.1, 0.65, 0.5);
  mouthOpenGroup.add(cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Front Paws
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.50, 0.06);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 8), furMat);
    arm.position.set(0, -0.09, 0.02);
    pivot.add(arm);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Elongated Rabbit Hind Feet
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.13, 0.30, -0.02);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 8), furMat);
    thigh.position.set(0, -0.07, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), furMat);
    foot.scale.set(0.85, 0.55, 1.6);
    foot.position.set(0, -0.18, 0.06);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.78,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Bird / Songbird / Avian Rig.
 */
export function buildBirdRigData(opts: {
  featherColor?: string;
  wingColor?: string;
  bellyColor?: string;
  beakColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const featherHex = opts.featherColor || "#0284C7";
  const wingHex = opts.wingColor || "#38BDF8";
  const bellyHex = opts.bellyColor || "#FEF08A";
  const beakHex = opts.beakColor || "#F59E0B";
  const eyeHex = opts.eyeColor || "#0F172A";
  const scale = opts.scale || 1.0;

  const featherMat = sculptMat(featherHex, 0.45, 0.02);
  const wingMat = sculptMat(wingHex, 0.50, 0.02);
  const bellyMat = sculptMat(bellyHex, 0.55, 0.0);
  const beakMat = sculptMat(beakHex, 0.35, 0.05);
  const talonMat = sculptMat("#D97706", 0.40, 0.05);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Plump teardrop avian body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), featherMat);
  body.scale.set(0.92, 1.10, 1.15);
  body.position.set(0, 0.44, 0);
  body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 14), bellyMat);
  belly.scale.set(0.85, 1.02, 0.95);
  belly.position.set(0, 0.42, 0.10);
  bodyGroup.add(body, belly);

  // Tail Feathers
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.38, -0.22);
  for (let f = 0; f < 3; f++) {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 5), wingMat);
    feather.scale.set(1.0, 1.0, 0.25);
    feather.rotation.set(-0.85, 0, (f - 1) * 0.25);
    feather.position.set((f - 1) * 0.04, -0.06, -0.08);
    tailGroup.add(feather);
  }
  bodyGroup.add(tailGroup);

  // Bird Head & Beak
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.08);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), featherMat);
  skull.scale.set(0.96, 0.96, 1.02);
  skull.position.set(0, 0.04, 0);
  skull.castShadow = true;

  // Crest feather tuft on top of head
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), wingMat);
  tuft.position.set(0, 0.22, -0.02);
  tuft.rotation.x = -0.35;
  headGroup.add(skull, tuft);

  // Tapering orange Beak
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), beakMat);
  upperBeak.rotation.x = Math.PI / 2;
  upperBeak.scale.set(0.85, 0.6, 1.0);
  upperBeak.position.set(0, 0.02, 0.22);
  headGroup.add(upperBeak);

  // Bright Bird Eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), featherMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.10, 0.08, 0.09);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), irisMat);
    iris.position.set(0, 0, 0.042);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), pupilMat);
    pupil.position.set(0, 0, 0.058);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), whiteMat);
    glint.position.set(0.010, 0.012, 0.072);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Mouth/Beak Open Group for Speech & Lip-Sync
  const mouthSmileMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.08), beakMat);
  mouthSmileMesh.position.set(0, 0.01, 0.20);
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.02, 0.20);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), beakMat);
  lowerBeak.rotation.x = Math.PI / 2;
  lowerBeak.scale.set(0.8, 0.5, 0.9);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mouthInnerMat);
  mouthOpenGroup.add(lowerBeak, cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Articulated Wings (leftArmPivot, rightArmPivot)
  const makeWing = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.19, 0.50, 0.04);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 6), wingMat);
    wing.scale.set(0.5, 1.0, 1.2);
    wing.rotation.set(0.4, 0, sx * 0.3);
    wing.position.set(0, -0.14, -0.04);
    pivot.add(wing);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeWing(-1);
  const rightArmPivot = makeWing(1);

  // Perching Legs & Talons
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.09, 0.28, 0.02);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), talonMat);
    leg.position.set(0, -0.09, 0);
    const talonGroup = new THREE.Group();
    talonGroup.position.set(0, -0.18, 0.02);
    for (let c = 0; c < 3; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 5), talonMat);
      claw.position.set((c - 1) * 0.025, 0, 0.03);
      claw.rotation.x = 0.8;
      talonGroup.add(claw);
    }
    pivot.add(leg, talonGroup);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.72,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Monkey / Simian Rig.
 */
export function buildMonkeyRigData(opts: {
  furColor?: string;
  faceColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const furHex = opts.furColor || "#78350F";
  const faceHex = opts.faceColor || "#FDE68A";
  const eyeHex = opts.eyeColor || "#1E293B";
  const scale = opts.scale || 1.05;

  const furMat = sculptMat(furHex, 0.60, 0.02);
  const faceMat = sculptMat(faceHex, 0.65, 0.0);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.25, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Agile monkey torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), furMat);
  torso.scale.set(0.92, 1.15, 1.0);
  torso.position.set(0, 0.48, 0);
  torso.castShadow = true;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), faceMat);
  chest.scale.set(0.85, 1.05, 0.9);
  chest.position.set(0, 0.46, 0.10);
  bodyGroup.add(torso, chest);

  // Long Prehensile Monkey Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.40, -0.22);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.16),
    new THREE.Vector3(0, 0.22, -0.32),
    new THREE.Vector3(0, 0.40, -0.38),
    new THREE.Vector3(0, 0.48, -0.28),
  ];
  const monkeyTail = sculptTube(tailPts, 0.035, furMat, 18);
  tailGroup.add(monkeyTail);
  bodyGroup.add(tailGroup);

  // Monkey Head & Distinct Curved Ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.80, 0.10);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), furMat);
  skull.scale.set(1.0, 0.95, 0.98);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Playful Monkey Cowlick / Hair Tuft
  const cowlick = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.10, 6), furMat);
  cowlick.rotation.x = 0.35;
  cowlick.position.set(0, 0.28, 0.05);
  headGroup.add(cowlick);

  // Heart-Shaped Peach Simian Face Mask & Brow Plate
  for (const sx of [-1, 1]) {
    const browPlate = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), faceMat);
    browPlate.scale.set(1.0, 1.1, 0.35);
    browPlate.position.set(sx * 0.08, 0.11, 0.14);
    headGroup.add(browPlate);
  }

  // Prominent C-curved Monkey Ears on both sides
  for (const sx of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 18, Math.PI * 1.3), furMat);
    earOuter.position.set(sx * 0.22, 0.10, 0);
    earOuter.rotation.y = sx * 0.4;
    earOuter.rotation.z = sx * 0.3;
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), faceMat);
    earInner.scale.set(1.0, 1.0, 0.35);
    earInner.position.set(sx * 0.21, 0.10, 0.01);
    headGroup.add(earOuter, earInner);
  }

  // Peach Simian Muzzle with Nostrils
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), faceMat);
  muzzle.scale.set(0.96, 0.72, 1.25);
  muzzle.position.set(0, 0.0, 0.14);
  headGroup.add(skull, muzzle);

  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), sculptMat("#78350F", 0.5, 0));
    nostril.position.set(sx * 0.024, 0.03, 0.27);
    headGroup.add(nostril);
  }

  // Large Curious Monkey Eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), furMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.10, 0.12, 0.12);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), irisMat);
    iris.position.set(0, 0, 0.052);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.074);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.014, 0.015, 0.092);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    eyeAnchor.add(sclera, iris, pupil, glint, lid);
    headGroup.add(eyeAnchor);
  }

  // Smile & chatter mouth
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.09, -0.05, 0.18),
      new THREE.Vector3(0, -0.08, 0.24),
      new THREE.Vector3(0.09, -0.05, 0.18),
    ],
    0.010,
    sculptMat("#451A03", 0.6, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.20);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mouthInnerMat);
  cavity.scale.set(1.1, 0.7, 0.6);
  mouthOpenGroup.add(cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Long Grasping Monkey Arms
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.22, 0.56, 0.04);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 8), furMat);
    arm.position.set(0, -0.16, 0.02);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), faceMat);
    paw.scale.set(1.0, 0.7, 1.2);
    paw.position.set(0, -0.32, 0.04);
    pivot.add(arm, paw);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Monkey Legs
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.14, 0.32, -0.02);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.20, 6, 8), furMat);
    thigh.position.set(0, -0.10, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), faceMat);
    foot.scale.set(0.9, 0.6, 1.3);
    foot.position.set(0, -0.22, 0.04);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.80,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

/**
 * Full Articulated 3D Cartoon Lion Cub Rig.
 */
export function buildLionCubRigData(opts: {
  furColor?: string;
  muzzleColor?: string;
  bellyColor?: string;
  eyeColor?: string;
  scale?: number;
} = {}) {
  const furHex = opts.furColor || "#FBBF24";
  const muzzleHex = opts.muzzleColor || "#FEF3C7";
  const bellyHex = opts.bellyColor || "#FEF3C7";
  const eyeHex = opts.eyeColor || "#B45309";
  const scale = opts.scale || 1.1;

  const furMat = sculptMat(furHex, 0.55, 0.02);
  const muzzleMat = sculptMat(muzzleHex, 0.60, 0.0);
  const bellyMat = sculptMat(bellyHex, 0.65, 0.0);
  const noseMat = sculptMat("#78350F", 0.25, 0.05);
  const whiteMat = sculptMat("#FFFFFF", 0.25, 0.0);
  const irisMat = sculptMat(eyeHex, 0.28, 0.02);
  const pupilMat = sculptMat("#020617", 0.10, 0.1);
  const mouthInnerMat = sculptMat("#881337", 0.65, 0.0);
  const tuftMat = sculptMat("#78350F", 0.70, 0.0);

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Playful lion cub torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), furMat);
  torso.scale.set(0.96, 1.15, 1.08);
  torso.position.set(0, 0.50, 0);
  torso.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), bellyMat);
  belly.scale.set(0.88, 1.05, 0.95);
  belly.position.set(0, 0.48, 0.12);
  bodyGroup.add(torso, belly);

  // Swishing Lion Cub Tail with Tuft
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.26);
  const tailPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.16),
    new THREE.Vector3(0, 0.20, -0.28),
  ];
  const cubTail = sculptTube(tailPts, 0.042, furMat, 14);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), tuftMat);
  tuft.position.set(0, 0.22, -0.30);
  tuft.scale.set(0.9, 1.2, 0.9);
  tailGroup.add(cubTail, tuft);
  bodyGroup.add(tailGroup);

  // Lion Cub Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), furMat);
  skull.scale.set(1.04, 0.96, 1.0);
  skull.position.set(0, 0.06, 0);
  skull.castShadow = true;

  // Soft rounded cub ears with dark rim accents
  for (const sx of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), furMat);
    earOuter.scale.set(1.0, 1.0, 0.45);
    earOuter.position.set(sx * 0.19, 0.22, 0.02);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), muzzleMat);
    earInner.scale.set(1.0, 1.0, 0.35);
    earInner.position.set(sx * 0.19, 0.22, 0.05);
    headGroup.add(earOuter, earInner);
  }

  // Fluffy cub cheek tufts
  for (const sx of [-1, 1]) {
    const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 6), furMat);
    ruff.rotation.z = sx * -1.35;
    ruff.rotation.y = sx * 0.2;
    ruff.position.set(sx * 0.25, -0.01, 0.06);
    const ruff2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), muzzleMat);
    ruff2.rotation.z = sx * -1.45;
    ruff2.position.set(sx * 0.24, -0.06, 0.08);
    headGroup.add(ruff, ruff2);
  }

  // Broad cute lion cub muzzle bridge & dual rounded whisker pads
  const muzzleBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 10), furMat);
  muzzleBridge.rotation.x = 0.9;
  muzzleBridge.position.set(0, 0.08, 0.15);

  const whiskerDotMat = sculptMat("#3E200C", 0.6, 0.0);
  for (const sx of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), muzzleMat);
    pad.scale.set(1.1, 0.85, 1.25);
    pad.position.set(sx * 0.065, 0.005, 0.22);
    for (let d = 0; d < 3; d++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), whiskerDotMat);
      dot.position.set(sx * (0.025 + d * 0.018), (d % 2 === 0 ? 0.012 : -0.012), 0.08);
      pad.add(dot);
    }
    headGroup.add(pad);
  }

  // Heart-shaped cat nose pad with nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), noseMat);
  nose.scale.set(1.25, 0.8, 0.9);
  nose.position.set(0, 0.068, 0.30);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), sculptMat("#1C0D02", 0.4, 0));
    nostril.position.set(sx * 0.018, -0.008, 0.038);
    nose.add(nostril);
  }

  // Soft white chin pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), muzzleMat);
  chin.scale.set(1.0, 0.75, 1.0);
  chin.position.set(0, -0.085, 0.20);

  headGroup.add(skull, muzzleBridge, nose, chin);

  // Big Disney amber cub eyes
  const leftEyelid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), furMat);
  const rightEyelid = leftEyelid.clone();

  for (const sx of [-1, 1]) {
    const eyeAnchor = new THREE.Group();
    eyeAnchor.position.set(sx * 0.12, 0.14, 0.14);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.084, 16, 14), whiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), irisMat);
    iris.position.set(0, 0, 0.056);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.078);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteMat);
    glint.position.set(0.015, 0.016, 0.096);

    const lid = sx === -1 ? leftEyelid : rightEyelid;
    lid.rotation.x = -Math.PI * 0.55;

    // Feline eyeliner wing
    const eyeliner = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 4, 10, Math.PI * 0.75), sculptMat("#3E200C", 0.5, 0.0));
    eyeliner.rotation.z = sx > 0 ? 0.35 : Math.PI - 0.35;
    eyeliner.position.set(0, 0, 0.02);

    eyeAnchor.add(sclera, iris, pupil, glint, lid, eyeliner);
    headGroup.add(eyeAnchor);
  }

  // Smile line & open mouth cavity
  const mouthSmileMesh = sculptTube(
    [
      new THREE.Vector3(-0.10, -0.05, 0.20),
      new THREE.Vector3(0, -0.08, 0.26),
      new THREE.Vector3(0.10, -0.05, 0.20),
    ],
    0.010,
    sculptMat("#78350F", 0.6, 0),
    12
  );
  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.06, 0.22);
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mouthInnerMat);
  cavity.scale.set(1.1, 0.7, 0.6);
  mouthOpenGroup.add(cavity);
  mouthOpenGroup.visible = false;
  headGroup.add(mouthSmileMesh, mouthOpenGroup);

  // Playful thick cub forepaws
  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.22, 0.58, 0.06);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 8), furMat);
    arm.position.set(0, -0.12, 0.03);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), muzzleMat);
    paw.scale.set(1.0, 0.65, 1.25);
    paw.position.set(0, -0.25, 0.06);
    pivot.add(arm, paw);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // Hind Legs
  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.34, -0.02);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.20, 6, 8), furMat);
    thigh.position.set(0, -0.10, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), muzzleMat);
    foot.scale.set(0.9, 0.65, 1.35);
    foot.position.set(0, -0.24, 0.06);
    pivot.add(thigh, foot);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  return {
    root,
    bodyGroup,
    headGroup,
    defaultHeadY: 0.82,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    leftEyelid,
    rightEyelid,
    mouthOpenGroup,
    mouthSmileMesh,
    tailGroup,
  };
}

// Re-export Animal Kingdom sculpt builders
export type { AnimalRigResult } from "./threeAnimalKingdomSculpts";
export {
  buildElephantRigData,
  buildFoxRigData,
  buildPandaRigData,
  buildTigerRigData,
  buildGiraffeRigData,
  buildZebraRigData,
  buildHippoRigData,
  buildSquirrelRigData,
  buildDeerRigData,
  buildWolfRigData,
  buildPenguinRigData,
  buildDucklingRigData,
  buildKoalaRigData,
  buildKangarooRigData,
  buildHedgehogRigData,
  buildTurtleRigData,
  buildCrocodileRigData,
  buildFrogRigData,
  buildUnicornRigData,
  buildOwlRigData,
  buildRaccoonRigData,
  buildSheepRigData,
  buildGoatRigData,
  buildCamelRigData,
  buildChickenRigData,
  buildOtterRigData,
  buildSealRigData,
  buildRainbowParrotRigData,
  buildDragonRigData,
} from "./threeAnimalKingdomSculpts";


