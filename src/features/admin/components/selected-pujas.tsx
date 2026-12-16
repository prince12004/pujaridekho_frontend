"use client";

import { Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Pooja } from "@/features/admin/api/use-poojas";
import { resolvePackagePrice } from "@/lib/pooja-pricing";

/** One puja chosen for an offline booking. */
export interface PujaRow {
  key: string;
  /** null = "Other": a puja typed by hand. */
  pooja: Pooja | null;
  customName: string;
  packageName: string;
  quantity: string;
  /** A price the admin typed; null = use the catalogue price of the package (for the booking's city). */
  price: string | null;
}

export const OTHER_PUJA = "__other__";

export const rowName = (row: PujaRow) => row.pooja?.name ?? (row.customName.trim() || "Other puja");

export function defaultPackageName(pooja: Pooja) {
  const packages = pooja.packages ?? [];
  return (packages.find((p) => p.recommended) ?? packages[0])?.name ?? "";
}

export function catalogPrice(row: PujaRow, city?: string) {
  const pkg = row.pooja?.packages?.find((p) => p.name === row.packageName);
  return pkg ? resolvePackagePrice(pkg, city) : (row.pooja?.startingPrice ?? 0);
}

export function unitPriceOf(row: PujaRow, city?: string) {
  return row.price === null ? catalogPrice(row, city) : Number(row.price) || 0;
}

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const selectClass = "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none";

export function SelectedPujas({
  rows,
  city,
  required,
  search,
  onSearch,
  options,
  showPicker,
  onShowPicker,
  onAdd,
  onAddOther,
  onChange,
  onRemove,
  error,
}: {
  rows: PujaRow[];
  city?: string;
  required: boolean;
  search: string;
  onSearch: (value: string) => void;
  options: Pooja[];
  showPicker: boolean;
  onShowPicker: (show: boolean) => void;
  onAdd: (pooja: Pooja) => void;
  onAddOther: () => void;
  onChange: (key: string, patch: Partial<PujaRow>) => void;
  onRemove: (key: string) => void;
  error: string | null;
}) {
  const total = rows.reduce((sum, row) => sum + unitPriceOf(row, city) * (Number(row.quantity) || 0), 0);

  return (
    <div className="space-y-3">
      {showPicker ? (
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="puja-search">Search Poojas</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input id="puja-search" className="pl-8" placeholder="Search Poojas..." value={search} onChange={(e) => onSearch(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="puja-select">{rows.length ? "Select Another Pooja" : "Select Pooja"}</Label>
            <select
              id="puja-select"
              value=""
              onChange={(e) => {
                if (e.target.value === OTHER_PUJA) return onAddOther();
                const chosen = options.find((p) => p._id === e.target.value);
                if (chosen) onAdd(chosen);
              }}
              className={selectClass}
            >
              <option value="">{required ? "Select a Pooja" : "Select a Pooja (Optional)"}</option>
              {options.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} — ₹{p.startingPrice}
                </option>
              ))}
              <option value={OTHER_PUJA}>Other (Enter Custom Puja Name)</option>
            </select>
            {search && options.length === 0 ? <p className="text-xs text-muted-foreground">No pooja matches “{search}”.</p> : null}
          </div>
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">Selected Poojas ({rows.length})</p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">S.No</TableHead>
                  <TableHead>Puja Name</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead className="w-24">Quantity</TableHead>
                  <TableHead className="w-32">Price (₹)</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                  <TableHead className="w-16 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, index) => {
                  const packages = row.pooja?.packages ?? [];
                  const name = rowName(row);
                  const listed = catalogPrice(row, city);
                  return (
                    <TableRow key={row.key}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium whitespace-normal">
                        {row.pooja ? (
                          row.pooja.name
                        ) : (
                          <div className="min-w-48 space-y-1">
                            <Label htmlFor={`custom-${row.key}`} className="text-xs">
                              Puja Name
                            </Label>
                            <Input
                              id={`custom-${row.key}`}
                              autoFocus
                              maxLength={120}
                              placeholder="E.g. Singh Janmdin Puja"
                              value={row.customName}
                              onChange={(e) => onChange(row.key, { customName: e.target.value })}
                            />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {packages.length ? (
                          <select
                            aria-label={`Package for ${name}`}
                            value={row.packageName}
                            // A new package brings its own price.
                            onChange={(e) => onChange(row.key, { packageName: e.target.value, price: null })}
                            className={`${selectClass} min-w-44`}
                          >
                            {packages.map((p) => (
                              <option key={p.name} value={p.name}>
                                {p.name} — ₹{resolvePackagePrice(p, city)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-muted-foreground">{row.pooja ? "Standard" : "Custom"}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={1}
                          max={99}
                          step={1}
                          aria-label={`Quantity of ${name}`}
                          value={row.quantity}
                          onChange={(e) => onChange(row.key, { quantity: e.target.value })}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          aria-label={`Price of ${name}`}
                          placeholder={row.pooja ? undefined : "Price"}
                          value={row.price ?? (row.pooja ? String(listed) : "")}
                          onChange={(e) => onChange(row.key, { price: e.target.value })}
                        />
                        {row.pooja && row.price !== null && Number(row.price) !== listed ? (
                          <button type="button" className="mt-1 text-xs text-primary hover:underline" onClick={() => onChange(row.key, { price: null })}>
                            Use list price {rupees(listed)}
                          </button>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{rupees(unitPriceOf(row, city) * (Number(row.quantity) || 0))}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${name}`}
                          title="Remove"
                          onClick={() => {
                            if (window.confirm(`Remove "${name}" from this booking?`)) onRemove(row.key);
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                <TableRow>
                  <TableCell colSpan={5} className="text-right font-semibold">
                    Pooja total
                  </TableCell>
                  <TableCell className="text-right font-bold">{rupees(total)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {rows.length > 0 && !showPicker ? (
        <Button type="button" variant="outline" size="sm" disabled={rows.length >= 20} onClick={() => onShowPicker(true)}>
          <Plus /> Add Another Pooja
        </Button>
      ) : rows.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            onShowPicker(false);
            onSearch("");
          }}
        >
          Cancel adding
        </Button>
      ) : null}
    </div>
  );
}
