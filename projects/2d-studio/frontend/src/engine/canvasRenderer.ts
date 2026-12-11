import type {
  CrowdAction,
  ProtagonistEmotion,
  ProtagonistPose,
  RenderPayload,
  ScriptRecord,
  TimelineScene,
  UICard,
  WordTiming,
} from "../types";

export const STAGE_W = 1080;
export const STAGE_H = 1920;

interface Vec2 {
  x: number;
  y: number;
}

interface SkeletonPose {
  hipOffsetY: number;
  hipOffsetX: number;
  torsoTilt: number; // radians
  headTilt: number;
  lShoulderAngle: number;
  lElbowAngle: number;
  rShoulderAngle: number;
  rElbowAngle: number;
  lHipAngle: number;
  lKneeAngle: number;
  rHipAngle: number;
  rKneeAngle: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

function dampedSpring(tNorm: number): number {
  const t = clamp(tNorm, 0, 1);
  if (t >= 0.995) return 1;
  // Analytical critically-underdamped spring with crisp overshoot settle
  return 1 - Math.exp(-8.5 * t) * Math.cos(10.5 * t);
}

function springPopScale(elapsedMs: number): number {
  const t = clamp(elapsedMs / 340, 0, 1);
  if (t >= 1) return 1;
  // 0.82 -> 1.04 -> 1.00
  const s = 1 - Math.exp(-9.0 * t) * Math.cos(10.0 * t);
  return 0.82 + 0.18 * s;
}

export function buildEstimatedTimeline(script: ScriptRecord): RenderPayload {
  let cursorMs = 0;
  const scenes: TimelineScene[] = script.scenes.map((sc, idx) => {
    const words = sc.narration.trim().split(/\s+/).filter(Boolean);
    const spokenMs = Math.max(1200, (words.length / 2.85) * 1000);
    const durationMs = spokenMs + 240;
    const weights = words.map((w) => Math.max(2, w.length));
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    let wCursor = 0;
    const word_timings: WordTiming[] = words.map((w, wi) => {
      const wDur = (weights[wi] / totalW) * spokenMs;
      const item = {
        word: w,
        start_ms: cursorMs + wCursor,
        end_ms: cursorMs + wCursor + wDur,
      };
      wCursor += wDur;
      return item;
    });
    const out: TimelineScene = {
      ...sc,
      scene_index: idx,
      start_ms: cursorMs,
      end_ms: cursorMs + durationMs,
      duration_ms: durationMs,
      spoken_ms: spokenMs,
      word_timings,
    };
    cursorMs += durationMs;
    return out;
  });

  return {
    script_id: script.id,
    title: script.title,
    fps: 30,
    width: STAGE_W,
    height: STAGE_H,
    total_duration_ms: cursorMs,
    duration_sec: Number((cursorMs / 1000).toFixed(2)),
    scenes,
  };
}

function getPoseTargets(pose: ProtagonistPose, timeSec: number): SkeletonPose {
  const breathe = Math.sin(timeSec * 2.6) * 4;
  switch (pose) {
    case "nod_headphones": {
      const nod = Math.sin(timeSec * 6.5) * 0.11;
      return {
        hipOffsetY: breathe,
        hipOffsetX: 0,
        torsoTilt: 0.03,
        headTilt: nod + 0.05,
        lShoulderAngle: 0.42,
        lElbowAngle: -1.45,
        rShoulderAngle: -0.42,
        rElbowAngle: 1.45,
        lHipAngle: 0.14,
        lKneeAngle: 0.06,
        rHipAngle: -0.14,
        rKneeAngle: -0.04,
      };
    }
    case "laptop_grind": {
      const typingL = Math.sin(timeSec * 16.0) * 0.08;
      const typingR = Math.cos(timeSec * 16.0) * 0.08;
      return {
        hipOffsetY: 16 + breathe * 0.6,
        hipOffsetX: -12,
        torsoTilt: 0.22,
        headTilt: 0.2,
        lShoulderAngle: -0.82 + typingL,
        lElbowAngle: -0.95,
        rShoulderAngle: -0.68 + typingR,
        rElbowAngle: -1.05,
        lHipAngle: 0.26,
        lKneeAngle: 0.16,
        rHipAngle: -0.22,
        rKneeAngle: 0.18,
      };
    }
    case "walking_forward": {
      const stride = Math.sin(timeSec * 5.2);
      const bob = Math.abs(Math.cos(timeSec * 5.2)) * -10;
      return {
        hipOffsetY: bob,
        hipOffsetX: Math.sin(timeSec * 2.6) * 6,
        torsoTilt: 0.07,
        headTilt: -0.02,
        lShoulderAngle: -stride * 0.48,
        lElbowAngle: -0.35,
        rShoulderAngle: stride * 0.48,
        rElbowAngle: -0.35,
        lHipAngle: stride * 0.44,
        lKneeAngle: Math.max(0, -stride * 0.55) + 0.12,
        rHipAngle: -stride * 0.44,
        rKneeAngle: Math.max(0, stride * 0.55) + 0.12,
      };
    }
    case "holding_cash": {
      const sway = Math.sin(timeSec * 2.8) * 0.05;
      return {
        hipOffsetY: breathe,
        hipOffsetX: 0,
        torsoTilt: -0.04,
        headTilt: -0.04,
        lShoulderAngle: 0.25,
        lElbowAngle: 0.45,
        rShoulderAngle: -1.05 + sway,
        rElbowAngle: -0.85,
        lHipAngle: 0.16,
        lKneeAngle: 0.04,
        rHipAngle: -0.18,
        rKneeAngle: 0.05,
      };
    }
    case "presenting_chart": {
      const gesture = Math.sin(timeSec * 3.4) * 0.06;
      return {
        hipOffsetY: breathe,
        hipOffsetX: -36,
        torsoTilt: 0.05,
        headTilt: -0.03,
        lShoulderAngle: 0.3,
        lElbowAngle: 0.45,
        rShoulderAngle: -1.25 + gesture,
        rElbowAngle: -0.25,
        lHipAngle: 0.16,
        lKneeAngle: 0.04,
        rHipAngle: -0.16,
        rKneeAngle: 0.04,
      };
    }
    case "calm_arms_crossed": {
      return {
        hipOffsetY: breathe,
        hipOffsetX: 0,
        torsoTilt: -0.02,
        headTilt: 0.0,
        lShoulderAngle: 0.45,
        lElbowAngle: -1.75,
        rShoulderAngle: -0.45,
        rElbowAngle: 1.75,
        lHipAngle: 0.15,
        lKneeAngle: 0.02,
        rHipAngle: -0.15,
        rKneeAngle: 0.02,
      };
    }
    case "idle_breathe":
    default: {
      return {
        hipOffsetY: breathe,
        hipOffsetX: 0,
        torsoTilt: 0,
        headTilt: Math.sin(timeSec * 1.4) * 0.03,
        lShoulderAngle: 0.22,
        lElbowAngle: 0.18,
        rShoulderAngle: -0.22,
        rElbowAngle: -0.18,
        lHipAngle: 0.14,
        lKneeAngle: 0.03,
        rHipAngle: -0.14,
        rKneeAngle: 0.03,
      };
    }
  }
}

function interpolatePose(a: SkeletonPose, b: SkeletonPose, t: number): SkeletonPose {
  return {
    hipOffsetY: lerp(a.hipOffsetY, b.hipOffsetY, t),
    hipOffsetX: lerp(a.hipOffsetX, b.hipOffsetX, t),
    torsoTilt: lerp(a.torsoTilt, b.torsoTilt, t),
    headTilt: lerp(a.headTilt, b.headTilt, t),
    lShoulderAngle: lerp(a.lShoulderAngle, b.lShoulderAngle, t),
    lElbowAngle: lerp(a.lElbowAngle, b.lElbowAngle, t),
    rShoulderAngle: lerp(a.rShoulderAngle, b.rShoulderAngle, t),
    rElbowAngle: lerp(a.rElbowAngle, b.rElbowAngle, t),
    lHipAngle: lerp(a.lHipAngle, b.lHipAngle, t),
    lKneeAngle: lerp(a.lKneeAngle, b.lKneeAngle, t),
    rHipAngle: lerp(a.rHipAngle, b.rHipAngle, t),
    rKneeAngle: lerp(a.rKneeAngle, b.rKneeAngle, t),
  };
}

function drawSegment(ctx: CanvasRenderingContext2D, a: Vec2, b: Vec2): void {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function computeJoints(baseX: number, baseY: number, scale: number, pose: SkeletonPose) {
  const hip: Vec2 = {
    x: baseX + pose.hipOffsetX * scale,
    y: baseY - 210 * scale + pose.hipOffsetY * scale,
  };
  const spineLen = 138 * scale;
  const neckLen = 28 * scale;
  const headR = 46 * scale;
  const upperArm = 88 * scale;
  const foreArm = 82 * scale;
  const thigh = 108 * scale;
  const shin = 104 * scale;

  const shoulderCenter: Vec2 = {
    x: hip.x + Math.sin(pose.torsoTilt) * spineLen,
    y: hip.y - Math.cos(pose.torsoTilt) * spineLen,
  };
  const neck: Vec2 = {
    x: shoulderCenter.x + Math.sin(pose.torsoTilt * 0.7) * neckLen,
    y: shoulderCenter.y - Math.cos(pose.torsoTilt * 0.7) * neckLen,
  };
  const headCenter: Vec2 = {
    x: neck.x + Math.sin(pose.headTilt) * (headR * 0.88),
    y: neck.y - Math.cos(pose.headTilt) * (headR * 0.88),
  };

  const lShAngle = Math.PI * 0.5 + pose.lShoulderAngle + pose.torsoTilt;
  const lElbow: Vec2 = {
    x: shoulderCenter.x + Math.cos(lShAngle) * upperArm,
    y: shoulderCenter.y + Math.sin(lShAngle) * upperArm,
  };
  const lWrist: Vec2 = {
    x: lElbow.x + Math.cos(lShAngle + pose.lElbowAngle) * foreArm,
    y: lElbow.y + Math.sin(lShAngle + pose.lElbowAngle) * foreArm,
  };

  const rShAngle = Math.PI * 0.5 + pose.rShoulderAngle + pose.torsoTilt;
  const rElbow: Vec2 = {
    x: shoulderCenter.x + Math.cos(rShAngle) * upperArm,
    y: shoulderCenter.y + Math.sin(rShAngle) * upperArm,
  };
  const rWrist: Vec2 = {
    x: rElbow.x + Math.cos(rShAngle + pose.rElbowAngle) * foreArm,
    y: rElbow.y + Math.sin(rShAngle + pose.rElbowAngle) * foreArm,
  };

  const lHipAng = Math.PI * 0.5 + pose.lHipAngle;
  const lKnee: Vec2 = {
    x: hip.x + Math.cos(lHipAng) * thigh,
    y: hip.y + Math.sin(lHipAng) * thigh,
  };
  const lAnkle: Vec2 = {
    x: lKnee.x + Math.cos(lHipAng + pose.lKneeAngle) * shin,
    y: lKnee.y + Math.sin(lHipAng + pose.lKneeAngle) * shin,
  };

  const rHipAng = Math.PI * 0.5 + pose.rHipAngle;
  const rKnee: Vec2 = {
    x: hip.x + Math.cos(rHipAng) * thigh,
    y: hip.y + Math.sin(rHipAng) * thigh,
  };
  const rAnkle: Vec2 = {
    x: rKnee.x + Math.cos(rHipAng + pose.rKneeAngle) * shin,
    y: rKnee.y + Math.sin(rHipAng + pose.rKneeAngle) * shin,
  };

  return {
    hip,
    shoulderCenter,
    neck,
    headCenter,
    headR,
    lElbow,
    lWrist,
    rElbow,
    rWrist,
    lKnee,
    lAnkle,
    rKnee,
    rAnkle,
  };
}

function drawStageBackdrop(ctx: CanvasRenderingContext2D, timeMs: number): void {
  const t = timeMs / 1000;
  // Deep radial dark-navy vignette (#040812 to #0C1631)
  const bgGrad = ctx.createRadialGradient(STAGE_W * 0.5, STAGE_H * 0.42, 60, STAGE_W * 0.5, STAGE_H * 0.5, 1180);
  bgGrad.addColorStop(0, "#0C1631");
  bgGrad.addColorStop(0.58, "#060C1C");
  bgGrad.addColorStop(1, "#040812");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Soft cyan horizon glow
  const horizonY = 1140;
  const horGlow = ctx.createRadialGradient(STAGE_W * 0.5, horizonY, 20, STAGE_W * 0.5, horizonY, 640);
  horGlow.addColorStop(0, "rgba(0, 229, 255, 0.16)");
  horGlow.addColorStop(0.45, "rgba(59, 130, 246, 0.06)");
  horGlow.addColorStop(1, "rgba(4, 8, 18, 0)");
  ctx.fillStyle = horGlow;
  ctx.fillRect(0, horizonY - 400, STAGE_W, 820);

  // Animated perspective floor grid
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, STAGE_W, STAGE_H - horizonY);
  ctx.clip();

  ctx.strokeStyle = "rgba(0, 229, 255, 0.13)";
  ctx.lineWidth = 1.5;

  const vanishX = STAGE_W * 0.5;
  const rays = 14;
  for (let i = -rays; i <= rays; i++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 26, horizonY);
    ctx.lineTo(vanishX + i * 220, STAGE_H + 100);
    ctx.stroke();
  }

