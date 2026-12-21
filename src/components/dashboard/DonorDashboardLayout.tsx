"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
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
  UserRound,
  ClipboardList,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/my-donation-requests", label: "My donation requests", icon: ClipboardList },
  { href: "/dashboard/my-donations", label: "My donations", icon: Heart },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/dashboard/funding", label: "Funding history", icon: CreditCard },
  { href: "/profile", label: "My profile", icon: UserRound },
];

export default function DonorDashboardLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pageLabel = links.find((item) => path === item.href.split("?")[0])?.label ?? "Donor workspace";

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function sidebar(mobile = false) {
    return (
      <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-4 pb-4 pt-5">
        <div className="flex items-center justify-between px-2 pb-6">
          <Link href="/" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]"><Activity className="h-5 w-5" /></span>
            <span><strong className="block text-[15px] tracking-tight text-[#0F172A]">RedLink</strong><small className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Donor workspace</small></span>
          </Link>
          {mobile && <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close sidebar" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>}
        </div>
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</p>
        <nav aria-label="Donor dashboard" className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href.split("?")[0] === "/dashboard" ? path === "/dashboard" : path === href.split("?")[0];
            return <Link key={href} href={href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-[#FEF2F2] text-[#B91C1C]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className="h-[18px] w-[18px]" />{label}</Link>;
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900"><ArrowLeft className="h-[18px] w-[18px]" />Back to home</Link>
          <div className="rounded-2xl border border-[#FECACA]/70 bg-[#FFF9F9] p-3">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#FEE2E2] text-sm font-bold text-[#B91C1C]">
                {session?.user?.image ? <img src={session.user.image} alt="" className="h-full w-full object-cover" /> : session?.user?.name?.slice(0, 1).toUpperCase() || "D"}
              </div>
              <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{session?.user?.name || "Donor"}</p><p className="truncate text-[10px] text-slate-500">{session?.user?.email || "RedLink member"}</p></div>
              <button type="button" onClick={() => void signOut()} disabled={signingOut} aria-label="Sign out" title="Sign out" className="ml-auto rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-[#B91C1C] disabled:opacity-50"><LogOut size={16} /></button>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] md:flex">
      <div className="hidden md:block">{sidebar()}</div>
      <AnimatePresence>
        {mobileOpen && <><motion.button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/30 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} onClick={() => setMobileOpen(false)} /><motion.div className="fixed inset-y-0 left-0 z-50 md:hidden" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}>{sidebar(true)}</motion.div></>}
      </AnimatePresence>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 md:hidden"><Menu size={17} /></button>
          <p className="text-xs text-slate-400">Donor <span className="px-1.5">/</span><span className="font-semibold text-slate-700">{pageLabel}</span></p>
        </header>
        <main className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8"><div className="mx-auto max-w-[1240px]">{children}</div></main>
      </div>
    </div>
  );
}
