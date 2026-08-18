import React, { useEffect, useState, useRef } from "react";
import { motion, useMotionValue } from "motion/react";

interface SlashPoint {
  x: number;
  y: number;
  time: number;
  speed: number;
}

export default function CustomCursor() {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [angle, setAngle] = useState(0);
  const [speed, setSpeed] = useState(0);

  // Motion values for direct mouse tracking
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const prevPos = useRef({ x: -100, y: -100 });
  const lastTime = useRef(performance.now());
  const currentAngle = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slashPoints = useRef<SlashPoint[]>([]);
  const animFrameId = useRef<number | null>(null);

  useEffect(() => {
    // Add custom cursor class to body
    document.documentElement.classList.add("custom-cursor-active");

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resizeCanvas = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Continuous Canvas Katana Slash Trail Renderer (Crisp Red Line with clean tail fade, No Glow)
    const renderSlashTrail = () => {
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const now = performance.now();
        const maxAge = 180; // Lifespan in ms

        // Prune expired points
        slashPoints.current = slashPoints.current.filter((p) => now - p.time < maxAge);

        const pts = slashPoints.current;
        if (pts.length > 1) {
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.shadowBlur = 0;

          for (let i = 0; i < pts.length - 1; i++) {
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const age = now - p2.time;
            const progress = Math.max(0, Math.min(1, 1 - age / maxAge)); // 1 at cursor, fades to 0 at tail tip

            if (progress <= 0) continue;

            // Normalized position along trail for smooth gradient taper
            const t = (i + 1) / pts.length;
            const alpha = progress * Math.pow(t, 0.7); // clean falloff towards the tail end

            // Pure Crisp Red Line (Zero glow, exact match to reference)
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(220, 38, 38, ${alpha * 0.95})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }

          ctx.restore();
        }
      }
      animFrameId.current = requestAnimationFrame(renderSlashTrail);
    };

    animFrameId.current = requestAnimationFrame(renderSlashTrail);

    const handlePointerMove = (e: MouseEvent | PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(now - lastTime.current, 10);
      lastTime.current = now;

      const x = e.clientX;
      const y = e.clientY;

      mouseX.set(x);
      mouseY.set(y);

      setIsVisible(true);

      const dx = x - prevPos.current.x;
      const dy = y - prevPos.current.y;
      const dist = Math.hypot(dx, dy);
      const calculatedSpeed = Math.min(dist / (dt / 16.6), 40);
      setSpeed(calculatedSpeed);

      // Check if hovering over an interactive element
      const target = e.target as HTMLElement | null;
      const directClickable = target?.closest(
        'button, a, input, textarea, select, [role="button"], [data-cursor="pointer"], .cursor-pointer'
      ) as HTMLElement | null;

      let targetAngle: number | null = null;

      if (directClickable) {
        setIsHovered(true);
        const rect = directClickable.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const toBtnX = centerX - x;
        const toBtnY = centerY - y;
        const distToCenter = Math.hypot(toBtnX, toBtnY);

        if (distToCenter > 6) {
          // Orient towards center of interactive button
          targetAngle = (Math.atan2(toBtnY, toBtnX) * 180) / Math.PI + 90;
        } else if (dist > 1.5) {
          targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        }
      } else {
        setIsHovered(false);
        // Orient in direction of movement
        if (dist > 1.5) {
          targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        }
      }

      // Smooth angle interpolation without 360-degree flips
      if (targetAngle !== null) {
        let diff = targetAngle - currentAngle.current;
        while (diff < -180) diff += 360;
        while (diff > 180) diff -= 360;
        currentAngle.current += diff * (directClickable ? 0.4 : 0.45);
        setAngle(currentAngle.current);
      }

      // Record point for Katana slash trail
      if (dist > 2) {
        slashPoints.current.push({
          x,
          y,
          time: now,
          speed: calculatedSpeed,
        });
      }

      prevPos.current = { x, y };
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);
    const handleMouseLeave = () => {
      setIsVisible(false);
      slashPoints.current = [];
    };
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mouseleave", handleMouseLeave);
    document.addEventListener("mouseenter", handleMouseEnter);

    return () => {
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("mouseenter", handleMouseEnter);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [mouseX, mouseY]);

  // Stretch scale according to velocity for a fluid slicing motion
  const stretchScaleY = 1 + Math.min(speed * 0.018, 0.35);
  const stretchScaleX = 1 - Math.min(speed * 0.009, 0.15);

  return (
    <>
      {/* Hardware-accelerated Katana Slash Trail Canvas */}
      <canvas
        ref={canvasRef}
        className={`pointer-events-none fixed inset-0 z-[9998] select-none transition-opacity duration-300 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Sleek Directional Pointer */}
      <div
        id="custom-interactive-cursor"
        className={`pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none transition-opacity duration-200 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <motion.div
          className="absolute top-0 left-0 pointer-events-none z-10 flex items-center justify-center"
          style={{
            x: mouseX,
            y: mouseY,
            translateX: "-50%",
            translateY: "-50%",
          }}
        >
          <motion.div
            animate={{
              rotate: angle,
              scaleX: isClicked ? 0.75 : stretchScaleX,
              scaleY: isClicked ? 0.75 : stretchScaleY,
              scale: isHovered ? 1.25 : 1,
            }}
            transition={{
              rotate: { type: "spring", stiffness: 500, damping: 28 },
              scaleX: { duration: 0.08 },
              scaleY: { duration: 0.08 },
              scale: { type: "spring", stiffness: 450, damping: 25 },
            }}
            className="relative flex flex-col items-center justify-center"
          >
            {/* Samurai Blade / Arrow Pointer (Clean, No Glow) */}
            <svg
              width="24"
              height="28"
              viewBox="0 0 22 26"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="transition-all duration-200"
            >
              {/* Directional Sharp Arrow / Kunai Point */}
              <path
                d="M11 1L19.5 18.5L11 15L2.5 18.5L11 1Z"
                fill={isHovered ? "#B32626" : "#FFFFFF"}
                stroke="#B32626"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Center Energy Core */}
              <circle cx="11" cy="12" r="2" fill={isHovered ? "#FFFFFF" : "#B32626"} />
            </svg>

            {/* Click Ripple / Slash Pulse */}
            {isClicked && (
              <motion.div
                initial={{ scale: 0.4, opacity: 1 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="absolute w-8 h-8 rounded-full border-2 border-samurai-red"
              />
            )}
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}
