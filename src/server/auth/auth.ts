import "server-only";
import { hash, verify } from "@node-rs/argon2";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/server/db/prisma-client";
import { loginSchema } from "@/validators/auth";

const dummyHash = hash("dummy-password");

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const admin = await prisma.admin.findUnique({ where: { email } });
        const passwordHash = admin ? admin.passwordHash : await dummyHash;
        const valid = await verify(passwordHash, password);

        if (!admin || !valid || admin.status !== "ACTIVE") return null;

        return { id: admin.id, name: admin.name, email: admin.email };
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
