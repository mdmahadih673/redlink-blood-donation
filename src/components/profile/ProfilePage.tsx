"use client";

import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Droplets,
  LoaderCircle,
  MapPin,
  Pencil,
  ShieldCheck,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { BLOOD_GROUPS, DISTRICTS } from "@/lib/locations";
import type { EditableProfile, Profile } from "@/types/user";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10 disabled:bg-slate-50 disabled:text-slate-500";

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(date);
}

function titleCase(value: string | null | undefined): string {
  return value
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : "Not recorded";
}

export interface ProfilePageProps {
  isPending: boolean;
  sessionError?: Error | null;
  profile: Profile | null;
  draft: EditableProfile | null;
  saving: boolean;
  avatarPreview: string | null;
  isEditing: boolean;
  changed: boolean;
  valid: boolean;
  availableUpazilas: readonly string[];
  onRetry: () => void;
  onBack: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onAvatarFileChange: (file: File | null) => void;
  onNameChange: (value: string) => void;
  onBloodGroupChange: (value: Profile["bloodGroup"]) => void;
  onDistrictChange: (value: string) => void;
  onUpazilaChange: (value: string) => void;
  onLastDonationDateChange: (value: string) => void;
  onTemporaryDeferralChange: (value: string) => void;
  onDonationAvailabilityChange: (value: boolean) => void;
  onMedicalHistoryChange: (value: string) => void;
  onEmergencyContactChange: (value: string) => void;
}

const sectionVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

export default function ProfilePage(props: ProfilePageProps) {
  const reduceMotion = useReducedMotion();
  const {
    isPending,
    sessionError,
    profile,
    draft,
    saving,
    avatarPreview,
    isEditing,
    changed,
    valid,
    availableUpazilas,
    onRetry,
    onBack,
    onEdit,
    onCancel,
    onSave,
    onAvatarFileChange,
    onNameChange,
    onBloodGroupChange,
    onDistrictChange,
    onUpazilaChange,
    onLastDonationDateChange,
    onTemporaryDeferralChange,
    onDonationAvailabilityChange,
    onMedicalHistoryChange,
    onEmergencyContactChange,
  } = props;

  if (isPending) {
    return (
      <main className="min-h-screen bg-[#F7F8FA] px-4 py-8 sm:px-6"><SkeletonRegion label="Loading profile" className="mx-auto max-w-6xl"><Skeleton className="h-7 w-48" /><div className="mt-5 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5"><Skeleton className="h-20 w-20 rounded-full" /><div className="flex-1"><Skeleton className="h-5 w-48" /><Skeleton className="mt-3 h-3 w-64 max-w-full" /></div></div><div className="mt-4 grid gap-3 md:grid-cols-2"><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div></SkeletonRegion></main>
    );
  }

  if (sessionError || !profile || !draft) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F7F8FA] px-5">
        <section className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-[0_12px_35px_-24px_rgba(15,23,42,.32)]">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-lg font-bold text-[#0F172A]">
            Profile unavailable
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {sessionError?.message || "Sign in to view your profile."}
          </p>
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              onClick={onRetry}
              className="rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] active:scale-[.98]"
            >
              Try again
            </button>
            <Link
              href="/login"
              className="text-sm font-semibold text-[#DC2626] hover:text-[#B91C1C]"
            >
              Sign in
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <main className="min-h-screen bg-[#F7F8FA] px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
        className="mx-auto max-w-6xl"
      >
        <ProfilePageHeading
          isEditing={isEditing}
          saving={saving}
          changed={changed}
          valid={valid}
          onBack={onBack}
          onEdit={onEdit}
          onCancel={onCancel}
          onSave={onSave}
        />

        <ProfileHeader profile={profile} />

        <AnimatePresence mode="wait" initial={false}>
          {isEditing ? (
            <motion.div
              key="edit"
              variants={sectionVariants}
              initial={reduceMotion ? false : "hidden"}
              animate="visible"
              exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
              transition={transition}
            >
              <ProfileEditForm
                profile={profile}
                draft={draft}
                saving={saving}
                avatarPreview={avatarPreview || profile.image || null}
                onAvatarFileChange={onAvatarFileChange}
                availableUpazilas={availableUpazilas}
                onNameChange={onNameChange}
                onBloodGroupChange={onBloodGroupChange}
                onDistrictChange={onDistrictChange}
                onUpazilaChange={onUpazilaChange}
                onLastDonationDateChange={onLastDonationDateChange}
                onTemporaryDeferralChange={onTemporaryDeferralChange}
                onDonationAvailabilityChange={onDonationAvailabilityChange}
                onMedicalHistoryChange={onMedicalHistoryChange}
                onEmergencyContactChange={onEmergencyContactChange}
              />
            </motion.div>
          ) : (
            <motion.div
              key="view"
              variants={sectionVariants}
              initial={reduceMotion ? false : "hidden"}
              animate="visible"
              exit={reduceMotion ? undefined : { opacity: 0, y: 5 }}
              transition={transition}
            >
              <ProfileView profile={profile} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </main>
  );
}

