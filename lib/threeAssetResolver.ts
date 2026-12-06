import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Normalizes any 3D object to cartoon stage proportions:
 * 1. Computes bounding box using THREE.Box3.
 * 2. Scales proportionally to a target stage height (default 1.5m).
 * 3. Centers horizontal pivots (X=0, Z=0).
 * 4. Grounds the lowest vertex flush at Y=0.0m.
 * 5. Traverses meshes to enable shadow casting and receiving.
 */
export function normalizeStageAsset3D(
  object: THREE.Object3D,
  opts: { targetHeight?: number; groundFlush?: boolean } = {}
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(object);

  const targetHeight = opts.targetHeight || 1.5;
  const groundFlush = opts.groundFlush !== false;

  // Compute bounding box
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // Prevent division by zero
  const maxDim = Math.max(size.y, size.x * 0.7, size.z * 0.7, 0.01);
  const scale = targetHeight / maxDim;

  object.scale.multiplyScalar(scale);

  // Re-compute bounding box after scale
  const scaledBox = new THREE.Box3().setFromObject(object);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  // Center horizontally
  object.position.x -= scaledCenter.x;
  object.position.z -= scaledCenter.z;

  // Ground flush at Y = 0.0m
  if (groundFlush) {
    object.position.y -= scaledBox.min.y;
  }

  // Enable shadows and cartoon material flags
  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => {
            if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 0.38;
          });
        } else if ("roughness" in mesh.material) {
          (mesh.material as THREE.MeshStandardMaterial).roughness = 0.38;
        }
      }
    }
  });

  return wrapper;
}

/**
 * Standard stylized cartoon material helper.
 */
function cartoonMat(
  color: string | number,
  roughness = 0.38,
  metalness = 0.05,
  emissive?: string | number,
  emissiveIntensity = 0.0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
}

// =========================================================================
// Procedural Composite 3D Asset Generators (High-Demand Novel Props)
// =========================================================================

/**
 * 1. Flying Saucer / Futuristic UFO
 */
export function buildFlyingSaucer3D(): THREE.Group {
  const saucer = new THREE.Group();
  saucer.name = "prop_flying_saucer";

  // Saucer Hull (Curved metallic saucer disc)
  const hullUpper = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 0.32, 24),
    cartoonMat("#94A3B8", 0.22, 0.8)
  );
  hullUpper.position.y = 0.16;
  saucer.add(hullUpper);

  const hullLower = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 0.22, 24),
    cartoonMat("#64748B", 0.25, 0.75)
  );
  hullLower.rotation.x = Math.PI;
  hullLower.position.y = -0.11;
  saucer.add(hullLower);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.06, 12, 24),
    cartoonMat("#0EA5E9", 0.15, 0.9, "#38BDF8", 1.2)
  );
  rim.rotation.x = Math.PI / 2;
  saucer.add(rim);

  // Cockpit Glass Dome
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#38BDF8"),
    transparent: true,
    opacity: 0.65,
    roughness: 0.1,
    transmission: 0.8,
    thickness: 0.2,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat
  );
  dome.position.y = 0.28;
  saucer.add(dome);

  // Interior Cockpit Dash
  const dash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.35, 0.12, 12),
    cartoonMat("#1E293B", 0.4, 0.5, "#10B981", 0.8)
  );
  dash.position.y = 0.32;
  saucer.add(dash);

  // Perimeter Thruster Lights
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      cartoonMat("#F59E0B", 0.1, 0.0, "#FBBF24", 2.2)
    );
    light.position.set(Math.cos(angle) * 1.15, 0.02, Math.sin(angle) * 1.15);
    saucer.add(light);
  }

  // Bottom Anti-Gravity Thruster
  const thruster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.55, 0.14, 16),
    cartoonMat("#0284C7", 0.2, 0.8, "#00E5FF", 2.8)
  );
  thruster.position.y = -0.22;
  saucer.add(thruster);

  // Floating hover elevation
  saucer.position.y = 1.65;
  return normalizeStageAsset3D(saucer, { targetHeight: 1.4, groundFlush: false });
}

/**
 * 2. Magic Portal / Mystic Vortex
 */
export function buildMagicPortal3D(): THREE.Group {
  const portal = new THREE.Group();
  portal.name = "prop_magic_portal";

  // Outer Ancient Carved Stone Arch
  const stoneMat = cartoonMat("#475569", 0.7, 0.05);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.18, 16, 32),
    stoneMat
  );
  ring.position.y = 1.25;
  portal.add(ring);

  // Stone Pedestal Supports
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.45), stoneMat);
  baseLeft.position.set(-1.05, 0.3, 0);
  portal.add(baseLeft);

  const baseRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.45), stoneMat);
  baseRight.position.set(1.05, 0.3, 0);
  portal.add(baseRight);

  // 4 Mystic Rune Crystals around perimeter
  const runeMat = cartoonMat("#A855F7", 0.1, 0.2, "#C084FC", 2.5);
  [
    [-1.15, 1.25],
    [1.15, 1.25],
    [0, 2.4],
    [0, 0.1],
  ].forEach(([x, y]) => {
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), runeMat);
    rune.position.set(x, y, 0.1);
    portal.add(rune);
  });

  // Swirling Vortex Energy Core (Double-sided glowing disc)
  const vortexMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#6366F1"),
    emissive: new THREE.Color("#8B5CF6"),
    emissiveIntensity: 2.0,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    roughness: 0.1,
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(0.98, 32), vortexMat);
  vortex.position.set(0, 1.25, 0);
  portal.add(vortex);

  return normalizeStageAsset3D(portal, { targetHeight: 2.2, groundFlush: true });
}

