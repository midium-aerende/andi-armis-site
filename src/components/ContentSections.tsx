import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Code2, ExternalLink, Heart, Mail, MapPin, Palette, Quote, Volume2, VolumeX } from "lucide-react";
import { DynamicTextReveal } from "./DynamicTextReveal";
import { CONSTRUCTION_VARIANTS, STAGGER_VARIANTS, flashScrollTo } from "../animationUtils";

export function BackgroundMusic() {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const TARGET_VOLUME = 0.2;

  const togglePlay = () => {
    if (audioRef.current) {
      if (!isPlaying) {
        // Ensure volume is set before playing
        audioRef.current.volume = 0;
        const playPromise = audioRef.current.play();
        
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
            })
            .catch(err => {
              console.error("Playback failed:", err);
              // Fallback for mobile: try to play again or show a message
            });
        }
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[60]">
      <audio
        ref={audioRef}
        src="/samurai.mp3"
        loop
        preload="auto"
        onTimeUpdate={() => {
          if (audioRef.current && isPlaying) {
            const buffer = 3; // 3 seconds fade
            const duration = audioRef.current.duration;
            const currentTime = audioRef.current.currentTime;

            if (currentTime < buffer) {
              // Fade in at start
              audioRef.current.volume = Math.min(TARGET_VOLUME, (currentTime / buffer) * TARGET_VOLUME);
            } else if (duration && currentTime > duration - buffer) {
              // Fade out at end
              const remaining = duration - currentTime;
              audioRef.current.volume = Math.max(0, (remaining / buffer) * TARGET_VOLUME);
            } else {
              // Normal volume
              audioRef.current.volume = TARGET_VOLUME;
            }
          }
        }}
      />
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={togglePlay}
        className="w-12 h-12 rounded-full bg-samurai-ink border border-white/10 flex items-center justify-center text-white/60 hover:text-samurai-red hover:border-samurai-red/50 transition-all duration-300 shadow-2xl backdrop-blur-md"
        title={isPlaying ? "Couper la musique" : "Activer la musique"}
      >
        {!isPlaying ? <VolumeX size={20} /> : <Volume2 size={20} className="animate-pulse" />}
      </motion.button>
    </div>
  );
}

// ─── Sliceable logos ─────────────────────────────────────────────────────────
const SLICE_MIN_SPEED = 0.9; // px/ms — a deliberate, quick swipe
const SLICE_RESPAWN_MS = 1500;

interface SliceCut {
  angle: number; // swipe direction (rad)
  w: number;
  h: number;
  cx: number; // where the blade crossed (px, local)
  cy: number;
  id: number;
}

function SoftwareFace({ sw, hoverable = true }: { sw: any; hoverable?: boolean }) {
  return (
    <div className={`flex items-center gap-4 ${hoverable ? "group" : ""}`}>
      <img
        src={sw.icon}
        alt={sw.name}
        draggable={false}
        className={`w-6 h-6 transition-all duration-500 ${hoverable ? "opacity-20 group-hover:opacity-100 group-hover:scale-110" : "opacity-100"} ${
          sw.invert ? "brightness-0 invert" : hoverable ? "grayscale group-hover:grayscale-0" : ""
        }`}
        referrerPolicy="no-referrer"
      />
      <span
        className={`text-xl md:text-2xl font-serif font-bold uppercase tracking-tighter italic transition-colors duration-500 ${
          hoverable ? "text-white/10 group-hover:text-white" : "text-white"
        }`}
      >
        {sw.name}
      </span>
      <div className={`mx-4 h-1.5 w-1.5 rounded-full transition-colors ${hoverable ? "bg-samurai-red/20 group-hover:bg-samurai-red" : "bg-samurai-red"}`} />
    </div>
  );
}

// Half-plane polygon (px) on one side of the cut line
function halfPolygon(cut: SliceCut, side: 1 | -1) {
  const L = 2000;
  const dx = Math.cos(cut.angle);
  const dy = Math.sin(cut.angle);
  const nx = -dy * side;
  const ny = dx * side;
  const pts = [
    [cut.cx - dx * L, cut.cy - dy * L],
    [cut.cx + dx * L, cut.cy + dy * L],
    [cut.cx + dx * L + nx * L, cut.cy + dy * L + ny * L],
    [cut.cx - dx * L + nx * L, cut.cy - dy * L + ny * L],
  ];
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
}

