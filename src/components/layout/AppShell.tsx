"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";

export function AppShell({ children }: { children: ReactNode }) {
  return <Suspense fallback={children}><AppShellContent>{children}</AppShellContent></Suspense>;
}

function AppShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAdmin = pathname.startsWith("/admin");
  const isDashboard = pathname.startsWith("/dashboard");
  const isProfile = pathname === "/profile";

  // The home hero owns its animated navbar; admin pages have their own workspace bar.
  if (isHome || isAdmin || isDashboard || isProfile) return children;

  return (
    <>
      <Navbar />
      <div className="pt-16">{children}</div>
    </>
  );
}
