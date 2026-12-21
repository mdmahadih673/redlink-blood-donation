export interface FundingRecord {
  id: string;
  userName: string;
  amount: number;
  currency: string;
  fundingDate: string;
}

export interface FundingResponse {
  fundings: FundingRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MyDonationDetails {
  id: string;
  amount: number;
  currency: string;
  date: string;
  paymentStatus: string;
  paymentProvider: string;
  transactionReference: string;
  purpose: string | null;
}
