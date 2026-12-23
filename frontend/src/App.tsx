import { useState } from "react";
import { DashboardPage } from "./pages/DashboardPage";
import { TransactionsPage } from "./pages/TransactionsPage";

type ActiveTab = "dashboard" | "transactions";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>Expense &amp; Budget Manager</h1>
          <p className="subtitle">Personal Finance Demo Profile (PKR)</p>
        </div>
        <nav className="nav-tabs" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-tab ${
              activeTab === "dashboard" ? "nav-tab-active" : ""
            }`}
            onClick={() => setActiveTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-tab ${
              activeTab === "transactions" ? "nav-tab-active" : ""
            }`}
            onClick={() => setActiveTab("transactions")}
          >
            Transactions
          </button>
        </nav>
      </header>
      <main className="main-content">
        {activeTab === "dashboard" ? <DashboardPage /> : <TransactionsPage />}
      </main>
    </div>
  );
}

export default App;
