"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ROLE_LABELS } from "@/config/roles";
import { inviteAdmin } from "@/server/admins/actions";

export function InviteForm() {
  const [state, formAction, pending] = useActionState(inviteAdmin, {});
  const emailError = state.fieldErrors?.email;

  return (
    <form action={formAction} className="space-y-3 rounded-xl border p-4" noValidate>
      <h2 className="font-medium">Invite an admin</h2>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2 sm:max-w-xs">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            autoComplete="off"
            required
            defaultValue={state.values?.email}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "invite-email-error" : undefined}
            className="h-11 md:h-9"
          />
          {emailError && (
            <p id="invite-email-error" className="text-sm text-destructive">
              {emailError}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-role">Role</Label>
          <NativeSelect id="invite-role" name="role" defaultValue={state.values?.role ?? "ADMIN"}>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" className="min-h-11 self-end md:min-h-9" disabled={pending}>
          {pending ? "Sending…" : "Send invitation"}
        </Button>
      </div>
      <p role="status" className="text-sm">
        {state.ok && "Invitation sent. The link works once and expires in 7 days."}
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
