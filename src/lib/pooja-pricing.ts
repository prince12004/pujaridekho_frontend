export interface PriceablePackage {
  price: number;
  cityPrices?: { city: string; price: number }[];
}

/** Mirrors apps/api/src/lib/pooja-pricing.ts — the package's own city
 * override wins when it matches the customer's selected city, otherwise
 * falls back to the package's base price. */
export function resolvePackagePrice(pkg: PriceablePackage, city?: string | null): number {
  if (!city) return pkg.price;
  const override = pkg.cityPrices?.find((cp) => cp.city.trim().toLowerCase() === city.trim().toLowerCase());
  return override?.price ?? pkg.price;
}

/** "Starting from" price in a city: the cheapest package once the city's own prices apply.
 * Falls back to the pooja's normal starting price when no package has a price for that city. */
export function startingPriceForCity(
  startingPrice: number,
  packages: PriceablePackage[] | undefined,
  city?: string | null,
): number {
  if (!city || !packages?.length) return startingPrice;
  const key = city.trim().toLowerCase();
  const hasCityPrice = packages.some((p) => p.cityPrices?.some((cp) => cp.city.trim().toLowerCase() === key));
  if (!hasCityPrice) return startingPrice;
  return Math.min(...packages.map((p) => resolvePackagePrice(p, city)));
}
