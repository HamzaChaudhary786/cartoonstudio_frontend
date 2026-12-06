import { Scene } from "@/types/studio";

export async function preloadAiSceneImages(
  scenes: Scene[],
  resolveUrl: (path?: string) => string
): Promise<Map<string, HTMLImageElement>> {
  const cache = new Map<string, HTMLImageElement>();
  const uniqueUrls = Array.from(
    new Set(
      scenes
        .map((s) => resolveUrl(s.image_url))
        .filter((u): u is string => Boolean(u))
    )
  );

  await Promise.all(
    uniqueUrls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            cache.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );

  return cache;
}

function easeInOutSine(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function drawCoverWithTransform(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  scale: number,
  shiftXFrac: number,
  shiftYFrac: number
) {
  const iw = img.naturalWidth || img.width || width;
  const ih = img.naturalHeight || img.height || height;
  const baseScale = Math.max(width / iw, height / ih) * scale;
  const drawW = iw * baseScale;
  const drawH = ih * baseScale;
  const dx = (width - drawW) / 2 + width * shiftXFrac;
  const dy = (height - drawH) / 2 + height * shiftYFrac;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

export function drawAiCinemaBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  prevImg: HTMLImageElement | undefined,
  width: number,
  height: number,
  cameraMovement: string,
  progress: number,
  timeOfDay: string = "sunset",
  sceneTimeSec: number = 0
) {
  const e = easeInOutSine(progress);
  let scale = 1.04;
  let shiftX = 0;
  let shiftY = 0;

  switch (cameraMovement) {
    case "zoom_in":
      scale = 1.02 + e * 0.13;
      shiftY = -0.015 * e;
      break;
    case "zoom_out":
      scale = 1.15 - e * 0.12;
      break;
    case "pan_left":
      scale = 1.11;
      shiftX = 0.045 - e * 0.09;
      break;
    case "pan_right":
      scale = 1.11;
      shiftX = -0.045 + e * 0.09;
      break;
    case "push_in":
      scale = 1.03 + e * 0.14;
      shiftY = Math.sin(sceneTimeSec * 1.1) * 0.006;
      break;
    default:
      scale = 1.03 + e * 0.05;
      shiftX = Math.sin(sceneTimeSec * 0.45) * 0.01;
      break;
  }

  ctx.save();
  if (img) {
    drawCoverWithTransform(ctx, img, width, height, scale, shiftX, shiftY);
    if (prevImg && prevImg !== img && sceneTimeSec < 0.45) {
      const fadeOut = Math.max(0, 1 - sceneTimeSec / 0.45);
      ctx.globalAlpha = fadeOut;
      drawCoverWithTransform(ctx, prevImg, width, height, 1.08, 0, 0);
      ctx.globalAlpha = 1;
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    if (timeOfDay === "night") {
      grad.addColorStop(0, "#0F172A");
      grad.addColorStop(0.55, "#1E1B4B");
      grad.addColorStop(1, "#090D16");
    } else if (timeOfDay === "sunset") {
      grad.addColorStop(0, "#3B1D5E");
      grad.addColorStop(0.55, "#C2410C");
      grad.addColorStop(1, "#1E1B4B");
    } else {
      grad.addColorStop(0, "#0369A1");
      grad.addColorStop(0.6, "#38BDF8");
      grad.addColorStop(1, "#065F46");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle cinema lens vignette & warm/moonlight rim atmosphere
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    width * 0.25,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(2,6,23,0.38)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function drawMagicAmbientOverlay2D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  weather: string,
  beatTag: string | undefined,
  t: number
) {
  ctx.save();
  // Floating bioluminescent particles / fireflies / rising lanterns accent layer
  if (weather === "lanterns" || beatTag === "lanterns_rising" || beatTag === "holding_hands_finale") {
    for (let i = 0; i < 16; i++) {
      const lx = (((i * 0.173 + Math.sin(t * 0.35 + i) * 0.03) % 1) + 1) % 1 * width;
      const ly = height - ((((t * 0.08 + i * 0.13) % 1.15) + 1.15) % 1.15) * height;
      const r = 6 + (i % 4) * 3;
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, r * 2.8);
      g.addColorStop(0, "rgba(254, 240, 138, 0.92)");
      g.addColorStop(0.45, "rgba(251, 146, 60, 0.55)");
      g.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === "butterflies" || beatTag === "butterfly_burst" || beatTag === "maximus_ride") {
    for (let i = 0; i < 14; i++) {
      const bx = width * (0.12 + 0.76 * (((i * 0.29 + t * 0.06 * (i % 2 === 0 ? 1 : -1)) % 1 + 1) % 1));
      const by = height * (0.2 + 0.55 * Math.abs(Math.sin(t * 0.8 + i * 1.3)));
      const flap = 0.4 + 0.6 * Math.abs(Math.sin(t * 9.0 + i));
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
      g.addColorStop(0, i % 3 === 0 ? "rgba(253, 224, 71, 0.85)" : "rgba(56, 189, 248, 0.90)");
      g.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, 12 * flap, 8, Math.sin(t + i) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const sx = width * (0.08 + ((i * 0.137 + Math.sin(t * 0.25 + i) * 0.02) % 0.85));
      const sy = height * (0.12 + ((i * 0.193 + Math.cos(t * 0.3 + i) * 0.03) % 0.75));
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + i));
      const g = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 10);
      g.addColorStop(0, `rgba(254, 249, 195, ${0.75 * pulse})`);
      g.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (beatTag === "crystal_beam_sky") {
    const beamX = width * 0.5;
    const pulse = 0.65 + 0.35 * Math.sin(t * 7.0);
    const beam = ctx.createLinearGradient(beamX - 80, 0, beamX + 80, 0);
    beam.addColorStop(0, "rgba(56, 189, 248, 0)");
    beam.addColorStop(0.5, `rgba(186, 230, 253, ${0.42 * pulse})`);
    beam.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = beam;
    ctx.fillRect(beamX - 80, 0, 160, height * 0.85);
  }
  ctx.restore();
}

// -------------------------------------------------------------
// Module 25: Cinematic Shot Planner & Storyboard Camera System
// -------------------------------------------------------------

export type CinematicShotType =
  | "extreme_close_up"
  | "close_up"
  | "medium"
  | "wide"
  | "over_the_shoulder"
  | "shot_reverse_shot";

export interface CinematicShotPlan {
  sceneIndex: number;
  shotType: CinematicShotType;
  cameraFov: number;
  cameraDistance: number;
  cameraPosition: [number, number, number];
  lookAtTarget: [number, number, number];
  focusCharacterId?: string;
  framingComposition: string;
}

/**
 * Automatically plans professional cinematic camera coverage based on screenplay dialogue and narrative beats.
 */
export function planScreenplayCinematicShots(scenes: Scene[]): CinematicShotPlan[] {
  const plans: CinematicShotPlan[] = [];

  for (let idx = 0; idx < scenes.length; idx++) {
    const s = scenes[idx];
    const hasDialogue = Boolean(s.dialogue_lines && s.dialogue_lines.length > 0);
    const isFirstScene = idx === 0;
    const isNewEnvironment = idx > 0 && scenes[idx - 1].environment !== s.environment;

    let shotType: CinematicShotType = "medium";
    let fov = 45;
    let dist = 2.4;
    let camPos: [number, number, number] = [0, 1.25, 2.4];
    let lookAt: [number, number, number] = [0, 1.0, 0];
    let composition = "Balanced waist-up rule-of-thirds staging";

    if (isFirstScene || isNewEnvironment) {
      // Establishing wide shot
      shotType = "wide";
      fov = 58;
      dist = 5.2;
      camPos = [0, 2.1, 5.2];
      lookAt = [0, 0.9, 0];
      composition = "Wide establishing view capturing environment scale and world geometry";
    } else if (hasDialogue) {
      const lineCount = s.dialogue_lines?.length || 0;
      if (lineCount > 1 && idx % 2 === 1) {
        // Shot-reverse-shot coverage alternating across conversational exchanges
        shotType = "shot_reverse_shot";
        fov = 36;
        dist = 1.7;
        camPos = [0.45, 1.35, 1.7];
        lookAt = [0.1, 1.15, 0];
        composition = "Over-the-shoulder conversational reverse angle adhering to 180-degree axis";
      } else {
        // Emotional dialogue close-up
        shotType = "close_up";
        fov = 32;
        dist = 1.3;
        camPos = [-0.15, 1.3, 1.3];
        lookAt = [-0.05, 1.2, 0];
        composition = "Intimate character close-up centered on facial performance";
      }
    } else if (s.action === "jump" || s.action === "run" || s.action === "explore") {
      // Dynamic medium tracking shot
      shotType = "medium";
      fov = 48;
      dist = 3.0;
      camPos = [0, 1.4, 3.0];
      lookAt = [0, 0.95, 0];
      composition = "Dynamic medium action framing with lead-room in motion direction";
    }

    plans.push({
      sceneIndex: idx,
      shotType,
      cameraFov: fov,
      cameraDistance: dist,
      cameraPosition: camPos,
      lookAtTarget: lookAt,
      focusCharacterId: s.character_id,
      framingComposition: composition,
    });
  }

  return plans;
}

/**
 * Enriches screenplay scenes with varied multi-angle Pixar cinematography presets
 * whenever explicit CameraStudio choreography has not been configured.
 */
export function enrichSceneCameraChoreography(scenes: Scene[]): Scene[] {
  const plans = planScreenplayCinematicShots(scenes);
  return scenes.map((sc, idx) => {
    if (sc.camera_choreography && sc.camera_choreography.shot_type) {
      return sc;
    }
    const plan = plans[idx];
    const dialCount = sc.dialogue_lines?.length || 0;
    const actLow = (sc.action || "").toLowerCase();
    const envLow = (sc.environment || "").toLowerCase();
    const isEpic = envLow.includes("mountain") || envLow.includes("castle") || envLow.includes("volcano") || envLow.includes("valley");

    let shotType: NonNullable<Scene["camera_choreography"]>["shot_type"] = "medium_tracking";
    let movement: NonNullable<Scene["camera_choreography"]>["movement"] = "dolly_follow";
    let focalLengthMm = 35;

    if (idx === 0 || plan?.shotType === "wide" || isEpic) {
      shotType = "establishing_wide";
      movement = idx % 2 === 0 ? "crane_down" : "orbit";
      focalLengthMm = 24;
    } else if (dialCount >= 2 || plan?.shotType === "shot_reverse_shot") {
      shotType = "over_shoulder";
      movement = "dolly_follow";
      focalLengthMm = 50;
    } else if (actLow === "fly" || actLow === "celebrate" || actLow === "jump") {
      shotType = "low_angle";
      movement = "orbit";
      focalLengthMm = 28;
    } else if (actLow === "sneak" || actLow === "sleep_bed" || actLow === "scared_tremble") {
      shotType = "high_angle";
      movement = "pan_tilt";
      focalLengthMm = 35;
    } else if (plan?.shotType === "close_up" || dialCount === 1) {
      shotType = "close_up";
      movement = "dolly_follow";
      focalLengthMm = 85;
    } else if (actLow === "walk" || actLow === "run" || actLow === "explore") {
      shotType = "medium_tracking";
      movement = idx % 3 === 1 ? "orbit" : "dolly_follow";
      focalLengthMm = 35;
    }

    return {
      ...sc,
      camera_choreography: {
        shot_type: shotType,
        movement,
        target_actor_id: plan?.focusCharacterId || sc.active_speaker_id || sc.character_id || "hero",
        start_pos: plan?.cameraPosition || [0, 1.6, 5.0],
        end_pos: [0, 1.5, 4.0],
        look_at_pos: plan?.lookAtTarget || [0, 1.2, 0],
        fov: plan?.cameraFov || 45,
        focal_length_mm: focalLengthMm,
        aperture: focalLengthMm >= 50 ? "f/1.8" : "f/2.8",
        auto_focus_target: "speaker",
      },
    };
  });
}