/**
 * 3. Dinosaur Skeleton / Prehistoric Fossil
 */
export function buildDinosaurSkeleton3D(): THREE.Group {
  const fossil = new THREE.Group();
  fossil.name = "prop_dinosaur_skeleton";

  const boneMat = cartoonMat("#E2E8F0", 0.55, 0.05);

  // Prehistoric Sand/Dirt Mound
  const groundMound = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.6, 0.25, 16),
    cartoonMat("#D97706", 0.85, 0.0)
  );
  groundMound.position.y = 0.12;
  fossil.add(groundMound);

  // Dinosaur Skull
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0.65, 0.65, 0.15);
  skullGroup.rotation.set(-0.15, 0.3, 0.2);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.35, 0.4), boneMat);
  skullGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.32), boneMat);
  snout.position.set(0.45, -0.05, 0);
  skullGroup.add(snout);

  // Eye Sockets
  const socketMat = cartoonMat("#0F172A", 0.8, 0.0);
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), socketMat);
  leftEye.position.set(0.25, 0.08, 0.17);
  skullGroup.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), socketMat);
  rightEye.position.set(0.25, 0.08, -0.17);
  skullGroup.add(rightEye);

  // Lower Jaw with Teeth
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.3), boneMat);
  jaw.position.set(0.35, -0.22, 0);
  jaw.rotation.z = -0.18;
  skullGroup.add(jaw);

  fossil.add(skullGroup);

  // Curved Rib Cage Arches
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.45 - i * 0.04, 0.05, 8, 16, Math.PI * 0.95),
      boneMat
    );
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = Math.PI * 0.05;
    rib.position.set(0.1 - i * 0.35, 0.55 - i * 0.04, 0);
    fossil.add(rib);
  }

  // Spine Column
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.04, 1.6, 10),
    boneMat
  );
  spine.rotation.z = Math.PI / 2 + 0.12;
  spine.position.set(-0.45, 0.65, 0);
  fossil.add(spine);

  return normalizeStageAsset3D(fossil, { targetHeight: 1.3, groundFlush: true });
}

/**
 * 4. Cozy Campfire / Fire Pit
 */
export function buildCampfire3D(): THREE.Group {
  const camp = new THREE.Group();
  camp.name = "prop_campfire";

  // Stone Fire Pit Ring (8 rounded stones)
  const stoneMat = cartoonMat("#64748B", 0.8, 0.0);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14 + (i % 2) * 0.03, 0),
      stoneMat
    );
    stone.position.set(Math.cos(angle) * 0.65, 0.1, Math.sin(angle) * 0.65);
    stone.scale.set(1.2, 0.8, 1.0);
    camp.add(stone);
  }

  // Crossed Firewood Logs
  const woodMat = cartoonMat("#5C2B14", 0.85, 0.0);
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10),
      woodMat
    );
    log.rotation.set(0.35 * Math.sin(i * 1.5), (i / 4) * Math.PI * 2, 0.35 * Math.cos(i * 1.5));
    log.position.set(0, 0.22, 0);
    camp.add(log);
  }

  // Emissive Glowing Charcoal Bed
  const coal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.45, 0.12, 12),
    cartoonMat("#EA580C", 0.4, 0.1, "#FF5722", 2.0)
  );
  coal.position.set(0, 0.12, 0);
  camp.add(coal);

  // Stylized Cartoon Flame Cones
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.65, 12),
    cartoonMat("#F97316", 0.2, 0.0, "#FF6D00", 2.2)
  );
  outerFlame.position.set(0, 0.48, 0);
  camp.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.48, 10),
    cartoonMat("#FDE047", 0.1, 0.0, "#FFEA00", 3.0)
  );
  innerFlame.position.set(0, 0.46, 0);
  camp.add(innerFlame);

  return normalizeStageAsset3D(camp, { targetHeight: 0.95, groundFlush: true });
}

/**
 * 5. Treasure Chest / Golden Mystery Box
 */
