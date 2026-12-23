import { FormEvent, useCallback, useEffect, useState } from "react";
import { getMonthlySummary, upsertMonthlyBudget } from "../api/client";
import { CategoryChart } from "../components/CategoryChart";
import type { MonthlySummary } from "../types/finance";
import { formatPKR } from "../utils/format";

export function DashboardPage() {
  const [month, setMonth] = useState("2026-12");
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [budgetInput, setBudgetInput] = useState("");
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [budgetSuccess, setBudgetSuccess] = useState<string | null>(null);

  const loadSummary = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMonthlySummary(targetMonth);
      setSummary(data);
      setBudgetInput(
        data.budget_status.expense_limit !== null
          ? String(data.budget_status.expense_limit)
          : ""
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load monthly summary."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(month);
  }, [month, loadSummary]);

  async function handleBudgetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBudgetError(null);
    setBudgetSuccess(null);

    const parsed = Number(budgetInput);
    if (!budgetInput.trim() || Number.isNaN(parsed) || parsed < 0) {
      setBudgetError("Monthly budget limit must be 0 PKR or greater.");
      return;
    }

    setBudgetSaving(true);
    try {
      await upsertMonthlyBudget(month, parsed.toFixed(2));
      setBudgetSuccess(`Budget updated for ${month}.`);
      await loadSummary(month);
    } catch (err) {
      setBudgetError(
        err instanceof Error ? err.message : "Failed to update budget."
      );
    } finally {
      setBudgetSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <h2>Monthly Overview</h2>
          <label className="filter-field">
            <span>Select Month</span>
            <input
              aria-label="Dashboard month"
              type="month"
              value={month}
              onChange={(e) => {
                setBudgetSuccess(null);
                setBudgetError(null);
                setMonth(e.target.value);
              }}
            />
          </label>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="muted">Loading dashboard...</p>
        ) : summary ? (
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Monthly Income</span>
              <strong className="kpi-value kpi-income">
                {formatPKR(summary.monthly_income)}
              </strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Monthly Expenses</span>
              <strong className="kpi-value kpi-expense">
                {formatPKR(summary.monthly_expenses)}
              </strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Net Balance</span>
              <strong
                className={`kpi-value ${
                  Number(summary.net_balance) < 0 ? "kpi-expense" : ""
                }`}
              >
                {formatPKR(summary.net_balance)}
              </strong>
            </div>
          </div>
        ) : null}
      </section>

      {summary && !loading && (
        <>
          <section className="card">
            <div className="card-header">
              <h2>Monthly Budget</h2>
              {summary.budget_status.is_configured ? (
                <span
                  className={`badge ${
                    summary.budget_status.is_exceeded
                      ? "badge-expense"
                      : "badge-income"
                  }`}
                >
                  {summary.budget_status.is_exceeded
                    ? "Limit Exceeded"
                    : "Within Budget"}
                </span>
              ) : (
                <span className="badge badge-neutral">Not Configured</span>
              )}
            </div>

            {summary.budget_status.is_configured ? (
              <div className="kpi-grid budget-metrics">
                <div className="kpi-card">
                  <span className="kpi-label">Budget Limit</span>
                  <strong className="kpi-value">
                    {formatPKR(summary.budget_status.expense_limit ?? "0")}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Amount Spent</span>
                  <strong className="kpi-value">
                    {formatPKR(summary.budget_status.amount_spent)}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Remaining Budget</span>
                  <strong
                    className={`kpi-value ${
                      summary.budget_status.is_exceeded ? "kpi-expense" : ""
                    }`}
                  >
                    {formatPKR(summary.budget_status.remaining_budget ?? "0")}
                  </strong>
                </div>
                <div className="kpi-card">
                  <span className="kpi-label">Usage</span>
                  <strong className="kpi-value">
                    {summary.budget_status.usage_percent ?? "0.00"}%
                  </strong>
                </div>
              </div>
            ) : (
              <p className="muted">
                No spending limit configured for {month}. Set one below to track
                budget status.
              </p>
            )}

            <form
              className="budget-form"
              onSubmit={handleBudgetSubmit}
              noValidate
            >
              {budgetError && (
                <div className="alert alert-error" role="alert">
                  {budgetError}
                </div>
              )}
              {budgetSuccess && (
                <div className="alert alert-success" role="status">
                  {budgetSuccess}
                </div>
              )}
              <div className="budget-form-row">
                <label className="field">
                  <span>Monthly Expense Limit (PKR)</span>
                  <input
                    aria-label="Monthly Expense Limit (PKR)"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 90000.00"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    disabled={budgetSaving}
                  />
                </label>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={budgetSaving}
                >
                  {budgetSaving ? "Saving..." : "Save Budget"}
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Spending by Category</h2>
            </div>
            <CategoryChart data={summary.spending_by_category} />
            {summary.spending_by_category.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="num">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.spending_by_category.map((item) => (
                      <tr key={item.category}>
                        <td>{item.category}</td>
                        <td className="num">{formatPKR(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
