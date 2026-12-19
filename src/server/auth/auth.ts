import "server-only";
import { hash, verify } from "@node-rs/argon2";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { logAction } from "@/server/audit/log";
import { prisma } from "@/server/db/prisma-client";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { loginSchema } from "@/validators/auth";

const dummyHash = hash("dummy-password");
const FIFTEEN_MINUTES = 15 * 60 * 1000;

export class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        // Covers both the login form and Auth.js's own sign-in endpoint. The per-email limit
        // stops slow guessing from many IPs; it's loose enough that one IP can't lock an admin out.
        const ipAllowed = rateLimit(`login-ip:${clientIp(request.headers)}`, 10, FIFTEEN_MINUTES);
        const emailAllowed = rateLimit(`login-email:${email}`, 20, FIFTEEN_MINUTES);
        if (!ipAllowed || !emailAllowed) throw new TooManyAttempts();

        const admin = await prisma.admin.findUnique({ where: { email } });
        const passwordHash = admin ? admin.passwordHash : await dummyHash;
        const valid = await verify(passwordHash, password);

        if (!admin || !valid || admin.status !== "ACTIVE") return null;

        return { id: admin.id, name: admin.name, email: admin.email };
      },
    }),
  ],
  events: {
    async signIn({ user }) {
      if (user.id && user.email) {
        await logAction(
          { id: user.id, name: user.name ?? user.email, email: user.email },
          "SIGNED_IN",
          "Signed in",
        );
      }
    },
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (token?.sub && token.email) {
        await logAction(
          { id: token.sub, name: token.name ?? token.email, email: token.email },
          "SIGNED_OUT",
          "Signed out",
        );
      }
    },
  },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
