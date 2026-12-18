export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const DISTRICT_UPAZILAS: Record<string, readonly string[]> = districtUpazilas;

export const DISTRICTS = Object.keys(DISTRICT_UPAZILAS);
import districtUpazilas from "./bangladesh-district-upazilas.json";

