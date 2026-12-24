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
import { FormEvent, useState } from "react";
import { Sparkles } from "lucide-react";
import { compareScenarios, explainScenarios } from "../api/client";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/app-card";
import type {
  PackageInput,
  RiskLevel,
  ScenarioCompareRequest,
  ScenarioCompareResponse,
  ScenarioExplainResponse,
} from "../types/finance";
import { formatPKR } from "../utils/format";

const DEMO_PACKAGES: PackageInput[] = [
  {
    name: "Basic",
    one_time_cost: "5000",
    monthly_cost: "8000",
    expected_monthly_savings: "2000",
    benefits: "Standard access",
    assumptions: "Assumes PKR 2,000 monthly expense reduction",
  },
  {
    name: "Premium",
    one_time_cost: "20000",
    monthly_cost: "12000",
    expected_monthly_savings: "5000",
    benefits: "Additional service coverage",
    assumptions: "Assumes PKR 5,000 monthly expense reduction",
  },
  {
    name: "Flexible",
    one_time_cost: "15000",
    monthly_cost: "12000",
    expected_monthly_savings: "8000",
    benefits: "Flexible usage",
    assumptions: "Assumes PKR 8,000 monthly expense reduction",
  },
];

function riskBadgeVariant(risk: RiskLevel): "success" | "warning" | "danger" {
  if (risk === "LOW") return "success";
  if (risk === "MEDIUM") return "warning";
  return "danger";
}

