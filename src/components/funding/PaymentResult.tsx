"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, CircleAlert, LoaderCircle } from "lucide-react";
import { formatMoney } from "@/lib/money";
import type { PaymentStatus } from "@/types/payment";
import { API_BASE_URL } from "@/lib/api-config";

type PaymentDetails = {
  status: PaymentStatus;
  amount: number;
  currency: string;
  reference: string | null;
  paymentDate: string;
};

const api = API_BASE_URL;

export default function PaymentResult({ sessionId }: { sessionId?: string }) {
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function verify() {
      setLoading(true);
      setError(null);
      try {
        const response = await apiFetch(`${api}/api/v1/fundings/checkout/${encodeURIComponent(sessionId!)}`, {
          credentials: "include", cache: "no-store", signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Unable to verify payment.");
        if (!["pending", "processing", "succeeded", "failed", "canceled", "refunded"].includes(body.status) ||
          typeof body.amount !== "number" || typeof body.currency !== "string" || !body.paymentDate) {
          throw new Error("Invalid payment details received.");
        }
        if (controller.signal.aborted) return;
        setPayment(body as PaymentDetails);
        if (["pending", "processing"].includes(body.status)) {
          timer = setTimeout(() => void verify(), 5000);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setPayment(null);
          setError(err instanceof Error ? err.message : "Unable to verify payment.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    if (sessionId) void verify();
    return () => { controller.abort(); if (timer) clearTimeout(timer); };
  }, [sessionId, attempt]);

  const displayedError = error || (!sessionId ? "Missing checkout session ID." : null);
  const displayedLoading = loading && Boolean(sessionId);
  const succeeded = payment?.status === "succeeded";
  const pending = payment?.status === "pending" || payment?.status === "processing";
  const Icon = succeeded ? CheckCircle2 : pending ? Clock3 : CircleAlert;

  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <section className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm duration-500 sm:p-8" aria-live="polite">
        {displayedLoading && !payment ? (
          <div className="flex items-center gap-3 text-slate-600"><LoaderCircle className="animate-spin motion-reduce:animate-none" size={20} /> Verifying payment…</div>
        ) : (
          <>
            <Icon size={40} className={succeeded ? "text-emerald-600" : pending ? "text-amber-600" : "text-red-600"} />
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              {displayedError ? "Payment unavailable" : succeeded ? "Payment successful" : pending ? "Payment pending" : payment?.status === "refunded" ? "Payment refunded" : "Payment not completed"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {displayedError || (succeeded ? "Thank you for supporting RedLink." : pending ? "Stripe is still confirming your payment. This page will check again shortly." : "Your payment has not been confirmed.")}
            </p>
            {payment && (
              <dl className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
                {[
                  ["Status", payment.status],
                  ["Amount", `${formatMoney(payment.amount, payment.currency)} ${payment.currency.toUpperCase()}`],
                  ["Payment reference", payment.reference || "Not yet available"],
                  ["Payment date", new Date(payment.paymentDate).toLocaleDateString("en-GB")],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-2">
                    <dt className="text-slate-600">{label}</dt><dd className="break-all font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {(pending || displayedError) && sessionId && (
              <button onClick={() => setAttempt((value) => value + 1)} className="mt-4 text-sm font-semibold text-red-700 underline">Check again</button>
            )}
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/funding" className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Back to Funding</Link>
          <Link href="/funding?view=mine" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">View My Donations</Link>
        </div>
      </section>
    </main>
  );
}
