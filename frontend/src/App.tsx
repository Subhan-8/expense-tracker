import { useState } from "react";
import {
  ArrowLeftRight,
  LayoutDashboard,
  Scale,
  Wallet,
} from "lucide-react";
import { BudgetComparePage } from "./pages/BudgetComparePage";
import { DashboardPage } from "./pages/DashboardPage";
import { TransactionsPage } from "./pages/TransactionsPage";
import { cn } from "./lib/utils";

type ActiveTab = "dashboard" | "transactions" | "compare";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "compare", label: "Budget & Compare", icon: Scale },
];

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              Expense Manager
            </h1>
            <p className="text-xs text-slate-500">Demo Profile · PKR</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    isActive ? "text-emerald-600" : "text-slate-400"
                  )}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-lg bg-emerald-50/70 p-3 text-xs text-emerald-900">
            <p className="font-semibold">Deterministic Engine</p>
            <p className="mt-0.5 text-emerald-700">
              All calculations run in Python Decimal. AI explains results only.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col">
        {/* Mobile Header & Nav */}
        <header className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Wallet className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900">
                  Expense &amp; Budget Manager
                </h1>
                <p className="text-xs text-slate-500">Demo Profile (PKR)</p>
              </div>
            </div>
          </div>
          <nav
            className="mt-3 flex gap-1.5 overflow-x-auto pb-1"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    isActive
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === "dashboard" ? (
            <DashboardPage />
          ) : activeTab === "transactions" ? (
            <TransactionsPage />
          ) : (
            <BudgetComparePage />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
