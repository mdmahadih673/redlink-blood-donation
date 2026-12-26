"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

interface HeroSectionProps {
  onReveal?: () => void;
}

export function HeroSection({ onReveal }: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const revealedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [videoVisible, setVideoVisible] = useState(false);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    onReveal?.();
  }, [onReveal]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      reveal();
      return;
    }

    let playbackTimer = 0;

    // Keep the first visit intentionally blank, then play the supplied clip
    // automatically so its real drop and splash lead the content reveal.
    playbackTimer = window.setTimeout(() => {
      void video.play().catch(() => {
        // If autoplay is blocked, keep the page white rather than showing a
        // still splash with content that implies the animation has happened.
      });
    }, 700);

    return () => {
      window.clearTimeout(playbackTimer);
      video.pause();
    };
  }, [reveal]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    // The drop impacts at about one second in the source clip.
    if (video && video.currentTime >= 1.2) reveal();
  };

  return (
    <section className="redlink-home relative isolate flex min-h-[100svh] w-full items-center overflow-hidden bg-white text-[#0F172A]">
      <video
        ref={videoRef}
        className={`absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${videoVisible ? "opacity-100" : "opacity-0"}`}
        src="/video/blood-drop-impact.mp4"
        width={1280}
        height={720}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onPlay={() => setVideoVisible(true)}
        onTimeUpdate={handleTimeUpdate}
        onEnded={reveal}
      />

      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-7xl items-start px-5 pb-28 pt-28 sm:px-8 md:items-center md:px-10 md:pb-16 md:pt-20">
        <div className="max-w-xl text-left">
          <p
            data-reveal="label"
            className={`mb-5 flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-[#DC2626] transition-all duration-1000 ease-out sm:text-sm ${
              revealed ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <span aria-hidden="true" className="h-0.5 w-5 bg-[#DC2626]" />
            CONNECTING LIVES, SAVING LIVES
          </p>

          <h1
            id="hero-title"
            data-reveal="title"
            className={`text-[clamp(3.2rem,6.3vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.065em] text-[#0F172A] transition-all delay-200 duration-1000 ease-out ${
              revealed ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
            }`}
          >
            Donate Blood.
            <br />
            <span className="text-[#DC2626]">Save Lives.</span>
          </h1>

          <p
            data-reveal="description"
            className={`mt-6 max-w-lg text-base leading-7 text-[#0F172A] transition-all delay-[450ms] duration-1000 ease-out sm:text-lg sm:leading-8 ${
              revealed ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            Your one donation can bring hope to someone in need. Join our
            community of donors and help save lives.
          </p>

          <div
            data-reveal="actions"
            className={`absolute bottom-6 left-5 right-5 mt-0 flex flex-row flex-wrap gap-3 transition-all delay-[750ms] duration-1000 ease-out sm:left-8 sm:right-8 md:static md:mt-8 md:flex-nowrap md:items-center ${
              revealed ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <Link
              href="/search"
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#DC2626] px-6 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
            >
              Find Blood Donors
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#0F172A] bg-white px-6 text-sm font-semibold text-[#0F172A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
            >
              Become a Donor
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
