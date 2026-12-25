export interface AdminDashboardStats {
  totalUsers: number;
  totalDonors: number;
  totalVolunteers: number;
  totalAdmins: number;
  activeUsers: number;
  blockedUsers: number;
  totalDonationRequests: number;
  pendingDonationRequests: number;
  completedDonations: number;
  totalFunding: number;
  totalSuccessfulPayments: number;
}

export type AdminRequestTrendPeriod = "daily" | "weekly" | "monthly";

export interface AdminRequestTrendPoint {
  date: string;
  count: number;
}

export interface AdminRequestTrends {
  period: AdminRequestTrendPeriod;
  points: AdminRequestTrendPoint[];
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
  bloodGroup: string;
  district: string;
  upazila: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUsersResponse {
  users: AdminUserRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type AdminDonationRequestStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

export interface AdminDonationRequestRecord {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: AdminDonationRequestStatus;
  donorId: string | null;
  donorName: string | null;
  donorEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDonationRequestsResponse {
  requests: AdminDonationRequestRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
