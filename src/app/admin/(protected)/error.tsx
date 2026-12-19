"use client";

import { ErrorState } from "@/components/common/error-state";
import { Button } from "@/components/ui/button";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorState
      action={
        <Button onClick={() => retry()} className="min-h-11">
          Try again
        </Button>
      }
    />
  );
}
