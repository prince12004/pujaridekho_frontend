"use client";

import { Input } from "@/components/ui/input";
import { DATE_PRESET_OPTIONS, type DatePreset } from "@/features/admin/lib/date-presets";

export interface DateFilterValue {
  preset: DatePreset;
  from: string;
  to: string;
}

export const EMPTY_DATE_FILTER: DateFilterValue = { preset: "", from: "", to: "" };

export function DateFilter({ value, onChange }: { value: DateFilterValue; onChange: (value: DateFilterValue) => void }) {
  return (
    <>
      <select
        aria-label="Date filter"
        value={value.preset}
        onChange={(e) => onChange({ ...EMPTY_DATE_FILTER, preset: e.target.value as DatePreset })}
        className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
      >
        {DATE_PRESET_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {value.preset === "date" || value.preset === "range" ? (
        <Input
          type="date"
          aria-label={value.preset === "date" ? "Date" : "From date"}
          className="w-40"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
        />
      ) : null}
      {value.preset === "range" ? (
        <Input type="date" aria-label="To date" className="w-40" value={value.to} onChange={(e) => onChange({ ...value, to: e.target.value })} />
      ) : null}
    </>
  );
}
