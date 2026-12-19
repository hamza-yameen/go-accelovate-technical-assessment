import Link from "next/link";
import { ShieldXIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <ShieldXIcon className="size-12 text-muted-foreground" aria-hidden />
        <h1 className="text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] font-semibold">
          You don&apos;t have access to this page
        </h1>
        <p className="text-muted-foreground">
          Your role doesn&apos;t include this section. Ask a super admin if you need it.
        </p>
        <Link href="/admin/dashboard" className={buttonVariants({ className: "min-h-11" })}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
