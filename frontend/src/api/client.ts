import type {
  ApiErrorEnvelope,
  BudgetResponse,
  MonthlySummary,
  ScenarioCompareRequest,
  ScenarioCompareResponse,
  ScenarioExplainResponse,
  Transaction,
  TransactionCreateInput,
  TransactionUpdateInput,
} from "../types/finance";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code = "API_ERROR";
    try {
      const body = (await response.json()) as ApiErrorEnvelope;
      if (body?.error?.message) {
        message = body.error.message;
      }
      if (body?.error?.code) {
        code = body.error.code;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error bodies
    }
    throw new ApiError(message, response.status, code);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function listTransactions(params?: {
  month?: string;
  category?: string;
}): Promise<Transaction[]> {
  const query = new URLSearchParams();
  if (params?.month) {
    query.set("month", params.month);
  }
  if (params?.category) {
    query.set("category", params.category);
  }
  const qs = query.toString();
  return request<Transaction[]>(`/transactions${qs ? `?${qs}` : ""}`);
}

export function createTransaction(
  payload: TransactionCreateInput
): Promise<Transaction> {
  return request<Transaction>("/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTransaction(
  id: number,
  payload: TransactionUpdateInput
): Promise<Transaction> {
  return request<Transaction>(`/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteTransaction(id: number): Promise<void> {
  return request<void>(`/transactions/${id}`, {
    method: "DELETE",
  });
}

export function getMonthlySummary(month: string): Promise<MonthlySummary> {
  const query = new URLSearchParams({ month });
  return request<MonthlySummary>(`/summary?${query.toString()}`);
}

export function upsertMonthlyBudget(
  month: string,
  expenseLimit: string
): Promise<BudgetResponse> {
  return request<BudgetResponse>(`/budgets/${encodeURIComponent(month)}`, {
    method: "PUT",
    body: JSON.stringify({ expense_limit: expenseLimit }),
  });
}

export function compareScenarios(
  payload: ScenarioCompareRequest
): Promise<ScenarioCompareResponse> {
  return request<ScenarioCompareResponse>("/scenarios/compare", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function explainScenarios(
  payload: ScenarioCompareRequest
): Promise<ScenarioExplainResponse> {
  return request<ScenarioExplainResponse>("/scenarios/explain", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
