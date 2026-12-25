"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  animate,
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Droplet,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { PublicDonationRequestsResponse } from "@/types/donation-request";
import { API_BASE_URL } from "@/lib/api-config";
import {
  BLOOD_GROUPS,
  type PublicDonor,
  type PublicDonorsResponse,
} from "@/types/donor";

const api = API_BASE_URL;
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const sectionViewport = { once: true, amount: 0.18 } as const;
const reveal = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.62, ease } },
};
const staggeredReveal = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.13, delayChildren: 0.08 } },
};

export function HomeSections() {
  const [requests, setRequests] =
    useState<PublicDonationRequestsResponse | null>(null);
  const [donors, setDonors] = useState<PublicDonorsResponse | null>(null);
  const [requestsError, setRequestsError] = useState(false);
  const [donorsError, setDonorsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const howRef = useRef<HTMLElement>(null);
  const processRef = useRef<HTMLElement>(null);
  const { scrollYProgress: howProgress } = useScroll({
    target: howRef,
    offset: ["start 78%", "end 36%"],
  });
  const { scrollYProgress: processProgress } = useScroll({
    target: processRef,
    offset: ["start 82%", "end 32%"],
  });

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
    <MotionConfig reducedMotion="user">
      <>
        <motion.section
          ref={howRef}
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="bg-white px-5 py-16 sm:px-8 md:py-20"
          aria-labelledby="how-it-works-title"
        >
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <div className="self-start lg:sticky lg:top-24">
              <SectionHeading
                eyebrow="A clear path to help"
                title="How RedLink works"
                id="how-it-works-title"
              />
              <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
                From finding a request to offering help, each step keeps the
                next one clear.
              </p>
            </div>
            <motion.div
              variants={staggeredReveal}
              className="relative space-y-3"
            >
              <motion.div
                aria-hidden="true"
                className="absolute bottom-8 left-6 top-8 w-px origin-top bg-[#FECACA]"
                style={{ scaleY: howProgress }}
              />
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
            </motion.div>
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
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
              <motion.div variants={reveal} whileHover={{ x: 3 }}>
                <Link
                  href="/donation-requests"
                  className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#B91C1C] transition hover:gap-3 sm:self-auto"
                >
                  Browse all requests{" "}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </motion.div>
            </div>
            {loading ? (
              <CardSkeleton count={3} />
            ) : requestsError ? (
              <DataError onRetry={retryLoad} />
            ) : requests?.requests.length ? (
              <motion.div
                variants={staggeredReveal}
                initial="hidden"
                whileInView="visible"
                viewport={sectionViewport}
                className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {requests.requests.map((request) => (
                  <motion.article
                    key={request.id}
                    variants={reveal}
                    whileHover={{
                      y: -6,
                      scale: 1.012,
                      transition: { duration: 0.22, ease },
                    }}
                    whileTap={{ scale: 0.99 }}
                    style={{ transformPerspective: 900 }}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-red-200"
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
                  </motion.article>
                ))}
              </motion.div>
            ) : (
              <EmptyData text="There are no open requests to show right now." />
            )}
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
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
              <motion.div variants={reveal} whileHover={{ x: 3 }}>
                <Link
                  href="/search?donationAvailability=true"
                  className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#B91C1C] transition hover:gap-3 sm:self-auto"
                >
                  Find a donor{" "}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </motion.div>
            </div>
            {loading ? (
              <DonorSkeleton />
            ) : donorsError ? (
              <DataError onRetry={retryLoad} />
            ) : donors?.donors.length ? (
              <motion.div
                variants={staggeredReveal}
                initial="hidden"
                whileInView="visible"
                viewport={sectionViewport}
                className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {donors.donors.map((donor) => (
                  <DonorCard key={donor.id} donor={donor} />
                ))}
              </motion.div>
            ) : (
              <EmptyData text="No donors are currently listed as available." />
            )}
          </div>
        </motion.section>

        <motion.section
          ref={processRef}
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="border-y border-slate-200 bg-[#F8FAFC] px-5 py-16 sm:px-8 md:py-20"
          aria-labelledby="process-title"
        >
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:items-center">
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
            <motion.ol
              variants={staggeredReveal}
              className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <motion.div
                aria-hidden="true"
                className="absolute bottom-4 left-3.5 top-4 w-px origin-top bg-[#FECACA] sm:hidden"
                style={{ scaleY: processProgress }}
              />
              <motion.div
                aria-hidden="true"
                className="absolute left-4 right-4 top-3 hidden h-px origin-left bg-[#FECACA] sm:block"
                style={{ scaleX: processProgress }}
              />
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
            </motion.ol>
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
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
        </motion.section>

        <CtaSection />

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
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
            <motion.div
              variants={staggeredReveal}
              className="divide-y divide-slate-200 border-y border-slate-200"
            >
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
            </motion.div>
          </div>
        </motion.section>

        <ContactSection />

        <motion.footer
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="border-t border-slate-200 bg-white px-5 py-10 sm:px-8"
        >
          <motion.div
            variants={staggeredReveal}
            className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]"
          >
            <motion.div variants={reveal}>
              <Link
                href="/"
                className="text-xl font-bold tracking-tight text-[#0F172A]"
              >
                Red<span className="text-[#DC2626]">Link</span>
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">
                Connecting blood donors with people and communities in need.
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                <a
                  href="https://x.com/MdMahadi10235"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="RedLink on X (opens in a new tab)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-400 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 4L20 20M20 4L4 20"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/md.mahadi.hasan.278404"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook profile (opens in a new tab)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-400 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M13.4 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5h1.7V3.1C15.9 3 15 3 14 3c-3 0-5 1.8-5 5v1.7H6v3.2h3V21h4.4Z"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/mahadih541/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram profile (opens in a new tab)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-400 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </div>
            </motion.div>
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
          </motion.div>
          <motion.div
            variants={reveal}
            className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"
          >
            <span>© RedLink. Connecting lives, saving lives.</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              For medical guidance, speak with a healthcare professional.
            </span>
          </motion.div>
        </motion.footer>
      </>
    </MotionConfig>
  );
}

