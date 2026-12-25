"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { shouldHidePublicNavbar } from "@/lib/dashboard-routing.mjs";

export function AppShell({ children }: { children: ReactNode }) {
  return <Suspense fallback={children}><AppShellContent>{children}</AppShellContent></Suspense>;
}

function AppShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  // The home hero owns its animated navbar.
  if (isHome || shouldHidePublicNavbar(pathname)) return children;

  return (
    <>
      <Navbar />
      <div className="pt-16">{children}</div>
    </>
  );
}
