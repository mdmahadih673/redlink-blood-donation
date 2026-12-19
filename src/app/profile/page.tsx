"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from "react";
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
        lastDonationDate: profile.lastDonationDate,
        donationAvailability: profile.donationAvailability,
        temporaryDeferralUntil: profile.temporaryDeferralUntil,
        medicalHistory: profile.medicalHistory,
        emergencyContact: profile.emergencyContact,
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
    const sessionUserId = session?.user?.id;
    const [profile, setProfile] = useState<Profile | null>(null);
    const [draft, setDraft] = useState<EditableProfile | null>(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState<Error | null>(null);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const loadProfile = useCallback(async (userId: string): Promise<Profile | null> => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/v1/users/me`, {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) throw new Error(body?.message || "Unable to load your profile.");
            if (!body || body.id !== userId) throw new Error("The profile response did not match the authenticated user.");
            const current = { ...body, createdAt: String(body.createdAt) } as Profile;
            setProfileError(null);
            setProfile(current);
            setDraft(editable(current));
            return current;
        } catch (error) {
            const message = error instanceof Error ? error : new Error("Unable to load your profile.");
            setProfileError(message);
            setProfile(null);
            setDraft(null);
            return null;
        } finally {
            setProfileLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!sessionUserId) return;

        let cancelled = false;
        void Promise.resolve().then(() => {
            if (!cancelled) return loadProfile(sessionUserId);
        });

        return () => {
            cancelled = true;
        };
    }, [sessionUserId, loadProfile]);

    const availableUpazilas = useMemo(() => draft?.district ? DISTRICT_UPAZILAS[draft.district] ?? [] : [], [draft]);
    const changed = Boolean(profile && draft && JSON.stringify(editable(profile)) !== JSON.stringify(draft));
    const valid = Boolean(draft?.name.trim() && draft.name.trim().length >= 2 && draft.bloodGroup && draft.district && draft.upazila && availableUpazilas.includes(draft.upazila));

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
        if (!draft || !changed || !valid || !sessionUserId) return;
        setSaving(true);
        try {
            const { error } = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/v1/users/me`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, name: draft.name.trim() }) }).then(async (response) => ({ error: response.ok ? null : new Error((await response.json().catch(() => null))?.message || "Your changes couldn't be saved.") }));
            if (error) throw new Error(error.message || "Your changes couldn't be saved.");
            await refetch();
            const refreshed = await loadProfile(sessionUserId);
            if (!refreshed) throw new Error("Your profile was updated, but the latest data could not be loaded.");
            setIsEditing(false);
            toast.success("Profile updated");
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Your changes couldn't be saved.");
        } finally {
            setSaving(false);
        }
    };

    const retryProfile = async () => {
        await refetch();
        if (sessionUserId) await loadProfile(sessionUserId);
    };

    return (
        <ProfilePageUI
            isPending={isPending || profileLoading || Boolean(sessionUserId && profile?.id !== sessionUserId && !profileError)}
            sessionError={profileError || sessionError}
            profile={profile}
            draft={draft}
            saving={saving}
            isEditing={isEditing}
            changed={changed}
            valid={valid}
            availableUpazilas={availableUpazilas}
            onRetry={() => void retryProfile()}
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
