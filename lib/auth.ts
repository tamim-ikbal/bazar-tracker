import { PrismaAdapter } from "@auth/prisma-adapter";
import { UserRole, WorkspaceRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { ensureBaseCurrencies, roleForEmail } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: UserRole;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: UserRole;
  }
}

async function ensureDefaultWorkspace(userId: string, userName?: string | null) {
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId }
  });

  if (membership) return;

  await ensureBaseCurrencies();
  const defaultCurrency = "BDT";
  const currency = await prisma.currency.findUnique({ where: { code: defaultCurrency } });

  if (!currency || !currency.isActive) {
    throw new Error(`Default currency ${defaultCurrency} not found or inactive.`);
  }

  const workspaceName = `${userName ?? "My"} Workspace`;

  await prisma.workspace.create({
    data: {
      name: workspaceName,
      slug: `${slugify(workspaceName)}-${Date.now().toString().slice(-6)}`,
      currencyCode: currency.code,
      createdByUserId: userId,
      members: {
        create: {
          userId,
          role: WorkspaceRole.OWNER
        }
      },
      categories: {
        createMany: {
          data: [
            { name: "Rent", normalizedName: "rent" },
            { name: "Bill", normalizedName: "bill" },
            { name: "Bazar", normalizedName: "bazar" }
          ]
        }
      }
    }
  });
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string }
        });

        if (!user?.password) {
          return null;
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        };
      }
    }),
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? ""
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: UserRole }).role ?? UserRole.USER;
      }

      if (!token.role && token.email) {
        const dbUser = await prisma.user.findUnique({ where: { email: token.email } });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role ?? UserRole.USER;
      }
      return session;
    },
    async signIn({ user }) {
      if (!user.id) return false;
      const targetRole = roleForEmail(user.email);
      await prisma.user.update({
        where: { id: user.id },
        data: { role: targetRole }
      });
      await ensureDefaultWorkspace(user.id, user.name);
      return true;
    }
  },
  pages: {
    signIn: "/login"
  }
});
