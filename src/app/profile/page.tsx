"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ProfilePageUI from "@/components/profile/ProfilePage";
import { authClient } from "@/lib/auth-client";
import { DISTRICT_UPAZILAS } from "@/lib/locations";
import type { EditableProfile, Profile } from "@/types/user";

function editable(profile: Profile): EditableProfile {
  return {
    name: profile.name,
    image: profile.image,
    bloodGroup: profile.bloodGroup,
    district: profile.district,
    upazila: profile.upazila,
    lastDonationDate: profile.lastDonationDate ?? null,
    donationAvailability: profile.donationAvailability ?? true,
    temporaryDeferralUntil: profile.temporaryDeferralUntil ?? null,
    medicalHistory: profile.medicalHistory ?? null,
    emergencyContact: profile.emergencyContact ?? null,
  };
}

function addCalendarMonths(value: string, months: number): Date {
  const date = new Date(value);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return date;
}

export default function Page() {
  const router = useRouter();
  const { data: session, isPending, error: sessionError, refetch } = authClient.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<EditableProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const sessionUser = session?.user as unknown as Profile | undefined;
  const sessionUserKey = sessionUser ? JSON.stringify(sessionUser) : null;
  useEffect(() => {
    const currentUser = sessionUserKey ? JSON.parse(sessionUserKey) as Profile : null;
    const current = currentUser ? { ...currentUser, createdAt: String(currentUser.createdAt) } : null;
    setProfile(current);
    setDraft(current ? editable(current) : null);
    if (!current) setIsEditing(false);
  }, [sessionUserKey]);

  const availableUpazilas = useMemo(() => draft ? DISTRICT_UPAZILAS[draft.district] ?? [] : [], [draft]);
  const changed = Boolean(profile && draft && JSON.stringify(editable(profile)) !== JSON.stringify(draft));
  const valid = Boolean(draft?.name.trim() && draft.name.trim().length >= 2 && draft.bloodGroup && draft.district && availableUpazilas.includes(draft.upazila));

  const cancelEdit = () => {
    if (profile) setDraft(editable(profile));
    setIsEditing(false);
  };

  const onImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !draft) return;
    if (!file.type.startsWith("image/")) { toast.error("Choose an image file."); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Profile image must be under 2MB."); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setDraft((current) => current ? { ...current, image: reader.result as string } : current); };
    reader.readAsDataURL(file);
  };

  const toggleDonationAvailability = (available: boolean) => {
    if (!draft) return;
    if (available && draft.lastDonationDate && new Date() < addCalendarMonths(draft.lastDonationDate, 3)) {
      toast.error("You can enable donation availability only after 3 months from your last donation date.");
      return;
    }
    setDraft({ ...draft, donationAvailability: available });
  };

  const changeLastDonationDate = (value: string) => {
    if (!draft) return;
    const lastDonationDate = value ? new Date(`${value}T00:00:00`).toISOString() : null;
    const needsDeferral = Boolean(lastDonationDate && new Date() < addCalendarMonths(lastDonationDate, 3));
    setDraft({ ...draft, lastDonationDate, donationAvailability: needsDeferral ? false : draft.donationAvailability });
  };

  const save = async () => {
    if (!draft || !changed || !valid) return;
    setSaving(true);
    try {
      const { error } = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/v1/users/me`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, name: draft.name.trim() }) }).then(async (response) => ({ error: response.ok ? null : new Error((await response.json().catch(() => null))?.message || "Your changes couldn't be saved.") }));
      if (error) throw new Error(error.message || "Your changes couldn't be saved.");
      await refetch();
      setIsEditing(false);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your changes couldn't be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfilePageUI
      isPending={isPending || Boolean(sessionUserKey && !profile)}
      sessionError={sessionError}
      profile={profile}
      draft={draft}
      saving={saving}
      isEditing={isEditing}
      changed={changed}
      valid={valid}
      availableUpazilas={availableUpazilas}
      onRetry={() => void refetch()}
      onBack={() => router.back()}
      onEdit={() => { if (profile) setDraft(editable(profile)); setIsEditing(true); }}
      onCancel={cancelEdit}
      onSave={() => void save()}
      onNameChange={(name) => setDraft((current) => current ? { ...current, name } : current)}
      onBloodGroupChange={(bloodGroup) => setDraft((current) => current ? { ...current, bloodGroup } : current)}
      onDistrictChange={(district) => setDraft((current) => current ? { ...current, district, upazila: "" } : current)}
      onUpazilaChange={(upazila) => setDraft((current) => current ? { ...current, upazila } : current)}
      onLastDonationDateChange={changeLastDonationDate}
      onTemporaryDeferralChange={(value) => setDraft((current) => current ? { ...current, temporaryDeferralUntil: value ? new Date(`${value}T00:00:00`).toISOString() : null } : current)}
      onDonationAvailabilityChange={toggleDonationAvailability}
      onMedicalHistoryChange={(medicalHistory) => setDraft((current) => current ? { ...current, medicalHistory: medicalHistory || null } : current)}
      onEmergencyContactChange={(emergencyContact) => setDraft((current) => current ? { ...current, emergencyContact: emergencyContact || null } : current)}
    />
  );
}
