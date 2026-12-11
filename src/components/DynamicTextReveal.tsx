import React, { useRef, useState, useEffect } from 'react';
import { useInView } from 'motion/react';

interface DynamicTextRevealProps {
  children: React.ReactNode;
  as?: React.ElementType;
  className?: string;
  /** @deprecated kept for API compatibility (the bar wipe was removed) */
  barColor?: string;
  delay?: number; // In seconds
  duration?: number; // In seconds, per word (default: 0.7)
  once?: boolean; // Reveal only on entrance (default true)
  block?: boolean;
  trigger?: any; // Extra trigger (e.g. accordion toggle) to replay the animation
}

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'; // easeOutQuint: soft, elegant landing

export function DynamicTextReveal({
  children,
  as: Component = 'span',
  className = '',
  delay = 0,
  duration = 0.7,
  once = true,
  block = false,
  trigger,
}: DynamicTextRevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once, margin: '0px 0px -8% 0px', amount: 0.2 });
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    if (isInView) setAnimKey((k) => k + 1);
  }, [isInView, trigger]);

  const displayClass = block ? 'block w-full' : 'inline-block';
  const text =
    typeof children === 'string' || typeof children === 'number' ? String(children) : null;

  let content: React.ReactNode;

  if (text !== null) {
    // Split into words, keep whitespace tokens (preserves whitespace-pre-line newlines)
    const tokens = text.split(/(\s+)/);
    const wordCount = tokens.filter((t) => t && !/^\s+$/.test(t)).length;
    // Keep the whole sequence under ~0.7s even for long paragraphs
    const step = Math.min(0.05, 0.7 / Math.max(wordCount, 1));
    let w = 0;
    content = tokens.map((token, i) => {
      if (!token) return null;
      if (/^\s+$/.test(token)) return token;
      const d = delay + w++ * step;
      return (
        <span key={i} className="reveal-word-mask">
          <span
            className={`reveal-word ${isInView ? 'is-in' : ''}`}
            style={{
              animationDelay: `${d}s`,
              animationDuration: `${duration}s`,
              animationTimingFunction: EASE,
            }}
          >
            {token}
          </span>
        </span>
      );
    });
  } else {
    content = (
      <span
        className={`reveal-block ${displayClass} ${isInView ? 'is-in' : ''}`}
        style={{
          animationDelay: `${delay}s`,
          animationDuration: `${duration + 0.1}s`,
          animationTimingFunction: EASE,
        }}
      >
        {children}
      </span>
    );
  }

  return (
    <Component ref={ref} className={`relative ${displayClass} ${className}`}>
      <span key={animKey} className="contents">
        {content}
      </span>
    </Component>
  );
}

export default DynamicTextReveal;