export function buildTreasureChest3D(): THREE.Group {
  const chest = new THREE.Group();
  chest.name = "prop_treasure_chest";

  const woodMat = cartoonMat("#78350F", 0.65, 0.05);
  const goldMat = cartoonMat("#F59E0B", 0.2, 0.8, "#FBBF24", 0.8);

  // Main Chest Box Base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 0.6), woodMat);
  base.position.y = 0.26;
  chest.add(base);

  // Golden Corner Straps
  const strapLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.62), goldMat);
  strapLeft.position.set(-0.35, 0.26, 0);
  chest.add(strapLeft);

  const strapRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.62), goldMat);
  strapRight.position.set(0.35, 0.26, 0);
  chest.add(strapRight);

  // Open Curved Lid
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.92, 16, 1, false, 0, Math.PI),
    woodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.rotation.x = -Math.PI / 3;
  lid.position.set(0, 0.54, -0.22);
  chest.add(lid);

  // Glowing Coins & Gems Inside
  const coinMat = cartoonMat("#FACC15", 0.15, 0.9, "#FDE047", 1.5);
  const coinPile = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    coinMat
  );
  coinPile.scale.set(1.1, 0.45, 0.7);
  coinPile.position.set(0, 0.48, 0.02);
  chest.add(coinPile);

  // Glowing Jewels (Ruby & Emerald)
  const ruby = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    cartoonMat("#E11D48", 0.1, 0.2, "#F43F5E", 2.0)
  );
  ruby.position.set(-0.15, 0.6, 0.05);
  chest.add(ruby);

  const emerald = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    cartoonMat("#10B981", 0.1, 0.2, "#34D399", 2.0)
  );
  emerald.position.set(0.18, 0.58, 0.08);
  chest.add(emerald);

  return normalizeStageAsset3D(chest, { targetHeight: 1.1, groundFlush: true });
}

/**
 * 6. Alien Flora / Bioluminescent Spore Plant
 */
export function buildAlienFlora3D(): THREE.Group {
  const plant = new THREE.Group();
  plant.name = "prop_alien_flora";

  const stemMat = cartoonMat("#065F46", 0.4, 0.1);
  const glowMat1 = cartoonMat("#06B6D4", 0.15, 0.1, "#22D3EE", 2.5);
  const glowMat2 = cartoonMat("#D946EF", 0.15, 0.1, "#F0ABFC", 2.2);

  // Twisted Tendril Stems
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.08, 1.2 + i * 0.2, 10),
      stemMat
    );
    stem.rotation.set(0.15 * Math.sin(angle), angle, 0.25 * Math.cos(angle));
    stem.position.set(Math.cos(angle) * 0.18, 0.6, Math.sin(angle) * 0.18);
    plant.add(stem);

    // Bioluminescent Bulb Pod
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + i * 0.04, 12, 12),
      i % 2 === 0 ? glowMat1 : glowMat2
    );
    bulb.position.set(
      Math.cos(angle) * 0.38,
      1.15 + i * 0.2,
      Math.sin(angle) * 0.38
    );
    plant.add(bulb);
  }

  // Base Exotic Spore Mound
  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.75, 0.18, 14),
    cartoonMat("#1E293B", 0.7, 0.0, "#047857", 0.6)
  );
  mound.position.y = 0.09;
  plant.add(mound);

  return normalizeStageAsset3D(plant, { targetHeight: 1.6, groundFlush: true });
}

/**
 * 7. Ancient Heroic Stone Statue / Monument
 */
export function buildAncientStatue3D(): THREE.Group {
  const statue = new THREE.Group();
  statue.name = "prop_ancient_statue";

  const stoneMat = cartoonMat("#64748B", 0.7, 0.05);

  // Stepped Plinth Base
  const baseStep1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.2), stoneMat);
  baseStep1.position.y = 0.11;
  statue.add(baseStep1);

  const baseStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.26, 0.9), stoneMat);
  baseStep2.position.y = 0.35;
  statue.add(baseStep2);

  // Column Pedestal
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.85, 12),
    stoneMat
  );
  column.position.y = 0.9;
  statue.add(column);

  // Stylized Heroic Animal/Warrior Bust
  const bustTorso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.35), stoneMat);
  bustTorso.position.y = 1.55;
  statue.add(bustTorso);

  const bustHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), stoneMat);
  bustHead.position.y = 1.95;
  statue.add(bustHead);

  return normalizeStageAsset3D(statue, { targetHeight: 2.1, groundFlush: true });
}

/**
 * 8. Broken Wooden Bridge Fragment
 */
export function buildBrokenBridgeProp3D(): THREE.Group {
  const bridge = new THREE.Group();
  bridge.name = "prop_broken_bridge";

  const woodMat = cartoonMat("#5C2B14", 0.75, 0.0);
  const ropeMat = cartoonMat("#D97706", 0.8, 0.0);

  // Bridge Support Posts
  const postLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 10), woodMat);
  postLeft.position.set(-0.85, 0.7, 0);
  bridge.add(postLeft);

  const postRight = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 10), woodMat);
  postRight.position.set(0.85, 0.7, 0);
  bridge.add(postRight);

  // Broken Hanging Planks
  for (let i = 0; i < 5; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 0.22), woodMat);
    plank.position.set(-0.5 + i * 0.26, 0.5 - (i > 2 ? (i - 2) * 0.15 : 0), 0);
    plank.rotation.z = i > 2 ? -0.35 : 0.05;
    bridge.add(plank);
  }

  // Broken Hanging Rope
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 16, Math.PI * 0.7), ropeMat);
  rope.position.set(0.3, 0.75, 0);
  bridge.add(rope);

  return normalizeStageAsset3D(bridge, { targetHeight: 1.4, groundFlush: true });
}

/**
 * 9. Generic Novel Composite Fallback (Handles any unforeseen novel keyword)
 */
