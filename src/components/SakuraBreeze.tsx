import { useEffect, useRef } from "react";

/**
 * Discreet sakura petals carried by a soft breeze, with occasional gusts.
 * Sits behind all content (pointer-events: none), theme-coloured and faint.
 */

// ─── Tuning ────────────────────────────────────────────────────────────────
const DENSITY = 1 / 42000; // petals per px² of viewport
const MAX_PETALS = 38;
const BASE_WIND = 0.32; // px/frame drift to the right
const GUST_EVERY: [number, number] = [6000, 12000]; // ms between gusts
const GUST_LENGTH = 2800; // ms
const GUST_STRENGTH = 1.7;
const MOUSE_RADIUS = 120;

// Theme palette: samurai red → soft blossom pink
const COLORS = ["179, 38, 38", "205, 70, 80", "232, 140, 155", "245, 190, 200"];

interface Petal {
  x: number;
  y: number;
  size: number;
  depth: number; // 0.4 (far) → 1 (near)
  fall: number;
  rot: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  swayPhase: number;
  swayFreq: number;
  color: string;
  alpha: number;
  pushX: number;
  pushY: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function makePetal(w: number, h: number, initial: boolean): Petal {
  const depth = rand(0.4, 1);
  return {
    // fresh petals enter from the top or the left edge (wind blows right)
    x: initial ? rand(0, w) : Math.random() < 0.6 ? rand(-40, w * 0.8) : -30,
    y: initial ? rand(0, h) : Math.random() < 0.6 ? -30 : rand(-30, h * 0.6),
    size: rand(5, 11) * depth,
    depth,
    fall: rand(0.25, 0.55),
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.02, 0.02),
    flip: rand(0, Math.PI * 2),
    flipSpeed: rand(0.02, 0.05),
    swayPhase: rand(0, Math.PI * 2),
    swayFreq: rand(0.0006, 0.0014),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    alpha: rand(0.1, 0.28) * (0.6 + depth * 0.4),
    pushX: 0,
    pushY: 0,
  };
}

function drawPetal(ctx: CanvasRenderingContext2D, s: number) {
  // Sakura petal with its characteristic notch at the tip
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55);
  ctx.bezierCurveTo(s * 0.62, s * 0.22, s * 0.58, -s * 0.6, s * 0.16, -s * 0.78);
  ctx.lineTo(0, -s * 0.56);
  ctx.lineTo(-s * 0.16, -s * 0.78);
  ctx.bezierCurveTo(-s * 0.58, -s * 0.6, -s * 0.62, s * 0.22, 0, s * 0.55);
  ctx.closePath();
  ctx.fill();
}

export default function SakuraBreeze() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;
    let petals: Petal[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(MAX_PETALS, Math.round(w * h * DENSITY));
      while (petals.length < target) petals.push(makePetal(w, h, true));
      if (petals.length > target) petals = petals.slice(0, target);
    };
    resize();

    const mouse = { x: -9999, y: -9999 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    // Gust scheduler ("souffle")
    let gustStart = performance.now() + rand(2500, 5000);

    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const f = Math.min((now - last) / 16.67, 3);
      last = now;

      // Gust envelope: smooth rise and fall
      let gust = 0;
      const k = (now - gustStart) / GUST_LENGTH;
      if (k >= 0 && k <= 1) gust = Math.sin(Math.PI * k) ** 2;
      else if (k > 1) gustStart = now + rand(...GUST_EVERY);

      const wind = BASE_WIND + Math.sin(now / 3200) * 0.12 + gust * GUST_STRENGTH;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];

        // Gentle push away from the cursor
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < MOUSE_RADIUS * MOUSE_RADIUS) {
          const d = Math.sqrt(d2) || 1;
          const force = (1 - d / MOUSE_RADIUS) * 0.35;
          p.pushX += (dx / d) * force;
          p.pushY += (dy / d) * force;
        }
        p.pushX *= 0.94;
        p.pushY *= 0.94;

        const sway = Math.sin(now * p.swayFreq + p.swayPhase) * 0.45;
        p.x += (wind * p.depth + sway * 0.6 + p.pushX) * f;
        p.y += (p.fall * p.depth + gust * 0.25 + Math.cos(now * p.swayFreq + p.swayPhase) * 0.12 + p.pushY) * f;
        p.rot += (p.spin + gust * 0.03 * Math.sign(p.spin || 1)) * f;
        p.flip += p.flipSpeed * (1 + gust * 1.5) * f;

        if (p.x > w + 40 || p.y > h + 40) {
          petals[i] = makePetal(w, h, false);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(p.flip)))); // 3D tumble
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        drawPetal(ctx, p.size);
        ctx.restore();
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 select-none"
    />
  );
}
