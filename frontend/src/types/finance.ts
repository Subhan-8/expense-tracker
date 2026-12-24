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

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface PackageInput {
  name: string;
  one_time_cost: string;
  monthly_cost: string;
  expected_monthly_savings: string;
  benefits: string;
  assumptions: string;
}

export interface ScenarioCompareRequest {
  monthly_income: string;
  monthly_expenses: string;
  monthly_budget: string | null;
  horizon_months: number;
  packages: PackageInput[];
}

export interface PackageComparisonResult {
  name: string;
  one_time_cost: string;
  monthly_cost: string;
  expected_monthly_savings: string;
  benefits: string;
  assumptions: string;
  baseline_balance: string;
  total_package_cost: string;
  estimated_expense_reduction: string;
  net_cost_vs_baseline: string;
  projected_recurring_balance: string;
  projected_first_month_balance: string;
  stress_first_month_balance: string;
  stress_recurring_balance: string;
  recurring_spending: string;
  first_month_spending: string;
  first_month_over_budget: boolean;
  recurring_over_budget: boolean;
  budget_warning: string | null;
  risk_level: RiskLevel;
}

export interface ScenarioCompareResponse {
  monthly_income: string;
  monthly_expenses: string;
  monthly_budget: string | null;
  horizon_months: number;
  baseline_balance: string;
  results: PackageComparisonResult[];
}

export interface AIPackageAnalysis {
  name: string;
  advantages: string[];
  downsides: string[];
  risk_explanation: string;
}

export interface AIExplanationContent {
  overview: string;
  packages: AIPackageAnalysis[];
  uncertainty: string;
  questions_to_verify: string[];
}

export interface ScenarioExplainResponse {
  comparison: ScenarioCompareResponse;
  ai_available: boolean;
  ai_error: string | null;
  ai_explanation: AIExplanationContent | null;
}
