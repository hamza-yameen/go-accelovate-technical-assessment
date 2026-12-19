import { BookOpenIcon } from "lucide-react";
import Link from "next/link";
import { PostHogInit } from "@/components/analytics/posthog-init";
import { EnvironmentBadge } from "@/components/layout/environment-badge";
import { InstallButton } from "@/components/pwa/install-button";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <PostHogInit />
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="border-b bg-background">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 px-[clamp(1rem,4vw,2rem)]">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold">
            <BookOpenIcon className="size-6 text-primary" aria-hidden />
            Resource Directory
            <EnvironmentBadge />
          </Link>
          <nav
            aria-label="Main"
            className="-mx-2 flex flex-wrap items-center gap-x-1 text-sm sm:gap-x-4"
          >
            <Link
              href="/"
              className="inline-flex min-h-11 items-center px-2 text-muted-foreground hover:text-foreground hover:underline"
            >
              Directory
            </Link>
            <Link
              href="/survey"
              className="inline-flex min-h-11 items-center px-2 text-muted-foreground hover:text-foreground hover:underline"
            >
              Surveys
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex min-h-11 items-center px-2 text-muted-foreground hover:text-foreground hover:underline"
            >
              Admin
            </Link>
            <InstallButton />
          </nav>
        </div>
      </header>

      <div id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </div>

      <footer className="border-t bg-muted/40">
        <div className="mx-auto w-full max-w-7xl px-[clamp(1rem,4vw,2rem)] py-6 text-sm text-muted-foreground">
          Resource Directory. Listings come from each practice and are checked by our team before
          they appear.
        </div>
      </footer>
    </div>
  );
}
