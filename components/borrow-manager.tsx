"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type MemberOption = {
  id: string;
  label: string;
};

type BorrowItem = {
  id: string;
  amountMinor: number;
  entryDate: string;
  note: string | null;
  isPaid: boolean;
  paidAt: string | null;
  lenderMemberId: string;
  lenderName: string;
};

type BorrowManagerProps = {
  budgetId: string;
  canEdit: boolean;
  members: MemberOption[];
  borrows: BorrowItem[];
};

export function BorrowManager({ budgetId, canEdit, members, borrows }: BorrowManagerProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BorrowItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isEmpty = useMemo(() => borrows.length === 0, [borrows.length]);

  async function deleteBorrow(id: string) {
    const ok = window.confirm("Delete this borrow entry?");
    if (!ok) return;
    const res = await fetch(`/api/workspaces/current/budgets/${budgetId}/borrows/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Delete failed.");
      return;
    }
    window.location.reload();
  }

  async function togglePaid(id: string) {
    const res = await fetch(
      `/api/workspaces/current/budgets/${budgetId}/borrows/${id}/toggle-paid`,
      { method: "POST" }
    );
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Failed to toggle paid.");
      return;
    }
    window.location.reload();
  }

  return (
    <div className="space-y-3 rounded-md border p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">Borrow Entries</h3>
        {canEdit ? (
          <Button size="sm" onClick={() => setOpen(true)}>
            Add Borrow
          </Button>
        ) : null}
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {isEmpty ? (
        <p className="text-sm text-muted-foreground">No borrow entries yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Lender</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {borrows.map((borrow) => (
              <TableRow key={borrow.id}>
                <TableCell>{borrow.lenderName}</TableCell>
                <TableCell>{borrow.entryDate.slice(0, 10)}</TableCell>
                <TableCell>{borrow.amountMinor}</TableCell>
                <TableCell>{borrow.isPaid ? "Paid" : "Unpaid"}</TableCell>
                <TableCell>{borrow.note ?? "-"}</TableCell>
                <TableCell>
                  {canEdit ? (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing(borrow)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteBorrow(borrow.id)}>
                        Delete
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => togglePaid(borrow.id)}>
                        {borrow.isPaid ? "Mark Unpaid" : "Mark Paid"}
                      </Button>
                    </div>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {(open || editing) && canEdit ? (
        <BorrowForm
          budgetId={budgetId}
          members={members}
          initial={editing}
          onClose={() => {
            setOpen(false);
            setEditing(null);
          }}
          onError={setError}
        />
      ) : null}
    </div>
  );
}

function BorrowForm({
  budgetId,
  members,
  initial,
  onClose,
  onError
}: {
  budgetId: string;
  members: MemberOption[];
  initial: BorrowItem | null;
  onClose: () => void;
  onError: (error: string | null) => void;
}) {
  const [loading, setLoading] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border bg-white p-4">
        <h4 className="mb-3 text-lg font-semibold">{initial ? "Edit Borrow" : "Add Borrow"}</h4>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            onError(null);
            setLoading(true);
            const form = new FormData(e.currentTarget);
            const payload = {
              lenderMemberId: String(form.get("lenderMemberId") ?? ""),
              amountMinor: Number(form.get("amountMinor") ?? 0),
              entryDate: String(form.get("entryDate") ?? ""),
              note: String(form.get("note") ?? "")
            };

            const url = initial
              ? `/api/workspaces/current/budgets/${budgetId}/borrows/${initial.id}`
              : `/api/workspaces/current/budgets/${budgetId}/borrows`;
            const method = initial ? "PATCH" : "POST";

            const res = await fetch(url, {
              method,
              headers: { "content-type": "application/json" },
              body: JSON.stringify(payload)
            });
            setLoading(false);

            if (!res.ok) {
              const data = (await res.json()) as { error?: string };
              onError(data.error ?? "Failed to save borrow.");
              return;
            }
            window.location.reload();
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="borrow-member">Lender Member</Label>
            <select
              id="borrow-member"
              name="lenderMemberId"
              defaultValue={initial?.lenderMemberId ?? ""}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              required
            >
              <option value="">Select member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="borrow-amount">Amount (minor unit)</Label>
            <Input
              id="borrow-amount"
              type="number"
              name="amountMinor"
              min={1}
              defaultValue={initial?.amountMinor ?? ""}
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="borrow-date">Date</Label>
            <Input
              id="borrow-date"
              type="date"
              name="entryDate"
              defaultValue={initial?.entryDate.slice(0, 10) ?? ""}
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="borrow-note">Note</Label>
            <Input id="borrow-note" name="note" defaultValue={initial?.note ?? ""} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
