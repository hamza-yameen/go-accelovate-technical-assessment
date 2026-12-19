"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ResponseStatus } from "@/generated/prisma/enums";
import { approveResponse, rejectResponse } from "@/server/responses/actions";

const NO_LOCATION =
  "The address couldn't be found on the map, so this resource won't show a distance. You can still find it by search and category.";

export function ReviewPanel({
  id,
  status,
  reviewerName,
  reviewedAt,
  note,
  hasLocation,
}: {
  id: string;
  status: ResponseStatus;
  reviewerName: string | null;
  reviewedAt: string | null;
  note: string | null;
  hasLocation: boolean | null; // null = no resource (not approved)
}) {
  const [draftNote, setDraftNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const approve = () =>
    startTransition(async () => {
      const result = await approveResponse(id, draftNote);
      setError(result.error);
    });

  if (status !== "PENDING") {
    return (
      <div className="space-y-3 rounded-xl border p-4 text-sm">
        <h2 className="font-semibold">{status === "APPROVED" ? "Approved" : "Rejected"}</h2>
        <p className="text-muted-foreground">
          By {reviewerName ?? "a deleted admin"} on {reviewedAt}
        </p>
        {note && (
          <div>
            <p className="font-medium">Note</p>
            <p className="whitespace-pre-line text-muted-foreground">{note}</p>
          </div>
        )}
        {status === "APPROVED" && (
          <>
            {hasLocation === false && (
              <p className="rounded-lg bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
                {NO_LOCATION}
              </p>
            )}
            <Link
              href="/admin/resources"
              className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
            >
              View in Resources
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <h2 className="font-semibold">Review</h2>
      <p className="text-sm text-muted-foreground">
        Approving publishes this response as a resource on the home page. Rejecting keeps it here
        only.
      </p>
      <div className="space-y-2">
        <Label htmlFor="review-note">Note (optional)</Label>
        <Textarea
          id="review-note"
          value={draftNote}
          onChange={(e) => setDraftNote(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Only admins see this."
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11 flex-1" disabled={pending} onClick={approve}>
          {pending ? "Working…" : "Approve"}
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="min-h-11 flex-1" disabled={pending}>
              Reject
            </Button>
          }
          title="Reject this response?"
          description="It won't be published. You can't approve it later."
          confirmLabel="Reject"
          onConfirm={() => rejectResponse(id, draftNote)}
        />
      </div>
    </div>
  );
}
