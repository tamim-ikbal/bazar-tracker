import { NextResponse } from "next/server";
import { assertWorkspaceOwner, getCurrentWorkspaceMembership } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { updateBorrowSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; borrowId: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    assertWorkspaceOwner(membership.role);
    const payload = updateBorrowSchema.parse(await req.json());
    const { id, borrowId } = await params;

    const borrow = await prisma.borrow.findFirst({
      where: {
        id: borrowId,
        budgetId: id,
        workspaceId: membership.workspaceId
      }
    });

    if (!borrow) {
      return NextResponse.json({ error: "Borrow not found." }, { status: 404 });
    }

    if (payload.lenderMemberId) {
      const lender = await prisma.workspaceMember.findFirst({
        where: {
          id: payload.lenderMemberId,
          workspaceId: membership.workspaceId
        }
      });
      if (!lender) {
        return NextResponse.json({ error: "Lender member not found." }, { status: 404 });
      }
    }

    const updated = await prisma.borrow.update({
      where: { id: borrowId },
      data: {
        ...(payload.lenderMemberId !== undefined ? { lenderMemberId: payload.lenderMemberId } : {}),
        ...(payload.amountMinor !== undefined ? { amountMinor: payload.amountMinor } : {}),
        ...(payload.entryDate !== undefined ? { entryDate: payload.entryDate } : {}),
        ...(payload.note !== undefined ? { note: payload.note } : {}),
        ...(payload.isPaid !== undefined
          ? {
              isPaid: payload.isPaid,
              paidAt: payload.isPaid ? new Date() : null
            }
          : {})
      }
    });

    return NextResponse.json({ data: updated });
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

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; borrowId: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    assertWorkspaceOwner(membership.role);
    const { id, borrowId } = await params;

    const borrow = await prisma.borrow.findFirst({
      where: {
        id: borrowId,
        budgetId: id,
        workspaceId: membership.workspaceId
      }
    });

    if (!borrow) {
      return NextResponse.json({ error: "Borrow not found." }, { status: 404 });
    }

    await prisma.borrow.delete({ where: { id: borrowId } });
    return NextResponse.json({ ok: true });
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
