"use client";

import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import { HeartHandshake } from "lucide-react";
import {
  authBrandContainerVariants,
  authBrandItemVariants,
} from "./auth-motion";
import { DonorConnectionVisual } from "./DonorConnectionVisual";

export function SignUpBrandPanel() {
  return (
    <MotionConfig reducedMotion="user">
      <aside className="flex flex-col justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-8 sm:px-10 sm:py-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
        <motion.div
          variants={authBrandContainerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col"
        >
          {/* Brand Logo */}
          <motion.div
            variants={authBrandItemVariants}
            layoutId="redlink-auth-logo"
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

          {/* Heading & Description */}
          <motion.div
            variants={authBrandItemVariants}
            className="mt-8 lg:mt-12"
          >
            <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Be Someone&apos;s Lifeline
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#475569] sm:text-base">
              Join a community that connects blood donors with people in need.
            </p>
          </motion.div>

          {/* Donor Connection Visualization */}
          <motion.div
            variants={authBrandItemVariants}
            layoutId="redlink-auth-droplet"
            className="mt-10 hidden items-center justify-center sm:flex lg:mt-14"
          >
            <DonorConnectionVisual />
          </motion.div>
        </motion.div>

        {/* Trust Message */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="mt-6 flex items-center gap-2 text-xs font-medium text-[#475569] lg:mt-10"
        >
          <HeartHandshake
            className="h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>Verified donors, real-time requests, one trusted network.</span>
        </motion.div>
      </aside>
    </MotionConfig>
  );
}
