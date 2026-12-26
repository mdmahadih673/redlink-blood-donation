"use client";

import { useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Droplet, HeartPulse } from "lucide-react";

interface HeroSectionProps {
  onReveal?: () => void;
}

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection({ onReveal }: HeroSectionProps) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => onReveal?.(), reduceMotion ? 0 : 350);
    return () => window.clearTimeout(timer);
  }, [onReveal, reduceMotion]);

  return (
    <section className="redlink-home relative isolate flex min-h-[min(850px,100svh)] w-full items-center overflow-hidden bg-[#FFF8F8] text-[#17121A]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -right-28 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#FFE9EC] blur-3xl" />
        <div className="absolute -bottom-48 left-[10%] h-[28rem] w-[28rem] rounded-full bg-white blur-3xl" />
        <motion.span
          className="absolute right-[12%] top-[20%] text-[#E7000B]/10"
          animate={
            reduceMotion ? undefined : { y: [0, -16, 0], rotate: [0, 8, 0] }
          }
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Droplet className="h-16 w-16 fill-current" />
        </motion.span>
        <motion.span
          className="absolute bottom-[20%] right-[28%] text-[#7A0A1E]/10"
          animate={
            reduceMotion ? undefined : { y: [0, 12, 0], rotate: [0, -10, 0] }
          }
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          <Droplet className="h-9 w-9 fill-current" />
        </motion.span>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pb-28 pt-28 sm:px-8 md:grid-cols-[1.05fr_0.95fr] md:px-10 md:py-24">
        <div className="max-w-2xl">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F5C9CE] bg-white/80 px-3.5 py-2 text-xs font-semibold tracking-wide text-[#7A0A1E] shadow-sm sm:text-sm"
          >
            <HeartPulse className="h-4 w-4 text-[#E7000B]" aria-hidden="true" />
            CONNECTING LIVES, SAVING LIVES
          </motion.p>

          <motion.h1
            id="hero-title"
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
              delay: reduceMotion ? 0 : 0.08,
              ease,
            }}
            className="text-[clamp(3.2rem,6.7vw,6rem)] font-bold leading-[0.95] tracking-[-0.065em] text-[#29121A]"
          >
            Donate Blood.
            <br />
            <span className="text-[#E7000B]">Save Lives.</span>
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.65,
              delay: reduceMotion ? 0 : 0.2,
              ease,
            }}
            className="mt-6 max-w-lg text-base leading-7 text-slate-700 sm:text-lg sm:leading-8"
          >
            Your one donation can bring hope to someone in need. Join our
            community of donors and help save lives.
          </motion.p>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.65,
              delay: reduceMotion ? 0 : 0.32,
              ease,
            }}
            className="absolute bottom-7 left-5 right-5 mt-8 flex flex-row flex-wrap gap-3 sm:left-8 sm:right-8 md:static md:mt-8 md:flex-nowrap"
          >
            <Link
              href="/search"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#E7000B] px-6 text-sm font-semibold text-white shadow-lg shadow-red-900/15 transition duration-300 hover:-translate-y-0.5 hover:bg-[#C6000A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2"
            >
              Find a donor{" "}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#7A0A1E]/25 bg-white px-6 text-sm font-semibold text-[#7A0A1E] shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#7A0A1E] hover:bg-[#FFF2F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2"
            >
              Become a donor
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.92, x: 20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.9,
            delay: reduceMotion ? 0 : 0.18,
            ease,
          }}
          className="relative mx-auto hidden aspect-square w-full max-w-[29rem] md:block"
          aria-hidden="true"
        >
          <div className="absolute inset-[8%] rounded-full border border-[#E7000B]/10 bg-white/60 shadow-[0_35px_100px_-45px_rgba(122,10,30,0.45)] backdrop-blur-sm" />
          <div className="absolute inset-[19%] rounded-full border border-dashed border-[#E7000B]/20" />
          <motion.div
            className="absolute left-1/2 top-1/2 z-10 grid h-40 w-40 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[2.5rem] bg-gradient-to-br from-[#E7000B] to-[#7A0A1E] text-white shadow-2xl shadow-[#7A0A1E]/30"
            animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <Droplet
              className="h-24 w-24 fill-current stroke-white/70"
              strokeWidth={1.2}
            />
          </motion.div>
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 500 500"
            fill="none"
          >
            <motion.path
              d="M34 252h94l22-48 31 100 32-146 32 94h44l19-38 25 76 25-38h108"
              stroke="#E7000B"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.45 }}
              animate={{ pathLength: 1, opacity: 0.85 }}
              transition={{
                duration: reduceMotion ? 0 : 1.8,
                delay: reduceMotion ? 0 : 0.35,
                ease,
              }}
            />
          </svg>
          <span className="absolute bottom-[12%] left-[5%] rounded-2xl border border-[#F5C9CE] bg-white px-4 py-3 text-sm font-semibold text-[#7A0A1E] shadow-lg">
            One donation. A lifeline.
          </span>
          <span className="absolute right-[4%] top-[13%] grid h-12 w-12 place-items-center rounded-2xl bg-[#FFE9EC] text-[#E7000B] shadow-sm">
            <HeartPulse className="h-6 w-6" />
          </span>
        </motion.div>
      </div>
    </section>
  );
}
