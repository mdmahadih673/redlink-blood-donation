// Server-side development fixtures. Never import this module into a client component.
export const demoAccounts = [
  { role: "admin", name: "RedLink Demo Admin", email: "admin.demo@redlink.test", password: "DemoAdmin123!" },
  { role: "volunteer", name: "RedLink Demo Volunteer", email: "volunteer.demo@redlink.test", password: "DemoVolunteer123!" },
  { role: "donor", name: "RedLink Demo Donor", email: "donor.demo@redlink.test", password: "DemoDonor123!" },
];

/** @param {string | null | undefined} email */
export function isDemoEmail(email) {
  return demoAccounts.some((account) => account.email === email?.trim().toLowerCase());
}
