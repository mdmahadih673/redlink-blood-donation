"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import type { PublicDonationRequest } from "@/types/donation-request";
import { confirmDonation, getDonationRequest } from "@/lib/fetching/donation-requests/donation-requests";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
type Details = PublicDonationRequest & { hospitalName?: string; requesterId?: string; donorName?: string | null; donorEmail?: string | null; donorPhone?: string | null };

export default function DonationRequestDetails({ id }: { id: string }) {
  const { data: session, isPending } = authClient.useSession();
  const [request, setRequest] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [donorPhone, setDonorPhone] = useState("");
  const [phoneSharingConfirmed, setPhoneSharingConfirmed] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getDonationRequest(id, {
        credentials: "include", cache: "no-store", signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not load request details.");
      setRequest(body as Details);
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Could not load request details.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  const confirm = async () => {
    if (confirming) return;
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(donorPhone.trim())) {
      setConfirmError("Enter a valid Bangladesh mobile number.");
      return;
    }
    if (!phoneSharingConfirmed) {
      setConfirmError("Please agree to share your phone number with the requester.");
      return;
    }
    setConfirming(true);
    setConfirmError(null);
    try {
      const response = await confirmDonation(id, {
        donorPhone: donorPhone.trim(),
        sharePhone: phoneSharingConfirmed,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not confirm donation.");
      setRequest((current) => current ? { ...current, status: body.status } : current);
      setConfirmOpen(false);
      toast.success("Donation confirmed.");
    } catch (cause) {
      setConfirmError(cause instanceof Error ? cause.message : "Could not confirm donation.");
    } finally {
      setConfirming(false);
    }
  };

  const ownRequest = !!session?.user.id && request?.requesterId === session.user.id;
  const canDonate = session?.user.role === "donor" && request?.status === "pending" && !ownRequest;
  return (
    <main className="min-h-screen bg-[#F7F8FA] px-4 py-10 text-[#0F172A] sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link href="/donation-requests" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#DC2626]"><ArrowLeft className="h-4 w-4" />Back to requests</Link>
        {loading || isPending ? <SkeletonRegion label="Loading donation request" className="mt-8 rounded-2xl border border-slate-200 bg-white p-5"><Skeleton className="h-6 w-48" /><Skeleton className="mt-4 h-4 w-3/4" /><Skeleton className="mt-3 h-4 w-2/3" /><Skeleton className="mt-6 h-36 rounded-xl" /><Skeleton className="mt-5 h-10 w-36 rounded-xl" /></SkeletonRegion>
          : error ? <div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error} <button onClick={() => void load()} className="font-semibold underline">Retry</button></div>
          : !request || !session ? <p className="mt-6 text-sm text-slate-500">Sign in to view request details.</p>
          : <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <p className="text-sm font-semibold text-[#DC2626]">Donation request</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{request.recipientName}</h1>
            <span className="mt-3 inline-block rounded-lg bg-[#FEF2F2] px-3 py-1 text-sm font-bold text-[#B91C1C]">{request.bloodGroup}</span>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {[["Location", `${request.recipientUpazila}, ${request.recipientDistrict}`], ["Hospital", request.hospitalName || "—"], ["Donation date", request.donationDate], ["Donation time", request.donationTime], ["Status", request.status]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-medium capitalize text-slate-800">{value}</dd></div>)}
            </dl>
            {ownRequest && request.status === "inprogress" && <section className="mt-5 rounded-xl border border-[#FECACA] bg-[#FFF9F9] p-4"><h2 className="font-semibold">Donor contact</h2><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Name</dt><dd className="font-medium">{request.donorName || "—"}</dd></div><div><dt className="text-xs text-slate-500">Email</dt><dd className="break-all font-medium">{request.donorEmail || "—"}</dd></div><div><dt className="text-xs text-slate-500">Phone</dt><dd className="font-medium">{request.donorPhone || "Not provided"}</dd></div></dl></section>}
            {canDonate && <button onClick={() => { setConfirmError(null); setDonorPhone(""); setPhoneSharingConfirmed(false); setConfirmOpen(true); }} className="mt-6 rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]">Donate</button>}
            {ownRequest && <p className="mt-5 text-sm text-slate-500">You cannot donate to your own request.</p>}
            {request.status !== "pending" && <p role="status" className="mt-5 text-sm text-slate-600">This request is no longer pending.</p>}
          </article>}
      </div>
      {confirmOpen && session && <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !confirming) setConfirmOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onKeyDown={(event) => { if (event.key === "Escape" && !confirming) setConfirmOpen(false); }}>
          <div className="flex items-center justify-between"><h2 id="confirm-title" className="text-xl font-bold">Confirm donation</h2><button aria-label="Close" disabled={confirming} onClick={() => setConfirmOpen(false)}><X className="h-5 w-5" /></button></div>
          <p className="mt-2 text-sm text-slate-500">Your name, email and phone number will be shared with the person who posted this request.</p>
          <dl className="mt-4 space-y-3 text-sm"><div><dt className="text-slate-500">Donor name</dt><dd className="font-semibold">{session.user.name}</dd></div><div><dt className="text-slate-500">Donor email</dt><dd className="font-semibold">{session.user.email}</dd></div></dl>
          <label htmlFor="donor-phone" className="mt-4 block text-sm font-medium text-slate-700">Phone number</label>
          <input id="donor-phone" type="tel" inputMode="tel" autoComplete="tel" required pattern="(\+?88)?01[3-9][0-9]{8}" title="Use a valid Bangladesh mobile number, for example 01712345678" value={donorPhone} disabled={confirming} onChange={(event) => setDonorPhone(event.target.value)} placeholder="01XXXXXXXXX" className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/10 disabled:bg-slate-50" />
          <label className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-600"><input type="checkbox" checked={phoneSharingConfirmed} disabled={confirming} onChange={(event) => setPhoneSharingConfirmed(event.target.checked)} className="mt-1 accent-[#DC2626]" />I agree to share this phone number with the requester so we can coordinate the donation.</label>
          {confirmError && <p role="alert" className="mt-3 text-sm text-rose-700">{confirmError}</p>}
          <div className="mt-5 flex justify-end gap-2"><button disabled={confirming} onClick={() => setConfirmOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">Cancel</button><button autoFocus disabled={confirming} onClick={() => void confirm()} className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{confirming ? "Confirming…" : "Confirm"}</button></div>
        </section>
      </div>}
    </main>
  );
}
