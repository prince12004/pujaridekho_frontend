"use client";

import { useEffect, useRef } from "react";
import { Check, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PoojaPackage } from "@/features/poojas/types";
import { usePoojaBookingSelection } from "@/features/poojas/components/pooja-booking-context";
import { useUserCity } from "@/providers/user-city-provider";
import { resolvePackagePrice } from "@/lib/pooja-pricing";
import { ADVANCE_AMOUNT } from "@/lib/booking-fees";

export function PoojaPackages({
  packages,
  bookingFee = ADVANCE_AMOUNT,
  samagriIncluded = false,
}: {
  packages: PoojaPackage[];
  bookingFee?: number;
  /** Every package already covers the samagri. */
  samagriIncluded?: boolean;
}) {
  const fee = bookingFee;
  const { selectedPackage, setSelectedPackage } = usePoojaBookingSelection();
  // The visitor's city (from their location or the header selector). The server
  // still works out the final price from the city on the booking.
  const { city: userCity } = useUserCity();
  const priceFor = (pkg: PoojaPackage) => resolvePackagePrice(pkg, userCity);

  // Pre-select the first package on load so the price estimate and booking
  // widget always have a package to work with — guarded by a ref so it only
  // fires once and doesn't fight the customer's own choice afterwards
  // (including deliberately deselecting).
  const hasAutoSelected = useRef(false);
  useEffect(() => {
    if (hasAutoSelected.current || packages.length === 0) return;
    hasAutoSelected.current = true;
    if (!selectedPackage) {
      setSelectedPackage({ name: packages[0].name, price: priceFor(packages[0]) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packages, selectedPackage, setSelectedPackage]);

  // City changed after a package was picked: keep its price in step with the new city.
  useEffect(() => {
    if (!selectedPackage) return;
    const pkg = packages.find((x) => x.name === selectedPackage.name);
    if (!pkg) return;
    const next = resolvePackagePrice(pkg, userCity);
    if (next !== selectedPackage.price) setSelectedPackage({ name: pkg.name, price: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userCity]);

  return (
    <div className="flex flex-col gap-4">
    <p className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
      {packages.length > 1 ? "Packages differ in the rituals performed, duration and number of pandits. " : ""}
      {samagriIncluded ? (
        <>
          Package price <strong className="text-foreground">includes all the required puja samagri</strong>.
        </>
      ) : (
        <>
          Package prices are for the pandit&apos;s service. <strong className="text-foreground">Samagri is not included</strong> — add the
          optional kit below or arrange it yourself.
        </>
      )}
      {fee > 0 ? ` A non-refundable ₹${fee} booking fee is added at checkout.` : " No booking fee is charged on this puja."}
    </p>
    <div className={`grid grid-cols-1 gap-5 ${packages.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {packages.map((pkg) => {
        const isSelected = selectedPackage?.name === pkg.name;
        const price = priceFor(pkg);
        return (
          <div
            key={pkg.name}
            className={`flex flex-col gap-4 rounded-2xl border p-6 ${
              isSelected ? "border-primary bg-primary/5" : "border-border bg-card"
            }`}
          >
            <div>
              <h3 className="font-heading text-lg">{pkg.name}</h3>
              <span className="text-xs font-semibold text-muted-foreground">{pkg.duration}</span>
            </div>
            <div>
              <div className="font-heading text-3xl text-secondary">₹{price.toLocaleString("en-IN")}</div>
              <span className="block text-xs text-muted-foreground">
                {fee > 0 ? `+ ₹${fee} booking fee = ₹${(price + fee).toLocaleString("en-IN")} total` : "No booking fee"} · samagri {pkg.samagriIncluded ? "included" : "not included"}
              </span>
            </div>
            <ul className="flex flex-col gap-2.5">
              {pkg.features.map((feature) => (
                <li key={feature} className="flex gap-2 text-sm text-muted-foreground">
                  <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                  {feature}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              className="font-ui mt-auto font-bold"
              variant={isSelected ? "default" : "outline"}
              onClick={() => setSelectedPackage(isSelected ? null : { name: pkg.name, price })}
            >
              {isSelected ? (
                <>
                  <CheckCircle2 size={16} /> Selected
                </>
              ) : (
                "Select"
              )}
            </Button>
          </div>
        );
      })}
    </div>
    </div>
  );
}
