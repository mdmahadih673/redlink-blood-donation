"use client";
import { apiFetch } from "@/lib/api-client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CreditCard, Heart, Info, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import type { FundingResponse, MyDonationDetails } from "@/types/funding";
import { formatMoney } from "@/lib/money";
import { API_BASE_URL } from "@/lib/api-config";

const api = API_BASE_URL;
const donationPurposes = [
  "General Donation",
  "Emergency Blood Support",
  "Patient Assistance",
  "Medical Supplies",
  "Awareness and Education",
] as const;

function amountInCents(value: string) {
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents >= 100 && cents <= 1_000_000 ? cents : null;
}

export default function FundingPage({
  canceled,
  admin = false,
  mine = false,
}: {
  canceled: boolean;
  admin?: boolean;
  mine?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const requestedPage = Number(searchParams.get("page"));
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState<(typeof donationPurposes)[number]>("General Donation");
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<FundingResponse | null>(null);
  const [page, setPage] = useState(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [details, setDetails] = useState<MyDonationDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsAttempt, setDetailsAttempt] = useState(0);
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const nextPage = Number(params.get("page"));
    // Keep contribution pagination shareable and restorable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
  }, [queryString]);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const next = params.toString();
    if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
  }, [page, pathname, queryString, router]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiFetch(
          `${api}/api/v1/fundings?page=${page}&limit=5${mine ? "&mine=true" : ""}`,
          {
            credentials: "include",
            cache: "no-store",
            signal,
          },
        );
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.message || "Unable to load contributions.");
        if (!signal?.aborted) setData(body as FundingResponse);
      } catch (err) {
        if (!signal?.aborted)
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load contributions.",
          );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, mine],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  useEffect(() => {
    if (!detailsId) return;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    apiFetch(`${api}/api/v1/fundings/mine/${encodeURIComponent(detailsId)}`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Unable to load donation details.");
        return body as MyDonationDetails;
      })
      .then((body) => { if (!controller.signal.aborted) setDetails(body); })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setDetailsError(err instanceof Error ? err.message : "Unable to load donation details.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setDetailsLoading(false); });
    return () => controller.abort();
  }, [detailsId, detailsAttempt]);

  async function give(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cents = amountInCents(amount);
    if (cents === null) {
      toast.error(
        "Enter an amount from $1.00 to $10,000.00 with up to two decimal places.",
      );
      return;
    }
    setSubmitting(true);
    try {
      requestId.current ??= crypto.randomUUID();
      const response = await apiFetch(
        `${api}/api/v1/fundings/create-checkout-session`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: cents,
            currency: "usd",
            requestId: requestId.current,
            purpose,
          }),
        },
      );
      const body = await response.json();
      if (response.status === 409) requestId.current = null;
      if (!response.ok)
        throw new Error(body.message || "Unable to start checkout.");
      const url = new URL(body.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com")
        throw new Error("Invalid checkout URL.");
      const keyMode = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.match(/^pk_(test|live)_/)?.[1];
      const sessionMode = url.pathname.match(/\/cs_(test|live)_/)?.[1];
      if (keyMode && sessionMode && keyMode !== sessionMode)
        throw new Error("Stripe key and checkout modes do not match.");
      window.location.assign(url.toString());
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to start checkout.",
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {!admin && (
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-red-700"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
      )}
      <header className="mb-6 mt-5">
        <p className="text-xs font-bold uppercase tracking-widest text-red-700">
          {admin ? "Financial activity" : "Community support"}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Funding
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {admin
            ? "Review confirmed community contributions."
            : "Support RedLink with a secure contribution."}
        </p>
      </header>
      {canceled && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
        >
          Checkout was canceled. No contribution has been confirmed.
        </p>
      )}
      <div
        className={
          admin ? "grid gap-5" : "grid gap-5 lg:grid-cols-[.85fr_1.15fr]"
        }
      >
        {!admin && (
          <section className="self-start rounded-2xl border border-red-100 bg-[#FEF2F2] p-5 sm:p-6">
            <Heart className="text-red-600" size={24} />
            <h2 className="mt-3 text-xl font-bold text-slate-900">Give Fund</h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose an amount in USD. Payment is completed securely with
              Stripe.
            </p>
            <form onSubmit={give} className="mt-5 space-y-3">
              <label
                className="block text-sm font-semibold text-slate-800"
                htmlFor="funding-amount"
              >
                Amount (USD)
              </label>
              <input
                id="funding-amount"
                type="number"
                min="1"
                max="10000"
                step="0.01"
                required
                value={amount}
                disabled={submitting}
                onChange={(event) => {
                  setAmount(event.target.value);
                  requestId.current = null;
                }}
                placeholder="e.g. 25.00"
                className="h-11 w-full rounded-xl border border-red-200 bg-white px-3 text-slate-900 outline-none focus:ring-2 focus:ring-red-400"
              />
              <label
                htmlFor="funding-purpose"
                className="block text-sm font-semibold text-slate-800"
              >
                Donation purpose
              </label>
              <select
                id="funding-purpose"
                value={purpose}
                disabled={submitting}
                onChange={(event) => {
                  setPurpose(event.target.value as (typeof donationPurposes)[number]);
                  requestId.current = null;
                }}
                className="h-11 w-full rounded-xl border border-red-200 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-red-400"
              >
                {donationPurposes.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              <button
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <CreditCard size={17} />
                )}{" "}
                Continue to checkout
              </button>
            </form>
          </section>
        )}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-xl font-bold text-slate-900">
            {mine ? "My donations" : "Recent contributions"}
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">
              Loading contributions…
            </p>
          ) : error ? (
            <div role="alert" className="mt-4 text-sm text-red-700">
              {error}{" "}
              <button
                onClick={() => void load()}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : !data?.fundings.length ? (
            <p className="mt-4 text-sm text-slate-500">
              No confirmed contributions yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {data.fundings.map((record) => (
                <li
                  key={record.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {record.userName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(record.fundingDate).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <span className="font-bold text-red-700">
                    {formatMoney(record.amount, record.currency)}
                  </span>
                  {mine && (
                    <button
                      type="button"
                      aria-label={`View donation details for ${formatMoney(record.amount, record.currency)}`}
                      onClick={() => setDetailsId(record.id)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                    >
                      <Info size={18} aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {data && data.pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                {page} / {data.pagination.totalPages}
              </span>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage(page + 1)}
                className="font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
      {mine && detailsId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailsId(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="donation-details-title"
            className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
            onKeyDown={(event) => { if (event.key === "Escape") setDetailsId(null); }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">My donations</p>
                <h2 id="donation-details-title" className="mt-1 text-xl font-bold text-slate-900">Donation details</h2>
              </div>
              <button type="button" aria-label="Close donation details" onClick={() => setDetailsId(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                <X size={19} />
              </button>
            </div>
            {detailsLoading ? (
              <div className="mt-6 flex items-center gap-2 text-sm text-slate-600" role="status"><LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" /> Loading donation details…</div>
            ) : detailsError ? (
              <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">
                <p>{detailsError}</p>
                <button type="button" onClick={() => setDetailsAttempt((value) => value + 1)} className="mt-2 font-semibold underline">Try again</button>
              </div>
            ) : details ? (
              <dl className="mt-5 divide-y divide-slate-100 rounded-xl bg-slate-50 px-4">
                {[
                  ["Amount", formatMoney(details.amount, details.currency)],
                  ["Currency", details.currency.toUpperCase()],
                  ["Date", new Date(details.date).toLocaleString("en-GB")],
                  ["Payment status", details.paymentStatus],
                  ["Payment method", details.paymentProvider],
                  ["Transaction reference", details.transactionReference],
                  ["Purpose", details.purpose || "Not specified"],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
                    <dd className="break-all text-sm font-semibold text-slate-900 sm:text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </section>
        </div>
      )}
    </main>
  );
}
