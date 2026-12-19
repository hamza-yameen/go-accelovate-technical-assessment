import { BookOpenIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";
import { LoadingState } from "@/components/common/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { ROLE_LABELS } from "@/config/roles";
import { findInvitation } from "@/server/admins/invitations";
import { expiryLabel, inviteExpiryHours, inviteState } from "@/validators/admins";
import { EnvironmentBadge } from "@/components/layout/environment-badge";

export const metadata = { title: "Accept invitation · Admin" };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <BookOpenIcon className="mx-auto size-8" aria-hidden />
          <EnvironmentBadge />
          <h1 className="text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] font-semibold tracking-tight">
            Join the admin portal
          </h1>
          <p className="text-sm text-muted-foreground">Resource Directory</p>
        </div>
        <Suspense fallback={<LoadingState />}>
          <Invite params={params} />
        </Suspense>
      </div>
    </main>
  );
}

const MESSAGES = {
  invalid: {
    title: "This link isn't valid",
    text: "Check that you copied the whole link, or ask an admin to send a new invitation.",
  },
  expired: {
    title: "This invitation has expired",
    text: `Invitations work for ${expiryLabel(inviteExpiryHours())}. Ask an admin to send you a new one.`,
  },
  used: {
    title: "This invitation has already been used",
    text: "If you set up your account already, sign in with your email and password.",
  },
};

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const invite = await findInvitation(token);
  const state = inviteState(invite, new Date());

  if (state !== "valid" || !invite) {
    const message = MESSAGES[state === "valid" ? "invalid" : state];

    return (
      <div className="space-y-4 rounded-xl border p-6 text-center">
        <h2 className="font-medium">{message.title}</h2>
        <p className="text-sm text-muted-foreground">{message.text}</p>
        <Link
          href="/admin/login"
          className={buttonVariants({ variant: "outline", className: "min-h-11" })}
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm">
        You&apos;re joining as <strong>{ROLE_LABELS[invite.role]}</strong> with{" "}
        <strong>{invite.email}</strong>. Choose your name and a password.
      </p>
      <AcceptInviteForm token={token} />
    </div>
  );
}
