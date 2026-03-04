import { NextResponse } from "next/server";
import { assertWorkspaceOwner, getCurrentWorkspaceMembership } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { createBorrowSchema } from "@/lib/validators";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    const { id } = await params;

    const budget = await prisma.budget.findFirst({
      where: {
        id,
        workspaceId: membership.workspaceId
      }
    });

    if (!budget) {
      return NextResponse.json({ error: "Budget not found." }, { status: 404 });
    }

    const borrows = await prisma.borrow.findMany({
      where: { budgetId: id },
      orderBy: { entryDate: "desc" },
      include: {
        lenderMember: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });

    return NextResponse.json({ data: borrows });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session, membership } = await getCurrentWorkspaceMembership();
    assertWorkspaceOwner(membership.role);
    const payload = createBorrowSchema.parse(await req.json());
    const { id } = await params;

    const budget = await prisma.budget.findFirst({
      where: {
        id,
        workspaceId: membership.workspaceId
      }
    });

    if (!budget) {
      return NextResponse.json({ error: "Budget not found." }, { status: 404 });
    }

    const lenderMember = await prisma.workspaceMember.findFirst({
      where: {
        id: payload.lenderMemberId,
        workspaceId: membership.workspaceId
      }
    });

    if (!lenderMember) {
      return NextResponse.json({ error: "Lender member not found." }, { status: 404 });
    }

    const borrow = await prisma.borrow.create({
      data: {
        workspaceId: membership.workspaceId,
        budgetId: budget.id,
        lenderMemberId: payload.lenderMemberId,
        amountMinor: payload.amountMinor,
        entryDate: payload.entryDate,
        note: payload.note,
        createdByUserId: session.user.id
      }
    });

    return NextResponse.json({ data: borrow }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHORIZED") {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }
      if (error.message === "FORBIDDEN") {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}
