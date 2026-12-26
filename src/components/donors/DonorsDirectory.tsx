"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Droplet,
  Info,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Search,
  X,
} from "lucide-react";
import {
  BLOOD_GROUPS,
  type PublicDonor,
  type PublicDonorsResponse,
} from "@/types/donor";
import { DISTRICTS, DISTRICT_UPAZILAS } from "@/lib/locations";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api-config";
import { createDonorSearchUrl } from "@/lib/donor-search-request.mjs";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

const api = API_BASE_URL;
const bloodGroupFilters = ["", ...BLOOD_GROUPS] as const;
const control =
  "h-11 w-full rounded-xl border border-[#EAD8DB] bg-white px-3 text-sm text-[#3F0712] outline-none transition focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

export default function DonorsDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sharedDonorId = searchParams.get("donorId");
  const { data: session } = authClient.useSession();
  const initialQuery = searchParams.get("q") ?? "";
  const initialDistrict = searchParams.get("district") ?? "";
  const [search, setSearch] = useState(initialQuery);
  const lastSyncedQuery = useRef(initialQuery);
  const initialBloodGroup = searchParams.get("bloodGroup") ?? "";
  const initialUpazila = searchParams.get("upazila") ?? "";
  const initialAvailability = searchParams.get("donationAvailability") ?? "";
  const initialPage = Number(searchParams.get("page"));
  const [bloodGroup, setBloodGroup] = useState(
    BLOOD_GROUPS.includes(initialBloodGroup as (typeof BLOOD_GROUPS)[number])
      ? initialBloodGroup
      : "",
  );
  const [district, setDistrict] = useState(
    DISTRICTS.includes(initialDistrict) ? initialDistrict : "",
  );
  const [upazila, setUpazila] = useState(
    (DISTRICT_UPAZILAS[initialDistrict] ?? []).includes(initialUpazila)
      ? initialUpazila
      : "",
  );
  const [availability, setAvailability] = useState(
    initialAvailability === "true" || initialAvailability === "false"
      ? initialAvailability
      : "",
  );
  const [page, setPage] = useState(
    Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1,
  );
  const [data, setData] = useState<PublicDonorsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [selectedDonor, setSelectedDonor] = useState<PublicDonor | null>(null);
  const donorDialogCloseRef = useRef<HTMLButtonElement>(null);
  const [profileLookupStatus, setProfileLookupStatus] = useState<
    "idle" | "loading" | "unavailable"
  >("idle");
  const [contacting, setContacting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const queryFromUrl = searchParams.get("q") ?? "";
  const searchParamsString = searchParams.toString();

  useEffect(() => {
    if (!sharedDonorId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedDonor(null);
      setProfileLookupStatus("idle");
      return;
    }
    if (selectedDonor?.id === sharedDonorId) return;

    const controller = new AbortController();
    setSelectedDonor(null);
    setProfileLookupStatus("loading");
    void (async () => {
      try {
        const response = await fetch(
          `${api}/api/v1/users/search/${encodeURIComponent(sharedDonorId)}`,
          {
            credentials: "omit",
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Donor profile not available");
        const donor = (await response.json()) as PublicDonor;
        if (!controller.signal.aborted) {
          setSelectedDonor(donor);
          setProfileLookupStatus("idle");
        }
      } catch {
        if (!controller.signal.aborted) setProfileLookupStatus("unavailable");
      }
    })();

    return () => controller.abort();
  }, [sharedDonorId, selectedDonor?.id]);

  useEffect(() => {
    const params = new URLSearchParams(searchParamsString);
    const nextBloodGroup = params.get("bloodGroup") ?? "";
    const nextDistrictValue = params.get("district") ?? "";
    const nextDistrict = DISTRICTS.includes(nextDistrictValue)
      ? nextDistrictValue
      : "";
    const nextUpazilaValue = params.get("upazila") ?? "";
    const nextUpazila = (DISTRICT_UPAZILAS[nextDistrict] ?? []).includes(
      nextUpazilaValue,
    )
      ? nextUpazilaValue
      : "";
    const nextAvailabilityValue = params.get("donationAvailability") ?? "";
    const nextPage = Number(params.get("page"));
    const safePage = Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1;
    // URL changes include browser Back/Forward navigation, so restore the controlled filter state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBloodGroup(
      BLOOD_GROUPS.includes(nextBloodGroup as (typeof BLOOD_GROUPS)[number])
        ? nextBloodGroup
        : "",
    );
    setDistrict(nextDistrict);
    setUpazila(nextUpazila);
    setAvailability(
      nextAvailabilityValue === "true" || nextAvailabilityValue === "false"
        ? nextAvailabilityValue
        : "",
    );
    setPage(safePage);
    if (queryFromUrl !== lastSyncedQuery.current) {
      lastSyncedQuery.current = queryFromUrl;
      setSearch(queryFromUrl);
    }
  }, [queryFromUrl, searchParamsString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParamsString);
      const query = search.trim();
      if (query) params.set("q", query);
      else params.delete("q");
      if (bloodGroup) params.set("bloodGroup", bloodGroup);
      else params.delete("bloodGroup");
      if (district) params.set("district", district);
      else params.delete("district");
      if (district && upazila) params.set("upazila", upazila);
      else params.delete("upazila");
      if (availability) params.set("donationAvailability", availability);
      else params.delete("donationAvailability");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");

      const nextQuery = params.toString();
      if (nextQuery !== searchParamsString) {
        router.replace(`${pathname}${nextQuery ? `?${nextQuery}` : ""}`, {
          scroll: false,
        });
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    availability,
    bloodGroup,
    district,
    page,
    pathname,
    router,
    search,
    searchParamsString,
    upazila,
  ]);

  async function contactDonor() {
    if (!selectedDonor || contacting) return;
    setContacting(true);
    setContactError(null);
    try {
      const response = await apiFetch(`${api}/api/v1/messages/conversations`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: selectedDonor.id }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          response.status === 401
            ? "Sign in to message this donor."
            : body.message || "Unable to open conversation.",
        );
      const inboxPath =
        session?.user.role === "donor" ? "/dashboard/messages" : "/messages";
      router.push(
        `${inboxPath}?conversation=${encodeURIComponent(body.id as string)}`,
      );
    } catch (cause) {
      setContactError(
        cause instanceof Error ? cause.message : "Unable to open conversation.",
      );
    } finally {
      setContacting(false);
    }
  }

  useEffect(() => {
    if (!hasSearched) return;

    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        const requestUrl = createDonorSearchUrl(api, {
          submitted: hasSearched,
          page,
          search,
          bloodGroup,
          district,
          upazila,
          availability,
        });
        if (!requestUrl) return;
        try {
          const response = await fetch(requestUrl, {
            credentials: "omit",
            cache: "no-store",
            signal: controller.signal,
          });
          const body = await response.json();
          if (!response.ok)
            throw new Error(body.message || "Unable to load donors.");
          if (!controller.signal.aborted) setData(body as PublicDonorsResponse);
        } catch (cause) {
          if (!controller.signal.aborted) {
            setError(
              cause instanceof Error ? cause.message : "Unable to load donors.",
            );
          }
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
  }, [
    search,
    bloodGroup,
    district,
    upazila,
    availability,
    page,
    retry,
    hasSearched,
  ]);

  const totalPages = Math.max(1, data?.pagination.totalPages ?? 0);
  const districtUpazilas = district ? (DISTRICT_UPAZILAS[district] ?? []) : [];
  const hasFilters = Boolean(
    search || bloodGroup || district || upazila || availability,
  );
  const visibleDonors = useMemo(
    () =>
      [...(data?.donors ?? [])].sort(
        (first, second) =>
          Number(second.donationAvailability) -
          Number(first.donationAvailability),
      ),
    [data?.donors],
  );
  const clearFilters = () => {
    setSearch("");
    setBloodGroup("");
    setDistrict("");
    setUpazila("");
    setAvailability("");
    setPage(1);
  };
  const openDonorDetails = (donor: PublicDonor) => {
    setContactError(null);
    setProfileLookupStatus("idle");
    setSelectedDonor(donor);
    const params = new URLSearchParams(searchParamsString);
    params.set("donorId", donor.id);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };
  const closeDonorDetails = useCallback(() => {
    setSelectedDonor(null);
    setContactError(null);
    if (!sharedDonorId) return;
    const params = new URLSearchParams(searchParamsString);
    params.delete("donorId");
    router.replace(`${pathname}${params.size ? `?${params.toString()}` : ""}`, {
      scroll: false,
    });
  }, [pathname, router, searchParamsString, sharedDonorId]);
  useEffect(() => {
    if (!selectedDonor) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDonorDetails();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeDonorDetails, selectedDonor]);
  useEffect(() => {
    if (selectedDonor) donorDialogCloseRef.current?.focus();
  }, [selectedDonor]);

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
          className="relative mb-6 overflow-hidden rounded-[2rem] bg-[#7A0A1E] px-5 py-7 text-white shadow-[0_24px_70px_-35px_rgba(122,10,30,.55)] sm:px-8 sm:py-8 lg:grid lg:grid-cols-[1fr_.78fr] lg:items-center lg:px-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <motion.span
              className="absolute -right-5 top-3 h-14 w-10 rounded-[70%_30%_65%_35%/70%_35%_65%_30%] bg-[#E7000B]/35"
              animate={
                reduceMotion ? undefined : { y: [0, 12, 0], rotate: [0, 9, 0] }
              }
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
            <span className="absolute -right-2 -top-12 h-40 w-40 rounded-full border border-white/10" />
          </div>
          <div className="relative">
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-[#FFB9C2]">
              Find your match. Keep a lifeline close.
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
              Find blood donors
            </motion.h1>
            <p className="mt-3 text-sm leading-6 text-white/80 sm:text-base">
              Browse active donors and their donation availability.
            </p>
          </div>
          <ConnectedDonorIllustration reduceMotion={Boolean(reduceMotion)} />
        </motion.header>

        {(profileLookupStatus === "loading" ||
          profileLookupStatus === "unavailable") && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-[#EAD8DB] bg-white px-4 py-3 text-sm text-[#68434A]"
          >
            {profileLookupStatus === "loading"
              ? "Loading donor profile…"
              : "Donor profile: Not available."}
          </p>
        )}

        <section
          aria-label="Search donor directory"
          className="sticky top-2 z-40 mb-5 rounded-[1.6rem] border border-[#EAD8DB] bg-white/95 p-3 shadow-[0_14px_34px_-24px_rgba(122,10,30,.45)] backdrop-blur-xl sm:p-4"
        >
          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-[minmax(180px,1.25fr)_minmax(140px,1fr)_minmax(130px,.9fr)_minmax(135px,.95fr)_auto]">
            <label className="relative z-0 block transition-[transform,filter] duration-200 focus-within:z-10 focus-within:scale-[1.015] focus-within:drop-shadow-[0_5px_12px_rgba(122,10,30,0.12)] motion-reduce:transition-none md:col-span-2 xl:col-span-1">
              <span className="sr-only">Search donor name</span>
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C6970]"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setHasSearched(true);
                    setPage(1);
                  }
                }}
                placeholder="Search donor name"
                className={`${control} pl-10 pr-10`}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear donor name search"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#8C6970] hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            <label>
              <span className="sr-only">District</span>
              <select
                aria-label="Filter by district"
                className={control}
                value={district}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  setUpazila("");
                  setPage(1);
                }}
              >
                <option value="">All districts</option>
                {DISTRICTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Upazila</span>
              <select
                aria-label="Filter by upazila"
                className={control}
                value={upazila}
                disabled={!district}
                onChange={(event) => {
                  setUpazila(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All upazilas</option>
                {districtUpazilas.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Availability</span>
              <select
                aria-label="Filter by availability"
                className={control}
                value={availability}
                onChange={(event) => {
                  setAvailability(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any availability</option>
                <option value="true">Available</option>
                <option value="false">Unavailable</option>
              </select>
            </label>
            <div className="flex items-center gap-2 md:col-span-2 xl:col-span-1">
              <button
                type="button"
                onClick={() => {
                  setHasSearched(true);
                  setPage(1);
                }}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E7000B] px-4 text-sm font-extrabold text-white shadow-md shadow-[#E7000B]/15 transition hover:bg-[#C9000A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/25"
              >
                <Search size={16} /> Search
              </button>
              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasFilters}
                className="h-11 shrink-0 rounded-xl px-2.5 text-xs font-bold text-[#68434A] underline decoration-[#CDB7BB] underline-offset-4 transition hover:bg-[#FFF4F5] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear filters
              </button>
            </div>
          </div>
          <div
            className="mt-3 flex items-center gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter by blood group"
          >
            <span className="mr-1 hidden shrink-0 text-[11px] font-extrabold uppercase tracking-[.16em] text-[#815B62] sm:inline">
              Blood group
            </span>
            {bloodGroupFilters.map((group) => {
              const selected = bloodGroup === group;
              return (
                <button
                  key={group || "all"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setBloodGroup(group);
                    setPage(1);
                  }}
                  className={`relative isolate shrink-0 rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2 ${selected ? "text-white" : "text-[#68434A] hover:bg-[#FFF1F3] hover:text-[#7A0A1E]"}`}
                >
                  <motion.span
                    className="relative z-10 block"
                    whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                  >
                    {group || "All"}
                  </motion.span>
                  {selected && (
                    <motion.span
                      layoutId="donor-blood-group-highlight"
                      className="absolute inset-0 -z-10 rounded-full bg-[#7A0A1E] shadow-md shadow-[#7A0A1E]/20"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {(hasSearched || hasFilters) && (
          <section
            aria-label="Active donor filters and result count"
            className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#EAD8DB] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-[#815B62]">
                Filters
              </span>
              {!hasFilters && (
                <span className="text-xs font-semibold text-[#8C6970]">
                  No filters selected
                </span>
              )}
              {search && (
                <FilterTag
                  label={`Name: ${search}`}
                  onRemove={() => {
                    setSearch("");
                    setPage(1);
                  }}
                />
              )}
              {bloodGroup && (
                <FilterTag
                  label={bloodGroup}
                  onRemove={() => {
                    setBloodGroup("");
                    setPage(1);
                  }}
                />
              )}
              {district && (
                <FilterTag
                  label={district}
                  onRemove={() => {
                    setDistrict("");
                    setUpazila("");
                    setPage(1);
                  }}
                />
              )}
              {upazila && (
                <FilterTag
                  label={upazila}
                  onRemove={() => {
                    setUpazila("");
                    setPage(1);
                  }}
                />
              )}
              {availability && (
                <FilterTag
                  label={availability === "true" ? "Available" : "Unavailable"}
                  onRemove={() => {
                    setAvailability("");
                    setPage(1);
                  }}
                />
              )}
            </div>
            <p
              aria-live="polite"
              className="shrink-0 text-sm font-semibold text-[#68434A]"
            >
              {loading ? (
                "Searching donors…"
              ) : hasSearched && !error && data ? (
                <>
                  <strong className="text-[#7A0A1E]">
                    <AnimatedCount
                      value={data.pagination.total}
                      reduceMotion={Boolean(reduceMotion)}
                    />
                  </strong>{" "}
                  {data.pagination.total === 1 ? "donor found" : "donors found"}
                </>
              ) : (
                "Search to see matching donors"
              )}
            </p>
          </section>
        )}

        {loading ? (
          <div
            aria-busy="true"
            role="status"
            aria-label="Searching donors"
            className="mt-5"
          >
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#EAD8DB] bg-white px-4 py-3 text-sm font-semibold text-[#68434A]">
              <RadarDrop reduceMotion={Boolean(reduceMotion)} />
              <span>Searching donors near you…</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="rounded-[1.6rem] border border-[#F0E1E3] bg-white p-5 shadow-sm motion-safe:animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-14 w-14 rounded-2xl bg-[#FFE9EC]" />
                    <span className="flex-1">
                      <span className="block h-4 w-3/5 rounded bg-slate-200" />
                      <span className="mt-2 block h-3 w-4/5 rounded bg-slate-100" />
                    </span>
                    <span className="h-14 w-14 rounded-2xl bg-[#FFE9EC]" />
                  </div>
                  <span className="mt-6 block h-9 w-32 rounded-full bg-slate-100" />
                  <span className="mt-5 block h-11 rounded-xl bg-[#FFE9EC]" />
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-5 rounded-3xl border border-[#F0C9CF] bg-white p-6 text-[#7A0A1E] shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FFE9EC]">
                <Info size={18} />
              </span>
              <div>
                <h2 className="font-extrabold">Donors couldn’t load</h2>
                <p className="mt-1 text-sm text-[#76575C]">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
                  className="mt-3 rounded-lg font-bold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : !hasSearched ? (
          <div className="mt-5 grid min-h-64 place-items-center rounded-[1.8rem] border border-dashed border-[#E4C8CD] bg-white px-5 py-10 text-center shadow-sm">
            <div>
              <RadarDrop reduceMotion={Boolean(reduceMotion)} idle />
              <h2 className="mt-4 text-lg font-extrabold text-[#3F0712]">
                Your donor search starts here
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#76575C]">
                Choose a blood group or location, then search to see matching
                active donors. No results are loaded until you search.
              </p>
            </div>
          </div>
        ) : !data?.donors.length ? (
          <div className="mt-5 grid min-h-64 place-items-center rounded-[1.8rem] border border-dashed border-[#E4C8CD] bg-white px-5 py-10 text-center shadow-sm">
            <div>
              <motion.span
                className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-[#FFE9EC] text-[#E7000B]"
                animate={
                  reduceMotion
                    ? undefined
                    : { y: [0, -7, 0], rotate: [0, 3, 0] }
                }
                transition={{
                  duration: 2.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Droplet size={29} fill="currentColor" />
              </motion.span>
              <h2 className="mt-4 text-lg font-extrabold text-[#3F0712]">
                No donors found
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#76575C]">
                Try another blood group or location, or clear your filters to
                broaden the search.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-[#7A0A1E] px-4 text-sm font-extrabold text-[#7A0A1E] transition hover:bg-[#FFE9EC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/15"
              >
                Clear filters <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${page}-${bloodGroup}-${district}-${upazila}-${availability}-${search}`}
                initial={
                  reduceMotion ? { opacity: 1, x: 0 } : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduceMotion ? 0 : 0.2 }}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {visibleDonors.map((donor, index) => (
                  <DonorCard
                    key={donor.id}
                    donor={donor}
                    index={index}
                    reduceMotion={Boolean(reduceMotion)}
                    onDetails={() => openDonorDetails(donor)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAD8DB] bg-white p-4 pr-20 text-sm text-[#68434A] sm:pr-4">
              <span>
                <strong className="text-[#7A0A1E]">
                  {data.pagination.total}
                </strong>{" "}
                donors · Page {data.pagination.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  className={`${control} w-auto px-4 disabled:opacity-40`}
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                >
                  Previous
                </button>
                <button
                  className={`${control} w-auto px-4 disabled:opacity-40`}
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {selectedDonor && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#24060D]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeDonorDetails();
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="donor-details-title"
              initial={
                reduceMotion ? false : { opacity: 0, y: 20, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: reduceMotion ? 0 : 0.22 }}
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
              className="w-full max-w-lg rounded-t-[2rem] border border-[#F1D9DD] bg-white p-5 shadow-2xl shadow-[#24060D]/30 sm:rounded-[2rem] sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  {selectedDonor.image ? (
                    <DonorAvatar
                      name={selectedDonor.name}
                      image={selectedDonor.image}
                      large
                    />
                  ) : (
                    <DonorAvatar name={selectedDonor.name} large />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-[#7A0A1E]">
                      Public donor profile
                    </p>
                    <h2
                      id="donor-details-title"
                      className="mt-1 truncate text-xl font-extrabold text-[#3F0712]"
                    >
                      {selectedDonor.name}
                    </h2>
                  </div>
                </div>
                <button
                  ref={donorDialogCloseRef}
                  type="button"
                  aria-label="Close donor details"
                  onClick={closeDonorDetails}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#68434A] transition hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
                >
                  <X size={17} />
                </button>
              </div>
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#FFF8F8] p-3.5">
                  <dt className="text-xs font-semibold text-[#76575C]">
                    Blood group
                  </dt>
                  <dd className="mt-1 font-extrabold text-[#7A0A1E]">
                    {selectedDonor.bloodGroup ?? "Not provided"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FFF8F8] p-3.5">
                  <dt className="text-xs font-semibold text-[#76575C]">
                    Location
                  </dt>
                  <dd className="mt-1 font-bold text-[#3F0712]">
                    {[selectedDonor.upazila, selectedDonor.district]
                      .filter(Boolean)
                      .join(", ") || "Not provided"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FFF8F8] p-3.5">
                  <dt className="text-xs font-semibold text-[#76575C]">
                    Donation availability
                  </dt>
                  <dd
                    className={`mt-1 font-bold ${selectedDonor.donationAvailability ? "text-[#059669]" : "text-slate-600"}`}
                  >
                    {selectedDonor.donationAvailability
                      ? "Available to donate"
                      : "Currently unavailable"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#FFF8F8] p-3.5">
                  <dt className="text-xs font-semibold text-[#76575C]">
                    Last donation date
                  </dt>
                  <dd className="mt-1 font-bold text-[#3F0712]">
                    Not shared publicly
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-[#76575C]">
                This profile shows information available for public viewing.
                Private contact and medical information is not displayed.
              </p>
              {contactError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-[#F0C9CF] bg-[#FFF1F3] px-3 py-2 text-sm text-[#7A0A1E]"
                >
                  {contactError}
                </p>
              )}
              <button
                type="button"
                disabled={contacting}
                onClick={contactDonor}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E7000B] px-4 text-sm font-extrabold text-white transition hover:bg-[#C9000A] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/25 focus-visible:ring-offset-2"
              >
                {contacting ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="h-4 w-4 motion-safe:animate-spin"
                  />
                ) : (
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                )}
                {contacting ? "Opening conversation…" : "Contact donor"}
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function DonorCard({
  donor,
  index,
  reduceMotion,
  onDetails,
}: {
  donor: PublicDonor;
  index: number;
  reduceMotion: boolean;
  onDetails: () => void;
}) {
  return (
    <motion.article
      layout
      initial={reduceMotion ? false : "hidden"}
      animate="visible"
      whileHover={reduceMotion ? undefined : "hover"}
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.985 },
        visible: { opacity: 1, y: 0, scale: 1 },
        hover: {
          y: -5,
          rotateX: 1,
          boxShadow: "0 23px 40px -27px rgba(122,10,30,.4)",
        },
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.32,
        delay: reduceMotion ? 0 : index * 0.045,
        layout: { duration: reduceMotion ? 0 : 0.22 },
      }}
      style={{ transformPerspective: 900 }}
      className={`group relative flex min-h-[260px] flex-col overflow-hidden rounded-[1.65rem] border p-5 shadow-[0_8px_28px_-24px_rgba(64,14,24,.45)] ${donor.donationAvailability ? "border-[#EEDDE0] bg-white" : "border-slate-200 bg-slate-50/80"}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#7A0A1E] via-[#E7000B] to-[#FFE9EC] opacity-70"
      />
      <div className="flex items-center gap-3">
        <DonorAvatar name={donor.name} image={donor.image} />
        <div className="min-w-0 flex-1">
          <h2
            className={`truncate text-base font-extrabold ${donor.donationAvailability ? "text-[#3F0712]" : "text-slate-700"}`}
          >
            {donor.name}
          </h2>
          <p
            className={`mt-1 flex items-center gap-1.5 text-sm ${donor.donationAvailability ? "text-[#76575C]" : "text-slate-500"}`}
          >
            <MapPin size={14} className="shrink-0 text-[#7A0A1E]" />
            <span className="truncate">
              {[donor.upazila, donor.district].filter(Boolean).join(", ") ||
                "Location not provided"}
            </span>
          </p>
        </div>
        <DonorBloodBadge
          group={donor.bloodGroup ?? "—"}
          reduceMotion={reduceMotion}
        />
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <span
          className={`inline-flex min-h-8 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold ${donor.donationAvailability ? "bg-emerald-50 text-[#059669]" : "bg-slate-200/70 text-slate-600"}`}
        >
          {donor.donationAvailability ? (
            <motion.span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#059669]"
              animate={
                reduceMotion
                  ? undefined
                  : { scale: [1, 1.22, 1], opacity: [1, 0.7, 1] }
              }
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ) : (
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-slate-400"
            />
          )}
          {donor.donationAvailability ? "Available" : "Unavailable"}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8C6970]">
          Blood donor
        </span>
      </div>
      <motion.button
        type="button"
        aria-label={`View public details for ${donor.name}`}
        onClick={onDetails}
        whileHover={reduceMotion ? undefined : "hover"}
        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
        className="mt-4 flex h-11 w-full items-center justify-between rounded-xl border border-[#E9D4D8] bg-white px-4 text-sm font-extrabold text-[#7A0A1E] transition hover:border-[#E7000B] hover:bg-[#FFF4F5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E7000B]/15"
      >
        <span className="inline-flex items-center gap-2">
          <Info size={16} /> Donor details
        </span>
        <motion.span
          aria-hidden="true"
          variants={{ hover: { x: 4 } }}
          transition={{ type: "spring", stiffness: 360, damping: 20 }}
        >
          <ArrowRight size={17} />
        </motion.span>
      </motion.button>
    </motion.article>
  );
}

function DonorAvatar({
  name,
  image,
  large = false,
}: {
  name: string;
  image?: string | null;
  large?: boolean;
}) {
  return (
    <motion.span
      variants={{
        hidden: { scale: 0.96 },
        visible: { scale: 1 },
        hover: { scale: 1.045 },
      }}
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-white bg-[#FFE9EC] font-extrabold text-[#7A0A1E] shadow-sm ring-2 ring-[#F4DDE1] transition-[ring-color,box-shadow] group-hover:ring-[#E7000B]/35 ${large ? "h-16 w-16 text-xl" : "h-13 w-13 text-base"}`}
    >
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        name.trim().charAt(0).toUpperCase() || "D"
      )}
    </motion.span>
  );
}

function DonorBloodBadge({
  group,
  reduceMotion,
}: {
  group: string;
  reduceMotion: boolean;
}) {
  const dropPath = "M32 3C27 14 10 28 10 43a22 22 0 0 0 44 0C54 28 37 14 32 3Z";
  return (
    <motion.span
      initial="rest"
      whileHover={reduceMotion ? undefined : "hover"}
      className="relative grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[1.25rem] border border-[#F2D5DA] bg-[#FFF4F5] shadow-inner shadow-[#7A0A1E]/5"
    >
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-1 h-[60px] w-[60px]"
        aria-hidden="true"
      >
        <path d={dropPath} fill="#FFE9EC" stroke="#7A0A1E" strokeWidth="2.3" />
        <motion.path
          d={dropPath}
          fill="#E7000B"
          variants={{
            rest: { scaleY: 0.17, opacity: 0.28 },
            hover: { scaleY: 1, opacity: 1 },
          }}
          transition={{ type: "spring", stiffness: 150, damping: 18 }}
          style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}
        />
      </svg>
      <motion.span
        variants={{ rest: { color: "#7A0A1E" }, hover: { color: "#FFFFFF" } }}
        className="relative z-10 mt-1 text-sm font-black tracking-tight drop-shadow-[0_1px_2px_rgba(122,10,30,.22)]"
      >
        {group}
      </motion.span>
    </motion.span>
  );
}

function FilterTag({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove ${label} filter`}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#EBD4D8] bg-[#FFF4F5] px-2.5 text-xs font-bold text-[#7A0A1E] transition hover:border-[#E7000B] hover:bg-[#FFE9EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
    >
      {label}
      <X size={12} aria-hidden="true" />
    </button>
  );
}

function ConnectedDonorIllustration({
  reduceMotion,
}: {
  reduceMotion: boolean;
}) {
  return (
    <div
      className="relative mt-5 h-24 w-full lg:mt-0 lg:h-32"
      aria-label="Donors connected by location"
    >
      <svg
        viewBox="0 0 500 150"
        className="h-full w-full overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M48 95L151 49L251 92L354 43L448 82M151 49L194 122L251 92L331 119L354 43"
          stroke="#FFE9EC"
          strokeOpacity=".72"
          strokeWidth="2"
          strokeDasharray="5 7"
          strokeLinecap="round"
          initial={
            reduceMotion
              ? { pathLength: 1, opacity: 0.65 }
              : { pathLength: 0, opacity: 0.2 }
          }
          animate={{ pathLength: 1, opacity: 0.75 }}
          transition={{
            pathLength: {
              duration: reduceMotion ? 0 : 1.25,
              ease: "easeInOut",
            },
            opacity: { duration: 0.25 },
          }}
        />
        {[
          { x: 48, y: 95 },
          { x: 151, y: 49 },
          { x: 194, y: 122 },
          { x: 251, y: 92 },
          { x: 331, y: 119 },
          { x: 354, y: 43 },
          { x: 448, y: 82 },
        ].map((point, index) => (
          <motion.g
            key={index}
            initial={
              reduceMotion
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.4 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: reduceMotion ? 0 : 0.16 + index * 0.1,
              duration: reduceMotion ? 0 : 0.24,
            }}
          >
            <circle
              cx={point.x}
              cy={point.y}
              r={index === 3 ? 10 : 7}
              fill={index === 3 ? "#E7000B" : "#FFE9EC"}
              stroke="#7A0A1E"
              strokeWidth="3"
            />
            {index === 3 && (
              <motion.circle
                cx={point.x}
                cy={point.y}
                r="18"
                stroke="#FFE9EC"
                strokeOpacity=".7"
                strokeWidth="1.5"
                animate={
                  reduceMotion
                    ? undefined
                    : { scale: [1, 1.4], opacity: [1, 0] }
                }
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
            )}
          </motion.g>
        ))}
      </svg>
    </div>
  );
}

function RadarDrop({
  reduceMotion,
  idle = false,
}: {
  reduceMotion: boolean;
  idle?: boolean;
}) {
  return (
    <span
      className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#FFE9EC] text-[#E7000B] ${idle ? "mx-auto h-16 w-16" : ""}`}
    >
      {!idle && !reduceMotion && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-1 rounded-[.9rem] border border-[#E7000B]/35"
          animate={{ scale: [1, 1.38], opacity: [1, 0] }}
          transition={{ duration: 1.15, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <motion.span
        animate={idle && !reduceMotion ? { y: [0, -5, 0] } : undefined}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <Droplet size={idle ? 28 : 22} fill="currentColor" />
      </motion.span>
    </span>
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
