import type { DonorProfile } from "./donor";

export type UserRole = "donor" | "volunteer" | "admin";
export type UserStatus = "active" | "blocked";

export interface Profile extends DonorProfile {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: UserRole;
  status?: UserStatus;
  createdAt: string;
}

export type EditableProfile = Pick<
  Profile,
  | "name"
  | "image"
  | "bloodGroup"
  | "district"
  | "upazila"
  | "lastDonationDate"
  | "donationAvailability"
  | "temporaryDeferralUntil"
  | "medicalHistory"
  | "emergencyContact"
>;

export interface NavbarUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}
