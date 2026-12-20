"use client";

import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { AUTH_EASE } from "./auth-motion";
import { DonorConnectionVisual } from "./DonorConnectionVisual";

export function SignInBrandPanel() {
  return (
    <MotionConfig reducedMotion="user">
      <aside className="flex flex-col justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-8 sm:px-10 sm:py-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
        {/* Brand Header */}
        <div className="flex flex-col">
          {/* 1. Brand logo appears first with a subtle fade */}
          <motion.div
            layoutId="redlink-auth-logo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: AUTH_EASE }}
          >
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5 text-[#DC2626]"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.5C12 2.5 5.5 10.1 5.5 14.5C5.5 18.09 8.41 21 12 21C15.59 21 18.5 18.09 18.5 14.5C18.5 10.1 12 2.5 12 2.5Z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8.5 14.5H10.5L11.5 12.2L12.8 16.5L13.8 14.5H15.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="text-lg font-bold tracking-tight text-[#0F172A]">
                RedLink
              </span>
            </Link>
          </motion.div>

          {/* 2. Heading reveals using a smooth upward motion & 3. Supporting text slightly afterward */}
          <div className="mt-8 lg:mt-12">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: AUTH_EASE }}
              className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl"
            >
              Welcome Back
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: AUTH_EASE }}
              className="mt-3 max-w-sm text-sm leading-relaxed text-[#475569] sm:text-base"
            >
              Your next connection could help{" "}
              <span className="font-medium text-[#DC2626]">save a life</span>.
            </motion.p>
          </div>

          {/* 4. Animated blood-drop visual appears after the heading */}
          <motion.div
            layoutId="redlink-auth-droplet"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.36, ease: AUTH_EASE }}
            className="mt-10 hidden items-center justify-center sm:flex lg:mt-14"
          >
            <DonorConnectionVisual />
          </motion.div>
        </div>

        {/* 5. Footer trust message fades in last */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.52, ease: AUTH_EASE }}
          className="mt-6 flex items-center gap-2 text-xs font-medium text-[#475569] lg:mt-10"
        >
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>Connecting donors with people who need them.</span>
        </motion.div>
      </aside>
    </MotionConfig>
  );
}
