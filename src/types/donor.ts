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

export interface PublicDonor {
  id: string;
  name: string;
  image: string | null;
  bloodGroup?: BloodGroup | null;
  district?: string | null;
  upazila?: string | null;
  donationAvailability: boolean;
}

export interface PublicDonorsResponse {
  donors: PublicDonor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DonorProfile {
  bloodGroup?: BloodGroup | null;
  district?: string;
  upazila?: string;
  lastDonationDate?: string | null;
  donationAvailability?: boolean | null;
  temporaryDeferralUntil?: string | null;
  medicalHistory?: string | null;
  emergencyContact?: string | null;
}
