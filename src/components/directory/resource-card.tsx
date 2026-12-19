import {
  ClockIcon,
  GlobeIcon,
  HourglassIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistance, provided } from "@/lib/directory";
import { cn } from "@/lib/utils";
import type { DirectoryItem } from "@/server/directory/resources";

export function ResourceCard({
  item,
  view,
  onReadMore,
}: {
  item: DirectoryItem;
  view: "grid" | "list";
  onReadMore: () => void;
}) {
  const list = view === "list";
  const website =
    provided(item.website) && /^https?:\/\//i.test(item.website) ? item.website : null;

  return (
    <article
      aria-labelledby={`resource-${item.id}`}
      className={cn(
        "flex w-full overflow-hidden rounded-xl border bg-card",
        list ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <Image
        src={item.imageUrl}
        alt=""
        width={400}
        height={240}
        unoptimized
        className={cn(
          "aspect-[5/3] w-full bg-muted object-cover",
          list && "sm:aspect-auto sm:w-48 sm:shrink-0 lg:w-56",
        )}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3
              id={`resource-${item.id}`}
              className="min-w-0 text-lg leading-snug font-semibold text-balance"
            >
              {item.title}
            </h3>
            {item.status && (
              <Badge variant={item.status === "open" ? "default" : "outline"}>
                {item.status === "open" ? "Open now" : "Closed"}
              </Badge>
            )}
          </div>
          {item.categories.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.categories.map((c) => (
                <Badge key={c} variant="secondary">
                  {c}
                </Badge>
              ))}
            </div>
          )}
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {provided(item.description) ? item.description : "No description provided."}
          </p>
        </div>

        <dl className={cn("grid gap-2 text-sm", list && "lg:grid-cols-2")}>
          {item.distance !== null && (
            <Detail icon={NavigationIcon} label="Distance" value={formatDistance(item.distance)} />
          )}
          <Detail icon={MapPinIcon} label="Address" value={item.address} />
          <Detail icon={PhoneIcon} label="Phone" value={item.phone}>
            {provided(item.phone) && (
              <a
                href={`tel:${item.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {item.phone}
              </a>
            )}
          </Detail>
          <Detail icon={GlobeIcon} label="Website" value={website}>
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center break-all underline underline-offset-4"
              >
                {website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
              </a>
            )}
          </Detail>
          <Detail icon={ClockIcon} label="Hours" value={item.hours} />
          <Detail icon={UsersIcon} label="Ages served" value={item.ageRange} />
          <Detail icon={HourglassIcon} label="Average wait" value={item.waitTime} />
        </dl>

        <div className="mt-auto pt-1">
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onReadMore}>
            Read more<span className="sr-only"> about {item.title}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}

// One row of the card. Missing and N/A values both read "Not provided".
function Detail({
  icon,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null;
  children?: React.ReactNode;
}) {
  const Icon = icon;
  return (
    <div className="flex min-w-0 gap-2 has-[a]:items-center">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="sr-only">{label}</dt>
        <dd className="break-words">
          {provided(value) ? (
            (children ?? value)
          ) : (
            <span className="text-muted-foreground">
              {label}: <span className="italic">Not provided</span>
            </span>
          )}
        </dd>
      </div>
    </div>
  );
}