export function buildGenericNovelComposite3D(keyword: string): THREE.Group {
  const group = new THREE.Group();
  group.name = `prop_generic_${keyword}`;

  // Deterministic color palette derived from string hash
  let hash = 0;
  for (let i = 0; i < keyword.length; i++) {
    hash = keyword.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash % 360);
  const primaryColor = `hsl(${hue}, 70%, 55%)`;
  const accentColor = `hsl(${(hue + 45) % 360}, 85%, 65%)`;

  // Sculpted Pedestal Base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.75, 0.25, 14),
    cartoonMat("#334155", 0.6, 0.1)
  );
  base.position.y = 0.125;
  group.add(base);

  // Stylized Core Shape
  const core = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55, 0),
    cartoonMat(primaryColor, 0.35, 0.15, accentColor, 0.6)
  );
  core.position.y = 0.75;
  group.add(core);

  // Floating Accent Ring / Crest
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.05, 10, 20),
    cartoonMat(accentColor, 0.2, 0.4, accentColor, 1.8)
  );
  ring.rotation.x = Math.PI / 4;
  ring.position.y = 0.85;
  group.add(ring);

  return normalizeStageAsset3D(group, { targetHeight: 1.4, groundFlush: true });
}

/**
 * 8. Legendary Golden Sword with Jeweled Pommel & Crossguard
 */
export function buildGoldenSword3D(): THREE.Group {
  const sword = new THREE.Group();
  sword.name = "prop_golden_sword";

  // Blade (Tapered double-edged golden blade)
  const bladeGeo = new THREE.BoxGeometry(0.12, 1.1, 0.03);
  const blade = new THREE.Mesh(bladeGeo, cartoonMat("#FBBF24", 0.22, 0.85));
  blade.position.y = 0.65;
  sword.add(blade);

  // Crossguard
  const guardGeo = new THREE.BoxGeometry(0.42, 0.08, 0.08);
  const guard = new THREE.Mesh(guardGeo, cartoonMat("#D97706", 0.3, 0.8));
  guard.position.y = 0.12;
  sword.add(guard);

  // Grip
  const gripGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12);
  const grip = new THREE.Mesh(gripGeo, cartoonMat("#78350F", 0.7, 0.1));
  grip.position.y = -0.02;
  sword.add(grip);

  // Pommel with ruby gem
  const pommelGeo = new THREE.SphereGeometry(0.065, 12, 12);
  const pommel = new THREE.Mesh(pommelGeo, cartoonMat("#EF4444", 0.15, 0.5, "#EF4444", 0.8));
  pommel.position.y = -0.15;
  sword.add(pommel);

  return normalizeStageAsset3D(sword, { targetHeight: 1.2, groundFlush: true });
}

/**
 * 9. Ancient Mystic Magic Staff with Floating Glowing Orb
 */
export function buildMagicStaff3D(): THREE.Group {
  const staff = new THREE.Group();
  staff.name = "prop_magic_staff";

  // Wooden Shaft
  const shaftGeo = new THREE.CylinderGeometry(0.04, 0.05, 1.4, 12);
  const shaft = new THREE.Mesh(shaftGeo, cartoonMat("#78350F", 0.65, 0.05));
  shaft.position.y = 0.7;
  staff.add(shaft);

  // Staff Head (Twisted wooden prongs)
  const headGeo = new THREE.TorusGeometry(0.16, 0.04, 10, 16);
  const head = new THREE.Mesh(headGeo, cartoonMat("#B45309", 0.5, 0.1));
  head.position.y = 1.45;
  staff.add(head);

  // Floating Mystic Orb
  const orbGeo = new THREE.SphereGeometry(0.12, 16, 16);
  const orb = new THREE.Mesh(orbGeo, cartoonMat("#38BDF8", 0.1, 0.2, "#38BDF8", 1.8));
  orb.position.y = 1.45;
  staff.add(orb);

  return normalizeStageAsset3D(staff, { targetHeight: 1.5, groundFlush: true });
}

/**
 * 10. Futuristic Sci-Fi Hoverboard / Anti-Gravity Glider
 */
export function buildHoverboard3D(): THREE.Group {
  const board = new THREE.Group();
  board.name = "prop_hoverboard";

  // Deck
  const deckGeo = new THREE.BoxGeometry(0.48, 0.06, 1.25);
  const deck = new THREE.Mesh(deckGeo, cartoonMat("#0F172A", 0.25, 0.7));
  deck.position.y = 0.12;
  board.add(deck);

  // Neon Anti-Grav Rings underneath
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.035, 8, 16),
    cartoonMat("#06B6D4", 0.1, 0.1, "#06B6D4", 2.2)
  );
  ring1.rotation.x = Math.PI / 2;
  ring1.position.set(0, 0.05, 0.35);
  board.add(ring1);

  const ring2 = ring1.clone();
  ring2.position.set(0, 0.05, -0.35);
  board.add(ring2);

  return normalizeStageAsset3D(board, { targetHeight: 0.35, groundFlush: true });
}

// =========================================================================
// Asynchronous Free CC0 GLTF Loader & Memory Cache
// =========================================================================

const gltfAssetCache = new Map<string, THREE.Group>();
const customModelSceneCache = new Map<string, THREE.Group>();
let sharedGltfLoader: GLTFLoader | null = null;

