"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BudgetEditorProps = {
  budgetId: string;
  title: string;
  budgetMinor: number;
  canEdit: boolean;
};

export function BudgetEditor({ budgetId, title, budgetMinor, canEdit }: BudgetEditorProps) {
  const [valueTitle, setValueTitle] = useState(title);
  const [valueBudget, setValueBudget] = useState(budgetMinor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canEdit) {
    return null;
  }

  return (
    <form
      className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setSaving(true);
        const res = await fetch(`/api/workspaces/current/budgets/${budgetId}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: valueTitle,
            budgetMinor: valueBudget
          })
        });
        setSaving(false);
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setError(data.error ?? "Failed to update budget.");
          return;
        }
        window.location.reload();
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="budget-title">Month Title</Label>
        <Input
          id="budget-title"
          value={valueTitle}
          onChange={(e) => setValueTitle(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="budget-amount">Budget (minor unit)</Label>
        <Input
          id="budget-amount"
          type="number"
          min={0}
          value={valueBudget}
          onChange={(e) => setValueBudget(Number(e.target.value))}
          required
        />
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Update Budget"}
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive md:col-span-3">{error}</p> : null}
    </form>
  );
}
