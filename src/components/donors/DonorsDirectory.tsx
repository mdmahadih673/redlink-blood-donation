"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Droplet, Info, LoaderCircle, MapPin, MessageCircle, Search, X } from "lucide-react";
import { BLOOD_GROUPS, type PublicDonor, type PublicDonorsResponse } from "@/types/donor";
import { DISTRICTS, DISTRICT_UPAZILAS } from "@/lib/locations";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api-config";
import { createDonorSearchUrl } from "@/lib/donor-search-request.mjs";

const api = API_BASE_URL;
const control = "h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/10";

export default function DonorsDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sharedDonorId = searchParams.get("donorId");
  const { data: session } = authClient.useSession();
  const initialQuery = searchParams.get("q") ?? "";
  const initialDistrict = searchParams.get("district") ?? "";
  const [search, setSearch] = useState(initialQuery);
  const [searchExpanded, setSearchExpanded] = useState(Boolean(initialQuery));
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchWasOpened = useRef(false);
  const lastSyncedQuery = useRef(initialQuery);
  const initialBloodGroup = searchParams.get("bloodGroup") ?? "";
  const initialUpazila = searchParams.get("upazila") ?? "";
  const initialAvailability = searchParams.get("donationAvailability") ?? "";
  const initialPage = Number(searchParams.get("page"));
  const [bloodGroup, setBloodGroup] = useState(BLOOD_GROUPS.includes(initialBloodGroup as (typeof BLOOD_GROUPS)[number]) ? initialBloodGroup : "");
  const [district, setDistrict] = useState(DISTRICTS.includes(initialDistrict) ? initialDistrict : "");
  const [upazila, setUpazila] = useState((DISTRICT_UPAZILAS[initialDistrict] ?? []).includes(initialUpazila) ? initialUpazila : "");
  const [availability, setAvailability] = useState(initialAvailability === "true" || initialAvailability === "false" ? initialAvailability : "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [data, setData] = useState<PublicDonorsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [selectedDonor, setSelectedDonor] = useState<PublicDonor | null>(null);
  const [profileLookupStatus, setProfileLookupStatus] = useState<"idle" | "loading" | "unavailable">("idle");
  const [contacting, setContacting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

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
        const response = await fetch(`${api}/api/v1/users/search/${encodeURIComponent(sharedDonorId)}`, {
          credentials: "omit",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Donor profile not available");
        const donor = await response.json() as PublicDonor;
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
    const nextDistrict = DISTRICTS.includes(nextDistrictValue) ? nextDistrictValue : "";
    const nextUpazilaValue = params.get("upazila") ?? "";
    const nextUpazila = (DISTRICT_UPAZILAS[nextDistrict] ?? []).includes(nextUpazilaValue) ? nextUpazilaValue : "";
    const nextAvailabilityValue = params.get("donationAvailability") ?? "";
    const nextPage = Number(params.get("page"));
    const safePage = Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1;
    // URL changes include browser Back/Forward navigation, so restore the controlled filter state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBloodGroup(BLOOD_GROUPS.includes(nextBloodGroup as (typeof BLOOD_GROUPS)[number]) ? nextBloodGroup : "");
    setDistrict(nextDistrict);
    setUpazila(nextUpazila);
    setAvailability(nextAvailabilityValue === "true" || nextAvailabilityValue === "false" ? nextAvailabilityValue : "");
    setPage(safePage);
    if (queryFromUrl !== lastSyncedQuery.current) {
      lastSyncedQuery.current = queryFromUrl;
      setSearch(queryFromUrl);
      setSearchExpanded(Boolean(queryFromUrl));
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
        router.replace(`${pathname}${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [availability, bloodGroup, district, page, pathname, router, search, searchParamsString, upazila]);

  useEffect(() => {
    if (searchExpanded) searchInputRef.current?.focus();
    else if (searchWasOpened.current) searchButtonRef.current?.focus();
  }, [searchExpanded]);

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
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in to message this donor." : body.message || "Unable to open conversation.");
      const inboxPath = session?.user.role === "donor" ? "/dashboard/messages" : "/messages";
      router.push(`${inboxPath}?conversation=${encodeURIComponent(body.id as string)}`);
    } catch (cause) {
      setContactError(cause instanceof Error ? cause.message : "Unable to open conversation.");
    } finally {
      setContacting(false);
    }
  }

  useEffect(() => {
    if (!hasSearched) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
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
        if (!response.ok) throw new Error(body.message || "Unable to load donors.");
        if (!controller.signal.aborted) setData(body as PublicDonorsResponse);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Unable to load donors.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, bloodGroup, district, upazila, availability, page, retry, hasSearched]);

  const totalPages = Math.max(1, data?.pagination.totalPages ?? 0);
  const districtUpazilas = district ? DISTRICT_UPAZILAS[district] ?? [] : [];
  const hasFilters = Boolean(search || bloodGroup || district || upazila || availability);
  const clearFilters = () => { setSearch(""); setBloodGroup(""); setDistrict(""); setUpazila(""); setAvailability(""); setPage(1); };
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
    router.replace(`${pathname}${params.size ? `?${params.toString()}` : ""}`, { scroll: false });
  }, [pathname, router, searchParamsString, sharedDonorId]);
  useEffect(() => {
    if (!selectedDonor) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDonorDetails();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeDonorDetails, selectedDonor]);

  return (
    <main className="min-h-screen bg-[#F7F8FA] px-4 py-8 text-[#0F172A] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#DC2626]">RedLink community</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Find blood donors</h1>
        <p className="mt-2 text-sm text-slate-600">Browse active donors and their donation availability.</p>
        {profileLookupStatus === "loading" && <p role="status" className="mt-3 text-sm text-slate-500">Loading donor profile…</p>}
        {profileLookupStatus === "unavailable" && <p role="status" className="mt-3 text-sm text-slate-500">Donor profile: Not available.</p>}

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 xl:flex-row xl:items-center">
          <div
            style={{
              width: searchExpanded ? "min(100%, 24rem)" : "2.75rem",
            }}
            className="relative h-11 shrink-0 overflow-hidden transition-[width] duration-[2200ms] ease-in-out motion-reduce:transition-none"
          >
            <div
              aria-hidden={!searchExpanded}
              className={`absolute inset-0 transition-opacity duration-[2200ms] ease-in-out motion-reduce:transition-none ${searchExpanded ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 z-10 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                aria-label="Search donor name"
                tabIndex={searchExpanded ? 0 : -1}
                className={`${control} w-full pl-9 pr-12`}
                placeholder="Search by donor name"
                value={search}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchExpanded(false);
                }}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              />
              <button
                type="button"
                aria-label="Close donor search"
                tabIndex={searchExpanded ? 0 : -1}
                onClick={() => setSearchExpanded(false)}
                className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            <button
              ref={searchButtonRef}
              type="button"
              aria-label="Open donor search"
              aria-hidden={searchExpanded}
              tabIndex={searchExpanded ? -1 : 0}
              onClick={() => { searchWasOpened.current = true; setSearchExpanded(true); }}
              className={`absolute left-0 top-0 grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-[opacity,color,background-color,border-color] duration-[2200ms] ease-in-out hover:border-red-200 hover:bg-[#FEF2F2] hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] motion-reduce:transition-none ${searchExpanded ? "pointer-events-none opacity-0" : "opacity-100"}`}
            >
              <Search aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 md:grid-cols-4 xl:ml-auto xl:w-[36rem]">
            <select aria-label="Filter by blood group" className={`${control} w-full min-w-0 px-2.5`} value={bloodGroup} onChange={(event) => { setBloodGroup(event.target.value); setPage(1); }}>
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
            </select>
            <select aria-label="Filter by district" className={`${control} w-full min-w-0 px-2.5`} value={district} onChange={(event) => { setDistrict(event.target.value); setUpazila(""); setPage(1); }}>
              <option value="">All districts</option>
              {DISTRICTS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select aria-label="Filter by upazila" className={`${control} w-full min-w-0 px-2.5`} value={upazila} disabled={!district} onChange={(event) => { setUpazila(event.target.value); setPage(1); }}>
              <option value="">All upazilas</option>
              {districtUpazilas.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select aria-label="Filter by donation availability" className={`${control} w-full min-w-0 px-2.5`} value={availability} onChange={(event) => { setAvailability(event.target.value); setPage(1); }}>
              <option value="">Any availability</option><option value="true">Available</option><option value="false">Unavailable</option>
            </select>
          </div>
          <button type="button" onClick={clearFilters} disabled={!hasFilters} className="h-10 shrink-0 rounded-lg px-2 text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40">Clear filters</button>
          <button type="button" onClick={() => { setHasSearched(true); setPage(1); }} className="h-11 shrink-0 rounded-xl bg-[#DC2626] px-5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2">Search</button>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading donors">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3"><div className="h-12 w-12 rounded-full bg-slate-200" /><div className="flex-1"><div className="h-4 w-2/3 rounded bg-slate-200" /><div className="mt-2 h-3 w-1/3 rounded bg-slate-100" /></div></div>
                <div className="mt-5 h-4 w-3/4 rounded bg-slate-100" />
                <div className="mt-4 h-7 w-28 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
            {error}<button className="ml-2 font-semibold underline" onClick={() => setRetry((value) => value + 1)}>Try again</button>
          </div>
        ) : !hasSearched ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Search className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 font-semibold">Search for blood donors</h2>
            <p className="mt-1 text-sm text-slate-500">Choose any filters, then select Search to see matching donors.</p>
          </div>
        ) : !data?.donors.length ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Droplet className="mx-auto h-8 w-8 text-red-500" />
            <h2 className="mt-3 font-semibold">No donors found</h2>
            <p className="mt-1 text-sm text-slate-500">Try another name or blood group.</p>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.donors.map((donor, index) => (
                <article key={`${donor.name}-${index}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    {donor.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={donor.image} alt="" className="h-12 w-12 rounded-full border border-slate-100 object-cover" />
                    ) : (
                      <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-[#FEF2F2] text-sm font-bold text-[#B91C1C]">{donor.name.slice(0, 1).toUpperCase()}</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-semibold text-slate-900">{donor.name}</h2>
                      <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#DC2626]" />{[donor.upazila, donor.district].filter(Boolean).join(", ") || "Location not provided"}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 py-1.5 text-sm font-bold text-[#B91C1C]"><Droplet aria-hidden="true" className="h-3.5 w-3.5" />{donor.bloodGroup ?? "—"}</span>
                  </div>
                  <p className={`mt-5 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${donor.donationAvailability ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                    {donor.donationAvailability ? "Available to donate" : "Currently unavailable"}
                  </p>
                  <button
                    type="button"
                    aria-label={`View public details for ${donor.name}`}
                    onClick={() => openDonorDetails(donor)}
                    className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-[#FEF2F2] hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                  >
                    <Info aria-hidden="true" className="h-4 w-4" /> Donor details
                  </button>
                </article>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
              <span>{data.pagination.total} active donors · Page {data.pagination.page} of {totalPages}</span>
              <div className="flex gap-2">
                <button className={`${control} disabled:opacity-40`} disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
                <button className={`${control} disabled:opacity-40`} disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {selectedDonor && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDonorDetails(); }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="donor-details-title"
            className="w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200 sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                {selectedDonor.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedDonor.image} alt="" className="h-16 w-16 shrink-0 rounded-2xl border border-slate-100 object-cover" />
                ) : (
                  <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#FEF2F2] text-xl font-bold text-[#B91C1C]">{selectedDonor.name.slice(0, 1).toUpperCase()}</span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#DC2626]">Public donor profile</p>
                  <h2 id="donor-details-title" className="mt-1 truncate text-xl font-bold text-slate-900">{selectedDonor.name}</h2>
                </div>
              </div>
              <button type="button" aria-label="Close donor details" onClick={closeDonorDetails} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"><X className="h-4 w-4" /></button>
            </div>
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5"><dt className="text-xs font-medium text-slate-500">Blood group</dt><dd className="mt-1 font-semibold text-slate-900">{selectedDonor.bloodGroup ?? "Not provided"}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3.5"><dt className="text-xs font-medium text-slate-500">Location</dt><dd className="mt-1 font-semibold text-slate-900">{[selectedDonor.upazila, selectedDonor.district].filter(Boolean).join(", ") || "Not provided"}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3.5"><dt className="text-xs font-medium text-slate-500">Donation availability</dt><dd className="mt-1 font-semibold text-slate-900">{selectedDonor.donationAvailability ? "Available to donate" : "Currently unavailable"}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3.5"><dt className="text-xs font-medium text-slate-500">Last donation date</dt><dd className="mt-1 font-semibold text-slate-900">Not shared publicly</dd></div>
            </dl>
            <p className="mt-4 text-xs leading-5 text-slate-500">This profile shows information available for public viewing. Private contact and medical information is not displayed.</p>
            {contactError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{contactError}</p>}
            <button type="button" disabled={contacting} onClick={contactDonor} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-[#B91C1C] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2">
              {contacting ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <MessageCircle aria-hidden="true" className="h-4 w-4" />}
              {contacting ? "Opening conversation…" : "Contact donor"}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
