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
  LockKeyhole,
  RefreshCw,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { FundingResponse, MyDonationDetails } from "@/types/funding";
import { formatMoney } from "@/lib/money";
import { API_BASE_URL } from "@/lib/api-config";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

const api = API_BASE_URL;
const donationPurposes = [
  "General Donation",
  "Emergency Blood Support",
  "Patient Assistance",
  "Medical Supplies",
  "Awareness and Education",
] as const;
const presetAmounts = [10, 25, 50, 100] as const;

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
  const [leaderboardAttempt, setLeaderboardAttempt] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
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
  const amountCents = amountInCents(amount);
  const amountValid = amountCents !== null;
  const amountPercent = amountValid
    ? Math.max(8, Math.min(100, (amountCents / 1_000_000) * 100))
    : 8;
  const podiumLeaders =
    leaders.length === 1
      ? leaders
      : leaders.length === 2
        ? [leaders[1], leaders[0]]
        : [leaders[1], leaders[0], leaders[2]].filter(Boolean);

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
  }, [leaderboardAttempt]);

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
      className="relative mx-auto w-full max-w-7xl overflow-hidden px-4 py-7 sm:px-6 lg:py-10"
    >
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduceMotion ? 0 : 0.35,
          delay: reduceMotion ? 0 : 0.05,
        }}
        className="relative mb-7 overflow-hidden rounded-[2rem] bg-[#7A0A1E] px-5 py-7 text-white shadow-[0_24px_70px_-30px_rgba(122,10,30,.65)] sm:px-8 sm:py-9 lg:px-11"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <motion.span
            className="absolute right-[8%] top-5 h-14 w-10 rounded-[70%_30%_65%_35%/70%_35%_65%_30%] bg-[#E7000B]/30 blur-[1px]"
            animate={
              reduceMotion ? undefined : { y: [0, -12, 0], rotate: [0, 8, 0] }
            }
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.span
            className="absolute right-[22%] bottom-2 h-8 w-6 rounded-[70%_30%_65%_35%/70%_35%_65%_30%] bg-[#FFE9EC]/10"
            animate={
              reduceMotion ? undefined : { y: [0, 10, 0], rotate: [0, -10, 0] }
            }
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.7,
            }}
          />
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full border border-white/10" />
        </div>
        <div className="relative grid gap-7 lg:grid-cols-[1fr_.72fr] lg:items-center">
          <div>
            {!admin && (
              <p className="mb-3 text-xs font-bold uppercase tracking-[.24em] text-[#FFB9C2]">
                Community support • RedLink
              </p>
            )}
            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="max-w-3xl text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-[3.35rem]"
            >
              Every contribution keeps the{" "}
              <span className="text-[#FFB9C2]">lifeline flowing.</span>
            </motion.h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
              Support RedLink with a secure contribution.
            </p>
            {!admin && (
              <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm">
                <LockKeyhole size={14} /> Secure Stripe checkout
              </span>
            )}
          </div>
          {!admin && (
            <div
              className="relative hidden h-24 items-center lg:flex"
              aria-label="Heartbeat connecting the RedLink community"
            >
              <svg
                viewBox="0 0 520 110"
                className="h-full w-full overflow-visible"
                fill="none"
                role="img"
                aria-hidden="true"
              >
                <motion.path
                  d="M2 56H134L161 55L184 34L207 81L232 10L258 91L285 45L306 56H518"
                  stroke="#FFE9EC"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={
                    reduceMotion
                      ? { pathLength: 1, opacity: 0.75 }
                      : { pathLength: 0, opacity: 0.25 }
                  }
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{
                    pathLength: {
                      duration: reduceMotion ? 0 : 1.65,
                      ease: "easeInOut",
                    },
                    opacity: { duration: 0.35 },
                  }}
                />
                <motion.circle
                  cx="306"
                  cy="56"
                  r="6"
                  fill="#FFB9C2"
                  animate={
                    reduceMotion
                      ? undefined
                      : { scale: [1, 1.55, 1], opacity: [1, 0.65, 1] }
                  }
                  transition={{ duration: 1.25, repeat: Infinity }}
                />
              </svg>
            </div>
          )}
        </div>
      </motion.header>
      {canceled && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-[#F2C7CD] bg-[#FFF3F4] p-4 text-sm text-[#7A0A1E]"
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
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: reduceMotion ? 0 : 0.32,
              delay: reduceMotion ? 0 : 0.1,
            }}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            className="self-start rounded-[1.75rem] border border-[#FFD5DA] bg-[#FFE9EC] p-5 shadow-[0_22px_55px_-34px_rgba(122,10,30,.5)] sm:p-6 lg:sticky lg:top-24"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#7A0A1E]">
                  Make a difference
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#3F0712]">
                  Give with heart
                </h2>
                <p className="mt-1 max-w-xs text-sm leading-5 text-[#68434A]">
                  Choose an amount. Your support keeps help moving.
                </p>
              </div>
              <motion.div
                className="relative mt-1 grid h-14 w-12 shrink-0 place-items-center"
                animate={reduceMotion ? undefined : { y: [0, -2, 0] }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                aria-label={
                  amountValid
                    ? `Donation amount ${amount} dollars`
                    : "Donation amount not selected"
                }
              >
                <svg
                  viewBox="0 0 48 60"
                  className="absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id="funding-drop-shape">
                      <path d="M24 3C20 13 7 25 7 38a17 17 0 0 0 34 0C41 25 28 13 24 3Z" />
                    </clipPath>
                  </defs>
                  <path
                    d="M24 3C20 13 7 25 7 38a17 17 0 0 0 34 0C41 25 28 13 24 3Z"
                    fill="#FFF8F8"
                    stroke="#7A0A1E"
                    strokeWidth="2.4"
                  />
                  <motion.rect
                    x="7"
                    width="34"
                    height="52"
                    y={52 - amountPercent * 0.49}
                    fill="#E7000B"
                    clipPath="url(#funding-drop-shape)"
                    animate={{ y: 52 - amountPercent * 0.49 }}
                    transition={{ type: "spring", stiffness: 100, damping: 18 }}
                  />
                </svg>
                <Heart
                  size={14}
                  className="relative mt-3 text-white drop-shadow"
                  fill="currentColor"
                  aria-hidden="true"
                />
              </motion.div>
            </div>
            <form onSubmit={give} className="mt-5 space-y-4">
              <fieldset>
                <legend className="mb-2 text-sm font-bold text-[#3F0712]">
                  Choose an amount
                </legend>
                <div className="grid grid-cols-4 gap-2">
                  {presetAmounts.map((preset) => {
                    const selected = amount === String(preset);
                    return (
                      <motion.button
                        key={preset}
                        type="button"
                        aria-pressed={selected}
                        disabled={submitting}
                        onClick={() => {
                          setAmount(String(preset));
                          requestId.current = null;
                        }}
                        whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                        animate={
                          selected && !reduceMotion
                            ? { scale: [1, 1.055, 1] }
                            : { scale: 1 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 19,
                        }}
                        className={`min-h-10 rounded-xl border px-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A0A1E] focus-visible:ring-offset-2 ${selected ? "border-[#7A0A1E] bg-[#7A0A1E] text-white shadow-md shadow-[#7A0A1E]/20" : "border-[#EAC5CA] bg-white/80 text-[#5A2530] hover:border-[#E7000B] hover:bg-white"}`}
                      >
                        ${preset}
                      </motion.button>
                    );
                  })}
                </div>
              </fieldset>
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    className="text-sm font-bold text-[#3F0712]"
                    htmlFor="funding-amount"
                  >
                    Custom amount
                  </label>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={amount || "empty"}
                      initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                      transition={{ duration: reduceMotion ? 0 : 0.16 }}
                      className="text-sm font-extrabold tabular-nums text-[#7A0A1E]"
                    >
                      ${amount || "0"}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-sm font-bold text-[#815B62]">
                    $
                  </span>
                  <input
                    id="funding-amount"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max="10000"
                    step="0.01"
                    required
                    value={amount}
                    disabled={submitting}
                    aria-invalid={Boolean(amount) && !amountValid}
                    aria-describedby="funding-amount-help"
                    onChange={(event) => {
                      setAmount(event.target.value);
                      requestId.current = null;
                    }}
                    placeholder="Other amount"
                    className="h-12 w-full rounded-xl border border-[#EAC5CA] bg-white pl-8 pr-3 font-semibold text-[#301018] outline-none transition focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10"
                  />
                </div>
                <p
                  id="funding-amount-help"
                  className={`mt-1.5 text-xs ${Boolean(amount) && !amountValid ? "text-red-800" : "text-[#815B62]"}`}
                  aria-live="polite"
                >
                  {Boolean(amount) && !amountValid
                    ? "Enter an amount from $1 to $10,000 with up to 2 decimals."
                    : "Minimum $1 · Maximum $10,000 USD"}
                </p>
              </div>
              <div>
                <label
                  htmlFor="funding-purpose"
                  className="mb-2 block text-sm font-bold text-[#3F0712]"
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
                  className="h-12 w-full rounded-xl border border-[#EAC5CA] bg-white px-3 text-sm font-medium text-[#301018] outline-none transition focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10"
                >
                  {donationPurposes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <motion.button
                type="submit"
                disabled={submitting || !amountValid}
                onClick={() => setRippleKey((key) => key + 1)}
                animate={
                  amountValid && !submitting && !reduceMotion
                    ? {
                        boxShadow: [
                          "0 10px 25px -10px rgba(231,0,11,.45)",
                          "0 14px 34px -9px rgba(231,0,11,.58)",
                          "0 10px 25px -10px rgba(231,0,11,.45)",
                        ],
                      }
                    : undefined
                }
                transition={
                  amountValid && !submitting && !reduceMotion
                    ? { duration: 2, repeat: Infinity, ease: "easeInOut" }
                    : undefined
                }
                whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                className="group relative inline-flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#E7000B] px-4 font-extrabold text-white shadow-lg shadow-[#E7000B]/20 transition-colors hover:bg-[#C9000A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#B99499] disabled:shadow-none"
              >
                <AnimatePresence>
                  {rippleKey > 0 && (
                    <motion.span
                      key={rippleKey}
                      aria-hidden="true"
                      initial={{ opacity: 0.35, scale: 0 }}
                      animate={{ opacity: 0, scale: 4 }}
                      transition={{ duration: reduceMotion ? 0 : 0.55 }}
                      className="pointer-events-none absolute h-8 w-8 rounded-full bg-white/60"
                    />
                  )}
                </AnimatePresence>
                <span className="relative z-10 inline-flex items-center gap-2">
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin motion-reduce:animate-none"
                      />{" "}
                      Opening secure checkout…
                    </>
                  ) : (
                    <>
                      <CreditCard size={17} /> Continue to checkout
                    </>
                  )}
                </span>
              </motion.button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-[#815B62]">
                <LockKeyhole size={12} /> Your payment is processed securely by
                Stripe
              </p>
            </form>
          </motion.section>
        )}
        <div className="grid content-start gap-5">
          {!admin && (
            <motion.section
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.18 }}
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
                <div
                  className="mt-6 grid grid-cols-3 items-end gap-2"
                  role="status"
                  aria-label="Loading supporter leaderboard"
                >
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className={`motion-safe:animate-pulse rounded-t-2xl bg-[#FFE9EC] ${item === 2 ? "h-28" : item === 1 ? "h-20" : "h-16"}`}
                    />
                  ))}
                  <span className="sr-only">Loading leaderboard…</span>
                </div>
              ) : leaderboardError ? (
                <div
                  className="mt-5 rounded-2xl border border-red-100 bg-rose-50 p-4 text-sm text-[#7A0A1E]"
                  role="alert"
                >
                  <p>{leaderboardError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLeaderboardError(null);
                      setLeaderboardLoading(true);
                      setLeaderboardAttempt((value) => value + 1);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
                  >
                    <RefreshCw size={13} /> Try again
                  </button>
                </div>
              ) : leaders.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed border-[#EAD4A1] bg-white/70 px-4 py-5 text-sm text-slate-600">
                  The podium is waiting. Be the first to support the RedLink
                  community.
                </p>
              ) : (
                <>
                  <ol
                    className={`mt-7 grid items-end gap-2 sm:gap-3 ${podiumLeaders.length === 1 ? "grid-cols-1 justify-items-center" : podiumLeaders.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                    aria-label="Top supporters"
                  >
                    {podiumLeaders.map((leader, index) => {
                      const height =
                        leader.rank === 1
                          ? "h-28 sm:h-32"
                          : leader.rank === 2
                            ? "h-20 sm:h-24"
                            : "h-16 sm:h-20";
                      return (
                        <motion.li
                          key={leader.rank}
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          whileHover={reduceMotion ? undefined : { y: -3 }}
                          viewport={{ once: true, amount: 0.5 }}
                          transition={{
                            duration: reduceMotion ? 0 : 0.38,
                            delay: reduceMotion ? 0 : index * 0.08,
                          }}
                          className={`flex min-w-0 flex-col items-center text-center ${podiumLeaders.length === 1 ? "w-2/3 max-w-48" : ""}`}
                        >
                          <div className="relative mb-2 flex flex-col items-center">
                            <span
                              className={`relative grid h-11 w-11 place-items-center overflow-hidden rounded-full border-2 bg-white text-sm font-extrabold shadow-md ${leader.rank === 1 ? "border-[#F2B233] text-[#7A0A1E]" : "border-[#E9D6D9] text-[#7A0A1E]"}`}
                              aria-label={`${leader.userName} avatar`}
                            >
                              {leader.userName.trim().charAt(0).toUpperCase() ||
                                "R"}
                              {leader.rank === 1 && !reduceMotion && (
                                <motion.span
                                  aria-hidden="true"
                                  className="absolute -inset-y-2 -left-8 w-4 rotate-[25deg] bg-gradient-to-r from-transparent via-white/90 to-transparent"
                                  animate={{ x: [0, 82] }}
                                  transition={{
                                    duration: 1.3,
                                    repeat: Infinity,
                                    repeatDelay: 2.2,
                                    ease: "easeInOut",
                                  }}
                                />
                              )}
                            </span>
                            <span
                              className={`mt-1 text-[10px] font-black uppercase tracking-wider ${leader.rank === 1 ? "text-[#9A6500]" : "text-[#7A0A1E]/70"}`}
                            >
                              {leader.rank === 1
                                ? "Champion"
                                : `Rank ${leader.rank}`}
                            </span>
                          </div>
                          <span className="w-full truncate text-sm font-extrabold text-[#3F0712]">
                            {leader.userName}
                          </span>
                          <span className="mt-0.5 text-[11px] text-[#76575C]">
                            {leader.donationCount}{" "}
                            {leader.donationCount === 1
                              ? "contribution"
                              : "contributions"}
                          </span>
                          <span
                            className={`mt-2 text-xs font-extrabold tabular-nums sm:text-sm ${leader.rank === 1 ? "text-[#875900]" : "text-[#7A0A1E]"}`}
                          >
                            <CountedMoney cents={leader.totalAmount} />
                          </span>
                          <motion.div
                            initial={reduceMotion ? false : { scaleY: 0 }}
                            whileInView={{ scaleY: 1 }}
                            viewport={{ once: true }}
                            style={{ transformOrigin: "bottom" }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.55,
                              delay: reduceMotion ? 0 : 0.08 * index,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={`relative mt-2 w-full overflow-hidden rounded-t-xl border-x border-t ${height} ${leader.rank === 1 ? "border-[#E0AF43] bg-gradient-to-t from-[#F2B233] to-[#FFE6A5]" : leader.rank === 2 ? "border-[#D5C5C7] bg-gradient-to-t from-[#D6C9CB] to-[#F2EDEF]" : "border-[#D5A27C] bg-gradient-to-t from-[#C9875D] to-[#F4D3BE]"}`}
                          >
                            <span className="absolute inset-x-0 top-2 text-lg font-black text-[#4A252B]/70">
                              {leader.rank}
                            </span>
                            {leader.rank === 1 && !reduceMotion && (
                              <motion.span
                                aria-hidden="true"
                                className="absolute -inset-y-4 left-[-25%] w-8 rotate-[22deg] bg-white/50 blur-[2px]"
                                animate={{ x: [0, 200] }}
                                transition={{
                                  duration: 1.25,
                                  repeat: Infinity,
                                  repeatDelay: 2.4,
                                  ease: "easeInOut",
                                }}
                              />
                            )}
                          </motion.div>
                        </motion.li>
                      );
                    })}
                  </ol>
                  {leaders.length > 3 && (
                    <ol
                      start={4}
                      className="mt-4 space-y-1.5 border-t border-[#EADFCB] pt-3"
                    >
                      {leaders.slice(3).map((leader) => (
                        <li
                          key={leader.rank}
                          className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/75"
                        >
                          <span className="w-5 text-xs font-bold text-[#8B6B35]">
                            {leader.rank}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#3F0712]">
                            {leader.userName}
                          </span>
                          <span className="text-xs text-[#76575C]">
                            {leader.donationCount} gifts
                          </span>
                          <span className="text-sm font-extrabold text-[#7A0A1E]">
                            <CountedMoney cents={leader.totalAmount} />
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              )}
            </motion.section>
          )}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            transition={{
              duration: reduceMotion ? 0 : 0.32,
              delay: reduceMotion ? 0 : 0.2,
            }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.18em] text-[#7A0A1E]/70">
                  The lifeline in motion
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-[#3F0712]">
                  {mine ? "My donations" : "Recent contributions"}
                </h2>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FFE9EC] text-[#E7000B]">
                <Heart size={17} />
              </span>
            </div>
            {loading ? (
              <div
                className="mt-5 space-y-4"
                role="status"
                aria-label="Loading contributions"
              >
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="motion-safe:animate-pulse flex items-center gap-3"
                  >
                    <span className="h-9 w-9 rounded-full bg-[#FFE9EC]" />
                    <span className="flex-1">
                      <span className="block h-3 w-28 rounded bg-slate-200" />
                      <span className="mt-2 block h-2.5 w-20 rounded bg-slate-100" />
                    </span>
                    <span className="h-4 w-14 rounded bg-slate-200" />
                  </div>
                ))}
                <span className="sr-only">Loading contributions…</span>
              </div>
            ) : error ? (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-red-100 bg-rose-50 p-4 text-sm text-[#7A0A1E]"
              >
                {error}{" "}
                <button
                  onClick={() => void load()}
                  className="font-bold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A0A1E]"
                >
                  Retry
                </button>
              </div>
            ) : !data?.fundings.length ? (
              <p className="mt-5 rounded-2xl border border-dashed border-[#E9CDD1] bg-[#FFF8F8] px-4 py-5 text-sm text-[#76575C]">
                No confirmed contributions yet. The first gift starts the story.
              </p>
            ) : (
              <ul className="relative mt-5 space-y-1 pl-1">
                <motion.span
                  aria-hidden="true"
                  initial={reduceMotion ? { scaleY: 1 } : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.8,
                    ease: "easeOut",
                  }}
                  style={{ transformOrigin: "top" }}
                  className="absolute bottom-5 left-[19px] top-5 w-px bg-gradient-to-b from-[#E7000B] via-[#7A0A1E]/35 to-[#FFE9EC]"
                />
                {data.fundings.map((record, index) => (
                  <motion.li
                    key={record.id}
                    initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    whileHover={reduceMotion ? undefined : { x: 3 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.28,
                      delay: reduceMotion ? 0 : index * 0.07,
                    }}
                    className="group relative flex items-center justify-between gap-3 rounded-2xl px-1 py-3 transition-colors hover:bg-[#FFF8F8] sm:px-2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border-4 border-white bg-[#FFE9EC] text-xs font-extrabold text-[#7A0A1E] shadow-sm transition group-hover:scale-110 group-hover:bg-[#E7000B] group-hover:text-white">
                        {record.userName.trim().charAt(0).toUpperCase() || "R"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#3F0712]">
                          {record.userName}
                        </p>
                        <p className="text-xs text-[#76575C]">
                          {new Date(record.fundingDate).toLocaleDateString(
                            "en-GB",
                            { day: "numeric", month: "short", year: "numeric" },
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-extrabold tabular-nums text-[#E7000B]">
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
                  </motion.li>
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

function CountedMoney({ cents }: { cents: number }) {
  const reduceMotion = useReducedMotion();
  const value = useMotionValue(reduceMotion ? cents : 0);
  const spring = useSpring(value, { stiffness: 85, damping: 20, mass: 0.65 });
  const display = useTransform(spring, (latest) =>
    formatMoney(Math.round(latest), "usd"),
  );

  useEffect(() => {
    value.set(cents);
  }, [cents, value]);

  return <motion.span>{display}</motion.span>;
}
