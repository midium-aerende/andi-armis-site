import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Download, Gamepad2, Monitor, Smartphone } from "lucide-react";

// ─── Pièce maîtresse ─────────────────────────────────────────────────────────
const BASE = "https://tanabus-telechargement.web.app/apercu/";
const FEATURED = {
  name: "TANA BUS",
  tagline: "Le simulateur de taxi-be d'Antananarivo",
  desc: "Vraie carte d'Antananarivo issue d'OpenStreetMap, vrais arrêts, passagers qui montent, paient et descendent, circulation vivante, météo et heure en temps réel : jour, nuit, pluie.",
  download: "https://tanabus-telechargement.web.app/",
  play: "https://tanabus-jeu.web.app",
  // High-res: 1920px hero renders (1000px on small screens) + 1280px screenshots
  shots: [
    { src: "hero-doree-1920.webp", srcSet: "hero-doree-1000.webp 1000w, hero-doree-1920.webp 1920w", label: "Lac Anosy — heure dorée" },
    { src: "hero-pluie-1920.webp", srcSet: "hero-pluie-1000.webp 1000w, hero-pluie-1920.webp 1920w", label: "Pluie sur le pare-brise" },
    { src: "hero-nuit-1920.webp", srcSet: "hero-nuit-1000.webp 1000w, hero-nuit-1920.webp 1920w", label: "Nuit, phares allumés" },
    { src: "hero-jour-1920.webp", srcSet: "hero-jour-1000.webp 1000w, hero-jour-1920.webp 1920w", label: "Départ en journée" },
    { src: "09-gameplay-coucher-soleil-1280.webp", label: "Coucher de soleil" },
    { src: "14-mobile-conduite-commandes-tactiles-1280.webp", label: "Android — commandes tactiles" },
  ] as { src: string; srcSet?: string; label: string }[],
};

const SHOT_MS = 4200;
const EASE = [0.22, 1, 0.36, 1] as const;

