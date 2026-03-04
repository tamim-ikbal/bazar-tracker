import { NextResponse } from "next/server";
import { getCurrentWorkspaceMembership, assertWorkspaceOwner } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { workspaceSettingsSchema } from "@/lib/validators";

export async function GET() {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    return NextResponse.json({
      data: {
        workspaceId: membership.workspace.id,
        workspaceName: membership.workspace.name,
        currencyCode: membership.workspace.currencyCode,
        timeZone: membership.workspace.timeZone
      }
    });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

export async function PATCH(req: Request) {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    assertWorkspaceOwner(membership.role);
    const payload = workspaceSettingsSchema.parse(await req.json());

    const currency = await prisma.currency.findUnique({
      where: { code: payload.currencyCode }
    });

    if (!currency || !currency.isActive) {
      return NextResponse.json(
        { error: "Currency not found or inactive." },
        { status: 400 }
      );
    }

    const workspace = await prisma.workspace.update({
      where: { id: membership.workspaceId },
      data: { currencyCode: payload.currencyCode }
    });

    return NextResponse.json({ data: workspace });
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
    if (error.message === "FORBIDDEN") return 403;
    if (error.message === "WORKSPACE_NOT_FOUND") return 404;
  }
  return 400;
}
