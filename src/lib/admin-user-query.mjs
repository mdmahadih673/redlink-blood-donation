/**
 * @param {{ page: number, limit: number, search: string, status: string }} filter
 */
export function buildAdminUsersQuery(filter) {
  const params = new URLSearchParams({
    page: String(filter.page),
    limit: String(filter.limit),
  });
  if (filter.search.trim()) params.set("search", filter.search.trim());
  if (filter.status) params.set("status", filter.status);
  return params;
}

/** @param {string | null} value @returns {"active" | "blocked" | ""} */
export function normalizeAdminUserStatus(value) {
  return value === "active" || value === "blocked" ? value : "";
}
