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
  type MotionValue,
  MotionConfig,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Droplet,
  Heart,
  HeartHandshake,
  HeartPulse,
  HandHeart,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircleQuestion,
  Phone,
  Search,
  Send,
  LoaderCircle,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import type { PublicDonationRequestsResponse } from "@/types/donation-request";
import { getPublicDonationRequests } from "@/lib/fetching/donation-requests/donation-requests";
import { searchDonors } from "@/lib/fetching/donors/donors";
import { submitContactMessage } from "@/lib/fetching/contact/contact";
import {
  BLOOD_GROUPS,
  type PublicDonor,
  type PublicDonorsResponse,
} from "@/types/donor";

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
const homeCardStagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};
const staticReveal = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0 },
};
const howSteps = [
  {
    number: "01",
    icon: <Search />,
    title: "Find a need",
    text: "Browse current requests by blood group and location to find someone who needs your help.",
  },
  {
    number: "02",
    icon: <HeartHandshake />,
    title: "Offer to donate",
    text: "Confirm a request through RedLink so the requester can coordinate the next steps with you.",
  },
  {
    number: "03",
    icon: <Check />,
    title: "Complete the donation",
    text: "Meet at the agreed donation centre and follow guidance from its trained healthcare team.",
  },
];

function requestIsStillOpen(
  request: PublicDonationRequestsResponse["requests"][number],
) {
  const requestedAt = new Date(
    `${request.donationDate} ${request.donationTime}`,
  );
  return (
    Number.isNaN(requestedAt.getTime()) || requestedAt.getTime() > Date.now()
  );
}

function formatDonationDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

