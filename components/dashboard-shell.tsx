import Link from "next/link";
import { UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth";

type DashboardShellProps = {
  children: React.ReactNode;
  userName: string;
  role: UserRole;
};

export function DashboardShell({ children, userName, role }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 flex-col border-r bg-white p-4 md:flex">
        <h2 className="mb-6 text-lg font-semibold">Bazar Tracker</h2>
        <nav className="space-y-2">
          <Link className="block rounded-md px-3 py-2 text-sm hover:bg-muted" href="/dashboard">
            Expenses
          </Link>
          <Link
            className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
            href="/workspace/settings"
          >
            Workspace Settings
          </Link>
          {role === UserRole.ADMIN ? (
            <Link
              className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
              href="/admin/currencies"
            >
              Currency Admin
            </Link>
          ) : null}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-white px-4 py-3">
          <div>
            <p className="text-sm text-muted-foreground">Welcome</p>
            <p className="font-medium">{userName}</p>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <Button variant="outline" type="submit">
              Logout
            </Button>
          </form>
        </header>
        <main className="flex-1 p-4">{children}</main>
      </div>
    </div>
  );
}
