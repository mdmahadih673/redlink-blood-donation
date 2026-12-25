"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Clock3,
  Droplet,
  Heart,
  Info,
  MapPin,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { PublicDonationRequestsResponse } from "@/types/donation-request";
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
const groups = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const groupLabel = (group: string) => group || "All";
const control =
  "h-11 rounded-xl border border-[#EAD8DB] bg-white px-3.5 text-sm text-[#3F0712] outline-none focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10";

function requestDueAt(request: { donationDate: string; donationTime: string }) {
  return new Date(
    `${request.donationDate}T${request.donationTime}:00`,
  ).getTime();
}

function formattedDueDate(request: {
  donationDate: string;
  donationTime: string;
}) {
  const dueAt = requestDueAt(request);
  if (!Number.isFinite(dueAt)) return "Date unavailable";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(dueAt)
    .replace(/\b(am|pm)\b/i, (period) => period.toUpperCase());
}

function remainingTime(dueAt: number, now: number) {
  const remaining = dueAt - now;
  if (!Number.isFinite(dueAt) || remaining <= 0) return "Expired";
  const minutes = Math.ceil(remaining / 60_000);
  if (minutes < 60) return `Due in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Due in ${hours}h ${minutes % 60}m`;
  const days = Math.floor(hours / 24);
  return `Due in ${days}d ${hours % 24}h`;
}

