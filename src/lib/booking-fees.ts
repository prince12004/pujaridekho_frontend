// Booking charges shown across the site. Must match the API
// (apps/api/src/features/payments/payments.service.ts → ADVANCE_AMOUNT).

/** Booking fee added to every puja booking; also the amount paid upfront with "Pay booking fee now". */
export const ADVANCE_AMOUNT = 99;
/** A puja may set its own booking fee (0 = none); otherwise the standard ₹99 applies. */
export function bookingFeeOf(service?: { bookingFee?: number | null } | null): number {
  return typeof service?.bookingFee === "number" ? service.bookingFee : ADVANCE_AMOUNT;
}
/** Travel/distance charge — currently waived on every booking. */
export const DISTANCE_CHARGE = 149;
