"use client";

import { startingPriceForCity, type PriceablePackage } from "@/lib/pooja-pricing";
import { useUserCity } from "@/providers/user-city-provider";

/** The price for the visitor's city. `extra` is added on top (e.g. the booking fee). */
export function CityPrice({
  startingPrice,
  packages,
  extra = 0,
}: {
  startingPrice: number;
  packages?: PriceablePackage[];
  extra?: number;
}) {
  const { city } = useUserCity();
  return <>{(startingPriceForCity(startingPrice, packages, city) + extra).toLocaleString("en-IN")}</>;
}
