import { revalidatePath } from "next/cache";
import { WorkspaceRole } from "@prisma/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getCurrentWorkspaceMembership } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export default async function WorkspaceSettingsPage() {
  const { membership } = await getCurrentWorkspaceMembership();

  const currencies = await prisma.currency.findMany({
    where: {
      OR: [
        { isActive: true },
        { code: membership.workspace.currencyCode }
      ]
    },
    orderBy: { code: "asc" }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace Settings</CardTitle>
        <CardDescription>Only owner can update currency.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          action={async (formData) => {
            "use server";
            if (membership.role !== WorkspaceRole.OWNER) return;

            const currencyCode = String(formData.get("currencyCode") ?? "");
            const currency = await prisma.currency.findUnique({ where: { code: currencyCode } });

            if (!currency || !currency.isActive) {
              throw new Error("Currency is invalid or inactive.");
            }

            await prisma.workspace.update({
              where: { id: membership.workspaceId },
              data: { currencyCode }
            });

            revalidatePath("/workspace/settings");
            revalidatePath("/dashboard");
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="currencyCode">Currency</Label>
            <select
              id="currencyCode"
              name="currencyCode"
              defaultValue={membership.workspace.currencyCode}
              disabled={membership.role !== WorkspaceRole.OWNER}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                  {!currency.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" disabled={membership.role !== WorkspaceRole.OWNER}>
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
