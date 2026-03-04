import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminHomePage() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Admin Dashboard</CardTitle>
          <CardDescription>
            This is the base admin area. More admin modules can be added here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border bg-muted/20 p-4">
            <p className="text-sm font-medium">Currency Management</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage active currencies used by workspaces.
            </p>
            <div className="mt-3">
              <Link href="/admin/currencies">
                <Button size="sm">Open Currency Admin</Button>
              </Link>
            </div>
          </div>

          <div className="rounded-md border bg-muted/20 p-4">
            <p className="text-sm font-medium">More Modules Coming</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Use this page as the root for future admin analytics and system settings.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
