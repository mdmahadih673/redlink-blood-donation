"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { MoreHorizontal, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PreviewRow {
  primary: string;
  secondary: string;
  detail: string;
  status: string;
  value: string;
  bloodGroup?: string;
}
interface Props {
  title: string;
  description: string;
  columns:
    [string, string, string, string] | [string, string, string, string, string];
  rows: PreviewRow[];
  stats?: { label: string; value: string; change: string }[];
  kind: "requests" | "funding" | "payments";
}
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const statuses = {
  requests: ["pending", "inprogress", "done", "canceled"],
  funding: [
    "pending",
    "processing",
    "succeeded",
    "failed",
    "canceled",
    "refunded",
  ],
  payments: [
    "pending",
    "processing",
    "succeeded",
    "failed",
    "canceled",
    "refunded",
  ],
};
export default function PreviewPage({
  title,
  description,
  columns,
  rows,
  stats = [],
  kind,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const initialPage = Number(searchParams.get("page"));
  const initialLimit = Number(searchParams.get("limit"));
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [bloodGroup, setBloodGroup] = useState(searchParams.get("bloodGroup") ?? "");
  const [page, setPage] = useState(Number.isInteger(initialPage) && initialPage > 0 ? initialPage : 1);
  const [pageSize, setPageSize] = useState([10, 20, 50].includes(initialLimit) ? initialLimit : 10);
  const reduce = useReducedMotion();
  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const nextPage = Number(params.get("page"));
    const nextLimit = Number(params.get("limit"));
    // Restore mock-preview controls from URL and browser history.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearch(params.get("q") ?? "");
    setStatus(params.get("status") ?? "");
    setBloodGroup(params.get("bloodGroup") ?? "");
    setPage(Number.isInteger(nextPage) && nextPage > 0 ? nextPage : 1);
    setPageSize([10, 20, 50].includes(nextLimit) ? nextLimit : 10);
  }, [queryString]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(queryString);
      if (search.trim()) params.set("q", search.trim());
      else params.delete("q");
      if (status) params.set("status", status);
      else params.delete("status");
      if (kind === "requests" && bloodGroup) params.set("bloodGroup", bloodGroup);
      else params.delete("bloodGroup");
      if (page > 1) params.set("page", String(page));
      else params.delete("page");
      if (pageSize !== 10) params.set("limit", String(pageSize));
      else params.delete("limit");
      const next = params.toString();
      if (next !== queryString) router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [bloodGroup, kind, page, pageSize, pathname, queryString, router, search, status]);
  const visibleColumns =
    kind === "payments"
      ? [columns[0], columns[2] ?? columns[1], columns[3] ?? "Status", columns[4] ?? "Amount"]
      : [columns[0], columns[1], columns[2], columns[3]];
  const clear = () => {
    setSearch("");
    setStatus("");
    setBloodGroup("");
    setPage(1);
  };
  const filtered = useMemo(
    () =>
      rows
        .filter((r) =>
          `${r.primary} ${r.secondary} ${r.detail}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
        .filter((r) => !status || r.status.toLowerCase() === status)
        .filter(
          (r) =>
            !bloodGroup ||
            r.bloodGroup === bloodGroup ||
            r.detail.includes(bloodGroup),
        ),
    [rows, search, status, bloodGroup],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const set =
    (fn: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      fn(e.target.value);
      setPage(1);
    };
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#DC2626]">
            Admin workspace
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-[30px]">
            {title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs leading-5 text-sky-800">
        <strong>Design preview:</strong> The sample records are mock data.
        Search, filters, and pagination run locally.
      </div>
      {stats.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {stats.map((s, i) => (
            <motion.article
              key={s.label}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduce ? 0 : 0.25,
                delay: reduce ? 0 : i * 0.05,
              }}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <p className="text-xs text-slate-500">{s.label}</p>
              <p className="mt-2 text-xl font-bold">{s.value}</p>
              <p className="mt-1 text-[11px] text-emerald-700">{s.change}</p>
            </motion.article>
          ))}
        </div>
      )}
      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <label className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={set(setSearch)}
                placeholder={`Search ${title.toLowerCase()}…`}
                className="h-9 w-full border-slate-200 bg-white pl-9 text-sm focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/10 lg:min-w-56"
              />
            </label>
            <Select
              value={status || "all"}
              onValueChange={(value) => {
                setStatus(value === "all" || !value ? "" : String(value));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm lg:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statuses[kind].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {kind === "requests" && (
              <Select
                value={bloodGroup || "all"}
                onValueChange={(value) => {
                  setBloodGroup(value === "all" || !value ? "" : String(value));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-sm lg:w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All blood groups</SelectItem>
                  {bloodGroups.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clear}
              className="h-9 shrink-0 text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </div>
        <div className="w-full overflow-hidden">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500">
              <tr>
                {visibleColumns.map((c, index) => (
                  <th key={`${c}-${index}`} className={`truncate px-2 py-3 sm:px-4 ${index === 0 ? "w-[46%]" : index === 1 ? "hidden w-[20%] lg:table-cell" : index === 2 ? "w-[18%]" : "hidden w-[18%] sm:table-cell"}`}>
                    {c}
                  </th>
                ))}
                <th className="w-10 px-1 py-3 sm:px-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((r, i) => (
                <motion.tr
                  key={`${r.primary}-${i}`}
                  initial={false}
                  animate={{ opacity: 1 }}
                  transition={{
                    duration: reduce ? 0 : 0.2,
                    delay: reduce ? 0 : i * 0.025,
                  }}
                  className="hover:bg-slate-50/70"
                >
                  <td className="truncate px-2 py-3 sm:px-4">
                    <p className="truncate font-semibold text-slate-800">{r.primary}</p>
                    <p className="truncate text-xs text-slate-500">{r.secondary}</p>
                  </td>
                  <td className="hidden truncate px-4 py-3 text-xs text-slate-600 lg:table-cell">
                    {r.detail}
                  </td>
                  <td className="px-2 py-3 sm:px-4">
                    <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-600 sm:px-2.5 sm:text-[10px]">
                      {r.status}
                    </span>
                  </td>
                  <td className="hidden truncate px-4 py-3 text-xs font-semibold text-slate-700 sm:table-cell">
                    {r.value}
                  </td>
                  <td className="px-1 py-3 sm:px-3">
                    <button
                      aria-label="Preview row actions"
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No records match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-500">
            {filtered.length} total · Page {current} of {pages}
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
              disabled={current <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-[#FEF2F2] px-2 text-xs font-bold text-[#B91C1C]">
              {current}
            </span>
            <button
              disabled={current >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
