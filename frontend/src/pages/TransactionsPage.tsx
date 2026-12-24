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
import { useCallback, useEffect, useState } from "react";
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "../api/client";
import { TransactionForm } from "../components/TransactionForm";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/app-card";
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
    <div className="space-y-6">
      <TransactionForm
        editingTransaction={editing}
        submitting={submitting}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => setEditing(null)}
      />

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Month</span>
              <Input
                aria-label="Filter by month"
                type="month"
                className="w-44"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Filter Category</span>
              <Input
                aria-label="Filter by category"
                type="text"
                className="w-44"
                placeholder="All categories"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              />
            </label>
            {(monthFilter || categoryFilter) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMonthFilter("");
                  setCategoryFilter("");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          )}

          {loading ? (
            <p className="text-sm text-slate-500">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No transactions found for the selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-sm">
                <TableHeader>
                  <TableRow className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <TableHead className="py-3 pr-4">Date</TableHead>
                    <TableHead className="py-3 pr-4">Type</TableHead>
                    <TableHead className="py-3 pr-4">Category</TableHead>
                    <TableHead className="py-3 pr-4">Description</TableHead>
                    <TableHead className="py-3 pr-4 text-right">Amount</TableHead>
                    <TableHead className="py-3">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <TableRow key={tx.id} className="hover:bg-slate-50/70">
                      <TableCell className="whitespace-nowrap py-3 pr-4 text-slate-600">
                        {tx.transaction_date}
                      </TableCell>
                      <TableCell className="py-3 pr-4">
                        <StatusBadge
                          tone={tx.type === "income" ? "success" : "danger"}
                        >
                          {tx.type}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="py-3 pr-4 font-medium text-slate-800">
                        {tx.category}
                      </TableCell>
                      <TableCell className="min-w-48 whitespace-normal py-3 pr-4 text-slate-600">
                        {tx.description}
                      </TableCell>
                      <TableCell className="whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums text-slate-900">
                        {formatPKR(tx.amount)}
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditing(tx)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDelete(tx.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
