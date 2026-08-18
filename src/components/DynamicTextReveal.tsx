import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useInView } from 'motion/react';

interface DynamicTextRevealProps {
  children: React.ReactNode;
  as?: React.ElementType;
  className?: string;
  barColor?: string; // Explicit solid color (e.g. 'bg-samurai-red', 'bg-white')
  delay?: number; // In seconds
  duration?: number; // In seconds (default: 0.75)
  once?: boolean; // Set to true by default - reveal only on entrance, no scroll out
  block?: boolean;
  trigger?: any; // Extra trigger (e.g. accordion toggle)
}

export function DynamicTextReveal({
  children,
  as: Component = 'span',
  className = '',
  barColor,
  delay = 0,
  duration = 0.75,
  once = true,
  block = false,
  trigger,
}: DynamicTextRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { 
    once, 
    margin: '-5% 0px -5% 0px',
    amount: 0.2
  });

  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    if (isInView) {
      setAnimKey((prev) => prev + 1);
    }
  }, [isInView, trigger]);

  // Determine solid, 100% opaque bar color (never transparent)
  const solidBarColor = useMemo(() => {
    if (barColor && barColor !== 'auto') {
      return barColor;
    }
    if (className.includes('text-samurai-red') || className.includes('text-red')) {
      return 'bg-samurai-red';
    }
    // Solid opaque white for white text (even if text itself has /30, /40, /60 opacity)
    return 'bg-white';
  }, [barColor, className]);

  const displayClass = block ? 'block w-full' : 'inline-block';

  return (
    <Component
      ref={ref}
      className={`relative ${displayClass} overflow-hidden ${className}`}
    >
      {isInView ? (
        <span 
          key={animKey} 
          className={`relative ${displayClass} overflow-hidden align-middle`}
        >
          <span
            className={`reveal-text ${displayClass} animate-fade-in-delayed align-middle`}
            style={{
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              animationTimingFunction: 'cubic-bezier(0.77, 0, 0.175, 1)',
            }}
          >
            {children}
          </span>
          <span
            className={`absolute inset-0 ${solidBarColor} origin-left animate-stretch-reveal pointer-events-none z-20 opacity-100`}
            style={{
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              animationTimingFunction: 'cubic-bezier(0.77, 0, 0.175, 1)',
            }}
          />
        </span>
      ) : (
        <span className={`reveal-text ${displayClass} opacity-0 transition-opacity duration-300 align-middle pointer-events-none`}>
          {children}
        </span>
      )}
    </Component>
  );
}

export default DynamicTextReveal;
