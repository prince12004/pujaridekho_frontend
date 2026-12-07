export type DatePreset = "" | "today" | "yesterday" | "week" | "month" | "date" | "range";

export const DATE_PRESET_OPTIONS: { value: DatePreset; label: string }[] = [
  { value: "", label: "Any date" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "date", label: "Specific date" },
  { value: "range", label: "Date range" },
];

const iso = (date: Date) => date.toISOString().slice(0, 10);

/** Today's date in India as YYYY-MM-DD, whatever the computer's timezone. */
export function istToday() {
  return iso(new Date(Date.now() + 5.5 * 60 * 60 * 1000));
}

/** Inclusive from/to for a preset. Weeks run Monday to Sunday. */
export function dateRangeFor(preset: DatePreset, from: string, to: string): { from?: string; to?: string } {
  const today = new Date(`${istToday()}T00:00:00Z`);
  const shift = (days: number) => iso(new Date(today.getTime() + days * 86_400_000));
  switch (preset) {
    case "today":
      return { from: shift(0), to: shift(0) };
    case "yesterday":
      return { from: shift(-1), to: shift(-1) };
    case "week": {
      const monday = -((today.getUTCDay() + 6) % 7);
      return { from: shift(monday), to: shift(monday + 6) };
    }
    case "month":
      return {
        from: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))),
        to: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0))),
      };
    case "date":
      return from ? { from, to: from } : {};
    case "range":
      // A range picked backwards still means the days between the two.
      if (from && to && from > to) return { from: to, to: from };
      return { from: from || undefined, to: to || undefined };
    default:
      return {};
  }
}
