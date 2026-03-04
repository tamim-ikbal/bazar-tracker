import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/access";
import { currencySchema } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdmin();

    const data = await prisma.currency.findMany({
      orderBy: { code: "asc" }
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: mapError(error) }, { status: toStatus(error) });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const payload = currencySchema.parse(await req.json());

    const created = await prisma.currency.create({
      data: {
        code: payload.code,
        name: payload.name,
        symbol: payload.symbol,
        decimalPlaces: payload.decimalPlaces,
        isActive: payload.isActive ?? true
      }
    });

    return NextResponse.json({ data: created }, { status: 201 });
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
