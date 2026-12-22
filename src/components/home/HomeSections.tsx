"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Droplet,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { PublicDonationRequestsResponse } from "@/types/donation-request";
import { BLOOD_GROUPS, type PublicDonorsResponse } from "@/types/donor";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const reveal =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500";

export function HomeSections() {
  const [requests, setRequests] =
    useState<PublicDonationRequestsResponse | null>(null);
  const [donors, setDonors] = useState<PublicDonorsResponse | null>(null);
  const [requestsError, setRequestsError] = useState(false);
  const [donorsError, setDonorsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async (url: string) => {
      const response = await fetch(url, {
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error("Unable to load public homepage data.");
      return body;
    };

    Promise.allSettled([
      load(`${api}/api/v1/donation-requests/public?page=1&limit=3`),
      load(
        `${api}/api/v1/users/search?page=1&limit=3&donationAvailability=true`,
      ),
    ]).then(([requestResult, donorResult]) => {
      if (controller.signal.aborted) return;
      if (requestResult.status === "fulfilled") {
        setRequests(requestResult.value as PublicDonationRequestsResponse);
      } else {
        setRequestsError(true);
      }
      if (donorResult.status === "fulfilled") {
        setDonors(donorResult.value as PublicDonorsResponse);
      } else {
        setDonorsError(true);
      }
      setLoading(false);
    });

    return () => controller.abort();
  }, [retry]);

  const retryLoad = () => {
    setLoading(true);
    setRequestsError(false);
    setDonorsError(false);
    setRetry((value) => value + 1);
  };

  return (
    <>
      <section
        className="bg-white px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="how-it-works-title"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="A clear path to help"
            title="How RedLink works"
            id="how-it-works-title"
          />
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            <StepCard
              number="01"
              icon={<Search />}
              title="Find a need"
              text="Browse current requests by blood group and location to find someone who needs your help."
            />
            <StepCard
              number="02"
              icon={<HeartHandshake />}
              title="Offer to donate"
              text="Confirm a request through RedLink so the requester can coordinate the next steps with you."
            />
            <StepCard
              number="03"
              icon={<Check />}
              title="Complete the donation"
              text="Meet at the agreed donation centre and follow guidance from its trained healthcare team."
            />
          </div>
        </div>
      </section>

      <section
        className="bg-[#F8FAFC] px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="urgent-requests-title"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Help where it is needed"
              title="Open donation requests"
              id="urgent-requests-title"
            />
            <Link
              href="/donation-requests"
              className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#B91C1C] transition hover:gap-3 sm:self-auto"
            >
              Browse all requests{" "}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <CardSkeleton count={3} />
          ) : requestsError ? (
            <DataError onRetry={retryLoad} />
          ) : requests?.requests.length ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {requests.requests.map((request, index) => (
                <article
                  key={request.id}
                  className={`rounded-xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-red-200 hover:shadow-sm motion-reduce:transform-none motion-reduce:transition-none ${reveal} ${stagger(index)}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                        Blood needed
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-[#0F172A]">
                        {request.recipientName}
                      </h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#FEF2F2] px-2.5 py-1.5 text-sm font-bold text-[#B91C1C]">
                      <Droplet className="h-4 w-4" aria-hidden="true" />
                      {request.bloodGroup}
                    </span>
                  </div>
                  <p className="mt-5 flex items-center gap-2 text-sm text-slate-600">
                    <MapPin
                      className="h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    {request.recipientUpazila}, {request.recipientDistrict}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                    <CalendarDays
                      className="h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    {request.donationDate} <span aria-hidden="true">·</span>{" "}
                    {request.donationTime}
                  </p>
                  <Link
                    href={`/donation-requests/${request.id}`}
                    className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-[#0F172A] transition hover:border-[#DC2626] hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                  >
                    View request{" "}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <EmptyData text="There are no open requests to show right now." />
          )}
        </div>
      </section>

      <section
        className="bg-white px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="featured-donors-title"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="People ready to help"
              title="Available donors"
              id="featured-donors-title"
            />
            <Link
              href="/search?donationAvailability=true"
              className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#B91C1C] transition hover:gap-3 sm:self-auto"
            >
              Find a donor <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <DonorSkeleton />
          ) : donorsError ? (
            <DataError onRetry={retryLoad} />
          ) : donors?.donors.length ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {donors.donors.map((donor, index) => (
                <article
                  key={donor.id}
                  className={`flex items-center gap-4 rounded-xl border border-slate-200 p-5 transition duration-200 hover:-translate-y-1 hover:border-red-200 hover:shadow-sm motion-reduce:transform-none motion-reduce:transition-none ${reveal} ${stagger(index)}`}
                >
                  {donor.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={donor.image}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#FEF2F2] text-lg font-semibold text-[#B91C1C]"
                    >
                      {donor.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold text-[#0F172A]">
                      {donor.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {[donor.upazila, donor.district]
                        .filter(Boolean)
                        .join(", ") || "Location not provided"}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-600"
                        aria-hidden="true"
                      />
                      Available to donate
                    </p>
                  </div>
                  {donor.bloodGroup && (
                    <span className="rounded-md bg-[#FEF2F2] px-2.5 py-1.5 text-sm font-bold text-[#B91C1C]">
                      {donor.bloodGroup}
                    </span>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyData text="No donors are currently listed as available." />
          )}
        </div>
      </section>

      <section
        className="border-y border-slate-200 bg-[#F8FAFC] px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="process-title"
      >
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <SectionHeading
              eyebrow="Know what to expect"
              title="The donation process"
              id="process-title"
            />
            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-600">
              Every donation centre has its own process. Trained staff will
              guide you through screening, donation and aftercare.
            </p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            <ProcessStep
              number="1"
              title="Register"
              text="Share your details with the donation centre when you arrive."
            />
            <ProcessStep
              number="2"
              title="Get screened"
              text="The centre's healthcare staff will check your eligibility."
            />
            <ProcessStep
              number="3"
              title="Donate safely"
              text="Follow the instructions of trained staff throughout donation."
            />
            <ProcessStep
              number="4"
              title="Rest and recover"
              text="Take the refreshments and aftercare guidance offered by staff."
            />
          </ol>
        </div>
      </section>

      <section
        className="bg-white px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="impact-title"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="A community that shows up"
            title="RedLink at a glance"
            id="impact-title"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <ImpactCard
              icon={<Users />}
              label="Active donors"
              value={
                loading
                  ? null
                  : donorsError
                    ? "—"
                    : (donors?.pagination.total ?? 0)
              }
            />
            <ImpactCard
              icon={<HeartHandshake />}
              label="Open requests"
              value={
                loading
                  ? null
                  : requestsError
                    ? "—"
                    : (requests?.pagination.total ?? 0)
              }
            />
            <ImpactCard
              icon={<ShieldCheck />}
              label="Blood groups supported"
              value={BLOOD_GROUPS.length}
            />
          </div>
          {(requestsError || donorsError) && (
            <p className="mt-4 text-xs text-slate-500">
              Some live totals are temporarily unavailable.
            </p>
          )}
        </div>
      </section>

      <section
        className="bg-[#FEF2F2] px-5 py-14 sm:px-8 md:py-16"
        aria-labelledby="join-donors-title"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B91C1C]">
              Be there when it matters
            </p>
            <h2
              id="join-donors-title"
              className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
            >
              Become part of a community that gives hope.
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Create a donor profile and let people find you when they need your
              blood group.
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-md bg-[#DC2626] px-5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2 sm:self-center"
          >
            Become a donor <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section
        className="bg-white px-5 py-16 sm:px-8 md:py-20"
        aria-labelledby="faq-title"
      >
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <SectionHeading
              eyebrow="Good to know"
              title="Frequently asked questions"
              id="faq-title"
            />
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Need help with an urgent request?{" "}
              <Link
                className="font-semibold text-[#B91C1C] underline underline-offset-4"
                href="/donation-requests"
              >
                Browse donation requests
              </Link>
              .
            </p>
          </div>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            <Faq
              question="How do I respond to a donation request?"
              answer="Open a request and confirm that you can help. The requester can then coordinate with you through the information provided in the confirmation flow."
            />
            <Faq
              question="Can I see a donor's private contact details?"
              answer="No. RedLink only shows public donor profile information. Contact details and medical information are not displayed in the donor directory."
            />
            <Faq
              question="Does an available donor status mean they are medically eligible?"
              answer="No. Availability is a donor's preference. Eligibility is assessed by trained healthcare staff at the donation centre."
            />
            <Faq
              question="What should I do before donating?"
              answer="Follow the instructions from your donation centre. Its healthcare staff can give guidance that is appropriate for your circumstances."
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              className="text-xl font-bold tracking-tight text-[#0F172A]"
            >
              Red<span className="text-[#DC2626]">Link</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">
              Connecting blood donors with people and communities in need.
            </p>
          </div>
          <FooterLinks
            title="Explore"
            links={[
              ["Find donors", "/search"],
              ["Donation requests", "/donation-requests"],
              ["Funding", "/funding"],
            ]}
          />
          <FooterLinks
            title="Your account"
            links={[
              ["Become a donor", "/register"],
              ["Sign in", "/login"],
              ["Dashboard", "/dashboard"],
            ]}
          />
        </div>
        <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© RedLink. Connecting lives, saving lives.</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            For medical guidance, speak with a healthcare professional.
          </span>
        </div>
      </footer>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  id,
}: {
  eyebrow: string;
  title: string;
  id: string;
}) {
  return (
    <div className={reveal}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#DC2626]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
      >
        {title}
      </h2>
    </div>
  );
}

function stagger(index: number) {
  return (
    ["motion-safe:delay-0", "motion-safe:delay-100", "motion-safe:delay-200"][
      index
    ] ?? ""
  );
}

function StepCard({
  number,
  icon,
  title,
  text,
}: {
  number: string;
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <article
      className={`rounded-xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-red-200 hover:shadow-sm motion-reduce:transform-none motion-reduce:transition-none ${reveal}`}
    >
      <div className="flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
          {icon}
        </span>
        <span className="text-sm font-semibold tracking-wider text-slate-300">
          {number}
        </span>
      </div>
      <h3 className="mt-5 text-lg font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </article>
  );
}

function ProcessStep({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-[#FEF2F2] text-xs font-bold text-[#B91C1C]">
        {number}
      </span>
      <h3 className="mt-3 font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1.5 text-sm leading-5 text-slate-600">{text}</p>
    </li>
  );
}

function ImpactCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number | "—" | null;
}) {
  return (
    <article className="rounded-xl border border-slate-200 p-5">
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#F8FAFC] text-[#DC2626]">
        {icon}
      </span>
      <p className="mt-5 text-3xl font-bold tracking-tight text-[#0F172A]">
        {value === null ? (
          <span
            className="inline-block h-8 w-16 rounded bg-slate-100 motion-safe:animate-pulse"
            aria-label="Loading"
          />
        ) : (
          value.toLocaleString()
        )}
      </p>
      <p className="mt-1 text-sm text-slate-600">{label}</p>
    </article>
  );
}

function Faq({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-[#0F172A] marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]">
        <span>{question}</span>
        <span
          className="text-xl font-normal text-[#DC2626] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
          aria-hidden="true"
        >
          +
        </span>
      </summary>
      <p className="mt-3 max-w-2xl pr-8 text-sm leading-6 text-slate-600">
        {answer}
      </p>
    </details>
  );
}

function CardSkeleton({ count }: { count: number }) {
  return (
    <div
      className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading requests"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="h-48 rounded-xl border border-slate-200 bg-slate-50 motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

function DonorSkeleton() {
  return (
    <div
      className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading donors"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-24 rounded-xl border border-slate-200 bg-slate-50 motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

function DataError({ onRetry }: { onRetry: () => void }) {
  return (
    <p
      role="alert"
      className="mt-8 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
    >
      Live information could not be loaded.{" "}
      <button
        type="button"
        onClick={onRetry}
        className="ml-1 font-semibold underline underline-offset-2"
      >
        Try again
      </button>
    </p>
  );
}

function EmptyData({ text }: { text: string }) {
  return (
    <p className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
      {text}
    </p>
  );
}

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: [string, string][];
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link
              href={href}
              className="text-sm text-slate-600 transition-colors hover:text-[#B91C1C]"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
