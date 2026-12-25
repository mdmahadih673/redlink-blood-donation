"use client";
import { apiFetch } from "@/lib/api-client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  CreditCard,
  Heart,
  Info,
  LoaderCircle,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { FundingResponse, MyDonationDetails } from "@/types/funding";
import { formatMoney } from "@/lib/money";
import { API_BASE_URL } from "@/lib/api-config";
import { motion, useReducedMotion } from "framer-motion";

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
  const [purpose, setPurpose] =
    useState<(typeof donationPurposes)[number]>("General Donation");
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<FundingResponse | null>(null);
  const [leaders, setLeaders] = useState<FundingLeader[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [page, setPage] = useState(
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [details, setDetails] = useState<MyDonationDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsAttempt, setDetailsAttempt] = useState(0);
  const requestId = useRef<string | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`${api}/api/v1/fundings/leaderboard`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.message || "Unable to load supporters.");
        return body as { leaders: FundingLeader[] };
      })
      .then((body) => {
        if (!controller.signal.aborted) setLeaders(body.leaders);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted)
          setLeaderboardError(
            err instanceof Error ? err.message : "Unable to load supporters.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLeaderboardLoading(false);
      });
    return () => controller.abort();
  }, []);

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
    if (next !== queryString)
      router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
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
        if (!response.ok)
          throw new Error(body.message || "Unable to load donation details.");
        return body as MyDonationDetails;
      })
      .then((body) => {
        if (!controller.signal.aborted) setDetails(body);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setDetailsError(
            err instanceof Error
              ? err.message
              : "Unable to load donation details.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailsLoading(false);
      });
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
      const keyMode =
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.match(
          /^pk_(test|live)_/,
        )?.[1];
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
    <motion.main
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-11"
    >
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduceMotion ? 0 : 0.35,
          delay: reduceMotion ? 0 : 0.05,
        }}
        className="relative mb-7 overflow-hidden rounded-3xl border border-red-100 bg-gradient-to-br from-white via-rose-50/70 to-white px-5 py-6 shadow-sm sm:px-8 sm:py-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-red-100/60 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg shadow-red-200">
              <Heart size={22} fill="currentColor" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-700">
                {admin ? "Financial activity" : "Community support"}
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Funding
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                {admin
                  ? "Review confirmed community contributions."
                  : "Every contribution helps RedLink support people who need blood."}
              </p>
            </div>
          </div>
          {!admin && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-2 text-xs font-semibold text-emerald-800">
              <Sparkles size={14} /> Secure Stripe checkout
            </span>
          )}
        </div>
      </motion.header>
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
          admin
            ? "grid gap-5"
            : "grid gap-5 lg:grid-cols-[minmax(290px,.82fr)_minmax(0,1.18fr)]"
        }
      >
        {!admin && (
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.32,
              delay: reduceMotion ? 0 : 0.1,
            }}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            className="self-start rounded-3xl border border-red-100 bg-gradient-to-br from-rose-50 via-white to-white p-5 shadow-sm shadow-red-100/70 sm:p-6"
          >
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
                  setPurpose(
                    event.target.value as (typeof donationPurposes)[number],
                  );
                  requestId.current = null;
                }}
                className="h-11 w-full rounded-xl border border-red-200 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-red-400"
              >
                {donationPurposes.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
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
          </motion.section>
        )}
        <div className="grid content-start gap-5">
          {!admin && (
            <motion.section
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.32,
                delay: reduceMotion ? 0 : 0.15,
              }}
              className="overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
                    Community heroes
                  </p>
                  <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900">
                    <Trophy size={20} className="text-amber-600" /> Supporter
                    leaderboard
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Top supporters by confirmed contributions
                  </p>
                </div>
                <span className="hidden h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 sm:flex">
                  <Award size={20} />
                </span>
              </div>
              {leaderboardLoading ? (
                <p className="mt-5 text-sm text-slate-500" role="status">
                  Loading leaderboard…
                </p>
              ) : leaderboardError ? (
                <p className="mt-5 text-sm text-red-700" role="alert">
                  {leaderboardError}
                </p>
              ) : leaders.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed border-amber-200 bg-white/70 px-4 py-5 text-sm text-slate-500">
                  Be the first to support the RedLink community.
                </p>
              ) : (
                <ol className="mt-5 space-y-2.5">
                  {leaders.map((leader, index) => (
                    <motion.li
                      key={`${leader.rank}-${leader.userName}`}
                      initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.25,
                        delay: reduceMotion ? 0 : index * 0.045,
                      }}
                      className="flex items-center gap-3 rounded-2xl border border-white bg-white/90 px-3 py-3 shadow-xs"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${index === 0 ? "bg-amber-100 text-amber-800" : index === 1 ? "bg-slate-100 text-slate-700" : index === 2 ? "bg-orange-100 text-orange-800" : "bg-rose-50 text-rose-700"}`}
                      >
                        {leader.rank}
                      </span>
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-700">
                          {leader.userName.trim().charAt(0).toUpperCase() ||
                            "R"}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900">
                            {leader.userName}
                          </span>
                          <span className="text-xs text-slate-500">
                            {leader.donationCount}{" "}
                            {leader.donationCount === 1
                              ? "contribution"
                              : "contributions"}
                          </span>
                        </span>
                      </span>
                      <span className="text-right text-sm font-extrabold text-red-700">
                        {formatMoney(leader.totalAmount, "usd")}
                      </span>
                    </motion.li>
                  ))}
                </ol>
              )}
            </motion.section>
          )}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.32,
              delay: reduceMotion ? 0 : 0.2,
            }}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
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
                        {new Date(record.fundingDate).toLocaleDateString(
                          "en-GB",
                        )}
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
          </motion.section>
        </div>
      </div>
      {mine && detailsId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailsId(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="donation-details-title"
            className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
            onKeyDown={(event) => {
              if (event.key === "Escape") setDetailsId(null);
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                  My donations
                </p>
                <h2
                  id="donation-details-title"
                  className="mt-1 text-xl font-bold text-slate-900"
                >
                  Donation details
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close donation details"
                onClick={() => setDetailsId(null)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={19} />
              </button>
            </div>
            {detailsLoading ? (
              <div
                className="mt-6 flex items-center gap-2 text-sm text-slate-600"
                role="status"
              >
                <LoaderCircle
                  size={17}
                  className="animate-spin motion-reduce:animate-none"
                />{" "}
                Loading donation details…
              </div>
            ) : detailsError ? (
              <div
                className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800"
                role="alert"
              >
                <p>{detailsError}</p>
                <button
                  type="button"
                  onClick={() => setDetailsAttempt((value) => value + 1)}
                  className="mt-2 font-semibold underline"
                >
                  Try again
                </button>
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
                  <div
                    key={label}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-4"
                  >
                    <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
                    <dd className="break-all text-sm font-semibold text-slate-900 sm:text-right">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </section>
        </div>
      )}
    </motion.main>
  );
}

type FundingLeader = {
  rank: number;
  userName: string;
  totalAmount: number;
  donationCount: number;
};
