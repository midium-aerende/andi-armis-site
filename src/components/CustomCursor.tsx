import { useEffect, useRef } from "react";

// ─── Tuning ────────────────────────────────────────────────────────────────
const TRAIL_LIFE = 240; // ms a trail point lives
const TRAIL_MAX_POINTS = 64;
const ANGLE_SMOOTHING = 70; // ms time-constant for rotation easing (lower = snappier)
const VEL_SMOOTHING = 45; // ms time-constant for velocity smoothing
const MIN_TURN_SPEED = 0.12; // px/ms needed before the pointer re-orients
const MAGNET_STRENGTH = 0.22; // how much the cursor is pulled toward hovered targets
const RED = "220, 38, 38";

const INTERACTIVE =
  'button, a, select, label[for], summary, [role="button"], [data-cursor="pointer"], .cursor-pointer';
const TEXT_FIELD =
  'textarea, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="range"])';

type Mode = "default" | "hover" | "text";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
  s: number; // speed px/ms at that point
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
}

const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

export default function CustomCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const arrowFillRef = useRef<SVGPathElement | null>(null);
  const coreRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    // Touch / coarse pointers keep the native behaviour
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const root = rootRef.current!;
    const arrow = arrowRef.current!;
    const ring = ringRef.current!;
    const beam = beamRef.current!;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.documentElement.classList.add("custom-cursor-active");

    // ─── State (all mutable refs, no React re-render) ──────────────────────
    const mouse = { x: -200, y: -200 };
    const pos = { x: -200, y: -200 }; // rendered position (incl. magnet)
    const last = { x: -200, y: -200 };
    const vel = { x: 0, y: 0 };
    let angle = 0;
    let scaleBoost = 1; // eased hover/click scale
    let visible = false;
    let pressed = false;
    let mode: Mode = "default";
    let target: HTMLElement | null = null;
    let lastFrame = performance.now();
    let hadContent = false;
    const trail: TrailPoint[] = [];
    const sparks: Spark[] = [];

    // ─── Canvas sizing (HiDPI-sharp) ───────────────────────────────────────
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // ─── Hover detection ───────────────────────────────────────────────────
    const setMode = (m: Mode) => {
      if (m === mode) return;
      mode = m;
      root.dataset.mode = m;
      const hot = m === "hover";
      arrowFillRef.current?.setAttribute("fill", hot ? "#B32626" : "#FFFFFF");
      coreRef.current?.setAttribute("fill", hot ? "#FFFFFF" : "#B32626");
    };

    const updateTarget = (el: Element | null) => {
      const h = el as HTMLElement | null;
      const text = h?.closest(TEXT_FIELD) as HTMLElement | null;
      const link = text ? null : (h?.closest(INTERACTIVE) as HTMLElement | null);
      target = link;
      setMode(text ? "text" : link ? "hover" : "default");
    };

    // ─── Events ────────────────────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!visible) {
        visible = true;
        pos.x = last.x = mouse.x;
        pos.y = last.y = mouse.y;
        root.style.opacity = "1";
        canvas.style.opacity = "1";
      }
      updateTarget(e.target as Element);
    };

    const onScroll = () => {
      if (visible) updateTarget(document.elementFromPoint(mouse.x, mouse.y));
    };

    const onDown = () => {
      pressed = true;
      spawnRipple();
      if (!reduceMotion) spawnSparks();
    };
    const onUp = () => (pressed = false);

    const onLeave = () => {
      visible = false;
      root.style.opacity = "0";
      canvas.style.opacity = "0";
      trail.length = 0;
    };

    // ─── Click feedback ────────────────────────────────────────────────────
    const spawnRipple = () => {
      const r = document.createElement("div");
      r.className = "cursor-ripple";
      root.appendChild(r);
      r.addEventListener("animationend", () => r.remove(), { once: true });
    };

    const spawnSparks = () => {
      const now = performance.now();
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
        const sp = 0.35 + Math.random() * 0.45;
        sparks.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          born: now,
          life: 260 + Math.random() * 160,
        });
      }
    };

    // ─── Trail rendering ───────────────────────────────────────────────────
    const strokePass = (
      pts: TrailPoint[],
      now: number,
      widthOf: (w: number) => number,
      color: (a: number) => string
    ) => {
      const n = pts.length;
      for (let i = 1; i < n - 1; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const life = 1 - (now - p1.t) / TRAIL_LIFE;
        if (life <= 0) continue;
        const along = i / (n - 1); // 0 = tail, 1 = head
        const taper = Math.pow(along, 1.4) * life;
        const base = 1.2 + Math.min(p1.s * 2.2, 3.2); // faster = thicker blade
        const w = widthOf(base * taper);
        if (w < 0.15) continue;

        ctx.beginPath();
        ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
        ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
        ctx.lineWidth = w;
        ctx.strokeStyle = color(taper);
        ctx.stroke();
      }
    };

    const drawTrail = (now: number) => {
      while (trail.length && now - trail[0].t > TRAIL_LIFE) trail.shift();
      if (trail.length < 3) return false;

      // Bridge the gap from the last point to the live cursor head
      const pts = [...trail, { x: pos.x, y: pos.y, t: now, s: trail[trail.length - 1].s }];

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = "lighter";
      // 1. Soft outer bloom
      strokePass(pts, now, (w) => w * 5, (a) => `rgba(${RED}, ${0.07 * a})`);
      // 2. Inner glow
      strokePass(pts, now, (w) => w * 2.2, (a) => `rgba(255, 60, 60, ${0.22 * a})`);
      ctx.globalCompositeOperation = "source-over";
      // 3. Blade body
      strokePass(pts, now, (w) => w, (a) => `rgba(${RED}, ${0.95 * a})`);
      // 4. White-hot core
      strokePass(pts, now, (w) => w * 0.35, (a) => `rgba(255, 236, 236, ${0.9 * a})`);
      return true;
    };

    const drawSparks = (now: number, dt: number) => {
      if (!sparks.length) return false;
      ctx.lineCap = "round";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const k = (now - s.born) / s.life;
        if (k >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const drag = Math.pow(0.992, dt);
        s.vx *= drag;
        s.vy *= drag;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const a = 1 - k;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 16, s.y - s.vy * 16);
        ctx.lineWidth = 1.4 * a + 0.3;
        ctx.strokeStyle = `rgba(255, ${80 + 150 * a}, ${80 + 150 * a}, ${a})`;
        ctx.stroke();
      }
      return true;
    };

    // ─── Main loop ─────────────────────────────────────────────────────────
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(Math.max(now - lastFrame, 1), 50);
      lastFrame = now;

      // Magnetic pull toward small interactive targets
      let tx = mouse.x;
      let ty = mouse.y;
      if (mode === "hover" && target) {
        const r = target.getBoundingClientRect();
        if (r.width < 420 && r.height < 140) {
          tx += (r.left + r.width / 2 - mouse.x) * MAGNET_STRENGTH;
          ty += (r.top + r.height / 2 - mouse.y) * MAGNET_STRENGTH;
        }
      }
      const follow = mode === "hover" ? ease(dt, 28) : 1; // instant when free, silky when magnetised
      pos.x += (tx - pos.x) * follow;
      pos.y += (ty - pos.y) * follow;

      // Smoothed velocity (px/ms)
      const k = ease(dt, VEL_SMOOTHING);
      vel.x += ((pos.x - last.x) / dt - vel.x) * k;
      vel.y += ((pos.y - last.y) / dt - vel.y) * k;
      const speed = Math.hypot(vel.x, vel.y);
      const moved = Math.hypot(pos.x - last.x, pos.y - last.y);
      last.x = pos.x;
      last.y = pos.y;

      // Orientation: point along the travel direction, shortest-arc easing
      if (speed > MIN_TURN_SPEED) {
        const targetAngle = (Math.atan2(vel.y, vel.x) * 180) / Math.PI + 90;
        let diff = targetAngle - angle;
        diff = ((((diff + 180) % 360) + 360) % 360) - 180;
        // turn faster when moving faster
        angle += diff * ease(dt, ANGLE_SMOOTHING / (1 + speed * 0.8));
      }

      // Squash & stretch along travel direction
      const stretch = reduceMotion ? 0 : Math.min(speed * 0.18, 0.38);
      const wantScale = (pressed ? 0.78 : 1) * (mode === "hover" ? 0.82 : 1);
      scaleBoost += (wantScale - scaleBoost) * ease(dt, 60);

      root.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      arrow.style.transform =
        `translate(-50%, -50%) rotate(${angle}deg) ` +
        `scale(${scaleBoost * (1 - stretch * 0.4)}, ${scaleBoost * (1 + stretch)})`;
      arrow.style.opacity = mode === "text" ? "0" : "1";
      ring.style.transform = `translate(-50%, -50%) scale(${mode === "hover" ? (pressed ? 0.85 : 1) : 0.3})`;
      ring.style.opacity = mode === "hover" ? "1" : "0";
      beam.style.opacity = mode === "text" ? "1" : "0";

      // Trail sampling
      if (visible && !reduceMotion && moved > 0.4) {
        trail.push({ x: pos.x, y: pos.y, t: now, s: speed });
        if (trail.length > TRAIL_MAX_POINTS) trail.shift();
      }

      // Draw only when there is something to draw (or to clear)
      const hasContent = trail.length > 0 || sparks.length > 0;
      if (hasContent || hadContent) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        const a = drawTrail(now);
        const b = drawSparks(now, dt);
        hadContent = a || b || hasContent;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <>
      <canvas
        id="custom-cursor-trail"
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[9998] select-none opacity-0 transition-opacity duration-300"
      />

      <div
        id="custom-interactive-cursor"
        ref={rootRef}
        data-mode="default"
        className="pointer-events-none fixed top-0 left-0 z-[9999] select-none opacity-0 transition-opacity duration-200"
        style={{ transform: "translate3d(-200px, -200px, 0)" }}
      >
        {/* Hover ring (targets) */}
        <div
          ref={ringRef}
          className="absolute top-0 left-0 h-11 w-11 rounded-full border border-samurai-red/80 bg-samurai-red/10 opacity-0"
          style={{
            transform: "translate(-50%, -50%) scale(0.3)",
            transition:
              "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease",
          }}
        />

        {/* Text-field beam */}
        <div
          ref={beamRef}
          className="absolute top-0 left-0 h-6 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-samurai-red opacity-0 transition-opacity duration-150"
        />

        {/* Directional kunai pointer */}
        <div
          ref={arrowRef}
          className="absolute top-0 left-0 transition-opacity duration-150"
          style={{ transform: "translate(-50%, -50%)" }}
        >
          <svg width="22" height="26" viewBox="0 0 22 26" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              ref={arrowFillRef}
              d="M11 1L19.5 18.5L11 15L2.5 18.5L11 1Z"
              fill="#FFFFFF"
              stroke="#B32626"
              strokeWidth="1.6"
              strokeLinejoin="round"
              style={{ transition: "fill 0.2s ease" }}
            />
            <circle ref={coreRef} cx="11" cy="12" r="2" fill="#B32626" style={{ transition: "fill 0.2s ease" }} />
          </svg>
        </div>
      </div>
    </>
  );
}
