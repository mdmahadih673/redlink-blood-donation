"use client";
import { useState } from "react";
import { BellRing, LockKeyhole, Palette, Save } from "lucide-react";
export default function Page() {
  const [saved, setSaved] = useState(false);
  return (
    <section>
      <p className="text-sm font-semibold text-[#DC2626]">Workspace</p>
      <h2 className="mt-1 text-2xl font-bold">Settings</h2>
      <p className="mt-1 text-sm text-slate-500">
        Tune your admin workspace preferences.
      </p>
      <div className="mt-5 grid max-w-4xl gap-4">
        {[
          {
            title: "Notifications",
            desc: "Choose which activity alerts appear in your workspace.",
            icon: BellRing,
            items: [
              "New donation request alerts",
              "Payment activity summaries",
            ],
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
        ].map((group) => (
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
              {group.items.map((item) => (
                <label
                  key={item}
                  className="flex items-center justify-between py-3 text-sm text-slate-700"
                >
                  {item}
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 accent-[#DC2626]"
                  />
                </label>
              ))}
            </div>
          </article>
        ))}
        <button
          onClick={() => {
            setSaved(true);
            setTimeout(() => setSaved(false), 1800);
          }}
          className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white"
        >
          <Save className="h-4 w-4" />
          {saved ? "Preferences saved" : "Save preferences"}
        </button>
      </div>
    </section>
  );
}
