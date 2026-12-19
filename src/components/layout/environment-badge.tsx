import { cn } from "@/lib/utils";

// Which deployment this is, from APP_ENV. Production (or no value) shows nothing.
const ENVIRONMENTS: Record<string, { label: string; className: string }> = {
  development: {
    label: "Development",
    className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  test: {
    label: "Test",
    className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
};

export function EnvironmentBadge({ className }: { className?: string }) {
  const environment = ENVIRONMENTS[process.env.APP_ENV ?? ""];
  if (!environment) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        environment.className,
        className,
      )}
      title={`You are on the ${environment.label.toLowerCase()} environment`}
    >
      {environment.label}
    </span>
  );
}