function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setFeedback(null);
    try {
      const response = await fetch(`${api}/api/v1/contact`, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.message || "Your message could not be sent. Please try again.");
      }
      setFeedback({
        type: "success",
        message: result?.message || "Your message was sent successfully.",
      });
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Your message could not be sent. Please try again.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-[#F8FAFC] px-5 py-16 sm:px-8 md:py-20"
      aria-labelledby="contact-title"
    >
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHeading
            eyebrow="We’re here to help"
            title="Contact us"
            id="contact-title"
          />
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
            Send us a message or reach RedLink directly by phone or email.
          </p>
          <div className="mt-6 space-y-3 text-sm">
            <a
              href="tel:01575309863"
              className="flex w-fit items-center gap-2 font-medium text-slate-700 transition hover:text-[#B91C1C]"
            >
              <Phone className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
              01575309863
            </a>
            <span className="flex w-fit items-center gap-2 font-medium text-slate-700">
              <Mail className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
              mdmahadih673@gmail.com
            </span>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Your name
              <input
                required
                disabled={sending}
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0F172A] outline-none transition focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Email address
              <input
                required
                disabled={sending}
                type="email"
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0F172A] outline-none transition focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10"
              />
            </label>
          </div>
          <label className="mt-4 block text-xs font-semibold text-slate-600">
            Message
            <textarea
              required
              disabled={sending}
              minLength={5}
              maxLength={5000}
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10"
            />
          </label>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {sending ? "Sending…" : "Send message"}
            </button>
            {feedback && (
              <p
                role={feedback.type === "error" ? "alert" : "status"}
                className={`text-xs ${feedback.type === "error" ? "text-rose-700" : "text-emerald-700"}`}
              >
                {feedback.message}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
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
    <motion.div variants={reveal}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#DC2626]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
      >
        {title}
      </h2>
    </motion.div>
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
    <motion.article
      variants={reveal}
      whileHover={{ y: -4, transition: { duration: 0.24, ease } }}
      className="relative z-10 flex gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-red-200 sm:gap-5 sm:p-6"
    >
      <div className="flex shrink-0 flex-col items-center gap-2">
        <span className="grid h-12 w-12 place-items-center rounded-full border border-[#FECACA] bg-white text-[#DC2626]">
          {icon}
        </span>
        <span className="text-xs font-semibold tracking-wider text-slate-400">
          {number}
        </span>
      </div>
      <div className="pt-1">
        <h3 className="text-lg font-semibold text-[#0F172A]">{title}</h3>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{text}</p>
      </div>
    </motion.article>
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
    <motion.li
      variants={reveal}
      whileHover={{ y: -3, transition: { duration: 0.22, ease } }}
      className="relative z-10 rounded-xl border border-slate-200 bg-white p-4"
    >
      <span className="grid h-7 w-7 place-items-center rounded-full bg-[#FEF2F2] text-xs font-bold text-[#B91C1C]">
        {number}
      </span>
      <h3 className="mt-3 font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1.5 text-sm leading-5 text-slate-600">{text}</p>
    </motion.li>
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
    <motion.article
      variants={reveal}
      whileInView={{ borderColor: "#FECACA" }}
      viewport={sectionViewport}
      transition={{ duration: 0.65, ease }}
      className="rounded-xl border border-slate-200 p-5"
    >
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#F8FAFC] text-[#DC2626]">
        {icon}
      </span>
      <p className="mt-5 text-3xl font-bold tracking-tight text-[#0F172A]">
        {value === null ? (
          <span
            className="inline-block h-8 w-16 rounded bg-slate-100 motion-safe:animate-pulse"
            aria-label="Loading"
          />
        ) : typeof value === "number" ? (
          <CountUp value={value} />
        ) : (
          value
        )}
      </p>
      <p className="mt-1 text-sm text-slate-600">{label}</p>
    </motion.article>
  );
}

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const display = useTransform(count, (latest) =>
    Math.round(latest).toLocaleString("en-US"),
  );

  useEffect(() => {
    if (!inView) return;
    const controls = animate(count, value, {
      duration: reduceMotion ? 0 : 1.35,
      ease,
    });
    return controls.stop;
  }, [count, inView, reduceMotion, value]);

  return (
    <motion.span ref={ref} aria-label={value.toLocaleString("en-US")}>
      {display}
    </motion.span>
  );
}

