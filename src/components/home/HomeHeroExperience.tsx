"use client";

import { useCallback, useState } from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { HomeSections } from "@/components/home/HomeSections";
import { Navbar } from "@/components/layout/Navbar";

export function HomeHeroExperience() {
  const [navVisible, setNavVisible] = useState(false);

  const handleReveal = useCallback(() => {
    setTimeout(() => {
      setNavVisible(true);
    }, 450);
  }, []);

  return (
    <div className="redlink-home-shell relative flex min-h-screen flex-col bg-white text-[#0F172A]">
      <Navbar visible={navVisible} />
      <main className="flex-1">
        <HeroSection onReveal={handleReveal} />
        <HomeSections />
      </main>
    </div>
  );
}
