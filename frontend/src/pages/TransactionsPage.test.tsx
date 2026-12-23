import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/client";
import { TransactionsPage } from "./TransactionsPage";

vi.mock("../api/client", () => ({
  listTransactions: vi.fn(),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));

describe("TransactionsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders fetched transactions in PKR", async () => {
    vi.mocked(api.listTransactions).mockResolvedValue([
      {
        id: 1,
        type: "expense",
        amount: "18000.00",
        category: "Groceries",
        description: "Monthly household groceries",
        transaction_date: "2026-12-06",
      },
    ]);

    render(<TransactionsPage />);

    expect(await screen.findByText("Monthly household groceries")).toBeInTheDocument();
    expect(screen.getByText(/PKR 18,000\.00/)).toBeInTheDocument();
  });

  it("shows validation error when submitting non-positive amount", async () => {
    vi.mocked(api.listTransactions).mockResolvedValue([]);
    const user = userEvent.setup();

    render(<TransactionsPage />);
    await waitFor(() => expect(api.listTransactions).toHaveBeenCalled());

    await user.type(screen.getByLabelText("Amount (PKR)"), "0");
    await user.type(screen.getByLabelText("Description"), "Invalid item");
    await user.click(screen.getByRole("button", { name: "Add Transaction" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Amount must be greater than 0 PKR."
    );
    expect(api.createTransaction).not.toHaveBeenCalled();
  });

  it("submits valid transaction and reloads list", async () => {
    vi.mocked(api.listTransactions).mockResolvedValue([]);
    vi.mocked(api.createTransaction).mockResolvedValue({
      id: 2,
      type: "income",
      amount: "100000.00",
      category: "Salary",
      description: "December salary",
      transaction_date: "2026-12-01",
    });
    const user = userEvent.setup();

    render(<TransactionsPage />);
    await waitFor(() => expect(api.listTransactions).toHaveBeenCalled());

    await user.selectOptions(screen.getByLabelText("Type"), "income");
    await user.type(screen.getByLabelText("Amount (PKR)"), "100000");
    await user.clear(screen.getByLabelText("Category"));
    await user.type(screen.getByLabelText("Category"), "Salary");
    await user.type(screen.getByLabelText("Description"), "December salary");
    await user.click(screen.getByRole("button", { name: "Add Transaction" }));

    await waitFor(() => {
      expect(api.createTransaction).toHaveBeenCalledWith({
        type: "income",
        amount: "100000.00",
        category: "Salary",
        description: "December salary",
        transaction_date: "2026-12-01",
      });
    });
  });
});
