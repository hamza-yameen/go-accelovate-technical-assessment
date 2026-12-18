"use client";

import Link from "next/link";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { deleteAdmin } from "@/server/admins/actions";

const SIZE = "min-h-11 md:min-h-8";

export function AdminRowActions({
  id,
  name,
  canDelete,
}: {
  id: string;
  name: string;
  canDelete: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Link
        href={`/admin/admins/${id}`}
        className={buttonVariants({ variant: "outline", className: SIZE })}
      >
        Edit
      </Link>
      {/* The server refuses this too; hiding the button just avoids a pointless click. */}
      {canDelete && (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" className={SIZE}>
              Delete
            </Button>
          }
          title={`Delete ${name}?`}
          description="They lose access to the admin portal right away. Responses they reviewed keep their review, without the reviewer's name. To block access for now instead, set their status to Disabled."
          confirmLabel="Delete"
          onConfirm={() => deleteAdmin(id)}
        />
      )}
    </div>
  );
}
