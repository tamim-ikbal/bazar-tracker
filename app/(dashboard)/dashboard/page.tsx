import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { buildMonthRows } from "@/lib/months";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AddExpenseDialog } from "@/components/add-expense-dialog";

function monthBounds(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  return { start, end };
}

export default async function DashboardPage() {
  const { membership } = await getCurrentWorkspaceMembership();

  const start = new Date(membership.workspace.createdAt);
  const end = new Date();
  end.setMonth(end.getMonth() + 11);

  const months = buildMonthRows(start, end);

  const totals = await Promise.all(
    months.map(async (month) => {
      const { start, end } = monthBounds(month.monthKey);
      const [expenseAgg, budget, borrowedAgg, outstandingAgg] = await Promise.all([
        prisma.expense.aggregate({
          where: {
            workspaceId: membership.workspaceId,
            expenseDate: { gte: start, lt: end }
          },
          _sum: { amountMinor: true }
        }),
        prisma.budget.findFirst({
          where: {
            workspaceId: membership.workspaceId,
            year: start.getFullYear(),
            month: start.getMonth() + 1
          }
        }),
        prisma.borrow.aggregate({
          where: {
            workspaceId: membership.workspaceId,
            entryDate: { gte: start, lt: end }
          },
          _sum: { amountMinor: true }
        }),
        prisma.borrow.aggregate({
          where: {
            workspaceId: membership.workspaceId,
            isPaid: false,
            entryDate: { gte: start, lt: end }
          },
          _sum: { amountMinor: true }
        })
      ]);

      const budgetMinor = budget?.budgetMinor ?? 0;
      const expenseTotalMinor = expenseAgg._sum.amountMinor ?? 0;
      const borrowedTotalMinor = borrowedAgg._sum.amountMinor ?? 0;
      const outstandingMinor = outstandingAgg._sum.amountMinor ?? 0;

      return {
        ...month,
        budgetMinor,
        expenseTotalMinor,
        borrowedTotalMinor,
        outstandingMinor,
        balanceMinor: budgetMinor + borrowedTotalMinor - expenseTotalMinor
      };
    })
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Expenses</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead>Budget ({membership.workspace.currencyCode})</TableHead>
              <TableHead>Expense ({membership.workspace.currencyCode})</TableHead>
              <TableHead>Borrowed ({membership.workspace.currencyCode})</TableHead>
              <TableHead>Outstanding ({membership.workspace.currencyCode})</TableHead>
              <TableHead>Balance ({membership.workspace.currencyCode})</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {totals.map((row) => (
              <TableRow key={row.monthKey}>
                <TableCell>{row.monthLabel}</TableCell>
                <TableCell>{row.budgetMinor}</TableCell>
                <TableCell>{row.expenseTotalMinor}</TableCell>
                <TableCell>{row.borrowedTotalMinor}</TableCell>
                <TableCell>{row.outstandingMinor}</TableCell>
                <TableCell>{row.balanceMinor}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Link href={`/workspace/expenses?month=${row.monthKey}`}>
                      <Button size="sm" variant="ghost">
                        View
                      </Button>
                    </Link>
                    <AddExpenseDialog
                      monthKey={row.monthKey}
                      currencyCode={membership.workspace.currencyCode}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