  // Horizontal perspective lines scrolling forward gently
  const speed = (t * 0.35) % 1;
  for (let k = 0; k < 14; k++) {
    const p = (k + speed) / 14;
    const y = horizonY + Math.pow(p, 2.2) * (STAGE_H - horizonY);
    ctx.strokeStyle = `rgba(0, 229, 255, ${0.04 + p * 0.14})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE_W, y);
    ctx.stroke();
  }
  ctx.restore();

  // Volumetric overhead spotlight cone
  const spotGrad = ctx.createLinearGradient(STAGE_W * 0.5, 0, STAGE_W * 0.5, 1450);
  spotGrad.addColorStop(0, "rgba(0, 229, 255, 0.14)");
  spotGrad.addColorStop(0.55, "rgba(0, 229, 255, 0.04)");
  spotGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
  ctx.save();
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.moveTo(STAGE_W * 0.5 - 120, 0);
  ctx.lineTo(STAGE_W * 0.5 + 120, 0);
  ctx.lineTo(STAGE_W * 0.5 + 490, 1460);
  ctx.lineTo(STAGE_W * 0.5 - 490, 1460);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 25 deterministic drifting dust motes
  ctx.save();
  for (let i = 0; i < 25; i++) {
    const seed1 = Math.sin(i * 12.9898) * 43758.5453;
    const frac1 = seed1 - Math.floor(seed1);
    const seed2 = Math.sin(i * 78.233) * 19341.123;
    const frac2 = seed2 - Math.floor(seed2);

    const x = ((frac1 * STAGE_W + Math.sin(t * 0.4 + i) * 32 + t * 12) % STAGE_W + STAGE_W) % STAGE_W;
    const y = ((frac2 * 1350 - t * (14 + (i % 5) * 4)) % 1350 + 1350) % 1350 + 80;
    const r = 1.6 + (i % 4) * 0.9;
    const alpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.5 + i));
    ctx.fillStyle = i % 5 === 0 ? `rgba(0, 229, 255, ${alpha})` : `rgba(226, 232, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawContactShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, opacity = 0.52): void {
  const g = ctx.createRadialGradient(x, y, 4, x, y, rx);
  g.addColorStop(0, `rgba(2, 6, 18, ${opacity})`);
  g.addColorStop(0.65, `rgba(2, 6, 18, ${opacity * 0.4})`);
  g.addColorStop(1, "rgba(2, 6, 18, 0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrowd(ctx: CanvasRenderingContext2D, action: CrowdAction, timeSec: number): void {
  if (action === "none") return;

  const slots = [
    { x: 165, y: 1250, scale: 0.62, alpha: 0.45, phase: 0.2 },
    { x: 300, y: 1215, scale: 0.68, alpha: 0.62, phase: 1.4 },
    { x: 790, y: 1218, scale: 0.68, alpha: 0.62, phase: 2.3 },
    { x: 925, y: 1255, scale: 0.60, alpha: 0.44, phase: 3.1 },
  ];

  slots.forEach((slot, idx) => {
    const t = timeSec + slot.phase;
    let pose: SkeletonPose = getPoseTargets("idle_breathe", t);
    let drawX = slot.x;
    const isLeft = slot.x < STAGE_W * 0.5;

    if (action === "point_and_laugh") {
      const laugh = Math.sin(t * 11) * 0.09;
      pose = {
        ...pose,
        hipOffsetY: Math.abs(Math.sin(t * 7)) * -8,
        torsoTilt: isLeft ? 0.08 : -0.08,
        headTilt: laugh - 0.1,
        lShoulderAngle: isLeft ? 0.2 : -1.35 + laugh,
        lElbowAngle: isLeft ? 0.3 : -0.1,
        rShoulderAngle: isLeft ? 1.35 + laugh : -0.2,
        rElbowAngle: isLeft ? 0.1 : -0.3,
      };
    } else if (action === "whisper_gossip") {
      const lean = idx % 2 === 0 ? 0.16 : -0.16;
      pose = {
        ...pose,
        torsoTilt: lean,
        headTilt: lean * 0.8,
        lShoulderAngle: -0.7,
        lElbowAngle: -1.4,
      };
    } else if (action === "scroll_phones") {
      pose = {
        ...pose,
        torsoTilt: 0.12,
        headTilt: 0.34,
        lShoulderAngle: -0.6,
        lElbowAngle: -1.3,
        rShoulderAngle: -0.4,
        rElbowAngle: -1.1,
      };
    } else if (action === "stare_shocked") {
      const jolt = Math.sin(t * 3) * 0.04;
      pose = {
        ...pose,
        torsoTilt: -0.06,
        headTilt: -0.08,
        lShoulderAngle: 1.1 + jolt,
        lElbowAngle: -0.8,
        rShoulderAngle: -1.1 - jolt,
        rElbowAngle: 0.8,
      };
    } else if (action === "chase_behind") {
      const stride = Math.sin(t * 8.5);
      drawX += Math.sin(t * 2.2) * 18;
      pose = {
        ...pose,
        hipOffsetY: Math.abs(stride) * -12,
        torsoTilt: 0.26,
        lShoulderAngle: -stride * 0.75,
        lElbowAngle: -0.9,
        rShoulderAngle: stride * 0.75,
        rElbowAngle: -0.9,
        lHipAngle: stride * 0.6,
        lKneeAngle: 0.4,
        rHipAngle: -stride * 0.6,
        rKneeAngle: 0.4,
      };
    }

    drawContactShadow(ctx, drawX, slot.y + 8, 65 * slot.scale, 0.34);

    const joints = computeJoints(drawX, slot.y, slot.scale, pose);
    ctx.save();
    ctx.globalAlpha = slot.alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const drawCrowdPass = (strokeStyle: string, lineWidth: number, fillHead: boolean) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      drawSegment(ctx, joints.hip, joints.shoulderCenter);
      drawSegment(ctx, joints.shoulderCenter, joints.neck);
      drawSegment(ctx, joints.shoulderCenter, joints.lElbow);
      drawSegment(ctx, joints.lElbow, joints.lWrist);
      drawSegment(ctx, joints.shoulderCenter, joints.rElbow);
      drawSegment(ctx, joints.rElbow, joints.rWrist);
      drawSegment(ctx, joints.hip, joints.lKnee);
      drawSegment(ctx, joints.lKnee, joints.lAnkle);
      drawSegment(ctx, joints.hip, joints.rKnee);
      drawSegment(ctx, joints.rKnee, joints.rAnkle);

      if (fillHead) {
        ctx.fillStyle = "#0B1120";
        ctx.beginPath();
        ctx.arc(joints.headCenter.x, joints.headCenter.y, joints.headR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(joints.headCenter.x, joints.headCenter.y, joints.headR, 0, Math.PI * 2);
      ctx.stroke();
    };

    // Zero-blur 2-pass glow
    drawCrowdPass("rgba(248, 250, 252, 0.16)", 18 * slot.scale, true);
    drawCrowdPass("#F8FAFC", 10 * slot.scale, false);

    // Glowing phone prop when scrolling
    if (action === "scroll_phones") {
      ctx.fillStyle = "#94A3B8";
      ctx.fillRect(joints.lWrist.x - 10, joints.lWrist.y - 16, 18, 26);
    }
    ctx.restore();
  });
}

function drawFaceExpression(
  ctx: CanvasRenderingContext2D,
  headCenter: Vec2,
  headR: number,
  emotion: ProtagonistEmotion,
  timeSec: number
): void {
  // Natural deterministic blink every ~3.4 seconds
  const blinkCycle = timeSec % 3.4;
  const isBlinking = blinkCycle > 3.24;

  const eyeY = headCenter.y - headR * 0.06;
  const eyeSpread = headR * 0.34;
  const eyeR = headR * 0.11;

  ctx.save();
  ctx.fillStyle = "#E0FCFF";
  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 3.4;

  for (const dir of [-1, 1]) {
    const ex = headCenter.x + dir * eyeSpread;
    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(ex - eyeR * 1.1, eyeY);
      ctx.lineTo(ex + eyeR * 1.1, eyeY);
      ctx.stroke();
    } else {
      const radiusY = emotion === "shocked" ? eyeR * 1.45 : emotion === "smug" ? eyeR * 0.72 : eyeR;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, radiusY, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive eyebrows
    const browY = eyeY - headR * 0.25;
    ctx.beginPath();
    if (emotion === "focused") {
      ctx.moveTo(ex - eyeR * 1.3, browY - dir * 3);
      ctx.lineTo(ex + eyeR * 1.3, browY + dir * 4);
    } else if (emotion === "skeptical") {
      ctx.moveTo(ex - eyeR * 1.3, browY + (dir > 0 ? -6 : 2));
      ctx.lineTo(ex + eyeR * 1.3, browY + (dir > 0 ? -2 : 4));
    } else if (emotion === "shocked") {
      ctx.moveTo(ex - eyeR * 1.3, browY - 6);
      ctx.lineTo(ex + eyeR * 1.3, browY - 6);
    } else {
      ctx.moveTo(ex - eyeR * 1.2, browY);
      ctx.lineTo(ex + eyeR * 1.2, browY - 2);
    }
    ctx.stroke();
  }

  // Subtle mouth expression
  const mouthY = headCenter.y + headR * 0.35;
  ctx.beginPath();
  if (emotion === "shocked") {
    ctx.ellipse(headCenter.x, mouthY, 8, 10, 0, 0, Math.PI * 2);
  } else if (emotion === "smug" || emotion === "confident") {
    ctx.moveTo(headCenter.x - 13, mouthY + 1);
    ctx.quadraticCurveTo(headCenter.x + 2, mouthY + 8, headCenter.x + 15, mouthY - 3);
  } else {
    ctx.moveTo(headCenter.x - 10, mouthY);
    ctx.lineTo(headCenter.x + 10, mouthY);
  }
  ctx.stroke();
  ctx.restore();
}

function drawProtagonistProps(
  ctx: CanvasRenderingContext2D,
  scene: TimelineScene,
  joints: ReturnType<typeof computeJoints>,
  timeSec: number,
  sceneProgress: number
): void {
  const { prop, protagonist_pose } = scene;
  ctx.save();
  ctx.strokeStyle = "#00E5FF";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (prop === "headphones" || protagonist_pose === "nod_headphones") {
    const r = joints.headR + 8;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(joints.headCenter.x, joints.headCenter.y, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.fillStyle = "#081224";
    ctx.lineWidth = 4;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        joints.headCenter.x + dir * (r - 2),
        joints.headCenter.y + 4,
        11,
        20,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
    // Floating music pulse rings
    const pulse = (timeSec * 1.8) % 1;
    ctx.globalAlpha = 1 - pulse;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(joints.headCenter.x - r - 18, joints.headCenter.y - 24, 14 + pulse * 26, Math.PI * 0.8, Math.PI * 1.3);
    ctx.stroke();
  }

  if (prop === "laptop" || protagonist_pose === "laptop_grind") {
    const lx = joints.lWrist.x + 18;
    const ly = joints.lWrist.y + 12;
    ctx.fillStyle = "rgba(8, 15, 32, 0.92)";
    ctx.lineWidth = 4;
    // Base
    ctx.beginPath();
    ctx.moveTo(lx - 48, ly + 8);
    ctx.lineTo(lx + 42, ly + 8);
    ctx.lineTo(lx + 58, ly + 22);
    ctx.lineTo(lx - 34, ly + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing screen
    ctx.beginPath();
    ctx.moveTo(lx + 42, ly + 8);
    ctx.lineTo(lx + 68, ly - 58);
    ctx.lineTo(lx - 18, ly - 58);
    ctx.lineTo(lx - 42, ly + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Floating holographic data lines
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const yOff = ((timeSec * 40 + i * 22) % 64) + 12;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(lx - 10 + i * 16, ly - 65 - yOff);
      ctx.lineTo(lx + 24 + i * 16, ly - 65 - yOff);
      ctx.stroke();
    }
  }

  if (prop === "cash_stack" || protagonist_pose === "holding_cash") {
    const cx = joints.rWrist.x + 14;
    const cy = joints.rWrist.y - 16;
    ctx.fillStyle = "#062A2E";
    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 4;
    for (let s = 2; s >= 0; s--) {
      ctx.beginPath();
      ctx.roundRect(cx - 38 + s * 4, cy - 20 - s * 8, 76, 40, 6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#34D399";
    ctx.font = '800 24px "Montserrat", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", cx + 8, cy - 14);
  }

  if (prop === "chart" || protagonist_pose === "presenting_chart") {
    const px = 710;
    const py = 740;
    const pw = 280;
    const ph = 200;
    ctx.fillStyle = "rgba(8, 13, 28, 0.9)";
    ctx.strokeStyle = "#00E5FF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fill();
    ctx.stroke();

    // Rising exponential curve animated by sceneProgress
    const drawFrac = clamp(sceneProgress * 1.4, 0.15, 1);
    ctx.strokeStyle = "rgba(16, 185, 129, 0.28)";
    ctx.lineWidth = 11;
    ctx.beginPath();
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const f = (i / steps) * drawFrac;
      const gx = px + 26 + f * (pw - 52);
      const gy = py + ph - 32 - Math.pow(f, 2.3) * (ph - 72);
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const f = (i / steps) * drawFrac;
      const gx = px + 26 + f * (pw - 52);
      const gy = py + ph - 32 - Math.pow(f, 2.3) * (ph - 72);
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawProtagonist(
  ctx: CanvasRenderingContext2D,
  scene: TimelineScene,
  prevScene: TimelineScene | null,
  elapsedInSceneMs: number,
  sceneProgress: number,
  timeSec: number
): void {
  const targetPose = getPoseTargets(scene.protagonist_pose, timeSec);
  const prevPose = prevScene ? getPoseTargets(prevScene.protagonist_pose, timeSec) : targetPose;
  const blend = dampedSpring(elapsedInSceneMs / 360);
  const pose = interpolatePose(prevPose, targetPose, blend);

  const baseX = STAGE_W * 0.5;
  const baseY = 1320;
  const scale = 1.18;

  drawContactShadow(ctx, baseX + pose.hipOffsetX * scale, baseY + 14, 118, 0.62);

  const joints = computeJoints(baseX, baseY, scale, pose);

  const drawBody = (strokeStyle: string, lineWidth: number, fillHead: boolean) => {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;

    drawSegment(ctx, joints.hip, joints.shoulderCenter);
    drawSegment(ctx, joints.shoulderCenter, joints.neck);
    drawSegment(ctx, joints.shoulderCenter, joints.lElbow);
    drawSegment(ctx, joints.lElbow, joints.lWrist);
    drawSegment(ctx, joints.shoulderCenter, joints.rElbow);
    drawSegment(ctx, joints.rElbow, joints.rWrist);
    drawSegment(ctx, joints.hip, joints.lKnee);
    drawSegment(ctx, joints.lKnee, joints.lAnkle);
    drawSegment(ctx, joints.hip, joints.rKnee);
    drawSegment(ctx, joints.rKnee, joints.rAnkle);

    if (fillHead) {
      ctx.fillStyle = "#061224";
      ctx.beginPath();
      ctx.arc(joints.headCenter.x, joints.headCenter.y, joints.headR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(joints.headCenter.x, joints.headCenter.y, joints.headR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  // Fast 4-pass layered neon bloom (zero CPU shadowBlur)
  drawBody("rgba(0, 229, 255, 0.13)", 36, true);
  drawBody("rgba(0, 229, 255, 0.28)", 22, false);
  drawBody("#00E5FF", 13, false);
  drawBody("#E0FCFF", 5.5, false);

  drawFaceExpression(ctx, joints.headCenter, joints.headR, scene.protagonist_emotion, timeSec);
  drawProtagonistProps(ctx, scene, joints, timeSec, sceneProgress);
}

function interpolateCounterText(fromStr: string, toStr: string, progress: number): string {
  const ease = 1 - Math.pow(1 - clamp(progress * 1.25, 0, 1), 3);
  const numRegex = /-?[\d,]+(?:\.\d+)?/;
  const mFrom = fromStr.match(numRegex);
  const mTo = toStr.match(numRegex);
  if (!mFrom || !mTo) {
    return progress < 0.45 ? fromStr : toStr;
  }
  const nFrom = parseFloat(mFrom[0].replace(/,/g, ""));
  const nTo = parseFloat(mTo[0].replace(/,/g, ""));
  const current = Math.round(lerp(nFrom, nTo, ease));
  const prefix = toStr.slice(0, mTo.index ?? 0);
  const suffix = toStr.slice((mTo.index ?? 0) + mTo[0].length);
  return `${prefix}${current.toLocaleString("en-US")}${suffix}`;
}

function drawUICard(
  ctx: CanvasRenderingContext2D,
  card: UICard,
  elapsedInSceneMs: number,
  sceneProgress: number
): void {
  const pop = springPopScale(elapsedInSceneMs);
  const alpha = clamp(elapsedInSceneMs / 160, 0, 1);

  const cardW = 860;
  const cardH = 228;
  const cx = STAGE_W * 0.5;
  const cy = 1525;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);

  // Concentric translucent outer glow borders + frosted dark glass panel (zero shadowBlur)
  ctx.strokeStyle = "rgba(0, 229, 255, 0.12)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 22);
  ctx.stroke();

  ctx.strokeStyle = "rgba(0, 229, 255, 0.24)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 22);
  ctx.stroke();

  ctx.fillStyle = "rgba(8, 13, 28, 0.92)";
  ctx.strokeStyle = "#00E5FF";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 22);
  ctx.fill();
  ctx.stroke();

  // Top accent bar
  ctx.fillStyle = "#00E5FF";
  ctx.fillRect(-cardW / 2 + 28, -cardH / 2 + 24, 6, cardH - 48);

  // Label
  ctx.fillStyle = "#38BDF8";
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(card.label.toUpperCase(), -cardW / 2 + 54, -cardH / 2 + 28);

  if (card.template === "counter") {
    const val = interpolateCounterText(card.value_from || "$0", card.value_to || "$1,000,000", sceneProgress);
    ctx.font = '800 66px "Space Grotesk", sans-serif';
    ctx.strokeStyle = "rgba(245, 158, 11, 0.25)";
    ctx.lineWidth = 8;
    ctx.strokeText(val, -cardW / 2 + 54, -cardH / 2 + 72);
    ctx.fillStyle = "#F59E0B";
    ctx.fillText(val, -cardW / 2 + 54, -cardH / 2 + 72);
  } else if (card.template === "timeline") {
    const flip = clamp(sceneProgress * 1.4, 0, 1);
    const fromTxt = card.value_from || "2026";
    const toTxt = card.value_to || "+10 YEARS";

    ctx.font = '800 46px "Space Grotesk", sans-serif';
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(fromTxt, -cardW / 2 + 54, -cardH / 2 + 80);

    const arrowX = -cardW / 2 + 305;
    ctx.fillStyle = "#00E5FF";
    ctx.fillText("→", arrowX, -cardH / 2 + 78);

    ctx.save();
    ctx.globalAlpha = alpha * clamp((flip - 0.1) * 1.5, 0.2, 1);
    ctx.fillStyle = "#10B981";
    ctx.fillText(toTxt, arrowX + 64, -cardH / 2 + 80);
    ctx.restore();
  } else {
    ctx.fillStyle = "#F8FAFC";
    ctx.font = '800 40px "Space Grotesk", sans-serif';
    ctx.fillText((card.headline || "BUILD ASYMMETRIC LEVERAGE").toUpperCase(), -cardW / 2 + 54, -cardH / 2 + 78);
  }

  if (card.subtext) {
    ctx.fillStyle = "#94A3B8";
    ctx.font = '500 24px "Inter", sans-serif';
    ctx.fillText(card.subtext, -cardW / 2 + 54, cardH / 2 - 48);
  }

  ctx.restore();
}

function isCurrencyOrNumber(word: string): boolean {
  return /[\d$%]/.test(word) || /^(zero|one|two|three|five|ten|fifty|hundred|thousand|million|seven-figure)$/i.test(word.replace(/[^a-zA-Z-]/g, ""));
}

function drawKineticCaptions(
  ctx: CanvasRenderingContext2D,
  scene: TimelineScene,
  timeMs: number
): void {
  const timings = scene.word_timings;
  if (!timings || timings.length === 0) return;

  // Group into chunks of 3 words
  const chunkSize = 3;
  const chunks: WordTiming[][] = [];
  for (let i = 0; i < timings.length; i += chunkSize) {
    chunks.push(timings.slice(i, i + chunkSize));
  }

  let activeChunkIdx = chunks.findIndex(
    (ch) => timeMs >= ch[0].start_ms && timeMs <= ch[ch.length - 1].end_ms + 120
  );
  if (activeChunkIdx === -1) {
    if (timeMs < chunks[0][0].start_ms) activeChunkIdx = 0;
    else activeChunkIdx = chunks.length - 1;
  }

  const chunk = chunks[activeChunkIdx];
  if (!chunk || chunk.length === 0) return;

  const highlightSet = new Set(scene.highlight_words.map((w) => w.toLowerCase().replace(/[^a-z0-9$-]/g, "")));

  ctx.save();
  ctx.font = '800 58px "Montserrat", sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const wordsUpper = chunk.map((w) => w.word.toUpperCase());
  const gap = 24;
  const widths = wordsUpper.map((w) => ctx.measureText(w).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + gap * (wordsUpper.length - 1);

  let cursorX = STAGE_W * 0.5 - totalW * 0.5;
  const yPos = 415; // Safe upper-middle zone (y = 360px - 470px)

  chunk.forEach((wt, idx) => {
    const wordText = wordsUpper[idx];
    const wWidth = widths[idx];
    const centerX = cursorX + wWidth * 0.5;
    const isActive = timeMs >= wt.start_ms && timeMs <= wt.end_ms + 80;
    const cleanLower = wt.word.toLowerCase().replace(/[^a-z0-9$-]/g, "");
    const isAccentNum = isCurrencyOrNumber(wt.word);
    const isHighlighted = highlightSet.has(cleanLower);

    ctx.save();
    ctx.translate(centerX, yPos);
    if (isActive) {
      ctx.scale(1.12, 1.12);
    }

    ctx.lineJoin = "round";
    if (isActive) {
      ctx.lineWidth = 20;
      ctx.strokeStyle = isAccentNum ? "rgba(245, 158, 11, 0.28)" : "rgba(0, 229, 255, 0.28)";
      ctx.strokeText(wordText, 0, 0);
    }

    ctx.lineWidth = 11;
    ctx.strokeStyle = "#030712";
    ctx.strokeText(wordText, 0, 0);

    if (isActive) {
      ctx.fillStyle = isAccentNum ? "#F59E0B" : "#00E5FF";
    } else if (isHighlighted && isAccentNum) {
      ctx.fillStyle = "#FCD34D";
    } else {
      ctx.fillStyle = "#F8FAFC";
    }
    ctx.fillText(wordText, 0, 0);
    ctx.restore();

    cursorX += wWidth + gap;
  });

  ctx.restore();
}

export function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  payload: RenderPayload,
  timeMs: number
): void {
  const scenes = payload.scenes;
  if (!scenes || scenes.length === 0) {
    drawStageBackdrop(ctx, timeMs);
    return;
  }

  const clampedTime = clamp(timeMs, 0, Math.max(1, payload.total_duration_ms - 1));
  let sceneIdx = scenes.findIndex((s) => clampedTime >= s.start_ms && clampedTime < s.end_ms);
  if (sceneIdx === -1) sceneIdx = scenes.length - 1;

  const scene = scenes[sceneIdx];
  const prevScene = sceneIdx > 0 ? scenes[sceneIdx - 1] : null;
  const elapsedInSceneMs = Math.max(0, clampedTime - scene.start_ms);
  const sceneProgress = clamp(elapsedInSceneMs / Math.max(1, scene.duration_ms), 0, 1);
  const timeSec = clampedTime / 1000;

  // Dynamic virtual camera: continuous slow zoom 1.00 -> 1.06 + punch-in + damped micro-shake
  let zoom = 1.0 + 0.06 * sceneProgress;
  if (scene.camera_motion === "punch_in") {
    zoom += 0.055 * Math.exp(-elapsedInSceneMs / 180);
  } else if (scene.camera_motion === "static_hold") {
    zoom = 1.015;
  }

  let shakeX = 0;
  let shakeY = 0;
  if (
    (scene.sfx === "sub_bass_hit" || scene.camera_motion === "shake_impact") &&
    elapsedInSceneMs < 340
  ) {
    const decay = Math.exp(-elapsedInSceneMs / 95);
    shakeX = Math.sin(elapsedInSceneMs * 0.14) * 6 * decay;
    shakeY = Math.cos(elapsedInSceneMs * 0.19) * 6 * decay;
  }

  ctx.save();
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);
  ctx.translate(STAGE_W * 0.5 + shakeX, STAGE_H * 0.5 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-STAGE_W * 0.5, -STAGE_H * 0.5);

  drawStageBackdrop(ctx, clampedTime);
  drawCrowd(ctx, scene.crowd_action, timeSec);
  drawProtagonist(ctx, scene, prevScene, elapsedInSceneMs, sceneProgress, timeSec);

  ctx.restore();

  // HUD Cards & Captions stay locked cleanly to screen-space safe zones
  if (scene.ui_card) {
    drawUICard(ctx, scene.ui_card, elapsedInSceneMs, sceneProgress);
  }

  drawKineticCaptions(ctx, scene, clampedTime);

  // Subtle top vignette & progress hairline
  ctx.save();
  ctx.fillStyle = "rgba(0, 229, 255, 0.25)";
  const overallFrac = clamp(clampedTime / Math.max(1, payload.total_duration_ms), 0, 1);
  ctx.fillRect(0, STAGE_H - 6, STAGE_W * overallFrac, 6);
  ctx.restore();
}
