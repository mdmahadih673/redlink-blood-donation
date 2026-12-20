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
