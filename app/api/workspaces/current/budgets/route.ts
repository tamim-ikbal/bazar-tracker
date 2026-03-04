import { NextResponse } from "next/server";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { getOrCreateBudget } from "@/lib/budget";
import { prisma } from "@/lib/prisma";
import { budgetQuerySchema } from "@/lib/validators";

export async function GET(req: Request) {
  try {
    const { session, membership } = await getCurrentWorkspaceMembership();
    const { searchParams } = new URL(req.url);
    const parsed = budgetQuerySchema.parse({
      month: searchParams.get("month") ?? ""
    });

    const budget = await getOrCreateBudget({
      workspaceId: membership.workspaceId,
      workspaceCurrencyCode: membership.workspace.currencyCode,
      createdByUserId: session.user.id,
      monthKey: parsed.month
    });

    const [expenseAgg, borrowAgg, outstandingAgg] = await Promise.all([
      prisma.expense.aggregate({
        where: {
          workspaceId: membership.workspaceId,
          expenseDate: {
            gte: new Date(budget.year, budget.month - 1, 1),
            lt: new Date(budget.year, budget.month, 1)
          }
        },
        _sum: { amountMinor: true }
      }),
      prisma.borrow.aggregate({
        where: { budgetId: budget.id },
        _sum: { amountMinor: true }
      }),
      prisma.borrow.aggregate({
        where: { budgetId: budget.id, isPaid: false },
        _sum: { amountMinor: true }
      })
    ]);

    const expenseTotalMinor = expenseAgg._sum.amountMinor ?? 0;
    const borrowedTotalMinor = borrowAgg._sum.amountMinor ?? 0;
    const outstandingMinor = outstandingAgg._sum.amountMinor ?? 0;
    const balanceMinor = budget.budgetMinor + borrowedTotalMinor - expenseTotalMinor;

    return NextResponse.json({
      data: {
        budget,
        summary: {
          expenseTotalMinor,
          borrowedTotalMinor,
          outstandingMinor,
          balanceMinor
        }
      }
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}
