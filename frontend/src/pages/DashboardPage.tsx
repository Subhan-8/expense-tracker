import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { getMonthlySummary, upsertMonthlyBudget } from "../api/client";
import { CategoryChart } from "../components/CategoryChart";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/app-card";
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

  const usagePct = summary?.budget_status.usage_percent
    ? Math.min(100, Math.max(0, Number(summary.budget_status.usage_percent)))
    : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Monthly Overview</CardTitle>
            <p className="text-xs text-slate-500">
              Income, spending, and net cashflow for the selected month
            </p>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            <span>Select Month</span>
            <Input
              aria-label="Dashboard month"
              type="month"
              className="w-44"
              value={month}
              onChange={(e) => {
                setBudgetSuccess(null);
                setBudgetError(null);
                setMonth(e.target.value);
              }}
            />
          </label>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          )}

          {loading ? (
            <p className="text-sm text-slate-500">Loading dashboard...</p>
          ) : summary ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Monthly Income
                  </span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <strong className="mt-2 block text-xl font-bold tabular-nums text-emerald-700">
                  {formatPKR(summary.monthly_income)}
                </strong>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Monthly Expenses
                  </span>
                  <TrendingDown className="h-4 w-4 text-rose-600" />
                </div>
                <strong className="mt-2 block text-xl font-bold tabular-nums text-rose-700">
                  {formatPKR(summary.monthly_expenses)}
                </strong>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Net Balance
                  </span>
                  <Wallet className="h-4 w-4 text-slate-600" />
                </div>
                <strong
                  className={`mt-2 block text-xl font-bold tabular-nums ${
                    Number(summary.net_balance) < 0
                      ? "text-rose-700"
                      : "text-slate-900"
                  }`}
                >
                  {formatPKR(summary.net_balance)}
                </strong>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {summary && !loading && (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Monthly Budget</CardTitle>
                <p className="text-xs text-slate-500">
                  Track spending against your configured PKR monthly limit
                </p>
              </div>
              {summary.budget_status.is_configured ? (
                <StatusBadge
                  tone={
                    summary.budget_status.is_exceeded ? "danger" : "success"
                  }
                >
                  {summary.budget_status.is_exceeded
                    ? "Limit Exceeded"
                    : "Within Budget"}
                </StatusBadge>
              ) : (
                <StatusBadge tone="neutral">Not Configured</StatusBadge>
              )}
            </CardHeader>

            <CardContent className="space-y-5">
              {summary.budget_status.is_configured ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                      <span className="text-xs font-medium text-slate-500">
                        Budget Limit
                      </span>
                      <strong className="mt-1 block text-base font-bold tabular-nums text-slate-900">
                        {formatPKR(summary.budget_status.expense_limit ?? "0")}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                      <span className="text-xs font-medium text-slate-500">
                        Amount Spent
                      </span>
                      <strong className="mt-1 block text-base font-bold tabular-nums text-slate-900">
                        {formatPKR(summary.budget_status.amount_spent)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                      <span className="text-xs font-medium text-slate-500">
                        Remaining Budget
                      </span>
                      <strong
                        className={`mt-1 block text-base font-bold tabular-nums ${
                          summary.budget_status.is_exceeded
                            ? "text-rose-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {formatPKR(summary.budget_status.remaining_budget ?? "0")}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
                      <span className="text-xs font-medium text-slate-500">
                        Usage
                      </span>
                      <strong className="mt-1 block text-base font-bold tabular-nums text-slate-900">
                        {summary.budget_status.usage_percent ?? "0.00"}%
                      </strong>
                    </div>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        summary.budget_status.is_exceeded
                          ? "bg-rose-600"
                          : "bg-emerald-600"
                      }`}
                      style={{ width: `${usagePct}%` }}
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  No spending limit configured for {month}. Set one below to
                  track budget status.
                </p>
              )}

              <form
                className="space-y-3 border-t border-slate-100 pt-4"
                onSubmit={handleBudgetSubmit}
                noValidate
              >
                {budgetError && (
                  <Alert variant="destructive" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                    <AlertDescription>
                      {budgetError}
                    </AlertDescription>
                  </Alert>
                )}
                {budgetSuccess && (
                  <Alert className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800" role="status">
                    <AlertDescription className="block text-inherit">
                      {budgetSuccess}
                    </AlertDescription>
                  </Alert>
                )}
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Monthly Expense Limit (PKR)</span>
                    <Input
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
                  <Button type="submit" disabled={budgetSaving}>
                    {budgetSaving ? "Saving..." : "Save Budget"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Spending by Category</CardTitle>
                <p className="text-xs text-slate-500">
                  Expense distribution across categories for {month}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <CategoryChart data={summary.spending_by_category} />
              {summary.spending_by_category.length > 0 && (
                <div className="overflow-x-auto">
                  <Table className="w-full border-collapse text-sm">
                    <TableHeader>
                      <TableRow className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <TableHead className="py-2.5 pr-4">Category</TableHead>
                        <TableHead className="py-2.5 text-right">Total Spent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-slate-100">
                      {summary.spending_by_category.map((item) => (
                        <TableRow key={item.category} className="hover:bg-slate-50/60">
                          <TableCell className="py-2.5 pr-4 font-medium text-slate-800">
                            {item.category}
                          </TableCell>
                          <TableCell className="py-2.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatPKR(item.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
