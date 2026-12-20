"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Camera, UserRound } from "lucide-react";
export default function Page() {
  const { data } = authClient.useSession();
  const [name, setName] = useState("");
  const user = data?.user;
  return (
    <section>
      <p className="text-sm font-semibold text-[#DC2626]">Account</p>
      <h2 className="mt-1 text-2xl font-bold">Admin profile</h2>
      <p className="mt-1 text-sm text-slate-500">
        Your profile details and administrator identity.
      </p>
      <div className="mt-5 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
            {user?.image ? (
              <img
                src={user.image}
                alt=""
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : (
              <UserRound className="h-7 w-7" />
            )}
          </div>
          <div>
            <h3 className="font-bold">{user?.name || "Administrator"}</h3>
            <p className="mt-1 text-xs text-slate-500">
              {user?.email || "Signed-in account"}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-[#FEF2F2] px-2 py-1 text-[10px] font-semibold text-[#B91C1C]">
              Admin
            </span>
          </div>
        </div>
        <label className="mt-5 block text-xs font-semibold text-slate-600">
          Display name
          <input
            value={name || user?.name || ""}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
          />
        </label>
        <label className="mt-4 block text-xs font-semibold text-slate-600">
          Email
          <input
            value={user?.email || ""}
            readOnly
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
          />
        </label>
        <button
          onClick={() => {}}
          className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white"
        >
          <Camera className="h-3.5 w-3.5" />
          Save profile <span className="font-normal opacity-80">(preview)</span>
        </button>
      </div>
    </section>
  );
}
