export type PaymentStatus =
  "pending" | "processing" | "succeeded" | "failed" | "canceled" | "refunded";

export interface AdminPayment {
  id: string;
  userId: string;
  fundingId: string | null;
  amount: number;
  currency: string;
  provider: string;
  providerSessionId?: string;
  providerPaymentIntentId: string | null;
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  user: { name: string; email: string } | null;
}

export interface AdminPaymentsResponse {
  payments: AdminPayment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminPaymentDetails extends AdminPayment {
  paymentMethod: string | null;
  funding: {
    id: string;
    amount: number;
    currency: string;
    fundingDate: string;
    purpose: string | null;
  } | null;
}
