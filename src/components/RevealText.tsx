import React from 'react';
import { motion } from 'motion/react';

interface RevealTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  barColor?: string;
}

const colorMap: { [key: string]: string } = {
  'red': 'bg-samurai-red',
  'gold': 'bg-samurai-gold',
  'cyan': 'bg-cyan-500',
  'pink': 'bg-pink-500',
  'emerald': 'bg-emerald-500',
  'amber': 'bg-amber-500',
  'violet': 'bg-violet-500',
};

export default function RevealText({ 
  children, 
  className = "", 
  delay = 0,
  barColor = 'red'
}: RevealTextProps) {
  const barColorClass = colorMap[barColor] || 'bg-samurai-red';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      viewport={{ margin: "-100px", amount: "some" }}
      transition={{ duration: 0.3, delay }}
      className={`relative inline-block overflow-hidden ${className}`}
    >
      <span className="reveal-text inline-block opacity-0 animate-fade-in-delayed">
        {children}
      </span>
      <span className={`absolute inset-0 ${barColorClass} origin-left animate-stretch-reveal`}></span>
    </motion.div>
  );
}
