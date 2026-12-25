"use client";
import { apiFetch } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api-config";

import { useEffect, useState } from "react";
import { BellRing, LockKeyhole, Palette, Save } from "lucide-react";

const api = API_BASE_URL;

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
  const [notifications, setNotifications] = useState<NotificationSettings>({
    donationRequestAlerts: true,
    paymentActivitySummaries: true,
  });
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
        const response = await apiFetch(`${api}/api/v1/admin/notification-settings`, {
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
        setNotifications({
          donationRequestAlerts:
            typeof body.donationRequestAlerts === "boolean"
              ? body.donationRequestAlerts
              : true,
          paymentActivitySummaries:
            typeof body.paymentActivitySummaries === "boolean"
              ? body.paymentActivitySummaries
              : true,
        });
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
      const response = await apiFetch(`${api}/api/v1/admin/notification-settings`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notifications),
      });
      const body = (await response.json()) as NotificationSettings & {
        message?: string;
      };
      if (!response.ok) {
        throw new Error(body.message || "Could not save notification settings.");
      }
      setNotifications(body);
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

  const groups = [
    {
      title: "Notifications",
      desc: "Choose which activity alerts appear in your workspace.",
      icon: BellRing,
      items: ["New donation request alerts", "Payment activity summaries"],
    },
    {
      title: "Appearance",
      desc: "Set a comfortable visual density for admin pages.",
      icon: Palette,
      items: ["Compact tables", "Reduce interface motion"],
    },
    {
      title: "Security",
      desc: "Account security and session preferences.",
      icon: LockKeyhole,
      items: ["Remember this device", "Session expiry notice"],
    },
  ];

  return (
    <section>
      <p className="text-sm font-semibold text-[#DC2626]">Workspace</p>
      <h2 className="mt-1 text-2xl font-bold">Settings</h2>
      <p className="mt-1 text-sm text-slate-500">
        Tune your admin workspace preferences.
      </p>
      <div className="mt-5 grid max-w-4xl gap-4">
        {groups.map((group) => (
          <article
            key={group.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                <group.icon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-bold">{group.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{group.desc}</p>
              </div>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {group.items.map((item) => {
                const preference = notificationItems.find(
                  (notification) => notification.label === item,
                );
                return (
                  <label
                    key={item}
                    className="flex items-center justify-between py-3 text-sm text-slate-700"
                  >
                    {item}
                    <input
                      type="checkbox"
                      checked={
                        preference
                          ? notifications[preference.key]
                          : undefined
                      }
                      defaultChecked={preference ? undefined : true}
                      disabled={preference ? loading || saving : false}
                      onChange={
                        preference
                          ? (event) => {
                              setNotifications((current) => ({
                                ...current,
                                [preference.key]: event.target.checked,
                              }));
                              setSaved(false);
                            }
                          : undefined
                      }
                      className="h-4 w-4 accent-[#DC2626]"
                    />
                  </label>
                );
              })}
            </div>
            {group.title === "Notifications" && loading && (
              <p role="status" className="mt-2 text-xs text-slate-500">
                Loading notification preferences…
              </p>
            )}
          </article>
        ))}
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
