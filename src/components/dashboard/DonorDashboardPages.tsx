"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Edit2, Heart, LoaderCircle, MapPin, Plus, RefreshCw, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BLOOD_GROUPS } from "@/types/donor";
import { DISTRICTS, DISTRICT_UPAZILAS } from "@/lib/locations";
import type { LucideIcon } from "lucide-react";
import {
  createDonationRequest,
  deleteDonationRequest,
  getDonationRequests,
  getMyDonations,
  updateDonationRequest,
  updateDonationRequestStatus,
} from "@/lib/fetching/donation-requests/donation-requests";
import { getOwnProfile } from "@/lib/fetching/users/users";
import { Skeleton, SkeletonRegion, SkeletonTable } from "@/components/ui/skeleton";
type RequestStatus = "pending" | "inprogress" | "done" | "canceled";
interface RequestItem {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: RequestStatus;
  donorName?: string | null;
  donorEmail?: string | null;
  donorPhone?: string | null;
  requestMessage?: string;
  updatedAt?: string;
}
interface RequestsResponse {
  requests: RequestItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
type DonorDonation = Pick<RequestItem, "id" | "recipientName" | "recipientDistrict" | "recipientUpazila" | "hospitalName" | "fullAddress" | "bloodGroup" | "donationDate" | "donationTime" | "status">;
interface DonationResponse {
  requests: DonorDonation[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

function statusStyle(status: RequestStatus) {
  if (status === "done") return "bg-emerald-50 text-emerald-700";
  if (status === "inprogress") return "bg-sky-50 text-sky-700";
  if (status === "canceled") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

function dateLabel(value: string) {
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function LoadingBlock() {
  return <SkeletonRegion label="Loading donor dashboard" className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><Skeleton className="h-3 w-28" /><Skeleton className="mt-4 h-7 w-16" /><Skeleton className="mt-3 h-3 w-32" /></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><Skeleton className="h-3 w-32" /><Skeleton className="mt-4 h-7 w-14" /><Skeleton className="mt-3 h-3 w-28" /></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><Skeleton className="h-3 w-24" /><Skeleton className="mt-4 h-7 w-20" /><Skeleton className="mt-3 h-3 w-32" /></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white sm:col-span-3"><div className="border-b border-slate-100 px-5 py-4"><Skeleton className="h-4 w-44" /><Skeleton className="mt-2 h-3 w-28" /></div>{[0, 1, 2].map((row) => <div key={row} className="flex items-center justify-between gap-4 border-b border-slate-50 px-5 py-4"><div className="flex-1"><Skeleton className="h-3 w-36" /><Skeleton className="mt-2 h-3 w-48" /></div><Skeleton className="h-7 w-12" /></div>)}</div></SkeletonRegion>;
}

export function DonorDashboardOverview({ name }: { name: string }) {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [recentResponse, countResponse, completedResponse, profileResponse] = await Promise.all([
        getDonationRequests("page=1&limit=3", { credentials: "include", cache: "no-store", signal }),
        getDonationRequests("page=1&limit=1", { credentials: "include", cache: "no-store", signal }),
        getMyDonations("page=1&limit=1&status=done", { credentials: "include", cache: "no-store", signal }),
        getOwnProfile({ credentials: "include", cache: "no-store", signal }),
      ]);
      const [recent, count, completed, profile] = await Promise.all([recentResponse.json(), countResponse.json(), completedResponse.json(), profileResponse.json()]);
      if (!recentResponse.ok || !countResponse.ok || !completedResponse.ok || !profileResponse.ok) throw new Error(recent.message || "Unable to load your donor overview.");
      if (signal?.aborted) return;
      setRequests(recent.requests as RequestItem[]);
      setRequestCount(count.pagination.total as number);
      setCompletedCount(completed.pagination.total as number);
      setAvailable(Boolean(profile.donationAvailability));
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Unable to load your donor overview.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  return <section>
    <p className="text-sm font-semibold text-[#DC2626]">Donor workspace</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {name || "Donor"}</h1><p className="mt-2 text-sm text-slate-500">Your RedLink activity, requests and donations in one place.</p></div><Link href="/dashboard/create-donation-request" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-[#B91C1C]"><Plus size={16} />Create request</Link></div>
    {loading ? <div className="mt-6"><LoadingBlock /></div> : error ? <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-white p-5 text-sm text-rose-700">{error}<button type="button" onClick={() => void load()} className="ml-2 inline-flex items-center gap-1 font-semibold underline"><RefreshCw size={13} />Retry</button></div> : <>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard title="Requests created" value={requestCount} icon={ClipboardList} detail="Your blood requests" />
        <StatCard title="Donations completed" value={completedCount} icon={CheckCircle2} detail="Requests you fulfilled" />
        <StatCard title="Availability" value={available ? "Available" : "Unavailable"} icon={Heart} detail="Your donor profile setting" />
      </div>
      {requests.length > 0 && <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold">Recent donation requests</h2><p className="mt-0.5 text-xs text-slate-500">Your latest requests</p></div><Link href="/dashboard/my-donation-requests" className="inline-flex items-center gap-1 text-sm font-semibold text-[#B91C1C]">View all <ArrowRight size={15} /></Link></div>
        <div className="divide-y divide-slate-100">{requests.map((request) => <RequestSummary key={request.id} request={request} />)}</div>
      </section>}
    </>}
  </section>;
}

function StatCard({ title, value, detail, icon: Icon }: { title: string; value: string | number; detail: string; icon: LucideIcon }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]"><Icon size={19} /></span></div></article>;
}

function RequestSummary({ request }: { request: RequestItem }) {
  return <Link href={`/donation-requests/${request.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{request.recipientName}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{request.recipientUpazila}, {request.recipientDistrict}<span className="px-1">·</span><CalendarDays size={12} />{dateLabel(request.donationDate)}</p></div><div className="flex items-center gap-2"><span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-sm font-bold text-[#B91C1C]">{request.bloodGroup}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(request.status)}`}>{request.status}</span></div></Link>;
}

export function MyDonationRequestsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const [data, setData] = useState<RequestsResponse | null>(null);
  const [status, setStatus] = useState(["pending", "inprogress", "done", "canceled"].includes(searchParams.get("status") ?? "") ? searchParams.get("status") ?? "" : "");
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<RequestItem | null>(null);
  const [editDraft, setEditDraft] = useState<typeof emptyRequestForm | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(searchParamsString);
    const nextStatus = params.get("status") ?? "";
    const nextSearch = params.get("q") ?? "";
    const nextPage = Number(params.get("page"));
    const safePage = Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1;
    // Browser Back/Forward restores filter controls from the URL.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(["pending", "inprogress", "done", "canceled"].includes(nextStatus) ? nextStatus : "");
    setSearch(nextSearch);
    setPage(safePage);
  }, [searchParamsString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParamsString);
      const query = search.trim();
      if (query) params.set("q", query);
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      const queryString = params.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;
      const currentUrl = searchParamsString ? `${pathname}?${searchParamsString}` : pathname;
      if (nextUrl !== currentUrl) router.replace(nextUrl, { scroll: false });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [page, pathname, router, search, searchParamsString, status]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), limit: "5" });
    if (status) params.set("status", status);
    if (search.trim()) params.set("search", search.trim());
    try {
      const response = await getDonationRequests(params.toString(), { credentials: "include", cache: "no-store", signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to load your requests.");
      if (!signal?.aborted) setData(body as RequestsResponse);
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Unable to load your requests.");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [page, search, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  async function changeStatus(request: RequestItem, next: "done" | "canceled") {
    setWorkingId(request.id);
    try {
      const response = await updateDonationRequestStatus(request.id, next);
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to update request status.");
      toast.success(next === "done" ? "Donation marked complete." : "Donation canceled.");
      await load();
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update request status."); }
    finally { setWorkingId(null); }
  }

  async function remove(request: RequestItem) {
    if (!window.confirm(`Delete the request for ${request.recipientName}?`)) return;
    setWorkingId(request.id);
    try {
      const response = await deleteDonationRequest(request.id);
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to delete request.");
      toast.success("Donation request deleted.");
      if (data?.requests.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to delete request."); }
    finally { setWorkingId(null); }
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget || !editDraft) return;
    setWorkingId(editTarget.id);
    try {
      const response = await updateDonationRequest(editTarget.id, editDraft);
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to update request.");
      toast.success("Donation request updated.");
      setEditTarget(null);
      setEditDraft(null);
      await load();
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Unable to update request."); }
    finally { setWorkingId(null); }
  }

  return <section>
    <PageHeading eyebrow="Your activity" title="My donation requests" description="Track requests you created and update the status of a donation in progress." />
    <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input aria-label="Search your requests" value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search patient, hospital or location" className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10" /><select aria-label="Filter by request status" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#DC2626]"><option value="">All statuses</option><option value="pending">Pending</option><option value="inprogress">In progress</option><option value="done">Done</option><option value="canceled">Canceled</option></select><button type="button" onClick={() => { setPage(1); setSearch(""); setStatus(""); }} disabled={!search && !status} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-default disabled:opacity-40">Clear filters</button><Link href="/dashboard/create-donation-request" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C]"><Plus size={15} />Create request</Link></div>
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading ? <SkeletonTable rows={5} columns={6} /> : error ? <div className="p-6 text-sm text-rose-700" role="alert">{error}<button type="button" onClick={() => void load()} className="ml-2 font-semibold underline">Retry</button></div> : !data?.requests.length ? <div className="px-5 py-14 text-center"><ClipboardList className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-3 font-semibold text-slate-800">No requests found</p><p className="mt-1 text-sm text-slate-500">Your requests will appear here.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Patient / location</th><th className="px-4 py-3">Needed</th><th className="px-4 py-3">Blood</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Donor</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{data.requests.map((request) => <tr key={request.id} className="hover:bg-slate-50/60"><td className="px-4 py-3"><p className="font-semibold text-slate-900">{request.recipientName}</p><p className="mt-1 text-xs text-slate-500">{request.recipientUpazila}, {request.recipientDistrict}</p></td><td className="px-4 py-3 text-slate-600">{dateLabel(request.donationDate)}<span className="block text-xs text-slate-400">{request.donationTime}</span></td><td className="px-4 py-3 font-bold text-[#B91C1C]">{request.bloodGroup}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(request.status)}`}>{request.status}</span></td><td className="px-4 py-3 text-xs text-slate-600">{request.status === "inprogress" ? <>{request.donorName || "Donor assigned"}<span className="block text-slate-400">{request.donorEmail}</span></> : "—"}</td><td className="px-4 py-3"><div className="flex items-center gap-2"><Link href={`/donation-requests/${request.id}`} className="font-semibold text-[#B91C1C] hover:underline">View</Link>{request.status === "inprogress" && <><button type="button" disabled={workingId === request.id} onClick={() => void changeStatus(request, "done")} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 disabled:opacity-50">Done</button><button type="button" disabled={workingId === request.id} onClick={() => void changeStatus(request, "canceled")} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-50">Cancel</button></>}{request.status === "pending" && <><button type="button" disabled={workingId === request.id} onClick={() => { setEditTarget(request); setEditDraft({ recipientName: request.recipientName, recipientDistrict: request.recipientDistrict, recipientUpazila: request.recipientUpazila, hospitalName: request.hospitalName, fullAddress: request.fullAddress, bloodGroup: request.bloodGroup, donationDate: request.donationDate, donationTime: request.donationTime, requestMessage: request.requestMessage ?? "" }); }} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700"><Edit2 size={12} />Edit</button><button type="button" disabled={workingId === request.id} onClick={() => void remove(request)} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Delete</button></>}</div></td></tr>)}</tbody></table></div>}
      {data && data.pagination.total > 0 && <Pagination page={page} totalPages={data.pagination.totalPages} total={data.pagination.total} onPage={setPage} />}
    </div>
    {editTarget && editDraft && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) { setEditTarget(null); setEditDraft(null); } }}><section role="dialog" aria-modal="true" aria-labelledby="edit-request-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">Pending request</p><h2 id="edit-request-title" className="mt-1 text-xl font-bold">Edit donation request</h2></div><button type="button" aria-label="Close edit form" onClick={() => { setEditTarget(null); setEditDraft(null); }} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={(event) => void saveEdit(event)} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Recipient name<input required maxLength={100} value={editDraft.recipientName} onChange={(e) => setEditDraft({ ...editDraft, recipientName: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-medium">Blood group<select required value={editDraft.bloodGroup} onChange={(e) => setEditDraft({ ...editDraft, bloodGroup: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3">{BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}</select></label><label className="text-sm font-medium">District<select required value={editDraft.recipientDistrict} onChange={(e) => setEditDraft({ ...editDraft, recipientDistrict: e.target.value, recipientUpazila: "" })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3">{DISTRICTS.map((district) => <option key={district}>{district}</option>)}</select></label><label className="text-sm font-medium">Upazila<select required value={editDraft.recipientUpazila} onChange={(e) => setEditDraft({ ...editDraft, recipientUpazila: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3">{(DISTRICT_UPAZILAS[editDraft.recipientDistrict] ?? []).map((upazila) => <option key={upazila}>{upazila}</option>)}</select></label><label className="text-sm font-medium">Hospital<input required maxLength={150} value={editDraft.hospitalName} onChange={(e) => setEditDraft({ ...editDraft, hospitalName: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-medium">Full address<input required maxLength={500} value={editDraft.fullAddress} onChange={(e) => setEditDraft({ ...editDraft, fullAddress: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-medium">Required date<input required type="date" value={editDraft.donationDate} onChange={(e) => setEditDraft({ ...editDraft, donationDate: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-medium">Required time<input required type="time" value={editDraft.donationTime} onChange={(e) => setEditDraft({ ...editDraft, donationTime: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3" /></label><label className="text-sm font-medium sm:col-span-2">Request message<textarea required maxLength={2000} value={editDraft.requestMessage} onChange={(e) => setEditDraft({ ...editDraft, requestMessage: e.target.value })} rows={4} className="mt-1 w-full rounded-lg border border-slate-200 p-3" /></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => { setEditTarget(null); setEditDraft(null); }} className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold">Cancel</button><button disabled={workingId === editTarget.id} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white disabled:opacity-60">{workingId === editTarget.id && <LoaderCircle size={14} className="animate-spin" />}Save changes</button></div></form></section></div>}
  </section>;
}

export function MyDonationsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const requestedPage = Number(searchParams.get("page"));
  const [data, setData] = useState<DonationResponse | null>(null);
  const [page, setPage] = useState(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const value = Number(new URLSearchParams(queryString).get("page"));
    // Restore pagination from shared URLs and browser history.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(Number.isInteger(value) && value > 0 ? value : 1);
  }, [queryString]);
  useEffect(() => {
    const params = new URLSearchParams(queryString);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const next = params.toString();
    if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
  }, [page, pathname, queryString, router]);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError(null);
    try {
      const response = await getMyDonations(`page=${page}&limit=5`, { credentials: "include", cache: "no-store", signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to load donations.");
      if (!signal?.aborted) setData(body as DonationResponse);
    } catch (cause) { if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Unable to load donations."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [page]);
  useEffect(() => { const controller = new AbortController(); const timer = window.setTimeout(() => void load(controller.signal), 0); return () => { window.clearTimeout(timer); controller.abort(); }; }, [load]);
  return <section>
    <PageHeading eyebrow="Donations you confirmed" title="My donations" description="Follow the blood donation requests you committed to help with." />
    <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading ? <SkeletonRegion label="Loading donations" className="divide-y divide-slate-100">{[0, 1, 2, 3].map((row) => <div key={row} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0 flex-1"><Skeleton className="h-4 w-36" /><Skeleton className="mt-2 h-3 w-56 max-w-full" /><Skeleton className="mt-2 h-3 w-40 max-w-full" /></div><div className="flex items-center gap-2"><Skeleton className="h-7 w-12" /><Skeleton className="h-3 w-24" /><Skeleton className="h-6 w-16 rounded-full" /></div></div>)}</SkeletonRegion> : error ? <div className="p-6 text-sm text-rose-700" role="alert">{error}<button type="button" onClick={() => void load()} className="ml-2 font-semibold underline">Retry</button></div> : !data?.requests.length ? <div className="px-5 py-14 text-center"><Heart className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-3 font-semibold text-slate-800">No donations yet</p><p className="mt-1 text-sm text-slate-500">When you confirm a request, it will appear here.</p><Link href="/donation-requests" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#B91C1C]">Browse requests <ArrowRight size={14} /></Link></div> : <div className="divide-y divide-slate-100">{data.requests.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-semibold text-slate-900">{item.recipientName}</p><p className="mt-1 text-xs text-slate-500">{item.hospitalName} · {item.recipientUpazila}, {item.recipientDistrict}</p><p className="mt-1 text-xs text-slate-400">{item.fullAddress}</p></div><div className="flex items-center gap-2"><span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-sm font-bold text-[#B91C1C]">{item.bloodGroup}</span><span className="text-xs text-slate-500">{dateLabel(item.donationDate)} · {item.donationTime}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(item.status)}`}>{item.status}</span></div></article>)}</div>}
      {data && data.pagination.total > 0 && <Pagination page={page} totalPages={data.pagination.totalPages} total={data.pagination.total} onPage={setPage} />}
    </div>
  </section>;
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header><p className="text-sm font-semibold text-[#DC2626]">{eyebrow}</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-slate-500">{description}</p></header>;
}

function Pagination({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (page: number) => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3"><p className="text-xs text-slate-500">{total} records · Page {page} of {Math.max(totalPages, 1)}</p><div className="flex gap-2"><button type="button" onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button><button type="button" onClick={() => onPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button></div></div>;
}

const emptyRequestForm = {
  recipientName: "",
  recipientDistrict: "",
  recipientUpazila: "",
  hospitalName: "",
  fullAddress: "",
  bloodGroup: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

export function CreateDonationRequestPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [form, setForm] = useState(emptyRequestForm);
  const [saving, setSaving] = useState(false);
  const upazilas = form.recipientDistrict ? DISTRICT_UPAZILAS[form.recipientDistrict] ?? [] : [];
  const inputClass = "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10";
  function update(field: keyof typeof emptyRequestForm, value: string) {
    setForm((current) => ({ ...current, [field]: value, ...(field === "recipientDistrict" ? { recipientUpazila: "" } : {}) }));
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await createDonationRequest(form);
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to create donation request.");
      toast.success("Donation request created.");
      router.push("/dashboard/my-donation-requests");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to create donation request.");
    } finally { setSaving(false); }
  }
  return <section>
    <PageHeading eyebrow="Request help" title="Create donation request" description="Share recipient and hospital details so donors can respond." />
    <form onSubmit={submit} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Requester name<input readOnly value={session?.user?.name ?? ""} className={`${inputClass} bg-slate-50 text-slate-500`} /></label>
        <label className="text-sm font-medium text-slate-700">Requester email<input readOnly value={session?.user?.email ?? ""} className={`${inputClass} bg-slate-50 text-slate-500`} /></label>
        <label className="text-sm font-medium text-slate-700">Recipient name<input required maxLength={100} value={form.recipientName} onChange={(event) => update("recipientName", event.target.value)} className={inputClass} /></label>
        <label className="text-sm font-medium text-slate-700">Blood group<select required value={form.bloodGroup} onChange={(event) => update("bloodGroup", event.target.value)} className={inputClass}><option value="">Select blood group</option>{BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">District<select required value={form.recipientDistrict} onChange={(event) => update("recipientDistrict", event.target.value)} className={inputClass}><option value="">Select district</option>{DISTRICTS.map((district) => <option key={district}>{district}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Upazila<select required disabled={!form.recipientDistrict} value={form.recipientUpazila} onChange={(event) => update("recipientUpazila", event.target.value)} className={inputClass}><option value="">Select upazila</option>{upazilas.map((upazila) => <option key={upazila}>{upazila}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Hospital name<input required maxLength={150} value={form.hospitalName} onChange={(event) => update("hospitalName", event.target.value)} className={inputClass} /></label>
        <label className="text-sm font-medium text-slate-700">Full address<input required maxLength={500} value={form.fullAddress} onChange={(event) => update("fullAddress", event.target.value)} className={inputClass} /></label>
        <label className="text-sm font-medium text-slate-700">Required date<input required type="date" value={form.donationDate} onChange={(event) => update("donationDate", event.target.value)} className={inputClass} /></label>
        <label className="text-sm font-medium text-slate-700">Required time<input required type="time" value={form.donationTime} onChange={(event) => update("donationTime", event.target.value)} className={inputClass} /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Why is blood needed?<textarea required maxLength={2000} rows={4} value={form.requestMessage} onChange={(event) => update("requestMessage", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10" /></label>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2"><Link href="/dashboard/my-donation-requests" className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600">Cancel</Link><button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60">{saving && <LoaderCircle size={15} className="animate-spin" />}Submit request</button></div>
    </form>
  </section>;
}
