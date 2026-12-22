"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { LIQUID_EASE, LiquidHoverLayer } from "./LiquidHoverLayer";

const MotionLink = motion.create(Link);

export interface NavigationItemProps {
  href: string;
  label: string;
  isActive: boolean;
}

export function NavigationItem({ href, label, isActive }: NavigationItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const engaged = isHovered || isFocused;

  return (
    <div className="relative">
      <MotionLink
        href={href}
        tabIndex={0}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.06 }}
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-1 ${
          isActive && !engaged
            ? "bg-[#FEF2F2] text-[#DC2626] ring-1 ring-[#FECACA]"
            : engaged
              ? "ring-1 ring-[#B91C1C]"
              : "text-[#0F172A]"
        }`}
      >
        <LiquidHoverLayer engaged={engaged} />

        {/* Label with subtle upward micro-interaction */}
        <motion.span
          animate={{ y: engaged && !shouldReduceMotion ? -1.5 : 0 }}
          style={{
            color: engaged ? "#FFFFFF" : isActive ? "#DC2626" : "#0F172A",
          }}
          transition={{
            y: { duration: 0.35, ease: LIQUID_EASE },
            color: {
              duration: shouldReduceMotion ? 0.07 : engaged ? 0.25 : 0.75,
              delay: shouldReduceMotion || !engaged ? 0 : 0.75,
              ease: LIQUID_EASE,
            },
          }}
          className="relative z-10"
        >
          {label}
        </motion.span>
      </MotionLink>
    </div>
  );
}
