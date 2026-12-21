import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, ClipboardList, HeartHandshake, House, UserRound } from "lucide-react";
import { requireRoles } from "@/lib/route-access";
import { DonorDashboardOverview } from "@/components/dashboard/DonorDashboardPages";

export default async function DashboardPage() {
  const session = await requireRoles(["donor", "volunteer", "admin"]);
  const role = session.user.role;

  if (role === "admin") {
    redirect("/admin/dashboard");
  }

  if (role === "donor") {
    return <DonorDashboardOverview name={session.user.name || "Donor"} />;
  }

  const isVolunteer = role === "volunteer";
  const links = [
    ...(isVolunteer ? [{
      href: "/dashboard/all-blood-donation-request",
      label: "Donation requests",
      description: "View and update donation request statuses.",
      icon: ClipboardList,
    }] : []),
    {
      href: "/profile",
      label: "My profile",
      description: "Review your contact and donation information.",
      icon: UserRound,
    },
    {
      href: "/",
      label: "RedLink home",
      description: "Return to the RedLink community home page.",
      icon: House,
    },
  ];

  return (
    <main className="min-h-screen bg-[#F7F8FA] px-4 py-8 text-[#0F172A] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#DC2626]">
              {isVolunteer ? "Volunteer workspace" : "Donor workspace"}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome, {session.user.name || "RedLink member"}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Choose a link for your account and role.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold capitalize text-[#B91C1C]">
            <HeartHandshake className="h-4 w-4" />
            {role}
          </span>
        </div>

        <nav
          aria-label={`${role} dashboard links`}
          className="mt-7 grid gap-3 sm:grid-cols-2"
        >
          {links.map(({ href, label, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#FECACA] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/40"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                  <Icon className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-[#DC2626]" />
              </div>
              <h2 className="mt-5 font-semibold">{label}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {description}
              </p>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