export function FeaturedProject() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const reduce = useReducedMotion();
  const [shot, setShot] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = FEATURED.shots.length;

  useEffect(() => {
    if (!inView || paused) return;
    const t = setInterval(() => setShot((s) => (s + 1) % n), SHOT_MS);
    return () => clearInterval(t);
  }, [inView, paused, n]);

  const go = (d: number) => setShot((s) => (s + d + n) % n);

  // Preload all shots once visible, so each transition is crisp immediately
  useEffect(() => {
    if (!inView) return;
    FEATURED.shots.forEach((sh) => {
      const img = new Image();
      if (sh.srcSet) {
        img.srcset = sh.srcSet.replace(/(^|, )/g, `$1${BASE}`);
        img.sizes = "(min-width: 1024px) 58vw, 100vw";
      }
      img.src = BASE + sh.src;
    });
  }, [inView]);

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0 }}
      animate={inView ? { opacity: 1 } : undefined}
      transition={{ duration: 0.2 }}
      className="relative -mx-6 mb-20 sm:-mx-10 lg:-mx-32 xl:-mx-44"
    >
      {/* Katana slash across the top */}
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={inView ? { scaleX: [0, 1, 1], opacity: [1, 1, 0.35] } : undefined}
        transition={{ duration: 1, times: [0, 0.4, 1], ease: EASE }}
        className="absolute inset-x-0 -top-px z-20 h-[2px] origin-left bg-gradient-to-r from-transparent via-samurai-red to-white shadow-[0_0_14px_rgba(220,38,38,0.8)]"
      />

      <motion.div
        initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
        animate={inView ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={{ delay: reduce ? 0 : 0.25, duration: reduce ? 0 : 0.9, ease: [0.76, 0, 0.24, 1] }}
        className="grid overflow-hidden lg:grid-cols-[1.35fr_1fr]"
      >
        {/* ── Screenshot showcase ── */}
        <div
          className="group relative aspect-video lg:aspect-auto lg:min-h-[480px]"
          onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          {/* Image layer — bleeds under the info panel on desktop, faded into the page on both sides */}
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 overflow-hidden lg:-right-[74%]">
          <AnimatePresence initial={false}>
            <motion.img
              key={shot}
              src={BASE + FEATURED.shots[shot].src}
              srcSet={FEATURED.shots[shot].srcSet?.replace(/(^|, )/g, `$1${BASE}`)}
              sizes="(min-width: 1024px) 58vw, 100vw"
              decoding="async"
              alt={`${FEATURED.name} — ${FEATURED.shots[shot].label}`}
              referrerPolicy="no-referrer"
              draggable={false}
              initial={{ opacity: 0, scale: 1.08, clipPath: "inset(0% 0% 0% 100%)" }}
              animate={{ opacity: 1, scale: 1.0, clipPath: "inset(0% 0% 0% 0%)" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: EASE, scale: { duration: SHOT_MS / 1000 + 1, ease: "linear" } }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
            {/* Left fade */}
            <div className="absolute inset-y-0 left-0 w-[16%] bg-gradient-to-r from-[#0D0D10] via-[#0D0D10]/60 to-transparent lg:w-[24%]" />
            {/* Right fade: narrow on mobile, wide under the text on desktop */}
            <div className="absolute inset-y-0 right-0 w-[16%] bg-gradient-to-l from-[#0D0D10] via-[#0D0D10]/60 to-transparent lg:w-[58%] lg:bg-[linear-gradient(to_left,#0D0D10_0%,rgba(13,13,16,0.92)_45%,rgba(13,13,16,0.55)_75%,transparent_100%)]" />
            {/* Top / bottom fades */}
            <div className="absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-[#0D0D10] via-[#0D0D10]/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[#0D0D10] via-[#0D0D10]/50 to-transparent lg:h-[30%]" />
          </div>

          {/* Label — same language as the section headers: red hairline + mono caps */}
          <div className="absolute left-[12%] top-6 flex items-center gap-3 sm:left-10 lg:left-32 xl:left-44">
            <span className="h-px w-8 bg-samurai-red" />
            <span className="text-[9px] font-mono font-bold uppercase tracking-[0.35em] text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
              Pièce maîtresse
            </span>
          </div>
          {/* Caption + progress */}
          <div className="absolute bottom-5 left-[12%] right-[12%] flex items-end justify-between gap-4 sm:left-10 sm:right-10 lg:left-32 lg:right-4 xl:left-44">
            <AnimatePresence mode="wait">
              <motion.span
                key={shot}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -6, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/70"
              >
                {FEATURED.shots[shot].label}
              </motion.span>
            </AnimatePresence>
            <div className="flex gap-1.5">
              {FEATURED.shots.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Capture ${i + 1}`}
                  onClick={() => setShot(i)}
                  className="relative h-6 w-5 sm:w-7"
                >
                  <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden bg-white/20">
                    {i === shot && (
                      <motion.span
                        key={`${shot}-${paused}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: paused ? 0.5 : 1 }}
                        transition={{ duration: paused ? 0.2 : SHOT_MS / 1000, ease: "linear" }}
                        className="absolute inset-0 origin-left bg-samurai-red"
                      />
                    )}
                    {i < shot && <span className="absolute inset-0 bg-white/50" />}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Click zones (desktop) */}
          <button aria-label="Capture précédente" onClick={() => go(-1)} className="absolute inset-y-0 left-0 hidden w-1/4 cursor-pointer md:block" />
          <button aria-label="Capture suivante" onClick={() => go(1)} className="absolute inset-y-0 right-0 hidden w-1/4 cursor-pointer md:block" />
        </div>

        {/* ── Info panel ── */}
        <motion.div
          initial="hidden"
          animate={inView ? "show" : "hidden"}
          variants={{ hidden: {}, show: { transition: { delayChildren: 0.7, staggerChildren: 0.08 } } }}
          className="relative z-10 flex min-w-0 flex-col justify-center gap-3 px-6 py-5 sm:gap-5 sm:px-10 sm:py-8 lg:py-10 lg:pl-6 lg:pr-32 xl:pr-44"
        >
          {[
            <div key="cat" className="text-[9px] font-mono font-bold uppercase tracking-[0.3em] text-samurai-red">
              Jeu · Simulation 3D · Développement
            </div>,
            <h4 key="t" className="font-serif text-3xl font-bold leading-none text-white sm:text-5xl">
              TANA <span className="italic text-samurai-red">BUS</span>
            </h4>,
            <p key="tg" className="font-serif text-base italic leading-snug text-white/70 sm:text-lg">{FEATURED.tagline}</p>,
            <p key="d" className="line-clamp-3 text-[13px] font-light leading-relaxed text-white/50 sm:line-clamp-none sm:text-sm">{FEATURED.desc}</p>,
            <div key="p" className="flex items-center gap-3 whitespace-nowrap text-[9px] font-mono uppercase tracking-wider text-white/40 sm:gap-4 sm:text-[10px] sm:tracking-widest">
              <span className="flex items-center gap-1.5"><Monitor size={12} /> Windows<span className="hidden sm:inline"> 10/11</span></span>
              <span className="flex items-center gap-1.5"><Smartphone size={12} /> Android<span className="hidden sm:inline"> 8+</span></span>
              <span className="flex items-center gap-1.5"><Gamepad2 size={12} /> Web</span>
            </div>,
            <div key="c" className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap sm:gap-3 sm:pt-2">
              <a
                href={FEATURED.play}
                target="_blank"
                rel="noreferrer"
                className="echo-btn group relative flex items-center justify-center gap-2 bg-samurai-red px-3 py-3 sm:px-5 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-white transition-transform active:scale-[0.97]"
              >
                <span aria-hidden className="echo-ring" />
                <span aria-hidden className="echo-ring" />
                <span aria-hidden className="echo-ring" />
                <Gamepad2 size={15} className="relative transition-transform duration-300 group-hover:-rotate-12" />
                <span className="relative">Jouer<span className="hidden sm:inline"> en ligne</span></span>
              </a>
              <a
                href={FEATURED.download}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-center gap-2 border border-white/15 bg-white/5 px-3 py-3 sm:px-5 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-white/80 transition-all hover:border-samurai-red/60 hover:text-white active:scale-[0.97]"
              >
                <Download size={15} className="transition-transform duration-300 group-hover:translate-y-0.5" />
                Télécharger<span className="hidden sm:inline"> la démo</span>
              </a>
            </div>,
          ].map((child, i) => (
            <motion.div
              key={i}
              variants={{
                hidden: { opacity: 0, y: 16 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
              }}
            >
              {child}
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </motion.article>
  );
}

export default FeaturedProject;
