/** @param {string | null | undefined} role */
export function getDashboardProfileDestination(role) {
  if (role === "admin") return "/admin/profile";
  if (role === "donor" || role === "volunteer") return "/profile";
  return "/login";
}

/** @param {string} pathname */
export function shouldHidePublicNavbar(pathname) {
  return ["/dashboard", "/admin", "/profile"].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
