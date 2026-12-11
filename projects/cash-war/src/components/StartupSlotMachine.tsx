"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Crown } from "lucide-react";

type ReelState = "idle" | "spinning" | "locked";

interface CoinParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  spinSpeed: number;
  tilt: number;
  alpha: number;
  bounces: number;
}

const SPIN_SYMBOLS = [
  { top: "777", sub: "JACKPOT", accent: "text-amber-300" },
  { top: "£££", sub: "CASH", accent: "text-emerald-300" },
  { top: "👑", sub: "CROWN", accent: "text-yellow-300" },
  { top: "777", sub: "WAR", accent: "text-amber-400" },
  { top: "£1K", sub: "STACK", accent: "text-sky-300" },
  { top: "£££", sub: "JACKPOT", accent: "text-amber-200" },
];

const JACKPOT_TARGETS = [
  { top: "777", sub: "JACKPOT" },
  { top: "£££", sub: "JACKPOT" },
  { top: "777", sub: "JACKPOT" },
];

export function StartupSlotMachine() {
  const [visible, setVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);
  const [reels, setReels] = useState<[ReelState, ReelState, ReelState]>([
    "idle",
    "idle",
    "idle",
  ]);
  const [reelFlash, setReelFlash] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [jackpotHit, setJackpotHit] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const machineRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);

  const dismissIntro = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      setVisible(false);
    }, 520);
  }, []);

  const launchCoinBurst = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rect = machineRef.current?.getBoundingClientRect();
    const originX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const originY = rect
      ? rect.bottom - Math.min(34, rect.height * 0.14)
      : window.innerHeight * 0.62;

    const coins: CoinParticle[] = [];
    const spawnBatch = (count: number, boostVy = 0) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.15;
        const speed = (6.5 + Math.random() * 11.5) * (window.innerWidth < 640 ? 0.8 : 1.05);
        coins.push({
          x: originX + (Math.random() - 0.5) * 90,
          y: originY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed * 1.35 + (Math.random() - 0.5) * 4,
          vy: Math.sin(angle) * speed - 3.5 - boostVy + (Math.random() - 0.5) * 3,
          radius: 11 + Math.random() * 10,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: 0.14 + Math.random() * 0.22,
          tilt: (Math.random() - 0.5) * 0.5,
          alpha: 1,
          bounces: 0,
        });
      }
    };

    // Initial massive eruption + sustained 2-second fountain waves
    spawnBatch(110, 2);
    const wave1 = window.setTimeout(() => spawnBatch(65, 1.5), 260);
    const wave2 = window.setTimeout(() => spawnBatch(55, 0.8), 620);
    const wave3 = window.setTimeout(() => spawnBatch(40, 0.2), 1020);

    const startTime = performance.now();

    const drawCoin = (c: CoinParticle) => {
      const scaleX = Math.max(0.22, Math.abs(Math.cos(c.spin)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.alpha));
      ctx.translate(c.x, c.y);
      ctx.rotate(c.tilt);
      ctx.scale(scaleX, 1);

      // Outer rim
      const grad = ctx.createRadialGradient(
        -c.radius * 0.3,
        -c.radius * 0.3,
        c.radius * 0.1,
        0,
        0,
        c.radius
      );
      grad.addColorStop(0, "#FFF6B8");
      grad.addColorStop(0.35, "#F9C74F");
      grad.addColorStop(0.78, "#D98A16");
      grad.addColorStop(1, "#8A4F04");

      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = "#FFE58F";
      ctx.stroke();

      // Inner coin ring
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 0.74, 0, Math.PI * 2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = "rgba(120, 65, 4, 0.55)";
      ctx.stroke();

      // Embossed £ symbol
      ctx.fillStyle = "#6B3A00";
      ctx.font = `900 ${Math.round(c.radius * 1.05)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("£", 0, 1);

      ctx.restore();
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const floorY = window.innerHeight - 16;
      for (const c of coins) {
        c.vy += 0.44;
        c.vx *= 0.994;
        c.x += c.vx;
        c.y += c.vy;
        c.spin += c.spinSpeed;

        if (c.y + c.radius > floorY && c.vy > 0) {
          if (c.bounces < 2) {
            c.y = floorY - c.radius;
            c.vy = -c.vy * (0.48 - c.bounces * 0.14);
            c.vx *= 0.86;
            c.bounces += 1;
          }
        }

        if (elapsed > 1750) {
          c.alpha -= 0.032;
        }

        if (c.alpha > 0.02 && c.y < window.innerHeight + 80) {
          drawCoin(c);
        }
      }

      if (elapsed < 2600 && !dismissedRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(wave1);
      window.clearTimeout(wave2);
      window.clearTimeout(wave3);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    let cleanupCoins: (() => void) | undefined;

    const timers: number[] = [];

    // 1. Pull the mechanical lever all the way down smoothly
    timers.push(
      window.setTimeout(() => {
        setLeverPulled(true);
      }, 90)
    );

    // 2. Start spinning all 3 reels rapidly
    timers.push(
      window.setTimeout(() => {
        setReels(["spinning", "spinning", "spinning"]);
      }, 300)
    );

    // Release lever spring back up
    timers.push(
      window.setTimeout(() => {
        setLeverPulled(false);
      }, 680)
    );

    // 3. Staggered Jackpot hits: Left -> Middle -> Right
    timers.push(
      window.setTimeout(() => {
        setReels(["locked", "spinning", "spinning"]);
        setReelFlash([true, false, false]);
      }, 1050)
    );

    timers.push(
      window.setTimeout(() => {
        setReels(["locked", "locked", "spinning"]);
        setReelFlash([true, true, false]);
      }, 1500)
    );

    timers.push(
      window.setTimeout(() => {
        setReels(["locked", "locked", "locked"]);
        setReelFlash([true, true, true]);
        setJackpotHit(true);
        cleanupCoins = launchCoinBurst();
      }, 1950)
    );

    // 4. After ~2 seconds of coin shower, smoothly fade to reveal dashboard
    timers.push(
      window.setTimeout(() => {
        dismissIntro();
      }, 4100)
    );

    return () => {
      for (const id of timers) window.clearTimeout(id);
      if (cleanupCoins) cleanupCoins();
    };
  }, [dismissIntro, launchCoinBurst]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cash War Startup Intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#05070d] px-4 transition-all duration-500 ease-out ${
        fadingOut ? "pointer-events-none scale-[1.03] opacity-0" : "opacity-100"
      }`}
    >
      {/* Ambient theatrical spotlight backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(245, 185, 66, 0.16) 0%, rgba(56, 189, 248, 0.06) 35%, rgba(5, 7, 13, 0.98) 72%)",
        }}
      />

      {/* Skip button */}
      <button
        type="button"
        onClick={dismissIntro}
        className="absolute right-4 top-4 z-30 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-md transition hover:border-amber-400/50 hover:bg-amber-400/10 hover:text-amber-200 sm:right-6 sm:top-6"
      >
        Skip
      </button>

      {/* Top Branding */}
      <div className="relative z-10 mb-3 text-center sm:mb-7">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300 sm:px-3 sm:text-[11px] sm:tracking-[0.22em]">
          <Crown className="h-3.5 w-3.5 text-amber-300" />
          Luke vs. Dylan • £ GBP Arena
        </div>
        <h1 className="font-display bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-3xl font-black uppercase tracking-[0.14em] text-transparent drop-shadow-[0_0_25px_rgba(245,185,66,0.35)] sm:text-6xl">
          CASH WAR
        </h1>
      </div>

      {/* Slot Machine + Mechanical Lever Container */}
      <div
        ref={machineRef}
        className="relative z-10 flex items-center justify-center pl-3 sm:pl-4"
      >
        {/* Main Cabinet */}
        <div
          className={`relative w-[min(260px,calc(100vw-72px))] rounded-[28px] border-2 p-3.5 shadow-2xl transition-all duration-300 sm:w-[430px] sm:p-5 ${
            jackpotHit
              ? "border-amber-300 bg-gradient-to-b from-[#231b0d] via-[#121624] to-[#0a0d16] shadow-[0_0_70px_rgba(245,185,66,0.45)]"
              : "border-amber-500/45 bg-gradient-to-b from-[#1a1d2c] via-[#0e1320] to-[#080b13] shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
          }`}
        >
          {/* Top Marquee Lights + Jackpot Readout */}
          <div className="mb-3 rounded-2xl border border-amber-400/30 bg-[#070a12] px-3 py-2 sm:mb-4 sm:px-4 sm:py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-1 px-1">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className={`h-2 w-2 rounded-full ${
                    jackpotHit
                      ? "marquee-bulb-fast bg-amber-300 shadow-[0_0_10px_#fcd34d]"
                      : "marquee-bulb bg-amber-400/80 shadow-[0_0_6px_rgba(245,185,66,0.6)]"
                  }`}
                />
              ))}
            </div>
            <div className="text-center">
              <span
                className={`font-display text-xs font-extrabold uppercase tracking-[0.28em] sm:text-sm ${
                  jackpotHit
                    ? "text-amber-300 drop-shadow-[0_0_12px_rgba(252,211,77,0.9)]"
                    : "text-amber-200/80"
                }`}
              >
                {jackpotHit ? "★ JACKPOT HIT! ★" : "SPINNING FOR JACKPOT"}
              </span>
            </div>
          </div>

          {/* 3-Reel Window */}
          <div className="relative grid grid-cols-3 gap-2 rounded-2xl border border-amber-500/40 bg-[#05070d] p-2.5 shadow-[inset_0_8px_22px_rgba(0,0,0,0.95)] sm:gap-3 sm:p-3.5">
            {/* Payline center laser */}
            <div
              className={`pointer-events-none absolute inset-x-2 top-1/2 z-20 h-[2px] -translate-y-1/2 transition-opacity duration-300 ${
                jackpotHit
                  ? "bg-gradient-to-r from-transparent via-amber-300 to-transparent opacity-100 shadow-[0_0_14px_#fcd34d]"
                  : "bg-gradient-to-r from-transparent via-amber-400/35 to-transparent opacity-70"
              }`}
            />

            {[0, 1, 2].map((reelIdx) => {
              const state = reels[reelIdx];
              const flashed = reelFlash[reelIdx];
              const target = JACKPOT_TARGETS[reelIdx];

              return (
                <div
                  key={reelIdx}
                  className={`relative h-[96px] overflow-hidden rounded-xl border transition-all duration-200 sm:h-[126px] ${
                    flashed
                      ? "scale-[1.03] border-amber-300 bg-gradient-to-b from-amber-950/60 via-[#151c2e] to-amber-950/60 shadow-[0_0_24px_rgba(245,185,66,0.55)]"
                      : "border-white/10 bg-gradient-to-b from-[#0b0f1b] via-[#151c2e] to-[#0b0f1b]"
                  }`}
                >
                  {/* Glass curvature shading */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-black/75 to-transparent" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-black/75 to-transparent" />

                  {state === "spinning" ? (
                    <div className="reel-strip-spinning flex flex-col">
                      {[...SPIN_SYMBOLS, ...SPIN_SYMBOLS].map((sym, i) => (
                        <div
                          key={i}
                          className="flex h-[96px] shrink-0 flex-col items-center justify-center sm:h-[126px]"
                        >
                          <span
                            className={`font-display text-2xl font-black tracking-tight sm:text-3xl ${sym.accent}`}
                          >
                            {sym.top}
                          </span>
                          <span className="text-[9px] font-bold tracking-[0.2em] text-slate-400 sm:text-[10px]">
                            {sym.sub}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : state === "locked" ? (
                    <div className="flex h-full flex-col items-center justify-center animate-[pulse_0.4s_ease-out_1]">
                      <span className="font-display bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-2xl font-black tracking-tight text-transparent drop-shadow-[0_0_12px_rgba(252,211,77,0.75)] sm:text-4xl">
                        {target.top}
                      </span>
                      <span className="mt-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[8px] font-extrabold tracking-[0.18em] text-amber-200 sm:text-[10px]">
                        {target.sub}
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center opacity-70">
                      <span className="font-display text-2xl font-black text-slate-300 sm:text-3xl">
                        {target.top}
                      </span>
                      <span className="mt-1 text-[8px] font-bold tracking-[0.2em] text-slate-500 sm:text-[10px]">
                        READY
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Coin Payout Chute */}
          <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#060911] px-3 py-2 sm:mt-4 sm:px-4">
            <div className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  jackpotHit ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-amber-400"
                }`}
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {jackpotHit ? "PAYOUT ACTIVE" : "GBP ARENA"}
              </span>
            </div>
            <div className="h-3 w-24 rounded-full border border-amber-400/25 bg-black/80 shadow-inner sm:w-36" />
          </div>
        </div>

        {/* Mechanical Lever on the Right Side */}
        <div
          aria-hidden="true"
          className="relative -ml-0.5 flex h-[160px] w-9 items-center sm:h-[225px] sm:w-14"
        >
          {/* Side mounting bracket */}
          <div className="h-14 w-3.5 rounded-r-xl border border-l-0 border-amber-400/40 bg-gradient-to-r from-slate-700 to-slate-500 shadow-lg sm:h-16 sm:w-4" />

          {/* Lever pivot & arm */}
          <div className="relative h-full flex-1">
            {/* Pivot housing */}
            <div className="absolute left-0 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-amber-300/50 bg-gradient-to-br from-slate-300 via-slate-500 to-slate-800 shadow-md" />

            {/* Rotating/Pulling Arm */}
            <div
              className="absolute left-2.5 top-1/2 origin-bottom transition-transform duration-500 ease-in-out"
              style={{
                height: "84px",
                marginTop: "-84px",
                transform: leverPulled
                  ? "rotateX(148deg) scaleY(0.92)"
                  : "rotateX(0deg) scaleY(1)",
              }}
            >
              {/* Metallic shaft */}
              <div className="mx-auto h-full w-2.5 rounded-full bg-gradient-to-r from-slate-300 via-white to-slate-500 shadow-[0_0_10px_rgba(255,255,255,0.2)] sm:w-3" />
              {/* Glossy red-gold lever knob */}
              <div
                className={`absolute -left-3 -top-4 h-8 w-8 rounded-full border-2 border-amber-200/80 shadow-[0_0_18px_rgba(239,68,68,0.6)] transition-colors sm:-left-3.5 sm:-top-5 sm:h-10 sm:w-10 ${
                  leverPulled
                    ? "bg-gradient-to-br from-amber-300 via-amber-500 to-red-600"
                    : "bg-gradient-to-br from-rose-400 via-red-600 to-red-900"
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Gold Coin Burst Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-20"
      />

      {/* Copyright Line fixed near bottom */}
      <p className="pointer-events-none fixed bottom-3 left-1/2 z-30 -translate-x-1/2 text-xs font-medium tracking-[0.14em] text-slate-400/85 sm:bottom-5">
        © Chief Logic
      </p>
    </div>
  );
}
