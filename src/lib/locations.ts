export { BLOOD_GROUPS } from "@/types/donor";
export type { BloodGroup } from "@/types/donor";

export const DISTRICT_UPAZILAS: Record<string, readonly string[]> =
  districtUpazilas;

export const DISTRICTS = Object.keys(DISTRICT_UPAZILAS);
import districtUpazilas from "./bangladesh-district-upazilas.json";
