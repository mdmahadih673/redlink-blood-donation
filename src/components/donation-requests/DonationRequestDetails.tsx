"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import type { PublicDonationRequest } from "@/types/donation-request";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
type Details = PublicDonationRequest & { hospitalName?: string; requesterId?: string };

export default function DonationRequestDetails({ id }: { id: string }) {
  const { data: session, isPending } = authClient.useSession();
  const [request, setRequest] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${api}/api/v1/donation-requests/${id}`, {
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
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const confirm = async () => {
    if (confirming) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const response = await fetch(`${api}/api/v1/donation-requests/${id}/donate`, {
        method: "POST", credentials: "include",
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
        {loading || isPending ? <p role="status" className="mt-8 text-sm text-slate-500"><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Loading request…</p>
          : error ? <div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error} <button onClick={() => void load()} className="font-semibold underline">Retry</button></div>
          : !request || !session ? <p className="mt-6 text-sm text-slate-500">Sign in to view request details.</p>
          : <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <p className="text-sm font-semibold text-[#DC2626]">Donation request</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{request.recipientName}</h1>
            <span className="mt-3 inline-block rounded-lg bg-[#FEF2F2] px-3 py-1 text-sm font-bold text-[#B91C1C]">{request.bloodGroup}</span>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {[["Location", `${request.recipientUpazila}, ${request.recipientDistrict}`], ["Hospital", request.hospitalName || "—"], ["Donation date", request.donationDate], ["Donation time", request.donationTime], ["Status", request.status]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-medium capitalize text-slate-800">{value}</dd></div>)}
            </dl>
            {canDonate && <button onClick={() => { setConfirmError(null); setConfirmOpen(true); }} className="mt-6 rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]">Donate</button>}
            {ownRequest && <p className="mt-5 text-sm text-slate-500">You cannot donate to your own request.</p>}
            {request.status !== "pending" && <p role="status" className="mt-5 text-sm text-slate-600">This request is no longer pending.</p>}
          </article>}
      </div>
      {confirmOpen && session && <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !confirming) setConfirmOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onKeyDown={(event) => { if (event.key === "Escape" && !confirming) setConfirmOpen(false); }}>
          <div className="flex items-center justify-between"><h2 id="confirm-title" className="text-xl font-bold">Confirm donation</h2><button aria-label="Close" disabled={confirming} onClick={() => setConfirmOpen(false)}><X className="h-5 w-5" /></button></div>
          <p className="mt-2 text-sm text-slate-500">Your account details will be attached to this request.</p>
          <dl className="mt-4 space-y-3 text-sm"><div><dt className="text-slate-500">Donor name</dt><dd className="font-semibold">{session.user.name}</dd></div><div><dt className="text-slate-500">Donor email</dt><dd className="font-semibold">{session.user.email}</dd></div></dl>
          {confirmError && <p role="alert" className="mt-3 text-sm text-rose-700">{confirmError}</p>}
          <div className="mt-5 flex justify-end gap-2"><button disabled={confirming} onClick={() => setConfirmOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">Cancel</button><button autoFocus disabled={confirming} onClick={() => void confirm()} className="rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{confirming ? "Confirming…" : "Confirm"}</button></div>
        </section>
      </div>}
    </main>
  );
}
