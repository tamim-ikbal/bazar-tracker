import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get("active") === "true";

  const currencies = await prisma.currency.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      symbol: true,
      decimalPlaces: true,
      isActive: true
    }
  });

  return NextResponse.json({ data: currencies });
}
