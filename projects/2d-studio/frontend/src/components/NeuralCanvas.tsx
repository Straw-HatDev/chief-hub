import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crown,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Play,
  Sliders,
  Sparkles,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import type {
  ActiveTab,
  AgentId,
  AgentState,
  CandidateScore,
  PulseEvent,
  QueueState,
  RenderRecord,
  ScriptRecord,
  SessionUsage,
  SettingsData,
  SubStageState,
  TimerState,
} from "../types";

interface NeuralCanvasProps {
  agents: AgentState[];
  pulses: PulseEvent[];
  session: SessionUsage;
  queue: QueueState;
  timers: TimerState;
  scripts: ScriptRecord[];
  renders: RenderRecord[];
  settings: SettingsData | null;
  triggeringIdea: boolean;
  triggeringJudge: boolean;
  selectedAgentId: AgentId | null;
  onSelectAgent: (id: AgentId | null) => void;
  onTriggerIdea: () => Promise<void>;
  onTriggerJudge: () => Promise<void>;
  onRenderScript: (scriptId: string) => Promise<void>;
  onNavigateTab: (tab: ActiveTab) => void;
}

interface Pt {
  x: number;
  y: number;
}

interface NodeSlot {
  id: AgentId;
  stageCode: string;
  layer: 0 | 1 | 2 | 3;
  nx: number;
  ny: number;
  satBaseAngle: number;
  satSpread: number;
  color: string;
}

// 4-Layer Deep Neural Network Topology (1 -> 2 -> 2 -> 1)
const NODE_LAYOUT: NodeSlot[] = [
  {
    id: "idea_generator",
    stageCode: "01",
    layer: 0,
    nx: 0.0,
    ny: 0.5,
    satBaseAngle: Math.PI * 1.18,
    satSpread: 0.56,
    color: "#00E5FF",
  },
  {
    id: "script_vault",
    stageCode: "02",
    layer: 1,
    nx: 0.34,
    ny: 0.24,
    satBaseAngle: -Math.PI * 0.5,
    satSpread: 0.58,
    color: "#3B82F6",
  },
  {
    id: "judge_selector",
    stageCode: "03",
    layer: 1,
    nx: 0.34,
    ny: 0.76,
    satBaseAngle: Math.PI * 1.14,
    satSpread: 0.48,
    color: "#A855F7",
  },
  {
    id: "motion_engine",
    stageCode: "05",
    layer: 2,
    nx: 0.67,
    ny: 0.24,
    satBaseAngle: -Math.PI * 0.5,
    satSpread: 0.58,
    color: "#F43F5E",
  },
  {
    id: "voice_sfx",
    stageCode: "04",
    layer: 2,
    nx: 0.67,
    ny: 0.76,
    satBaseAngle: -Math.PI * 0.14,
    satSpread: 0.48,
    color: "#F59E0B",
  },
  {
    id: "renders_vault",
    stageCode: "06",
    layer: 3,
    nx: 1.0,
    ny: 0.5,
    satBaseAngle: -Math.PI * 0.18,
    satSpread: 0.56,
    color: "#10B981",
  },
];

const LAYER_HEADERS: { nx: number; label: string }[] = [
  { nx: 0.0, label: "L1 · INPUT" },
  { nx: 0.34, label: "L2 · VAULT / JUDGE" },
  { nx: 0.67, label: "L3 · SYNTHESIS" },
  { nx: 1.0, label: "L4 · ARCHIVE" },
];

interface PipelineEdge {
  from: AgentId;
  to: AgentId;
  tag: string;
  curve: number;
}

