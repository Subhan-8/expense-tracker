import { FormEvent, useEffect, useState } from "react";
import type {
  Transaction,
  TransactionCreateInput,
  TransactionType,
} from "../types/finance";

interface TransactionFormProps {
  editingTransaction: Transaction | null;
  submitting: boolean;
  onSubmit: (payload: TransactionCreateInput) => Promise<void>;
  onCancelEdit: () => void;
}

const DEFAULT_CATEGORIES = [
  "Salary",
  "Freelance",
  "Housing",
  "Groceries",
  "Transport",
  "Utilities",
  "Dining",
  "Healthcare",
  "Other",
];

export function TransactionForm({
  editingTransaction,
  submitting,
  onSubmit,
  onCancelEdit,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Groceries");
  const [description, setDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState("2026-12-01");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description);
      setTransactionDate(editingTransaction.transaction_date);
      setValidationError(null);
    } else {
      setType("expense");
      setAmount("");
      setCategory("Groceries");
      setDescription("");
      setTransactionDate("2026-12-01");
      setValidationError(null);
    }
  }, [editingTransaction]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsedAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setValidationError("Amount must be greater than 0 PKR.");
      return;
    }
    if (!category.trim()) {
      setValidationError("Category is required.");
      return;
    }
    if (!description.trim()) {
      setValidationError("Description is required.");
      return;
    }
    if (!transactionDate) {
      setValidationError("Transaction date is required.");
      return;
    }

    await onSubmit({
      type,
      amount: parsedAmount.toFixed(2),
      category: category.trim(),
      description: description.trim(),
      transaction_date: transactionDate,
    });

    if (!editingTransaction) {
      setAmount("");
      setDescription("");
    }
  }

  return (
    <form className="card form-grid" onSubmit={handleSubmit} noValidate>
      <div className="card-header">
        <h2>{editingTransaction ? "Edit Transaction" : "Add Transaction"}</h2>
        {editingTransaction && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancelEdit}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
      </div>

      {validationError && (
        <div className="alert alert-error" role="alert">
          {validationError}
        </div>
      )}

      <div className="fields-row">
        <label className="field">
          <span>Type</span>
          <select
            aria-label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            disabled={submitting}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>

        <label className="field">
          <span>Amount (PKR)</span>
          <input
            aria-label="Amount (PKR)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="e.g. 5000.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Category</span>
          <input
            aria-label="Category"
            list="transaction-categories"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={submitting}
          />
          <datalist id="transaction-categories">
            {DEFAULT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </label>

        <label className="field">
          <span>Date</span>
          <input
            aria-label="Date"
            type="date"
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            disabled={submitting}
          />
        </label>
      </div>

      <label className="field">
        <span>Description</span>
        <input
          aria-label="Description"
          type="text"
          placeholder="e.g. Monthly groceries"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
        />
      </label>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? "Saving..."
            : editingTransaction
              ? "Update Transaction"
              : "Add Transaction"}
        </button>
      </div>
    </form>
  );
}
