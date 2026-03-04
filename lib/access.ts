import { UserRole, WorkspaceRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== UserRole.ADMIN) {
    throw new Error("FORBIDDEN");
  }
  return session;
}

export async function getCurrentWorkspaceMembership() {
  const session = await requireSession();

  const membership = await prisma.workspaceMember.findFirst({
    where: { userId: session.user.id },
    orderBy: { joinedAt: "asc" },
    include: {
      workspace: {
        include: {
          currency: true
        }
      }
    }
  });

  if (!membership) {
    throw new Error("WORKSPACE_NOT_FOUND");
  }

  return { session, membership };
}

export function assertWorkspaceOwner(role: WorkspaceRole) {
  if (role !== WorkspaceRole.OWNER) {
    throw new Error("FORBIDDEN");
  }
}
