export type TransactionType = "income" | "expense";

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: string;
  category: string;
  description: string;
  transaction_date: string;
}

export interface TransactionCreateInput {
  type: TransactionType;
  amount: string;
  category: string;
  description: string;
  transaction_date: string;
}

export interface TransactionUpdateInput {
  type?: TransactionType;
  amount?: string;
  category?: string;
  description?: string;
  transaction_date?: string;
}

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}
