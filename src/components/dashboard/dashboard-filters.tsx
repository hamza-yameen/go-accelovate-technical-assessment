import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { MONTHS, type DashboardFilters as Filters } from "@/validators/dashboard";

// A plain GET form: the filters live in the URL, so a filtered view can be shared or reloaded.
export function DashboardFilters({ filters, years }: { filters: Filters; years: number[] }) {
  return (
    <form
      action="/admin/dashboard"
      className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]"
    >
      <div className="space-y-2">
        <Label htmlFor="year">Year</Label>
        <NativeSelect
          id="year"
          name="year"
          defaultValue={filters.year ?? ""}
          className="w-full [&_select]:h-11 md:[&_select]:h-9"
        >
          <NativeSelectOption value="">Any year</NativeSelectOption>
          {years.map((y) => (
            <NativeSelectOption key={y} value={y}>
              {y}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="month">Month</Label>
        <NativeSelect
          id="month"
          name="month"
          defaultValue={filters.month ?? ""}
          className="w-full [&_select]:h-11 md:[&_select]:h-9"
        >
          <NativeSelectOption value="">Any month</NativeSelectOption>
          {MONTHS.map((m, i) => (
            <NativeSelectOption key={m} value={i + 1}>
              {m}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="date">Date</Label>
        <Input
          id="date"
          name="date"
          type="date"
          defaultValue={filters.date}
          className="min-h-11 md:min-h-9"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="from">From</Label>
        <Input
          id="from"
          name="from"
          type="date"
          defaultValue={filters.from}
          className="min-h-11 md:min-h-9"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="to">To</Label>
        <Input
          id="to"
          name="to"
          type="date"
          defaultValue={filters.to}
          className="min-h-11 md:min-h-9"
        />
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
        <Button type="submit" className="min-h-11 flex-1 md:min-h-9">
          Apply
        </Button>
        <Link
          href="/admin/dashboard"
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11 flex-1 md:min-h-9",
          })}
        >
          Clear
        </Link>
      </div>
      <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-6">
        A From/To range is used first, then a single date, then year and month. Month needs a year.
        Days are in UTC.
      </p>
    </form>
  );
}
