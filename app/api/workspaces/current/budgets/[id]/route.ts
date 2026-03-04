import { NextResponse } from "next/server";
import { assertWorkspaceOwner, getCurrentWorkspaceMembership } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { updateBudgetSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    assertWorkspaceOwner(membership.role);
    const payload = updateBudgetSchema.parse(await req.json());
    const { id } = await params;

    const existing = await prisma.budget.findFirst({
      where: {
        id,
        workspaceId: membership.workspaceId
      }
    });

    if (!existing) {
      return NextResponse.json({ error: "Budget not found." }, { status: 404 });
    }

    const updated = await prisma.budget.update({
      where: { id },
      data: payload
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
