import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { initialData } from './data';
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, db, provider } from "./firebase";
import { 
  storeVisitorIP, 
  listenForVisitor, 
  getGeneralSettings, 
  getAboutSettings,
  getCollection,
  testConnection,
  migrateDataToFirebase,
  toggleLike,
  fetchLikesForProjects
} from './functions';
import { 
  Github, 
  Linkedin, 
  Mail, 
  MapPin, 
  Briefcase,
  Code2,
  Palette,
  ExternalLink,
  HelpCircle,
  Send,
  ChevronDown,
  ChevronUp,
  Phone,
  Facebook,
  Coffee,
  Heart,
  Eye,
  Maximize2,
  X,
  Play,
  Volume2,
  VolumeX,
  Loader2,
  Settings,
  MessageSquare,
  Quote
} from 'lucide-react';
import emailjs from '@emailjs/browser';
import SiteBuilder from './components/SiteBuilder';
import { DynamicTextReveal } from './components/DynamicTextReveal';
import CustomCursor from './components/CustomCursor';


// Enhanced Stagger with better easing and snappier animation
const STAGGER_VARIANTS: any = {
  hidden: { opacity: 0, y: 12 },
  show: { 
    opacity: 1, 
    y: 0, 
    transition: { 
      type: "tween", 
      duration: 0.45,
      ease: [0.25, 0.46, 0.45, 0.94] // smooth, slightly bouncy
    } 
  },
};

// Scroll Velocity Engine: adapte la cadence et la vitesse des animations de carte à la vélocité du défilement
let globalScrollVelocity = 0;
let lastScrollY = typeof window !== "undefined" ? window.pageYOffset : 0;
let lastScrollTimestamp = typeof performance !== "undefined" ? performance.now() : 0;
let velocityResetTimer: any = null;

if (typeof window !== "undefined") {
  window.addEventListener(
    "scroll",
    () => {
      const now = performance.now();
      const currentY = window.pageYOffset || document.documentElement.scrollTop;
      const dt = Math.max(now - lastScrollTimestamp, 10);
      const dy = Math.abs(currentY - lastScrollY);
      const instantaneousVelocity = (dy / dt) * 1000; // pixels per second

      // Moyenne mobile réactive pour un étalonnage fluide
      globalScrollVelocity = globalScrollVelocity * 0.5 + instantaneousVelocity * 0.5;
      lastScrollY = currentY;
      lastScrollTimestamp = now;

      if (velocityResetTimer) clearTimeout(velocityResetTimer);
      velocityResetTimer = setTimeout(() => {
        globalScrollVelocity = 0;
      }, 140);
    },
    { passive: true }
  );
}

export function getScrollVelocityFactor(overrideVelocity?: number): number {
  const v = overrideVelocity !== undefined ? overrideVelocity : globalScrollVelocity;
  // Enhanced velocity response for snappier animations
  // 0 px/s -> 1.0 (calm)
  // 400 px/s -> ~0.65 (accelerated)
  // 1400+ px/s -> 0.15 (ultra-fast flash)
  const clamped = Math.min(Math.max(v, 0), 1800);
  const factor = 1 - (clamped / 1800) * 0.85; // More aggressive scaling
  return Math.max(0.15, Math.min(1.0, factor));
}

// Single Card Animation Sequence (déclenché séquentiellement carte par carte)
export const PROJECT_CARD_CONTAINER_VARIANTS: any = {
  hidden: {
    opacity: 0,
  },
  show: {
    opacity: 1,
    transition: {
      duration: 0.1,
    },
  },
  exit: (custom: any = 0) => {
    const index = typeof custom === 'number' ? custom : (custom?.index ?? 0);
    return {
      opacity: 0,
      scale: 0.95,
      transition: {
        delay: index * 0.03,
        duration: 0.15,
      },
    };
  },
};

// Étape 1: Flèche Katana rouge (traverse de gauche à droite de la carte active) - OPTIMIZED
export const PROJECT_ARROW_VARIANTS: any = {
  hidden: {
    opacity: 0,
    left: "0%",
  },
  show: (custom: any = 0) => {
    const vFactor = custom?.velocityFactor ?? getScrollVelocityFactor();
    const arrowDuration = Math.max(0.06, 0.15 * vFactor); // Faster default
    return {
      opacity: [0, 1, 1, 0],
      left: ["0%", "0%", "100%", "101%"],
      transition: {
        delay: 0,
        duration: arrowDuration,
        times: [0, 0.05, 0.92, 1],
        ease: [0.16, 0.95, 0.2, 1], // Snappier curve
      },
    };
  },
};

// Étape 2: Sillage Slash Trail rouge vif parfaitement aligné - OPTIMIZED
export const PROJECT_LINE_VARIANTS: any = {
  hidden: {
    scaleX: 0,
    transformOrigin: "left center",
    opacity: 0,
  },
  show: (custom: any = 0) => {
    const vFactor = custom?.velocityFactor ?? getScrollVelocityFactor();
    const lineDuration = Math.max(0.1, 0.2 * vFactor); // Faster
    return {
      scaleX: [0, 1, 1, 1],
      opacity: [0, 1, 1, 0],
      transformOrigin: "left center",
      transition: {
        delay: 0,
        duration: lineDuration,
        times: [0, 0.4, 0.75, 1],
        ease: [0.34, 1.56, 0.64, 1], // Elastic curve for snap
      },
    };
  },
};