export function HomeSections() {
  const [requests, setRequests] =
    useState<PublicDonationRequestsResponse | null>(null);
  const [donors, setDonors] = useState<PublicDonorsResponse | null>(null);
  const [requestsError, setRequestsError] = useState(false);
  const [donorsError, setDonorsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [hoveredHowStep, setHoveredHowStep] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const howRef = useRef<HTMLElement>(null);
  const { scrollYProgress: howProgress } = useScroll({
    target: howRef,
    offset: ["start 78%", "end 36%"],
  });
  const [recipientReached, setRecipientReached] = useState(false);
  useMotionValueEvent(howProgress, "change", (latest) => {
    const reached = latest >= 0.98;
    setRecipientReached((current) => (current === reached ? current : reached));
  });

  useEffect(() => {
    const controller = new AbortController();
    const load = async (request: Promise<Response>) => {
      const response = await request;
      const body = await response.json();
      if (!response.ok) throw new Error("Unable to load public homepage data.");
      return body;
    };

    const options: RequestInit = {
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
    };

    Promise.allSettled([
      load(getPublicDonationRequests("page=1&limit=10", options)),
      load(searchDonors("page=1&limit=3&donationAvailability=true", options)),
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
  const openRequests =
    requests?.requests.filter(requestIsStillOpen).slice(0, 3) ?? [];

  return (
    <MotionConfig reducedMotion="user">
      <>
        <motion.section
          ref={howRef}
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="bg-white px-5 py-20 sm:px-8 md:py-24"
          aria-labelledby="how-it-works-title"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <SectionHeading
                eyebrow="A clear path to help"
                title="How RedLink works"
                id="how-it-works-title"
              />
              <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-600">
                From finding a request to offering help, each step keeps the
                next one clear.
              </p>
            </div>

            <div className="mx-auto mt-10 hidden max-w-6xl lg:block">
              <div className="relative">
                <TransfusionScene
                  progress={howProgress}
                  reduceMotion={Boolean(reduceMotion)}
                  hoveredStep={hoveredHowStep}
                />
                <ParticipantBadge
                  label="Donor"
                  icon={<HandHeart className="h-8 w-8" aria-hidden="true" />}
                  position="desktop-left"
                  reduceMotion={Boolean(reduceMotion)}
                />
                <ParticipantBadge
                  label="Recipient"
                  icon={<HeartPulse className="h-8 w-8" aria-hidden="true" />}
                  position="desktop-right"
                  reduceMotion={Boolean(reduceMotion)}
                  pulse={recipientReached}
                />
              </div>
              <div className="grid grid-cols-3">
                {howSteps.map((step, index) => (
                  <HowStepCard
                    key={step.number}
                    step={step}
                    index={index}
                    progress={howProgress}
                    reduceMotion={Boolean(reduceMotion)}
                    onCardHover={setHoveredHowStep}
                  />
                ))}
              </div>
            </div>

            <div className="relative mx-auto mt-10 max-w-[390px] lg:hidden">
              <TransfusionScene
                progress={howProgress}
                reduceMotion={Boolean(reduceMotion)}
                hoveredStep={hoveredHowStep}
                mobile
              />
              <ParticipantBadge
                label="Donor"
                icon={<HandHeart className="h-8 w-8" aria-hidden="true" />}
                position="mobile-top"
                reduceMotion={Boolean(reduceMotion)}
              />
              <ParticipantBadge
                label="Recipient"
                icon={<HeartPulse className="h-8 w-8" aria-hidden="true" />}
                position="mobile-bottom"
                reduceMotion={Boolean(reduceMotion)}
                pulse={recipientReached}
              />
              <div className="relative">
                <div className="h-40" aria-hidden="true" />
                <div className="ml-[12.3077%] flex flex-col gap-3">
                  {howSteps.map((step, index) => (
                    <HowStepCard
                      key={step.number}
                      step={step}
                      index={index}
                      progress={howProgress}
                      reduceMotion={Boolean(reduceMotion)}
                      mobile
                      onCardHover={setHoveredHowStep}
                    />
                  ))}
                </div>
                <div className="h-[150px]" aria-hidden="true" />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="bg-[#FFF8F8] px-5 py-20 sm:px-8 md:py-24"
          aria-labelledby="urgent-requests-title"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="Help where it is needed"
                title="Open donation requests"
                id="urgent-requests-title"
                reduceMotion={Boolean(reduceMotion)}
              />
              <motion.div
                variants={reduceMotion ? staticReveal : reveal}
                whileHover={reduceMotion ? undefined : { x: 3 }}
              >
                <Link
                  href="/donation-requests"
                  className="group relative inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#7A0A1E] after:absolute after:bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-200 hover:after:scale-x-100 focus-visible:after:scale-x-100 sm:self-auto motion-reduce:after:transition-none"
                >
                  Browse all requests{" "}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </motion.div>
            </div>
            {loading ? (
              <CardSkeleton count={3} />
            ) : requestsError ? (
              <DataError onRetry={retryLoad} />
            ) : openRequests.length ? (
              <motion.div
                variants={reduceMotion ? staticReveal : homeCardStagger}
                initial="hidden"
                whileInView="visible"
                viewport={sectionViewport}
                className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {openRequests.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    reduceMotion={Boolean(reduceMotion)}
                  />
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
          className="bg-white px-5 py-20 sm:px-8 md:py-24"
          aria-labelledby="featured-donors-title"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="People ready to help"
                title="Available donors"
                id="featured-donors-title"
                reduceMotion={Boolean(reduceMotion)}
              />
              <motion.div
                variants={reduceMotion ? staticReveal : reveal}
                whileHover={reduceMotion ? undefined : { x: 3 }}
              >
                <Link
                  href="/search?donationAvailability=true"
                  className="group relative inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-[#7A0A1E] after:absolute after:bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-200 hover:after:scale-x-100 focus-visible:after:scale-x-100 sm:self-auto motion-reduce:after:transition-none"
                >
                  Find a donor{" "}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </motion.div>
            </div>
            {loading ? (
              <DonorSkeleton />
            ) : donorsError ? (
              <DataError onRetry={retryLoad} />
            ) : donors?.donors.length ? (
              <motion.div
                variants={reduceMotion ? staticReveal : homeCardStagger}
                initial="hidden"
                whileInView="visible"
                viewport={sectionViewport}
                className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {donors.donors.map((donor) => (
                  <DonorCard
                    key={donor.id}
                    donor={donor}
                    reduceMotion={Boolean(reduceMotion)}
                  />
                ))}
              </motion.div>
            ) : (
              <EmptyData text="No donors are currently listed as available." />
            )}
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="border-y border-[#F3D9DC] bg-[#FFF8F8] px-5 py-20 sm:px-8 md:py-24"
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
            <ProcessCardStack reduceMotion={Boolean(reduceMotion)} />
          </div>
        </motion.section>

        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="bg-[#7A0A1E] px-5 py-16 text-white sm:px-8 md:py-20"
          aria-labelledby="impact-title"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              eyebrow="A community that shows up"
              title="RedLink at a glance"
              id="impact-title"
              light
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
              <p className="mt-4 text-xs text-white/70">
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
          className="relative isolate overflow-hidden bg-[#FFE9EC] px-5 py-20 sm:px-8 md:py-24"
          aria-labelledby="faq-title"
        >
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 top-8 text-[#7A0A1E]/[0.055]"
          >
            <Droplet className="h-48 w-48 fill-current" />
          </motion.span>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 right-[42%] text-[#7A0A1E]/[0.045]"
          >
            <Droplet className="h-20 w-20 fill-current" />
          </motion.span>
          <div className="relative z-10 mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
            <div className="self-start lg:sticky lg:top-28">
              <SectionHeading
                eyebrow="Good to know"
                title="Frequently asked questions"
                id="faq-title"
              />
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 230 40"
                fill="none"
                className="mt-4 h-9 w-52 max-w-full text-[#E7000B]"
              >
                <motion.path
                  d="M2 22h49l12-13 13 25 15-31 14 27 11-8h28l11-12 12 24 13-19 9 7h19"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  whileInView={{ pathLength: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: reduceMotion ? 0 : 1.2, ease }}
                />
              </motion.svg>
              <p className="mt-3 max-w-sm text-sm leading-6 text-[#68434A]">
                Need help with an urgent request?
              </p>
              <Link
                className="group mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7A0A1E] px-5 text-sm font-semibold text-white shadow-md shadow-[#7A0A1E]/15 transition hover:-translate-y-0.5 hover:bg-[#5E0717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A0A1E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFE9EC]"
                href="/donation-requests"
              >
                Browse donation requests
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={sectionViewport}
              variants={staggeredReveal}
              className="space-y-4"
            >
              <Faq
                icon={<MessageCircleQuestion className="h-5 w-5" />}
                question="How do I respond to a donation request?"
                answer="Open a request and confirm that you can help. The requester can then coordinate with you through the information provided in the confirmation flow."
                open={openFaq === 0}
                onToggle={() =>
                  setOpenFaq((current) => (current === 0 ? null : 0))
                }
              />
              <Faq
                icon={<LockKeyhole className="h-5 w-5" />}
                question="Can I see a donor's private contact details?"
                answer="No. RedLink only shows public donor profile information. Contact details and medical information are not displayed in the donor directory."
                open={openFaq === 1}
                onToggle={() =>
                  setOpenFaq((current) => (current === 1 ? null : 1))
                }
              />
              <Faq
                icon={<ShieldCheck className="h-5 w-5" />}
                question="Does an available donor status mean they are medically eligible?"
                answer="No. Availability is a donor's preference. Eligibility is assessed by trained healthcare staff at the donation centre."
                open={openFaq === 2}
                onToggle={() =>
                  setOpenFaq((current) => (current === 2 ? null : 2))
                }
              />
              <Faq
                icon={<Stethoscope className="h-5 w-5" />}
                question="What should I do before donating?"
                answer="Follow the instructions from your donation centre. Its healthcare staff can give guidance that is appropriate for your circumstances."
                open={openFaq === 3}
                onToggle={() =>
                  setOpenFaq((current) => (current === 3 ? null : 3))
                }
              />
            </motion.div>
          </div>
        </motion.section>

        <ContactSection />

        <motion.footer
          initial="hidden"
          whileInView="visible"
          viewport={sectionViewport}
          className="border-t border-slate-200 bg-white px-5 pb-32 pt-10 sm:px-8 md:pb-16"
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
                Red<span className="text-[#E7000B]">Link</span>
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition duration-300 hover:-translate-y-1 hover:border-[#E7000B] hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition duration-300 hover:-translate-y-1 hover:border-[#E7000B] hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition duration-300 hover:-translate-y-1 hover:border-[#E7000B] hover:bg-[#FFE9EC] hover:text-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B]"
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
                    <circle
                      cx="17.5"
                      cy="6.5"
                      r="0.9"
                      fill="currentColor"
                      stroke="none"
                    />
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
  const reduceMotion = useReducedMotion();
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
      const response = await submitContactMessage({ name, email, message });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          result?.message ||
            "Your message could not be sent. Please try again.",
        );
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
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={sectionViewport}
      variants={staggeredReveal}
      id="contact"
      className="bg-[#FFF8F8] px-5 py-16 sm:px-8 md:py-20"
      aria-labelledby="contact-title"
    >
      <motion.div
        variants={staggeredReveal}
        className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]"
      >
        <motion.div variants={reveal}>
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
              className="flex w-fit items-center gap-2 font-medium text-slate-700 transition hover:text-[#7A0A1E]"
            >
              <Phone className="h-4 w-4 text-[#E7000B]" aria-hidden="true" />
              01575309863
            </a>
            <span className="flex w-fit items-center gap-2 font-medium text-slate-700">
              <Mail className="h-4 w-4 text-[#E7000B]" aria-hidden="true" />
              mdmahadih673@gmail.com
            </span>
          </div>
        </motion.div>

        <motion.form
          variants={reveal}
          onSubmit={submit}
          className="rounded-3xl border border-[#F3D9DC] bg-white p-5 shadow-[0_24px_70px_-45px_rgba(122,10,30,0.35)] sm:p-7"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="group relative block text-xs font-semibold text-slate-600">
              <input
                id="contact-name"
                required
                disabled={sending}
                maxLength={100}
                autoComplete="name"
                placeholder=" "
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="peer h-14 w-full rounded-xl border border-slate-200 bg-white px-3 pb-1 pt-5 text-sm text-[#0F172A] outline-none transition placeholder:text-transparent focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10"
              />
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 transition-all peer-focus:top-3 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-[#7A0A1E] peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px]">
                Your name
              </span>
            </label>
            <label className="group relative block text-xs font-semibold text-slate-600">
              <input
                id="contact-email"
                required
                disabled={sending}
                type="email"
                maxLength={254}
                autoComplete="email"
                placeholder=" "
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="peer h-14 w-full rounded-xl border border-slate-200 bg-white px-3 pb-1 pt-5 text-sm text-[#0F172A] outline-none transition placeholder:text-transparent focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10"
              />
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 transition-all peer-focus:top-3 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-[#7A0A1E] peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px]">
                Email address
              </span>
            </label>
          </div>
          <label className="group relative mt-4 block text-xs font-semibold text-slate-600">
            <textarea
              id="contact-message"
              required
              disabled={sending}
              minLength={5}
              maxLength={5000}
              rows={5}
              placeholder=" "
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="peer w-full resize-y rounded-xl border border-slate-200 bg-white px-3 pb-3 pt-7 text-sm text-[#0F172A] outline-none transition placeholder:text-transparent focus:border-[#E7000B] focus:ring-4 focus:ring-[#E7000B]/10"
            />
            <span className="pointer-events-none absolute left-3 top-4 text-sm text-slate-500 transition-all peer-focus:top-2 peer-focus:text-[10px] peer-focus:text-[#7A0A1E] peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-[10px]">
              Message
            </span>
          </label>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={sending}
              className="relative isolate inline-flex h-11 overflow-hidden items-center justify-center gap-2 rounded-full bg-[#E7000B] px-5 text-sm font-semibold text-white shadow-md shadow-red-900/10 transition hover:-translate-y-0.5 hover:bg-[#7A0A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2 disabled:cursor-wait disabled:hover:translate-y-0"
            >
              {sending ? (
                <motion.span
                  aria-hidden="true"
                  animate={reduceMotion ? undefined : { rotate: 360 }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="relative z-10"
                >
                  <LoaderCircle className="h-4 w-4" />
                </motion.span>
              ) : (
                <Send className="relative z-10 h-4 w-4" aria-hidden="true" />
              )}
              <span className="relative z-10">
                {sending ? "Sending…" : "Send message"}
              </span>
              {sending && !reduceMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0.6 }}
                  animate={{ scaleX: [0, 0.7, 0.9], opacity: [0.6, 1, 0.7] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/75"
                />
              )}
            </button>
            {feedback && (
              <motion.p
                key={`${feedback.type}-${feedback.message}`}
                role={feedback.type === "error" ? "alert" : "status"}
                initial={{ opacity: 0, y: 4 }}
                animate={
                  feedback.type === "error" && !reduceMotion
                    ? { opacity: 1, y: 0, x: [0, -5, 5, -3, 3, 0] }
                    : { opacity: 1, y: 0, x: 0 }
                }
                transition={{ duration: reduceMotion ? 0 : 0.4, ease }}
                className={`text-xs ${feedback.type === "error" ? "text-rose-700" : "text-[#7A0A1E]"}`}
              >
                {feedback.type === "success" && (
                  <motion.span
                    initial={reduceMotion ? false : { scale: 0.6, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 450, damping: 18 }
                    }
                    className="mr-1 inline-flex align-[-3px]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </motion.span>
                )}
                {feedback.message}
              </motion.p>
            )}
          </div>
        </motion.form>
      </motion.div>
    </motion.section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  id,
  light = false,
  reduceMotion = false,
}: {
  eyebrow: string;
  title: string;
  id: string;
  light?: boolean;
  reduceMotion?: boolean;
}) {
  return (
    <motion.div variants={reduceMotion ? staticReveal : reveal}>
      <p
        className={`text-sm font-semibold ${light ? "text-[#FFD7DD]" : "text-[#7A0A1E]"}`}
      >
        {eyebrow}
      </p>
      <h2
        id={id}
        className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${light ? "text-white" : "text-[#21151A]"}`}
      >
        {title}
      </h2>
    </motion.div>
  );
}

function RequestCard({
  request,
  reduceMotion,
}: {
  request: PublicDonationRequestsResponse["requests"][number];
  reduceMotion: boolean;
}) {
  const [active, setActive] = useState(false);
  const detailsHref = `/donation-requests/${request.id}`;

  return (
    <motion.article
      variants={reduceMotion ? staticReveal : reveal}
      onHoverStart={() => setActive(true)}
      onHoverEnd={() => setActive(false)}
      onFocusCapture={() => setActive(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setActive(false);
        }
      }}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -8,
              boxShadow: "0 24px 46px -27px rgba(122,10,30,.48)",
              transition: { duration: 0.22, ease },
            }
      }
      whileTap={reduceMotion ? undefined : { scale: 0.99 }}
      style={{ transformPerspective: 900 }}
      className={`group relative isolate overflow-hidden rounded-2xl border border-[#F3D9DC] bg-white p-5 shadow-[0_12px_30px_-22px_rgba(122,10,30,0.45)] ${reduceMotion ? "transition-colors" : "transition-[border-color,box-shadow,transform] group-focus-within:-translate-y-2 group-focus-within:border-[#E7000B]/50 group-focus-within:shadow-[0_24px_46px_-27px_rgba(122,10,30,.48)]"}`}
    >
      <Link
        href={detailsHref}
        aria-label={`View donation request for ${request.recipientName}`}
        className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E7000B]"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-1 origin-left bg-[#7A0A1E] transition-transform duration-300 group-hover:translate-x-0 group-focus-within:translate-x-0 ${reduceMotion ? "translate-x-0" : "-translate-x-full"} motion-reduce:transition-none`}
      />
      <div className="pointer-events-none relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7A0A1E]">Blood needed</p>
            <h3 className="mt-1 text-lg font-semibold text-[#0F172A]">
              {request.recipientName}
            </h3>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FFE9EC] px-3 py-2 text-base font-bold text-[#7A0A1E] transition-colors duration-200 group-hover:bg-[#7A0A1E] group-hover:text-white group-focus-within:bg-[#7A0A1E] group-focus-within:text-white motion-reduce:transition-none">
            <Droplet
              className="h-5 w-5 fill-[#E7000B]/15 group-hover:fill-white group-focus-within:fill-white group-hover:animate-bounce group-focus-within:animate-bounce motion-reduce:animate-none"
              aria-hidden="true"
            />
            {request.bloodGroup}
          </span>
        </div>
        <p className="mt-5 flex items-center gap-2 text-sm text-slate-600">
          <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {request.recipientUpazila}, {request.recipientDistrict}
        </p>
        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {formatDonationDate(request.donationDate)}{" "}
          <span aria-hidden="true">·</span> {request.donationTime}
        </p>
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none relative z-10 mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-[#0F172A] transition-colors group-hover:border-[#7A0A1E] group-hover:bg-[#7A0A1E] group-hover:text-white group-focus-within:border-[#7A0A1E] group-focus-within:bg-[#7A0A1E] group-focus-within:text-white motion-reduce:transition-none"
      >
        View request
        <ArrowRight
          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-focus-within:translate-x-1 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 320 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-3 left-5 z-0 h-6 w-[calc(100%-2.5rem)]"
      >
        <motion.path
          d="M1 12h66l12-8 12 16 12-20 13 18 10-6h182"
          fill="none"
          stroke="#E7000B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: reduceMotion || active ? 1 : 0,
            opacity: reduceMotion ? 0.12 : active ? 0.38 : 0,
          }}
          transition={{ duration: reduceMotion ? 0 : 0.42, ease }}
        />
      </svg>
    </motion.article>
  );
}

function HowStepCard({
  step,
  index,
  progress,
  reduceMotion,
  mobile = false,
  onCardHover,
}: {
  step: (typeof howSteps)[number];
  index: number;
  progress: MotionValue<number>;
  reduceMotion: boolean;
  mobile?: boolean;
  onCardHover: (index: number | null) => void;
}) {
  const threshold = [0.2, 0.49, 0.77][index];
  const revealStart = Math.max(0, threshold - 0.14);
  const cardOpacity = useTransform(progress, [revealStart, threshold], [0, 1]);
  const cardY = useTransform(
    progress,
    [revealStart, threshold],
    [mobile ? 0 : 18, 0],
  );
  const iconColor = useTransform(
    progress,
    [Math.max(0, threshold - 0.06), threshold],
    ["#A89599", "#7A0A1E"],
  );

  return (
    <motion.article
      style={{
        ...(reduceMotion ? {} : { opacity: cardOpacity, y: cardY }),
      }}
      onHoverStart={() => {
        if (!reduceMotion) onCardHover(index);
      }}
      onHoverEnd={() => onCardHover(null)}
      onFocus={() => {
        if (!reduceMotion) onCardHover(index);
      }}
      onBlur={() => onCardHover(null)}
      whileHover={{ y: reduceMotion ? 0 : -3 }}
      className={`relative rounded-2xl border border-[#E7D9DC] bg-white p-4 shadow-[0_16px_42px_-30px_rgba(122,10,30,0.32)] sm:p-5 ${mobile ? "h-[210px]" : "mx-2 h-full min-h-[210px]"}`}
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-3xl font-bold leading-none tracking-tight text-[#7A0A1E]">
          {step.number}
        </span>
        <motion.span
          style={{ color: reduceMotion ? "#7A0A1E" : iconColor }}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFE9EC]"
        >
          {step.icon}
        </motion.span>
      </div>
      <h3 className="mt-3 text-base font-semibold text-[#0F172A] sm:text-lg">
        {step.title}
      </h3>
      <p className="mt-1.5 text-sm leading-5 text-slate-600">{step.text}</p>
    </motion.article>
  );
}

function TransfusionScene({
  progress,
  reduceMotion,
  hoveredStep,
  mobile = false,
}: {
  progress: MotionValue<number>;
  reduceMotion: boolean;
  hoveredStep: number | null;
  mobile?: boolean;
}) {
  const nodeOne = useTransform(progress, [0.14, 0.23], [0, 1]);
  const nodeTwo = useTransform(progress, [0.43, 0.52], [0, 1]);
  const nodeThree = useTransform(progress, [0.71, 0.8], [0, 1]);
  const tubePath = mobile
    ? "M36 72 V265 V487 V709 V856"
    : "M112.5 37.5 H1087.5";
  const points = mobile
    ? [
        { x: 36, y: 72 },
        { x: 36, y: 265 },
        { x: 36, y: 487 },
        { x: 36, y: 709 },
        { x: 36, y: 856 },
      ]
    : [
        { x: 112.5, y: 37.5 },
        { x: 200, y: 37.5 },
        { x: 600, y: 37.5 },
        { x: 1000, y: 37.5 },
        { x: 1087.5, y: 37.5 },
      ];

  return (
    <svg
      aria-hidden="true"
      viewBox={mobile ? "0 0 390 964" : "0 0 1200 104"}
      preserveAspectRatio="none"
      className={`pointer-events-none ${mobile ? "absolute inset-0 h-full w-full" : "block h-auto w-full"}`}
    >
      <path
        d={tubePath}
        fill="none"
        stroke="#F6DCE0"
        strokeWidth={mobile ? 15 : 22}
        strokeLinecap="round"
      />
      <path
        d={tubePath}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={mobile ? 9 : 14}
        strokeLinecap="round"
      />
      <motion.path
        d={tubePath}
        fill="none"
        stroke="#E7000B"
        strokeWidth={mobile ? 6 : 8}
        strokeLinecap="round"
        initial={false}
        style={{ pathLength: reduceMotion ? 1 : progress }}
      />
      {[0, 1, 2].map((index) => {
        const x = mobile ? 36 : [200, 600, 1000][index];
        const y = mobile ? [265, 487, 709][index] : 37.5;
        const fill = [nodeOne, nodeTwo, nodeThree][index];
        return (
          <g key={`step-node-${index}`}>
            {!mobile && (
              <path d={`M${x} ${y + 9}V104`} stroke="#D7A6AE" strokeWidth="2" />
            )}
            {mobile && (
              <path d={`M${x} ${y}h12`} stroke="#D7A6AE" strokeWidth="2" />
            )}
            <circle
              cx={x}
              cy={y}
              r="12"
              fill="#FFFFFF"
              stroke="#E7B9C0"
              strokeWidth="3"
            />
            <motion.circle
              cx={x}
              cy={y}
              r="8"
              fill="#E7000B"
              style={{ opacity: reduceMotion ? 1 : fill }}
            />
            <LocalFlowPulse
              progress={progress}
              x={x}
              y={y}
              threshold={[0.2, 0.49, 0.77][index]}
              active={hoveredStep === index && !reduceMotion}
              vertical={mobile}
            />
          </g>
        );
      })}
      {!reduceMotion &&
        [0, 0.12, 0.24, 0.36].map((offset, index) => (
          <FlowCell
            key={`flow-cell-${index}`}
            progress={progress}
            points={points}
            offset={offset}
          />
        ))}
    </svg>
  );
}

function ParticipantBadge({
  label,
  icon,
  position,
  reduceMotion,
  pulse = false,
}: {
  label: string;
  icon: ReactNode;
  position: "desktop-left" | "desktop-right" | "mobile-top" | "mobile-bottom";
  reduceMotion: boolean;
  pulse?: boolean;
}) {
  const mobile = position.startsWith("mobile");
  const positionClass = {
    "desktop-left": "left-0 top-0 w-36",
    "desktop-right": "right-0 top-0 w-36",
    "mobile-top": "left-[calc(9.2308%_-_36px)] top-0 w-[72px]",
    "mobile-bottom": "bottom-[14px] left-[calc(9.2308%_-_36px)] w-[72px]",
  }[position];

  return (
    <div
      aria-hidden="true"
      className={`absolute z-10 flex flex-col items-center ${positionClass}`}
    >
      <motion.span
        animate={
          pulse && !reduceMotion ? { scale: [1, 1.06, 1] } : { scale: 1 }
        }
        transition={{
          duration: 1.3,
          repeat: pulse && !reduceMotion ? Infinity : 0,
          ease: "easeInOut",
        }}
        className={`grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full bg-[#FFE9EC] text-[#7A0A1E] ${mobile ? "" : "mx-auto"}`}
      >
        {icon}
      </motion.span>
      <span className="mt-1.5 text-center text-xs font-semibold leading-4 text-[#7A0A1E]">
        {label}
      </span>
    </div>
  );
}

function LocalFlowPulse({
  progress,
  x,
  y,
  threshold,
  active,
  vertical,
}: {
  progress: MotionValue<number>;
  x: number;
  y: number;
  threshold: number;
  active: boolean;
  vertical: boolean;
}) {
  const visible = useTransform(
    progress,
    [Math.max(0, threshold - 0.08), threshold],
    [0, 1],
  );
  return (
    <motion.circle
      cx={x}
      cy={y}
      r="4"
      fill="#7A0A1E"
      initial={false}
      animate={
        active
          ? vertical
            ? { cy: [y - 34, y + 34, y - 34] }
            : { cx: [x - 34, x + 34, x - 34] }
          : vertical
            ? { cy: y }
            : { cx: x }
      }
      transition={
        active
          ? { duration: 0.65, repeat: Infinity, ease: "linear" }
          : { duration: 0.15 }
      }
      style={{ opacity: active ? visible : 0 }}
    />
  );
}

function FlowCell({
  progress,
  points,
  offset,
}: {
  progress: MotionValue<number>;
  points: { x: number; y: number }[];
  offset: number;
}) {
  const position = useTransform(progress, (value) =>
    Math.max(0, Math.min(1, value - offset)),
  );
  const x = useTransform(
    position,
    [0, 0.25, 0.5, 0.75, 1],
    points.map((point) => point.x),
  );
  const y = useTransform(
    position,
    [0, 0.25, 0.5, 0.75, 1],
    points.map((point) => point.y),
  );
  const opacity = useTransform(
    progress,
    [offset, Math.min(1, offset + 0.08)],
    [0, 0.82],
  );
  return (
    <motion.circle
      cx="0"
      cy="0"
      r="4"
      fill="#7A0A1E"
      style={{ x, y, opacity }}
    />
  );
}

function ProcessCardStack({ reduceMotion }: { reduceMotion: boolean }) {
  const stackElementRef = useRef<HTMLOListElement | null>(null);
  const [touchLayout, setTouchLayout] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [stageWidth, setStageWidth] = useState(0);
  const stackLayout = !reduceMotion && !touchLayout;
  const steps = [
    {
      number: "1",
      icon: <ClipboardCheck className="h-6 w-6" />,
      title: "Register",
      text: "Share your details with the donation centre when you arrive.",
    },
    {
      number: "2",
      icon: <ShieldCheck className="h-6 w-6" />,
      title: "Get screened",
      text: "The centre's healthcare staff will check your eligibility.",
    },
    {
      number: "3",
      icon: <Droplet className="h-6 w-6" />,
      title: "Donate safely",
      text: "Follow the instructions of trained staff throughout donation.",
    },
    {
      number: "4",
      icon: <Heart className="h-6 w-6" />,
      title: "Rest and recover",
      text: "Take the refreshments and aftercare guidance offered by staff.",
    },
  ];

  useEffect(() => {
    const query = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => {
      setTouchLayout(query.matches);
      if (query.matches) setExpanded(false);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = stackElementRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setStageWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const leaveStack = (relatedTarget: EventTarget | null) => {
    if (
      relatedTarget instanceof Node &&
      stackElementRef.current?.contains(relatedTarget)
    ) {
      return;
    }
    setExpanded(false);
    setActiveCard(null);
  };

  return (
    <motion.ol
      ref={stackElementRef}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={sectionViewport}
      onPointerEnter={(event) => {
        if (stackLayout && event.pointerType === "mouse") setExpanded(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") leaveStack(event.relatedTarget);
      }}
      onFocusCapture={() => {
        if (stackLayout) setExpanded(true);
      }}
      onBlurCapture={(event) => leaveStack(event.relatedTarget)}
      className={
        reduceMotion
          ? "relative grid grid-cols-1 gap-3 sm:grid-cols-2"
          : touchLayout
            ? "relative grid grid-cols-1 gap-3 py-2"
            : "relative h-[460px] w-full"
      }
      aria-label="Four steps in the donation process"
    >
      {steps.map((step, index) => (
        <ProcessStep
          key={step.number}
          {...step}
          index={index}
          stageWidth={stageWidth}
          stackLayout={stackLayout}
          touchLayout={touchLayout}
          expanded={expanded}
          active={activeCard === index}
          dimmed={activeCard !== null && activeCard !== index}
          onFocusCard={() => {
            if (stackLayout) {
              setExpanded(true);
              setActiveCard(index);
            }
          }}
          onHoverStart={() => {
            if (stackLayout) setActiveCard(index);
          }}
          onHoverEnd={() =>
            setActiveCard((current) => (current === index ? null : current))
          }
        />
      ))}
    </motion.ol>
  );
}

function ProcessStep({
  number,
  icon,
  title,
  text,
  index,
  stageWidth,
  stackLayout,
  touchLayout,
  expanded,
  active,
  dimmed,
  onFocusCard,
  onHoverStart,
  onHoverEnd,
}: {
  number: string;
  icon: ReactNode;
  title: string;
  text: string;
  index: number;
  stageWidth: number;
  stackLayout: boolean;
  touchLayout: boolean;
  expanded: boolean;
  active: boolean;
  dimmed: boolean;
  onFocusCard: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
}) {
  const stackedX = [0, 3, 7, 11][index];
  const stackedY = [0, -3, -6, -9][index];
  const stackedRotation = [-6, -2, 2, 6][index];
  const gridX = stageWidth / 4 + 4;
  const gridY = 115;
  const reducedMotion = useReducedMotion();

  return (
    <motion.li
      tabIndex={0}
      role="group"
      aria-label={`Step ${number}: ${title}`}
      onFocus={onFocusCard}
      onHoverStart={onHoverStart}
      onHoverEnd={onHoverEnd}
      animate={
        stackLayout && stageWidth > 0
          ? {
              x: expanded ? (index % 2 === 0 ? -gridX : gridX) : stackedX,
              y: expanded ? (index < 2 ? -gridY : gridY) : stackedY,
              rotate: expanded ? 0 : stackedRotation,
              width: expanded
                ? Math.max(0, stageWidth / 2 - 8)
                : Math.min(stageWidth, 464),
              zIndex: expanded ? (active ? 50 : 10 + index) : 40 - index * 5,
              opacity: dimmed ? 0.58 : 1,
            }
          : undefined
      }
      whileHover={
        stackLayout
          ? {
              y: expanded ? (index < 2 ? -gridY : gridY) - 8 : stackedY - 8,
              rotate: 0,
              zIndex: 50,
              borderColor: "#7A0A1E",
              boxShadow: "0 18px 42px -18px rgba(122,10,30,0.36)",
              opacity: 1,
            }
          : undefined
      }
      whileFocus={
        stackLayout
          ? {
              rotate: 0,
              zIndex: 50,
              borderColor: "#7A0A1E",
              boxShadow: "0 18px 42px -18px rgba(122,10,30,0.36)",
              opacity: 1,
            }
          : undefined
      }
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 260, damping: 25, mass: 0.7 }
      }
      style={
        touchLayout
          ? { zIndex: 10 + index }
          : stackLayout
            ? undefined
            : { zIndex: 10 + index }
      }
      className={`rounded-2xl border border-[#E8DADD] bg-white p-5 shadow-[0_12px_34px_-24px_rgba(122,10,30,0.25)] outline-none focus-visible:ring-2 focus-visible:ring-[#7A0A1E] focus-visible:ring-offset-2 ${touchLayout ? "sticky top-20 min-h-[12rem]" : stackLayout ? "absolute left-1/2 top-1/2 h-[210px] w-[min(100%,29rem)] -translate-x-1/2 -translate-y-1/2" : "relative min-h-[12rem]"}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-4xl font-bold leading-none tracking-tight text-[#7A0A1E]">
          {number.padStart(2, "0")}
        </span>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#FFE9EC] text-[#7A0A1E]">
          {icon}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-semibold text-[#0F172A]">{title}</h3>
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
      whileInView={{ borderColor: "rgba(255,255,255,0.3)" }}
      viewport={sectionViewport}
      transition={{ duration: 0.65, ease }}
      className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-sm"
    >
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#FFD7DD]">
        {icon}
      </span>
      <p className="mt-5 text-3xl font-bold tracking-tight text-white">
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
      <p className="mt-1 text-sm text-white/75">{label}</p>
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

function DonorCard({
  donor,
  reduceMotion,
}: {
  donor: PublicDonor;
  reduceMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hovered || focused;
  const x = useSpring(0, { stiffness: 180, damping: 24, mass: 0.55 });
  const y = useSpring(0, { stiffness: 180, damping: 24, mass: 0.55 });
  const velocityX = useVelocity(x);
  const velocityY = useVelocity(y);
  const spotlightX = useSpring(0, { stiffness: 160, damping: 26, mass: 0.5 });
  const spotlightY = useSpring(0, { stiffness: 160, damping: 26, mass: 0.5 });
  const rotateX = useTransform([y, velocityY], (values: number[]) =>
    Math.max(-6, Math.min(6, -values[0] * 4.5 - values[1] * 0.12)),
  );
  const rotateY = useTransform([x, velocityX], (values: number[]) =>
    Math.max(-6, Math.min(6, values[0] * 4.5 + values[1] * 0.12)),
  );

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || reduceMotion) return;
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
    <Link
      href={`/search?donorId=${encodeURIComponent(donor.id)}`}
      aria-label={`View ${donor.name}'s donor details`}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-2"
    >
      <motion.article
        variants={reduceMotion ? staticReveal : reveal}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        whileHover={
          reduceMotion
            ? undefined
            : {
                y: -8,
                borderColor: "#F5C9CE",
                boxShadow: "0 24px 46px -27px rgba(122,10,30,.42)",
              }
        }
        whileTap={reduceMotion ? undefined : { scale: 0.99 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease }}
        className={`relative flex items-center gap-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${reduceMotion ? "transition-colors" : "transition-[border-color,box-shadow,transform] group-focus-visible:-translate-y-2 group-focus-visible:border-[#F5C9CE] group-focus-visible:shadow-[0_24px_46px_-27px_rgba(122,10,30,.42)]"}`}
      >
        <motion.span
          aria-hidden="true"
          style={{ x: spotlightX, y: spotlightY }}
          className="pointer-events-none absolute left-0 top-0 z-0 h-32 w-32 rounded-full bg-[#FEE2E2]/70 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-70 group-focus-visible:opacity-70 motion-reduce:transition-none"
        />
        <div className="relative h-14 w-14 shrink-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 56 56"
            className="pointer-events-none absolute -inset-1 h-16 w-16 -rotate-90 overflow-visible"
          >
            <motion.circle
              cx="28"
              cy="28"
              r="26"
              fill="none"
              stroke={active ? "#7A0A1E" : "#E7000B"}
              strokeWidth="2"
              initial={false}
              animate={{
                pathLength: reduceMotion ? 1 : active ? 1 : 0,
                opacity: reduceMotion ? (active ? 0.9 : 0.3) : active ? 1 : 0,
              }}
              transition={{ duration: reduceMotion ? 0 : 0.42, ease }}
            />
          </svg>
          <div className="relative h-full w-full overflow-hidden rounded-full border border-slate-200 bg-[#FFE9EC]">
            {donor.image ? (
              <motion.img
                src={donor.image}
                alt=""
                initial={reduceMotion ? false : { scale: 1.16, opacity: 0.75 }}
                whileInView={
                  reduceMotion ? undefined : { scale: 1, opacity: 1 }
                }
                viewport={sectionViewport}
                transition={{ duration: reduceMotion ? 0 : 0.75, ease }}
                className="h-full w-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-full w-full place-items-center text-lg font-semibold text-[#7A0A1E]"
              >
                {donor.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
        </div>
        <div className="relative z-10 min-w-0 flex-1">
          <h3 className="truncate font-semibold text-[#0F172A]">
            {donor.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {[donor.upazila, donor.district].filter(Boolean).join(", ") ||
              "Location not provided"}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
            <motion.span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#059669]"
              animate={
                reduceMotion
                  ? undefined
                  : { scale: [1, 1.35, 1], opacity: [0.75, 1, 0.75] }
              }
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            Available to donate
          </p>
        </div>
        {donor.bloodGroup && (
          <motion.span
            animate={{ scale: reduceMotion ? 1 : active ? 1.06 : 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease }}
            className={`rounded-md px-2.5 py-1.5 text-sm font-bold transition-colors motion-reduce:transition-none ${active ? "bg-[#7A0A1E] text-white" : "bg-[#FFE9EC] text-[#7A0A1E]"}`}
          >
            {donor.bloodGroup}
          </motion.span>
        )}
      </motion.article>
    </Link>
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
      className="relative isolate overflow-hidden bg-[#E7000B] px-5 py-16 text-white sm:px-8 md:py-20"
      aria-labelledby="join-donors-title"
    >
      <motion.div
        aria-hidden="true"
        style={parallaxEnabled ? { y: parallaxY } : { y: 0 }}
        className="pointer-events-none absolute -right-12 -top-24 z-0 h-72 w-72 rounded-full border border-white/20 sm:right-12"
      />
      <motion.div
        aria-hidden="true"
        style={parallaxEnabled ? { y: secondaryParallaxY } : { y: 0 }}
        className="pointer-events-none absolute -bottom-36 left-[8%] z-0 h-64 w-64 rounded-full border border-white/15"
      />
      <motion.div
        variants={staggeredReveal}
        className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="max-w-2xl">
          <motion.p
            variants={reveal}
            className="text-sm font-semibold text-[#FFE9EC]"
          >
            Be there when it matters
          </motion.p>
          <motion.h2
            variants={reveal}
            id="join-donors-title"
            className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
          >
            Become part of a community that gives hope.
          </motion.h2>
          <motion.p
            variants={reveal}
            className="mt-2 text-sm leading-6 text-white/85"
          >
            Create a donor profile and let people find you when they need your
            blood group.
          </motion.p>
        </div>
        <MagneticLink href="/register">
          <motion.span
            whileHover={
              reduceMotion ? undefined : { scale: [1, 1.18, 0.96, 1.12] }
            }
            transition={{ duration: 0.45, ease }}
            className="inline-flex text-[#E7000B]"
            aria-hidden="true"
          >
            <Heart className="h-4 w-4 fill-[#E7000B]/15" />
          </motion.span>
          Become a donor{" "}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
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
        className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#7A0A1E] shadow-lg transition-colors hover:bg-[#FFE9EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#E7000B] motion-reduce:transition-none"
      >
        {children}
      </Link>
    </motion.span>
  );
}

function Faq({
  icon,
  question,
  answer,
  open,
  onToggle,
}: {
  icon: ReactNode;
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={reveal}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease }}
      className={`group rounded-2xl border border-[#F3D9DC] border-l-4 bg-white p-5 shadow-[0_12px_30px_-24px_rgba(122,10,30,0.35)] transition-[border-color,box-shadow] duration-200 sm:p-6 ${open ? "border-l-[#7A0A1E] shadow-[0_18px_38px_-22px_rgba(122,10,30,0.27)]" : "border-l-transparent"}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-5 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#21151A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7000B] focus-visible:ring-offset-4 focus-visible:ring-offset-white"
      >
        <span className="flex min-w-0 items-center gap-4">
          <motion.span
            whileHover={reduceMotion ? undefined : { scale: 1.12 }}
            transition={{ duration: 0.18 }}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${open ? "bg-[#FFE9EC] text-[#7A0A1E]" : "bg-[#FFF4F5] text-[#7A0A1E] group-hover:bg-[#FFE9EC]"}`}
          >
            {icon}
          </motion.span>
          <span className="leading-6">{question}</span>
        </span>
        <motion.span
          animate={{
            rotate: open ? 45 : 0,
            backgroundColor: open ? "#7A0A1E" : "#FFE9EC",
            color: open ? "#FFFFFF" : "#7A0A1E",
          }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease }}
          whileTap={reduceMotion ? undefined : { scaleX: 1.18, scaleY: 0.82 }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl font-normal"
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
            transition={{ duration: reduceMotion ? 0 : 0.3, ease }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-2 pl-[3.75rem] pr-6 pt-4 text-sm leading-6 text-[#68434A]">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function CardSkeleton({ count }: { count: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <div
      className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading requests"
    >
      {Array.from({ length: count }, (_, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0.55 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28 }}
          className="relative h-48 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
        >
          {!reduceMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ x: "-110%" }}
              animate={{ x: "110%" }}
              transition={{
                duration: 1.45,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent"
            />
          )}
        </motion.div>
      ))}
    </div>
  );
}

function DonorSkeleton() {
  const reduceMotion = useReducedMotion();
  return (
    <div
      className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading donors"
    >
      {[0, 1, 2].map((item) => (
        <motion.div
          key={item}
          initial={{ opacity: 0.55 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28 }}
          className="relative h-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
        >
          {!reduceMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ x: "-110%" }}
              animate={{ x: "110%" }}
              transition={{
                duration: 1.45,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent"
            />
          )}
        </motion.div>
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
              className="group relative text-sm text-slate-600 transition-colors hover:text-[#7A0A1E]"
            >
              {label}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-0 bg-[#E7000B] transition-[width] duration-300 group-hover:w-full"
              />
            </Link>
          </motion.li>
        ))}
      </motion.ul>
    </motion.div>
  );
}
