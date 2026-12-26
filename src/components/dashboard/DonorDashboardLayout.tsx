"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  CreditCard,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  ClipboardList,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { signOutRequest } from "@/lib/fetching/auth/auth";
import { toast } from "sonner";
import DashboardNotifications from "@/components/dashboard/DashboardNotifications";

const donorLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/my-donation-requests", label: "My donation requests", icon: ClipboardList },
  { href: "/dashboard/my-donations", label: "My donations", icon: Heart },
  { href: "/dashboard/messages", label: "Messages", icon: MessageCircle },
  { href: "/dashboard/funding", label: "Funding history", icon: CreditCard },
  { href: "/profile", label: "My profile", icon: UserRound },
];
const volunteerLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/all-blood-donation-request", label: "All donation requests", icon: ClipboardList },
  { href: "/dashboard/messages", label: "Messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export default function DonorDashboardLayout({ children, role = "donor" }: { children: ReactNode; role?: "donor" | "volunteer" }) {
  const path = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const isVolunteer = role === "volunteer";
  const links = isVolunteer ? volunteerLinks : donorLinks;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pageLabel = links.find((item) => path === item.href.split("?")[0] || (item.href === "/dashboard" && path === "/dashboard"))?.label ?? "Donor workspace";

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const { error } = await signOutRequest();
      if (error) throw error;
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function sidebar(mobile = false, compact = false) {
    return (
      <aside className={`flex h-full shrink-0 flex-col border-r border-slate-200/80 bg-white pb-4 pt-5 transition-[width,padding] duration-200 ease-out ${compact ? "w-[76px] px-2" : "w-[264px] px-4"}`}>
        <div className={`flex items-center justify-between pb-6 ${compact ? "px-0" : "px-2"}`}>
          <Link href="/" title={compact ? `RedLink ${isVolunteer ? "volunteer" : "donor"} workspace` : undefined} className={`flex items-center gap-3 ${compact ? "w-full justify-center" : ""}`} onClick={() => setMobileOpen(false)}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]"><Activity className="h-5 w-5" /></span>
            <span className={compact ? "sr-only" : ""}><strong className="block text-[15px] tracking-tight text-[#0F172A]">RedLink</strong><small className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">{isVolunteer ? "Volunteer workspace" : "Donor workspace"}</small></span>
          </Link>
          {mobile && <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close sidebar" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>}
        </div>
        <p className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 ${compact ? "sr-only" : ""}`}>Workspace</p>
        <nav aria-label={`${isVolunteer ? "Volunteer" : "Donor"} dashboard`} className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href.split("?")[0] === "/dashboard" ? path === "/dashboard" : path === href.split("?")[0];
            return <Link key={href} href={href} title={compact ? label : undefined} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition ${compact ? "justify-center px-2" : "px-3"} ${active ? "bg-[#FEF2F2] text-[#B91C1C]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className="h-[18px] w-[18px]" /><span className={compact ? "sr-only" : ""}>{label}</span></Link>;
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <Link href="/" title={compact ? "Back to home" : undefined} className={`flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 ${compact ? "justify-center px-2" : "px-3"}`}><ArrowLeft className="h-[18px] w-[18px]" /><span className={compact ? "sr-only" : ""}>Back to home</span></Link>
          <div className={`rounded-2xl border border-[#FECACA]/70 bg-[#FFF9F9] p-3 ${compact ? "border-transparent bg-transparent px-0" : ""}`}>
            <div className={`flex items-center gap-2.5 ${compact ? "flex-col" : ""}`}>
              <div className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#FEE2E2] text-sm font-bold text-[#B91C1C]">
                {session?.user?.image ? <Image src={session.user.image} alt="" fill sizes="36px" unoptimized className="object-cover" /> : session?.user?.name?.slice(0, 1).toUpperCase() || (isVolunteer ? "V" : "D")}
              </div>
              <div className={`min-w-0 ${compact ? "sr-only" : ""}`}><p className="truncate text-xs font-semibold text-slate-800">{session?.user?.name || (isVolunteer ? "Volunteer" : "Donor")}</p><p className="truncate text-[10px] text-slate-500">{session?.user?.email || `RedLink ${isVolunteer ? "volunteer" : "member"}`}</p>{isVolunteer && <span className="mt-1 inline-flex rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#B91C1C]">Volunteer</span>}</div>
              <button type="button" onClick={() => void signOut()} disabled={signingOut} aria-label="Sign out" title="Sign out" className="ml-auto rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-[#B91C1C] disabled:opacity-50"><LogOut size={16} /></button>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] md:flex">
      <div className="hidden md:block">{sidebar(false, sidebarCollapsed)}</div>
      <AnimatePresence>
        {mobileOpen && <><motion.button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/30 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} onClick={() => setMobileOpen(false)} /><motion.div className="fixed inset-y-0 left-0 z-50 md:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}>{sidebar(true)}</motion.div></>}
      </AnimatePresence>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 md:hidden"><Menu size={17} /></button>
          <div className="flex min-w-0 items-center gap-3">
            <p className="truncate text-xs text-slate-400">{isVolunteer ? "Volunteer" : "Donor"} <span className="px-1.5">/</span><span className="font-semibold text-slate-700">{pageLabel}</span></p>
            <button type="button" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40 md:grid">{sidebarCollapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}</button>
          </div>
          <div className="ml-auto"><DashboardNotifications /></div>
        </header>
        <main className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8"><div className="mx-auto max-w-[1240px]">{children}</div></main>
      </div>
    </div>
  );
}