export default function PublicDonationRequests() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [bloodGroup, setBloodGroup] = useState(
    searchParams.get("bloodGroup") ?? "",
  );
  const [page, setPage] = useState(
    Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1,
  );
  const [sortOrder, setSortOrder] = useState<"soonest" | "latest">("soonest");
  const [pageDirection, setPageDirection] = useState(0);
  const [data, setData] = useState<PublicDonationRequestsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const requestedPage = Number(params.get("page"));
    // Keep controlled fields in sync with browser Back/Forward and shared URLs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearch(params.get("q") ?? "");
    setBloodGroup(params.get("bloodGroup") ?? "");
    setPage(
      Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    );
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        const params = new URLSearchParams(queryString);
        const query = search.trim();
        if (query) params.set("q", query);
        else params.delete("q");
        if (bloodGroup) params.set("bloodGroup", bloodGroup);
        else params.delete("bloodGroup");
        if (page > 1) params.set("page", String(page));
        else params.delete("page");
        const next = params.toString();
        const current = queryString;
        if (next !== current)
          router.replace(`${pathname}${next ? `?${next}` : ""}`, {
            scroll: false,
          });
      },
      search ? 300 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [bloodGroup, page, pathname, queryString, router, search]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        const query = new URLSearchParams({ page: String(page), limit: "5" });
        if (search.trim()) query.set("search", search.trim());
        if (bloodGroup) query.set("bloodGroup", bloodGroup);
        try {
          const response = await fetch(
            `${api}/api/v1/donation-requests/public?${query}`,
            {
              signal: controller.signal,
              cache: "no-store",
              credentials: "omit",
            },
          );
          const body = await response.json();
          if (!response.ok)
            throw new Error(
              body.message || "Could not load donation requests.",
            );
          setData(body as PublicDonationRequestsResponse);
        } catch (cause) {
          if (!controller.signal.aborted)
            setError(
              cause instanceof Error
                ? cause.message
                : "Could not load donation requests.",
            );
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      },
      search ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, bloodGroup, page, retry]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleRequests = useMemo(() => {
    const requests = (data?.requests ?? []).map((request) => ({
      request,
      dueAt: requestDueAt(request),
    }));
    return requests.sort((first, second) => {
      const firstExpired = !Number.isFinite(first.dueAt) || first.dueAt <= now;
      const secondExpired =
        !Number.isFinite(second.dueAt) || second.dueAt <= now;
      if (firstExpired !== secondExpired) return firstExpired ? 1 : -1;
      const dateOrder = first.dueAt - second.dueAt;
      return sortOrder === "soonest" ? dateOrder : -dateOrder;
    });
  }, [data?.requests, now, sortOrder]);

  const pages = Math.max(1, data?.pagination.totalPages ?? 0);
  const pageNumbers = Array.from({ length: Math.min(pages, 5) }, (_, index) => {
    const first = Math.max(1, Math.min(page - 2, pages - 4));
    return first + index;
  });

  return (
    <main className="min-h-screen bg-[#FFF9F9] px-4 pb-32 pt-7 text-[#2E1016] sm:px-6 sm:pt-9">
      <div className="mx-auto max-w-7xl">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="relative mb-6 overflow-hidden rounded-[2rem] bg-[#7A0A1E] px-5 py-7 text-white shadow-[0_24px_70px_-35px_rgba(122,10,30,.55)] sm:px-8 sm:py-8 lg:px-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <motion.span
              className="absolute -right-5 top-2 h-14 w-10 rounded-[70%_30%_65%_35%/70%_35%_65%_30%] bg-[#E7000B]/40"
              animate={
                reduceMotion ? undefined : { y: [0, 14, 0], rotate: [0, 12, 0] }
              }
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
              className="absolute right-[28%] top-14 h-8 w-6 rounded-[70%_30%_65%_35%/70%_35%_65%_30%] bg-[#FFE9EC]/15"
              animate={
                reduceMotion
                  ? undefined
                  : { y: [0, -12, 0], rotate: [0, -10, 0] }
              }
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5,
              }}
            />
            <span className="absolute -right-20 -top-28 h-72 w-72 rounded-full border border-white/10" />
            <span className="absolute -right-5 -top-16 h-48 w-48 rounded-full border border-white/10" />
          </div>
          <div className="relative grid gap-5 lg:grid-cols-[1fr_.72fr] lg:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#FFB9C2]">
                A moment to help. A lifeline renewed.
              </p>
              <motion.h1
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.5,
                  delay: reduceMotion ? 0 : 0.08,
                }}
                className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
              >
                Donation requests
              </motion.h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
                Browse pending requests and sign in to view details or confirm a
                donation.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm text-white/90 backdrop-blur-sm">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15">
                  <Heart size={13} fill="currentColor" />
                </span>
                <span aria-live="polite" className="font-bold tabular-nums">
                  {data ? (
                    <AnimatedCount
                      value={data.pagination.total}
                      reduceMotion={Boolean(reduceMotion)}
                    />
                  ) : (
                    <span className="inline-block h-4 w-8 animate-pulse rounded bg-white/20 align-middle motion-reduce:animate-none" />
                  )}
                </span>
                <span className="text-white/70">
                  requests matching your filters
                </span>
              </div>
            </div>
            <div
              className="flex h-12 w-full max-w-xl items-center lg:h-20 lg:justify-self-end"
              aria-label="Animated heartbeat line"
            >
              <svg
                viewBox="0 0 510 100"
                className="h-full w-full overflow-visible"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M2 51H128L154 50L177 31L200 75L226 12L251 88L278 43L300 51H508"
                  stroke="#FFE9EC"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={
                    reduceMotion
                      ? { pathLength: 1, opacity: 0.8 }
                      : { pathLength: 0, opacity: 0.25 }
                  }
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{
                    pathLength: {
                      duration: reduceMotion ? 0 : 1.5,
                      ease: "easeInOut",
                    },
                    opacity: { duration: 0.3 },
                  }}
                />
                <motion.circle
                  cx="300"
                  cy="51"
                  r="5"
                  fill="#E7000B"
                  animate={
                    reduceMotion
                      ? undefined
                      : { scale: [1, 1.5, 1], opacity: [1, 0.6, 1] }
                  }
                  transition={{ duration: 1.25, repeat: Infinity }}
                />
              </svg>
            </div>
          </div>
        </motion.header>

        <section
          aria-label="Filter donation requests"
          className="sticky top-2 z-40 mb-6 rounded-[1.5rem] border border-[#EAD8DB] bg-white/95 p-3 shadow-[0_12px_32px_-24px_rgba(122,10,30,.5)] backdrop-blur-xl sm:p-4"
        >
          <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_auto] lg:items-center">
            <label className="relative block">
              <Search
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C6970]"
              />
              <input
                aria-label="Search by patient name or location"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                  setPageDirection(0);
                }}
                placeholder="Search patient name or location"
                className={`${control} w-full pl-10 pr-11`}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                    setPageDirection(0);
                  }}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#8C6970] hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-[#68434A]">
              <span className="whitespace-nowrap">Sort by date</span>
              <select
                aria-label="Sort requests by needed date"
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(event.target.value as "soonest" | "latest")
                }
                className={`${control} min-w-40`}
              >
                <option value="soonest">Needed soonest</option>
                <option value="latest">Latest date first</option>
              </select>
              <ArrowDown
                size={15}
                aria-hidden="true"
                className={
                  sortOrder === "latest"
                    ? "rotate-180 transition-transform"
                    : "transition-transform"
                }
              />
            </label>
          </div>
          <div
            className="mt-3 flex items-center gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter by blood group"
          >
            <span className="mr-1 hidden shrink-0 text-xs font-extrabold uppercase tracking-wider text-[#815B62] sm:inline">
              Blood group
            </span>
            {groups.map((group) => {
              const selected = bloodGroup === group;
              return (
                <button
                  key={group || "all"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setBloodGroup(group);
                    setPage(1);
                    setPageDirection(0);
                  }}
                  className={`relative isolate shrink-0 rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2 ${selected ? "text-white" : "text-[#68434A] hover:bg-[#FFF2F4] hover:text-[#7A0A1E]"}`}
                >
                  {selected && (
                    <motion.span
                      layoutId="public-request-blood-filter"
                      className="absolute inset-0 -z-10 rounded-full bg-[#7A0A1E] shadow-md shadow-[#7A0A1E]/20"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                    />
                  )}
                  {groupLabel(group)}
                </button>
              );
            })}
          </div>
        </section>

        <div aria-live="polite" aria-busy={loading}>
          {loading ? (
            <div
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              role="status"
              aria-label="Loading donation requests"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="rounded-[1.65rem] border border-[#F0E1E3] bg-white p-5 shadow-sm motion-safe:animate-pulse"
                >
                  <div className="flex justify-between">
                    <span className="h-14 w-14 rounded-2xl bg-[#FFE9EC]" />
                    <span className="h-8 w-14 rounded-xl bg-slate-100" />
                  </div>
                  <span className="mt-5 block h-5 w-3/5 rounded bg-slate-200" />
                  <span className="mt-3 block h-3 w-4/5 rounded bg-slate-100" />
                  <span className="mt-2 block h-3 w-2/3 rounded bg-slate-100" />
                  <span className="mt-6 block h-11 rounded-xl bg-[#FFE9EC]" />
                </div>
              ))}
              <span className="sr-only">Loading requests…</span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-3xl border border-[#F3CDD2] bg-white p-6 text-[#7A0A1E] shadow-sm sm:p-8"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FFE9EC]">
                  <Info size={19} />
                </span>
                <div>
                  <h2 className="font-extrabold">Requests couldn’t load</h2>
                  <p className="mt-1 text-sm text-[#76575C]">{error}</p>
                  <button
                    type="button"
                    onClick={() => setRetry((value) => value + 1)}
                    className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#7A0A1E] px-4 text-sm font-bold text-white hover:bg-[#5D0717] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7A0A1E]/20"
                  >
                    <RefreshCw size={15} /> Retry
                  </button>
                </div>
              </div>
            </div>
          ) : !data?.requests.length ? (
            <div className="rounded-[1.75rem] border border-dashed border-[#E4C8CD] bg-white px-5 py-12 text-center shadow-sm sm:px-8">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FFE9EC] text-[#7A0A1E]">
                <Droplet size={26} />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#3F0712]">
                No requests found
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#76575C]">
                There are no pending requests matching these filters right now.
                Clear the filters to see all open requests.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setBloodGroup("");
                  setPage(1);
                  setPageDirection(0);
                }}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#7A0A1E] px-4 text-sm font-extrabold text-[#7A0A1E] transition hover:bg-[#FFE9EC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/15"
              >
                Clear filters <X size={15} />
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${page}-${bloodGroup}-${search}-${sortOrder}`}
                initial={
                  reduceMotion
                    ? { opacity: 1, x: 0 }
                    : { opacity: 0, x: pageDirection * 28 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: pageDirection * -20 }
                }
                transition={{ duration: reduceMotion ? 0 : 0.24 }}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {visibleRequests.map(({ request, dueAt }, index) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    dueAt={dueAt}
                    now={now}
                    index={index}
                    reduceMotion={Boolean(reduceMotion)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {!loading && !error && data && (
          <nav
            aria-label="Donation request pages"
            className="mt-7 flex flex-col gap-4 rounded-2xl border border-[#EAD8DB] bg-white p-4 pr-20 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:pr-4"
          >
            <p className="text-sm text-[#76575C]">
              <strong className="text-[#3F0712]">
                {data.pagination.total}
              </strong>{" "}
              matching requests <span className="mx-1 text-[#CDB7BB]">·</span>{" "}
              Page <strong className="text-[#3F0712]">{page}</strong> of {pages}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPageDirection(-1);
                  setPage((value) => Math.max(1, value - 1));
                }}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#EAD8DB] px-3 text-sm font-bold text-[#68434A] transition hover:border-[#E7000B] hover:bg-[#FFF5F6] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowRight size={15} className="rotate-180" /> Previous
              </button>
              {pageNumbers.map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-current={page === number ? "page" : undefined}
                  aria-label={`Page ${number}`}
                  onClick={() => {
                    setPageDirection(number > page ? 1 : -1);
                    setPage(number);
                  }}
                  className={`grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] ${page === number ? "bg-[#7A0A1E] text-white shadow-md shadow-[#7A0A1E]/20" : "text-[#68434A] hover:bg-[#FFE9EC] hover:text-[#7A0A1E]"}`}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => {
                  setPageDirection(1);
                  setPage((value) => Math.min(pages, value + 1));
                }}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#EAD8DB] px-3 text-sm font-bold text-[#68434A] transition hover:border-[#E7000B] hover:bg-[#FFF5F6] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next <ArrowRight size={15} />
              </button>
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}

function RequestCard({
  request,
  dueAt,
  now,
  index,
  reduceMotion,
}: {
  request: PublicDonationRequestsResponse["requests"][number];
  dueAt: number;
  now: number;
  index: number;
  reduceMotion: boolean;
}) {
  const expired = !Number.isFinite(dueAt) || dueAt <= now;
  const urgent = !expired && dueAt - now <= 48 * 60 * 60 * 1000;

  return (
    <motion.article
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: reduceMotion ? 0 : 0.3,
        delay: reduceMotion ? 0 : index * 0.045,
        layout: { duration: reduceMotion ? 0 : 0.24 },
      }}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -5,
              rotateX: 1.3,
              boxShadow: "0 22px 38px -26px rgba(122,10,30,.38)",
            }
      }
      className={`group relative flex min-h-[290px] flex-col overflow-hidden rounded-[1.65rem] border bg-white p-5 shadow-[0_8px_28px_-24px_rgba(64,14,24,.45)] ${expired ? "border-slate-200" : urgent ? "border-[#F4D0A5]" : "border-[#F0E1E3]"}`}
      style={{ transformPerspective: 900 }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#7A0A1E] via-[#E7000B] to-[#FFE9EC] opacity-70" />
      <div className="flex items-start justify-between gap-3">
        <BloodDropBadge
          group={request.bloodGroup}
          reduceMotion={reduceMotion}
        />
        {expired ? (
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-600">
            Expired
          </span>
        ) : urgent ? (
          <motion.span
            animate={reduceMotion ? undefined : { scale: [1, 1.045, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800"
          >
            <Clock3 size={13} /> Urgent · under 48h
          </motion.span>
        ) : (
          <span className="rounded-full border border-[#D9E9DF] bg-[#F0FAF3] px-3 py-1.5 text-xs font-bold text-[#2D6843]">
            Open
          </span>
        )}
      </div>
      <div className="mt-5">
        <h2 className="line-clamp-2 text-xl font-extrabold leading-tight tracking-tight text-[#3F0712]">
          {request.recipientName}
        </h2>
        <p className="mt-2 flex items-center gap-2 text-sm font-medium text-[#76575C]">
          <MapPin size={15} className="shrink-0 text-[#7A0A1E]" />
          <span className="truncate">
            {request.recipientUpazila}, {request.recipientDistrict}
          </span>
        </p>
      </div>
      <div className="mt-auto pt-5">
        <div
          className={`rounded-2xl border px-3.5 py-3 ${expired ? "border-slate-200 bg-slate-50" : urgent ? "border-amber-200 bg-amber-50/80" : "border-[#F0DDE0] bg-[#FFF8F8]"}`}
        >
          <p
            className={`text-[11px] font-extrabold uppercase tracking-[.14em] ${urgent && !expired ? "text-amber-800" : expired ? "text-slate-500" : "text-[#7A0A1E]/75"}`}
          >
            Needed by
          </p>
          <p
            className={`mt-1 flex items-center gap-2 text-sm font-extrabold tabular-nums ${urgent && !expired ? "text-amber-950" : expired ? "text-slate-600" : "text-[#3F0712]"}`}
          >
            <CalendarDays size={15} className="shrink-0" />
            {formattedDueDate(request)}
          </p>
          <p
            className={`mt-1.5 text-xs font-bold ${urgent && !expired ? "text-amber-800" : expired ? "text-slate-500" : "text-[#76575C]"}`}
          >
            {remainingTime(dueAt, now)}
          </p>
        </div>
        <motion.div
          initial="rest"
          whileHover={reduceMotion ? undefined : "hover"}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
        >
          <Link
            href={`/donation-requests/${request.id}`}
            className="mt-3 flex min-h-11 w-full items-center justify-between rounded-xl bg-[#E7000B] px-4 text-sm font-extrabold text-white shadow-md shadow-[#E7000B]/15 transition hover:bg-[#C9000A] hover:shadow-lg hover:shadow-[#E7000B]/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/25 focus-visible:ring-offset-2"
          >
            <span className="inline-flex items-center gap-2">
              <Info size={16} /> View details
            </span>
            <motion.span
              aria-hidden="true"
              className="inline-flex"
              variants={{ rest: { x: 0 }, hover: { x: 4 } }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
            >
              <ArrowRight size={17} />
            </motion.span>
          </Link>
        </motion.div>
      </div>
    </motion.article>
  );
}

function BloodDropBadge({
  group,
  reduceMotion,
}: {
  group: string;
  reduceMotion: boolean;
}) {
  const dropPath = "M32 3C27 14 10 28 10 43a22 22 0 0 0 44 0C54 28 37 14 32 3Z";
  return (
    <motion.div
      initial="rest"
      whileHover={reduceMotion ? undefined : "hover"}
      className="relative grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[1.25rem] border border-[#F3D7DB] bg-[#FFF4F5] shadow-inner shadow-[#7A0A1E]/5"
    >
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-1 h-[60px] w-[60px]"
        aria-hidden="true"
      >
        <path d={dropPath} fill="#FFE9EC" stroke="#7A0A1E" strokeWidth="2.4" />
        <motion.path
          d={dropPath}
          fill="#E7000B"
          variants={{
            rest: { scaleY: 0.18, opacity: 0.3 },
            hover: { scaleY: 1, opacity: 1 },
          }}
          transition={{ type: "spring", stiffness: 150, damping: 18 }}
          style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}
        />
      </svg>
      <motion.span
        variants={{ rest: { color: "#7A0A1E" }, hover: { color: "#FFFFFF" } }}
        className="relative z-10 mt-1 text-[13px] font-black tracking-tight drop-shadow-[0_1px_2px_rgba(122,10,30,.25)]"
      >
        {group}
      </motion.span>
    </motion.div>
  );
}

function AnimatedCount({
  value,
  reduceMotion,
}: {
  value: number;
  reduceMotion: boolean;
}) {
  const count = useMotionValue(reduceMotion ? value : 0);
  const spring = useSpring(count, { stiffness: 90, damping: 22 });
  const display = useTransform(spring, (latest) =>
    Math.round(latest).toLocaleString(),
  );
  useEffect(() => {
    count.set(value);
  }, [count, value]);
  return <motion.span>{display}</motion.span>;
}
