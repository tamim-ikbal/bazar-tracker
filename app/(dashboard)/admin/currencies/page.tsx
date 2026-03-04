import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function CurrencyAdminPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== UserRole.ADMIN) {
    redirect("/dashboard");
  }

  const currencies = await prisma.currency.findMany({
    orderBy: { code: "asc" }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Currency Admin</CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        <form
          action={async (formData) => {
            "use server";
            const code = String(formData.get("code") ?? "").toUpperCase();
            const name = String(formData.get("name") ?? "");
            const symbol = String(formData.get("symbol") ?? "");
            const decimalPlaces = Number(formData.get("decimalPlaces") ?? 2);

            await prisma.currency.create({
              data: { code, name, symbol, decimalPlaces, isActive: true }
            });

            revalidatePath("/admin/currencies");
            revalidatePath("/workspace/settings");
          }}
          className="grid gap-3 md:grid-cols-4"
        >
          <div className="space-y-1">
            <Label htmlFor="code">Code</Label>
            <Input id="code" name="code" maxLength={3} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="symbol">Symbol</Label>
            <Input id="symbol" name="symbol" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="decimalPlaces">Decimals</Label>
            <Input id="decimalPlaces" name="decimalPlaces" type="number" min={0} max={6} defaultValue={2} />
          </div>
          <div className="md:col-span-4">
            <Button type="submit">Add Currency</Button>
          </div>
        </form>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Symbol</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currencies.map((currency) => (
              <TableRow key={currency.id}>
                <TableCell>{currency.code}</TableCell>
                <TableCell>{currency.name}</TableCell>
                <TableCell>{currency.symbol}</TableCell>
                <TableCell>{currency.isActive ? "Active" : "Inactive"}</TableCell>
                <TableCell className="text-right">
                  <form
                    action={async () => {
                      "use server";
                      await prisma.currency.update({
                        where: { id: currency.id },
                        data: { isActive: !currency.isActive }
                      });
                      revalidatePath("/admin/currencies");
                      revalidatePath("/workspace/settings");
                    }}
                    className="inline"
                  >
                    <Button type="submit" variant="outline" size="sm">
                      {currency.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
