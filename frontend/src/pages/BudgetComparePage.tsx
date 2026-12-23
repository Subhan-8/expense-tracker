import { FormEvent, useState } from "react";
import { compareScenarios, explainScenarios } from "../api/client";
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

function riskBadgeClass(risk: RiskLevel): string {
  if (risk === "LOW") return "badge badge-income";
  if (risk === "MEDIUM") return "badge badge-warning";
  return "badge badge-expense";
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
    <div className="page-stack">
      <form className="card form-grid" onSubmit={handleCompare} noValidate>
        <div className="card-header">
          <h2>Budget &amp; Package Comparison</h2>
          {packages.length < 3 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addPackage}
            >
              + Add Package
            </button>
          )}
        </div>

        {validationError && (
          <div className="alert alert-error" role="alert">
            {validationError}
          </div>
        )}
        {compareError && (
          <div className="alert alert-error" role="alert">
            {compareError}
          </div>
        )}

        <div className="fields-row">
          <label className="field">
            <span>Monthly Income (PKR)</span>
            <input
              aria-label="Monthly Income (PKR)"
              type="number"
              min="0"
              step="0.01"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Monthly Expenses (PKR)</span>
            <input
              aria-label="Monthly Expenses (PKR)"
              type="number"
              min="0"
              step="0.01"
              value={monthlyExpenses}
              onChange={(e) => setMonthlyExpenses(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Monthly Budget (PKR, optional)</span>
            <input
              aria-label="Monthly Budget (PKR)"
              type="number"
              min="0"
              step="0.01"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Horizon (1–12 Months)</span>
            <input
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

        <div className="packages-grid">
          {packages.map((pkg, idx) => (
            <div key={idx} className="package-card">
              <div className="package-card-header">
                <strong>Package {idx + 1}</strong>
                {packages.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => removePackage(idx)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <label className="field">
                <span>Package Name</span>
                <input
                  aria-label={`Package ${idx + 1} Name`}
                  type="text"
                  value={pkg.name}
                  onChange={(e) =>
                    updatePackageField(idx, "name", e.target.value)
                  }
                />
              </label>

              <label className="field">
                <span>One-time Cost (PKR)</span>
                <input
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

              <label className="field">
                <span>Monthly Cost (PKR)</span>
                <input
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

              <label className="field">
                <span>Expected Monthly Savings (PKR)</span>
                <input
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

              <label className="field">
                <span>Benefits</span>
                <input
                  aria-label={`Package ${idx + 1} Benefits`}
                  type="text"
                  value={pkg.benefits}
                  onChange={(e) =>
                    updatePackageField(idx, "benefits", e.target.value)
                  }
                />
              </label>

              <label className="field">
                <span>Assumptions</span>
                <input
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

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={comparing || aiLoading}
          >
            {comparing ? "Calculating..." : "Compare Packages"}
          </button>
        </div>
      </form>

      {comparison && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Deterministic Comparison ({comparison.horizon_months} Months)</h2>
              <p className="subtitle">
                Baseline Monthly Balance: {formatPKR(comparison.baseline_balance)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleAnalyzeWithAI()}
              disabled={aiLoading}
            >
              {aiLoading ? "Analyzing with AI..." : "Analyze with AI"}
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Metric (PKR)</th>
                  {comparison.results.map((pkg) => (
                    <th key={pkg.name} className="num">
                      {pkg.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>One-time Cost</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.one_time_cost)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Monthly Cost</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.monthly_cost)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Assumed Monthly Savings</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.expected_monthly_savings)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Total Package Cost</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.total_package_cost)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Estimated Expense Reduction</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.estimated_expense_reduction)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Net Cost vs. Baseline</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.net_cost_vs_baseline)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Month 1 Balance</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.projected_first_month_balance)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Recurring Balance</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.projected_recurring_balance)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Stress Test (Month 1 / Recurring)</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {formatPKR(pkg.stress_first_month_balance)} /{" "}
                      {formatPKR(pkg.stress_recurring_balance)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Budget Status</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      {pkg.first_month_over_budget || pkg.recurring_over_budget ? (
                        <span className="badge badge-expense">Over Budget</span>
                      ) : (
                        <span className="badge badge-income">Within Budget</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Affordability Risk</td>
                  {comparison.results.map((pkg) => (
                    <td key={pkg.name} className="num">
                      <span className={riskBadgeClass(pkg.risk_level)}>
                        {pkg.risk_level}
                      </span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {comparison.results.some((pkg) => pkg.budget_warning) && (
            <div className="warnings-stack">
              {comparison.results
                .filter((pkg) => pkg.budget_warning)
                .map((pkg) => (
                  <div
                    key={pkg.name}
                    className="alert alert-warning"
                    role="note"
                  >
                    <strong>{pkg.name}:</strong> {pkg.budget_warning}
                  </div>
                ))}
            </div>
          )}

          {aiResult && (
            <div className="ai-panel">
              <h3>AI Trade-off Explanation</h3>
              {!aiResult.ai_available || !aiResult.ai_explanation ? (
                <div className="alert alert-warning" role="alert">
                  {aiResult.ai_error ||
                    "AI analysis is currently unavailable."}
                </div>
              ) : (
                <div className="ai-content">
                  <p>{aiResult.ai_explanation.overview}</p>
                  <div className="packages-grid">
                    {aiResult.ai_explanation.packages.map((pkg) => (
                      <div key={pkg.name} className="package-card">
                        <strong>{pkg.name}</strong>
                        <p className="muted">{pkg.risk_explanation}</p>
                        <div>
                          <strong>Advantages</strong>
                          <ul>
                            {pkg.advantages.map((adv, idx) => (
                              <li key={idx}>{adv}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong>Downsides</strong>
                          <ul>
                            {pkg.downsides.map((down, idx) => (
                              <li key={idx}>{down}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p>
                    <strong>Uncertainty &amp; Assumptions:</strong>{" "}
                    {aiResult.ai_explanation.uncertainty}
                  </p>
                  <div>
                    <strong>Questions to Verify:</strong>
                    <ul>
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
        </section>
      )}
    </div>
  );
}
