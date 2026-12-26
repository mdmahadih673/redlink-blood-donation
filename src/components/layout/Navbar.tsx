"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Loader2, LogOut, Menu, User, X } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { signOutRequest } from "@/lib/fetching/auth/auth";
import { NavigationItem } from "./NavigationItem";
import { UserProfileDropdown } from "./UserProfileDropdown";
import { LiquidHoverLayer } from "./LiquidHoverLayer";
import { motion, useReducedMotion } from "framer-motion";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Donors", href: "/search" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Funding", href: "/funding" },
] as const;

interface NavbarProps {
  visible?: boolean;
}

export function Navbar({ visible = true }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [brandHovered, setBrandHovered] = useState(false);
  const [brandFocused, setBrandFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const brandEngaged = brandHovered || brandFocused;

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const { error } = await signOutRequest();
      if (error) {
        throw error;
      }
      toast.success("Signed out successfully");
      setMobileOpen(false);
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <header
      className={`sticky top-0 inset-x-0 z-50 w-full bg-white/95 backdrop-blur-md transition-all duration-500 ease-out ${
        visible
          ? "translate-y-0 opacity-100"
          : "-translate-y-3 opacity-0 pointer-events-none"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          onPointerEnter={() => setBrandHovered(true)}
          onPointerLeave={() => setBrandHovered(false)}
          onFocus={() => setBrandFocused(true)}
          onBlur={() => setBrandFocused(false)}
          className="group relative flex items-center gap-2.5 rounded-md px-1.5 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
        >
          <LiquidHoverLayer engaged={brandEngaged}>
            <motion.span
              aria-hidden="true"
              animate={{
                backgroundColor: brandEngaged ? "#FEE2E2" : "#FEF2F2",
              }}
              transition={{
                duration: reduceMotion ? 0.07 : 0.75,
                ease: [0.42, 0, 0.18, 1],
              }}
              className="pointer-events-none absolute left-1.5 top-1/2 h-9 w-9 -translate-y-1/2 rounded-lg border border-[#FECACA]"
            />
          </LiquidHoverLayer>
          <span className="relative z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              style={{ color: "#DC2626" }}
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
          <span className="relative z-10 text-lg font-bold tracking-tight text-[#0F172A]">
            RedLink
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 rounded-full border border-[#DC2626] bg-[#FFFFFF] p-1 shadow-xs"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <NavigationItem
                key={item.href}
                href={item.href}
                label={item.label}
                isActive={isActive}
              />
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {session?.user ? (
            <UserProfileDropdown
              user={session.user}
              onSignOut={handleSignOut}
              isSigningOut={isSigningOut}
            />
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium text-[#0F172A] transition-colors duration-150 hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center justify-center rounded-md bg-[#DC2626] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#0F172A] transition-colors hover:bg-[#F8FAFC] md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="origin-top border-t border-[#E2E8F0] bg-white md:hidden animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-200 motion-reduce:animate-none">
          <nav
            aria-label="Mobile"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#FEF2F2] font-semibold text-[#DC2626]"
                      : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
              {session?.user ? (
                <>
                  <div className="flex items-center gap-3 rounded-lg bg-[#F8FAFC] px-3 py-2.5">
                    {session.user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={session.user.image}
                        alt={session.user.name || "User"}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-xs font-semibold text-[#DC2626]">
                        {(session.user.name || "U").slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {session.user.name}
                      </p>
                      {session.user.email && (
                        <p className="truncate text-xs text-[#64748B]">
                          {session.user.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                  >
                    <User
                      className="h-4 w-4 text-[#64748B]"
                      aria-hidden="true"
                    />
                    My Profile
                  </Link>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                  >
                    <LayoutDashboard
                      className="h-4 w-4 text-[#64748B]"
                      aria-hidden="true"
                    />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSigningOut ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        Signing Out...
                      </>
                    ) : (
                      <>
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign Out
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 w-full items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#DC2626] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
