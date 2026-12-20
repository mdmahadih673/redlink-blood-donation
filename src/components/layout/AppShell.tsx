"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAdmin = pathname.startsWith("/admin");

  // The home hero owns its animated navbar; admin pages have their own workspace bar.
  if (isHome || isAdmin) return children;

  return (
    <>
      <Navbar />
      <div className="pt-16">{children}</div>
    </>
  );
}
