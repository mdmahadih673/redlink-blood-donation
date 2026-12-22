"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Droplet, LoaderCircle, MapPin, Search } from "lucide-react";
import type { PublicDonationRequestsResponse } from "@/types/donation-request";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const control = "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/10";

export default function PublicDonationRequests() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [bloodGroup, setBloodGroup] = useState(searchParams.get("bloodGroup") ?? "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [data, setData] = useState<PublicDonationRequestsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const requestedPage = Number(params.get("page"));
    // Keep controlled fields in sync with browser Back/Forward and shared URLs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearch(params.get("q") ?? "");
    setBloodGroup(params.get("bloodGroup") ?? "");
    setPage(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      const query = search.trim();
      if (query) params.set("q", query);
      else params.delete("q");
      if (bloodGroup) params.set("bloodGroup", bloodGroup);
      else params.delete("bloodGroup");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      const next = params.toString();
      const current = queryString;
      if (next !== current) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [bloodGroup, page, pathname, queryString, router, search]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const query = new URLSearchParams({ page: String(page), limit: "5" });
      if (search.trim()) query.set("search", search.trim());
      if (bloodGroup) query.set("bloodGroup", bloodGroup);
      try {
        const response = await fetch(`${api}/api/v1/donation-requests/public?${query}`, {
          signal: controller.signal, cache: "no-store", credentials: "omit",
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Could not load donation requests.");
        setData(body as PublicDonationRequestsResponse);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load donation requests.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, bloodGroup, page, retry]);

  const pages = Math.max(1, data?.pagination.totalPages ?? 0);
  return (
    <main className="min-h-screen bg-[#F7F8FA] px-4 py-10 text-[#0F172A] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold text-[#DC2626]">Blood donation</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Donation requests</h1>
        <p className="mt-2 text-sm text-slate-600">Browse pending requests and sign in to view details or confirm a donation.</p>
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input aria-label="Search requests" className={`${control} w-full pl-9`} placeholder="Search patient or location" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </label>
          <select aria-label="Blood group" className={control} value={bloodGroup} onChange={(e) => { setBloodGroup(e.target.value); setPage(1); }}>
            <option value="">All blood groups</option>
            {groups.map((group) => <option key={group}>{group}</option>)}
          </select>
        </div>
        {loading ? <div className="grid min-h-48 place-items-center text-sm text-slate-500" role="status"><span><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Loading requests…</span></div>
          : error ? <div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error} <button className="ml-2 font-semibold underline" onClick={() => setRetry((n) => n + 1)}>Retry</button></div>
          : !data?.requests.length ? <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No pending requests match your search.</p>
          : <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.requests.map((request) => <article key={request.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold">{request.recipientName}</h2><span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-sm font-bold text-[#B91C1C]"><Droplet className="mr-1 inline h-3.5 w-3.5" />{request.bloodGroup}</span></div>
                <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><MapPin className="h-4 w-4 text-[#DC2626]" />{request.recipientUpazila}, {request.recipientDistrict}</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><CalendarDays className="h-4 w-4 text-[#DC2626]" />{request.donationDate} · {request.donationTime}</p>
                <Link href={`/donation-requests/${request.id}`} className="redlink-liquid-button mt-5 inline-flex rounded-lg bg-[#DC2626] px-3 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]">View details</Link>
              </article>)}
            </div>}
        {!loading && !error && <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <span>{data?.pagination.total ?? 0} requests · Page {page} of {pages}</span>
          <div className="flex gap-2"><button className={`${control} disabled:opacity-40`} disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>Previous</button><button className={`${control} disabled:opacity-40`} disabled={page >= pages} onClick={() => setPage((n) => n + 1)}>Next</button></div>
        </div>}
      </div>
    </main>
  );
}
