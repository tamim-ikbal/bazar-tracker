import { NextResponse } from "next/server";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { getOrCreateBudget } from "@/lib/budget";
import { prisma } from "@/lib/prisma";
import { updateExpenseSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    const { id } = await params;
    const payload = updateExpenseSchema.parse(await req.json());

    const expense = await prisma.expense.findFirst({
      where: {
        id,
        workspaceId: membership.workspaceId
      }
    });

    if (!expense) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }

    if (payload.categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: payload.categoryId,
          workspaceId: membership.workspaceId
        }
      });
      if (!category) {
        return NextResponse.json({ error: "Category not found." }, { status: 404 });
      }
    }

    let budgetId: string | undefined;
    if (payload.expenseDate) {
      const monthKey = `${payload.expenseDate.getFullYear()}-${String(
        payload.expenseDate.getMonth() + 1
      ).padStart(2, "0")}`;
      const budget = await getOrCreateBudget({
        workspaceId: membership.workspaceId,
        workspaceCurrencyCode: membership.workspace.currencyCode,
        createdByUserId: expense.createdByUserId,
        monthKey
      });
      budgetId = budget.id;
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        ...(payload.title !== undefined ? { title: payload.title } : {}),
        ...(payload.categoryId !== undefined ? { categoryId: payload.categoryId } : {}),
        ...(payload.amountMinor !== undefined ? { amountMinor: payload.amountMinor } : {}),
        ...(payload.expenseDate !== undefined ? { expenseDate: payload.expenseDate } : {}),
        ...(payload.note !== undefined ? { note: payload.note } : {}),
        ...(budgetId !== undefined ? { budgetId } : {})
      }
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    const { id } = await params;

    const expense = await prisma.expense.findFirst({
      where: {
        id,
        workspaceId: membership.workspaceId
      }
    });

    if (!expense) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }

    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}
