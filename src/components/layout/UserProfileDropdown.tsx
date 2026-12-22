"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  User,
} from "lucide-react";
import { LIQUID_EASE, LiquidHoverLayer } from "./LiquidHoverLayer";
import type { NavbarUser } from "@/types/user";

interface UserProfileDropdownProps {
  user: NavbarUser;
  onSignOut: () => Promise<void>;
  isSigningOut: boolean;
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function UserProfileDropdown({
  user,
  onSignOut,
  isSigningOut,
}: UserProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const engaged = isHovered || isFocused;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const displayName = user.name || "RedLink User";
  const initials = getInitials(user.name);
  const dashboardHref =
    user.role === "admin" ? "/admin/dashboard" : "/dashboard";
  const dashboardLabel =
    user.role === "admin" ? "Admin dashboard" : "Dashboard";

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
        transition={{ duration: 0.06 }}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`relative inline-flex h-10 items-center gap-2.5 overflow-hidden rounded-full border bg-white pl-1.5 pr-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] ${
          engaged ? "border-[#B91C1C]" : "border-[#E2E8F0] text-[#0F172A]"
        }`}
      >
        <LiquidHoverLayer engaged={engaged} />

        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt={displayName}
            className="relative z-10 h-7 w-7 rounded-full object-cover"
          />
        ) : (
          <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#FEF2F2] text-xs font-semibold text-[#DC2626]">
            {initials}
          </span>
        )}
        <motion.span
          animate={{ y: engaged && !shouldReduceMotion ? -1 : 0 }}
          style={{ color: engaged ? "#FFFFFF" : "#0F172A" }}
          transition={{
            y: { duration: 0.35, ease: LIQUID_EASE },
            color: {
              duration: shouldReduceMotion ? 0.07 : engaged ? 0.25 : 0.75,
              delay: shouldReduceMotion || !engaged ? 0 : 0.75,
              ease: LIQUID_EASE,
            },
          }}
          className="relative z-10 max-w-[140px] truncate"
        >
          {displayName}
        </motion.span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          style={{ color: engaged ? "#FFFFFF" : "#64748B" }}
          transition={{
            rotate: { duration: 0.09, ease: LIQUID_EASE },
            color: {
              duration: shouldReduceMotion ? 0.07 : engaged ? 0.25 : 0.75,
              delay: shouldReduceMotion || !engaged ? 0 : 0.75,
              ease: LIQUID_EASE,
            },
          }}
          className="relative z-10 inline-flex items-center"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="User menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-64 origin-top-right rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg"
          >
            {/* User Information */}
            <div className="flex items-center gap-3 px-3 py-2.5">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={displayName}
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-xs font-semibold text-[#DC2626]">
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F172A]">
                  {displayName}
                </p>
                {user.email && (
                  <p className="truncate text-xs text-[#64748B]">
                    {user.email}
                  </p>
                )}
              </div>
            </div>

            <div className="my-1 border-t border-[#E2E8F0]" />

            {/* Navigation Items */}
            <div className="space-y-0.5">
              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                <User className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                My Profile
              </Link>
              <Link
                href={dashboardHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                <LayoutDashboard
                  className="h-4 w-4 text-[#64748B]"
                  aria-hidden="true"
                />
                {dashboardLabel}
              </Link>
            </div>

            <div className="my-1 border-t border-[#E2E8F0]" />

            {/* Account Action */}
            <button
              type="button"
              role="menuitem"
              disabled={isSigningOut}
              onClick={async () => {
                setOpen(false);
                await onSignOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-60"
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
