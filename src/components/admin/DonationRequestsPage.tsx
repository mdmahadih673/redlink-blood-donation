"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  ClipboardList,
  Eye,
  LoaderCircle,
  MapPin,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AdminDonationRequestRecord,
  AdminDonationRequestsResponse,
  AdminDonationRequestStatus,
} from "@/types/admin";
import { Input } from "@/components/ui/input";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import DonationRequestEditForm, { type DonationRequestEditValues } from "./DonationRequestEditForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteAdminDonationRequest,
  getManagedDonationRequest,
  getManagedDonationRequests,
  updateAdminDonationRequest,
  updateManagedDonationRequestStatus,
} from "@/lib/fetching/admin/donation-requests";
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const statusLabels: Record<AdminDonationRequestStatus, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};

function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "—";
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" as const } : {}),
  }).format(date);
}

function statusClass(status: AdminDonationRequestStatus) {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "inprogress":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "done":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "canceled":
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}

function statusChoices(current: AdminDonationRequestStatus) {
  if (current === "inprogress") return ["done", "canceled"] as const;
  return [] as const;
}

export default function DonationRequestsPage({ volunteer = false }: { volunteer?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const [data, setData] = useState<AdminDonationRequestsResponse | null>(null);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [bloodGroup, setBloodGroup] = useState(searchParams.get("bloodGroup") ?? "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const pageSize = 5;
  const [loading, setLoading] = useState(true);
  const [volunteerCounts, setVolunteerCounts] = useState<{ pending: number; inProgress: number } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminDonationRequestRecord | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminDonationRequestRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const nextPage = Number(params.get("page"));
    // Restore controls from shared URLs and browser history.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearch(params.get("q") ?? "");
    setStatus(params.get("status") ?? "");
    setBloodGroup(params.get("bloodGroup") ?? "");
    setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
    params.delete("limit");
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (search.trim()) params.set("q", search.trim());
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (bloodGroup) params.set("bloodGroup", bloodGroup);
      else params.delete("bloodGroup");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      params.delete("limit");
      const next = params.toString();
      if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [bloodGroup, page, pageSize, pathname, queryString, router, search, status]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const query = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search.trim()) query.set("search", search.trim());
      if (status) query.set("status", status);
      if (bloodGroup) query.set("bloodGroup", bloodGroup);
      const response = await getManagedDonationRequests(volunteer, query.toString(), {
        credentials: "include",
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not load donation requests.");
      setData(body as AdminDonationRequestsResponse);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load donation requests.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [volunteer, page, pageSize, search, status, bloodGroup]);

  const loadVolunteerCounts = useCallback(async () => {
    if (!volunteer) return;
    try {
      const responses = await Promise.all([
        getManagedDonationRequests(volunteer, "page=1&limit=1&status=pending", { credentials: "include", cache: "no-store" }),
        getManagedDonationRequests(volunteer, "page=1&limit=1&status=inprogress", { credentials: "include", cache: "no-store" }),
      ]);
      const bodies = await Promise.all(responses.map(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "Could not load request counts.");
        return body as AdminDonationRequestsResponse;
      }));
      setVolunteerCounts({
        pending: bodies[0].pagination.total,
        inProgress: bodies[1].pagination.total,
      });
    } catch {
      setVolunteerCounts(null);
    }
  }, [volunteer]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadVolunteerCounts(), 0);
    return () => window.clearTimeout(timer);
  }, [loadVolunteerCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const totalPages = Math.max(1, data?.pagination.totalPages ?? 0);
  const requestCounts = useMemo(() => ({
    pending: data?.requests.filter((request) => request.status === "pending").length ?? 0,
    active: data?.requests.filter((request) => request.status === "inprogress").length ?? 0,
  }), [data]);

  const openDetails = async (request: AdminDonationRequestRecord) => {
    setIsEditing(false);
    setEditError(null);
    setDetailsLoading(true);
    setDetails(request);
    try {
      const response = await getManagedDonationRequest(volunteer, request.id, {
        credentials: "include",
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not load request details.");
      setDetails(body as AdminDonationRequestRecord);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load request details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    if (savingEdit) return;
    setDetails(null);
    setIsEditing(false);
    setEditError(null);
  };

  const saveEdit = async (values: DonationRequestEditValues) => {
    if (!details || volunteer || details.status !== "pending" || savingEdit) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const response = await updateAdminDonationRequest(details.id, values);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not update donation request.");
      setDetails(body as AdminDonationRequestRecord);
      setIsEditing(false);
      toast.success("Donation request updated.");
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update donation request.";
      setEditError(message);
      toast.error(message);
    } finally {
      setSavingEdit(false);
    }
  };

  const updateStatus = async (request: AdminDonationRequestRecord, next: string) => {
    if (!next) return;
    setBusyId(request.id);
    try {
      const response = await updateManagedDonationRequestStatus(volunteer, request.id, next);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not update request status.");
      toast.success(`Request marked ${statusLabels[next as AdminDonationRequestStatus].toLowerCase()}.`);
      await load();
      await loadVolunteerCounts();
      if (details?.id === request.id) setDetails(body as AdminDonationRequestRecord);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update request status.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteRequest = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteAdminDonationRequest(deleteTarget.id);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Could not delete donation request.");
      toast.success("Donation request deleted.");
      setDeleteTarget(null);
      if (details?.id === deleteTarget.id) setDetails(null);
      if (data?.requests.length === 1 && page > 1) setPage((current) => current - 1);
      else await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete donation request.");
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setBloodGroup("");
    setPage(1);
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">Operations</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-[30px]">Donation requests</h2>
          <p className="mt-1.5 text-sm text-slate-500">Review requests, follow their progress, and take permitted actions.</p>
        </div>
        <div className="flex gap-2">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><strong className="text-slate-800">{volunteer ? volunteerCounts?.pending ?? "—" : requestCounts.pending}</strong> {volunteer ? "pending" : "pending on page"}</span>
          <span className="hidden rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 sm:block"><strong className="text-slate-800">{volunteer ? volunteerCounts?.inProgress ?? "—" : requestCounts.active}</strong> in progress</span>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-slate-200/80 bg-white p-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search patient, requester, location…" className="h-9 w-full border-slate-200 bg-white pl-9 text-sm focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/10" />
          </label>
          <Select value={status || "all"} onValueChange={(value) => { setPage(1); setStatus(value === "all" || !value ? "" : String(value)); }}>
            <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(statusLabels) as AdminDonationRequestStatus[]).map((value) => <SelectItem key={value} value={value}>{statusLabels[value]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={bloodGroup || "all"} onValueChange={(value) => { setPage(1); setBloodGroup(value === "all" || !value ? "" : String(value)); }}>
            <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All blood groups</SelectItem>{bloodGroups.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
          </Select>
          <button type="button" onClick={clearFilters} className="h-9 shrink-0 rounded-lg px-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-900">Clear filters</button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="w-full overflow-hidden">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500"><tr><th className="w-[58%] px-3 py-3 sm:px-4">Request / patient</th><th className="w-[15%] px-2 py-3 sm:px-4">Blood</th><th className="w-[17%] px-2 py-3 sm:px-4">Status</th><th className="w-[10%] px-2 py-3 sm:px-4">View</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? Array.from({ length: 6 }, (_, row) => <tr key={row} aria-hidden="true"><td className="px-3 py-3 sm:px-4"><Skeleton className="h-4 w-32" /><Skeleton className="mt-2 h-3 w-44 max-w-full" /><Skeleton className="mt-2 h-3 w-28" /></td><td className="px-2 py-3 sm:px-4"><Skeleton className="h-6 w-10 rounded-lg" /></td><td className="px-2 py-3 sm:px-4"><Skeleton className="h-5 w-16 rounded-full" /></td><td className="px-2 py-3 sm:px-4"><Skeleton className="h-8 w-8 rounded-lg" /></td></tr>)
                : loadError ? <tr><td colSpan={4} className="px-4 py-12 text-center"><p className="text-sm text-rose-700">{loadError}</p><button onClick={() => void load()} className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold">Try again</button></td></tr>
                : data?.requests.length ? data.requests.map((request, index) => (
                  <motion.tr key={request.id} initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.18, delay: reduceMotion ? 0 : index * 0.02 }} className="hover:bg-slate-50/70">
                    <td className="truncate px-3 py-3 sm:px-4"><p className="truncate font-semibold text-slate-800">{request.recipientName}</p><p className="mt-0.5 truncate text-[10px] text-slate-500 sm:text-[11px]">{[request.recipientUpazila, request.recipientDistrict].filter(Boolean).join(", ")} · {formatDate(request.donationDate)} · {request.donationTime}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">#{request.id.slice(-8)} · by {request.requesterName}</p></td>
                    <td className="px-2 py-3 sm:px-4"><span className="rounded-lg bg-[#FEF2F2] px-2 py-1 text-[11px] font-bold text-[#B91C1C] sm:px-2.5 sm:text-xs">{request.bloodGroup}</span></td>
                    <td className="px-2 py-3 sm:px-4"><span className={`rounded-full px-2 py-1 text-[9px] font-semibold ring-1 ring-inset sm:px-2.5 sm:text-[10px] ${statusClass(request.status)}`}>{statusLabels[request.status]}</span></td>
                    <td className="px-2 py-3 sm:px-4"><button type="button" title="View details and actions" aria-label={`View details for ${request.recipientName}`} onClick={() => void openDetails(request)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Eye className="h-4 w-4" /></button></td>
                  </motion.tr>
                )) : <tr><td colSpan={4} className="px-4 py-14 text-center"><ClipboardList className="mx-auto mb-2 h-6 w-6 text-slate-300" /><p className="text-sm font-semibold text-slate-700">No donation requests found</p><p className="mt-1 text-xs text-slate-500">Try changing your search or filters.</p></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-500">{data?.pagination.total ?? 0} total · page {page} of {totalPages}</p>
          <div className="flex items-center gap-2"><span className="text-[11px] text-slate-500">5 per page</span><button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Previous</button><span className="grid h-8 min-w-8 place-items-center rounded-lg bg-[#FEF2F2] px-2 text-xs font-bold text-[#B91C1C]">{page}</span><button disabled={loading || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Next</button></div>
        </div>
      </div>

      <AnimatePresence>
        {details && <motion.div className="fixed inset-0 z-[70] flex justify-end bg-slate-950/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetails(); }}>
          <motion.aside initial={{ x: 36, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 36, opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }} className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-[#DC2626]">Donation request · #{details.id.slice(-8)}</p><h3 className="mt-1 text-xl font-bold">{isEditing ? "Edit request" : "Request details"}</h3></div><button onClick={closeDetails} disabled={savingEdit} aria-label="Close details" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            {detailsLoading ? <SkeletonRegion label="Loading request details" className="mt-5 space-y-4"><Skeleton className="h-16 rounded-xl" /><div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 8 }, (_, row) => <Skeleton key={row} className="h-16 rounded-xl" />)}</div><Skeleton className="h-12 rounded-xl" /></SkeletonRegion> : isEditing && !volunteer ? <DonationRequestEditForm request={details} saving={savingEdit} error={editError} onCancel={() => { setIsEditing(false); setEditError(null); }} onSave={saveEdit} /> : <><div className="mt-5 flex items-center justify-between rounded-xl bg-[#FFF8F8] p-4"><div><p className="text-xs text-slate-500">Patient</p><p className="mt-1 font-semibold">{details.recipientName}</p></div><span className="rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-[#B91C1C] shadow-sm">{details.bloodGroup}</span></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">{[["Requester", details.requesterName], ["Requester email", details.requesterEmail], ["District", details.recipientDistrict], ["Upazila", details.recipientUpazila], ["Hospital", details.hospitalName], ["Required date", `${formatDate(details.donationDate)} · ${details.donationTime}`], ["Created", formatDate(details.createdAt, true)], ["Updated", formatDate(details.updatedAt, true)], ["Assigned donor", details.donorName || "Not assigned"], ["Donor email", details.donorEmail || "—"]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-700">{value || "—"}</p></div>)}</div>
              <div className="mt-3 rounded-xl border border-slate-100 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full address</p><p className="mt-1 flex gap-2 text-sm text-slate-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />{details.fullAddress || "—"}</p></div><div className="mt-3 rounded-xl border border-slate-100 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Request message</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{details.requestMessage || "—"}</p></div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div className="flex items-center gap-2 text-xs text-slate-500"><CalendarDays className="h-4 w-4" /><span>Status: <strong className="text-slate-700">{statusLabels[details.status]}</strong></span></div><div className="flex items-center gap-2">{statusChoices(details.status).length > 0 && <Select disabled={busyId === details.id} onValueChange={(value) => void updateStatus(details, String(value))}><SelectTrigger aria-label={`Update status for ${details.recipientName}`} className="h-8 w-36 border-slate-200 bg-white px-2 text-xs"><SelectValue placeholder={busyId === details.id ? "Saving…" : "Update status"} /></SelectTrigger><SelectContent>{statusChoices(details.status).map((next) => <SelectItem key={next} value={next}>{statusLabels[next]}</SelectItem>)}</SelectContent></Select>}{!volunteer && details.status === "pending" && <button type="button" onClick={() => { setEditError(null); setIsEditing(true); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit request</button>}{!volunteer && details.status === "pending" && <button type="button" onClick={() => setDeleteTarget(details)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Delete request</button>}</div></div>
            </>}
          </motion.aside>
        </motion.div>}
        {deleteTarget && <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteTarget(null); }}>
          <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><h3 className="text-lg font-bold">Delete this request?</h3><p className="mt-2 text-sm leading-6 text-slate-500">The pending request for <strong className="text-slate-700">{deleteTarget.recipientName}</strong> will be permanently removed. This action cannot be undone.</p><div className="mt-5 flex justify-end gap-2"><button disabled={deleting} onClick={() => setDeleteTarget(null)} className="h-9 rounded-lg border border-slate-200 px-3 text-sm font-semibold disabled:opacity-50">Keep request</button><button disabled={deleting} onClick={() => void deleteRequest()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">{deleting && <LoaderCircle className="h-4 w-4 animate-spin" />}Delete request</button></div></motion.div>
        </motion.div>}
      </AnimatePresence>
    </section>
  );
}
