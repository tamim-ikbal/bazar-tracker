"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Category = {
  id: string;
  name: string;
};

type Expense = {
  id: string;
  title: string;
  categoryId: string;
  amountMinor: number;
  expenseDate: string;
  note: string | null;
};

type ExpenseRowActionsProps = {
  expense: Expense;
  categories: Category[];
};

export function ExpenseRowActions({ expense, categories }: ExpenseRowActionsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    const ok = window.confirm("Delete this expense?");
    if (!ok) return;

    setIsLoading(true);
    const res = await fetch(`/api/workspaces/current/expenses/${expense.id}`, {
      method: "DELETE"
    });
    setIsLoading(false);

    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Failed to delete expense.");
      return;
    }

    window.location.reload();
  }

  return (
    <>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
          Edit
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete} disabled={isLoading}>
          Delete
        </Button>
      </div>
      {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}

      {isEditing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border bg-white p-4">
            <h3 className="mb-4 text-lg font-semibold">Edit Expense</h3>
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                setIsLoading(true);
                const form = new FormData(e.currentTarget);
                const payload = {
                  title: String(form.get("title") ?? ""),
                  categoryId: String(form.get("categoryId") ?? ""),
                  amountMinor: Number(form.get("amountMinor") ?? 0),
                  expenseDate: String(form.get("expenseDate") ?? ""),
                  note: String(form.get("note") ?? "")
                };

                const res = await fetch(`/api/workspaces/current/expenses/${expense.id}`, {
                  method: "PATCH",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(payload)
                });

                setIsLoading(false);
                if (!res.ok) {
                  const data = (await res.json()) as { error?: string };
                  setError(data.error ?? "Failed to update expense.");
                  return;
                }

                setIsEditing(false);
                window.location.reload();
              }}
            >
              <div className="space-y-1">
                <Label htmlFor={`title-${expense.id}`}>Title</Label>
                <Input id={`title-${expense.id}`} name="title" defaultValue={expense.title} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`category-${expense.id}`}>Category</Label>
                <select
                  id={`category-${expense.id}`}
                  name="categoryId"
                  defaultValue={expense.categoryId}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  required
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`amount-${expense.id}`}>Amount (minor unit)</Label>
                <Input
                  id={`amount-${expense.id}`}
                  name="amountMinor"
                  type="number"
                  min={1}
                  defaultValue={expense.amountMinor}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`date-${expense.id}`}>Date</Label>
                <Input
                  id={`date-${expense.id}`}
                  name="expenseDate"
                  type="date"
                  defaultValue={expense.expenseDate.slice(0, 10)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`note-${expense.id}`}>Note</Label>
                <Input id={`note-${expense.id}`} name="note" defaultValue={expense.note ?? ""} />
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