function SliceableSoftware({ sw, index, cut }: { sw: any; index: number; cut?: SliceCut }) {
  const droplets = React.useMemo(
    () =>
      cut
        ? Array.from({ length: 10 }, () => {
            const a = cut.angle + (Math.random() - 0.5) * Math.PI * 1.4 + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
            const d = 20 + Math.random() * 45;
            return { x: Math.cos(a) * d, y: Math.sin(a) * d, size: 2 + Math.random() * 3.5, delay: Math.random() * 0.05 };
          })
        : [],
    [cut?.id]
  );
  const spins = React.useMemo(() => [18 + Math.random() * 20, 18 + Math.random() * 20], [cut?.id]);

  return (
    <div data-slice={index} className="relative select-none">
      {/* Intact logo (hidden while sliced, pops back after) */}
      <motion.div
        animate={cut ? { opacity: 0, scale: 1 } : { opacity: 1, scale: [0.6, 1.08, 1] }}
        transition={cut ? { duration: 0.01 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        initial={false}
      >
        <SoftwareFace sw={sw} />
      </motion.div>

      <AnimatePresence>
        {cut && (
          <motion.div key={cut.id} className="pointer-events-none absolute inset-0" exit={{ opacity: 0 }}>
            {/* Two halves flying apart and falling */}
            {([1, -1] as const).map((side) => {
              const nx = -Math.sin(cut.angle) * side;
              const ny = Math.cos(cut.angle) * side;
              return (
                <motion.div
                  key={side}
                  className="absolute inset-0"
                  style={{ clipPath: halfPolygon(cut, side), transformOrigin: `${cut.cx}px ${cut.cy}px` }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{
                    x: nx * 34 + Math.cos(cut.angle) * 12,
                    y: [0, ny * 18 - 14, 150],
                    rotate: side * spins[side === 1 ? 0 : 1],
                    opacity: [1, 1, 0],
                  }}
                  transition={{ duration: 1.05, ease: "easeIn", x: { duration: 1.05, ease: "easeOut" }, y: { duration: 1.05, times: [0, 0.22, 1], ease: ["easeOut", "easeIn"] } }}
                >
                  <SoftwareFace sw={sw} hoverable={false} />
                </motion.div>
              );
            })}

            {/* Slash streak along the cut */}
            <div
              className="absolute h-[2px] w-[260px]"
              style={{
                left: cut.cx - 130,
                top: cut.cy - 1,
                transform: `rotate(${cut.angle}rad)`,
              }}
            >
              <motion.div
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
                transition={{ duration: 0.35, times: [0, 0.3, 1], ease: "easeOut" }}
                className="h-full w-full origin-left bg-gradient-to-r from-transparent via-[#ff3b3b] to-white shadow-[0_0_12px_rgba(220,38,38,0.9)]"
              />
            </div>

            {/* Red droplets */}
            {droplets.map((d, k) => (
              <motion.span
                key={k}
                className="absolute rounded-full bg-samurai-red"
                style={{ left: cut.cx, top: cut.cy, width: d.size, height: d.size }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: d.x, y: [0, d.y, d.y + 70], opacity: [1, 1, 0], scale: [1, 1, 0.4] }}
                transition={{ duration: 0.75, delay: d.delay, ease: "easeOut", y: { duration: 0.75, delay: d.delay, times: [0, 0.35, 1], ease: ["easeOut", "easeIn"] } }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SoftwareMarquee() {
  const softwares = [
    { name: "Photoshop", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/photoshop/photoshop-plain.svg", invert: true },
    { name: "Illustrator", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/illustrator/illustrator-plain.svg", invert: true },
    { name: "Blender", icon: "https://cdn.simpleicons.org/blender/white" },
    { name: "After Effects", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/aftereffects/aftereffects-plain.svg", invert: true },
    { name: "Premiere Pro", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/premierepro/premierepro-plain.svg", invert: true },
    { name: "React", icon: "https://cdn.simpleicons.org/react/white" },
    { name: "TypeScript", icon: "https://cdn.simpleicons.org/typescript/white" },
    { name: "Firebase", icon: "https://cdn.simpleicons.org/firebase/white" },
    { name: "Tailwind CSS", icon: "https://cdn.simpleicons.org/tailwindcss/white" },
    { name: "VS Code", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vscode/vscode-original.svg" },
    { name: "Figma", icon: "https://cdn.simpleicons.org/figma/white" },
    { name: "Cinema 4D", icon: "https://cdn.simpleicons.org/cinema4d/white" },
    { name: "Unreal Engine", icon: "https://cdn.simpleicons.org/unrealengine/white" },
    { name: "Three.js", icon: "https://cdn.simpleicons.org/threedotjs/white" },
  ];

  // Duplicate for seamless loop
  const duplicatedSoftwares = [...softwares, ...softwares];

  // ─── Slice interaction: a fast swipe through a logo cuts it in two ───────
  const [cuts, setCuts] = useState<Record<number, SliceCut>>({});
  const last = React.useRef<{ x: number; y: number; t: number } | null>(null);

  const handleSwipe = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = performance.now();
    const prev = last.current;
    last.current = { x: e.clientX, y: e.clientY, t: now };
    if (!prev || now - prev.t > 80) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    const speed = Math.hypot(dx, dy) / Math.max(now - prev.t, 1); // px/ms
    if (speed < SLICE_MIN_SPEED) return;

    const el = (e.target as HTMLElement).closest("[data-slice]") as HTMLElement | null;
    if (!el) return;
    const i = Number(el.dataset.slice);
    if (cuts[i]) return;

    const r = el.getBoundingClientRect();
    const cut: SliceCut = {
      angle: Math.atan2(dy, dx),
      w: r.width,
      h: r.height,
      // cut passes through the point where the blade crossed the logo
      cx: e.clientX - r.left,
      cy: e.clientY - r.top,
      id: now,
    };
    setCuts((c) => ({ ...c, [i]: cut }));
    setTimeout(() => {
      setCuts((c) => {
        const { [i]: _, ...rest } = c;
        return rest;
      });
    }, SLICE_RESPAWN_MS);
  };

  return (
    <section className="relative py-12 bg-samurai-ink border-t border-white/5 overflow-hidden">
      <div className="pointer-events-none absolute right-6 top-3 text-[9px] font-mono uppercase tracking-[0.35em] text-white/20">
        Glissez vite pour trancher
      </div>
      <div
        className="relative flex overflow-hidden py-6 -my-6"
        style={{ touchAction: "pan-y" }}
        onPointerMove={handleSwipe}
        onPointerLeave={() => (last.current = null)}
      >
        <motion.div 
          animate={{ x: ["0%", "-50%"] }}
          transition={{ 
            duration: 30, 
            repeat: Infinity, 
            ease: "linear" 
          }}
          className="flex gap-16 whitespace-nowrap items-center w-max pr-16"
        >
          {duplicatedSoftwares.map((sw, i) => (
            <SliceableSoftware key={i} index={i} sw={sw} cut={cuts[i]} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Hero intro: hook sentence + readable body with highlighted services ───
const HERO_HIGHLIGHTS = [
  "expériences web immersives",
  "configurateurs 3D sur mesure",
  "contenus visuels à fort impact",
  "la technique rencontre l’esthétique",
  "la technique rencontre l'esthétique",
];

function splitIntro(html: string) {
  const text = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) return { lead: lines[0], body: lines.slice(1).join(" ") };
  // No line break: first sentence is the hook (also handles a missing space after the period)
  const m = text.match(/^(.+?[.!?…])\s*(?=[A-ZÀ-ÖØ-Þ«"“’'])/);
  return m ? { lead: m[1], body: text.slice(m[0].length).trim() } : { lead: text, body: "" };
}

function highlight(body: string) {
  const re = new RegExp(`(${HERO_HIGHLIGHTS.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return body.split(re).map((part, i) =>
    HERO_HIGHLIGHTS.some((h) => h.toLowerCase() === part.toLowerCase()) ? (
      <span key={i} className="font-normal text-white/90">
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function HeroIntro({ html }: { html: string }) {
  const { lead, body } = React.useMemo(() => splitIntro(html), [html]);
  return (
    <motion.div variants={STAGGER_VARIANTS} className="max-w-2xl space-y-4 md:space-y-5">
      <DynamicTextReveal block delay={0.45} className="font-serif text-xl italic leading-snug text-white/85 md:text-3xl">
        {lead}
      </DynamicTextReveal>
      {body && (
        <div className="flex gap-4">
          <span className="mt-2 hidden h-px w-8 shrink-0 bg-samurai-red sm:block" />
          <DynamicTextReveal block delay={0.6} className="text-[15px] font-light leading-relaxed text-white/55 md:text-lg md:leading-relaxed">
            {highlight(body)}
          </DynamicTextReveal>
        </div>
      )}
    </motion.div>
  );
}

export function Hero({ coverTitle, coverSubtitle, aboutDescription }: { coverTitle?: string, coverSubtitle?: string, aboutDescription?: string }) {
  return (
    <motion.section 
      initial="hidden"
      animate="show"
      viewport={{ once: true }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.12 } }
      }}
      className="relative w-full min-h-[90vh] flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Background Image with Darker Overlay */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/80 to-black z-10" />
        <img 
          src="https://i.pinimg.com/1200x/8a/9b/49/8a9b49112a5561a38d3d1a2efaae91a2.jpg" 
          alt="Hero Background" 
          className="w-full h-full object-cover opacity-40 scale-105"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="max-w-5xl w-full px-6 space-y-8 relative z-10">
        {/* Location + availability */}
        <motion.div
          variants={STAGGER_VARIANTS}
          className="flex flex-col gap-2 text-[10px] font-mono uppercase tracking-[0.25em] sm:flex-row sm:items-center sm:gap-4 sm:text-xs sm:tracking-[0.3em]"
        >
          <span className="flex items-center gap-2 text-white/50">
            <MapPin size={13} className="shrink-0 text-samurai-red" />
            <DynamicTextReveal delay={0.1}>Antananarivo, Madagascar</DynamicTextReveal>
          </span>
          <span className="hidden h-px w-6 bg-white/15 sm:block" />
          <span className="flex items-center gap-2 text-white/35">
            <span className="relative ml-[3px] flex h-1.5 w-1.5 shrink-0">
              <span className="absolute inset-0 animate-ping rounded-full bg-samurai-red/70" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-samurai-red" />
            </span>
            <DynamicTextReveal delay={0.18}>Disponible à l’international</DynamicTextReveal>
          </span>
        </motion.div>

        <div className="space-y-4 md:space-y-5">
          <motion.h1
            variants={STAGGER_VARIANTS}
            className="font-serif text-[clamp(2.75rem,14vw,8.5rem)] font-bold uppercase leading-[0.9] tracking-[-0.01em] text-white"
          >
            <DynamicTextReveal as="span" delay={0.25} duration={0.8}>
              {coverTitle || "Andi Armis"}
            </DynamicTextReveal>
          </motion.h1>

          {coverSubtitle && (
            <motion.div variants={STAGGER_VARIANTS} className="flex items-start gap-4">
              <span className="mt-[0.55em] h-[3px] w-10 shrink-0 bg-samurai-red sm:w-16" />
              <p className="font-mono text-[11px] uppercase leading-relaxed tracking-[0.2em] text-white/55 [text-wrap:balance] sm:text-sm sm:tracking-[0.25em] md:text-base">
                {coverSubtitle.split(/\s*&\s*/).map((part, i, arr) => (
                  <React.Fragment key={i}>
                    <span className="block sm:inline">
                      <DynamicTextReveal delay={0.35 + i * 0.1}>{part}</DynamicTextReveal>
                    </span>
                    {i < arr.length - 1 && <span className="mx-3 hidden text-samurai-red sm:inline">&amp;</span>}
                  </React.Fragment>
                ))}
              </p>
            </motion.div>
          )}
        </div>
        
        {aboutDescription && <HeroIntro html={aboutDescription} />}

        <motion.div variants={STAGGER_VARIANTS} className="flex flex-wrap gap-3 pt-8 md:gap-6">
          <a 
            href="#contact" 
            onClick={(e) => {
              e.preventDefault();
              flashScrollTo('#contact', -40);
            }}
            className="echo-btn group relative flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-4 md:px-10 bg-samurai-red text-white font-medium transition-transform duration-300 active:scale-[0.97] cursor-pointer"
          >
            {/* Echo rings radiating outward on hover */}
            <span aria-hidden className="echo-ring" />
            <span aria-hidden className="echo-ring" />
            <span aria-hidden className="echo-ring" />
            <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="absolute inset-0 translate-y-full bg-white/10 transition-transform duration-500 group-hover:translate-y-0" />
            </span>
            <Mail size={16} className="relative z-10 shrink-0 transition-transform duration-500 group-hover:-rotate-12 sm:h-[18px] sm:w-[18px]" />
            <span className="relative z-10 inline-block">
              <DynamicTextReveal delay={0.6} className="relative text-[10px] uppercase tracking-[0.12em] text-white sm:text-sm sm:tracking-widest">
                Démarrer un projet
              </DynamicTextReveal>
            </span>
          </a>
          <a 
            href="#projets"
            onClick={(e) => {
              e.preventDefault();
              flashScrollTo('#projets', -40);
            }}
            className="group flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-4 md:px-10 bg-white/5 text-white/80 border border-white/10 backdrop-blur-md font-medium hover:bg-white/10 transition-all duration-500"
          >
            <ExternalLink size={16} className="shrink-0 group-hover:text-samurai-red transition-colors sm:h-[18px] sm:w-[18px]" />
            <DynamicTextReveal delay={0.7} className="text-[10px] uppercase tracking-[0.12em] text-white/80 group-hover:text-white sm:text-sm sm:tracking-widest">
              Explorer mes réalisations
            </DynamicTextReveal>
          </a>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4"
      >
        <DynamicTextReveal className="text-[10px] uppercase tracking-[0.5em] text-white/20 font-mono rotate-90 origin-left translate-x-1">
          Défiler
        </DynamicTextReveal>
        <div className="w-px h-12 bg-gradient-to-b from-samurai-red to-transparent" />
      </motion.div>
    </motion.section>
  );
}

export function Testimonials({ testimonials }: { testimonials: any[] }) {
  return (
    <section>
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Ils m’ont fait confiance
        </DynamicTextReveal>
        <div className="flex-1 h-px bg-white/5" />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {testimonials.map((t, i, arr) => (
          <motion.div
            key={t.id || i}
            custom={{ index: i, total: arr.length }}
            variants={CONSTRUCTION_VARIANTS}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="group relative bg-white/[0.02] p-8 border border-white/5 hover:border-samurai-red/30 transition-all duration-500 overflow-hidden"
          >
            <Quote className="absolute -top-4 -right-4 w-24 h-24 text-white/[0.03] group-hover:text-samurai-red/[0.05] transition-colors duration-600 -rotate-12" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-6">
                {[...Array(5)].map((_, idx) => (
                  <Heart key={idx} size={10} className="text-samurai-red fill-samurai-red" />
                ))}
              </div>

              <DynamicTextReveal block delay={0.15 + i * 0.1} className="text-white/60 text-sm leading-relaxed mb-8 italic font-light">
                "{t.content}"
              </DynamicTextReveal>

              <div className="flex items-center gap-4 pt-6 border-t border-white/5">
                <div className="w-10 h-10 shrink-0 rounded-full bg-samurai-ink border border-white/10 flex items-center justify-center text-sm font-bold text-samurai-red">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <DynamicTextReveal as="h4" delay={0.25 + i * 0.1} className="text-sm font-serif font-bold text-white">
                    {t.name}
                  </DynamicTextReveal>
                  <DynamicTextReveal block delay={0.35 + i * 0.1} className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
                    {t.role}
                  </DynamicTextReveal>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// "Titre : détail" paragraphs → { title, body }
function parseExperiencePoints(description: string = "") {
  return description
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf(":");
      if (idx > 0 && idx < 60) {
        return { title: part.slice(0, idx).trim(), body: part.slice(idx + 1).trim() };
      }
      const firstSentence = part.split(/(?<=[.!?])\s/)[0];
      return { title: firstSentence, body: part.slice(firstSentence.length).trim() };
    });
}

const EXP_EASE = [0.22, 1, 0.36, 1] as const;

function ExperienceCard({
  exp,
  index,
  total,
  minHeight,
  onRestHeight,
}: {
  exp: any;
  index: number;
  total: number;
  minHeight: number;
  onRestHeight: (index: number, h: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;
  const openRef = React.useRef(open);
  openRef.current = open;

  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const hintRef = React.useRef<HTMLDivElement | null>(null);

  // Natural (closed) height of this card's content — read only while closed,
  // never forcing a reflow, so other cards' animations stay smooth.
  useEffect(() => {
    const content = contentRef.current;
    const hint = hintRef.current;
    if (!content || !hint) return;
    const report = () => {
      if (openRef.current) return;
      onRestHeight(index, content.offsetHeight + hint.offsetHeight);
    };
    const ro = new ResizeObserver(report);
    ro.observe(content);
    report();
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const points = parseExperiencePoints(exp.description);

  return (
    <motion.div
      custom={{ index, total }}
      variants={CONSTRUCTION_VARIANTS}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      onClick={() => setPinned((p) => !p)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setPinned((p) => !p);
        }
      }}
      className={`group relative cursor-pointer border p-6 outline-none transition-[background-color,border-color] duration-500 focus-visible:border-samurai-red/60 ${
        open ? "border-samurai-red/30 bg-white/[0.035]" : "border-white/5 bg-white/[0.02]"
      }`}
    >
      {/* Left blade accent (transform only → GPU) */}
      <div
        className={`absolute left-0 top-0 h-full w-1 origin-top bg-samurai-red transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "scale-y-100" : "scale-y-0"
        }`}
      />

      {/* Toggle indicator */}
      <div
        className={`absolute right-5 top-5 flex h-6 w-6 items-center justify-center border transition-[transform,border-color,color] duration-500 ${
          open ? "rotate-45 border-samurai-red text-samurai-red" : "border-white/10 text-white/40"
        }`}
        aria-hidden
      >
        <span className="text-sm leading-none">+</span>
      </div>

      <div className="flex flex-col" style={{ minHeight: minHeight || undefined }}>
        <div ref={contentRef}>
          <div className="mb-4 pr-8">
            <DynamicTextReveal delay={0.1 + index * 0.1} className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-samurai-red">
              {exp.date}
            </DynamicTextReveal>
          </div>
          <DynamicTextReveal as="h4" delay={0.2 + index * 0.1} className="mb-2 pr-8 text-xl font-serif font-bold text-white">
            {exp.role}
          </DynamicTextReveal>
          <div className="mb-5">
            <DynamicTextReveal delay={0.3 + index * 0.1} className="text-xs font-mono uppercase tracking-wider text-white/40">
              {exp.company}
            </DynamicTextReveal>
          </div>

          {/* Key points: titles always visible, details unfold */}
          <ul className="space-y-3">
            {points.map((pt, j) => (
              <li key={j} className="relative pl-4">
                <span
                  className={`absolute left-0 top-[0.6em] h-px w-2.5 origin-left transition-[transform,background-color] duration-500 ${
                    open ? "scale-x-100 bg-samurai-red" : "scale-x-60 bg-white/30"
                  }`}
                />
                <div className={`text-sm font-medium transition-colors duration-300 ${open ? "text-white/90" : "text-white/60"}`}>
                  {pt.title}
                </div>
                {pt.body && (
                  <motion.div
                    initial={false}
                    animate={{ height: open ? "auto" : 0 }}
                    transition={{ duration: 0.45, ease: EXP_EASE, delay: open ? j * 0.06 : 0 }}
                    className="overflow-hidden"
                  >
                    <motion.p
                      initial={false}
                      animate={{ opacity: open ? 1 : 0, y: open ? 0 : -6 }}
                      transition={{ duration: 0.35, ease: EXP_EASE, delay: open ? 0.08 + j * 0.06 : 0 }}
                      className="pt-1.5 text-sm font-light leading-relaxed text-white/50"
                    >
                      {pt.body}
                    </motion.p>
                  </motion.div>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Hint */}
        <div
          ref={hintRef}
          className={`mt-auto pt-5 text-[9px] font-mono uppercase tracking-[0.3em] transition-colors duration-300 ${
            open ? "text-samurai-red/70" : "text-white/25"
          }`}
        >
          {pinned ? "Réduire" : open ? "Cliquer pour épingler" : "Voir les détails"}
        </div>
      </div>
    </motion.div>
  );
}

export function Experience({ experiences }: { experiences: any[] }) {
  // Each card unfolds on its own; closed cards share the tallest resting height
  const [restHeights, setRestHeights] = useState<Record<number, number>>({});
  const [multiColumn, setMultiColumn] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setMultiColumn(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  // Single column (mobile): no need to equalise heights
  const restHeight = multiColumn ? Math.max(0, ...Object.values(restHeights)) : 0;
  const reportRestHeight = React.useCallback((i: number, h: number) => {
    setRestHeights((prev) => (prev[i] === h ? prev : { ...prev, [i]: h }));
  }, []);

  return (
    <section>
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" delay={0.1} className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Expérience
        </DynamicTextReveal>
      </div>

      <div className="mx-auto grid max-w-4xl items-start gap-4 md:grid-cols-3">
        {experiences.map((exp, i, arr) => (
          <ExperienceCard
            key={exp.id || i}
            exp={exp}
            index={i}
            total={arr.length}
            minHeight={restHeight}
            onRestHeight={reportRestHeight}
          />
        ))}
      </div>
    </section>
  );
}

const TAG_VARIANTS = {
  hidden: { opacity: 0, y: 10, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
};

function SkillTag({ name }: { name: string }) {
  // Subtle magnetic pull toward the pointer
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 300, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 300, damping: 18, mass: 0.4 });

  return (
    <motion.span variants={TAG_VARIANTS} className="inline-block">
    <motion.span
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width - 0.5) * 8);
        my.set(((e.clientY - r.top) / r.height - 0.5) * 6 - 2);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      whileTap={{ scale: 0.92 }}
      className="group/tag relative block cursor-default select-none overflow-hidden border border-white/5 bg-white/5 px-4 py-2 transition-[border-color,opacity,box-shadow] duration-300 hover:!opacity-100 hover:border-samurai-red/60 hover:shadow-[0_8px_24px_-10px_rgba(179,38,38,0.7)] active:border-samurai-red/60 group-hover/tags:opacity-45"
    >
      {/* Red fill sweep */}
      <span className="pointer-events-none absolute inset-0 -translate-x-[101%] bg-gradient-to-r from-samurai-red/25 to-samurai-red/5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/tag:translate-x-0 group-active/tag:translate-x-0" />
      {/* Corner ticks */}
      <span className="pointer-events-none absolute left-0 top-0 h-1.5 w-1.5 border-l border-t border-samurai-red opacity-0 transition-opacity duration-300 group-hover/tag:opacity-100" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-1.5 w-1.5 border-b border-r border-samurai-red opacity-0 transition-opacity duration-300 group-hover/tag:opacity-100" />
      <span className="relative text-[10px] font-mono uppercase tracking-widest text-white/60 transition-colors duration-300 group-hover/tag:text-white group-active/tag:text-white">
        {name}
      </span>
    </motion.span>
    </motion.span>
  );
}

export function Skills({ skills }: { skills: any[] }) {
  const devSkills = skills.filter(s => s.category === "Développement");
  const creativeSkills = skills.filter(s => s.category === "Création & 3D");
  
  const skillCategories = [
    {
      title: "Développement Web & 3D Temps Réel",
      description: "Concevoir des interfaces fluides, rapides et interactives directement dans le navigateur.",
      icon: <Code2 className="text-samurai-red" size={24} />,
      skills: devSkills,
      showLevels: false,
    },
    {
      title: "Création 3D, Motion & Design",
      description: "Modéliser, animer et sublimer vos produits sous tous les angles.",
      icon: <Palette className="text-samurai-red" size={24} />,
      skills: creativeSkills,
      showLevels: true,
    }
  ];

  return (
    <motion.section 
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08 } }
      }}
    >
      <motion.div variants={STAGGER_VARIANTS} className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Arsenal & Compétences
        </DynamicTextReveal>
        <div className="flex-1 h-px bg-white/5" />
      </motion.div>

      <div className="grid md:grid-cols-2 gap-6">
        {skillCategories.map((category, i) => (
          <motion.div 
            key={i} 
            variants={STAGGER_VARIANTS}
            className="bg-white/[0.02] p-8 border border-white/5 hover:border-white/10 transition-all duration-500"
          >
            <div className="flex items-center gap-4 mb-8">
              {category.icon}
              <DynamicTextReveal as="h4" className="text-xl font-serif font-bold text-white uppercase tracking-wider">
                {category.title}
              </DynamicTextReveal>
            </div>
            <p className="text-sm text-white/40 font-light leading-relaxed mb-6">
              {category.description}
            </p>
            {!category.showLevels && (
              <motion.div
                className="group/tags flex flex-wrap gap-3"
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035 } } }}
              >
                {category.skills.map((skill, k) => (
                  <SkillTag key={skill.id || `${skill.name}-${k}`} name={skill.name} />
                ))}
              </motion.div>
            )}
            {category.skills.some((skill) => typeof skill.level === "number") && (
              <div className="mt-8 space-y-5">
                {category.skills
                  .filter((skill) => typeof skill.level === "number")
                  .map((skill, k) => (
                    <div key={`${skill.id || skill.name}-level`} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-mono text-white/60 uppercase tracking-widest">
                          {skill.name}
                        </span>
                        <span className="text-[10px] font-mono text-samurai-red">
                          {skill.level}%
                        </span>
                      </div>
                      <div className="h-1 w-full bg-white/5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${skill.level}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: 0.3 + k * 0.08 }}
                          className="h-full bg-samurai-red"
                        />
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
