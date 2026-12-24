import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/client";
import type { ScenarioCompareResponse } from "../types/finance";
import { BudgetComparePage } from "./BudgetComparePage";

vi.mock("../api/client", () => ({
  compareScenarios: vi.fn(),
  explainScenarios: vi.fn(),
}));

const MOCK_COMPARISON: ScenarioCompareResponse = {
  monthly_income: "100000.00",
  monthly_expenses: "75000.00",
  monthly_budget: "90000.00",
  horizon_months: 6,
  baseline_balance: "25000.00",
  results: [
    {
      name: "Basic",
      one_time_cost: "5000.00",
      monthly_cost: "8000.00",
      expected_monthly_savings: "2000.00",
      benefits: "Standard access",
      assumptions: "Assumes 2,000 savings",
      baseline_balance: "25000.00",
      total_package_cost: "53000.00",
      estimated_expense_reduction: "12000.00",
      net_cost_vs_baseline: "41000.00",
      projected_recurring_balance: "19000.00",
      projected_first_month_balance: "14000.00",
      stress_first_month_balance: "12000.00",
      stress_recurring_balance: "17000.00",
      recurring_spending: "81000.00",
      first_month_spending: "86000.00",
      first_month_over_budget: false,
      recurring_over_budget: false,
      budget_warning: null,
      risk_level: "LOW",
    },
    {
      name: "Premium",
      one_time_cost: "20000.00",
      monthly_cost: "12000.00",
      expected_monthly_savings: "5000.00",
      benefits: "Additional service coverage",
      assumptions: "Assumes 5,000 savings",
      baseline_balance: "25000.00",
      total_package_cost: "92000.00",
      estimated_expense_reduction: "30000.00",
      net_cost_vs_baseline: "62000.00",
      projected_recurring_balance: "18000.00",
      projected_first_month_balance: "-2000.00",
      stress_first_month_balance: "-7000.00",
      stress_recurring_balance: "13000.00",
      recurring_spending: "82000.00",
      first_month_spending: "102000.00",
      first_month_over_budget: true,
      recurring_over_budget: false,
      budget_warning: "Projected first-month spending exceeds the PKR 90,000.00 monthly budget.",
      risk_level: "HIGH",
    },
  ],
};

describe("BudgetComparePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates savings exceeding expenses before calling API", async () => {
    const user = userEvent.setup();
    render(<BudgetComparePage />);

    const savingsInput = screen.getByLabelText("Package 1 Expected Savings");
    await user.clear(savingsInput);
    await user.type(savingsInput, "80000");
    await user.click(screen.getByRole("button", { name: "Compare Packages" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "cannot exceed existing monthly expenses"
    );
    expect(api.compareScenarios).not.toHaveBeenCalled();
  });

  it("renders deterministic comparison results, risk badges, and budget warnings without calling AI", async () => {
    vi.mocked(api.compareScenarios).mockResolvedValue(MOCK_COMPARISON);
    const user = userEvent.setup();

    render(<BudgetComparePage />);
    await user.click(screen.getByRole("button", { name: "Compare Packages" }));

    expect(await screen.findByText("LOW")).toBeInTheDocument();
    expect(screen.getByText("HIGH")).toBeInTheDocument();
    expect(screen.getByText("Additional service coverage")).toBeInTheDocument();
    expect(screen.getByText(/PKR 53,000\.00/)).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("exceeds the PKR 90,000.00");
    expect(api.explainScenarios).not.toHaveBeenCalled();
  });

  it("calls AI only on Analyze click and handles AI unavailable fallback", async () => {
    vi.mocked(api.compareScenarios).mockResolvedValue(MOCK_COMPARISON);
    vi.mocked(api.explainScenarios).mockResolvedValue({
      comparison: MOCK_COMPARISON,
      ai_available: false,
      ai_error: "AI analysis is unavailable because GEMINI_API_KEY is not configured.",
      ai_explanation: null,
    });
    const user = userEvent.setup();

    render(<BudgetComparePage />);
    await user.click(screen.getByRole("button", { name: "Compare Packages" }));
    await screen.findByText("LOW");

    await user.click(screen.getByRole("button", { name: "Analyze with AI" }));

    await waitFor(() => expect(api.explainScenarios).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "GEMINI_API_KEY is not configured"
    );
    // Deterministic results remain visible
    expect(screen.getByText("LOW")).toBeInTheDocument();
  });
});
