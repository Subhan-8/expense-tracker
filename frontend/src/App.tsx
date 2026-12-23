import { TransactionsPage } from "./pages/TransactionsPage";

export function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>Expense &amp; Budget Manager</h1>
          <p className="subtitle">Personal Finance Demo Profile (PKR)</p>
        </div>
        <nav className="nav-tabs" aria-label="Main navigation">
          <span className="nav-tab nav-tab-active">Transactions</span>
        </nav>
      </header>
      <main className="main-content">
        <TransactionsPage />
      </main>
    </div>
  );
}

export default App;
