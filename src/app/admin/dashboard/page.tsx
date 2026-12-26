"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CircleDollarSign,
  ClipboardList,
  HeartPulse,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import type {
  AdminDashboardStats,
  AdminRequestTrendPeriod,
  AdminRequestTrends,
} from "@/types/admin";
import CountUp from "@/components/CountUp";
import { getAdminDashboard, getAdminRequestTrends } from "@/lib/fetching/admin/admin";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
const cards = [
  {
    label: "Total users",
    key: "totalUsers",
    note: "Across all roles",
    icon: Users,
    color: "text-blue-700 bg-blue-50",
    money: false,
  },
  {
    label: "Donation requests",
    key: "totalDonationRequests",
    note: "All request states",
    icon: ClipboardList,
    color: "text-[#B91C1C] bg-[#FEF2F2]",
    money: false,
  },
  {
    label: "Total funding (USD)",
    key: "totalFunding",
    note: "Recorded contributions",
    icon: CircleDollarSign,
    color: "text-emerald-700 bg-emerald-50",
    money: true,
  },
  {
    label: "Successful payments",
    key: "totalSuccessfulPayments",
    note: "Confirmed transactions",
    icon: ShieldCheck,
    color: "text-violet-700 bg-violet-50",
    money: false,
  },
] as const;

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<AdminRequestTrendPeriod>("daily");
  const [trends, setTrends] = useState<AdminRequestTrends | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [trendsError, setTrendsError] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAdminDashboard({
        credentials: "include",
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Could not load dashboard data.");
      setStats(body as AdminDashboardStats);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Could not load dashboard data.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        setTrendsLoading(true);
        setTrendsError(null);
        try {
          const response = await getAdminRequestTrends(trendPeriod, {
              credentials: "include",
              cache: "no-store",
              signal: controller.signal,
            });
          const body = await response.json();
          if (!response.ok) {
            throw new Error(body.message || "Could not load request trends.");
          }
          if (!controller.signal.aborted) setTrends(body as AdminRequestTrends);
        } catch (cause) {
          if (!controller.signal.aborted) {
            setTrendsError(
              cause instanceof Error
                ? cause.message
                : "Could not load request trends.",
            );
          }
        } finally {
          if (!controller.signal.aborted) setTrendsLoading(false);
        }
      })();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trendPeriod]);
  const transition = reduce
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const };
  const trendMaximum = Math.max(
    1,
    ...(trends?.points.map((point) => point.count) ?? []),
  );
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">
            Platform overview
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-[30px]">
            Dashboard
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            A current snapshot of the RedLink community.
          </p>
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>
      {error && (
        <div
          role="alert"
          className="mt-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{error}</span>
          <button
            onClick={() => void load()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, key, note, icon: Icon, color, money }, i) => (
          <motion.article
            key={key}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: reduce ? 0 : i * 0.06 }}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_-24px_rgba(15,23,42,.5)]"
          >
            <div className="flex items-center justify-between">
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <Activity className="h-4 w-4 text-slate-300" />
            </div>
            <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
            {loading ? (
              <div className="mt-1 h-8 w-24 animate-pulse rounded bg-slate-100" />
            ) : (
              <CountUp
                to={money ? (stats?.[key] ?? 0) / 100 : (stats?.[key] ?? 0)}
                duration={1.1}
                startWhen={!loading}
                separator=","
                prefix={money ? "$" : ""}
                decimals={money ? 2 : 0}
                className="mt-1 block text-2xl font-bold tracking-tight"
              />
            )}
            <p className="mt-1 text-[11px] text-slate-400">{note}</p>
          </motion.article>
        ))}
      </div>
      <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
              <TrendingUp className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h3 className="font-bold">Donation request trends</h3>
              <p className="mt-1 text-xs text-slate-500">
                Requests created over the selected period
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            Period
            <select
              aria-label="Donation request trend period"
              value={trendPeriod}
              onChange={(event) =>
                setTrendPeriod(event.target.value as AdminRequestTrendPeriod)
              }
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
        </div>
        {trendsLoading ? (
          <SkeletonRegion label="Loading request trends" className="mt-6 flex h-44 items-end gap-2">
            {Array.from({ length: trendPeriod === "daily" ? 14 : 12 }, (_, i) => (
              <Skeleton
                key={i}
                className={`min-w-3 flex-1 rounded-t-md ${i % 4 === 0 ? "h-16" : i % 3 === 0 ? "h-28" : "h-20"}`}
              />
            ))}
          </SkeletonRegion>
        ) : trendsError ? (
          <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {trendsError}
          </p>
        ) : trends?.points.length ? (
          <div
            className="mt-5 flex h-44 items-end gap-1 overflow-x-auto border-b border-slate-100 px-1 sm:gap-2"
            role="list"
            aria-label={`${trendPeriod} donation request trend`}
          >
            {trends.points.map((point) => {
              const date = new Date(`${point.date}T00:00:00Z`);
              const label = new Intl.DateTimeFormat("en-BD", {
                month: "short",
                ...(trendPeriod === "monthly"
                  ? { year: "2-digit" as const }
                  : { day: "numeric" as const }),
                timeZone: "UTC",
              }).format(date);
              return (
                <div
                  key={point.date}
                  role="listitem"
                  title={`${date.toLocaleDateString("en-BD", { timeZone: "UTC" })}: ${point.count} requests`}
                  className="flex h-full min-w-7 flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-[10px] font-semibold text-slate-500">
                    {point.count}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{
                        height: `${point.count ? Math.max(6, (point.count / trendMaximum) * 100) : 2}%`,
                      }}
                      transition={{
                        duration: reduce ? 0 : 0.55,
                        ease: "easeOut",
                      }}
                      className="w-full max-w-8 rounded-t-md bg-[#DC2626]"
                    />
                  </div>
                  <span className="whitespace-nowrap pb-2 text-[9px] text-slate-400 sm:text-[10px]">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-6 py-12 text-center text-sm text-slate-500">
            No donation requests in this period.
          </p>
        )}
      </article>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1.3fr_.7fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">Community mix</h3>
              <p className="mt-1 text-xs text-slate-500">Accounts by role</p>
            </div>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          {loading ? (
            <div className="mt-5 h-20 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <div className="mt-5 space-y-4">
              {[
                {
                  name: "Donors",
                  n: stats?.totalDonors ?? 0,
                  color: "bg-[#DC2626]",
                },
                {
                  name: "Volunteers",
                  n: stats?.totalVolunteers ?? 0,
                  color: "bg-blue-500",
                },
                {
                  name: "Admins",
                  n: stats?.totalAdmins ?? 0,
                  color: "bg-violet-500",
                },
              ].map((item) => (
                <div key={item.name}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      <CountUp
                        to={item.n}
                        duration={0.9}
                        startWhen={!loading}
                        separator=","
                      />
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${stats?.totalUsers ? Math.max(3, (item.n / stats.totalUsers) * 100) : 0}%`,
                      }}
                      transition={{
                        duration: reduce ? 0 : 0.8,
                        ease: "easeOut",
                      }}
                      className={`h-full rounded-full ${item.color}`}
                    />
                  </div>
                </div>
              ))}
              <div className="border-t border-slate-100 pt-3">
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="font-medium text-slate-600">
                    Active accounts
                  </span>
                  <span className="font-semibold text-slate-800">
                    <CountUp
                      to={stats?.activeUsers ?? 0}
                      duration={0.9}
                      startWhen={!loading}
                      separator=","
                    />
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${stats?.totalUsers ? Math.max(3, ((stats.activeUsers ?? 0) / stats.totalUsers) * 100) : 0}%`,
                    }}
                    transition={{ duration: reduce ? 0 : 0.8, ease: "easeOut" }}
                    className="h-full rounded-full bg-emerald-500"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  <CountUp
                    to={stats?.blockedUsers ?? 0}
                    duration={0.9}
                    startWhen={!loading}
                    separator=","
                  />{" "}
                  blocked accounts
                </p>
              </div>
            </div>
          )}
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">Request pulse</h3>
              <p className="mt-1 text-xs text-slate-500">
                Open and completed work
              </p>
            </div>
            <HeartPulse className="h-4 w-4 text-[#DC2626]" />
          </div>
          {loading ? (
            <SkeletonRegion label="Loading request statistics" className="mt-5 grid grid-cols-2 gap-3"><Skeleton className="h-20 rounded-xl" /><Skeleton className="h-20 rounded-xl" /><Skeleton className="col-span-2 h-11 rounded-xl" /></SkeletonRegion>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-[11px] text-amber-700">Pending</p>
                <p className="mt-1 text-xl font-bold text-amber-900">
                  <CountUp
                    to={stats?.pendingDonationRequests ?? 0}
                    duration={0.9}
                    startWhen={!loading}
                    separator=","
                  />
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-[11px] text-emerald-700">Completed</p>
                <p className="mt-1 text-xl font-bold text-emerald-900">
                  <CountUp
                    to={stats?.completedDonations ?? 0}
                    duration={0.9}
                    startWhen={!loading}
                    separator=","
                  />
                </p>
              </div>
            </div>
          )}
          {!loading && stats && (
            <div className="mt-3 rounded-xl border border-slate-100 px-3 py-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Completed requests</span>
                <span className="font-semibold text-slate-700">
                  {stats.totalDonationRequests
                    ? Math.round(
                        (stats.completedDonations /
                          stats.totalDonationRequests) *
                          100,
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${stats.totalDonationRequests ? Math.min(100, (stats.completedDonations / stats.totalDonationRequests) * 100) : 0}%`,
                  }}
                  transition={{ duration: reduce ? 0 : 0.8, ease: "easeOut" }}
                  className="h-full rounded-full bg-[#DC2626]"
                />
              </div>
            </div>
          )}
          <Link
            href="/admin/donation-requests"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
          >
            Open requests <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </article>
      </div>
    </section>
  );
}
