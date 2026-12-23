import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/client";
import type { MonthlySummary } from "../types/finance";
import { DashboardPage } from "./DashboardPage";

vi.mock("../api/client", () => ({
  getMonthlySummary: vi.fn(),
  upsertMonthlyBudget: vi.fn(),
}));

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 600, height: 280 }}>{children}</div>
    ),
  };
});

const SAMPLE_SUMMARY: MonthlySummary = {
  month: "2026-12",
  monthly_income: "100000.00",
  monthly_expenses: "75000.00",
  net_balance: "25000.00",
  spending_by_category: [
    { category: "Housing", total: "32000.00" },
    { category: "Groceries", total: "18000.00" },
  ],
  budget_status: {
    is_configured: true,
    expense_limit: "90000.00",
    amount_spent: "75000.00",
    remaining_budget: "15000.00",
    is_exceeded: false,
    usage_percent: "83.33",
  },
};

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders monthly totals, budget status, and category breakdown", async () => {
    vi.mocked(api.getMonthlySummary).mockResolvedValue(SAMPLE_SUMMARY);

    render(<DashboardPage />);

    expect(screen.getByText("Loading dashboard...")).toBeInTheDocument();
    expect(await screen.findByText(/PKR 100,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/PKR 25,000\.00/)).toBeInTheDocument();
    expect(screen.getByText("Within Budget")).toBeInTheDocument();
    expect(screen.getByText(/PKR 90,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/PKR 15,000\.00/)).toBeInTheDocument();
    expect(screen.getByText("Housing")).toBeInTheDocument();
    expect(screen.getByTestId("category-chart")).toBeInTheDocument();
  });

  it("reloads summary when month selection changes", async () => {
    vi.mocked(api.getMonthlySummary).mockResolvedValue(SAMPLE_SUMMARY);
    const user = userEvent.setup();

    render(<DashboardPage />);
    await waitFor(() =>
      expect(api.getMonthlySummary).toHaveBeenCalledWith("2026-12")
    );

    const monthInput = screen.getByLabelText("Dashboard month");
    await user.clear(monthInput);
    await user.type(monthInput, "2026-11");

    await waitFor(() =>
      expect(api.getMonthlySummary).toHaveBeenCalledWith("2026-11")
    );
  });

  it("validates negative budget and submits valid budget update", async () => {
    vi.mocked(api.getMonthlySummary).mockResolvedValue(SAMPLE_SUMMARY);
    vi.mocked(api.upsertMonthlyBudget).mockResolvedValue({
      id: 1,
      month: "2026-12",
      expense_limit: "60000.00",
    });
    const user = userEvent.setup();

    render(<DashboardPage />);
    await screen.findByText("Within Budget");

    const limitInput = screen.getByLabelText("Monthly Expense Limit (PKR)");
    await user.clear(limitInput);
    await user.type(limitInput, "-100");
    await user.click(screen.getByRole("button", { name: "Save Budget" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Monthly budget limit must be 0 PKR or greater."
    );
    expect(api.upsertMonthlyBudget).not.toHaveBeenCalled();

    await user.clear(limitInput);
    await user.type(limitInput, "60000");
    await user.click(screen.getByRole("button", { name: "Save Budget" }));

    await waitFor(() => {
      expect(api.upsertMonthlyBudget).toHaveBeenCalledWith("2026-12", "60000.00");
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Budget updated for 2026-12."
    );
  });

  it("displays error state when summary request fails", async () => {
    vi.mocked(api.getMonthlySummary).mockRejectedValue(
      new Error("Network failure")
    );

    render(<DashboardPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Network failure"
    );
  });
});
