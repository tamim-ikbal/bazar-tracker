import { type Prisma, WorkspaceRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function parseMonthKey(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error("INVALID_MONTH");
  }
  return { year, month };
}

export function monthLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
}

export async function getOrCreateBudget(
  args: {
    workspaceId: string;
    workspaceCurrencyCode: string;
    createdByUserId: string;
    monthKey: string;
  },
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  const { year, month } = parseMonthKey(args.monthKey);
  const existing = await tx.budget.findUnique({
    where: {
      workspaceId_year_month: {
        workspaceId: args.workspaceId,
        year,
        month
      }
    }
  });

  if (existing) return existing;

  return tx.budget.create({
    data: {
      workspaceId: args.workspaceId,
      year,
      month,
      monthStart: new Date(year, month - 1, 1),
      title: monthLabel(year, month),
      budgetMinor: 0,
      currency: args.workspaceCurrencyCode,
      createdByUserId: args.createdByUserId
    }
  });
}

export function assertOwner(role: WorkspaceRole) {
  if (role !== WorkspaceRole.OWNER) {
    throw new Error("FORBIDDEN");
  }
}
