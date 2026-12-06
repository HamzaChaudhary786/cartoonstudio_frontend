import { Character, Scene } from "@/types/studio";

export interface ResolvedSceneCast {
  primaryChar: Character | null;
  companionChar: Character | null;
  hasCompanion: boolean;
}

/**
 * Helper to determine whether a token or name is a structural screenplay token
 */
export function isStructuralToken(token: string | null | undefined): boolean {
  if (!token) return true;
  const clean = token.toLowerCase().trim();
  if (!clean) return true;
  const structuralPrefixes = [
    "scene", "act", "shot", "part", "chapter", "episode", "visual", "audio",
    "camera", "sfx", "sound", "lighting", "director", "narrator", "storyteller",
    "voiceover", "char_narrator", "the end", "char_auto_scene"
  ];
  return structuralPrefixes.some((p) => clean === p || clean.startsWith(`${p} `) || clean.startsWith(`${p}:`) || clean.startsWith(`${p}_`) || clean.startsWith(p));
}

export function isNarratorProxyCharacter(
  char: Pick<Character, "id" | "name"> | null | undefined,
  allowExplicitProfessorHoot: boolean = false
): boolean {
  if (!char) return false;
  const idLow = (char.id || "").toLowerCase().trim();
  const nameLow = (char.name || "").toLowerCase().trim();
  if (allowExplicitProfessorHoot && (nameLow.includes("professor hoot") || idLow === "char_narrator_owl")) {
    return false;
  }
  if (idLow === "char_narrator_owl" || idLow.startsWith("char_narrator")) return true;
  if (isStructuralToken(idLow) || isStructuralToken(nameLow)) return true;
  return /\b(narrator|storyteller|voiceover)\b/i.test(nameLow);
}

/**
 * Resolves which 3D characters should actually appear on stage for a specific scene.
 * Prioritizes scene-level explicit casting (character_id, companion_character_id),
 * then intelligent dialogue-speaker matching from the scene's lines,
 * and finally defaults to the story's main hero / co-star.
 */
export function resolveSceneCharacters(
  scene: Scene | undefined,
  defaultHero: Character | null,
  defaultCompanion: Character | null,
  allCharacters: Character[] = []
): ResolvedSceneCast {
  if (!scene) {
    return {
      primaryChar: defaultHero,
      companionChar: defaultCompanion,
      hasCompanion: Boolean(defaultCompanion),
    };
  }

  const explicitProfessorHoot = /\bprofessor\s+hoot\b/i.test(
    `${scene.visual_prompt || ""} ${scene.visual_cue || ""} ${(scene.dialogue_lines || []).map((d) => `${d.speaker_name || ""} ${d.speaker_id || ""}`).join(" ")}`
  );

  // 1. Resolve Primary Character (Actor 1)
  let primaryChar: Character | null = null;
  if (scene.character_id && !isStructuralToken(scene.character_id)) {
    const foundPrimary = allCharacters.find((c) => c.id === scene.character_id) || null;
    if (foundPrimary && !isNarratorProxyCharacter(foundPrimary, explicitProfessorHoot)) {
      primaryChar = foundPrimary;
    }
  }
  if (
    !primaryChar &&
    defaultHero &&
    !isStructuralToken(defaultHero.id) &&
    !isNarratorProxyCharacter(defaultHero, explicitProfessorHoot)
  ) {
    primaryChar = defaultHero;
  }

  // 2. Determine if the scene is strictly solo
  const hasMultipleDialogueSpeakers = Boolean(
    scene.dialogue_lines &&
    scene.dialogue_lines.some((d) => {
      const spk = (d.speaker_name || d.speaker || "").toLowerCase().trim();
      return (
        spk &&
        !isStructuralToken(spk) &&
        spk !== "narrator" &&
        spk !== "storyteller" &&
        spk !== "hero" &&
        (!primaryChar || (!primaryChar.name.toLowerCase().includes(spk) && !spk.includes(primaryChar.name.toLowerCase().split(" ")[0])))
      );
    })
  );

  const isSoloScene =
    scene.interaction === "solo" ||
    scene.companion_character_id === "none" ||
    (!scene.companion_character_id &&
      scene.active_characters &&
      scene.active_characters.length === 1 &&
      !hasMultipleDialogueSpeakers);

  if (isSoloScene) {
    return {
      primaryChar,
      companionChar: null,
      hasCompanion: false,
    };
  }

  // 3. Resolve Companion / Co-Star (Actor 2)
  let companionChar: Character | null = null;
  if (
    scene.companion_character_id &&
    scene.companion_character_id !== "none" &&
    !isStructuralToken(scene.companion_character_id)
  ) {
    const foundComp = allCharacters.find((c) => c.id === scene.companion_character_id) || null;
    if (foundComp && !isNarratorProxyCharacter(foundComp, explicitProfessorHoot)) {
      companionChar = foundComp;
    }
  }

  // Check scene active_characters or stage_placements for co-star if not pinned
  if (!companionChar && scene.active_characters && scene.active_characters.length > 1) {
    const compId = scene.active_characters.find((id) => id !== primaryChar?.id && !isStructuralToken(id));
    if (compId) {
      const foundComp = allCharacters.find((c) => c.id === compId) || null;
      if (foundComp && !isNarratorProxyCharacter(foundComp, explicitProfessorHoot)) {
        companionChar = foundComp;
      }
    }
  }
  if (!companionChar && scene.stage_placements && scene.stage_placements.length > 1) {
    const compP = scene.stage_placements.find((p) => p.character_id !== primaryChar?.id && !isStructuralToken(p.character_id));
    if (compP) {
      const foundComp = allCharacters.find((c) => c.id === compP.character_id) || null;
      if (foundComp && !isNarratorProxyCharacter(foundComp, explicitProfessorHoot)) {
        companionChar = foundComp;
      }
    }
  }

  // If not explicitly pinned on this scene, auto-detect from dialogue speakers in this scene!
  if (!companionChar && scene.dialogue_lines && scene.dialogue_lines.length > 0) {
    const primaryName = (primaryChar?.name || "").toLowerCase().trim();
    for (const line of scene.dialogue_lines) {
      const spk = (line.speaker_name || "").trim().toLowerCase();
      if (
        !spk ||
        isStructuralToken(spk) ||
        spk === "narrator" ||
        spk === "storyteller" ||
        spk === "voiceover" ||
        spk === "all characters" ||
        spk === primaryName ||
        primaryName.includes(spk) ||
        spk.includes(primaryName)
      ) {
        continue;
      }

      // Look for a library or cast character matching this dialogue speaker name
      const matched = allCharacters.find((c) => {
        if (isStructuralToken(c.id) || isStructuralToken(c.name)) return false;
        const cName = c.name.toLowerCase().trim();
        const firstW = cName.split(" ")[0];
        return cName.includes(spk) || spk.includes(firstW) || (c.archetype && c.archetype.toLowerCase().includes(spk));
      });

      if (matched) {
        companionChar = matched;
        break;
      }
    }
  }

  // Fallback to story's default companion ONLY if scene does not explicitly specify a solo roster
  if (
    !companionChar &&
    defaultCompanion &&
    !isStructuralToken(defaultCompanion.id) &&
    scene.interaction !== "solo" &&
    (!scene.active_characters || scene.active_characters.length > 1)
  ) {
    companionChar = defaultCompanion;
  }

  const hasCompanion = Boolean(
    companionChar &&
    scene.interaction !== "solo" &&
    scene.companion_character_id !== "none" &&
    (!scene.active_characters || scene.active_characters.length > 1 || (companionChar.id && scene.active_characters.includes(companionChar.id)))
  );

  return {
    primaryChar,
    companionChar: hasCompanion ? companionChar : null,
    hasCompanion,
  };
}

