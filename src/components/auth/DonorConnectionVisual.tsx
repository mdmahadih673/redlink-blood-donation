"use client";

import { motion } from "framer-motion";
import { AUTH_EASE } from "./auth-motion";

export function DonorConnectionVisual() {
  return (
    <div className="relative flex w-full max-w-[280px] items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-5 py-6">
      <svg
        viewBox="0 0 240 120"
        className="h-auto w-full"
        role="img"
        aria-label="Donor to recipient blood connection visualization"
      >
        {/* Base subtle track */}
        <line
          x1="44"
          y1="56"
          x2="196"
          y2="56"
          stroke="#E2E8F0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Animated connection line drawing smoothly */}
        <motion.line
          x1="44"
          y1="56"
          x2="196"
          y2="56"
          stroke="#FECACA"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: AUTH_EASE }}
        />

        {/* Traveling crimson pulse from donor to recipient */}
        <motion.circle
          cy="56"
          r="3.2"
          fill="#DC2626"
          initial={{ cx: 44, opacity: 0 }}
          animate={{
            cx: [44, 120, 196],
            opacity: [0, 0.95, 0],
          }}
          transition={{
            duration: 2.8,
            delay: 0.9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Donor Node (Left) */}
        <motion.g
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.1, ease: AUTH_EASE }}
        >
          <circle
            cx="36"
            cy="56"
            r="8"
            fill="#FEF2F2"
            stroke="#DC2626"
            strokeWidth="1.75"
          />
          <circle cx="36" cy="56" r="2.5" fill="#DC2626" />
          <text
            x="36"
            y="84"
            textAnchor="middle"
            className="fill-[#475569] text-[10px] font-medium"
          >
            Donor
          </text>
        </motion.g>

        {/* Recipient Node (Right) */}
        <motion.g
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.35, ease: AUTH_EASE }}
        >
          <circle
            cx="204"
            cy="56"
            r="8"
            fill="#F8FAFC"
            stroke="#0F172A"
            strokeWidth="1.75"
          />
          <circle cx="204" cy="56" r="2.5" fill="#0F172A" />
          <text
            x="204"
            y="84"
            textAnchor="middle"
            className="fill-[#475569] text-[10px] font-medium"
          >
            Recipient
          </text>
        </motion.g>

        {/* Heartbeat-inspired ring around central blood drop */}
        <motion.circle
          cx="120"
          cy="56"
          r="22"
          fill="#FEF2F2"
          stroke="#FECACA"
          strokeWidth="1.25"
          animate={{
            scale: [1, 1.24, 1],
            opacity: [0.55, 0, 0.55],
          }}
          transition={{
            duration: 2.8,
            delay: 0.9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Central Crimson Blood-Drop Symbol */}
        <motion.g
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{
            scale: [1, 1.07, 1],
            opacity: 1,
          }}
          transition={{
            opacity: { duration: 0.45, delay: 0.2, ease: AUTH_EASE },
            scale: {
              duration: 2.8,
              delay: 0.9,
              repeat: Infinity,
              ease: "easeInOut",
            },
          }}
        >
          <circle
            cx="120"
            cy="56"
            r="16"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <path
            d="M120 43C120 43 111.5 52.8 111.5 58.6C111.5 63.29 115.31 67.1 120 67.1C124.69 67.1 128.5 63.29 128.5 58.6C128.5 52.8 120 43 120 43Z"
            fill="#DC2626"
          />
          <ellipse
            cx="117"
            cy="57.2"
            rx="1.5"
            ry="3"
            transform="rotate(-18 117 57.2)"
            fill="#FFFFFF"
            fillOpacity="0.45"
          />
        </motion.g>
      </svg>
    </div>
  );
}
