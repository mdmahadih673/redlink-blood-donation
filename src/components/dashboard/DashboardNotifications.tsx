"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getUserNotifications, markAllUserNotificationsRead, markUserNotificationRead } from "@/lib/fetching/notifications/notifications";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

interface DashboardNotification {
  id: string;
  type: "request_status" | "donation_confirmation" | "message";
  title: string;
  message: string;
  href: string;
  readAt: string | null;
  createdAt: string;
}

export default function DashboardNotifications() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DashboardNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const userId = session?.user?.id;

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const response = await getUserNotifications({
        credentials: "include",
        cache: "no-store",
        signal,
      });
      const body = await response.json() as {
        notifications?: DashboardNotification[];
        unreadCount?: number;
        message?: string;
      };
      if (!response.ok) throw new Error(body.message || "Could not load notifications.");
      setItems(body.notifications ?? []);
      setUnreadCount(body.unreadCount ?? 0);
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Could not load notifications.");
    } finally {
      if (showLoading && !signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const initialLoad = window.setTimeout(() => void load(controller.signal, true), 0);
    const interval = window.setInterval(() => void load(controller.signal), 30_000);
    return () => {
      controller.abort();
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
    };
  }, [load, refresh, userId]);

  async function markAllRead() {
    setMarking(true);
    setError(null);
    try {
      const response = await markAllUserNotificationsRead();
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not mark notifications as read.");
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? now })));
      setUnreadCount(0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not mark notifications as read.");
    } finally {
      setMarking(false);
    }
  }

  async function openNotification(item: DashboardNotification) {
    if (!item.readAt) {
      try {
        const response = await markUserNotificationRead(item.id);
        if (!response.ok) {
          const body = await response.json() as { message?: string };
          throw new Error(body.message || "Could not mark notification as read.");
        }
        setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not mark notification as read.");
        return;
      }
    }
    setOpen(false);
    if (item.href.startsWith("/") && !item.href.startsWith("//")) router.push(item.href);
  }

  if (!userId) return null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            className="absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div><p className="font-semibold">Notifications</p><p className="mt-0.5 text-xs text-slate-500">{unreadCount} unread</p></div>
              <button type="button" disabled={!unreadCount || marking} onClick={() => void markAllRead()} className="rounded-md px-2 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-40">{marking ? "Marking…" : "Mark all read"}</button>
            </div>
            <div className="max-h-[min(26rem,70vh)] overflow-y-auto p-2">
              {loading ? <SkeletonRegion label="Loading notifications" className="space-y-3 p-2">{[0, 1, 2].map((row) => <div key={row} className="flex gap-2 rounded-lg px-3 py-2.5"><Skeleton className="mt-1 h-2 w-2 shrink-0 rounded-full" /><div className="min-w-0 flex-1"><Skeleton className="h-3 w-32" /><Skeleton className="mt-2 h-3 w-full" /><Skeleton className="mt-2 h-2 w-20" /></div></div>)}</SkeletonRegion>
                : error ? <div role="alert" className="p-3 text-xs text-rose-700">{error}<button type="button" onClick={() => setRefresh((value) => value + 1)} className="ml-2 font-semibold underline">Try again</button></div>
                  : items.length === 0 ? <p className="px-3 py-8 text-center text-xs text-slate-500">You’re all caught up.</p>
                    : <div className="space-y-1">{items.map((item) => <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`block w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[#FEF2F2] ${item.readAt ? "text-slate-600" : "bg-slate-50 text-slate-900"}`}><span className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.readAt ? "bg-transparent" : "bg-[#DC2626]"}`} /><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{item.message}</span><time dateTime={item.createdAt} className="mt-1 block text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</time></span></span></button>)}</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
