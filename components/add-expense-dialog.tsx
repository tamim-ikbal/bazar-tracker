"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Category = { id: string; name: string };

type AddExpenseDialogProps = {
  monthKey: string;
  currencyCode: string;
};

export function AddExpenseDialog({ monthKey, currencyCode }: AddExpenseDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    fetch("/api/workspaces/current/categories")
      .then((res) => res.json())
      .then((data: { data?: Category[]; error?: string }) => {
        setCategories(data.data ?? []);
      })
      .catch(() => {
        setError("Could not load categories.");
      });
  }, [open]);

  const defaultDate = useMemo(() => `${monthKey}-01`, [monthKey]);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Add Expense
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border bg-white p-4">
            <h3 className="text-lg font-semibold">Add Expense</h3>
            <p className="mb-4 text-sm text-muted-foreground">Currency: {currencyCode}</p>
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setLoading(true);
                setError(null);
                const form = new FormData(e.currentTarget);
                const payload = {
                  title: String(form.get("title") ?? ""),
                  categoryId: String(form.get("categoryId") ?? ""),
                  amountMinor: Number(form.get("amountMinor") ?? 0),
                  expenseDate: String(form.get("expenseDate") ?? ""),
                  note: String(form.get("note") ?? "")
                };

                const res = await fetch("/api/workspaces/current/expenses", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(payload)
                });

                if (!res.ok) {
                  const data = (await res.json()) as { error?: string };
                  setError(data.error ?? "Failed to add expense");
                  setLoading(false);
                  return;
                }

                setOpen(false);
                window.location.reload();
              }}
            >
              <div className="space-y-1">
                <Label htmlFor={`title-${monthKey}`}>Title</Label>
                <Input id={`title-${monthKey}`} name="title" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`category-${monthKey}`}>Category</Label>
                <select
                  id={`category-${monthKey}`}
                  name="categoryId"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`amount-${monthKey}`}>Amount (minor unit)</Label>
                <Input id={`amount-${monthKey}`} name="amountMinor" type="number" min={1} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`date-${monthKey}`}>Date</Label>
                <Input
                  id={`date-${monthKey}`}
                  name="expenseDate"
                  type="date"
                  defaultValue={defaultDate}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`note-${monthKey}`}>Note</Label>
                <Input id={`note-${monthKey}`} name="note" />
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
