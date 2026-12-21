"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LoaderCircle,
  Search,
  ShieldCheck,
  Users,
  UserPlus,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { isEmailSearch } from "@/lib/query-string";
import type { AdminUserRecord, AdminUsersResponse } from "@/types/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export default function AdminUsersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const initialLimit = Number(searchParams.get("limit"));
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const initialSearch = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(isEmailSearch(initialSearch) ? "" : initialSearch);
  const searchRef = useRef(search);
  useEffect(() => { searchRef.current = search; }, [search]);
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [role, setRole] = useState(searchParams.get("role") ?? "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [pageSize, setPageSize] = useState([10, 20, 50].includes(initialLimit) ? initialLimit : 10);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    bloodGroup: "",
    district: "",
    upazila: "",
  });
  const [creating, setCreating] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      const nextPage = Number(params.get("page"));
      const nextLimit = Number(params.get("limit"));
      const nextSearch = params.get("q") ?? "";
      if (!isEmailSearch(searchRef.current) || (nextSearch && !isEmailSearch(nextSearch))) setSearch(isEmailSearch(nextSearch) ? "" : nextSearch);
      setStatus(params.get("status") ?? "");
      setRole(params.get("role") ?? "");
      setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
      setPageSize([10, 20, 50].includes(nextLimit) ? nextLimit : 10);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (search.trim() && !isEmailSearch(search)) params.set("q", search.trim());
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (role) params.set("role", role);
      else params.delete("role");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      if (pageSize !== 10) params.set("limit", String(pageSize));
      else params.delete("limit");
      const next = params.toString();
      if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [page, pageSize, pathname, queryString, role, router, search, status]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (search.trim()) q.set("search", search.trim());
      if (status) q.set("status", status);
      if (role) q.set("role", role);
      const r = await fetch(`${api}/api/v1/admin/users?${q}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.message || "Could not load users.");
      setData(body as AdminUsersResponse);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, status, role]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);
  const update = async (
    user: AdminUserRecord,
    field: "role" | "status",
    value: string,
  ) => {
    setBusyId(user.id);
    try {
      const r = await fetch(`${api}/api/v1/admin/users/${user.id}/${field}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.message || "Update failed.");
      toast.success(`${field === "role" ? "Role" : "Status"} updated`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };
  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    try {
      const { error } = await authClient.signUp.email({
        ...createForm,
        fetchOptions: { credentials: "omit" },
      });
      if (error) throw new Error(error.message || "Could not create account.");
      toast.success("User account created as Donor");
      setCreateOpen(false);
      setCreateForm({
        name: "",
        email: "",
        password: "",
        bloodGroup: "",
        district: "",
        upazila: "",
      });
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create account.");
    } finally {
      setCreating(false);
    }
  };
  const formInput =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#DC2626] focus:ring-4 focus:ring-[#DC2626]/10";
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">People</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-[30px]">
            User management
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Search accounts, manage access, and assign roles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 sm:inline-flex">
            <Users className="h-4 w-4 text-[#DC2626]" />
            {data?.pagination.total ?? "—"} users
          </span>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#DC2626] px-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#B91C1C]"
          >
            <UserPlus className="h-4 w-4" />
            Create user
          </button>
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-slate-200/80 bg-white p-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name or email"
              className="h-9 w-full border-slate-200 bg-white pl-9 text-sm focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/10"
            />
          </label>
          <Select
            value={role || "all"}
            onValueChange={(value) => {
              setPage(1);
              setRole(value === "all" || !value ? "" : String(value));
            }}
          >
            <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="donor">Donor</SelectItem>
              <SelectItem value="volunteer">Volunteer</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={status || "all"}
            onValueChange={(value) => {
              setPage(1);
              setStatus(value === "all" || !value ? "" : String(value));
            }}
          >
            <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setRole("");
              setStatus("");
              setPage(1);
            }}
            className="shrink-0 text-slate-500 hover:text-slate-900"
          >
            Clear filters
          </Button>
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="w-full overflow-hidden">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-14 text-center text-sm text-slate-500"
                  >
                    <LoaderCircle className="mx-auto mb-2 h-5 w-5 animate-spin text-[#DC2626]" />
                    Loading users…
                  </td>
                </tr>
              ) : data?.users.length ? (
                data.users.map((u, i) => (
                  <motion.tr
                    key={u.id}
                    initial={false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduce ? 0 : 0.18,
                      delay: reduce ? 0 : i * 0.025,
                    }}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="w-[58%] px-4 py-3">
                      <div className="flex items-center gap-3">
                        {u.image ? (
                          <Image
                            src={u.image}
                            alt=""
                            width={36}
                            height={36}
                            unoptimized
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#FEF2F2] text-xs font-bold text-[#B91C1C]">
                            {u.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-slate-800">
                            {u.name}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {[u.bloodGroup, u.upazila, u.district]
                              .filter(Boolean)
                              .join(" · ") || "Location not provided"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="w-[15%] px-4 py-3">
                      <button
                        disabled={busyId === u.id}
                        onClick={() =>
                          void update(
                            u,
                            "status",
                            u.status === "active" ? "blocked" : "active",
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${u.status === "active" ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700" : "bg-rose-50 text-rose-700 hover:bg-emerald-50 hover:text-emerald-700"}`}
                      >
                        {busyId === u.id ? (
                          <LoaderCircle className="h-3 w-3 animate-spin" />
                        ) : (
                          u.status
                        )}
                      </button>
                    </td>
                    <td className="w-[27%] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role}
                          disabled={busyId === u.id}
                          onChange={(e) =>
                            void update(u, "role", e.target.value)
                          }
                          className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium capitalize outline-none focus:border-[#DC2626]"
                        >
                          <option value="donor">Donor</option>
                          <option value="volunteer">Volunteer</option>
                          <option value="admin">Admin</option>
                        </select>
                        {busyId === u.id ? (
                          <LoaderCircle className="h-4 w-4 animate-spin text-[#DC2626]" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-slate-300" />
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-14 text-center text-sm text-slate-500"
                  >
                    No accounts match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-500">
            {data?.pagination.total ?? 0} total · page{" "}
            {data?.pagination.page ?? page} of{" "}
            {Math.max(1, data?.pagination.totalPages ?? 0)}
          </p>
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-slate-500">
              Rows{" "}
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="ml-1 h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={loading || page >= (data?.pagination.totalPages ?? 0)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {createOpen && (
          <motion.div
            className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/35 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setCreateOpen(false);
            }}
          >
            <motion.form
              onSubmit={create}
              initial={false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#DC2626]">
                    New account
                  </p>
                  <h3 className="mt-1 text-lg font-bold">Create a donor</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    New accounts start with the Donor role.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["name", "Full name"],
                    ["email", "Email address"],
                    ["password", "Temporary password"],
                    ["bloodGroup", "Blood group"],
                    ["district", "District"],
                    ["upazila", "Upazila"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="text-xs font-semibold text-slate-600"
                  >
                    {label}
                    <input
                      required
                      type={
                        key === "password"
                          ? "password"
                          : key === "email"
                            ? "email"
                            : "text"
                      }
                      minLength={key === "password" ? 8 : undefined}
                      value={createForm[key]}
                      onChange={(e) =>
                        setCreateForm((v) => ({ ...v, [key]: e.target.value }))
                      }
                      className={`${formInput} mt-1 block w-full`}
                    />
                  </label>
                ))}
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  disabled={creating}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {creating && (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  )}
                  Create donor
                </button>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-slate-400">
                Creates a donor account while keeping your current session.
              </p>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
