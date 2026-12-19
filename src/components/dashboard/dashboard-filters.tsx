import { FilterBar } from "@/components/common/filter-bar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { MONTHS, type DashboardFilters as Filters } from "@/validators/dashboard";

// The filters live in the URL, so a filtered view can be shared or reloaded.
export function DashboardFilters({ filters, years }: { filters: Filters; years: number[] }) {
  return (
    <div className="space-y-2">
      <FilterBar
        action="/admin/dashboard"
        active={Boolean(filters.year || filters.date)}
        className="sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
      >
        <div className="space-y-2">
          <Label htmlFor="year">Year</Label>
          <NativeSelect
            id="year"
            name="year"
            defaultValue={filters.year ?? ""}
            className="w-full [&_select]:h-11"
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
            className="w-full [&_select]:h-11"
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
            className="min-h-11"
          />
        </div>
      </FilterBar>
      <p className="text-xs text-muted-foreground">
        A date is used first, then year and month. Month needs a year. Days are in UTC.
      </p>
    </div>
  );
}
