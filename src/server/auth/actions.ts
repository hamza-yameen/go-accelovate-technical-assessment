"use server";

import { AuthError } from "next-auth";
import { loginSchema } from "@/validators/auth";
import { signIn, signOut, TooManyAttempts } from "./auth";

export type LoginState = { error: string; email: string } | undefined;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, email };
  }

  let redirectTo = String(formData.get("callbackUrl") ?? "");
  if (!redirectTo.startsWith("/admin/") || redirectTo === "/admin/login") {
    redirectTo = "/admin/dashboard";
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    if (error instanceof TooManyAttempts) {
      return { error: "Too many sign-in attempts. Please wait 15 minutes and try again.", email };
    }
    return { error: "Email or password is incorrect, or the account is disabled.", email };
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/admin/login" });
}