export function getCustomModelCache(): Map<string, THREE.Group> {
  return customModelSceneCache;
}

export function cacheCustomModel(idOrKey: string, group: THREE.Group): void {
  customModelSceneCache.set(idOrKey, group);
}

export function getCachedCustomModel(idOrKey: string): THREE.Group | undefined {
  return customModelSceneCache.get(idOrKey);
}

export async function parseCustomGLBModel(data: ArrayBuffer | string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    const loader = getSharedLoader();
    const handleGltf = (gltf: any) => {
      const normalized = normalizeStageAsset3D(gltf.scene, { targetHeight: 1.5, groundFlush: true });
      if (gltf.animations && gltf.animations.length > 0) {
        (normalized as any).animations = gltf.animations;
      }
      resolve(normalized);
    };
    if (typeof data === "string") {
      loader.load(
        data,
        handleGltf,
        undefined,
        reject
      );
    } else {
      loader.parse(
        data,
        "",
        handleGltf,
        reject
      );
    }
  });
}

function getSharedLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return sharedGltfLoader;
}

/**
 * Verified Free CC0 Models Registry:
 * Maps clean asset identifiers to free, high-performance public CC0 GLTF/GLB models.
 * (If offline or unreachable, instantly falls back to procedural composite synthesis).
 */
export const VERIFIED_FREE_GLTF_CATALOG: Record<string, string> = {
  // Verified public CC0 model endpoints
  flying_saucer: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb", // Sample fallback
};

/**
 * Resolves any novel 3D prop using either:
 * 1. Instant Procedural Composite 3D Synthesis (Tier 1 - Zero Latency)
 * 2. Asynchronous GLTF loader from verified free repositories (Tier 2 - Cached)
 */
/**
 * 11. Fairytale Pearl Fountain with Tiered Basins, Water Disks & Iridescent Pearl
 */
export function buildPearlFountain3D(): THREE.Group {
  const fountain = new THREE.Group();
  fountain.name = "prop_pearl_fountain";

  // Lower Stone Basin
  const lowerBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.70, 0.28, 20),
    cartoonMat("#E0F2FE", 0.35, 0.15)
  );
  lowerBasin.position.y = 0.14;
  fountain.add(lowerBasin);

  // Lower Water Disk
  const lowerWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 0.05, 20),
    cartoonMat("#38BDF8", 0.15, 0.2, "#0284C7", 0.6)
  );
  lowerWater.position.y = 0.24;
  fountain.add(lowerWater);

  // Central Ornate Pillar
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.32, 0.65, 14),
    cartoonMat("#BAE6FD", 0.3, 0.2)
  );
  pillar.position.y = 0.55;
  fountain.add(pillar);

  // Upper Basin
  const upperBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.35, 0.22, 18),
    cartoonMat("#E0F2FE", 0.35, 0.15)
  );
  upperBasin.position.y = 0.88;
  fountain.add(upperBasin);

  // Giant Luminescent Pearl (Levitating / Glowing inside upper basin)
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 20),
    cartoonMat("#F8FAFC", 0.08, 0.4, "#A5F3FC", 1.6)
  );
  pearl.position.y = 1.12;
  fountain.add(pearl);

  // 4 Curved Water Spouts
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const spout = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.03, 8, 12, Math.PI * 0.75),
      cartoonMat("#7DD3FC", 0.1, 0.3, "#38BDF8", 0.8)
    );
    spout.rotation.z = Math.PI * 0.2;
    spout.rotation.y = ang;
    spout.position.set(Math.cos(ang) * 0.25, 0.96, Math.sin(ang) * 0.25);
    fountain.add(spout);
  }

  return normalizeStageAsset3D(fountain, { targetHeight: 1.5, groundFlush: true });
}

/**
 * 12. Ancient Weathered Fairytale Stone Tower with Crenellations & Gothic Arches
 */
export function buildAncientTower3D(): THREE.Group {
  const tower = new THREE.Group();
  tower.name = "prop_ancient_tower";

  // Base Foundation
  const foundation = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.95, 0.3, 16),
    cartoonMat("#334155", 0.7, 0.1)
  );
  foundation.position.y = 0.15;
  tower.add(foundation);

  // Main Stone Cylinder
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.82, 1.8, 16),
    cartoonMat("#475569", 0.65, 0.08)
  );
  body.position.y = 1.15;
  tower.add(body);

  // Upper Overhanging Battlement Rim
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.80, 0.66, 0.25, 16),
    cartoonMat("#334155", 0.7, 0.1)
  );
  rim.position.y = 2.12;
  tower.add(rim);

  // 6 Crenellation Blocks
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    const cren = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.14),
      cartoonMat("#475569", 0.7, 0.1)
    );
    cren.position.set(Math.cos(ang) * 0.72, 2.32, Math.sin(ang) * 0.72);
    cren.rotation.y = -ang;
    tower.add(cren);
  }

  // Glowing Amber Arch Window
  const windowGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.28, 10),
    cartoonMat("#F59E0B", 0.15, 0.1, "#F59E0B", 1.8)
  );
  windowGlow.position.set(0, 1.45, 0.70);
  tower.add(windowGlow);

  return normalizeStageAsset3D(tower, { targetHeight: 2.4, groundFlush: true });
}

