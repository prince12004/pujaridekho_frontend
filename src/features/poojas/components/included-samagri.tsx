import { PackageCheck } from "lucide-react";

export interface IncludedSamagriItem {
  itemName: string;
  quantity?: string;
  unit?: string;
  image?: string;
}

/**
 * Pujas whose price already covers the samagri (no paid kit to tick): shows what the
 * pandit brings, as a plain list with nothing to select or pay for.
 */
export function IncludedSamagri({ items }: { items: IncludedSamagriItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="font-heading rounded-2xl border-2 border-primary/25 bg-primary/[0.035] p-4">
      <p className="mb-1 flex items-center gap-2 text-sm font-bold text-foreground">
        <PackageCheck size={18} className="text-primary" /> Samagri included in your booking
      </p>
      <p className="mb-3 text-xs text-muted-foreground">Nothing extra to pay — these are part of the price.</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.itemName} className="flex items-center gap-3 rounded-xl bg-card p-2 ring-1 ring-border">
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <PackageCheck size={18} />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">{item.itemName}</span>
              {item.quantity ? (
                <span className="block text-xs text-muted-foreground">
                  {item.quantity}
                  {item.unit ? ` ${item.unit}` : ""}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
