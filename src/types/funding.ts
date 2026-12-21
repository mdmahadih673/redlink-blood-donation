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