/**
 * 13. Ornate Crystal Pedestal with Carved Steps & Floating Power Crystal
 */
export function buildCrystalPedestal3D(): THREE.Group {
  const pedestal = new THREE.Group();
  pedestal.name = "prop_crystal_pedestal";

  // Tier 1 Base Steps
  const step1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.80, 0.90, 0.18, 8),
    cartoonMat("#1E293B", 0.6, 0.2)
  );
  step1.position.y = 0.09;
  pedestal.add(step1);

  // Tier 2 Base Steps
  const step2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.60, 0.72, 0.18, 8),
    cartoonMat("#334155", 0.5, 0.25)
  );
  step2.position.y = 0.27;
  pedestal.add(step2);

  // Central Ornate Shaft with Gold Filigree
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 0.75, 8),
    cartoonMat("#D97706", 0.35, 0.75)
  );
  shaft.position.y = 0.72;
  pedestal.add(shaft);

  // Crown Plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.30, 0.15, 8),
    cartoonMat("#F59E0B", 0.3, 0.8)
  );
  plinth.position.y = 1.15;
  pedestal.add(plinth);

  // Floating Levitation Crystal Shard (Octahedron / Bipyramid)
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35, 0),
    cartoonMat("#06B6D4", 0.12, 0.35, "#22D3EE", 2.2)
  );
  crystal.position.y = 1.62;
  crystal.scale.set(0.9, 1.6, 0.9);
  pedestal.add(crystal);

  return normalizeStageAsset3D(pedestal, { targetHeight: 1.8, groundFlush: true });
}

/**
 * 14. Black Ice Cage / Frozen Spire Prison with Translucent Crystalline Prongs
 */
export function buildBlackIceCage3D(): THREE.Group {
  const cage = new THREE.Group();
  cage.name = "prop_black_ice_cage";

  // Cracked Glacial Base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.22, 10),
    cartoonMat("#0F172A", 0.35, 0.4, "#0284C7", 0.3)
  );
  base.position.y = 0.11;
  cage.add(base);

  // 8 Spiked Black Ice Crystals curving inward to form a cage
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI * 2) / 8;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1.55, 6),
      cartoonMat("#082F49", 0.15, 0.5, "#0284C7", 1.4)
    );
    spike.position.set(Math.cos(ang) * 0.65, 0.85, Math.sin(ang) * 0.65);
    spike.rotation.z = -Math.sin(ang) * 0.22;
    spike.rotation.x = Math.cos(ang) * 0.22;
    cage.add(spike);
  }

  // Trapped Inner Core (Gleaming enchanted relic inside cage)
  const relic = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 0),
    cartoonMat("#C084FC", 0.1, 0.3, "#E879F9", 2.4)
  );
  relic.position.y = 0.85;
  cage.add(relic);

  return normalizeStageAsset3D(cage, { targetHeight: 1.8, groundFlush: true });
}

/**
 * 15. Legendary Perched Stone Dragon Gargoyle / Rock Sculpture
 */
export function buildStoneDragon3D(): THREE.Group {
  const dragon = new THREE.Group();
  dragon.name = "prop_stone_dragon";

  // Rugged Craggy Rock Mound
  const boulder = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.72, 1),
    cartoonMat("#475569", 0.75, 0.05)
  );
  boulder.position.y = 0.45;
  boulder.scale.set(1.2, 0.7, 1.1);
  dragon.add(boulder);

  // Crouching Dragon Torso
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.55, 8, 12),
    cartoonMat("#334155", 0.68, 0.1)
  );
  torso.rotation.x = 0.45;
  torso.position.set(0, 0.95, 0.1);
  dragon.add(torso);

  // Dragon Horned Head
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.48, 6),
    cartoonMat("#334155", 0.65, 0.1)
  );
  head.rotation.x = -0.55;
  head.position.set(0, 1.35, 0.35);
  dragon.add(head);

  // Folded Stone Wings (Left & Right)
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.65, 0.52),
      cartoonMat("#1E293B", 0.7, 0.1)
    );
    wing.position.set(sx * 0.36, 1.15, -0.15);
    wing.rotation.y = sx * 0.42;
    wing.rotation.z = sx * 0.22;
    dragon.add(wing);
  }

  return normalizeStageAsset3D(dragon, { targetHeight: 1.6, groundFlush: true });
}

/**
 * 16. Glowing Moon Crystal Relic with Radiant Celestial Aura
 */
