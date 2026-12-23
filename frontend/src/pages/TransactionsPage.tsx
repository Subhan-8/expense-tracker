import { useCallback, useEffect, useState } from "react";
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "../api/client";
import { TransactionForm } from "../components/TransactionForm";
import type { Transaction, TransactionCreateInput } from "../types/finance";
import { formatPKR } from "../utils/format";

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthFilter, setMonthFilter] = useState("2026-12");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listTransactions({
        month: monthFilter || undefined,
        category: categoryFilter.trim() || undefined,
      });
      setTransactions(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load transactions."
      );
    } finally {
      setLoading(false);
    }
  }, [monthFilter, categoryFilter]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  async function handleFormSubmit(payload: TransactionCreateInput) {
    setSubmitting(true);
    setError(null);
    try {
      if (editing) {
        await updateTransaction(editing.id, payload);
        setEditing(null);
      } else {
        await createTransaction(payload);
      }
      await loadTransactions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save transaction."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteTransaction(id);
      if (editing?.id === id) {
        setEditing(null);
      }
      await loadTransactions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete transaction."
      );
    }
  }

  return (
    <div className="page-stack">
      <TransactionForm
        editingTransaction={editing}
        submitting={submitting}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => setEditing(null)}
      />

      <section className="card">
        <div className="card-header">
          <h2>Transactions</h2>
          <div className="filters-row">
            <label className="filter-field">
              <span>Month</span>
              <input
                aria-label="Filter by month"
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
              />
            </label>
            <label className="filter-field">
              <span>Filter Category</span>
              <input
                aria-label="Filter by category"
                type="text"
                placeholder="All categories"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              />
            </label>
            {(monthFilter || categoryFilter) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMonthFilter("");
                  setCategoryFilter("");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="muted">Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p className="muted">
            No transactions found for the selected filters.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th className="num">Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{tx.transaction_date}</td>
                    <td>
                      <span className={`badge badge-${tx.type}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td>{tx.category}</td>
                    <td>{tx.description}</td>
                    <td className="num">{formatPKR(tx.amount)}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="btn btn-small btn-secondary"
                        onClick={() => setEditing(tx)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() => void handleDelete(tx.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
