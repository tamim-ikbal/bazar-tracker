import { prisma } from "@/lib/prisma";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

  return (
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell>{expense.title}</TableCell>
                <TableCell>{expense.category.name}</TableCell>
                <TableCell>{expense.expenseDate.toISOString().slice(0, 10)}</TableCell>
                <TableCell className="text-right">{expense.amountMinor}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
