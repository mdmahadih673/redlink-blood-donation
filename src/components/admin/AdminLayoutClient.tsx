"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  Bell,
  ChevronDown,
  Command,
  CreditCard,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  ClipboardList,
  UserRound,
  WalletCards,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

const nav = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  {
    href: "/admin/donation-requests",
    label: "Donation requests",
    icon: ClipboardList,
  },
  { href: "/admin/funding", label: "Funding", icon: WalletCards },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
];
const accountNav = [
  { href: "/admin/profile", label: "Admin profile", icon: UserRound },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];
const titles: Record<string, string> = {
  dashboard: "Overview",
  users: "Users",
  "donation-requests": "Donation requests",
  funding: "Funding",
  payments: "Payments",
  profile: "Admin profile",
  settings: "Settings",
};

export default function AdminLayoutClient({
  children,
}: {
  children: ReactNode;
}) {
  const path = usePathname();
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const activeLabel =
    titles[path.split("/").filter(Boolean).at(-1) || "dashboard"] || "Overview";
  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };
  const links = (items: typeof nav, compact: boolean) =>
    items.map(({ href, label, icon: Icon }) => {
      const active =
        path === href ||
        (href !== "/admin/dashboard" && path.startsWith(`${href}/`));
      return (
        <Link
          key={href}
          href={href}
          onClick={() => setMobileOpen(false)}
          title={compact ? label : undefined}
          className={`relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition ${compact ? "justify-center px-2" : "px-3"} ${active ? "text-[#B91C1C]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <AnimatePresence>
            {active && (
              <motion.span
                layoutId="admin-active"
                className="absolute inset-0 rounded-xl bg-[#FEF2F2]"
                transition={transition}
              />
            )}
          </AnimatePresence>
          <Icon className="relative z-10 h-[18px] w-[18px]" />
          <span className={`relative z-10 ${compact ? "sr-only" : ""}`}>
            {label}
          </span>
          {active && !compact && (
            <span className="relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
          )}
        </Link>
      );
    });
  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error("Failed to sign out. Please try again.");
        return;
      }
      window.location.replace("/login");
    } catch {
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };
  const sidebar = (compact = false) => (
    <aside
      className={`flex h-full w-[264px] shrink-0 flex-col border-r border-slate-200/80 bg-white pb-4 pt-5 transition-[width] duration-200 ease-out ${compact ? "md:w-[76px] md:px-2" : "px-4"}`}
    >
      <Link
        href="/"
        title={compact ? "RedLink administration" : undefined}
        className={`flex items-center gap-3 pb-6 ${compact ? "justify-center px-0" : "px-2"}`}
      >
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
          <Activity className="h-5 w-5" />
        </span>
        <span className={compact ? "sr-only" : ""}>
          <strong className="block text-[15px] tracking-tight text-[#0F172A]">
            RedLink
          </strong>
          <small className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">
            Administration
          </small>
        </span>
      </Link>
      <p
        className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 ${compact ? "sr-only" : ""}`}
      >
        Workspace
      </p>
      <nav className="space-y-1">{links(nav, compact)}</nav>
      <p
        className={`mb-2 mt-7 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 ${compact ? "sr-only" : ""}`}
      >
        Account
      </p>
      <nav className="space-y-1">{links(accountNav, compact)}</nav>
      <div
        className={`mt-auto rounded-2xl border border-[#FECACA]/70 bg-[#FFF9F9] p-3 ${compact ? "border-transparent bg-transparent px-0" : ""}`}
      >
        <div
          className={`flex items-center gap-2.5 ${compact ? "justify-center" : ""}`}
        >
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#FEE2E2] text-sm font-bold text-[#B91C1C]">
            {session?.user?.name?.slice(0, 1).toUpperCase() || "A"}
          </div>
          <div className={`min-w-0 ${compact ? "sr-only" : ""}`}>
            <p className="truncate text-xs font-semibold text-slate-800">
              {session?.user?.name || "Administrator"}
            </p>
            <p className="truncate text-[10px] text-slate-500">
              {session?.user?.email || "RedLink admin"}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] md:flex">
      <div className="hidden md:block">{sidebar(sidebarCollapsed)}</div>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              aria-label="Close sidebar"
              className="fixed inset-0 z-40 bg-slate-950/30 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="fixed inset-y-0 left-0 z-50 md:hidden"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={transition}
            >
              {sidebar()}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <Command className="h-3.5 w-3.5" />
              <span>Admin</span>
              <span>/</span>
            </div>
            <h1 className="truncate text-sm font-semibold text-slate-800">
              {activeLabel}
            </h1>
            <button
              type="button"
              aria-label="Toggle sidebar"
              aria-expanded={!sidebarCollapsed}
              title="Toggle sidebar"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 md:grid"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                aria-label="Notifications"
                onClick={() => setNotificationsOpen((v) => !v)}
                className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <Bell className="h-[18px] w-[18px]" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#DC2626] ring-2 ring-white" />
              </button>
              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute right-0 top-11 w-64 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-xl"
                  >
                    <p className="font-semibold">Notifications</p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      You’re all caught up.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-xl px-2 transition hover:bg-slate-50"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#FEF2F2] text-xs font-bold text-[#B91C1C]">
                  {session?.user?.name?.slice(0, 1).toUpperCase() || "A"}
                </span>
                <span className="hidden max-w-28 truncate text-xs font-semibold sm:inline">
                  {session?.user?.name || "Admin"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute right-0 top-12 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
                  >
                    <Link
                      onClick={() => setProfileOpen(false)}
                      href="/admin/profile"
                      className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Admin profile
                    </Link>
                    <Link
                      onClick={() => setProfileOpen(false)}
                      href="/admin/settings"
                      className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Settings
                    </Link>
                    <button
                      onClick={() => void handleSignOut()}
                      disabled={isSigningOut}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-60"
                    >
                      {isSigningOut ? "Signing out…" : "Sign out"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        <main className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="mx-auto max-w-[1440px]">
            <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin/dashboard" className="hover:text-slate-700">
                Admin
              </Link>
              <span>/</span>
              <span className="text-slate-600">{activeLabel}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={path}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                transition={transition}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
