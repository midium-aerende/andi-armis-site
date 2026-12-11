import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { ChevronDown, ExternalLink, Heart, Play, X } from "lucide-react";
import { toggleLike, fetchLikesForProjects } from "../functions";
import { DynamicTextReveal } from "./DynamicTextReveal";
import { FeaturedProject } from "./FeaturedProject";
import { BRICK_VARIANTS, STAGGER_VARIANTS, flashScrollTo } from "../animationUtils";

// ─── Card reveal timings (seconds) ───────────────────────────────────────────
// Ninja-card throw: each card spins in from the edges and lands with a slash
const THROW_DURATION = 0.62; // flight time (s)
const IMPACT_AT = 0.48; // when the card "lands" (s)
const HANDOFF_MS = 190; // next card thrown quickly → volley
const THROW_EASE = [0.16, 1, 0.3, 1] as const;
const OUT_EASE = [0.22, 1, 0.36, 1] as const;
// "Voir moins": ninja slice — a slash cuts the card, halves drift apart & fade
const SLICE_CUT = 0.16; // slash sweep time before the card splits (s)
const FOLD_DURATION = 0.75; // total per card (slash + split)
const FOLD_STAGGER = 0.08;
// Diagonal cut from (0%, 62%) to (100%, 38%) on a 3:4 card → about -17.7°
const SLICE_TOP = "polygon(0% 0%, 100% 0%, 100% 38%, 0% 62%)";
const SLICE_BOTTOM = "polygon(0% 62%, 100% 38%, 100% 100%, 0% 100%)";
const SLICE_ANGLE = -17.7;

const CONTENT_VARIANTS = {
  hidden: {},
  show: {
    transition: { delayChildren: IMPACT_AT + 0.08, staggerChildren: 0.07 },
  },
};

const RISE_VARIANTS = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 0.6, ease: OUT_EASE } },
};

const LINE_VARIANTS = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.5, ease: OUT_EASE } },
};

interface ProjectCardProps {
  proj: any;
  index: number;
  active: boolean; // its turn in the cascade has come
  onRevealed: (index: number) => void; // hand off to the next card
  onOpen: (p: any) => void;
  onLike: (e: React.MouseEvent, p: any) => void;
  fold?: number | null; // delay (s) before folding away, null = not folding
}

