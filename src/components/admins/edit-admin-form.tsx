"use client";

import { LockIcon, ShieldCheckIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { updateAdmin } from "@/server/admins/actions";

type Role = "SUPER_ADMIN" | "ADMIN";
type Status = "ACTIVE" | "DISABLED";
type Admin = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  joined: string;
};

const ROLES = [
  {
    value: "ADMIN",
    label: "Admin",
    icon: UserIcon,
    text: "Builds surveys, reviews responses and manages resources.",
  },
  {
    value: "SUPER_ADMIN",
    label: "Super admin",
    icon: ShieldCheckIcon,
    text: "Everything an admin can do, plus inviting and managing admins. This can't be undone.",
  },
] as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function EditAdminForm({ admin, isSelf }: { admin: Admin; isSelf: boolean }) {
  const [state, formAction, pending] = useActionState(updateAdmin.bind(null, admin.id), {});
  // Controlled on purpose: after a save React resets the form, and an uncontrolled select
  // could jump back to its first option ("Active") and re-enable the admin on the next save.
  const [name, setName] = useState(admin.name);
  const [role, setRole] = useState<Role>(admin.role);
  const [status, setStatus] = useState<Status>(admin.status);

  const isSuperAdmin = admin.role === "SUPER_ADMIN";
  const canChangeStatus = !isSuperAdmin && !isSelf;
  const changed = name !== admin.name || role !== admin.role || status !== admin.status;
  const nameError = state.fieldErrors?.name;

  return (
    <form action={formAction} className="max-w-2xl overflow-hidden rounded-xl border" noValidate>
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="status" value={status} />

      {/* Who this is, as saved */}
      <div className="flex flex-wrap items-center gap-4 border-b bg-muted/40 p-6">
        <div
          aria-hidden
          className="flex size-14 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
        >
          {initials(admin.name)}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-lg font-semibold">
            {admin.name}
            {isSelf && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">(you)</span>
            )}
          </p>
          <p className="truncate text-sm text-muted-foreground">{admin.email}</p>
          <p className="text-xs text-muted-foreground">Joined {admin.joined}</p>
        </div>
        <div className="flex gap-2">
          <Badge variant={isSuperAdmin ? "default" : "secondary"}>
            {isSuperAdmin ? "Super admin" : "Admin"}
          </Badge>
          {admin.status === "ACTIVE" ? (
            <Badge variant="outline" className="border-green-600/30 text-green-700">
              Active
            </Badge>
          ) : (
            <Badge variant="outline" className="border-destructive/30 text-destructive">
              Disabled
            </Badge>
          )}
        </div>
      </div>

      <div className="divide-y">
        <section className="space-y-4 p-6">
          <h2 className="font-medium">Profile</h2>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "name-error" : undefined}
              className="h-11 md:h-9"
            />
            {nameError && (
              <p id="name-error" className="text-sm text-destructive">
                {nameError}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={admin.email} disabled className="h-11 md:h-9" />
            <p className="text-sm text-muted-foreground">
              The email is how they sign in, so it can&apos;t be changed.
            </p>
          </div>
        </section>

        <fieldset className="space-y-4 p-6">
          <legend className="float-left mb-4 w-full font-medium">Role</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((option) => {
              const selected = role === option.value;
              // A super admin stays a super admin, so the Admin card is locked for them.
              const disabled = isSuperAdmin && option.value === "ADMIN";
              const RoleIcon = option.icon;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                    selected ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                    disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
                  )}
                >
                  <input
                    type="radio"
                    name="role-choice"
                    value={option.value}
                    checked={selected}
                    disabled={disabled}
                    onChange={() => setRole(option.value)}
                    className="sr-only"
                  />
                  <RoleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="space-y-1">
                    <span className="block text-sm font-medium">{option.label}</span>
                    <span className="block text-sm text-muted-foreground">{option.text}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {role === "SUPER_ADMIN" && !isSuperAdmin && (
            <p className="text-sm text-amber-700">
              After saving, {admin.name} can manage admins and can&apos;t be disabled, changed back
              to Admin or deleted.
            </p>
          )}
        </fieldset>

        <section className="space-y-3 p-6">
          <h2 className="font-medium">Account status</h2>
          <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="status">{status === "ACTIVE" ? "Active" : "Disabled"}</Label>
              <p className="text-sm text-muted-foreground">
                {status === "ACTIVE"
                  ? "Can sign in and use the admin portal."
                  : "Can't sign in. If they're signed in now, they're signed out on their next click."}
              </p>
            </div>
            <Switch
              id="status"
              checked={status === "ACTIVE"}
              disabled={!canChangeStatus}
              onCheckedChange={(checked) => setStatus(checked ? "ACTIVE" : "DISABLED")}
            />
          </div>
          {!canChangeStatus && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LockIcon className="size-4" aria-hidden />
              {isSelf
                ? "You can't disable your own account."
                : "Super admins can't be disabled or deleted."}
            </p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t bg-muted/40 p-4">
        <p role="status" className="mr-auto text-sm">
          {state.ok && !changed && "Changes saved."}
          {changed && <span className="text-muted-foreground">Unsaved changes</span>}
        </p>
        {state.error && (
          <p role="alert" className="w-full text-sm text-destructive sm:order-first sm:w-auto">
            {state.error}
          </p>
        )}
        <Link
          href="/admin/admins"
          className={buttonVariants({ variant: "outline", className: "min-h-11 md:min-h-9" })}
        >
          Back
        </Link>
        <Button type="submit" className="min-h-11 md:min-h-9" disabled={pending || !changed}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
