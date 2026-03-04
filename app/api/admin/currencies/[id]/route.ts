import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/access";
import { updateCurrencySchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const payload = updateCurrencySchema.parse(await req.json());
    const { id } = await params;

    const updated = await prisma.currency.update({
      where: { id },
      data: payload
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const existing = await prisma.currency.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updated = await prisma.currency.update({
      where: { id },
      data: { isActive: false }
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

function mapError(error: unknown) {
  if (error instanceof Error && ["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Unexpected error";
}

function toStatus(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") return 401;
    if (error.message === "FORBIDDEN") return 403;
  }
  return 400;
}