function DonorCard({ donor }: { donor: PublicDonor }) {
  const x = useSpring(0, { stiffness: 180, damping: 24, mass: 0.55 });
  const y = useSpring(0, { stiffness: 180, damping: 24, mass: 0.55 });
  const spotlightX = useSpring(0, { stiffness: 160, damping: 26, mass: 0.5 });
  const spotlightY = useSpring(0, { stiffness: 160, damping: 26, mass: 0.5 });
  const rotateX = useTransform(y, [-1, 1], [4.5, -4.5]);
  const rotateY = useTransform(x, [-1, 1], [-4.5, 4.5]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const localX = event.clientX - bounds.left;
    const localY = event.clientY - bounds.top;
    x.set((localX / bounds.width - 0.5) * 2);
    y.set((localY / bounds.height - 0.5) * 2);
    spotlightX.set(localX - 64);
    spotlightY.set(localY - 64);
  };

  const resetTilt = () => {
    x.set(0);
    y.set(0);
    spotlightX.set(-160);
    spotlightY.set(-160);
  };

  return (
    <motion.article
      variants={reveal}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      whileHover={{ borderColor: "#FECACA", transition: { duration: 0.2 } }}
      className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <motion.span
        aria-hidden="true"
        style={{ x: spotlightX, y: spotlightY }}
        className="pointer-events-none absolute left-0 top-0 z-0 h-32 w-32 rounded-full bg-[#FEE2E2]/70 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-70 motion-reduce:transition-none"
      />
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-[#FEF2F2]">
        {donor.image ? (
          <motion.img
            src={donor.image}
            alt=""
            initial={{ scale: 1.16, opacity: 0.75 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={sectionViewport}
            transition={{ duration: 0.75, ease }}
            className="h-full w-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-full w-full place-items-center text-lg font-semibold text-[#B91C1C]"
          >
            {donor.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
      <div className="relative z-10 min-w-0 flex-1">
        <h3 className="truncate font-semibold text-[#0F172A]">{donor.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {[donor.upazila, donor.district].filter(Boolean).join(", ") ||
            "Location not provided"}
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
    </motion.article>
  );
}

function CtaSection() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const [parallaxEnabled, setParallaxEnabled] = useState(false);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const secondaryParallaxY = useTransform(scrollYProgress, [0, 1], [-16, 16]);

  useEffect(() => {
    if (reduceMotion) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setParallaxEnabled(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, [reduceMotion]);

  return (
    <motion.section
      ref={ref}
      initial="hidden"
      whileInView="visible"
      viewport={sectionViewport}
      className="relative isolate overflow-hidden bg-[#FEF2F2] px-5 py-14 sm:px-8 md:py-16"
      aria-labelledby="join-donors-title"
    >
      <motion.div
        aria-hidden="true"
        style={parallaxEnabled ? { y: parallaxY } : { y: 0 }}
        className="pointer-events-none absolute -right-12 -top-24 z-0 h-72 w-72 rounded-full border border-[#FECACA] sm:right-12"
      />
      <motion.div
        aria-hidden="true"
        style={parallaxEnabled ? { y: secondaryParallaxY } : { y: 0 }}
        className="pointer-events-none absolute -bottom-36 left-[8%] z-0 h-64 w-64 rounded-full border border-[#FECACA]"
      />
      <motion.div
        variants={staggeredReveal}
        className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="max-w-2xl">
          <motion.p
            variants={reveal}
            className="text-xs font-bold uppercase tracking-[0.16em] text-[#B91C1C]"
          >
            Be there when it matters
          </motion.p>
          <motion.h2
            variants={reveal}
            id="join-donors-title"
            className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            Become part of a community that gives hope.
          </motion.h2>
          <motion.p
            variants={reveal}
            className="mt-2 text-sm leading-6 text-slate-600"
          >
            Create a donor profile and let people find you when they need your
            blood group.
          </motion.p>
        </div>
        <MagneticLink href="/register">
          Become a donor <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </MagneticLink>
      </motion.div>
    </motion.section>
  );
}

function MagneticLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const x = useSpring(0, { stiffness: 220, damping: 20, mass: 0.45 });
  const y = useSpring(0, { stiffness: 220, damping: 20, mass: 0.45 });

  const handlePointerMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - bounds.left - bounds.width / 2) * 0.12);
    y.set((event.clientY - bounds.top - bounds.height / 2) * 0.12);
  };

  return (
    <motion.span
      variants={reveal}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className="inline-flex self-start sm:self-center"
    >
      <Link
        href={href}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#DC2626] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        {children}
      </Link>
    </motion.span>
  );
}

function Faq({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={reveal}
      className="border-b border-slate-200 last:border-0"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
      >
        <span>{question}</span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease }}
          className="text-xl font-normal text-[#DC2626]"
          aria-hidden="true"
        >
          +
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.34, ease }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-4 pr-8 text-sm leading-6 text-slate-600">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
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
    <motion.div variants={reveal}>
      <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
      <motion.ul variants={staggeredReveal} className="mt-3 space-y-2.5">
        {links.map(([label, href]) => (
          <motion.li key={href} variants={reveal}>
            <Link
              href={href}
              className="text-sm text-slate-600 transition-colors hover:text-[#B91C1C]"
            >
              {label}
            </Link>
          </motion.li>
        ))}
      </motion.ul>
    </motion.div>
  );
}