export function buildMoonCrystal3D(): THREE.Group {
  const crystalGroup = new THREE.Group();
  crystalGroup.name = "prop_moon_crystal";

  // Primary Faceted Crystal Pillar
  const mainCrystal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.24, 1.1, 6),
    cartoonMat("#E0F2FE", 0.12, 0.4, "#38BDF8", 2.2)
  );
  mainCrystal.position.y = 0.65;
  crystalGroup.add(mainCrystal);

  // 3 Surrounding Secondary Crystals
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const sub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.16, 0.72, 6),
      cartoonMat("#BAE6FD", 0.15, 0.35, "#0284C7", 1.8)
    );
    sub.position.set(Math.cos(ang) * 0.28, 0.42, Math.sin(ang) * 0.28);
    sub.rotation.z = Math.sin(ang) * 0.28;
    sub.rotation.x = -Math.cos(ang) * 0.28;
    crystalGroup.add(sub);
  }

  // Floating Celestial Ring
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.03, 8, 24),
    cartoonMat("#E0E7FF", 0.1, 0.5, "#818CF8", 2.0)
  );
  halo.rotation.x = Math.PI / 3;
  halo.position.y = 0.85;
  crystalGroup.add(halo);

  return normalizeStageAsset3D(crystalGroup, { targetHeight: 1.4, groundFlush: true });
}

/**
 * 17. Fairytale Giant Mushroom with Vibrant Curved Stalk, Umbrella Cap & Glowing Dots
 */
export function buildGiantMushroom3D(): THREE.Group {
  const shroom = new THREE.Group();
  shroom.name = "prop_giant_mushroom";

  // Organic Ivory Stalk with slight curve and flared base
  const stalkGeo = new THREE.CylinderGeometry(0.24, 0.42, 1.35, 14);
  const stalk = new THREE.Mesh(stalkGeo, cartoonMat("#FEF3C7", 0.45, 0.08));
  stalk.position.y = 0.68;
  stalk.rotation.z = 0.06;
  shroom.add(stalk);

  // Stalk Base Ruffle
  const ruffleGeo = new THREE.TorusGeometry(0.35, 0.08, 8, 16);
  const ruffle = new THREE.Mesh(ruffleGeo, cartoonMat("#FDE68A", 0.5, 0.05));
  ruffle.rotation.x = Math.PI / 2;
  ruffle.position.y = 0.16;
  shroom.add(ruffle);

  // Large Vivid Pink/Purple Umbrella Cap
  const capGeo = new THREE.SphereGeometry(0.85, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const cap = new THREE.Mesh(capGeo, cartoonMat("#EC4899", 0.25, 0.15, "#F43F5E", 0.6));
  cap.position.y = 1.32;
  shroom.add(cap);

  // Underside Gills (Luminous warm cyan/yellow rim)
  const gillsGeo = new THREE.CylinderGeometry(0.78, 0.25, 0.12, 18);
  const gills = new THREE.Mesh(gillsGeo, cartoonMat("#FDE047", 0.3, 0.1, "#FEF08A", 1.2));
  gills.position.y = 1.28;
  shroom.add(gills);

  // 6 Glowing Polka Dots on Mushroom Cap
  const dotCoords = [
    [0.0, 1.82, 0.25],
    [-0.42, 1.62, 0.35],
    [0.45, 1.60, 0.32],
    [-0.32, 1.68, -0.38],
    [0.35, 1.65, -0.35],
    [0.0, 1.88, -0.15],
  ];
  dotCoords.forEach(([dx, dy, dz]) => {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      cartoonMat("#FDF4FF", 0.1, 0.3, "#A855F7", 1.8)
    );
    dot.position.set(dx, dy, dz);
    shroom.add(dot);
  });

  // Secondary Smaller Baby Mushroom Cluster
  const babyStalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 0.65, 10),
    cartoonMat("#FEF3C7", 0.45, 0.08)
  );
  babyStalk.position.set(0.48, 0.32, 0.22);
  babyStalk.rotation.z = -0.22;

  const babyCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    cartoonMat("#8B5CF6", 0.25, 0.15, "#A855F7", 0.8)
  );
  babyCap.position.set(0.56, 0.68, 0.25);
  shroom.add(babyStalk, babyCap);

  return normalizeStageAsset3D(shroom, { targetHeight: 1.8, groundFlush: true });
}

