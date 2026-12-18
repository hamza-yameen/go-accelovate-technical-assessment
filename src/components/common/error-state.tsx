import { TriangleAlertIcon } from "lucide-react";

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this. Try again, and if it keeps happening, refresh the page.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
    >
      <TriangleAlertIcon className="size-10 text-destructive" aria-hidden />
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mx-auto max-w-prose text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
