"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import type { ReactNode } from "react";

export interface LiquidHoverLayerProps {
  engaged: boolean;
  children?: ReactNode;
}

// Shared ease keeps the droplet, liquid edge, and text feeling like one motion.
export const LIQUID_EASE = [0.4, 0, 0.2, 1] as const;

const SPLASH_PARTICLES = [
  { id: "p1", x: -12, y: -10, size: 3 },
  { id: "p2", x: 0, y: -14, size: 2.5 },
  { id: "p3", x: 13, y: -9, size: 3 },
] as const;

export function LiquidHoverLayer({ engaged, children }: LiquidHoverLayerProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      {/* Stage 3 & 4: Continuous Crimson Liquid Expansion & Retreat */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          clipPath: engaged
            ? "circle(150% at 50% 92%)"
            : "circle(0% at 50% 92%)",
        }}
        transition={
          shouldReduceMotion
            ? { duration: 0.07 }
            : {
                duration: engaged ? 0.75 : 0.75,
                delay: engaged ? 0.75 : 0,
                ease: [0.42, 0, 0.18, 1],
              }
        }
        className="pointer-events-none absolute inset-0 rounded-full bg-[#DC2626]"
      />
      {children}

      {/* Stage 1 & 2: Droplet, Impact Ripple, Particles & Lightning Accent */}
      <AnimatePresence>
        {engaged && !shouldReduceMotion && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          >
            {/* Stage 1: Smooth Droplet Formation & Gravity Fall */}
            <motion.svg
              key="droplet"
              viewBox="0 0 12 18"
              className="absolute left-1/2 top-0 h-3.5 w-2.5 -translate-x-1/2"
              initial={{ y: -14, scaleY: 0.72, opacity: 0 }}
              animate={{
                y: [-14, -10, 18, 22],
                scaleY: [0.72, 1.05, 1.18, 0.86],
                opacity: [0, 1, 1, 0],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.75,
                times: [0, 0.28, 0.72, 1],
                ease: [0.42, 0, 0.18, 1],
              }}
            >
              <path
                d="M6 1C6 1 1 7.5 1 11.5C1 14.54 3.24 17 6 17C8.76 17 11 14.54 11 11.5C11 7.5 6 1 6 1Z"
                fill="#DC2626"
              />
            </motion.svg>

            {/* Stage 2: Impact Circular Ripple */}
            <motion.span
              key="ripple"
              className="absolute bottom-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border border-[#FCA5A5]"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 2.5], opacity: [0, 0.8, 0] }}
              transition={{
                duration: 0.25,
                delay: 0.75,
                ease: [0.42, 0, 0.18, 1],
              }}
            />

            {/* Stage 2: 3 Tiny Splash Particles */}
            {SPLASH_PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                style={{ width: p.size, height: p.size }}
                className="absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#EF4444]"
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{
                  x: p.x,
                  y: [0, p.y, p.y + 6],
                  opacity: [0, 0.9, 0],
                }}
                transition={{
                  duration: 0.25,
                  delay: 0.75,
                  ease: [0.42, 0, 0.18, 1],
                }}
              />
            ))}

            {/* Stage 2: Brief Branching Lightning Accent */}
            <motion.svg
              key="lightning"
              viewBox="0 0 80 32"
              className="absolute inset-0 h-full w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.32, 0] }}
              transition={{
                duration: 0.25,
                delay: 0.75,
                ease: [0.42, 0, 0.18, 1],
              }}
            >
              <path
                d="M40 28 L36 18 L43 13 L38 4 M36 18 L28 13 M43 13 L51 9"
                fill="none"
                stroke="#FEE2E2"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.svg>
          </span>
        )}
      </AnimatePresence>
    </>
  );
}
