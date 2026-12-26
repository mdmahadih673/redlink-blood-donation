"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, CircleDollarSign, ClipboardList, Clock3, MapPin, RefreshCw } from "lucide-react";
import type { PublicDonationRequest, PublicDonationRequestsResponse } from "@/types/donation-request";
import { getDonationRequests } from "@/lib/fetching/donation-requests/donation-requests";
import { getTotalFunding } from "@/lib/fetching/funding/funding";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

interface VolunteerOverviewData {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  totalFunding: number;
  recentRequests: PublicDonationRequest[];
}

function statusStyle(status: PublicDonationRequest["status"]) {
  if (status === "done") return "bg-emerald-50 text-emerald-700";
  if (status === "inprogress") return "bg-sky-50 text-sky-700";
  if (status === "canceled") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

function dateLabel(value: string) {
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function VolunteerDashboardOverview({ name }: { name: string }) {
  const [data, setData] = useState<VolunteerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const queries = [
        "page=1&limit=5",
        "page=1&limit=1&status=pending",
        "page=1&limit=1&status=inprogress",
        "page=1&limit=1&status=done",
      ];
      const responses = await Promise.all(queries.map((query) =>
        getDonationRequests(query, {
          credentials: "include",
          cache: "no-store",
          signal,
        }),
      ));
      const fundingResponse = await getTotalFunding({
        credentials: "include",
        cache: "no-store",
        signal,
      });
      const bodies = await Promise.all(responses.map(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Unable to load volunteer dashboard data.");
        return body as PublicDonationRequestsResponse;
      }));
      const fundingBody = await fundingResponse.json();
      if (!fundingResponse.ok) throw new Error(fundingBody.message || "Unable to load volunteer dashboard data.");
      if (signal?.aborted) return;
      setData({
        total: bodies[0].pagination.total,
        pending: bodies[1].pagination.total,
        inProgress: bodies[2].pagination.total,
        completed: bodies[3].pagination.total,
        totalFunding: fundingBody.totalFunding,
        recentRequests: bodies[0].requests,
      });
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Unable to load volunteer dashboard data.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  const stats = [
    { label: "Total requests", value: data?.total ?? 0, icon: ClipboardList, color: "bg-[#FEF2F2] text-[#B91C1C]" },
    { label: "Pending", value: data?.pending ?? 0, icon: Clock3, color: "bg-amber-50 text-amber-700" },
    { label: "In progress", value: data?.inProgress ?? 0, icon: MapPin, color: "bg-sky-50 text-sky-700" },
    { label: "Completed", value: data?.completed ?? 0, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
    { label: "Total funding (USD)", value: data?.totalFunding ?? 0, icon: CircleDollarSign, color: "bg-violet-50 text-violet-700", money: true },
  ];

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">Volunteer workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {name || "Volunteer"}</h1>
          <p className="mt-2 text-sm text-slate-500">A live overview of donation requests across RedLink.</p>
        </div>
        <Link href="/dashboard/all-blood-donation-request" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-[#B91C1C]">
          All Donation Requests <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 font-semibold underline">
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(({ label, value, icon: Icon, color, money }) => (
          <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon className="h-[18px] w-[18px]" /></span>
            <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
            {loading ? <Skeleton className="mt-2 h-8 w-20" /> : <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{money ? `$${(value / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : value.toLocaleString()}</p>}
          </article>
        ))}
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Recent donation requests</h2>
            <p className="mt-0.5 text-xs text-slate-500">The latest requests from across the platform</p>
          </div>
          <Link href="/dashboard/all-blood-donation-request" className="inline-flex items-center gap-1 text-sm font-semibold text-[#B91C1C] hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <SkeletonRegion label="Loading recent requests" className="divide-y divide-slate-100">{[0, 1, 2, 3].map((row) => <div key={row} className="flex items-center justify-between gap-4 px-5 py-4"><div className="min-w-0 flex-1"><Skeleton className="h-4 w-40" /><Skeleton className="mt-2 h-3 w-56 max-w-full" /></div><Skeleton className="h-6 w-12 rounded-lg" /></div>)}</SkeletonRegion>
        ) : data?.recentRequests.length ? (
          <div className="divide-y divide-slate-100">
            {data.recentRequests.map((request) => (
              <Link key={request.id} href={`/donation-requests/${request.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{request.recipientName}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{request.recipientUpazila}, {request.recipientDistrict}<span className="px-1">·</span><CalendarDays className="h-3 w-3" />{dateLabel(request.donationDate)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-sm font-bold text-[#B91C1C]">{request.bloodGroup}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(request.status)}`}>{request.status === "done" ? "Completed" : request.status === "inprogress" ? "In progress" : request.status}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : error ? null : (
          <div className="px-5 py-12 text-center">
            <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-800">No donation requests yet</p>
            <p className="mt-1 text-sm text-slate-500">New requests will appear here when they are posted.</p>
          </div>
        )}
      </section>
    </section>
  );
}
