import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { auth, signOut } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== UserRole.ADMIN) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 flex-col border-r bg-white p-4 md:flex">
        <h2 className="mb-1 text-lg font-semibold">Admin Panel</h2>
        <p className="mb-6 text-xs text-muted-foreground">Platform settings</p>
        <nav className="space-y-2">
          <Link className="block rounded-md px-3 py-2 text-sm hover:bg-muted" href="/admin/currencies">
            Currencies
          </Link>
        </nav>
      </aside>
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-white px-4 py-3">
          <div>
            <p className="text-sm text-muted-foreground">Admin</p>
            <p className="font-medium">{session.user.name ?? session.user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link className="rounded-md border px-3 py-2 text-sm hover:bg-muted" href="/dashboard">
              Back to App
            </Link>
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
          </div>
        </header>
        <main className="flex-1 p-4">{children}</main>
      </div>
    </div>
  );
}