// Étape 3: Déploiement vertical fluide (déclenche la carte suivante à la fin de l'animation) - OPTIMIZED
export const PROJECT_BODY_UNFURL_VARIANTS: any = {
  hidden: {
    scaleY: 0,
    opacity: 0,
    transformOrigin: "top center",
  },
  show: (custom: any = 0) => {
    const vFactor = custom?.velocityFactor ?? getScrollVelocityFactor();
    const bodyDelay = 0.03 * vFactor; // Reduced delay
    const bodyDuration = Math.max(0.1, 0.18 * vFactor); // Faster
    return {
      scaleY: 1,
      opacity: 1,
      transformOrigin: "top center",
      transition: {
        delay: bodyDelay,
        duration: bodyDuration,
        ease: [0.2, 0.9, 0.4, 0.95], // Smoother overshoot
      },
    };
  },
};

// Sequential construction (1 by 1 in order) and deconstruction (1 by 1 in reverse order) - OPTIMIZED
export const CONSTRUCTION_VARIANTS: any = {
  hidden: {
    opacity: 0,
    y: 40,
    scale: 0.92,
  },
  show: (custom: any = 0) => {
    const index = typeof custom === 'number' ? custom : (custom?.index ?? 0);
    return {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: index * 0.065, // Slightly faster stagger
        duration: 0.48, // Faster
        ease: [0.25, 0.46, 0.45, 0.94], // Better curve
      },
    };
  },
  exit: (custom: any = 0) => {
    const index = typeof custom === 'number' ? custom : (custom?.index ?? 0);
    const total = typeof custom === 'object' && custom?.total ? custom.total : 6;
    const reverseIndex = Math.max(0, total - 1 - index);
    return {
      opacity: 0,
      y: 30,
      scale: 0.92,
      transition: {
        delay: reverseIndex * 0.04, // Faster exit
        duration: 0.3,
        ease: [0.25, 0.1, 0.82, 0.56], // Snappier exit
      },
    };
  },
};

// Physical Heavy Gravity Drop Brick Assembly (drops with weight from above onto the base stack) & upward disassembly - OPTIMIZED
export const BRICK_VARIANTS: any = {
  hidden: {
    opacity: 0,
    y: -80,
    scale: 0.85,
  },
  show: (custom: any = 0) => {
    const index = typeof custom === 'number' ? custom : (custom?.index ?? 0);
    const total = typeof custom === 'object' && custom?.total ? custom.total : 5;
    // Base at the bottom drops down and lands with heavy weight first (delay 0), then each brick on top drops and settles
    const stackFromBottomIndex = Math.max(0, total - 1 - index);
    return {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: stackFromBottomIndex * 0.055, // Faster stagger
        type: "spring",
        stiffness: 520, // More responsive
        damping: 16, // Snappier
        mass: 1.0,
      },
    };
  },
  exit: (custom: any = 0) => {
    const index = typeof custom === 'number' ? custom : (custom?.index ?? 0);
    // Disassembly: top brick shoots back upward first, followed sequentially by lower bricks
    const removeFromTopIndex = index;
    return {
      opacity: 0,
      y: -70,
      scale: 0.85,
      transition: {
        delay: removeFromTopIndex * 0.035, // Faster exit
        duration: 0.16,
        ease: [0.4, 0.05, 0.8, 0.1], // Sharper exit
      },
    };
  },
};

// Ultra-fast Flash-Ease Auto Scroll (vitesse flash avec courbe katana exponentielle)
export function flashScrollTo(target: string | HTMLElement, offset: number = -50, duration: number = 380) {
  let targetElement: HTMLElement | null = null;
  if (typeof target === 'string') {
    targetElement = document.querySelector(target) || document.getElementById(target.replace('#', ''));
  } else {
    targetElement = target;
  }
  
  if (!targetElement) return;
  
  const startY = window.pageYOffset || document.documentElement.scrollTop;
  const targetRect = targetElement.getBoundingClientRect();
  const targetY = targetRect.top + startY + offset;
  const distance = targetY - startY;
  
  if (Math.abs(distance) < 5) return;
  
  const startTime = performance.now();
  
  // Flash Ease Out Expo: départ fulgurant et freinage net ultra-dynamique
  const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
  
  const step = (currentTime: number) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeProgress = easeOutExpo(progress);
    
    window.scrollTo({
      top: startY + distance * easeProgress,
      behavior: 'auto'
    });
    
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  };
  
  requestAnimationFrame(step);
}

