import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { WorkspaceRole } from "@prisma/client";
import { ensureBaseCurrencies, roleForEmail } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { registerSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const payload = registerSchema.parse(await req.json());

    const exists = await prisma.user.findUnique({ where: { email: payload.email } });
    if (exists) {
      return NextResponse.json({ error: "Email already used." }, { status: 409 });
    }

    const currencyCode = "BDT";

    const hash = await bcrypt.hash(payload.password, 10);

    await prisma.$transaction(async (tx) => {
      await ensureBaseCurrencies(tx);

      const user = await tx.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          password: hash,
          role: roleForEmail(payload.email)
        }
      });

      const workspaceName = `${payload.name} Workspace`;
      const workspace = await tx.workspace.create({
        data: {
          name: workspaceName,
          slug: `${slugify(workspaceName)}-${Date.now().toString().slice(-6)}`,
          currencyCode,
          createdByUserId: user.id
        }
      });

      await tx.workspaceMember.create({
        data: {
          userId: user.id,
          workspaceId: workspace.id,
          role: WorkspaceRole.OWNER
        }
      });

      await tx.category.createMany({
        data: [
          { workspaceId: workspace.id, name: "Rent", normalizedName: "rent" },
          { workspaceId: workspace.id, name: "Bill", normalizedName: "bill" },
          { workspaceId: workspace.id, name: "Bazar", normalizedName: "bazar" }
        ]
      });
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid input" },
      { status: 400 }
    );
  }
}
