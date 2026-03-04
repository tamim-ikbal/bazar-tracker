import { NextResponse } from "next/server";
import { getOrCreateBudget } from "@/lib/budget";
import { prisma } from "@/lib/prisma";
import { createExpenseSchema } from "@/lib/validators";
import { getCurrentWorkspaceMembership } from "@/lib/access";

export async function GET(req: Request) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");

    const where: {
      workspaceId: string;
      expenseDate?: { gte: Date; lt: Date };
    } = { workspaceId: membership.workspaceId };

    if (month) {
      const [year, monthNum] = month.split("-").map(Number);
      const start = new Date(year, monthNum - 1, 1);
      const end = new Date(year, monthNum, 1);
      where.expenseDate = { gte: start, lt: end };
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: "desc" },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return NextResponse.json({ data: expenses });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

export async function POST(req: Request) {
  try {
    const { session, membership } = await getCurrentWorkspaceMembership();
    const payload = createExpenseSchema.parse(await req.json());

    const category = await prisma.category.findFirst({
      where: {
        id: payload.categoryId,
        workspaceId: membership.workspaceId
      }
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    const monthKey = `${payload.expenseDate.getFullYear()}-${String(
      payload.expenseDate.getMonth() + 1
    ).padStart(2, "0")}`;
    const budget = await getOrCreateBudget({
      workspaceId: membership.workspaceId,
      workspaceCurrencyCode: membership.workspace.currencyCode,
      createdByUserId: session.user.id,
      monthKey
    });

    const expense = await prisma.expense.create({
      data: {
        workspaceId: membership.workspaceId,
        budgetId: budget.id,
        categoryId: payload.categoryId,
        title: payload.title,
        amountMinor: payload.amountMinor,
        expenseDate: payload.expenseDate,
        note: payload.note,
        currency: membership.workspace.currencyCode,
        createdByUserId: session.user.id
      }
    });

    return NextResponse.json({ data: expense }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

function mapError(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Unexpected error";
}

function toStatus(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") return 401;
    if (error.message === "WORKSPACE_NOT_FOUND") return 404;
  }
  return 400;
}
