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

export interface CategoryBreakdown {
  category: string;
  total: string;
}

export interface BudgetStatus {
  is_configured: boolean;
  expense_limit: string | null;
  amount_spent: string;
  remaining_budget: string | null;
  is_exceeded: boolean;
  usage_percent: string | null;
}

export interface MonthlySummary {
  month: string;
  monthly_income: string;
  monthly_expenses: string;
  net_balance: string;
  spending_by_category: CategoryBreakdown[];
  budget_status: BudgetStatus;
}

export interface BudgetResponse {
  id: number;
  month: string;
  expense_limit: string;
}
