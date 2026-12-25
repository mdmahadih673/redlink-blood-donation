/**
 * @param {string} apiBaseUrl
 * @param {{ submitted: boolean, page: number, search: string, bloodGroup: string, district: string, upazila: string, availability: string }} filters
 */
export function createDonorSearchUrl(apiBaseUrl, filters) {
  if (!filters.submitted) return null;

  const query = new URLSearchParams({ page: String(filters.page), limit: "5" });
  if (filters.search.trim()) query.set("search", filters.search.trim());
  if (filters.bloodGroup) query.set("bloodGroup", filters.bloodGroup);
  if (filters.district) query.set("district", filters.district);
  if (filters.upazila) query.set("upazila", filters.upazila);
  if (filters.availability) query.set("donationAvailability", filters.availability);

  return `${apiBaseUrl}/api/v1/users/search?${query}`;
}
