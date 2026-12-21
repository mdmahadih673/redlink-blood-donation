export interface PublicDonationRequest {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  status: "pending" | "inprogress" | "done" | "canceled";
}

export interface PublicDonationRequestsResponse {
  requests: PublicDonationRequest[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
