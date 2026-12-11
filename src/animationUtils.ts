// Enhanced Stagger with better easing and snappier animation
export const STAGGER_VARIANTS: any = {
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
