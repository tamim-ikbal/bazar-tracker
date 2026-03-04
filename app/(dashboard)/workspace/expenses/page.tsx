import { WorkspaceRole } from "@prisma/client";
import { getOrCreateBudget } from "@/lib/budget";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { BudgetEditor } from "@/components/budget-editor";
import { BorrowManager } from "@/components/borrow-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExpenseRowActions } from "@/components/expense-row-actions";

export default async function ExpenseDetailsPage({
  searchParams
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { membership } = await getCurrentWorkspaceMembership();
  const params = await searchParams;
  const month = params.month;

  let start: Date | undefined;
  let end: Date | undefined;

  if (month) {
    const [year, monthNum] = month.split("-").map(Number);
    start = new Date(year, monthNum - 1, 1);
    end = new Date(year, monthNum, 1);
  }
  const monthKey = month ?? `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const budget = await getOrCreateBudget({
    workspaceId: membership.workspaceId,
    workspaceCurrencyCode: membership.workspace.currencyCode,
    createdByUserId: membership.userId,
    monthKey
  });

  const expenses = await prisma.expense.findMany({
    where: {
      workspaceId: membership.workspaceId,
      ...(start && end ? { expenseDate: { gte: start, lt: end } } : {})
    },
    include: {
      category: {
        select: { name: true }
      }
    },
    orderBy: { expenseDate: "desc" }
  });

  const categories = await prisma.category.findMany({
    where: { workspaceId: membership.workspaceId },
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  const borrows = await prisma.borrow.findMany({
    where: {
      workspaceId: membership.workspaceId,
      budgetId: budget.id
    },
    include: {
      lenderMember: {
        include: {
          user: {
            select: { name: true, email: true }
          }
        }
      }
    },
    orderBy: { entryDate: "desc" }
  });

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: membership.workspaceId },
    include: {
      user: {
        select: { name: true, email: true }
      }
    },
    orderBy: { joinedAt: "asc" }
  });

  const expenseTotal = expenses.reduce((acc, item) => acc + item.amountMinor, 0);
  const borrowedTotal = borrows.reduce((acc, item) => acc + item.amountMinor, 0);
  const outstandingTotal = borrows
    .filter((item) => !item.isPaid)
    .reduce((acc, item) => acc + item.amountMinor, 0);
  const balance = budget.budgetMinor + borrowedTotal - expenseTotal;

  const settlementMap = new Map<string, { name: string; borrowed: number; outstanding: number }>();
  for (const borrow of borrows) {
    const memberId = borrow.lenderMemberId;
    const current = settlementMap.get(memberId) ?? {
      name: borrow.lenderMember.user.name ?? borrow.lenderMember.user.email ?? "Unknown",
      borrowed: 0,
      outstanding: 0
    };
    current.borrowed += borrow.amountMinor;
    if (!borrow.isPaid) current.outstanding += borrow.amountMinor;
    settlementMap.set(memberId, current);
  }
  const settlementRows = Array.from(settlementMap.values());
  const isOwner = membership.role === WorkspaceRole.OWNER;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Month Summary {month ? `for ${month}` : ""}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <SummaryBox title="Budget" value={budget.budgetMinor} currency={budget.currency} />
            <SummaryBox title="Expense" value={expenseTotal} currency={budget.currency} />
            <SummaryBox title="Borrowed" value={borrowedTotal} currency={budget.currency} />
            <SummaryBox title="Outstanding" value={outstandingTotal} currency={budget.currency} />
            <SummaryBox title="Balance" value={balance} currency={budget.currency} />
          </div>
          <p className="text-sm text-muted-foreground">
            Month Title: <span className="font-medium text-foreground">{budget.title}</span>
          </p>
          <BudgetEditor
            budgetId={budget.id}
            title={budget.title}
            budgetMinor={budget.budgetMinor}
            canEdit={isOwner}
          />
        </CardContent>
      </Card>

      <BorrowManager
        budgetId={budget.id}
        canEdit={isOwner}
        members={members.map((member) => ({
          id: member.id,
          label: `${member.user.name ?? "Unknown"} (${member.user.email ?? "no-email"})`
        }))}
        borrows={borrows.map((item) => ({
          id: item.id,
          amountMinor: item.amountMinor,
          entryDate: item.entryDate.toISOString(),
          note: item.note,
          isPaid: item.isPaid,
          paidAt: item.paidAt ? item.paidAt.toISOString() : null,
          lenderMemberId: item.lenderMemberId,
          lenderName: item.lenderMember.user.name ?? item.lenderMember.user.email ?? "Unknown"
        }))}
      />

      <Card>
        <CardHeader>
          <CardTitle>Settlement Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Borrowed ({budget.currency})</TableHead>
                <TableHead>Outstanding ({budget.currency})</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {settlementRows.length === 0 ? (
                <TableRow>
                  <TableCell className="text-muted-foreground">No borrow records</TableCell>
                  <TableCell>0</TableCell>
                  <TableCell>0</TableCell>
                </TableRow>
              ) : (
                settlementRows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.borrowed}</TableCell>
                    <TableCell>{row.outstanding}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expenses {month ? `for ${month}` : ""}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount ({membership.workspace.currencyCode})</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{expense.title}</TableCell>
                  <TableCell>{expense.category.name}</TableCell>
                  <TableCell>{expense.expenseDate.toISOString().slice(0, 10)}</TableCell>
                  <TableCell className="text-right">{expense.amountMinor}</TableCell>
                  <TableCell className="text-right">
                    <ExpenseRowActions
                      categories={categories}
                      expense={{
                        id: expense.id,
                        title: expense.title,
                        categoryId: expense.categoryId,
                        amountMinor: expense.amountMinor,
                        expenseDate: expense.expenseDate.toISOString(),
                        note: expense.note
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryBox({ title, value, currency }: { title: string; value: number; currency: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-lg font-semibold">
        {value} <span className="text-xs text-muted-foreground">{currency}</span>
      </p>
    </div>
  );
}