export function BudgetComparePage() {
  const [monthlyIncome, setMonthlyIncome] = useState("100000");
  const [monthlyExpenses, setMonthlyExpenses] = useState("75000");
  const [monthlyBudget, setMonthlyBudget] = useState("90000");
  const [horizonMonths, setHorizonMonths] = useState("6");
  const [packages, setPackages] = useState<PackageInput[]>(DEMO_PACKAGES);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<ScenarioCompareResponse | null>(
    null
  );

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<ScenarioExplainResponse | null>(null);

  function updatePackageField(
    index: number,
    field: keyof PackageInput,
    value: string
  ) {
    setPackages((prev) =>
      prev.map((pkg, idx) => (idx === index ? { ...pkg, [field]: value } : pkg))
    );
  }

  function addPackage() {
    if (packages.length >= 3) return;
    setPackages((prev) => [
      ...prev,
      {
        name: `Option ${prev.length + 1}`,
        one_time_cost: "0",
        monthly_cost: "0",
        expected_monthly_savings: "0",
        benefits: "",
        assumptions: "",
      },
    ]);
  }

  function removePackage(index: number) {
    if (packages.length <= 2) return;
    setPackages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function buildValidatedPayload(): ScenarioCompareRequest | null {
    setValidationError(null);

    const income = Number(monthlyIncome);
    const expenses = Number(monthlyExpenses);
    const horizon = Number(horizonMonths);

    if (monthlyIncome.trim() === "" || Number.isNaN(income) || income < 0) {
      setValidationError("Monthly income must be 0 PKR or greater.");
      return null;
    }
    if (
      monthlyExpenses.trim() === "" ||
      Number.isNaN(expenses) ||
      expenses < 0
    ) {
      setValidationError("Monthly expenses must be 0 PKR or greater.");
      return null;
    }

    let budgetValue: string | null = null;
    if (monthlyBudget.trim() !== "") {
      const parsedBudget = Number(monthlyBudget);
      if (Number.isNaN(parsedBudget) || parsedBudget < 0) {
        setValidationError("Monthly budget must be 0 PKR or greater.");
        return null;
      }
      budgetValue = parsedBudget.toFixed(2);
    }

    if (!Number.isInteger(horizon) || horizon < 1 || horizon > 12) {
      setValidationError("Comparison horizon must be between 1 and 12 months.");
      return null;
    }

    if (packages.length < 2 || packages.length > 3) {
      setValidationError("Enter 2 or 3 packages to compare.");
      return null;
    }

    const seenNames = new Set<string>();
    const normalizedPackages: PackageInput[] = [];

    for (const pkg of packages) {
      const trimmedName = pkg.name.trim();
      if (!trimmedName) {
        setValidationError("Every package must have a name.");
        return null;
      }
      const lowerName = trimmedName.toLowerCase();
      if (seenNames.has(lowerName)) {
        setValidationError(`Duplicate package name: "${trimmedName}".`);
        return null;
      }
      seenNames.add(lowerName);

      const oneTime = Number(pkg.one_time_cost);
      const monthly = Number(pkg.monthly_cost);
      const savings = Number(pkg.expected_monthly_savings);

      if (
        pkg.one_time_cost.trim() === "" ||
        Number.isNaN(oneTime) ||
        oneTime < 0 ||
        pkg.monthly_cost.trim() === "" ||
        Number.isNaN(monthly) ||
        monthly < 0 ||
        pkg.expected_monthly_savings.trim() === "" ||
        Number.isNaN(savings) ||
        savings < 0
      ) {
        setValidationError(
          `All cost and savings values for "${trimmedName}" must be 0 PKR or greater.`
        );
        return null;
      }

      if (savings > expenses) {
        setValidationError(
          `Expected monthly savings for "${trimmedName}" cannot exceed existing monthly expenses.`
        );
        return null;
      }

      normalizedPackages.push({
        name: trimmedName,
        one_time_cost: oneTime.toFixed(2),
        monthly_cost: monthly.toFixed(2),
        expected_monthly_savings: savings.toFixed(2),
        benefits: pkg.benefits.trim(),
        assumptions: pkg.assumptions.trim(),
      });
    }

    return {
      monthly_income: income.toFixed(2),
      monthly_expenses: expenses.toFixed(2),
      monthly_budget: budgetValue,
      horizon_months: horizon,
      packages: normalizedPackages,
    };
  }

  async function handleCompare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = buildValidatedPayload();
    if (!payload) return;

    setComparing(true);
    setCompareError(null);
    setAiResult(null);
    try {
      const result = await compareScenarios(payload);
      setComparison(result);
    } catch (err) {
      setCompareError(
        err instanceof Error ? err.message : "Failed to compare packages."
      );
    } finally {
      setComparing(false);
    }
  }

  async function handleAnalyzeWithAI() {
    const payload = buildValidatedPayload();
    if (!payload) return;

    setAiLoading(true);
    try {
      const response = await explainScenarios(payload);
      setComparison(response.comparison);
      setAiResult(response);
    } catch (err) {
      setAiResult({
        comparison: comparison!,
        ai_available: false,
        ai_error:
          err instanceof Error ? err.message : "AI analysis is unavailable.",
        ai_explanation: null,
      });
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={handleCompare} noValidate>
          <CardHeader>
            <div>
              <CardTitle>Budget &amp; Package Comparison</CardTitle>
              <p className="text-xs text-slate-500">
                Compare 2–3 alternative commitments against your monthly PKR baseline
              </p>
            </div>
            {packages.length < 3 && (
              <Button type="button" variant="outline" size="sm" onClick={addPackage}>
                + Add Package
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {validationError && (
              <Alert variant="destructive" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                <AlertDescription>
                  {validationError}
                </AlertDescription>
              </Alert>
            )}
            {compareError && (
              <Alert variant="destructive" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                <AlertDescription>
                  {compareError}
                </AlertDescription>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Monthly Income (PKR)</span>
                <Input
                  aria-label="Monthly Income (PKR)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Monthly Expenses (PKR)</span>
                <Input
                  aria-label="Monthly Expenses (PKR)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={monthlyExpenses}
                  onChange={(e) => setMonthlyExpenses(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Monthly Budget (PKR, optional)</span>
                <Input
                  aria-label="Monthly Budget (PKR)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Horizon (1–12 Months)</span>
                <Input
                  aria-label="Comparison Horizon (Months)"
                  type="number"
                  min="1"
                  max="12"
                  step="1"
                  value={horizonMonths}
                  onChange={(e) => setHorizonMonths(e.target.value)}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {packages.map((pkg, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm font-semibold text-slate-900">
                      Package {idx + 1}
                    </strong>
                    {packages.length > 2 && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removePackage(idx)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Package Name</span>
                    <Input
                      aria-label={`Package ${idx + 1} Name`}
                      type="text"
                      value={pkg.name}
                      onChange={(e) =>
                        updatePackageField(idx, "name", e.target.value)
                      }
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>One-time Cost (PKR)</span>
                    <Input
                      aria-label={`Package ${idx + 1} One-time Cost`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={pkg.one_time_cost}
                      onChange={(e) =>
                        updatePackageField(idx, "one_time_cost", e.target.value)
                      }
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Monthly Cost (PKR)</span>
                    <Input
                      aria-label={`Package ${idx + 1} Monthly Cost`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={pkg.monthly_cost}
                      onChange={(e) =>
                        updatePackageField(idx, "monthly_cost", e.target.value)
                      }
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Expected Monthly Savings (PKR)</span>
                    <Input
                      aria-label={`Package ${idx + 1} Expected Savings`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={pkg.expected_monthly_savings}
                      onChange={(e) =>
                        updatePackageField(
                          idx,
                          "expected_monthly_savings",
                          e.target.value
                        )
                      }
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Benefits</span>
                    <Input
                      aria-label={`Package ${idx + 1} Benefits`}
                      type="text"
                      value={pkg.benefits}
                      onChange={(e) =>
                        updatePackageField(idx, "benefits", e.target.value)
                      }
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                    <span>Assumptions</span>
                    <Input
                      aria-label={`Package ${idx + 1} Assumptions`}
                      type="text"
                      value={pkg.assumptions}
                      onChange={(e) =>
                        updatePackageField(idx, "assumptions", e.target.value)
                      }
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={comparing || aiLoading}>
                {comparing ? "Calculating..." : "Compare Packages"}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>

      {comparison && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                Deterministic Comparison ({comparison.horizon_months} Months)
              </CardTitle>
              <p className="text-xs text-slate-500">
                Baseline Monthly Balance: {formatPKR(comparison.baseline_balance)}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => void handleAnalyzeWithAI()}
              disabled={aiLoading}
            >
              <Sparkles className="h-4 w-4" />
              {aiLoading ? "Analyzing with AI..." : "Analyze with AI"}
            </Button>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-sm [&_td]:whitespace-normal [&_th]:whitespace-normal">
                <TableHeader>
                  <TableRow className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <TableHead className="py-3 pr-4">Metric (PKR)</TableHead>
                    {comparison.results.map((pkg) => (
                      <TableHead key={pkg.name} className="py-3 text-right">
                        {pkg.name}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">One-time Cost</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.one_time_cost)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">Monthly Cost</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.monthly_cost)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">
                      Assumed Monthly Savings
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.expected_monthly_savings)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow className="bg-slate-50/60 font-medium">
                    <TableCell className="py-2.5 pr-4 text-slate-800">
                      Total Package Cost
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.total_package_cost)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">
                      Estimated Expense Reduction
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.estimated_expense_reduction)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">
                      Net Cost vs. Baseline
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.net_cost_vs_baseline)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">Month 1 Balance</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.projected_first_month_balance)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">
                      Recurring Balance
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.projected_recurring_balance)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">
                      Stress Test (Month 1 / Recurring)
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right tabular-nums">
                        {formatPKR(pkg.stress_first_month_balance)} /{" "}
                        {formatPKR(pkg.stress_recurring_balance)}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">Benefits (your input)</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right">
                        {pkg.benefits || "Not provided"}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">Assumptions (your input)</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right">
                        {pkg.assumptions || "Not provided"}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 text-slate-600">Budget Status</TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right">
                        {pkg.first_month_over_budget ||
                        pkg.recurring_over_budget ? (
                          <StatusBadge tone="danger">Over Budget</StatusBadge>
                        ) : (
                          <StatusBadge tone="success">Within Budget</StatusBadge>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="py-2.5 pr-4 font-semibold text-slate-800">
                      Affordability Risk
                    </TableCell>
                    {comparison.results.map((pkg) => (
                      <TableCell key={pkg.name} className="py-2.5 text-right">
                        <StatusBadge tone={riskBadgeVariant(pkg.risk_level)}>
                          {pkg.risk_level}
                        </StatusBadge>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {comparison.results.some((pkg) => pkg.budget_warning) && (
              <div className="space-y-2">
                {comparison.results
                  .filter((pkg) => pkg.budget_warning)
                  .map((pkg) => (
                    <Alert key={pkg.name} className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900" role="note">
                      <AlertDescription className="block text-inherit">
                        <strong>{pkg.name}:</strong> {pkg.budget_warning}
                      </AlertDescription>
                    </Alert>
                  ))}
              </div>
            )}

            {aiResult && (
              <div className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="text-base font-semibold text-slate-900">
                  AI Trade-off Explanation
                </h3>
                {!aiResult.ai_available || !aiResult.ai_explanation ? (
                  <Alert className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <AlertDescription className="block text-inherit">
                      {aiResult.ai_error ||
                        "AI analysis is currently unavailable."}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-4">
                    <p className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-800">
                      {aiResult.ai_explanation.overview}
                    </p>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {aiResult.ai_explanation.packages.map((pkg) => (
                        <div
                          key={pkg.name}
                          className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm"
                        >
                          <strong className="block text-slate-900">
                            {pkg.name}
                          </strong>
                          <p className="text-xs text-slate-600">
                            {pkg.risk_explanation}
                          </p>
                          <div>
                            <strong className="text-xs uppercase tracking-wider text-emerald-700">
                              Advantages
                            </strong>
                            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                              {pkg.advantages.map((adv, idx) => (
                                <li key={idx}>{adv}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <strong className="text-xs uppercase tracking-wider text-rose-700">
                              Downsides
                            </strong>
                            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                              {pkg.downsides.map((down, idx) => (
                                <li key={idx}>{down}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-slate-700">
                      <strong>Uncertainty &amp; Assumptions:</strong>{" "}
                      {aiResult.ai_explanation.uncertainty}
                    </p>
                    <div className="text-sm text-slate-700">
                      <strong>Questions to Verify:</strong>
                      <ul className="mt-1 list-disc space-y-1 pl-5">
                        {aiResult.ai_explanation.questions_to_verify.map(
                          (q, idx) => (
                            <li key={idx}>{q}</li>
                          )
                        )}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
