"use client";

import { ErrorState } from "@/components/common/error-state";
import { Button } from "@/components/ui/button";

export default function PublicError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <ErrorState
        description="We couldn't load this page. Check your connection and try again."
        action={
          <Button onClick={() => retry()} className="min-h-11">
            Try again
          </Button>
        }
      />
    </main>
  );
}
