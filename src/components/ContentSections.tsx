import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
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

  return (
    <section className="py-12 bg-samurai-ink border-t border-white/5 overflow-hidden">
      <div className="relative flex overflow-hidden">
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
            <div key={i} className="flex items-center gap-4 group">
              <img 
                src={sw.icon} 
                alt={sw.name} 
                className={`w-6 h-6 opacity-20 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500 ${sw.invert ? 'brightness-0 invert' : 'grayscale group-hover:grayscale-0'}`}
                referrerPolicy="no-referrer"
              />
              <span className="text-xl md:text-2xl font-serif font-bold text-white/10 group-hover:text-white transition-colors duration-500 uppercase tracking-tighter italic">
                {sw.name}
              </span>
              <div className="w-1.5 h-1.5 rounded-full bg-samurai-red/20 group-hover:bg-samurai-red transition-colors mx-4" />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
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
        <motion.div variants={STAGGER_VARIANTS} className="flex max-w-[330px] items-start gap-2 text-white/40 sm:max-w-none sm:items-center sm:gap-3">
          <MapPin size={14} className="mt-0.5 shrink-0 text-samurai-red sm:mt-0" />
          <DynamicTextReveal block delay={0.1} className="text-[10px] font-mono leading-relaxed tracking-[0.16em] text-white/40 uppercase sm:text-xs sm:leading-normal sm:tracking-[0.3em]">
            Basé à Antananarivo, Madagascar • Disponible à l’international
          </DynamicTextReveal>
        </motion.div>
        
        <div className="space-y-2">
          <motion.h1 
            variants={STAGGER_VARIANTS}
            className="text-4xl sm:text-6xl md:text-9xl font-serif font-bold text-white tracking-tighter leading-none relative overflow-hidden"
          >
            <DynamicTextReveal as="span" barColor="bg-samurai-red" delay={0.25} duration={0.8}>
              {coverTitle || "Andi Armis"}
            </DynamicTextReveal>
          </motion.h1>
          <motion.div 
            variants={STAGGER_VARIANTS}
            className="h-1 w-24 bg-samurai-red"
          />
          {coverSubtitle && (
            <DynamicTextReveal block delay={0.35} className="text-[11px] leading-relaxed tracking-[0.12em] sm:text-sm sm:tracking-widest md:text-base font-mono uppercase text-white/50">
              {coverSubtitle}
            </DynamicTextReveal>
          )}
        </div>
        
        <motion.p 
          variants={STAGGER_VARIANTS}
          className="max-w-2xl text-[15px] md:text-2xl text-white/60 font-light leading-relaxed italic font-serif"
        >
          {aboutDescription && (
            <DynamicTextReveal block delay={0.45} duration={0.8} className="text-[15px] md:text-2xl text-white/60 font-light leading-relaxed italic font-serif">
              <span dangerouslySetInnerHTML={{ __html: aboutDescription }} />
            </DynamicTextReveal>
          )}
        </motion.p>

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

function ExperienceCard({ exp, index, total }: { exp: any; index: number; total: number }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;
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
      className={`group relative flex h-full cursor-pointer flex-col border p-6 outline-none transition-colors duration-500 focus-visible:border-samurai-red/60 ${
        open ? "border-samurai-red/30 bg-white/[0.035]" : "border-white/5 bg-white/[0.02]"
      }`}
    >
      {/* Left blade accent */}
      <div
        className={`absolute left-0 top-0 w-1 bg-samurai-red transition-all duration-500 ${open ? "h-full" : "h-0"}`}
      />

      {/* Toggle indicator */}
      <div
        className={`absolute right-5 top-5 flex h-6 w-6 items-center justify-center border transition-all duration-500 ${
          open ? "rotate-45 border-samurai-red text-samurai-red" : "border-white/10 text-white/40"
        }`}
        aria-hidden
      >
        <span className="text-sm leading-none">+</span>
      </div>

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
              className={`absolute left-0 top-[0.6em] h-px transition-all duration-500 ${
                open ? "w-2.5 bg-samurai-red" : "w-1.5 bg-white/30"
              }`}
            />
            <div
              className={`text-sm font-medium transition-colors duration-300 ${open ? "text-white/90" : "text-white/60"}`}
            >
              {pt.title}
            </div>
            {pt.body && (
              <div
                className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <p
                    className={`pt-1.5 text-sm font-light leading-relaxed text-white/50 transition-all duration-500 ${
                      open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
                    }`}
                    style={{ transitionDelay: open ? `${80 + j * 70}ms` : "0ms" }}
                  >
                    {pt.body}
                  </p>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* Hint */}
      <div
        className={`mt-auto pt-5 text-[9px] font-mono uppercase tracking-[0.3em] transition-colors duration-300 ${
          open ? "text-samurai-red/70" : "text-white/25"
        }`}
      >
        {pinned ? "Réduire" : open ? "Cliquer pour épingler" : "Voir les détails"}
      </div>
    </motion.div>
  );
}

export function Experience({ experiences }: { experiences: any[] }) {
  return (
    <section>
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" delay={0.1} className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Expérience
        </DynamicTextReveal>
      </div>

      <div className="mx-auto grid max-w-4xl items-stretch gap-4 md:grid-cols-3">
        {experiences.map((exp, i, arr) => (
          <ExperienceCard key={exp.id || i} exp={exp} index={i} total={arr.length} />
        ))}
      </div>
    </section>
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
              <div className="flex flex-wrap gap-3">
                {category.skills.map((skill, k) => (
                  <span
                    key={skill.id || `${skill.name}-${k}`}
                    className="px-4 py-2 bg-white/5 border border-white/5 hover:border-samurai-red/30 transition-all duration-300"
                  >
                    <DynamicTextReveal className="text-white/60 text-[10px] font-mono uppercase tracking-widest hover:text-white">
                      {skill.name}
                    </DynamicTextReveal>
                  </span>
                ))}
              </div>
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
