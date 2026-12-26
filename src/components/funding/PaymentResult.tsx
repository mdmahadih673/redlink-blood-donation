"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  CircleAlert,
  Heart,
  X,
} from "lucide-react";
import { formatMoney } from "@/lib/money";
import type { PaymentStatus } from "@/types/payment";
import { getFundingCheckoutStatus } from "@/lib/fetching/funding/funding";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

type PaymentDetails = {
  status: PaymentStatus;
  amount: number;
  currency: string;
  reference: string | null;
  paymentDate: string;
};


export default function PaymentResult({ sessionId }: { sessionId?: string }) {
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [thanksDismissed, setThanksDismissed] = useState(false);
  const dismissButtonRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function verify() {
      setLoading(true);
      setError(null);
      try {
        const response = await getFundingCheckoutStatus(sessionId!, {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          });
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.message || "Unable to verify payment.");
        if (
          ![
            "pending",
            "processing",
            "succeeded",
            "failed",
            "canceled",
            "refunded",
          ].includes(body.status) ||
          typeof body.amount !== "number" ||
          typeof body.currency !== "string" ||
          !body.paymentDate
        ) {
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
          setError(
            err instanceof Error ? err.message : "Unable to verify payment.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    if (sessionId) void verify();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, attempt]);

  const displayedError =
    error || (!sessionId ? "Missing checkout session ID." : null);
  const displayedLoading = loading && Boolean(sessionId);
  const succeeded = payment?.status === "succeeded";
  const pending =
    payment?.status === "pending" || payment?.status === "processing";
  const Icon = succeeded ? CheckCircle2 : pending ? Clock3 : CircleAlert;
  useEffect(() => {
    if (!succeeded || thanksDismissed) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setThanksDismissed(true);
    };
    window.addEventListener("keydown", dismissOnEscape);
    return () => window.removeEventListener("keydown", dismissOnEscape);
  }, [succeeded, thanksDismissed]);
  useEffect(() => {
    if (succeeded && !thanksDismissed) dismissButtonRef.current?.focus();
  }, [succeeded, thanksDismissed]);
  const hearts = Array.from({ length: 16 }, (_, index) => ({
    id: index,
    x: `${(index * 37) % 100}%`,
    delay: (index % 6) * 0.09,
    drift: ((index * 29) % 120) - 60,
    size: 14 + (index % 3) * 5,
  }));

  return (
    <main className="relative mx-auto max-w-xl px-4 py-10 sm:py-16">
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.35 }}
        className="rounded-3xl border border-[#F0DADD] bg-white p-6 text-slate-900 shadow-[0_24px_70px_-42px_rgba(122,10,30,.38)] sm:p-8"
        aria-live="polite"
      >
        {displayedLoading && !payment ? (
          <SkeletonRegion label="Verifying payment" className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 max-w-full" /><div className="mt-6 space-y-4 rounded-xl bg-slate-50 p-4">{[0, 1, 2, 3].map((row) => <div key={row} className="flex justify-between gap-4"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-32" /></div>)}</div></SkeletonRegion>
        ) : (
          <>
            <Icon
              size={40}
              className={
                succeeded
                  ? "text-emerald-600"
                  : pending
                    ? "text-amber-600"
                    : "text-red-600"
              }
            />
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              {displayedError
                ? "Payment unavailable"
                : succeeded
                  ? "Payment successful"
                  : pending
                    ? "Payment pending"
                    : payment?.status === "refunded"
                      ? "Payment refunded"
                      : "Payment not completed"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {displayedError ||
                (succeeded
                  ? "Thank you for supporting RedLink."
                  : pending
                    ? "Stripe is still confirming your payment. This page will check again shortly."
                    : "Your payment has not been confirmed.")}
            </p>
            {payment && (
              <dl className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
                {[
                  ["Status", payment.status],
                  [
                    "Amount",
                    `${formatMoney(payment.amount, payment.currency)} ${payment.currency.toUpperCase()}`,
                  ],
                  [
                    "Payment reference",
                    payment.reference || "Not yet available",
                  ],
                  [
                    "Payment date",
                    new Date(payment.paymentDate).toLocaleDateString("en-GB"),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <dt className="text-slate-600">{label}</dt>
                    <dd className="break-all font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {(pending || displayedError) && sessionId && (
              <button
                onClick={() => setAttempt((value) => value + 1)}
                className="mt-4 text-sm font-semibold text-red-700 underline"
              >
                Check again
              </button>
            )}
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/funding"
            className="rounded-xl bg-[#E7000B] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#C9000A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/25"
          >
            Back to Funding
          </Link>
          <Link
            href="/funding?view=mine"
            className="rounded-xl border border-[#E5D7D9] px-4 py-2.5 text-sm font-bold text-[#7A0A1E] transition hover:bg-[#FFF5F6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/20"
          >
            View My Donations
          </Link>
        </div>
      </motion.section>
      <AnimatePresence>
        {succeeded && !thanksDismissed && (
          <motion.div
            className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-[#24060D]/55 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              aria-hidden="true"
            >
              {hearts.map((heart) => (
                <motion.span
                  key={heart.id}
                  className="absolute bottom-[18%] text-[#E7000B] drop-shadow-[0_4px_8px_rgba(122,10,30,.25)]"
                  style={{ left: heart.x }}
                  initial={{
                    opacity: 0,
                    y: 50,
                    x: 0,
                    scale: 0.45,
                    rotate: -20,
                  }}
                  animate={
                    reduceMotion
                      ? { opacity: 0.75 }
                      : {
                          opacity: [0, 1, 0],
                          y: [50, -270 - (heart.id % 4) * 30],
                          x: [0, heart.drift],
                          scale: [0.45, 1, 0.8],
                          rotate: [-20, 20, -12],
                        }
                  }
                  transition={{
                    duration: reduceMotion ? 0 : 2.1,
                    delay: heart.delay,
                    ease: "easeOut",
                  }}
                >
                  <Heart size={heart.size} fill="currentColor" />
                </motion.span>
              ))}
            </div>
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="funding-thanks-title"
              initial={
                reduceMotion ? false : { opacity: 0, y: 18, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : 0.12,
              }}
              onKeyDown={(event) => {
                if (event.key !== "Tab") return;
                const controls =
                  event.currentTarget.querySelectorAll<HTMLElement>(
                    "button:not([disabled]), a[href]",
                  );
                const first = controls.item(0);
                const last = controls.item(controls.length - 1);
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }}
              className="relative z-10 w-full max-w-md rounded-[2rem] border border-[#FFD4DA] bg-white p-7 text-center shadow-2xl shadow-[#24060D]/30 sm:p-9"
            >
              <button
                ref={dismissButtonRef}
                type="button"
                onClick={() => setThanksDismissed(true)}
                aria-label="Close thank you message"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
              >
                <X size={18} />
              </button>
              <motion.span
                className="mx-auto grid h-16 w-16 place-items-center rounded-[1.35rem] bg-[#FFE9EC] text-[#E7000B]"
                animate={
                  reduceMotion
                    ? undefined
                    : { scale: [1, 1.1, 1], rotate: [0, -5, 0] }
                }
                transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
              >
                <Heart size={30} fill="currentColor" />
              </motion.span>
              <p className="mt-5 text-xs font-extrabold uppercase tracking-[.2em] text-[#7A0A1E]">
                A little kindness goes far
              </p>
              <h2
                id="funding-thanks-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-[#7A0A1E]"
              >
                Thank you for keeping the lifeline flowing.
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Your confirmed gift of{" "}
                <strong className="text-[#7A0A1E]">
                  {formatMoney(payment.amount, payment.currency)}
                </strong>{" "}
                helps RedLink support the community.
              </p>
              <button
                type="button"
                onClick={() => setThanksDismissed(true)}
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E7000B] px-5 text-sm font-extrabold text-white transition hover:bg-[#C9000A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/25"
              >
                Continue <Heart size={16} fill="currentColor" />
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
