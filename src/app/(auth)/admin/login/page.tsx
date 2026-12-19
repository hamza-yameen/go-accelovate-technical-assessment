import { BookOpenIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm, LoginFormWithCallback } from "@/components/auth/login-form";
import { getCurrentAdmin } from "@/server/auth/session";
import { EnvironmentBadge } from "@/components/layout/environment-badge";

export const metadata = { title: "Sign in · Admin" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <BookOpenIcon className="mx-auto size-8" aria-hidden />
          <EnvironmentBadge />
          <h1 className="text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] font-semibold tracking-tight">
            Sign in to the admin portal
          </h1>
          <p className="text-sm text-muted-foreground">Resource Directory</p>
        </div>
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithCallback />
        </Suspense>
      </div>
    </main>
  );
}

// Checks the real session (not just the cookie), so a stale cookie can't cause a redirect loop.
async function RedirectIfSignedIn() {
  if (await getCurrentAdmin()) redirect("/admin/dashboard");
  return null;
}
