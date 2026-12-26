"use client";
import { getAdminNotificationSettings, updateAdminNotificationSettings } from "@/lib/fetching/admin/notifications";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import {
  DEFAULT_ADMIN_NOTIFICATION_SETTINGS,
  normalizeAdminNotificationSettings,
  serializeAdminNotificationSettings,
} from "@/lib/admin-notification-settings.mjs";

import { useEffect, useState } from "react";
import { BellRing, Save } from "lucide-react";


interface NotificationSettings {
  donationRequestAlerts: boolean;
  paymentActivitySummaries: boolean;
}

const notificationItems: {
  label: string;
  key: keyof NotificationSettings;
}[] = [
  { label: "New donation request alerts", key: "donationRequestAlerts" },
  { label: "Payment activity summaries", key: "paymentActivitySummaries" },
];

export default function Page() {
  const [notifications, setNotifications] = useState<NotificationSettings>(
    DEFAULT_ADMIN_NOTIFICATION_SETTINGS,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getAdminNotificationSettings({
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        const body = (await response.json()) as Partial<NotificationSettings> & {
          message?: string;
        };
        if (!response.ok) {
          throw new Error(body.message || "Could not load notification settings.");
        }
        setNotifications(normalizeAdminNotificationSettings(body));
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load notification settings.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await updateAdminNotificationSettings(
        JSON.parse(serializeAdminNotificationSettings(notifications)),
      );
      const body = (await response.json()) as Partial<NotificationSettings> & {
        message?: string;
      };
      if (!response.ok) {
        throw new Error(body.message || "Could not save notification settings.");
      }
      setNotifications(normalizeAdminNotificationSettings(body));
      setSaved(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save notification settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <p className="text-sm font-semibold text-[#DC2626]">Workspace</p>
      <h2 className="mt-1 text-2xl font-bold">Settings</h2>
      <p className="mt-1 text-sm text-slate-500">
        Manage the activity alerts shown in your workspace.
      </p>
      <div className="mt-5 grid max-w-4xl gap-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-bold">Notifications</h3>
              <p className="mt-1 text-xs text-slate-500">
                Choose which activity alerts appear in your workspace.
              </p>
            </div>
          </div>
          {loading ? <SkeletonRegion label="Loading notification preferences" className="mt-4 divide-y divide-slate-100">{notificationItems.map((item) => <div key={item.key} className="flex items-center justify-between py-3"><Skeleton className="h-3 w-48 max-w-[70%]" /><Skeleton className="h-5 w-9 rounded-full" /></div>)}</SkeletonRegion> : <div className="mt-4 divide-y divide-slate-100">
            {notificationItems.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between py-3 text-sm text-slate-700"
              >
                {item.label}
                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  disabled={loading || saving}
                  onChange={(event) => {
                    setNotifications((current) => ({
                      ...current,
                      [item.key]: event.target.checked,
                    }));
                    setSaved(false);
                  }}
                  className="h-4 w-4 accent-[#DC2626]"
                />
              </label>
            ))}
          </div>}
        </article>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={loading || saving}
          onClick={() => void saveSettings()}
          className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving
            ? "Saving…"
            : saved
              ? "Notification preferences saved"
              : "Save notification settings"}
        </button>
      </div>
    </section>
  );
}