// -------------------------------------------------------------
// Module 26: Advanced Scene Composition & Spatial Staging
// -------------------------------------------------------------

export interface CrowdMemberPlacement {
  position: [number, number, number];
  rotationY: number;
  idlePhaseOffset: number;
  scaleModifier: number;
}

/**
 * Calculates non-overlapping 3D positions for characters using bounding cylinder repulsion.
 */
export function calculateSpatialBlocking(
  characterPositions: [number, number, number][],
  minClearanceDistance: number = 0.65
): [number, number, number][] {
  const result = characterPositions.map((pos) => [...pos] as [number, number, number]);
  const N = result.length;
  if (N < 2) return result;

  // Multi-pass repulsion relaxation
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = result[j][0] - result[i][0];
        const dz = result[j][2] - result[i][2];
        const dist = Math.hypot(dx, dz);

        if (dist < minClearanceDistance) {
          const overlap = (minClearanceDistance - Math.max(0.001, dist)) * 0.5;
          const nx = (dx / Math.max(0.001, dist)) * overlap;
          const nz = (dz / Math.max(0.001, dist)) * overlap;

          result[i][0] -= nx;
          result[i][2] -= nz;
          result[j][0] += nx;
          result[j][2] += nz;
        }
      }
    }
  }

  return result;
}

/**
 * Generates natural group and crowd arrangements (semi-circle, audience cluster, procession line).
 */
export function arrangeCrowdGroup(
  count: number,
  formation: "semi_circle" | "audience_cluster" | "procession_line" = "semi_circle",
  radius: number = 2.4
): CrowdMemberPlacement[] {
  const placements: CrowdMemberPlacement[] = [];

  for (let i = 0; i < count; i++) {
    let x = 0;
    let z = 0;
    let rotY = 0;

    if (formation === "semi_circle") {
      const angle = (Math.PI * (i + 0.5)) / Math.max(1, count);
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * (radius * 0.6) - radius * 0.3;
      rotY = Math.atan2(-x, -z);
    } else if (formation === "procession_line") {
      x = (i - count * 0.5) * 0.75;
      z = (i % 2 === 0 ? 0.15 : -0.15);
      rotY = 0;
    } else {
      // audience_cluster: 2D grid with randomized jitter
      const row = Math.floor(i / 3);
      const col = i % 3;
      x = (col - 1) * 0.85 + (Math.sin(i * 1.5) * 0.1);
      z = -1.2 - row * 0.75 + (Math.cos(i * 1.8) * 0.08);
      rotY = Math.atan2(-x, -z);
    }

    placements.push({
      position: [x, 0, z],
      rotationY: rotY,
      idlePhaseOffset: (i * 0.73) % (Math.PI * 2),
      scaleModifier: 0.95 + (Math.sin(i * 2.3) * 0.08),
    });
  }

  return placements;
}

