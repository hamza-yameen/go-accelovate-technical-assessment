"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { deleteResource, setResourceActive } from "@/server/resources/actions";

const SIZE = "min-h-11 md:min-h-8";

export function ResourceRowActions({
  id,
  name,
  isActive,
}: {
  id: string;
  name: string;
  isActive: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const toggle = () =>
    startTransition(async () => {
      const result = await setResourceActive(id, !isActive);
      setError(result.error);
    });

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Link
        href={`/admin/resources/${id}`}
        className={buttonVariants({ variant: "outline", className: SIZE })}
      >
        Edit
      </Link>
      <Button variant="outline" className={SIZE} disabled={pending} onClick={toggle}>
        {isActive ? "Inactivate" : "Activate"}
      </Button>
      <ConfirmDialog
        trigger={
          <Button variant="ghost" className={SIZE} disabled={pending}>
            Delete
          </Button>
        }
        title={`Delete "${name}"?`}
        description="It disappears from the directory right away. The approved survey response it came from is kept. To hide it for now instead, use Inactivate."
        confirmLabel="Delete"
        onConfirm={() => deleteResource(id)}
      />
      {error && (
        <p role="alert" className="w-full text-right text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
