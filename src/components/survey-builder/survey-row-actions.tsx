"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  deleteSurvey,
  duplicateSurvey,
  publishSurvey,
  unpublishSurvey,
} from "@/server/surveys/actions";

export function SurveyRowActions({ id, isPublished }: { id: string; isPublished: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.error);
    });

  const size = "min-h-11 md:min-h-8";

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Link
        href={`/admin/survey/${id}`}
        className={buttonVariants({ variant: "outline", className: size })}
      >
        Edit
      </Link>
      <Button
        variant="outline"
        className={size}
        disabled={pending}
        onClick={() => run(() => (isPublished ? unpublishSurvey(id) : publishSurvey(id)))}
      >
        {isPublished ? "Unpublish" : "Publish"}
      </Button>
      <Button
        variant="outline"
        className={size}
        disabled={pending}
        onClick={() => run(() => duplicateSurvey(id))}
      >
        Duplicate
      </Button>
      <ConfirmDialog
        trigger={
          <Button variant="ghost" className={size} disabled={pending}>
            Delete
          </Button>
        }
        title="Delete this survey?"
        description="It disappears from the builder and its public link stops working. Its responses and live resources are kept."
        confirmLabel="Delete"
        onConfirm={() => deleteSurvey(id)}
      />
      {error && (
        <p role="alert" className="w-full text-right text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