export function resolveNovel3DProp(
  propId: string,
  opts: { visualDesc?: string; scale?: number } = {}
): THREE.Group {
  const cleanId = (propId || "").toLowerCase().trim().replace(/[\s-]+/g, "_");

  // Check in-memory cache first
  if (gltfAssetCache.has(cleanId)) {
    return gltfAssetCache.get(cleanId)!.clone();
  }

  // Tier 1: Dedicated Procedural Composite Synthesis
  let generatedProp: THREE.Group;

  if (
    cleanId.includes("flying_saucer") ||
    cleanId.includes("saucer") ||
    cleanId.includes("ufo") ||
    cleanId.includes("spaceship")
  ) {
    generatedProp = buildFlyingSaucer3D();
  } else if (
    cleanId.includes("magic_portal") ||
    cleanId.includes("portal") ||
    cleanId.includes("vortex") ||
    cleanId.includes("gateway")
  ) {
    generatedProp = buildMagicPortal3D();
  } else if (
    cleanId.includes("dinosaur_skeleton") ||
    cleanId.includes("fossil") ||
    cleanId.includes("dino_bones") ||
    cleanId.includes("bones") ||
    cleanId.includes("skeleton")
  ) {
    generatedProp = buildDinosaurSkeleton3D();
  } else if (
    cleanId.includes("campfire") ||
    cleanId.includes("fire_pit") ||
    cleanId.includes("bonfire") ||
    cleanId.includes("camp_fire")
  ) {
    generatedProp = buildCampfire3D();
  } else if (
    cleanId.includes("treasure_chest") ||
    cleanId.includes("chest") ||
    cleanId.includes("golden_box")
  ) {
    generatedProp = buildTreasureChest3D();
  } else if (
    cleanId.includes("alien_flora") ||
    cleanId.includes("alien_plant") ||
    cleanId.includes("crystal_tree") ||
    cleanId.includes("strange_plant")
  ) {
    generatedProp = buildAlienFlora3D();
  } else if (
    cleanId.includes("ancient_statue") ||
    cleanId.includes("statue") ||
    cleanId.includes("monument")
  ) {
    generatedProp = buildAncientStatue3D();
  } else if (
    cleanId.includes("broken_bridge") ||
    cleanId.includes("bridge")
  ) {
    generatedProp = buildBrokenBridgeProp3D();
  } else if (
    cleanId.includes("sword") ||
    cleanId.includes("blade") ||
    cleanId.includes("weapon")
  ) {
    generatedProp = buildGoldenSword3D();
  } else if (
    cleanId.includes("staff") ||
    cleanId.includes("wand") ||
    cleanId.includes("scepter")
  ) {
    generatedProp = buildMagicStaff3D();
  } else if (
    cleanId.includes("pearl_fountain") ||
    cleanId.includes("fountain") ||
    cleanId.includes("water_fountain") ||
    cleanId.includes("coral_fountain")
  ) {
    generatedProp = buildPearlFountain3D();
  } else if (
    cleanId.includes("ancient_tower") ||
    cleanId.includes("stone_tower") ||
    cleanId.includes("rapunzel") ||
    cleanId.includes("tower") ||
    cleanId.includes("spire")
  ) {
    generatedProp = buildAncientTower3D();
  } else if (
    cleanId.includes("crystal_pedestal") ||
    cleanId.includes("pedestal") ||
    cleanId.includes("altar") ||
    cleanId.includes("shrine")
  ) {
    generatedProp = buildCrystalPedestal3D();
  } else if (
    cleanId.includes("black_ice_cage") ||
    cleanId.includes("ice_cage") ||
    cleanId.includes("ice_prison") ||
    cleanId.includes("cage") ||
    cleanId.includes("prison")
  ) {
    generatedProp = buildBlackIceCage3D();
  } else if (
    cleanId.includes("stone_dragon") ||
    cleanId.includes("dragon_statue") ||
    cleanId.includes("gargoyle") ||
    cleanId.includes("dragon_sculpture")
  ) {
    generatedProp = buildStoneDragon3D();
  } else if (
    cleanId.includes("moon_crystal") ||
    cleanId.includes("crystal") ||
    cleanId.includes("gem")
  ) {
    generatedProp = buildMoonCrystal3D();
  } else if (
    cleanId.includes("giant_mushroom") ||
    cleanId.includes("mushroom") ||
    cleanId.includes("shroom") ||
    cleanId.includes("fungus")
  ) {
    generatedProp = buildGiantMushroom3D();
  } else if (
    cleanId.includes("hoverboard") ||
    cleanId.includes("skateboard") ||
    cleanId.includes("glider") ||
    cleanId.includes("flying_carpet") ||
    cleanId.includes("carpet")
  ) {
    generatedProp = buildHoverboard3D();
  } else {
    // Novel unforeseen keyword synthesis
    generatedProp = buildGenericNovelComposite3D(cleanId || "novel_object");
  }

  // Store in cache for instantaneous subsequent reuse
  gltfAssetCache.set(cleanId, generatedProp.clone());

  // Trigger non-blocking asynchronous fetch if a remote verified GLTF exists
  const remoteUrl = VERIFIED_FREE_GLTF_CATALOG[cleanId];
  if (remoteUrl && typeof window !== "undefined") {
    const loader = getSharedLoader();
    loader.load(
      remoteUrl,
      (gltf) => {
        const normalized = normalizeStageAsset3D(gltf.scene, {
          targetHeight: 1.5,
          groundFlush: true,
        });
        gltfAssetCache.set(cleanId, normalized);
      },
      undefined,
      (err) => {
        console.warn(`[3D Asset Resolver] Falling back to procedural 3D model for ${cleanId}:`, err);
      }
    );
  }

  return generatedProp;
}

/**
 * Asynchronously resolves a novel 3D prop using CC0 models or procedural fallback.
 */
export async function resolveCC0PropAsset(assetId: string): Promise<THREE.Group> {
  const cleanId = (assetId || "").toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (gltfAssetCache.has(cleanId)) {
    return gltfAssetCache.get(cleanId)!.clone();
  }
  const remoteUrl = VERIFIED_FREE_GLTF_CATALOG[cleanId];
  if (remoteUrl && typeof window !== "undefined") {
    try {
      const gltfGroup = await parseCustomGLBModel(remoteUrl);
      gltfAssetCache.set(cleanId, gltfGroup);
      return gltfGroup.clone();
    } catch (e) {
      console.warn(`[CC0 Prop Resolver] Remote fetch fallback to procedural for ${assetId}`);
    }
  }
  return resolveNovel3DProp(cleanId);
}
