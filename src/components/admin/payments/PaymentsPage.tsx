"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Info, LoaderCircle, Search, X } from "lucide-react";
import type {
  AdminPaymentDetails,
  AdminPaymentsResponse,
  PaymentStatus,
} from "@/types/payment";
import { formatMoney } from "@/lib/money";
import { isEmailSearch } from "@/lib/query-string";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const statuses: PaymentStatus[] = [
  "pending",
  "processing",
  "succeeded",
  "failed",
  "canceled",
  "refunded",
];

export default function PaymentsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const requestedPage = Number(searchParams.get("page"));
  const requestedLimit = Number(searchParams.get("limit"));
  const initialSearch = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(isEmailSearch(initialSearch) ? "" : initialSearch);
  const searchRef = useRef(search);
  useEffect(() => { searchRef.current = search; }, [search]);
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [page, setPage] = useState(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  const [limit, setLimit] = useState([10, 20, 50].includes(requestedLimit) ? requestedLimit : 10);
  const [data, setData] = useState<AdminPaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminPaymentDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsRetry, setDetailsRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      const nextPage = Number(params.get("page"));
      const nextLimit = Number(params.get("limit"));
      const nextSearch = params.get("q") ?? "";
      if (!isEmailSearch(searchRef.current) || (nextSearch && !isEmailSearch(nextSearch))) setSearch(isEmailSearch(nextSearch) ? "" : nextSearch);
      setStatus(params.get("status") ?? "");
      setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
      setLimit([10, 20, 50].includes(nextLimit) ? nextLimit : 10);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (search.trim() && !isEmailSearch(search)) params.set("q", search.trim());
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      if (limit !== 10) params.set("limit", String(limit));
      else params.delete("limit");
      const next = params.toString();
      if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [limit, page, pathname, queryString, router, search, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        try {
          const query = new URLSearchParams({
            page: String(page),
            limit: String(limit),
          });
          if (search.trim()) query.set("search", search.trim());
          if (status) query.set("status", status);
          const response = await fetch(
            `${api}/api/v1/admin/payments?${query}`,
            {
              credentials: "include",
              cache: "no-store",
              signal: controller.signal,
            },
          );
          const body = await response.json();
          if (!response.ok)
            throw new Error(body.message || "Unable to load payments.");
          if (!controller.signal.aborted)
            setData(body as AdminPaymentsResponse);
        } catch (err) {
          if (!controller.signal.aborted)
            setError(
              err instanceof Error ? err.message : "Unable to load payments.",
            );
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      },
      search ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, status, page, limit, retry]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    fetch(`${api}/api/v1/admin/payments/${encodeURIComponent(selectedId)}`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Unable to load payment details.");
        return body as AdminPaymentDetails;
      })
      .then((body) => { if (!controller.signal.aborted) setDetails(body); })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setDetailsError(err instanceof Error ? err.message : "Unable to load payment details.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setDetailsLoading(false); });
    return () => controller.abort();
  }, [selectedId, detailsRetry]);

  return (
    <section>
      <p className="text-sm font-semibold text-red-700">Financial activity</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
        Payments
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Read-only payment records verified by Stripe.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-48 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-slate-500">
          <Search size={16} />
          <input
            aria-label="Search payments"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search user or transaction"
            className="w-full bg-transparent text-sm text-slate-900 outline-none"
          />
        </label>
        <select
          aria-label="Payment status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s[0].toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
        {(search || status) && (
          <button
            className="px-2 text-sm font-semibold text-red-700"
            onClick={() => {
              setSearch("");
              setStatus("");
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading payments…</p>
        ) : error ? (
          <p role="alert" className="p-5 text-sm text-red-700">
            {error}{" "}
            <button
              onClick={() => setRetry(retry + 1)}
              className="font-semibold underline"
            >
              Retry
            </button>
          </p>
        ) : !data?.payments.length ? (
          <div className="p-8 text-center text-sm text-slate-500">
            <CreditCard className="mx-auto mb-2" size={22} />
            No matching payments.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left"
              >
                <span>
                  <span className="block font-semibold text-slate-900">
                    {payment.user?.name ?? "Unknown user"}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {payment.providerPaymentIntentId ??
                      payment.providerSessionId ??
                      payment.id}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-700">
                    {payment.status}
                  </span>
                  <span className="font-bold">
                    {formatMoney(payment.amount, payment.currency)}
                  </span>
                  <button
                    type="button"
                    aria-label={`View payment details for ${payment.user?.name ?? "customer"}`}
                    onClick={() => setSelectedId(payment.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <Info size={18} aria-hidden="true" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-sm text-slate-600">
          <span>
            {data?.pagination.total ?? 0} records · Page {page} of{" "}
            {Math.max(1, data?.pagination.totalPages ?? 0)}
          </span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Page size"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-slate-200 p-1"
            >
              {[10, 20, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
              className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={page >= (data?.pagination.totalPages ?? 0) || loading}
              onClick={() => setPage(page + 1)}
              className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-payment-details-title"
            onKeyDown={(event) => { if (event.key === "Escape") setSelectedId(null); }}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">Payment record</p>
                <h2 id="admin-payment-details-title" className="mt-1 text-xl font-bold text-slate-900">Payment details</h2>
              </div>
              <button type="button" aria-label="Close payment details" onClick={() => setSelectedId(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                <X size={19} />
              </button>
            </div>
            {detailsLoading ? (
              <div role="status" className="mt-6 flex items-center gap-2 text-sm text-slate-600"><LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" /> Loading payment details…</div>
            ) : detailsError ? (
              <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">
                <p>{detailsError}</p>
                <button type="button" onClick={() => setDetailsRetry((value) => value + 1)} className="mt-2 font-semibold underline">Try again</button>
              </div>
            ) : details ? (
              <dl className="mt-5 divide-y divide-slate-100 rounded-xl bg-slate-50 px-4">
                {[
                  ["Customer / donor", details.user?.name ?? "Unknown user"],
                  ["Email", details.user?.email ?? "Not available"],
                  ["Amount", formatMoney(details.amount, details.currency)],
                  ["Currency", details.currency.toUpperCase()],
                  ["Payment date and time", new Date(details.funding?.fundingDate ?? details.createdAt).toLocaleString("en-GB")],
                  ["Payment status", details.status],
                  ["Payment method", details.paymentMethod ?? "Not available"],
                  ["Provider", details.provider],
                  ["Payment ID", details.providerPaymentIntentId ?? "Not available"],
                  ["Checkout Session ID", details.providerSessionId ?? "Not available"],
                  ["Funding record", details.funding ? details.funding.id : "Not created"],
                  ["Funding date", details.funding ? new Date(details.funding.fundingDate).toLocaleString("en-GB") : "Not available"],
                  ["Funding purpose", details.funding?.purpose ?? "Not specified"],
                  ["Last updated", new Date(details.updatedAt).toLocaleString("en-GB")],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
                    <dd className="break-all text-sm font-semibold text-slate-900 sm:text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No payment details are available for this record.</p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