export function ProjectCard({ proj, index, active, onRevealed, onOpen, onLike, fold = null }: ProjectCardProps) {
  const folding = fold !== null;
  const isVideo = proj.category === "Vidéo & Animation";
  const isWeb = proj.category === "Web & Interactif";

  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const reduce = useReducedMotion();
  const play = active && inView;

  // Throw origin: left column from the left, right from the right, middle from below
  const col = index % 3;
  const from =
    col === 0 ? { x: -280, y: 140, rotate: -540 }
    : col === 2 ? { x: 280, y: 140, rotate: 540 }
    : { x: 0, y: 300, rotate: index % 2 ? 360 : -360 };
  const hiddenPose = reduce
    ? { opacity: 0 }
    : { opacity: 0, ...from, scale: 0.35, filter: "blur(8px)" };
  const flightTransition = {
    duration: THROW_DURATION,
    ease: THROW_EASE,
    opacity: { duration: 0.12 },
    scale: { duration: THROW_DURATION + 0.18, times: [0, 0.72, 1], ease: "easeOut" as const },
    filter: { duration: THROW_DURATION * 0.75 },
  };

  // Hand off to the next card part-way through this one's unfold
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => onRevealed(index), reduce ? 0 : HANDOFF_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);

  // ─── Pointer-driven 3D tilt, parallax & spotlight ─────────────────────────
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 18, mass: 0.6 };
  const rotateX = useSpring(useTransform(my, [0, 1], [6, -6]), spring);
  const rotateY = useSpring(useTransform(mx, [0, 1], [-6, 6]), spring);
  const imgX = useSpring(useTransform(mx, [0, 1], [10, -10]), spring);
  const imgY = useSpring(useTransform(my, [0, 1], [10, -10]), spring);
  const spotX = useTransform(mx, (v) => `${v * 100}%`);
  const spotY = useTransform(my, (v) => `${v * 100}%`);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${spotX} ${spotY}, rgba(179, 38, 38, 0.28), transparent 65%)`;
  const glare = useMotionTemplate`radial-gradient(240px circle at ${spotX} ${spotY}, rgba(255, 255, 255, 0.09), transparent 70%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const handleLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      className="relative aspect-[3/4]"
      style={{ perspective: 1100 }}
    >
      {/* Afterimages trailing the thrown card */}
      {!reduce &&
        [0.05, 0.1].map((d, k) => (
          <motion.div
            key={d}
            aria-hidden
            initial={hiddenPose}
            animate={play ? { opacity: [0, 0.55 - k * 0.2, 0], x: 0, y: 0, rotate: 0, scale: 1, filter: "blur(2px)" } : undefined}
            transition={{ ...flightTransition, delay: d, opacity: { duration: THROW_DURATION, delay: d, times: [0, 0.3, 1] } }}
            className="pointer-events-none absolute inset-0 border border-samurai-red/70 bg-samurai-red/5"
          />
        ))}

      {/* Impact: diagonal slash + shockwave */}
      {!reduce && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-40">
          <motion.div
            initial={{ scaleX: 0, opacity: 0, rotate: -32 }}
            animate={play ? { scaleX: [0, 1, 1], opacity: [0, 1, 0] } : undefined}
            transition={{ delay: IMPACT_AT, duration: 0.5, times: [0, 0.35, 1], ease: "easeOut" }}
            className="absolute -left-[15%] top-1/2 h-[2px] w-[130%] origin-left bg-gradient-to-r from-transparent via-[#ff3b3b] to-white shadow-[0_0_14px_rgba(220,38,38,0.9)]"
          />
          <motion.div
            initial={{ scale: 1, opacity: 0 }}
            animate={play ? { scale: [1, 1.1], opacity: [0.8, 0] } : undefined}
            transition={{ delay: IMPACT_AT, duration: 0.55, ease: "easeOut" }}
            className="absolute inset-0 border border-samurai-red"
          />
        </div>
      )}

      {/* Flight layer (the thrown card) */}
      <motion.div
        initial={hiddenPose}
        animate={play ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: reduce ? 1 : [0.35, 1.04, 1], filter: "blur(0px)" } : undefined}
        transition={reduce ? { duration: 0.3 } : flightTransition}
        className="relative h-full w-full"
      >
      {/* Tilt layer */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={proj.name}
        onClick={() => onOpen(proj)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(proj);
          }
        }}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        whileTap={{ scale: 0.975 }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={`group relative h-full w-full cursor-pointer select-none outline-none ${folding ? "pointer-events-none" : ""}`}
      >
        {/* 2. Progressive top-to-bottom unfold (clip, no squash) */}
        <motion.div
          initial={{ opacity: 1 }}
          animate={
            folding
              ? { opacity: 0, transition: { delay: fold! + SLICE_CUT, duration: 0.01 } }
              : { opacity: 1 }
          }
          className="relative h-full w-full overflow-hidden border border-white/10 bg-samurai-ink shadow-2xl transition-[border-color,box-shadow] duration-500 group-hover:border-samurai-red/60 group-hover:shadow-[0_30px_60px_-20px_rgba(179,38,38,0.45)] group-focus-visible:border-samurai-red"
        >
          {/* Image: parallax wrapper › hover zoom › reveal settle */}
          {proj.image && (
            <motion.div style={{ x: imgX, y: imgY }} className="absolute -inset-4">
              <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                <motion.img
                  src={proj.image}
                  alt={proj.name}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  initial={{ scale: 1.3, filter: "brightness(0.35) saturate(0.6)" }}
                  animate={play ? { scale: 1, filter: "brightness(0.92) saturate(1)" } : undefined}
                  transition={{ delay: IMPACT_AT - 0.1, duration: 1.1, ease: OUT_EASE }}
                  className="h-full w-full object-cover"
                />
              </div>
            </motion.div>
          )}

          {/* Impact flash */}
          {!reduce && (
            <motion.div
              aria-hidden
              initial={{ opacity: 0 }}
              animate={play ? { opacity: [0, 0.45, 0] } : undefined}
              transition={{ delay: IMPACT_AT, duration: 0.35, times: [0, 0.15, 1] }}
              className="pointer-events-none absolute inset-0 z-30 bg-white mix-blend-overlay"
            />
          )}

          {/* Spotlight + glare following the pointer */}
          <motion.div
            style={{ background: spotlight }}
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
          <motion.div
            style={{ background: glare }}
            className="pointer-events-none absolute inset-0 z-20 opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100"
          />

          {/* Corner brackets */}
          {[
            "left-3 top-3 border-l border-t -translate-x-2 -translate-y-2",
            "right-3 top-3 border-r border-t translate-x-2 -translate-y-2",
            "left-3 bottom-3 border-l border-b -translate-x-2 translate-y-2",
            "right-3 bottom-3 border-r border-b translate-x-2 translate-y-2",
          ].map((c) => (
            <span
              key={c}
              className={`pointer-events-none absolute z-30 h-4 w-4 border-samurai-red opacity-0 transition-all duration-500 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 ${c}`}
            />
          ))}

          {/* Content */}
          <div className="absolute inset-0 z-20 flex flex-col justify-end bg-gradient-to-t from-black via-black/50 to-transparent p-6">
            <motion.div
              variants={CONTENT_VARIANTS}
              initial="hidden"
              animate={play ? "show" : "hidden"}
              className="space-y-3"
            >
              <div className="overflow-hidden">
                <motion.div
                  variants={RISE_VARIANTS}
                  className="text-[9px] font-mono font-bold uppercase tracking-[0.3em] text-samurai-red"
                >
                  {proj.category}
                </motion.div>
              </div>
              <div className="overflow-hidden pb-1">
                <motion.h4
                  variants={RISE_VARIANTS}
                  className="text-xl font-serif font-bold leading-tight text-white"
                >
                  {proj.name}
                </motion.h4>
              </div>

              <motion.div
                variants={LINE_VARIANTS}
                className="h-px w-8 origin-left bg-samurai-red transition-[width] duration-500 group-hover:w-full [@media(hover:none)]:w-16"
              />

              {/* Hover details: smooth height via grid rows */}
              <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr] [@media(hover:none)]:grid-rows-[1fr]">
                <div className="overflow-hidden">
                  <div className="translate-y-3 opacity-0 transition-all delay-75 duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
                    <p className="mb-4 mt-4 line-clamp-2 text-xs font-light leading-relaxed text-white/60">
                      {proj.desc}
                    </p>
                    <div className="flex items-center justify-between pb-2">
                      <button
                        onClick={(e) => onLike(e, proj)}
                        className={`-m-2 flex items-center gap-2 p-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${proj.likedByUser ? "text-samurai-red" : "text-white/40 hover:text-white"}`}
                      >
                        <motion.span whileTap={{ scale: 1.4 }} className="inline-flex">
                          <Heart size={14} className={proj.likedByUser ? "fill-current" : ""} />
                        </motion.span>
                        <span>{proj.likes || 0}</span>
                      </button>
                      {isWeb && proj.link && (
                        <ExternalLink size={16} className="text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-samurai-red" />
                      )}
                      {isVideo && (
                        <Play size={16} fill="currentColor" className="text-white/40 transition-all duration-300 group-hover:scale-110 group-hover:text-samurai-red" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
      </motion.div>

      {/* "Voir moins" ninja slice */}
      {folding && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-50">
          {/* The two halves, split along the cut */}
          {[
            { clip: SLICE_TOP, to: { x: -26, y: -30, rotate: -5 } },
            { clip: SLICE_BOTTOM, to: { x: 26, y: 34, rotate: 5 } },
          ].map(({ clip, to }, k) => (
            <motion.div
              key={k}
              initial={{ opacity: 0, x: 0, y: 0, rotate: 0, filter: "blur(0px)" }}
              animate={{
                opacity: [0, 1, 1, 0],
                x: [0, 0, to.x],
                y: [0, 0, to.y],
                rotate: [0, 0, to.rotate],
                filter: ["blur(0px)", "blur(0px)", "blur(3px)"],
              }}
              transition={{
                delay: fold! + SLICE_CUT,
                duration: FOLD_DURATION - SLICE_CUT,
                times: [0, 0.01, 1],
                ease: [0.2, 0.7, 0.3, 1],
                opacity: { delay: fold! + SLICE_CUT, duration: FOLD_DURATION - SLICE_CUT, times: [0, 0.01, 0.35, 1] },
              }}
              style={{ clipPath: clip }}
              className="absolute inset-0 overflow-hidden border border-samurai-red/50 bg-samurai-ink"
            >
              {proj.image && (
                <img src={proj.image} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover brightness-90" />
              )}
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/50 to-transparent p-6">
                <div className="text-[9px] font-mono font-bold uppercase tracking-[0.3em] text-samurai-red">{proj.category}</div>
                <div className="mt-3 text-xl font-serif font-bold leading-tight text-white">{proj.name}</div>
              </div>
            </motion.div>
          ))}

          {/* The slash */}
          <div
            className="absolute -left-[10%] top-1/2 h-[2px] w-[120%] -translate-y-1/2"
            style={{ transform: `translateY(-50%) rotate(${SLICE_ANGLE}deg)` }}
          >
            <motion.div
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
              transition={{ delay: fold!, duration: SLICE_CUT + 0.35, times: [0, 0.32, 1], ease: "easeOut" }}
              className="h-full w-full origin-left bg-gradient-to-r from-transparent via-[#ff3b3b] to-white shadow-[0_0_16px_rgba(220,38,38,0.95)]"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function Projects({ portfolioProjects }: { portfolioProjects: any[] }) {
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [filter, setFilter] = useState("Tout");
  const [sortOption, setSortOption] = useState("default");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [collapsing, setCollapsing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const INITIAL_COUNT = 3;

  const categories = [
    { value: "Tout", label: "Tout" },
    { value: "Web & Interactif", label: "Expériences Web & 3D" },
    { value: "Vidéo & Animation", label: "Motion & Vidéo" },
    { value: "Design Graphique", label: "Identité & Design" }
  ];

  const SORT_OPTIONS = [
    { value: "default", label: "Trier par défaut" },
    { value: "newest", label: "Plus récent" },
    { value: "oldest", label: "Plus ancien" },
    { value: "name-asc", label: "Nom (A-Z)" },
    { value: "name-desc", label: "Nom (Z-A)" },
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProjects = React.useMemo(() => {
    let result = projects.filter(p => filter === "Tout" || p.category === filter);
    
    result = [...result];

    switch (sortOption) {
      case "name-asc":
        result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        break;
      case "name-desc":
        result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        break;
      case "newest":
        result.sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
        break;
      case "oldest":
        result.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        break;
      default:
        break;
    }

    return result;
  }, [projects, filter, sortOption]);

  useEffect(() => {
    setProjects(portfolioProjects);
    
    fetchLikesForProjects(portfolioProjects, () => {
      setProjects([...portfolioProjects]);
    });
  }, [portfolioProjects]);

  useEffect(() => {
    if (showAll) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % filteredProjects.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [showAll, filteredProjects.length]);

  const [inViewSection, setInViewSection] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);

  // Re-lancer la séquence 1 par 1 strictement lors du changement de filtre ou de tri
  useEffect(() => {
    setRevealedCount(0);
    const timer = setTimeout(() => {
      setRevealedCount(1);
    }, 50);
    return () => clearTimeout(timer);
  }, [filter, sortOption]);

  useEffect(() => {
    if (inViewSection && revealedCount === 0) {
      setRevealedCount(1);
    }
  }, [inViewSection]);

  const handleLike = async (e: React.MouseEvent, proj: any) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleLike(proj, () => {
      setProjects(prev => [...prev]);
    });
  };

  // Cascade: each card hands off to the next one part-way through its unfold
  const handleCardRevealed = React.useCallback((i: number) => {
    setRevealedCount((prev) => (prev === i + 1 ? prev + 1 : prev));
  }, []);

  // ─── "Voir moins": fold extra cards (bottom → top), glide up, then remove ──
  const extraCount = Math.max(0, filteredProjects.length - INITIAL_COUNT);
  const foldDelay = (i: number) => (filteredProjects.length - 1 - i) * FOLD_STAGGER;

  const collapse = () => {
    if (collapsing) return;
    setCollapsing(true);
    const foldMs = ((extraCount - 1) * FOLD_STAGGER + FOLD_DURATION) * 1000;
    const SCROLL_MS = 520;
    setTimeout(() => {
      flashScrollTo("#projets", -60, SCROLL_MS);
      // remove the cards once the viewport is anchored on top → no visible jump
      setTimeout(() => {
        setShowAll(false);
        setCollapsing(false);
        setRevealedCount((c) => Math.min(c, INITIAL_COUNT + 1));
      }, SCROLL_MS + 40);
    }, Math.max(0, foldMs - 120));
  };

  const handleCardClick = (proj: any) => {
    const isWeb = proj.category === "Web & Interactif";
    if (isWeb && proj.link) {
      window.open(proj.link, '_blank', 'noreferrer');
    } else {
      setSelectedProject(proj);
    }
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) {
      return url.replace('watch?v=', 'embed/');
    }
    if (url.includes('youtu.be/')) {
      return url.replace('youtu.be/', 'youtube.com/embed/');
    }
    if (url.includes('vimeo.com/')) {
      return url.replace('vimeo.com/', 'player.vimeo.com/video/');
    }
    return url;
  };

  return (
    <motion.section 
      id="projets"
      initial="hidden"
      whileInView="show"
      onViewportEnter={() => setInViewSection(true)}
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08 } }
      }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-6">
        <motion.div variants={STAGGER_VARIANTS} className="flex items-center gap-4">
          <div className="w-12 h-px bg-samurai-red" />
          <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
            Projets Sélectionnés
          </DynamicTextReveal>
        </motion.div>
      </div>
      <p className="text-sm text-white/40 font-light leading-relaxed max-w-2xl mb-12">
        Une sélection de réalisations alliant développement sur mesure, modélisation 3D et direction artistique.
      </p>

      <FeaturedProject />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
        <motion.div variants={STAGGER_VARIANTS} className="flex flex-wrap lg:flex-nowrap items-center gap-4 justify-start md:justify-end">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 flex-shrink min-w-0">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => {
                  setFilter(cat.value);
                  setShowAll(false);
                  setCurrentIndex(0);
                }}
                className={`relative px-3 py-2 text-[10px] font-mono uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap flex-shrink-0 ${
                  filter === cat.value
                    ? 'text-white font-bold' 
                    : 'text-white/30 hover:text-white/60'
                }`}
              >
                <DynamicTextReveal>
                  {cat.label}
                </DynamicTextReveal>
                {filter === cat.value && (
                  <motion.div 
                    layoutId="activeFilter"
                    className="absolute bottom-0 left-0 w-full h-px bg-samurai-red"
                  />
                )}
              </button>
            ))}
          </div>

          <div ref={sortRef} className="relative flex-shrink-0 z-30">
            <button
              type="button"
              onClick={() => setIsSortOpen((prev) => !prev)}
              className="flex items-center gap-3 bg-white/5 border border-white/10 text-white/80 text-[10px] font-mono uppercase tracking-widest px-4 py-2 hover:border-samurai-red/50 hover:text-white transition-all cursor-pointer whitespace-nowrap select-none group"
            >
              <span className="whitespace-nowrap">
                {SORT_OPTIONS.find(o => o.value === sortOption)?.label || "Trier par défaut"}
              </span>
              <motion.div
                animate={{ rotate: isSortOpen ? 180 : 0 }}
                transition={{ duration: 0.25 }}
              >
                <ChevronDown size={12} className="text-white/40 group-hover:text-samurai-red transition-colors" />
              </motion.div>
            </button>

            <AnimatePresence>
              {isSortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -24 }}
                  animate={{ 
                    opacity: 1, 
                    y: 0, 
                    transition: { 
                      type: "spring", 
                      stiffness: 400, 
                      damping: 22, 
                      mass: 0.9 
                    } 
                  }}
                  exit={{ 
                    opacity: 0, 
                    y: -30, 
                    transition: { 
                      delay: SORT_OPTIONS.length * 0.045 + 0.08, 
                      duration: 0.2, 
                      ease: [0.32, 0, 0.67, 0] 
                    } 
                  }}
                  className="absolute right-0 mt-2 w-52 bg-samurai-ink border border-white/15 shadow-2xl p-1.5 space-y-1.5 z-40"
                >
                  {SORT_OPTIONS.map((opt, i, arr) => {
                    const isSelected = sortOption === opt.value;
                    return (
                      <motion.button
                        key={opt.value}
                        custom={{ index: i, total: arr.length }}
                        variants={BRICK_VARIANTS}
                        initial="hidden"
                        animate="show"
                        exit="exit"
                        type="button"
                        onClick={() => {
                          setSortOption(opt.value);
                          setCurrentIndex(0);
                          setIsSortOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 text-[10px] font-mono uppercase tracking-widest flex items-center justify-between transition-colors border select-none ${
                          isSelected 
                            ? 'text-white bg-white/10 font-bold border-samurai-red shadow-[inset_3px_0_0_#b32626]' 
                            : 'text-white/60 hover:text-white bg-white/[0.03] hover:bg-white/10 border-white/5 hover:border-white/20'
                        }`}
                      >
                        <span className="whitespace-nowrap">{opt.label}</span>
                        {isSelected ? (
                          <div className="w-1.5 h-1.5 rounded-full bg-samurai-red shadow-[0_0_8px_#b32626]" />
                        ) : (
                          <div className="w-1 h-1 bg-white/20" />
                        )}
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 md:gap-4 lg:gap-8">
        <AnimatePresence mode="popLayout">
          {filteredProjects
            .slice(0, showAll ? undefined : INITIAL_COUNT)
            .map((proj, i) => (
              <ProjectCard
                key={proj.id}
                proj={proj}
                index={i}
                active={revealedCount > i}
                onRevealed={handleCardRevealed}
                onOpen={handleCardClick}
                onLike={handleLike}
                fold={collapsing && i >= INITIAL_COUNT ? foldDelay(i) : null}
              />
            ))}
        </AnimatePresence>
      </div>

      {/* Show More / Less Button */}
      <AnimatePresence>
        {filteredProjects.length > INITIAL_COUNT && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.5 }}
            className="flex justify-center mt-16"
          >
            <button
              disabled={collapsing}
              aria-expanded={showAll}
              onClick={() => (showAll ? collapse() : setShowAll(true))}
              className="group relative flex items-center gap-4 overflow-hidden border border-white/10 bg-white/5 px-12 py-4 text-white/60 transition-all duration-500 hover:border-samurai-red/50 hover:text-white active:scale-[0.97] disabled:pointer-events-none cursor-pointer"
            >
              <div className="absolute inset-0 -translate-x-full bg-samurai-red/10 transition-transform duration-500 group-hover:translate-x-0" />
              {/* Progress bar while folding */}
              <motion.div
                initial={false}
                animate={{ scaleX: collapsing ? 1 : 0 }}
                transition={{ duration: collapsing ? (extraCount - 1) * FOLD_STAGGER + FOLD_DURATION + 0.5 : 0.2, ease: "linear" }}
                className="absolute bottom-0 left-0 h-px w-full origin-left bg-samurai-red"
              />
              <span className="relative z-10 grid overflow-hidden text-[10px] font-mono uppercase tracking-[0.4em]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={showAll ? "less" : "more"}
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-110%" }}
                    transition={{ duration: 0.4, ease: OUT_EASE }}
                    className="block"
                  >
                    {showAll ? "Voir moins" : "Voir plus"}
                  </motion.span>
                </AnimatePresence>
              </span>
              <motion.span
                animate={{ rotate: showAll ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="relative z-10 inline-flex"
              >
                <ChevronDown size={14} className="transition-transform group-hover:translate-y-0.5" />
              </motion.span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simplified Project Modal - Pure Geometric Shape with Actions */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12 bg-black/95 backdrop-blur-sm cursor-zoom-out"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              className={`relative bg-samurai-ink border border-white/10 flex flex-col overflow-hidden group/modal ${
                selectedProject.category === "Vidéo & Animation" ? "w-full max-w-5xl aspect-video" : "w-full max-w-2xl aspect-square"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Blade Edge Accents - Subtle */}
              <div className="absolute top-0 left-0 w-full h-px bg-white/10 z-20" />
              <div className="absolute bottom-0 left-0 w-full h-px bg-white/10 z-20" />
              
              {/* Media Container */}
              <div className="w-full h-full relative bg-black">
                {selectedProject.category === "Vidéo & Animation" ? (
                  <iframe 
                    src={`${getEmbedUrl(selectedProject.link)}?autoplay=1&mute=1`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <img 
                    src={selectedProject.image} 
                    alt={selectedProject.name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}

                {/* Minimal Close Button */}
                <button 
                  onClick={() => setSelectedProject(null)}
                  className="absolute top-6 right-6 z-30 text-white/40 hover:text-samurai-red transition-all p-2 bg-black/60 border border-white/10"
                >
                  <X size={20} />
                </button>

                {/* Bottom Actions Overlay */}
                <div className="absolute bottom-0 inset-x-0 p-8 flex justify-center opacity-0 group-hover/modal:opacity-100 transition-opacity duration-500 bg-gradient-to-t from-black/80 to-transparent z-20">
                  <div className="flex items-center gap-12">
                    <button 
                      onClick={(e) => handleLike(e, selectedProject)}
                      className={`flex items-center gap-3 transition-all hover:scale-110 ${selectedProject.likedByUser ? 'text-samurai-red' : 'text-white/60 hover:text-white'}`}
                    >
                      <Heart size={20} className={selectedProject.likedByUser ? 'fill-current' : ''} />
                      <span className="text-[10px] font-mono uppercase tracking-[0.3em]">{selectedProject.likes || 0}</span>
                    </button>

                    <div className="w-px h-4 bg-white/10" />

                    {selectedProject.link && (
                      <a 
                        href={selectedProject.link} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="flex items-center gap-3 text-white/60 hover:text-samurai-red transition-all hover:scale-110"
                      >
                        <ExternalLink size={20} />
                        <DynamicTextReveal className="text-[10px] font-mono uppercase tracking-[0.3em]">
                          Explorer
                        </DynamicTextReveal>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
