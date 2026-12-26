/**
 * @param {{ name: string, bloodGroup?: string | null, district?: string | null, upazila?: string | null, availableUpazilas: readonly string[] }} draft
 */
export function isValidProfileDraft(draft) {
  return Boolean(
    draft.name.trim().length >= 2 &&
      draft.bloodGroup &&
      draft.district &&
      draft.upazila &&
      draft.availableUpazilas.includes(draft.upazila),
  );
}

/** @param {Record<string, unknown>} draft @param {string | null} image */
export function buildProfileUpdatePayload(draft, image) {
  const profileFields = Object.fromEntries(
    Object.entries(draft).filter(([key]) => key !== "image"),
  );
  return {
    ...profileFields,
    name: String(profileFields.name ?? "").trim(),
    ...(image ? { image } : {}),
  };
}