const PIPELINE_EDGES: PipelineEdge[] = [
  { from: "idea_generator", to: "script_vault", tag: "3x/5m", curve: -22 },
  { from: "script_vault", to: "judge_selector", tag: "LAST 3", curve: -36 },
  { from: "script_vault", to: "voice_sfx", tag: "MANUAL", curve: 14 },
  { from: "judge_selector", to: "voice_sfx", tag: "5M PICK", curve: 22 },
  { from: "voice_sfx", to: "motion_engine", tag: "-14 LUFS", curve: -36 },
  { from: "motion_engine", to: "renders_vault", tag: "1080×1920", curve: -22 },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function evalCubicBezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function evalCubicTangent(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

function getBezierControls(a: Pt, b: Pt, curveOffset: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return {
    p1: {
      x: a.x + dx * 0.33 + nx * curveOffset,
      y: a.y + dy * 0.33 + ny * curveOffset,
    },
    p2: {
      x: a.x + dx * 0.67 + nx * curveOffset,
      y: a.y + dy * 0.67 + ny * curveOffset,
    },
  };
}

function pointOnCircleTowards(center: Pt, target: Pt, r: number): Pt {
  const ang = Math.atan2(target.y - center.y, target.x - center.x);
  return {
    x: center.x + Math.cos(ang) * r,
    y: center.y + Math.sin(ang) * r,
  };
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

interface SatelliteLayout {
  index: number;
  x: number;
  y: number;
  angle: number;
  labelX: number;
  labelY: number;
  align: CanvasTextAlign;
}

interface NetworkLayout {
  width: number;
  height: number;
  somaR: number;
  satDist: number;
  satR: number;
  centers: Record<AgentId, Pt>;
  satellites: Record<AgentId, SatelliteLayout[]>;
  layerXs: number[];
}

function computeNetworkLayout(width: number, height: number): NetworkLayout {
  const padX = Math.max(92, Math.min(148, Math.floor(width * 0.165)));
  const topPad = Math.max(76, Math.floor(height * 0.145));
  const botPad = Math.max(106, Math.floor(height * 0.18));

  const safeW = Math.max(260, width - padX * 2);
  const safeH = Math.max(220, height - topPad - botPad);

  const somaR = Math.max(25, Math.min(37, Math.floor(Math.min(safeW * 0.068, safeH * 0.115))));
  const satDist = somaR + Math.max(28, Math.min(40, Math.floor(somaR * 1.05)));
  const satR = Math.max(5.5, Math.min(7.5, somaR * 0.2));

  const centers = {} as Record<AgentId, Pt>;
  const satellites = {} as Record<AgentId, SatelliteLayout[]>;

  for (const slot of NODE_LAYOUT) {
    const cx = padX + slot.nx * safeW;
    const cy = topPad + slot.ny * safeH;
    centers[slot.id] = { x: cx, y: cy };

    const sats: SatelliteLayout[] = [];
    for (let i = 0; i < 3; i++) {
      const ang = slot.satBaseAngle + (i - 1) * slot.satSpread;
      const sx = cx + Math.cos(ang) * satDist;
      const sy = cy + Math.sin(ang) * satDist;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const labelDist = satR + 7;
      const align: CanvasTextAlign =
        cos > 0.35 ? "left" : cos < -0.35 ? "right" : "center";
      sats.push({
        index: i,
        x: sx,
        y: sy,
        angle: ang,
        labelX: sx + cos * labelDist,
        labelY: sy + sin * (labelDist + 2),
        align,
      });
    }
    satellites[slot.id] = sats;
  }

  const layerXs = LAYER_HEADERS.map((lh) => padX + lh.nx * safeW);

  return { width, height, somaR, satDist, satR, centers, satellites, layerXs };
}

function getAgentRealProgress(agent: AgentState): number {
  const m = (agent.metrics || {}) as Record<string, unknown>;
  if (agent.id === "motion_engine") {
    const ft = Number(m.frame_total ?? 0);
    const fc = Number(m.frame_current ?? 0);
    if (ft > 0) return Math.max(0, Math.min(1, fc / ft));
  }
  if (agent.id === "idea_generator" && agent.status === "FIRING") {
    const bt = Number(m.batch_total ?? 3);
    const bc = Number(m.batch_current ?? 0);
    if (bt > 0) return Math.max(0.08, Math.min(1, bc / bt));
  }
  if (agent.id === "voice_sfx" && agent.status === "FIRING") {
    const st = Number(m.scene_total ?? 0);
    const sc = Number(m.scene_current ?? 0);
    if (st > 0) return Math.max(0.08, Math.min(1, sc / st));
  }
  const stages = agent.sub_stages || [];
  if (stages.length > 0) {
    let acc = 0;
    for (const s of stages) {
      if (s.status === "DONE") acc += 1;
      else if (s.status === "ACTIVE") acc += typeof s.progress === "number" ? s.progress : 0.5;
    }
    if (acc > 0) return Math.min(1, acc / stages.length);
  }
  if (agent.status === "COMPLETE") return 1;
  return 0;
}

function getSomaCenterReadout(
  agent: AgentState,
  scriptsCount: number,
  rendersCount: number
): string {
  const m = (agent.metrics || {}) as Record<string, unknown>;
  if (agent.id === "motion_engine") {
    const ft = Number(m.frame_total ?? 0);
    const pct = Number(m.percent ?? 0);
    if (ft > 0 && (agent.status === "RENDERING" || agent.status === "COMPLETE")) {
      return `${pct}%`;
    }
  }
  if (agent.id === "idea_generator" && agent.status === "FIRING") {
    return `${String(m.batch_current ?? 0)}/${String(m.batch_total ?? 3)}`;
  }
  if (agent.id === "script_vault") {
    return `${scriptsCount}`;
  }
  if (agent.id === "renders_vault") {
    return `${rendersCount}`;
  }
  const slot = NODE_LAYOUT.find((n) => n.id === agent.id);
  return slot?.stageCode || "00";
}

interface ActiveBurst {
  from: AgentId;
  to: AgentId;
  fromColor: string;
  toColor: string;
  label: string;
  startMs: number;
  durationMs: number;
  particles: number;
}

interface ArrivalShockwave {
  agentId: AgentId;
  color: string;
  startMs: number;
  durationMs: number;
}

interface HoveredTarget {
  agentId: AgentId;
  satIndex: number | null;
}

export const NeuralCanvas: React.FC<NeuralCanvasProps> = ({
  agents,
  pulses,
  session,
  queue,
  timers,
  scripts,
  renders,
  settings,
  triggeringIdea,
  triggeringJudge,
  selectedAgentId,
  onSelectAgent,
  onTriggerIdea,
  onTriggerJudge,
  onRenderScript,
  onNavigateTab,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 860, h: 660 });
  const [hovered, setHovered] = useState<HoveredTarget | null>(null);

  const agentsRef = useRef<AgentState[]>(agents);
  const hoveredRef = useRef<HoveredTarget | null>(null);
  const selectedRef = useRef<AgentId | null>(selectedAgentId);
  const scriptsCountRef = useRef<number>(scripts.length);
  const rendersCountRef = useRef<number>(renders.length);
  const layoutRef = useRef<NetworkLayout>(computeNetworkLayout(860, 660));
  const burstsRef = useRef<ActiveBurst[]>([]);
  const shockwavesRef = useRef<ArrivalShockwave[]>([]);
  const seenPulseTsRef = useRef<number>(0);

  useEffect(() => {
    agentsRef.current = agents;
  }, [agents]);

  useEffect(() => {
    scriptsCountRef.current = scripts.length;
    rendersCountRef.current = renders.length;
  }, [scripts.length, renders.length]);

  useEffect(() => {
    selectedRef.current = selectedAgentId;
  }, [selectedAgentId]);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  const layout = useMemo(() => computeNetworkLayout(size.w, size.h), [size.w, size.h]);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    const now = performance.now();
    for (const p of pulses) {
      if (p.ts > seenPulseTsRef.current) {
        seenPulseTsRef.current = p.ts;
        const durationMs = 1350;
        burstsRef.current.push({
          from: p.from_agent,
          to: p.to_agent,
          fromColor: p.from_color,
          toColor: p.to_color,
          label: p.label,
          startMs: now,
          durationMs,
          particles: p.particles || 14,
        });
        shockwavesRef.current.push({
          agentId: p.to_agent,
          color: p.to_color,
          startMs: now + durationMs * 0.72,
          durationMs: 750,
        });
      }
    }
  }, [pulses]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const updateSize = () => {
      if (!container || !canvas) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      setSize({ w, h });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId = 0;
    const draw = (nowMs: number) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const lay = layoutRef.current;
      const { width, height, somaR, satR, centers, satellites, layerXs } = lay;
      const tSec = nowMs * 0.001;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural coordinate dot-grid
      const gridStep = 28;
      ctx.fillStyle = "rgba(148, 163, 184, 0.05)";
      for (let gx = gridStep * 0.5; gx < width; gx += gridStep) {
        for (let gy = gridStep * 0.5; gy < height; gy += gridStep) {
          ctx.fillRect(gx, gy, 1.1, 1.1);
        }
      }

      // Layer column guide headers
      ctx.save();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < LAYER_HEADERS.length; i++) {
        const lx = layerXs[i];
        ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 6]);
        ctx.beginPath();
        ctx.moveTo(lx, 26);
        ctx.lineTo(lx, height - 70);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
        ctx.fillText(LAYER_HEADERS[i].label, lx, 14);
      }
      ctx.restore();

      const agentById: Record<string, AgentState> = {};
      for (const a of agentsRef.current) agentById[a.id] = a;

      const focusAgent = hoveredRef.current?.agentId || selectedRef.current;

      burstsRef.current = burstsRef.current.filter((b) => nowMs - b.startMs < b.durationMs);
      shockwavesRef.current = shockwavesRef.current.filter(
        (sw) => nowMs - sw.startMs < sw.durationMs
      );

      // 1. Weighted Synaptic Axon Pathways (Real Pipeline Edges)
      const rimOffset = somaR + 6;
      for (const edge of PIPELINE_EDGES) {
        const cA = centers[edge.from];
        const cB = centers[edge.to];
        const agA = agentById[edge.from];
        const agB = agentById[edge.to];
        if (!cA || !cB || !agA || !agB) continue;

        const aPt = pointOnCircleTowards(cA, cB, rimOffset);
        const bPt = pointOnCircleTowards(cB, cA, rimOffset);
        const { p1, p2 } = getBezierControls(aPt, bPt, edge.curve);

        const hasBurst = burstsRef.current.some((b) => b.from === edge.from && b.to === edge.to);
        const isStageActive =
          hasBurst ||
          ((agA.status === "COMPLETE" || agA.status === "FIRING") &&
            (agB.status === "FIRING" || agB.status === "RENDERING"));
        const isHighlighted = focusAgent === edge.from || focusAgent === edge.to;
        const dimFactor = focusAgent && !isHighlighted ? 0.25 : 1.0;

        ctx.save();
        // Outer myelin sheath aura when active or highlighted
        if (isStageActive || isHighlighted) {
          const sheathGrad = ctx.createLinearGradient(aPt.x, aPt.y, bPt.x, bPt.y);
          sheathGrad.addColorStop(0, agA.color);
          sheathGrad.addColorStop(1, agB.color);
          ctx.strokeStyle = sheathGrad;
          ctx.globalAlpha = (isStageActive ? 0.22 : 0.14) * dimFactor;
          ctx.lineWidth = isStageActive ? 9 : 7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(aPt.x, aPt.y);
          ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, bPt.x, bPt.y);
          ctx.stroke();
        }

        // Core synaptic axon
        const axonGrad = ctx.createLinearGradient(aPt.x, aPt.y, bPt.x, bPt.y);
        axonGrad.addColorStop(0, agA.color);
        axonGrad.addColorStop(1, agB.color);
        ctx.strokeStyle =
          isStageActive || isHighlighted ? axonGrad : "rgba(148, 163, 184, 0.28)";
        ctx.globalAlpha = (isStageActive ? 0.92 : isHighlighted ? 0.78 : 0.95) * dimFactor;
        ctx.lineWidth = isStageActive ? 2.4 : isHighlighted ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.moveTo(aPt.x, aPt.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, bPt.x, bPt.y);
        ctx.stroke();

        // Directional synaptic arrowhead at destination rim
        const tan = evalCubicTangent(aPt, p1, p2, bPt, 0.98);
        const ang = Math.atan2(tan.y, tan.x);
        const headLen = 8.5;
        ctx.fillStyle = isStageActive || isHighlighted ? agB.color : "rgba(148, 163, 184, 0.55)";
        ctx.globalAlpha = (isStageActive || isHighlighted ? 0.95 : 0.75) * dimFactor;
        ctx.beginPath();
        ctx.moveTo(bPt.x, bPt.y);
        ctx.lineTo(bPt.x - headLen * Math.cos(ang - 0.44), bPt.y - headLen * Math.sin(ang - 0.44));
        ctx.lineTo(bPt.x - headLen * Math.cos(ang + 0.44), bPt.y - headLen * Math.sin(ang + 0.44));
        ctx.closePath();
        ctx.fill();

        // Midpoint protocol tag pill
        const mid = evalCubicBezier(aPt, p1, p2, bPt, 0.5);
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(edge.tag).width + 10;
        ctx.globalAlpha = (isHighlighted || isStageActive ? 0.96 : 0.7) * dimFactor;
        ctx.fillStyle = "rgba(5, 9, 20, 0.95)";
        ctx.strokeStyle =
          isHighlighted || isStageActive ? rgba(agB.color, 0.6) : "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(mid.x - tw * 0.5, mid.y - 8, tw, 16, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isHighlighted || isStageActive ? "#F8FAFC" : "#94A3B8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(edge.tag, mid.x, mid.y);
        ctx.restore();
      }

      // 2. Real Dendritic Filaments & 18 Satellite Sub-Stage Neurons
      for (const slot of NODE_LAYOUT) {
        const ag = agentById[slot.id];
        const center = centers[slot.id];
        const sats = satellites[slot.id];
        if (!ag || !center || !sats) continue;

        const isHighlighted = !focusAgent || focusAgent === slot.id;
        const dimFactor = isHighlighted ? 1.0 : 0.3;
        const stages: SubStageState[] =
          ag.sub_stages && ag.sub_stages.length > 0
            ? ag.sub_stages
            : ag.sub_nodes.map((n) => ({ name: n, status: "STANDBY", detail: "Standby" }));

        for (let i = 0; i < 3; i++) {
          const sat = sats[i];
          const st = stages[i] || { name: `Stage ${i + 1}`, status: "STANDBY", detail: "" };
          const isStActive = st.status === "ACTIVE";
          const isStDone = st.status === "DONE";
          const isStError = st.status === "ERROR";
          const stColor = isStError ? "#EF4444" : ag.color;
          const isSatHover =
            hoveredRef.current?.agentId === slot.id && hoveredRef.current?.satIndex === i;

          // Curved dendritic filament from Soma rim to Satellite
          const rimPt = {
            x: center.x + Math.cos(sat.angle) * (somaR + 3),
            y: center.y + Math.sin(sat.angle) * (somaR + 3),
          };
          const midDist = (somaR + lay.satDist) * 0.5;
          const perp = sat.angle + Math.PI * 0.5;
          const bend = (i - 1) * 7;
          const cp = {
            x: center.x + Math.cos(sat.angle) * midDist + Math.cos(perp) * bend,
            y: center.y + Math.sin(sat.angle) * midDist + Math.sin(perp) * bend,
          };

          ctx.save();
          ctx.globalAlpha = dimFactor;
          ctx.strokeStyle =
            isStActive || isStDone || isStError
              ? rgba(stColor, isStActive ? 0.85 : 0.48)
              : "rgba(148, 163, 184, 0.22)";
          ctx.lineWidth = isStActive || isSatHover ? 2.0 : 1.25;
          ctx.beginPath();
          ctx.moveTo(rimPt.x, rimPt.y);
          ctx.quadraticCurveTo(cp.x, cp.y, sat.x, sat.y);
          ctx.stroke();

          // Live micro-impulse along filament ONLY when this exact sub-stage is ACTIVE
          if (isStActive) {
            const pT = (tSec * 1.45 + i * 0.33) % 1;
            const u = 1 - pT;
            const px = u * u * sat.x + 2 * u * pT * cp.x + pT * pT * rimPt.x;
            const py = u * u * sat.y + 2 * u * pT * cp.y + pT * pT * rimPt.y;
            ctx.fillStyle = stColor;
            ctx.shadowColor = stColor;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }

          // Satellite Neuron Orb
          if (isStActive || isStDone || isSatHover) {
            const glowR = satR * (isStActive ? 2.6 : 2.0);
            const g = ctx.createRadialGradient(sat.x, sat.y, 1, sat.x, sat.y, glowR);
            g.addColorStop(0, rgba(stColor, isStActive ? 0.55 : 0.3));
            g.addColorStop(1, rgba(stColor, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sat.x, sat.y, glowR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle =
            isStActive || isStDone || isStError
              ? rgba(stColor, isStActive ? 0.95 : 0.72)
              : "rgba(15, 23, 42, 0.95)";
          ctx.strokeStyle =
            isStActive || isStDone || isSatHover
              ? stColor
              : "rgba(148, 163, 184, 0.42)";
          ctx.lineWidth = isSatHover ? 2 : 1.3;
          ctx.beginPath();
          ctx.arc(sat.x, sat.y, satR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Crisp short satellite sub-stage label
          const shortWord = st.name.split(" ")[0];
          ctx.font = '500 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle =
            isStActive || isStDone || isSatHover ? "#E2E8F0" : "rgba(148, 163, 184, 0.72)";
          ctx.textAlign = sat.align;
          ctx.textBaseline = "middle";
          ctx.fillText(shortWord, sat.labelX, sat.labelY);
          ctx.restore();
        }
      }

      // 3. Primary Neural Somas (6 Operational Agent Cells)
      for (const slot of NODE_LAYOUT) {
        const ag = agentById[slot.id];
        const center = centers[slot.id];
        if (!ag || !center) continue;

        const isBusy = ag.status === "FIRING" || ag.status === "RENDERING";
        const isErr = ag.status === "ERROR";
        const isDone = ag.status === "COMPLETE";
        const isSelected = selectedRef.current === slot.id;
        const isHover = hoveredRef.current?.agentId === slot.id;
        const isHighlighted = !focusAgent || focusAgent === slot.id;
        const dimFactor = isHighlighted ? 1.0 : 0.35;
        const somaCol = isErr ? "#EF4444" : ag.color;
        const progress = getAgentRealProgress(ag);

        ctx.save();
        ctx.globalAlpha = dimFactor;

        // Ambient radial aura ONLY when active, error, hovered, or selected
        if (isBusy || isErr || isHover || isSelected) {
          const auraR = somaR * (isBusy ? 2.4 : 2.0);
          const aura = ctx.createRadialGradient(center.x, center.y, somaR * 0.4, center.x, center.y, auraR);
          aura.addColorStop(0, rgba(somaCol, isBusy ? 0.34 : 0.22));
          aura.addColorStop(1, rgba(somaCol, 0));
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(center.x, center.y, auraR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Expanding action ripple when FIRING or RENDERING
        if (isBusy) {
          const pulsePhase = (tSec * 1.15) % 1;
          const rippleR = somaR + 6 + pulsePhase * 20;
          ctx.strokeStyle = rgba(somaCol, (1 - pulsePhase) * 0.65);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(center.x, center.y, rippleR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Synaptic arrival shockwave rings triggered when real WS pulse reaches this Soma
        for (const sw of shockwavesRef.current) {
          if (sw.agentId !== slot.id || nowMs < sw.startMs) continue;
          const p = (nowMs - sw.startMs) / sw.durationMs;
          const r = somaR + 4 + p * 28;
          ctx.strokeStyle = rgba(sw.color, (1 - p) * 0.9);
          ctx.lineWidth = 2.4 * (1 - p * 0.5);
          ctx.beginPath();
          ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Outer track ring for real stage progress
        const ringR = somaR + 5;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(center.x, center.y, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Real progress arc (0..1 from live stage/frame/batch metrics)
        if (progress > 0) {
          ctx.strokeStyle = somaCol;
          ctx.lineWidth = 2.8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(center.x, center.y, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
          ctx.stroke();
        }

        // Rotating compute arc ONLY when FIRING or RENDERING
        if (isBusy) {
          const rot = tSec * 2.8;
          ctx.strokeStyle = "#F8FAFC";
          ctx.globalAlpha = 0.8 * dimFactor;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(center.x, center.y, somaR + 9, rot, rot + 0.95);
          ctx.stroke();
          ctx.globalAlpha = dimFactor;
        }

        // Layered Glassmorphic Soma Nucleus
        const coreGrad = ctx.createRadialGradient(
          center.x - somaR * 0.28,
          center.y - somaR * 0.28,
          2,
          center.x,
          center.y,
          somaR
        );
        coreGrad.addColorStop(0, rgba(somaCol, isBusy ? 0.52 : isDone ? 0.34 : 0.2));
        coreGrad.addColorStop(0.65, "rgba(7, 13, 29, 0.96)");
        coreGrad.addColorStop(1, "rgba(4, 8, 18, 0.98)");

        ctx.fillStyle = coreGrad;
        ctx.strokeStyle = isSelected || isHover || isBusy ? somaCol : rgba(somaCol, 0.55);
        ctx.lineWidth = isSelected ? 2.6 : isHover || isBusy ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(center.x, center.y, somaR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner synaptic ring
        ctx.strokeStyle = rgba(somaCol, isBusy ? 0.5 : 0.22);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(center.x, center.y, somaR * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        // Soma center real telemetry readout (stage number, frame %, batch count, vault count)
        const centerText = getSomaCenterReadout(ag, scriptsCountRef.current, rendersCountRef.current);
        ctx.fillStyle = isBusy ? "#FFFFFF" : isDone ? somaCol : "#E2E8F0";
        ctx.font = `700 ${centerText.length > 3 ? 11 : 13}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(centerText, center.x, center.y);

        ctx.restore();
      }

      // 4. Real WebSocket Action-Potential Waves
      for (const burst of burstsRef.current) {
        const edge = PIPELINE_EDGES.find((e) => e.from === burst.from && e.to === burst.to);
        const cA = centers[burst.from];
        const cB = centers[burst.to];
        if (!edge || !cA || !cB) continue;

        const aPt = pointOnCircleTowards(cA, cB, rimOffset);
        const bPt = pointOnCircleTowards(cB, cA, rimOffset);
        const { p1, p2 } = getBezierControls(aPt, bPt, edge.curve);
        const progress = (nowMs - burst.startMs) / burst.durationMs;

        ctx.save();
        for (let k = 0; k < burst.particles; k++) {
          const pT = progress * 1.18 - k * 0.022;
          if (pT < 0 || pT > 1) continue;
          const pt = evalCubicBezier(aPt, p1, p2, bPt, pT);
          const col = lerpColor(burst.fromColor, burst.toColor, pT);
          const radius = Math.max(1.8, 5.8 - k * 0.3);
          ctx.fillStyle = col;
          ctx.globalAlpha = Math.max(0.18, 1 - k * 0.07);
          if (k === 0) {
            ctx.shadowColor = col;
            ctx.shadowBlur = 16;
          } else {
            ctx.shadowBlur = 0;
          }
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        const headT = Math.min(1, progress * 1.1);
        if (burst.label && headT > 0.05 && headT < 0.96) {
          const hPt = evalCubicBezier(aPt, p1, p2, bPt, headT);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * headT) * 1.45);
          ctx.font = '600 10px "JetBrains Mono", monospace';
          const tw = ctx.measureText(burst.label).width + 16;
          const lx = Math.max(12, Math.min(width - tw - 12, hPt.x - tw * 0.5));
          const ly = Math.max(12, hPt.y - 26);
          ctx.fillStyle = "rgba(6, 11, 22, 0.96)";
          ctx.strokeStyle = burst.toColor;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(lx, ly, tw, 20, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = burst.toColor;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(burst.label, lx + tw * 0.5, ly + 10);
        }
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const unbuiltScripts = useMemo(
    () => scripts.filter((s) => s.status === "unbuilt"),
    [scripts]
  );
  const builtCount = useMemo(
    () => scripts.filter((s) => s.status === "built").length,
    [scripts]
  );

  const ideaAgent = agents.find((a) => a.id === "idea_generator");
  const motionAgent = agents.find((a) => a.id === "motion_engine");
  const motionMetrics = (motionAgent?.metrics || {}) as Record<string, unknown>;
  const ideaMetrics = (ideaAgent?.metrics || {}) as Record<string, unknown>;
  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;

  const getNodeMetricSummary = (agent: AgentState): string => {
    const m = (agent.metrics || {}) as Record<string, unknown>;
    if (agent.id === "idea_generator") {
      const cur = Number(m.batch_current ?? 0);
      const tot = Number(m.batch_total ?? 3);
      return agent.status === "FIRING"
        ? `Batch ${cur}/${tot}`
        : `${formatMMSS(timers.next_script_sec)} · ${tot}x/5m`;
    }
    if (agent.id === "script_vault") {
      return `${unbuiltScripts.length} unbuilt · ${builtCount} built`;
    }
    if (agent.id === "judge_selector") {
      const cnt = Number(m.candidates_count ?? 0);
      return cnt > 0 && m.winner_title
        ? `Scored ${cnt} · Picked`
        : `${formatMMSS(timers.next_judge_sec)} · Best-of-3`;
    }
    if (agent.id === "voice_sfx") {
      const sc = Number(m.scene_current ?? 0);
      const st = Number(m.scene_total ?? 0);
      if (agent.status === "FIRING" && st > 0) {
        return `Scene ${sc}/${st} · -14 LUFS`;
      }
      return `${String(settings?.tts_voice || m.voice || "AndrewNeural").replace("en-US-", "")} · -14 LUFS`;
    }
    if (agent.id === "motion_engine") {
      const fc = Number(m.frame_current ?? 0);
      const ft = Number(m.frame_total ?? 0);
      const pct = Number(m.percent ?? 0);
      if ((agent.status === "RENDERING" || agent.status === "COMPLETE") && ft > 0) {
        return `${fc}/${ft} (${pct}%)`;
      }
      return `Queue ${queue.active}/${queue.pending} · 30fps`;
    }
    const latest = renders[0];
    if (latest) {
      return `${renders.length} MP4s · ${(latest.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    return `${renders.length} MP4s archived`;
  };

  const hoveredAgentObj = hovered ? agents.find((a) => a.id === hovered.agentId) || null : null;
  const hoveredSubStage =
    hoveredAgentObj && hovered?.satIndex !== null && hovered?.satIndex !== undefined
      ? (hoveredAgentObj.sub_stages || [])[hovered.satIndex] || null
      : null;

  return (
    <div className="w-full h-full flex flex-col overflow-hidden select-none">
      {/* Dedicated Top Live Pipeline Telemetry Bar */}
      <div className="shrink-0 flex justify-center pt-1.5 pb-1 px-2 z-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#060B16]/90 px-3.5 py-1 hairline-border shadow-lg whitespace-nowrap overflow-hidden max-w-full">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              session.active ? "bg-emerald-400 shadow-[0_0_8px_#10B981] animate-pulse" : "bg-slate-500"
            }`}
          />
          <span className="font-mono text-[9.5px] uppercase tracking-[0.11em] text-slate-200">
            {session.active ? "5M NEURAL PIPELINE ONLINE" : "NEURAL PIPELINE STANDBY"}
          </span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[9.5px] text-blue-300 tabular-nums">
            VAULT {unbuiltScripts.length}/{scripts.length} UNBUILT
          </span>
          <span className="text-slate-600">·</span>
          {motionAgent?.status === "RENDERING" && Number(motionMetrics.frame_total ?? 0) > 0 ? (
            <span className="font-mono text-[9.5px] text-rose-300 tabular-nums">
              RENDER {String(motionMetrics.percent ?? 0)}% ({String(motionMetrics.frame_current ?? 0)}/
              {String(motionMetrics.frame_total ?? 0)})
            </span>
          ) : ideaAgent?.status === "FIRING" ? (
            <span className="font-mono text-[9.5px] text-cyan-300 tabular-nums">
              BATCH {String(ideaMetrics.batch_current ?? 0)}/{String(ideaMetrics.batch_total ?? 3)}
            </span>
          ) : (
            <span className="font-mono text-[9.5px] text-slate-300 tabular-nums">
              QUEUE {queue.active} ACT / {queue.pending} PEND
            </span>
          )}
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[9.5px] text-emerald-300 tabular-nums">
            {renders.length} MP4s
          </span>
        </div>
      </div>

      {/* Interactive Deep Neural Network Stage */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

        {/* Interactive Soma & Satellite Hit Targets + Compact Label Plates */}
        {NODE_LAYOUT.map((slot) => {
          const agent = agents.find((a) => a.id === slot.id);
          const center = layout.centers[slot.id];
          const sats = layout.satellites[slot.id] || [];
          if (!agent || !center) return null;

          const isSelected = selectedAgentId === agent.id;
          const isError = agent.status === "ERROR";
          const isBusy = agent.status === "FIRING" || agent.status === "RENDERING";
          const somaDiameter = layout.somaR * 2 + 16;
          const plateW = Math.min(168, Math.max(134, Math.floor(layout.width * 0.21)));

          return (
            <React.Fragment key={slot.id}>
              {/* Clickable Circular Soma Target */}
              <button
                type="button"
                aria-label={`${slot.stageCode} ${agent.short_name} (${agent.status})`}
                onMouseEnter={() => setHovered({ agentId: agent.id, satIndex: null })}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectAgent(isSelected ? null : agent.id)}
                style={{
                  left: `${Math.round(center.x - somaDiameter * 0.5)}px`,
                  top: `${Math.round(center.y - somaDiameter * 0.5)}px`,
                  width: `${somaDiameter}px`,
                  height: `${somaDiameter}px`,
                }}
                className="absolute z-10 rounded-full bg-transparent cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              />

              {/* Compact Operational Label Plate below Soma */}
              <button
                type="button"
                onMouseEnter={() => setHovered({ agentId: agent.id, satIndex: null })}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectAgent(isSelected ? null : agent.id)}
                style={{
                  left: `${Math.round(center.x - plateW * 0.5)}px`,
                  top: `${Math.round(center.y + layout.somaR + 9)}px`,
                  width: `${plateW}px`,
                  borderColor: isError
                    ? "rgba(239, 68, 68, 0.7)"
                    : isSelected || isBusy
                    ? rgba(agent.color, 0.7)
                    : "rgba(148, 163, 184, 0.22)",
                }}
                className="absolute z-10 rounded-xl bg-[#070C1A]/90 backdrop-blur-md border px-2 py-1 text-center shadow-lg transition-colors hover:border-slate-300/45 cursor-pointer"
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span className="font-display text-[10px] font-bold tracking-wider text-slate-100 truncate">
                    {agent.short_name}
                  </span>
                  <span
                    className="text-[8px] font-mono font-bold px-1 py-0.2 rounded uppercase shrink-0"
                    style={{
                      backgroundColor: isError ? "rgba(239,68,68,0.18)" : rgba(agent.color, 0.16),
                      color: isError ? "#FCA5A5" : agent.color,
                    }}
                  >
                    {agent.status}
                  </span>
                </div>
                <div className="text-[9px] font-mono text-slate-300 truncate tabular-nums mt-0.5">
                  {getNodeMetricSummary(agent)}
                  {agent.latency_ms !== null ? ` · ${agent.latency_ms}ms` : ""}
                </div>
              </button>

              {/* 3 Interactive Satellite Sub-Stage Hit Targets */}
              {sats.map((sat) => {
                const sub = (agent.sub_stages || [])[sat.index];
                const hitSize = Math.max(20, layout.satR * 3);
                return (
                  <button
                    key={`${slot.id}-sat-${sat.index}`}
                    type="button"
                    aria-label={sub ? `${sub.name}: ${sub.detail}` : `Sub-stage ${sat.index + 1}`}
                    onMouseEnter={() => setHovered({ agentId: agent.id, satIndex: sat.index })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectAgent(agent.id)}
                    style={{
                      left: `${Math.round(sat.x - hitSize * 0.5)}px`,
                      top: `${Math.round(sat.y - hitSize * 0.5)}px`,
                      width: `${hitSize}px`,
                      height: `${hitSize}px`,
                    }}
                    className="absolute z-10 rounded-full bg-transparent cursor-pointer focus:outline-none"
                  />
                );
              })}
            </React.Fragment>
          );
        })}

        {/* Live Satellite / Soma Hover Detail Pill */}
        {hoveredAgentObj && (
          <div className="pointer-events-none absolute top-2 right-3 z-20 rounded-xl bg-[#060B16]/95 px-3 py-1.5 hairline-border shadow-xl text-[10px] font-mono max-w-[320px]">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: hoveredAgentObj.color }}
              />
              <span className="font-bold text-slate-100 truncate">
                {hoveredSubStage ? hoveredSubStage.name : hoveredAgentObj.name}
              </span>
              <span className="text-slate-500">
                ({hoveredSubStage ? hoveredSubStage.status : hoveredAgentObj.status})
              </span>
            </div>
            <div className="text-slate-300 truncate mt-0.5">
              {hoveredSubStage ? hoveredSubStage.detail : hoveredAgentObj.telemetry}
            </div>
          </div>
        )}

        {/* Operational Node Inspector Drawer */}
        {selectedAgent && (
          <AgentInspectorDrawer
            agent={selectedAgent}
            queue={queue}
            timers={timers}
            scripts={scripts}
            renders={renders}
            settings={settings}
            triggeringIdea={triggeringIdea}
            triggeringJudge={triggeringJudge}
            onClose={() => onSelectAgent(null)}
            onTriggerIdea={onTriggerIdea}
            onTriggerJudge={onTriggerJudge}
            onRenderScript={onRenderScript}
            onNavigateTab={onNavigateTab}
          />
        )}
      </div>
    </div>
  );
};

interface InspectorProps {
  agent: AgentState;
  queue: QueueState;
  timers: TimerState;
  scripts: ScriptRecord[];
  renders: RenderRecord[];
  settings: SettingsData | null;
  triggeringIdea: boolean;
  triggeringJudge: boolean;
  onClose: () => void;
  onTriggerIdea: () => Promise<void>;
  onTriggerJudge: () => Promise<void>;
  onRenderScript: (scriptId: string) => Promise<void>;
  onNavigateTab: (tab: ActiveTab) => void;
}

const AgentInspectorDrawer: React.FC<InspectorProps> = ({
  agent,
  queue,
  timers,
  scripts,
  renders,
  settings,
  triggeringIdea,
  triggeringJudge,
  onClose,
  onTriggerIdea,
  onTriggerJudge,
  onRenderScript,
  onNavigateTab,
}) => {
  const m = (agent.metrics || {}) as Record<string, unknown>;
  const subStages: SubStageState[] =
    agent.sub_stages && agent.sub_stages.length > 0
      ? agent.sub_stages
      : agent.sub_nodes.map((n) => ({ name: n, status: "STANDBY", detail: "Standby" }));

  const unbuiltScripts = scripts.filter((s) => s.status === "unbuilt");
  const builtCount = scripts.filter((s) => s.status === "built").length;
  const candidateScores = (Array.isArray(m.candidate_scores) ? m.candidate_scores : []) as CandidateScore[];
  const latestRender = renders[0] || null;
  const scoringMode = typeof m.scoring_mode === "string" ? m.scoring_mode : null;
  const totalPipelineMs = typeof m.total_pipeline_ms === "number" ? m.total_pipeline_ms : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="absolute bottom-20 left-1/2 -translate-x-1/2 w-[min(720px,calc(100%-24px))] z-30 rounded-2xl bg-[#070D1D]/96 backdrop-blur-xl p-4 shadow-2xl border transition-all max-h-[60vh] overflow-y-auto"
      style={{ borderColor: `${agent.color}60` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{
              backgroundColor: agent.color,
              boxShadow: `0 0 12px ${agent.color}`,
            }}
          />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-slate-100 truncate">{agent.name}</h3>
            <p className="text-xs text-slate-400">{agent.role}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase"
            style={{ backgroundColor: `${agent.color}20`, color: agent.color }}
          >
            {agent.status}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agent inspector"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Real Timing & Telemetry Metrics */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
        <div className="rounded-lg bg-[#04070F]/85 px-2.5 py-1.5 hairline-border flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-400">Last Run:</span>
          <span className="text-slate-200 truncate">
            {agent.last_run ? new Date(agent.last_run).toLocaleTimeString() : "Never"}
          </span>
        </div>
        <div className="rounded-lg bg-[#04070F]/85 px-2.5 py-1.5 hairline-border flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-400">Latency:</span>
          <span className="text-slate-200 tabular-nums">
            {agent.latency_ms !== null ? `${agent.latency_ms} ms` : "—"}
          </span>
        </div>
        <div className="rounded-lg bg-[#04070F]/85 px-2.5 py-1.5 hairline-border flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-400">Live:</span>
          <span className="text-slate-200 truncate">{agent.telemetry}</span>
        </div>
      </div>

      {/* Real Sub-Stage Status Grid */}
      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
        {subStages.map((st) => (
          <div key={st.name} className="rounded-xl bg-[#050914]/90 p-2.5 hairline-border space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-display font-semibold text-slate-200 truncate">
                {st.name}
              </span>
              {st.status === "ACTIVE" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: agent.color }} />
              ) : st.status === "DONE" ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: agent.color }} />
              ) : (
                <span className="text-[9px] font-mono text-slate-500 uppercase">{st.status}</span>
              )}
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate tabular-nums">{st.detail}</div>
            {typeof st.progress === "number" && (
              <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, Math.round(st.progress * 100)))}%`,
                    backgroundColor: agent.color,
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Agent-Specific Operational Controls & Live Data */}
      <div className="mt-2.5 rounded-xl bg-[#050914]/90 p-3 hairline-border">
        {agent.id === "idea_generator" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-slate-300 space-y-0.5">
              <div>
                Batch Progress:{" "}
                <span className="text-[#00E5FF] font-bold">
                  {String(m.batch_current ?? 0)}/{String(m.batch_total ?? 3)} scripts
                </span>{" "}
                · Next cycle in <span className="tabular-nums">{formatMMSS(timers.next_script_sec)}</span>
              </div>
              {Boolean(m.last_title) && (
                <div className="text-[11px] text-slate-400">
                  Latest: <span className="text-slate-200">{String(m.last_title)}</span> (
                  {String(m.last_source ?? "FALLBACK")})
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={triggeringIdea}
              onClick={onTriggerIdea}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/45 text-xs font-display font-bold uppercase tracking-wider hover:bg-[#00E5FF]/25 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {triggeringIdea ? "Generating 3x..." : "Generate 3-Script Batch"}
            </button>
          </div>
        )}

        {agent.id === "script_vault" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono text-slate-300 tabular-nums">
                {scripts.length} total · <span className="text-blue-300">{unbuiltScripts.length} unbuilt</span> ·{" "}
                <span className="text-emerald-300">{builtCount} built</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("vault")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6]/20 text-blue-300 border border-[#3B82F6]/45 text-xs font-semibold hover:bg-[#3B82F6]/30"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Script Vault
              </button>
            </div>
            {unbuiltScripts.length > 0 && (
              <div className="space-y-1.5">
                {unbuiltScripts.slice(0, 3).map((sc) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#0B1120]/80 px-2.5 py-1.5 hairline-border text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-200 truncate block">{sc.title}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Hook {sc.hook_score}/100 · {sc.scenes.length} scenes · ~{sc.est_duration_sec}s
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRenderScript(sc.id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40 text-[11px] font-mono font-bold hover:bg-[#00E5FF]/25 shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Render
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {agent.id === "judge_selector" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono text-slate-300 flex items-center gap-2">
                <span>
                  Next Best-of-3 evaluation in{" "}
                  <span className="text-purple-300 tabular-nums">{formatMMSS(timers.next_judge_sec)}</span>
                </span>
                {scoringMode && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-400/30">
                    MODE: {scoringMode}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={triggeringJudge}
                onClick={onTriggerJudge}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#A855F7]/20 text-purple-200 border border-[#A855F7]/45 text-xs font-display font-bold uppercase tracking-wider hover:bg-[#A855F7]/30 disabled:opacity-50"
              >
                <Crown className="w-3.5 h-3.5" />
                {triggeringJudge ? "Judging..." : "Run Best-of-3 Judge"}
              </button>
            </div>
            {candidateScores.length > 0 && (
              <div className="space-y-1">
                {candidateScores.map((cs) => (
                  <div
                    key={cs.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-mono border ${
                      cs.winner
                        ? "bg-purple-500/15 border-purple-400/50 text-purple-100"
                        : "bg-[#0B1120]/70 border-slate-400/15 text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {cs.winner && <Crown className="w-3 h-3 text-purple-300 shrink-0" />}
                      <span className="truncate">{cs.title}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-400">
                      H:{cs.hook_score} · C:{cs.contrarian_score} · V:{cs.visual_score} ·{" "}
                      <strong className="text-slate-100">{cs.total}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {agent.id === "voice_sfx" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-slate-300 space-y-0.5">
              <div>
                Voice: <span className="text-amber-300">{settings?.tts_voice || String(m.voice ?? "en-US-AndrewNeural")}</span>{" "}
                ({settings?.tts_rate || String(m.rate ?? "+8%")})
              </div>
              <div className="text-[11px] text-slate-400">
                Bed: {settings?.music_track || String(m.music_track ?? "default_bed.wav")} (
                {settings?.music_volume_db ?? -16} dB) · Master: -14 LUFS
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("settings")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F59E0B]/15 text-amber-300 border border-[#F59E0B]/45 text-xs font-semibold hover:bg-[#F59E0B]/25"
            >
              <Sliders className="w-3.5 h-3.5" />
              Audio Settings
            </button>
          </div>
        )}

        {agent.id === "motion_engine" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-slate-300 tabular-nums">
                Queue: {queue.active} active · {queue.pending} pending · 1080×1920 @ 30fps
              </span>
              {unbuiltScripts.length > 0 && queue.active === 0 && (
                <button
                  type="button"
                  onClick={() => onRenderScript(unbuiltScripts[0].id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F43F5E]/20 text-rose-200 border border-[#F43F5E]/45 text-xs font-semibold hover:bg-[#F43F5E]/30"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Render Top Unbuilt
                </button>
              )}
            </div>
            {Number(m.frame_total ?? 0) > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span className="truncate">{String(m.script_title ?? "Active Render")}</span>
                  <span>
                    {String(m.frame_current ?? 0)} / {String(m.frame_total ?? 0)} frames (
                    {String(m.percent ?? 0)}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#F43F5E] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, Number(m.percent ?? 0)))}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {agent.id === "renders_vault" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-slate-300 space-y-0.5 min-w-0">
              <div>
                Archived: <span className="text-emerald-300 font-bold">{renders.length} MP4s</span>
                {totalPipelineMs !== null && (
                  <span className="text-[11px] text-slate-400 ml-2">
                    · Last pipeline {(totalPipelineMs / 1000).toFixed(1)}s
                  </span>
                )}
              </div>
              {latestRender ? (
                <div className="text-[11px] text-slate-400 truncate">
                  Latest: <span className="text-slate-200">{latestRender.title}</span> ·{" "}
                  {latestRender.origin} · {latestRender.duration_sec.toFixed(1)}s ·{" "}
                  {(latestRender.file_size_bytes / (1024 * 1024)).toFixed(2)} MB
                </div>
              ) : (
                <div className="text-[11px] text-slate-500">No completed MP4s yet.</div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {latestRender && (
                <a
                  href={`/api/renders/${latestRender.id}/download`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981]/15 text-emerald-300 border border-[#10B981]/45 text-xs font-semibold hover:bg-[#10B981]/25"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Latest
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab("renders")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 border border-slate-600/35 text-xs font-semibold hover:bg-slate-700"
              >
                <Film className="w-3.5 h-3.5 text-emerald-400" />
                Open Gallery
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real SQLite Event Logs */}
      <div className="mt-2.5 max-h-24 overflow-y-auto rounded-lg bg-[#04070F]/90 p-2 hairline-border font-mono text-[11px] space-y-1">
        {agent.logs.length === 0 ? (
          <div className="text-slate-500">No events recorded yet.</div>
        ) : (
          agent.logs.slice(0, 6).map((log, i) => (
            <div key={i} className="flex items-center gap-2 text-slate-300">
              <span className="text-slate-500 shrink-0">
                {new Date(log.created_at).toLocaleTimeString()}
              </span>
              <span className="text-[10px] font-bold px-1 rounded" style={{ color: agent.color }}>
                [{log.level}]
              </span>
              <span className="truncate">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
