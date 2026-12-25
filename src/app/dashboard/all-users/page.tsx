"use client";
import { apiFetch } from "@/lib/api-client";
import { API_BASE_URL } from "@/lib/api-config";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, Search, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import type { UserRole, UserStatus } from "@/types/user";
import { isEmailSearch } from "@/lib/query-string";
import { buildAdminUsersQuery, normalizeAdminUserStatus } from "@/lib/admin-user-query.mjs";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: string;
  district: string;
  upazila: string;
}

interface UserPage {
  users: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function UserManagementPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const [data, setData] = useState<UserPage | null>(null);
  const initialQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(isEmailSearch(initialQuery) ? "" : initialQuery);
  const [status, setStatus] = useState<UserStatus | "">(normalizeAdminUserStatus(searchParams.get("status")));
  const queryRef = useRef(query);
  useEffect(() => { queryRef.current = query; }, [query]);
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      const nextPage = Number(params.get("page"));
      // Restore the search and page after refresh or browser history navigation.
      const nextQuery = params.get("q") ?? "";
      if (!isEmailSearch(queryRef.current) || (nextQuery && !isEmailSearch(nextQuery))) setQuery(isEmailSearch(nextQuery) ? "" : nextQuery);
      setStatus(normalizeAdminUserStatus(params.get("status")));
      setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (query.trim() && !isEmailSearch(query)) params.set("q", query.trim());
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      const next = params.toString();
      if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, query ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [page, pathname, query, queryString, router, status]);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const params = buildAdminUsersQuery({
        page,
        limit: 5,
        search: query,
        status,
      });

      const api = API_BASE_URL;
      const response = await apiFetch(`${api}/api/v1/admin/users?${params}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.message || "Unable to load users.");
      }

      setData(body);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load users.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  const changeRole = async (user: AdminUser, role: UserRole) => {
    if (user.role === role) {
      return;
    }

    setSavingId(user.id);

    try {
      const api = API_BASE_URL;
      const response = await apiFetch(
        `${api}/api/v1/admin/users/${user.id}/role`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        },
      );
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(body.message || "Unable to update user role.");
      }

      toast.success(`${user.name}'s role updated`);
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update user role.",
      );
    } finally {
      setSavingId(null);
    }
  };

  const changeStatus = async (user: AdminUser) => {
    const nextStatus: UserStatus = user.status === "active" ? "blocked" : "active";
    setSavingId(user.id);

    try {
      const response = await apiFetch(`${API_BASE_URL}/api/v1/admin/users/${user.id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Unable to update user status.");

      toast.success(`${user.name} is now ${nextStatus}`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update user status.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">People</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            User management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review RedLink accounts and assign their platform role.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200">
          <Users className="h-4 w-4 text-[#DC2626]" />
          {data?.pagination.total ?? "—"} users
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search name or email</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => {
              setPage(1);
              setQuery(event.target.value);
            }}
            placeholder="Search name or email"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Status</span>
          <select
            aria-label="Filter users by status"
            value={status || "all"}
            onChange={(event) => {
              setPage(1);
              setStatus(normalizeAdminUserStatus(event.target.value));
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
        </label>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Blood group</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <LoaderCircle className="mx-auto h-5 w-5 animate-spin text-[#DC2626]" />
                    Loading users…
                  </td>
                </tr>
              ) : data?.users.length ? (
                data.users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {user.image ? (
                          <img
                            src={user.image}
                            alt=""
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#FEF2F2] font-semibold text-[#DC2626]">
                            {user.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-[#0F172A]">
                            {user.name}
                          </p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#B91C1C]">
                      {user.bloodGroup || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {[user.upazila, user.district]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            user.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {user.status}
                        </span>
                        <button
                          type="button"
                          disabled={savingId === user.id}
                          onClick={() => void changeStatus(user)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-[#B91C1C] disabled:cursor-wait disabled:opacity-50"
                        >
                          {savingId === user.id ? "Saving…" : user.status === "active" ? "Block" : "Unblock"}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`role-${user.id}`}>
                        Role for {user.name}
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id={`role-${user.id}`}
                          value={user.role}
                          disabled={savingId === user.id}
                          onChange={(event) =>
                            void changeRole(
                              user,
                              event.target.value as UserRole,
                            )
                          }
                          className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm capitalize text-slate-700 outline-none focus:border-[#DC2626] disabled:opacity-60"
                        >
                          <option value="donor">Donor</option>
                          <option value="volunteer">Volunteer</option>
                          <option value="admin">Admin</option>
                        </select>
                        {savingId === user.id ? (
                          <LoaderCircle className="h-4 w-4 animate-spin text-[#DC2626]" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-slate-300" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-14 text-center text-sm text-slate-500"
                  >
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-500">
            Page {data?.pagination.page ?? page} of{" "}
            {Math.max(data?.pagination.totalPages ?? 0, 1)}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((current) => current + 1)}
              disabled={loading || page >= (data?.pagination.totalPages ?? 0)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
