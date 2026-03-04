import { NextResponse } from "next/server";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const { membership } = await getCurrentWorkspaceMembership();
    const categories = await prisma.category.findMany({
      where: { workspaceId: membership.workspaceId },
      orderBy: { name: "asc" }
    });

    return NextResponse.json({ data: categories });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected error" }, { status: 400 });
  }
}