function ProfilePageHeading({
  isEditing,
  saving,
  changed,
  valid,
  onBack,
  onEdit,
  onCancel,
  onSave,
}: Pick<
  ProfilePageProps,
  | "isEditing"
  | "saving"
  | "changed"
  | "valid"
  | "onBack"
  | "onEdit"
  | "onCancel"
  | "onSave"
>) {
  return (
    <header className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A] active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
            Your profile
          </h1>
          <p className="text-xs text-slate-500">
            Your account and donor details
          </p>
        </div>
      </div>
      {!isEditing ? (
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#DC2626] px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B91C1C] active:scale-[.98]"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit profile
        </button>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!changed || !valid || saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#DC2626] px-3.5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}Save
            changes
          </button>
        </div>
      )}
    </header>
  );
}

function ProfileHeader({ profile }: { profile: Profile }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      whileHover={reduceMotion ? undefined : { y: -1 }}
      transition={{ duration: 0.18 }}
      className="mb-3 flex flex-col gap-3 rounded-2xl border border-[#FECACA] bg-white p-4 shadow-[0_8px_25px_-22px_rgba(15,23,42,.45)] sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="relative grid h-[60px] w-[60px] shrink-0 place-items-center overflow-hidden rounded-xl border border-[#FECACA] bg-[#FEF2F2] sm:h-16 sm:w-16">
          {profile.image ? (
            <Image
              src={profile.image}
              alt={`${profile.name} profile`}
              fill
              sizes="(max-width: 640px) 60px, 64px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <UserRound className="h-7 w-7 text-[#DC2626]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-bold text-[#0F172A] sm:text-xl">
              {profile.name}
            </h2>
            <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-xs font-semibold text-[#B91C1C]">
              {titleCase(profile.role)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm text-slate-500">
            {profile.email}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold ${profile.status === "active" ? "bg-emerald-50 text-emerald-700" : profile.status === "blocked" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${profile.status === "active" ? "bg-emerald-500" : profile.status === "blocked" ? "bg-rose-500" : "bg-slate-400"}`}
              />
              {titleCase(profile.status)}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${profile.bloodGroup ? "bg-[#DC2626] text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {profile.bloodGroup ? <Droplets className="h-3 w-3" /> : null}
              {profile.bloodGroup || "Blood group not recorded"}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:ml-auto sm:border-0 sm:pt-0">
        <CalendarDays className="h-4 w-4 text-[#DC2626]" />
        <span>
          Joined{" "}
          <strong className="font-semibold text-slate-700">
            {formatDate(profile.createdAt)}
          </strong>
        </span>
      </div>
    </motion.section>
  );
}

function SectionCard({
  title,
  icon,
  children,
  className = "",
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      whileHover={reduceMotion ? undefined : { y: -1 }}
      transition={{ duration: 0.18 }}
      className={`rounded-xl border border-slate-200/90 bg-white p-4 shadow-[0_6px_20px_-20px_rgba(15,23,42,.45)] transition-shadow hover:shadow-[0_10px_25px_-20px_rgba(15,23,42,.5)] sm:p-4 ${className}`}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
          {icon}
        </span>
        <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
      </div>
      {children}
    </motion.section>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50/80 px-3 py-2.5">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 break-words text-sm font-semibold leading-5 text-slate-800">
        {value || "Not provided"}
      </p>
    </div>
  );
}

export function ProfileView({ profile }: { profile: Profile }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <SectionCard
        title="Personal information"
        icon={<UserRound className="h-4 w-4" />}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <InfoItem label="Full name" value={profile.name} />
          <InfoItem label="Email address" value={profile.email} />
        </div>
      </SectionCard>
      <SectionCard
        title="Donation information"
        icon={<Droplets className="h-4 w-4" />}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <InfoItem
            label="Blood group"
            value={profile.bloodGroup ?? "Not recorded"}
          />
          <InfoItem
            label="Donation availability"
            value={
              profile.donationAvailability == null
                ? "Not recorded"
                : profile.donationAvailability
                  ? "Available"
                  : "Unavailable"
            }
          />
          <InfoItem
            label="District"
            value={profile.district ?? "Not recorded"}
          />
          <InfoItem label="Upazila" value={profile.upazila ?? "Not recorded"} />
          <InfoItem
            label="Last donation"
            value={
              profile.lastDonationDate === undefined
                ? "Not recorded"
                : profile.lastDonationDate
                  ? formatDate(profile.lastDonationDate)
                  : "Never donated"
            }
          />
          <InfoItem
            label="Temporary deferral"
            value={
              profile.temporaryDeferralUntil === undefined
                ? "Not recorded"
                : profile.temporaryDeferralUntil
                  ? formatDate(profile.temporaryDeferralUntil)
                  : "None"
            }
          />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
          <MapPin className="h-3 w-3 shrink-0" />
          Availability is a preference, not medical eligibility.
        </p>
      </SectionCard>
      <SectionCard
        title="Medical & contact information"
        icon={<ShieldCheck className="h-4 w-4" />}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <InfoItem
            label="Medical history"
            value={
              profile.medicalHistory === undefined
                ? "Not recorded"
                : profile.medicalHistory || "Not provided"
            }
          />
          <InfoItem
            label="Emergency contact"
            value={
              profile.emergencyContact === undefined
                ? "Not recorded"
                : profile.emergencyContact || "Not provided"
            }
          />
        </div>
      </SectionCard>
      <SectionCard
        title="Account information"
        icon={<BadgeCheck className="h-4 w-4" />}
      >
        <div className="grid gap-2 sm:grid-cols-3">
          <InfoItem label="Role" value={titleCase(profile.role)} />
          <InfoItem label="Status" value={titleCase(profile.status)} />
          <InfoItem label="Joined" value={formatDate(profile.createdAt)} />
        </div>
      </SectionCard>
    </div>
  );
}

function ProfileEditForm({
  profile,
  draft,
  saving,
  avatarPreview,
  onAvatarFileChange,
  availableUpazilas,
  onNameChange,
  onBloodGroupChange,
  onDistrictChange,
  onUpazilaChange,
  onLastDonationDateChange,
  onTemporaryDeferralChange,
  onDonationAvailabilityChange,
  onMedicalHistoryChange,
  onEmergencyContactChange,
}: Pick<
  ProfilePageProps,
  | "profile"
  | "draft"
  | "saving"
  | "avatarPreview"
  | "onAvatarFileChange"
  | "availableUpazilas"
  | "onNameChange"
  | "onBloodGroupChange"
  | "onDistrictChange"
  | "onUpazilaChange"
  | "onLastDonationDateChange"
  | "onTemporaryDeferralChange"
  | "onDonationAvailabilityChange"
  | "onMedicalHistoryChange"
  | "onEmergencyContactChange"
>) {
  if (!profile || !draft) return null;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <SectionCard
        title="Personal information"
        icon={<UserRound className="h-4 w-4" />}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {avatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarPreview}
                alt="Avatar preview"
                className="h-14 w-14 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-500">
                <UserRound className="h-6 w-6" />
              </div>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              Change avatar
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                disabled={saving}
                onChange={(event) => {
                  onAvatarFileChange(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-slate-600">
            Full name
            <input
              className={inputClass}
              value={draft.name}
              disabled={saving}
              onChange={(event) => onNameChange(event.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Email address
            <input
              className={inputClass}
              value={profile.email}
              disabled
              readOnly
            />
            <span className="mt-1 block font-normal text-slate-500">
              Email cannot be changed here.
            </span>
          </label>
        </div>
      </SectionCard>
      <SectionCard
        title="Donation information"
        icon={<Droplets className="h-4 w-4" />}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-600">
            Blood group
            <select
              className={inputClass}
              value={draft.bloodGroup || ""}
              disabled={saving}
              onChange={(event) =>
                onBloodGroupChange(event.target.value as Profile["bloodGroup"])
              }
            >
              <option value="" disabled>
                Select blood group
              </option>
              {BLOOD_GROUPS.map((group) => (
                <option key={group}>{group}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            District
            <select
              className={inputClass}
              value={draft.district ?? ""}
              disabled={saving}
              onChange={(event) => onDistrictChange(event.target.value)}
            >
              <option value="" disabled>
                Select district
              </option>
              {DISTRICTS.map((district) => (
                <option key={district}>{district}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Upazila
            <select
              className={inputClass}
              value={draft.upazila ?? ""}
              disabled={saving || !draft.district}
              onChange={(event) => onUpazilaChange(event.target.value)}
            >
              <option value="" disabled>
                Select upazila
              </option>
              {availableUpazilas.map((upazila) => (
                <option key={upazila}>{upazila}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Last donation date
            <p className="mt-1 text-[11px] font-normal text-slate-500">
              {draft.lastDonationDate === undefined
                ? "Not recorded"
                : draft.lastDonationDate
                  ? formatDate(draft.lastDonationDate)
                  : "Never donated"}
            </p>
            <input
              type="date"
              className={inputClass}
              value={draft.lastDonationDate?.slice(0, 10) ?? ""}
              disabled={saving}
              onChange={(event) => onLastDonationDateChange(event.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Temporary deferral <span className="font-normal">(optional)</span>
            <input
              type="date"
              className={inputClass}
              value={draft.temporaryDeferralUntil?.slice(0, 10) ?? ""}
              disabled={saving}
              onChange={(event) =>
                onTemporaryDeferralChange(event.target.value)
              }
            />
          </label>
          <label className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700">
            Available to donate
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#DC2626]"
              checked={draft.donationAvailability === true}
              onChange={(event) =>
                onDonationAvailabilityChange(event.target.checked)
              }
            />
          </label>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
          <MapPin className="h-3 w-3 shrink-0" />
          Availability is a preference, not medical eligibility.
        </p>
      </SectionCard>
      <SectionCard
        title="Medical & contact information"
        icon={<ShieldCheck className="h-4 w-4" />}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-600">
            Medical history <span className="font-normal">(optional)</span>
            <textarea
              className={`${inputClass} min-h-24 resize-y py-2.5`}
              value={draft.medicalHistory ?? ""}
              disabled={saving}
              maxLength={5000}
              onChange={(event) => onMedicalHistoryChange(event.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Emergency contact <span className="font-normal">(optional)</span>
            <input
              type="tel"
              className={inputClass}
              value={draft.emergencyContact ?? ""}
              disabled={saving}
              maxLength={100}
              onChange={(event) => onEmergencyContactChange(event.target.value)}
            />
          </label>
        </div>
      </SectionCard>
      <SectionCard
        title="Account information"
        icon={<BadgeCheck className="h-4 w-4" />}
      >
        <div className="grid gap-2 sm:grid-cols-3">
          <InfoItem label="Role" value={titleCase(profile.role)} />
          <InfoItem label="Status" value={titleCase(profile.status)} />
          <InfoItem label="Joined" value={formatDate(profile.createdAt)} />
        </div>
      </SectionCard>
    </div>
  );
}
