export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface DonorProfile {
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  lastDonationDate: string | null;
  donationAvailability: boolean;
  temporaryDeferralUntil: string | null;
  medicalHistory: string | null;
  emergencyContact: string | null;
}