export default function App() {
  const [coverTitle, setCoverTitle] = useState("");
  const [coverSubtitle, setCoverSubtitle] = useState("");
  const [aboutDescription, setAboutDescription] = useState("");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToastMessage, setAuthToastMessage] = useState("");
  const [visitorCount, setVisitorCount] = useState(0);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const [experiences, setExperiences] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [portfolioProjects, setPortfolioProjects] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);

  const isAdmin = currentUser?.email?.toLowerCase() === 'andrisoamoi@gmail.com'.toLowerCase();

  useEffect(() => {
    // Global page load events
    testConnection();

    // One-time migration if requested or needed
    const hasMigrated = localStorage.getItem('firebase_migrated');
    if (!hasMigrated) {
      // Set to true by default to prevent visitors from failing migration writes.
      // Admins can still trigger migration manually via the Dojo Master Builder.
      localStorage.setItem('firebase_migrated', 'true');
    }

    storeVisitorIP();
    const unsubscribeVisitor = listenForVisitor((count) => setVisitorCount(count));

    // General settings
    getGeneralSettings().then((settings) => {
      if (settings) {
        setCoverTitle(settings.coverTitle);
        setCoverSubtitle(settings.coverSubtitle);
      } else {
        setCoverTitle(initialData.settings.coverTitle);
        setCoverSubtitle(initialData.settings.coverSubtitle);
      }
    }).catch(() => {
      setCoverTitle(initialData.settings.coverTitle);
      setCoverSubtitle(initialData.settings.coverSubtitle);
    });

    // About settings
    getAboutSettings().then((settings) => {
      if (settings) {
        setAboutDescription(settings.description);
      } else {
        setAboutDescription(initialData.settings.aboutDescription);
      }
    }).catch(() => {
      setAboutDescription(initialData.settings.aboutDescription);
    });

    // Fetch lists
    getCollection('experiences').then(data => {
      console.log("Fetched experiences:", data);
      if (data.length > 0) {
        setExperiences(data);
      } else {
        console.log("Experiences empty, using fallback.");
        setExperiences(initialData.experiencesPro.map((e, i) => ({ id: `exp_${i}`, role: e.poste, company: e.entreprise, date: e.periode, description: e.description, order: i })));
      }
    }).catch((err) => {
      console.error("Error fetching experiences:", err);
      setExperiences(initialData.experiencesPro.map((e, i) => ({ id: `exp_${i}`, role: e.poste, company: e.entreprise, date: e.periode, description: e.description, order: i })));
    });

    getCollection('skills').then(data => {
      console.log("Fetched skills:", data);
      if (data.length > 0) {
        setSkills(data);
      } else {
        console.log("Skills empty, using fallback.");
        setSkills(initialData.skills.map((s, i) => ({ id: `skill_${i}`, name: s.name, level: s.level, category: s.name.includes('Blender') || s.name.includes('Photoshop') || s.name.includes('Illustrator') || s.name.includes('SolidWorks') || s.name.includes('AfterEffect') ? "Création & 3D" : "Développement", order: i })));
      }
    }).catch((err) => {
      console.error("Error fetching skills:", err);
      setSkills(initialData.skills.map((s, i) => ({ id: `skill_${i}`, name: s.name, level: s.level, category: i < 5 ? "Développement" : "Création & 3D", order: i })));
    });

    getCollection('portfolio_projects').then(data => {
      console.log("Fetched projects:", data);
      if (data.length > 0) {
        setPortfolioProjects(data);
      } else {
        console.log("Projects empty, using fallback.");
        const initial = [
          ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
          ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
          ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
        ];
        setPortfolioProjects(initial);
      }
    }).catch((err) => {
      console.error("Error fetching projects:", err);
      const initial = [
        ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
        ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
        ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
      ];
      setPortfolioProjects(initial);
    });

    getCollection('faqs').then(data => {
      console.log("Fetched faqs from Firebase:", data);
      // If Firebase has fewer FAQs than initialData, it might be an incomplete migration
      if (data && data.length >= initialData.faqs.length) {
        // Filter out any invalid items
        const validFaqs = data.filter((f: any) => f.q && f.a);
        if (validFaqs.length > 0) {
          setFaqs(validFaqs);
        } else {
          console.log("Firebase FAQs invalid, using fallback.");
          setFaqs(initialData.faqs);
        }
      } else {
        console.log("FAQs empty or incomplete in Firebase, using fallback.");
        setFaqs(initialData.faqs);
      }
    }).catch((err) => {
      console.error("Error fetching faqs:", err);
      setFaqs(initialData.faqs);
    });

    getCollection('testimonials').then(data => {
      if (data && data.length > 0) {
        setTestimonials(data);
      } else {
        setTestimonials(initialData.testimonials);
      }
    }).catch(() => {
      setTestimonials(initialData.testimonials);
    });

    // Firebase Auth listener
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setAuthToastMessage(`Connecté en tant que ${user.displayName || 'Utilisateur anonyme'}`);
      } else {
        setAuthToastMessage("Veuillez vous connecter avec Google pour accéder à toutes les fonctionnalités.");
      }
    });

    return () => {
      unsubscribeVisitor();
      unsubscribeAuth();
    };
  }, []);

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      setCurrentUser(result.user);
      setAuthToastMessage(`Connecté en tant que ${result.user.displayName || 'Utilisateur anonyme'}`);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user') {
        setAuthToastMessage("Connexion annulée: La fenêtre de connexion a été fermée.");
      } else if (error.code === 'unavailable') {
        setAuthToastMessage("Erreur de connexion: Vous êtes hors ligne.");
      } else {
        setAuthToastMessage(`Erreur lors de la connexion: ${error.message}`);
      }
      alert(authToastMessage); // Fallback for toast
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setAuthToastMessage("Déconnecté avec succès.");
    } catch (error: any) {
      setAuthToastMessage(`Erreur lors de la déconnexion: ${error.message}`);
      alert(authToastMessage);
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-samurai-red/40 selection:text-white bg-[#0D0D10] text-white relative overflow-x-hidden">
      <CustomCursor />
      <div className="grain-overlay" />
      
      {/* Decorative Vertical Label */}
      <div className="fixed left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-8 z-40">
        <div className="w-px h-24 bg-gradient-to-b from-transparent via-samurai-red/50 to-transparent" />
        <span className="writing-vertical text-[10px] uppercase tracking-[0.4em] text-white/20 font-mono">
          Portfolio Andi Armis
        </span>
        <div className="w-px h-24 bg-gradient-to-b from-transparent via-samurai-red/50 to-transparent" />
      </div>

      <Hero coverTitle={coverTitle} coverSubtitle={coverSubtitle} aboutDescription={aboutDescription} />
      
      <BackgroundMusic />

      {isAdmin && (
        <motion.button
          initial={{ x: 100 }}
          animate={{ x: 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsBuilderOpen(true)}
          className="fixed right-8 top-8 z-[60] flex items-center gap-3 px-6 py-3 bg-samurai-ink border border-samurai-red/30 text-white hover:border-samurai-red transition-all duration-300 shadow-2xl backdrop-blur-md group"
        >
          <Settings size={18} className="text-samurai-red group-hover:rotate-90 transition-transform duration-500" />
          <span className="text-[10px] font-mono uppercase tracking-[0.2em]">Dojo Master Builder</span>
        </motion.button>
      )}

      <SiteBuilder 
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        currentSettings={{
          coverTitle,
          coverSubtitle,
          aboutDescription,
          experiences,
          skills,
          portfolioProjects,
          faqs,
          testimonials
        }}
        onUpdate={(newSettings) => {
          if (newSettings.coverTitle !== undefined) setCoverTitle(newSettings.coverTitle);
          if (newSettings.coverSubtitle !== undefined) setCoverSubtitle(newSettings.coverSubtitle);
          if (newSettings.aboutDescription !== undefined) setAboutDescription(newSettings.aboutDescription);
          if (newSettings.experiences !== undefined) setExperiences(newSettings.experiences);
          if (newSettings.skills !== undefined) setSkills(newSettings.skills);
          if (newSettings.portfolioProjects !== undefined) setPortfolioProjects(newSettings.portfolioProjects);
          if (newSettings.faqs !== undefined) setFaqs(newSettings.faqs);
          if (newSettings.testimonials !== undefined) setTestimonials(newSettings.testimonials);
        }}
      />

      <main className="max-w-5xl mx-auto px-6 py-12 md:py-32 space-y-32 relative z-10">
        <Experience experiences={experiences} />
        <div className="blade-divider" />
        <Skills skills={skills} />
        <div className="blade-divider" />
        <Projects portfolioProjects={portfolioProjects} />
        <div className="blade-divider" />
        <Testimonials testimonials={testimonials} />
        <div className="blade-divider" />
        <FAQ faqs={faqs} />
        <div className="blade-divider" />
        <Contact />
      </main>
      
      <Footer currentUser={currentUser} onSignIn={signInWithGoogle} onSignOut={signOutUser} visitorCount={visitorCount} />
      
      <SoftwareMarquee />
    </div>
  );
}

function BackgroundMusic() {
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

function SoftwareMarquee() {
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

function Hero({ coverTitle, coverSubtitle, aboutDescription }: { coverTitle?: string, coverSubtitle?: string, aboutDescription?: string }) {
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
        <motion.div variants={STAGGER_VARIANTS} className="flex items-center gap-3 text-white/40 text-xs font-mono tracking-[0.3em] uppercase">
          <MapPin size={14} className="text-samurai-red" />
          <DynamicTextReveal delay={0.1} className="text-white/40 text-xs font-mono tracking-[0.3em] uppercase">
            Antananarivo, Madagascar
          </DynamicTextReveal>
        </motion.div>
        
        <div className="space-y-2">
          <motion.h1 
            variants={STAGGER_VARIANTS}
            className="text-6xl md:text-9xl font-serif font-bold text-white tracking-tighter leading-none relative overflow-hidden"
          >
            <DynamicTextReveal as="span" barColor="bg-samurai-red" delay={0.25} duration={0.8}>
              {coverTitle || "Andi Armis"}
            </DynamicTextReveal>
          </motion.h1>
          <motion.div 
            variants={STAGGER_VARIANTS}
            className="h-1 w-24 bg-samurai-red"
          />
        </div>
        
        <motion.p 
          variants={STAGGER_VARIANTS}
          className="max-w-2xl text-xl md:text-2xl text-white/60 font-light leading-relaxed italic font-serif"
        >
          {aboutDescription && (
            <DynamicTextReveal block delay={0.45} duration={0.8} className="text-xl md:text-2xl text-white/60 font-light leading-relaxed italic font-serif">
              <span dangerouslySetInnerHTML={{ __html: aboutDescription }} />
            </DynamicTextReveal>
          )}
        </motion.p>

        <motion.div variants={STAGGER_VARIANTS} className="flex flex-wrap gap-6 pt-8">
          <a 
            href="#contact" 
            onClick={(e) => {
              e.preventDefault();
              flashScrollTo('#contact', -40);
            }}
            className="group relative flex items-center gap-3 px-10 py-4 bg-samurai-red text-white font-medium transition-all duration-500 overflow-hidden cursor-pointer"
          >
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <Mail size={18} className="relative z-10" />
            <DynamicTextReveal delay={0.6} className="relative z-10 text-sm uppercase tracking-widest text-white">
              Me Contacter
            </DynamicTextReveal>
          </a>
          <a 
            href="https://linkedin.com" 
            target="_blank" 
            rel="noreferrer" 
            className="group flex items-center gap-3 px-10 py-4 bg-white/5 text-white/80 border border-white/10 backdrop-blur-md font-medium hover:bg-white/10 transition-all duration-500"
          >
            <Linkedin size={18} className="group-hover:text-samurai-red transition-colors" />
            <DynamicTextReveal delay={0.7} className="text-sm uppercase tracking-widest text-white/80 group-hover:text-white">
              LinkedIn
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

function Testimonials({ testimonials }: { testimonials: any[] }) {
  return (
    <section>
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Avis Clients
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

function Experience({ experiences }: { experiences: any[] }) {
  console.log("Experience component rendering with:", experiences);
  return (
    <section>
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" delay={0.1} className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Expérience
        </DynamicTextReveal>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {experiences.map((exp, i, arr) => (
          <motion.div 
            key={exp.id || i} 
            custom={{ index: i, total: arr.length }}
            variants={CONSTRUCTION_VARIANTS}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="group relative bg-white/[0.02] p-8 border border-white/5 hover:border-samurai-red/30 transition-all duration-500"
          >
            <div className="absolute top-0 left-0 w-1 h-0 bg-samurai-red group-hover:h-full transition-all duration-500" />
            <div className="mb-4">
              <DynamicTextReveal delay={0.1 + i * 0.1} className="text-[10px] font-mono font-bold text-samurai-red uppercase tracking-[0.2em]">
                {exp.date}
              </DynamicTextReveal>
            </div>
            <DynamicTextReveal as="h4" delay={0.2 + i * 0.1} className="text-xl font-serif font-bold text-white mb-2">
              {exp.role}
            </DynamicTextReveal>
            <div className="mb-4">
              <DynamicTextReveal delay={0.3 + i * 0.1} className="text-white/40 text-xs font-mono uppercase tracking-wider">
                {exp.company}
              </DynamicTextReveal>
            </div>
            <DynamicTextReveal block delay={0.4 + i * 0.1} className="text-white/50 text-sm leading-relaxed font-light">
              {exp.description}
            </DynamicTextReveal>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Skills({ skills }: { skills: any[] }) {
  const devSkills = skills.filter(s => s.category === "Développement");
  const creativeSkills = skills.filter(s => s.category === "Création & 3D");
  
  const skillCategories = [
    {
      title: "Développement",
      icon: <Code2 className="text-samurai-red" size={24} />,
      skills: devSkills,
      type: "tags"
    },
    {
      title: "Création & 3D",
      icon: <Palette className="text-samurai-red" size={24} />,
      skills: creativeSkills,
      type: "progress"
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
          Maîtrise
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
            
            {category.type === "tags" ? (
              <div className="flex flex-wrap gap-3">
                {(category.skills as { name: string, level: number }[]).map((skill, k) => (
                  <span 
                    key={k} 
                    className="px-4 py-2 bg-white/5 border border-white/5 hover:border-samurai-red/30 transition-all duration-300"
                  >
                    <DynamicTextReveal className="text-white/60 text-[10px] font-mono uppercase tracking-widest hover:text-white">
                      {skill.name}
                    </DynamicTextReveal>
                  </span>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {(category.skills as { name: string, level: number }[]).map((skill, k) => (
                  <div key={k} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <DynamicTextReveal className="text-[10px] font-mono text-white/60 uppercase tracking-widest">
                        {skill.name}
                      </DynamicTextReveal>
                      <DynamicTextReveal className="text-[10px] font-mono text-samurai-red">
                        {`${skill.level}%`}
                      </DynamicTextReveal>
                    </div>
                    <div className="h-1 w-full bg-white/5 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        whileInView={{ width: `${skill.level}%` }}
                        transition={{ duration: 0.8, delay: 0.3 }}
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


function ProjectCard({ proj, onClick, onLike, index = 0 }: { proj: any, onClick: (p: any) => void, onLike: (e: React.MouseEvent, p: any) => void, index?: number }) {
  const isVideo = proj.category === "Vidéo & Animation";
  const isWeb = proj.category === "Web & Interactif";
  const columnIndex = index % 3;
  return (
    <motion.div 
      layout
      custom={{ index, columnIndex }}
      variants={PROJECT_CARD_CONTAINER_VARIANTS}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.1, margin: "0px 0px -40px 0px" }}
      exit="exit"
      onClick={() => onClick(proj)}
      className="group relative aspect-[3/4] cursor-pointer select-none"
    >
      {/* Étape 1 & 2: Flèche Katana Rouge identique au curseur */}
      <motion.div
        custom={{ index, columnIndex }}
        variants={PROJECT_ARROW_VARIANTS}
        className="absolute top-0 -translate-y-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center"
      >
        <svg
          width="24"
          height="20"
          viewBox="0 0 26 22"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M25 11L7.5 19.5L11 11L7.5 2.5L25 11Z"
            fill="#B32626"
            stroke="#B32626"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="11" r="2" fill="#FFFFFF" />
        </svg>
      </motion.div>

      {/* Étape 2: Sillage Slash Trail Rouge Pur Net centré sur la ligne haute */}
      <div className="absolute top-0 left-0 right-0 z-40 pointer-events-none -translate-y-1/2">
        <motion.div
          custom={{ index, columnIndex }}
          variants={PROJECT_LINE_VARIANTS}
          className="w-full h-[2px] bg-gradient-to-r from-transparent via-[#dc2626] to-[#ff2222] origin-left"
        />
      </div>

      {/* Étape 3: Déploiement / Étirement vertical vers le bas */}
      <motion.div
        custom={{ index, columnIndex }}
        variants={PROJECT_BODY_UNFURL_VARIANTS}
        className="w-full h-full relative overflow-hidden origin-top border border-white/10 group-hover:border-samurai-red/60 transition-all duration-600 bg-samurai-ink flex flex-col justify-end shadow-2xl"
      >
        {proj.image && (
          <img 
            src={proj.image} 
            alt={proj.name} 
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-800 ease-out opacity-90 group-hover:opacity-100"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-samurai-red to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-600" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 bg-gradient-to-t from-black via-black/40 to-transparent">
          <div className="space-y-3">
            <div className="text-[9px] font-mono font-bold text-samurai-red uppercase tracking-[0.3em]">
              {proj.category}
            </div>
            <h4 className="text-xl font-serif font-bold text-white leading-tight">
              {proj.name}
            </h4>
            <div className="h-px w-8 bg-samurai-red group-hover:w-full transition-all duration-600" />
            <div className="max-h-0 opacity-0 group-hover:max-h-32 group-hover:opacity-100 transition-all duration-500 overflow-hidden">
              <p className="text-white/60 text-xs font-light leading-relaxed line-clamp-2 mt-4 mb-4">
                {proj.desc}
              </p>
              <div className="flex justify-between items-center pb-2">
                <button 
                  onClick={(e) => onLike(e, proj)}
                  className={`flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${proj.likedByUser ? 'text-samurai-red' : 'text-white/40 hover:text-white'}`}
                >
                  <Heart size={14} className={proj.likedByUser ? 'fill-current' : ''} />
                  <span>{proj.likes || 0}</span>
                </button>
                {isWeb && proj.link && (
                  <ExternalLink size={16} className="text-white/40 group-hover:text-samurai-red transition-colors" />
                )}
                {isVideo && (
                  <Play size={16} fill="currentColor" className="text-white/40 group-hover:text-samurai-red transition-colors" />
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Projects({ portfolioProjects }: { portfolioProjects: any[] }) {
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [filter, setFilter] = useState("Tout");
  const [sortOption, setSortOption] = useState("default");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const INITIAL_COUNT = 3;

  const categories = ["Tout", "Web & Interactif", "Vidéo & Animation", "Design Graphique"];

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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
        <motion.div variants={STAGGER_VARIANTS} className="flex items-center gap-4">
          <div className="w-12 h-px bg-samurai-red" />
          <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
            Chroniques
          </DynamicTextReveal>
        </motion.div>

        <motion.div variants={STAGGER_VARIANTS} className="flex flex-wrap lg:flex-nowrap items-center gap-4 justify-start md:justify-end">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 flex-shrink min-w-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setFilter(cat);
                  setShowAll(false);
                  setCurrentIndex(0);
                }}
                className={`relative px-3 py-2 text-[10px] font-mono uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap flex-shrink-0 ${
                  filter === cat 
                    ? 'text-white font-bold' 
                    : 'text-white/30 hover:text-white/60'
                }`}
              >
                <DynamicTextReveal>
                  {cat}
                </DynamicTextReveal>
                {filter === cat && (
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
            .map((proj, i) => {
              const isVideo = proj.category === "Vidéo & Animation";
              const isWeb = proj.category === "Web & Interactif";
              const isRevealed = revealedCount > i;
              
              return (
                <motion.div 
                  key={proj.id} 
                  custom={{ index: i, columnIndex: i % 3 }}
                  variants={PROJECT_CARD_CONTAINER_VARIANTS}
                  initial="hidden"
                  animate={isRevealed ? "show" : "hidden"}
                  exit="exit"
                  layout
                  onClick={() => handleCardClick(proj)}
                  className="group relative aspect-[3/4] cursor-pointer select-none"
                >
                  {/* Étape 1 & 2: Flèche Katana Rouge identique au curseur */}
                  <motion.div
                    custom={{ index: i, columnIndex: i % 3 }}
                    variants={PROJECT_ARROW_VARIANTS}
                    initial="hidden"
                    animate={isRevealed ? "show" : "hidden"}
                    className="absolute top-0 -translate-y-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center justify-center"
                  >
                    <svg
                      width="24"
                      height="20"
                      viewBox="0 0 26 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M25 11L7.5 19.5L11 11L7.5 2.5L25 11Z"
                        fill="#B32626"
                        stroke="#B32626"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <circle cx="14" cy="11" r="2" fill="#FFFFFF" />
                    </svg>
                  </motion.div>

                  {/* Étape 2: Sillage Slash Trail Rouge Pur Net centré sur la ligne haute */}
                  <div className="absolute top-0 left-0 right-0 z-40 pointer-events-none -translate-y-1/2">
                    <motion.div
                      custom={{ index: i, columnIndex: i % 3 }}
                      variants={PROJECT_LINE_VARIANTS}
                      initial="hidden"
                      animate={isRevealed ? "show" : "hidden"}
                      className="w-full h-[2px] bg-gradient-to-r from-transparent via-[#dc2626] to-[#ff2222] origin-left"
                    />
                  </div>

                  {/* Étape 3: Déploiement / Étirement vertical vers le bas */}
                  <motion.div
                    custom={{ index: i, columnIndex: i % 3 }}
                    variants={PROJECT_BODY_UNFURL_VARIANTS}
                    initial="hidden"
                    animate={isRevealed ? "show" : "hidden"}
                    onAnimationComplete={(definition) => {
                      if (definition === "show") {
                        // Enchaîne obligatoirement sur la carte suivante dès la fin complète de cette carte
                        setRevealedCount((prev) => (prev === i + 1 ? prev + 1 : prev));
                      }
                    }}
                    className="w-full h-full relative overflow-hidden origin-top border border-white/10 group-hover:border-samurai-red/60 transition-all duration-600 bg-samurai-ink flex flex-col justify-end shadow-2xl"
                  >
                    {proj.image && (
                      <img 
                        src={proj.image} 
                        alt={proj.name} 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-800 ease-out opacity-90 group-hover:opacity-100"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    
                    {/* Blade Edge Accent */}
                    <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-samurai-red to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-600" />

                    {/* Content Overlay */}
                    <div className="absolute inset-0 flex flex-col justify-end p-6 bg-gradient-to-t from-black via-black/50 to-transparent">
                      <div className="space-y-3">
                        <div>
                          <DynamicTextReveal className="text-[9px] font-mono font-bold text-samurai-red uppercase tracking-[0.3em]">
                            {proj.category}
                          </DynamicTextReveal>
                        </div>
                        <DynamicTextReveal as="h4" className="text-xl font-serif font-bold text-white leading-tight">
                          {proj.name}
                        </DynamicTextReveal>
                        
                        <div className="h-px w-8 bg-samurai-red group-hover:w-full transition-all duration-600" />

                        <div className="max-h-0 opacity-0 group-hover:max-h-32 group-hover:opacity-100 transition-all duration-500 overflow-hidden">
                          <DynamicTextReveal block className="text-white/60 text-xs font-light leading-relaxed line-clamp-2 mt-4 mb-4">
                            {proj.desc}
                          </DynamicTextReveal>
                          <div className="flex justify-between items-center pb-2">
                            <button 
                              onClick={(e) => handleLike(e, proj)}
                              className={`flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${proj.likedByUser ? 'text-samurai-red' : 'text-white/40 hover:text-white'}`}
                            >
                              <Heart size={14} className={proj.likedByUser ? 'fill-current' : ''} />
                              <span>{proj.likes || 0}</span>
                            </button>
                            
                            {isWeb && proj.link && (
                              <ExternalLink size={16} className="text-white/40 group-hover:text-samurai-red transition-colors" />
                            )}
                            {isVideo && (
                              <Play size={16} fill="currentColor" className="text-white/40 group-hover:text-samurai-red transition-colors" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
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
              onClick={() => {
                if (showAll) {
                  setShowAll(false);
                  flashScrollTo('#projets', -60, 400);
                } else {
                  setShowAll(true);
                }
              }}
              className="group relative flex items-center gap-4 px-12 py-4 bg-white/5 border border-white/10 text-white/60 hover:text-white hover:border-samurai-red/50 transition-all duration-500 overflow-hidden cursor-pointer"
            >
              <div className="absolute inset-0 bg-samurai-red/10 -translate-x-full group-hover:translate-x-0 transition-transform duration-500" />
              <DynamicTextReveal className="relative z-10 text-[10px] font-mono uppercase tracking-[0.4em]">
                {showAll ? "Voir moins" : "Voir plus"}
              </DynamicTextReveal>
              {showAll ? (
                <ChevronUp size={14} className="relative z-10 group-hover:-translate-y-1 transition-transform" />
              ) : (
                <ChevronDown size={14} className="relative z-10 group-hover:translate-y-1 transition-transform" />
              )}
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

function FAQ({ faqs }: { faqs: any[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  console.log("FAQ Component rendering with faqs:", faqs);

  if (!faqs || faqs.length === 0) {
    console.log("FAQ Component: faqs array is empty or null");
    return null;
  }

  return (
    <section className="py-20">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex items-center gap-4 mb-12"
      >
        <div className="w-12 h-px bg-samurai-red" />
        <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
          Questions Fréquentes
        </DynamicTextReveal>
      </motion.div>

      <div className="grid md:grid-cols-5 md:gap-6 lg:gap-12 items-start">
        <motion.div variants={STAGGER_VARIANTS} className="md:col-span-2 md:sticky md:top-12">
          <div className="relative overflow-hidden border border-white/5 aspect-[3/4]">
            <img 
              src="https://picsum.photos/seed/3d-workspace/600/800" 
              alt="Workspace Illustration" 
              className="w-full h-full object-cover opacity-40 hover:opacity-60 transition-opacity duration-800 grayscale hover:grayscale-0"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            <div className="absolute top-0 left-0 w-full h-0.5 bg-samurai-red" />
          </div>
        </motion.div>

        <div className="md:col-span-3 space-y-4">
          {faqs.map((faq, i, arr) => (
            <motion.div 
              key={faq.id || i} 
              custom={{ index: i, total: arr.length }}
              variants={CONSTRUCTION_VARIANTS}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              className="bg-white/[0.02] border border-white/5 overflow-hidden group"
            >
              <button 
                onClick={() => setOpenIndex(openIndex === i ? null : i)} 
                className="w-full px-8 py-6 flex items-center justify-between text-left hover:bg-white/[0.04] transition-all duration-500"
              >
                <div className="flex items-start gap-6">
                  <div className="w-10 h-10 shrink-0 bg-samurai-ink border border-white/10 flex items-center justify-center text-samurai-red font-serif text-sm font-bold group-hover:border-samurai-red/50 transition-colors duration-500">
                    {(i + 1).toString().padStart(2, '0')}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-left transition-all duration-500">
                      <DynamicTextReveal as="span" className="font-serif font-bold text-lg text-white/80 group-hover:text-white transition-colors">
                        {faq.q}
                      </DynamicTextReveal>
                      <ChevronDown 
                        className={`text-samurai-red transition-transform duration-500 ${openIndex === i ? 'rotate-180' : ''}`} 
                        size={20} 
                      />
                    </div>
                  </div>
                </div>
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ 
                      height: 'auto', 
                      opacity: 1,
                      transition: { 
                        height: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.3, delay: 0.05 }
                      }
                    }}
                    exit={{ 
                      height: 0, 
                      opacity: 0,
                      transition: { 
                        opacity: { duration: 0.2 },
                        height: { duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }
                      }
                    }}
                    className="overflow-hidden"
                  >
                    <motion.div 
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.1 } }}
                      exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
                      className="px-8 pb-8 text-white/50 text-sm leading-relaxed font-light border-t border-white/5 pt-6 whitespace-pre-line italic"
                    >
                      <DynamicTextReveal block trigger={openIndex === i} className="text-white/50 text-sm leading-relaxed font-light whitespace-pre-line italic">
                        {faq.a}
                      </DynamicTextReveal>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    emailjs.init('-A_Cp0PelTzdPJ4DP');
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);
    setError("");

    const form = e.currentTarget;
    const serviceID = 'service_ggj8ao9';
    const templateID = 'template_6t9posh';

    const templateParams = {
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      email: (form.elements.namedItem('email') as HTMLInputElement).value,
      message: (form.elements.namedItem('message') as HTMLTextAreaElement).value,
      title: 'Nouveau message de ANDI ARMIS',
      page: window.location.href,
      date: new Date().toLocaleString('fr-FR')
    };

    emailjs.send(serviceID, templateID, templateParams)
      .then(() => {
        setIsSubmitted(true);
        setIsSending(false);
        form.reset();
        setTimeout(() => setIsSubmitted(false), 5000);
      }, (err) => {
        setIsSending(false);
        setError("Erreur lors de l'envoi. Veuillez réessayer.");
        console.error('EmailJS error:', err);
      });
  };

  return (
    <motion.section 
      id="contact"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.1 } }
      }}
    >
      <motion.div variants={STAGGER_VARIANTS} className="mb-12">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-px bg-samurai-red" />
          <DynamicTextReveal as="h3" className="text-3xl font-serif font-bold text-white uppercase tracking-widest">
            Me Contacter
          </DynamicTextReveal>
        </div>
        <DynamicTextReveal block className="text-white/40 text-sm font-light tracking-wide max-w-xl">
          Projets, collaborations ou questions — envoyez un message et je vous répondrai rapidement.
        </DynamicTextReveal>
      </motion.div>

      <div className="grid md:grid-cols-3 md:gap-4 lg:gap-8">
        <motion.div variants={STAGGER_VARIANTS} className="space-y-4">
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <Mail className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono break-all">
              andrisoamoi@gmail.com
            </DynamicTextReveal>
          </div>
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <Phone className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono">
              +261 38 16 993 29
            </DynamicTextReveal>
          </div>
          <div className="bg-white/[0.02] p-6 border border-white/5 flex items-center gap-4 group hover:border-samurai-red/30 transition-all duration-500">
            <MapPin className="text-samurai-red shrink-0" size={20} />
            <DynamicTextReveal className="text-sm text-white/60 font-mono">
              Antananarivo, Madagascar
            </DynamicTextReveal>
          </div>
        </motion.div>

        <motion.div variants={STAGGER_VARIANTS} className="md:col-span-2 bg-white/[0.02] p-8 md:p-12 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-samurai-red/5 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
          
          <form className="space-y-8 relative z-10" onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                  <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                    Nom
                  </DynamicTextReveal>
                </label>
                <input 
                  required
                  name="name"
                  type="text" 
                  className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                  placeholder="Votre Nom" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                  <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                    Email
                  </DynamicTextReveal>
                </label>
                <input 
                  required
                  name="email"
                  type="email" 
                  className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                  placeholder="votre@email.com" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                  Sujet
                </DynamicTextReveal>
              </label>
              <input 
                required
                name="subject"
                type="text" 
                className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors placeholder:text-white/10" 
                placeholder="La Nature de votre Demande" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em] block">
                <DynamicTextReveal className="text-[10px] font-mono font-bold text-white/30 uppercase tracking-[0.2em]">
                  Message
                </DynamicTextReveal>
              </label>
              <textarea 
                required
                name="message"
                rows={4} 
                className="w-full bg-transparent border-b border-white/10 py-3 text-sm text-white focus:outline-none focus:border-samurai-red transition-colors resize-none placeholder:text-white/10" 
                placeholder="Exprimez-vous..."
              ></textarea>
            </div>
            
            <div className="pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <button 
                disabled={isSending}
                type="submit" 
                className="group relative px-12 py-4 bg-samurai-red text-white font-medium transition-all duration-500 overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                <span className="relative z-10 text-xs uppercase tracking-[0.3em] flex items-center gap-3">
                  {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  <DynamicTextReveal className="text-white">
                    {isSending ? 'Envoi en cours...' : 'Envoyer le Message'}
                  </DynamicTextReveal>
                </span>
              </button>
              
              <div className="flex flex-col items-end">
                <AnimatePresence>
                  {isSubmitted && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-samurai-red text-xs font-mono uppercase tracking-widest"
                    >
                      <DynamicTextReveal className="text-samurai-red">
                        Message envoyé avec succès !
                      </DynamicTextReveal>
                    </motion.span>
                  )}
                  {error && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-red-500 text-xs font-mono uppercase tracking-widest"
                    >
                      <DynamicTextReveal className="text-red-500">
                        {error}
                      </DynamicTextReveal>
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </motion.section>
  );
}

function Footer({ currentUser, onSignIn, onSignOut, visitorCount }: { currentUser: any, onSignIn: () => void, onSignOut: () => void, visitorCount: number }) {
  return (
    <footer className="bg-samurai-ink border-t border-white/5 py-20 px-6 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-20 bg-gradient-to-b from-samurai-red to-transparent" />
      
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center space-y-12">
        <div className="space-y-4">
          <DynamicTextReveal as="h2" className="text-4xl font-serif font-bold text-white uppercase tracking-[0.2em]">
            Andi Armis
          </DynamicTextReveal>
          <div>
            <DynamicTextReveal className="text-white/30 text-xs font-mono uppercase tracking-[0.4em]">
              Le Chemin de la Création
            </DynamicTextReveal>
          </div>
        </div>

        <div className="flex gap-8">
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Github size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Linkedin size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Facebook size={20} /></a>
          <a href="#" className="text-white/40 hover:text-samurai-red transition-colors"><Mail size={20} /></a>
        </div>

        <div className="blade-divider w-full max-w-xs" />

        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-3 text-[10px] font-mono text-white/20 uppercase tracking-widest">
            <Eye size={12} />
            <DynamicTextReveal className="text-white/20">
              <span><span id="visitor">{visitorCount}</span> visiteurs honorables</span>
            </DynamicTextReveal>
          </div>

          {!currentUser ? (
            <button 
              onClick={onSignIn}
              className="px-8 py-3 bg-white/5 border border-white/10 text-white/60 text-[10px] font-mono uppercase tracking-widest hover:bg-samurai-red hover:border-samurai-red hover:text-white transition-all duration-500"
            >
              <DynamicTextReveal className="text-white/60 group-hover:text-white">
                Entrer dans le Dojo (Connexion)
              </DynamicTextReveal>
            </button>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-3">
                <img src={currentUser.photoURL || ''} className="w-8 h-8 rounded-full border border-samurai-red/50" alt="User" />
                <DynamicTextReveal className="text-xs text-white/60 font-mono">
                  {currentUser.displayName}
                </DynamicTextReveal>
              </div>
              <button 
                onClick={onSignOut}
                className="text-[10px] font-mono text-samurai-red uppercase tracking-widest hover:text-white transition-colors"
              >
                <DynamicTextReveal className="text-samurai-red hover:text-white">
                  Quitter le Dojo
                </DynamicTextReveal>
              </button>
            </div>
          )}
        </div>

        <div className="pt-12">
          <DynamicTextReveal className="text-[10px] font-mono text-white/10 uppercase tracking-[0.5em]">
            © 2026 • Conçu avec Honneur
          </DynamicTextReveal>
        </div>
      </div>
    </footer>
  );
}

