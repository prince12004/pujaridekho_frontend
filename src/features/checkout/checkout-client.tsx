"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarDays, ChevronDown, ChevronUp, Loader2, MapPinned, Pencil, Sparkles, Tag, User, X } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { PaymentOptionSelector, ADVANCE_AMOUNT, type PaymentOption } from "@/components/shared/payment-option-selector";
import { bookingFeeOf } from "@/lib/booking-fees";
import { BookingPolicyNote } from "@/components/shared/booking-policy-note";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AppPromoBanner } from "@/features/app-promo/app-promo-banner";
import { useAuthModal } from "@/providers/auth-modal-provider";
import { useMuhuratsForDate } from "@/lib/muhurat";
import { apiClient } from "@/lib/api-client";
import { getCustomerAccessToken } from "@/lib/customer-api-client";
import { getErrorMessage } from "@/lib/get-error-message";
import { useCheckoutService } from "@/features/checkout/use-checkout-service";
import { resolvePackagePrice } from "@/lib/pooja-pricing";
import { readCheckoutPrefillForSlug, saveCheckoutPrefill, clearCheckoutPrefill, type CheckoutPrefill } from "@/features/checkout/checkout-storage";
import { contactDetailsSchema, type ContactDetailsValues } from "@/features/checkout/contact-details-schema";
import { ContactDetailsFields, FieldSection } from "@/features/checkout/contact-details-fields";
import { CheckoutSteps } from "@/features/checkout/checkout-steps";

// Fire as soon as "Book Now" is pressed — before OTP login and before the
// booking exists — so the admin team still sees customers who drop off at
// the login step. Never blocks the booking flow if it fails.
async function captureCheckoutDetails(payload: Record<string, unknown>): Promise<string | undefined> {
  try {
    const res = await apiClient.post("/leads/checkout", payload);
    return res.data?.data?._id as string | undefined;
  } catch {
    return undefined;
  }
}

interface AppliedCoupon {
  code: string;
  component: "total" | "pandit" | "samagri";
  discount: number;
  description: string | null;
}

const COUPON_LINE_LABEL = { total: "Coupon discount", pandit: "Pandit fee discount", samagri: "Samagri discount" } as const;

function detailsSignature(details: CheckoutPrefill, extra: unknown[]) {
  return JSON.stringify([
    details.name,
    details.mobile,
    details.city,
    details.address,
    details.date,
    details.muhuratSlotId,
    details.selectedPackage?.name,
    (details.selectedSamagri ?? []).map((i) => i.name),
    ...extra,
  ]);
}

async function redirectToPayU(entityId: string, amount: number, name: string, mobile: string, beforeRedirect?: () => void) {
  const res = await apiClient.post("/payments/payu/initiate", {
    entityType: "booking",
    entityId,
    amount,
    name,
    email: "guest@pujaridekho.com",
    phone: mobile,
  });
  const { action, fields } = res.data.data;
  beforeRedirect?.();
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = String(value);
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

const FIELD_LABELS: Record<keyof ContactDetailsValues, string> = {
  name: "Name",
  mobile: "Mobile Number",
  city: "City",
  address: "Full Address",
  date: "Pooja Date",
  muhurat: "Muhurat",
};

type CompleteCheckoutPrefill = CheckoutPrefill & Required<Pick<CheckoutPrefill, "name" | "mobile" | "city" | "address" | "date">>;

function hasRequiredDetails(prefill: CheckoutPrefill | null): prefill is CompleteCheckoutPrefill {
  return !!(prefill?.name && prefill.mobile && prefill.city && prefill.address && prefill.date);
}

function YourDetailsSummary({ prefill }: { prefill: CompleteCheckoutPrefill }) {
  return (
    <div className="flex flex-col gap-4">
      <FieldSection icon={User} title="Contact Information">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Your Name</p>
            <p className="font-medium">{prefill.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Mobile Number</p>
            <p className="font-medium">{prefill.mobile}</p>
          </div>
        </div>
      </FieldSection>

      <FieldSection icon={MapPinned} title="Address">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs text-muted-foreground">City</p>
            <p className="font-medium">{prefill.city}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Full Address</p>
            <p className="font-medium">{prefill.address}</p>
          </div>
        </div>
      </FieldSection>

      <FieldSection icon={CalendarDays} title="Schedule">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Pooja Date</p>
            <p className="font-medium">
              {new Date(prefill.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          {/* Muhurat selection is disabled for now — booking goes by Pooja Date only.
          {prefill.muhuratLabel ? (
            <div>
              <p className="text-xs text-muted-foreground">Muhurat</p>
              <p className="font-medium">{prefill.muhuratLabel}</p>
            </div>
          ) : null}
          */}
        </div>
      </FieldSection>
    </div>
  );
}

export function CheckoutClient() {
  const searchParams = useSearchParams();
  const { isLoggedIn, openLogin } = useAuthModal();

  const type = searchParams.get("type") === "festival" ? "festival" : "pooja";
  const slug = searchParams.get("slug") ?? undefined;

  const { data: service, isLoading: isLoadingService } = useCheckoutService(type, slug);
  const [prefill, setPrefill] = useState<CheckoutPrefill | null>(null);
  const [checkedPrefill, setCheckedPrefill] = useState(false);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("advance");
  const [isBooking, setIsBooking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showSamagriDetails, setShowSamagriDetails] = useState(false);
  const checkoutLeadIdRef = useRef<string | undefined>(undefined);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  // A booking already created in this session for these exact details —
  // reused if the payment hand-off fails and the customer retries, instead
  // of creating a duplicate booking.
  const createdBookingRef = useRef<{ id: string; signature: string } | null>(null);

  useEffect(() => {
    setPrefill(readCheckoutPrefillForSlug(slug));
    setCheckedPrefill(true);
  }, [slug]);

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    setValue: setEditValue,
    watch: watchEdit,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm<ContactDetailsValues>({ resolver: zodResolver(contactDetailsSchema) });

  const editSelectedDate = watchEdit("date");
  const { data: editMuhuratOptions = [], isLoading: isLoadingEditMuhurats } = useMuhuratsForDate(
    type === "pooja" ? slug : undefined,
    editSelectedDate,
  );

  function openEdit(basis: CheckoutPrefill | null) {
    resetEdit({
      name: basis?.name ?? "",
      mobile: basis?.mobile ?? "",
      city: basis?.city ?? "",
      address: basis?.address ?? "",
      date: basis?.date ?? "",
      muhurat: basis?.muhuratSlotId ?? "",
    });
    setIsEditing(true);
  }

  useEffect(() => {
    if (checkedPrefill && !hasRequiredDetails(prefill)) {
      openEdit(prefill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedPrefill]);

  function saveEdit(values: ContactDetailsValues): CheckoutPrefill {
    const muhuratSlot = editMuhuratOptions.find((m) => m.slotId === values.muhurat);
    const updated: CheckoutPrefill = {
      ...prefill,
      name: values.name,
      mobile: values.mobile,
      city: values.city,
      address: values.address,
      date: values.date,
      muhuratSlotId: values.muhurat,
      muhuratLabel: muhuratSlot?.timeRange ?? (values.date === prefill?.date ? prefill?.muhuratLabel : undefined),
    };
    saveCheckoutPrefill(updated);
    setPrefill(updated);
    setIsEditing(false);
    return updated;
  }

  const selectedSamagriItems = prefill?.selectedSamagri ?? [];
  const samagriTotal = selectedSamagriItems.reduce((sum, item) => sum + item.price, 0);
  const servicePackage = service?.packages?.find((p) => p.name === prefill?.selectedPackage?.name);
  const poojaPrice = servicePackage
    ? resolvePackagePrice(servicePackage, prefill?.city)
    : (prefill?.selectedPackage?.price ?? Number(service?.startingPrice ?? 0));
  const distanceCharge = 0;

  const platformFee = bookingFeeOf(service);
  const couponDiscount = coupon?.discount ?? 0;
  const estimatedTotal = poojaPrice + samagriTotal + distanceCharge + platformFee - couponDiscount;

  // The server works out the discount from its own prices; this only asks it.
  async function requestCoupon(code: string): Promise<AppliedCoupon> {
    const token = getCustomerAccessToken();
    const res = await apiClient.post(
      "/coupons/quote",
      {
        code,
        serviceType: type,
        poojaSlug: slug,
        city: prefill?.city ?? "",
        packageName: prefill?.selectedPackage?.name,
        selectedSamagri: (prefill?.selectedSamagri ?? []).map((i) => ({ name: i.name })),
      },
      { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    );
    const d = res.data.data;
    return { code: d.code, component: d.component, discount: d.discount, description: d.description };
  }

  async function applyCoupon(codeOverride?: string) {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) {
      setCouponError("Enter a coupon code");
      return;
    }
    setCouponError("");
    setIsApplyingCoupon(true);
    try {
      const applied = await requestCoupon(code);
      setCoupon(applied);
      setCouponInput("");
      toast.success(`${applied.code} applied: you save ₹${applied.discount.toLocaleString("en-IN")}`);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 && !isLoggedIn) {
        // Some coupons depend on who is booking, so ask the customer to log in, then try again.
        setIsApplyingCoupon(false);
        openLogin(() => void applyCoupon(code), prefill?.mobile);
        return;
      }
      setCouponError(getErrorMessage(err, "Couldn't apply this coupon"));
    } finally {
      setIsApplyingCoupon(false);
    }
  }

  // Prices or city changed under an applied coupon: ask the server again.
  const couponCode = coupon?.code;
  const requoteKey = `${poojaPrice}|${samagriTotal}|${prefill?.city}`;
  useEffect(() => {
    if (!couponCode) return;
    requestCoupon(couponCode)
      .then(setCoupon)
      .catch((err) => {
        setCoupon(null);
        setCouponError(getErrorMessage(err, "This coupon no longer applies to your booking"));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requoteKey]);
  const advanceAmount = ADVANCE_AMOUNT;
  // A puja with no booking fee is paid in full: there is no "₹99 now" option for it.
  const advanceAvailable = platformFee > 0;
  const chosenOption: PaymentOption = advanceAvailable ? paymentOption : "full";

  async function captureDetails(details: CheckoutPrefill) {
    if (!slug || !service || !hasRequiredDetails(details)) return;
    const leadId = await captureCheckoutDetails({
      name: details.name,
      mobile: details.mobile,
      city: details.city,
      address: details.address,
      date: details.date,
      pooja: service.name,
      poojaSlug: slug,
      serviceType: type,
      packageName: details.selectedPackage?.name,
      estimatedAmount: estimatedTotal,
    });
    if (leadId) checkoutLeadIdRef.current = leadId;
  }

  // Clicking "Book Now" with an incomplete form tells the customer exactly
  // what's missing (fields also turn red with their own message) instead of
  // the button silently doing nothing.
  function handleInvalidDetails(fieldErrors: FieldErrors<ContactDetailsValues>) {
    const missing = (Object.keys(FIELD_LABELS) as (keyof ContactDetailsValues)[])
      .filter((key) => fieldErrors[key])
      .map((key) => FIELD_LABELS[key]);
    toast.error("Please fill in your details to continue", {
      description: missing.length ? `Missing or invalid: ${missing.join(", ")}` : undefined,
    });
    document.getElementById("checkout-your-details")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleBookNow() {
    if (showEditForm) {
      await handleEditSubmit(async (values) => {
        const updated = saveEdit(values);
        await captureDetails(updated);
        if (!isLoggedIn) {
          openLogin(() => proceedToPayment(updated), updated.mobile);
          return;
        }
        await proceedToPayment(updated);
      }, handleInvalidDetails)();
      return;
    }
    if (!hasRequiredDetails(prefill)) {
      openEdit(prefill);
      return;
    }
    await captureDetails(prefill);
    if (!isLoggedIn) {
      openLogin(() => proceedToPayment(prefill), prefill.mobile);
      return;
    }
    await proceedToPayment(prefill);
  }

  async function proceedToPayment(details: CheckoutPrefill) {
    setIsBooking(true);
    const amountToPay = chosenOption === "advance" ? advanceAmount : estimatedTotal;
    const signature = detailsSignature(details, [type, slug, coupon?.code]);
    let bookingId = createdBookingRef.current?.signature === signature ? createdBookingRef.current.id : undefined;

    try {
      if (!bookingId) {
        const res = await apiClient.post(
          "/bookings",
          {
            customer: { name: details.name, mobile: details.mobile },
            serviceType: type,
            poojaSlug: slug,
            city: details.city,
            address: details.address,
            poojaDate: details.date,
            poojaTime: details.muhuratLabel,
            muhuratSlotId: details.muhuratSlotId,
            selectedSamagri: details.selectedSamagri ?? [],
            packageName: details.selectedPackage?.name,
            checkoutLeadId: checkoutLeadIdRef.current,
            couponCode: coupon?.code,
          },
          { headers: { Authorization: `Bearer ${getCustomerAccessToken()}` } },
        );
        bookingId = res.data.data._id as string;
        createdBookingRef.current = { id: bookingId, signature };
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't create your booking. Please try again."));
      // A coupon that stopped working (used up, expired) is dropped so the price on screen matches what will be charged.
      if (coupon && (err as { response?: { status?: number } })?.response?.status === 400) {
        setCouponError(getErrorMessage(err, ""));
        setCoupon(null);
      }
      setIsBooking(false);
      return;
    }

    try {
      await redirectToPayU(bookingId, amountToPay, details.name!, details.mobile!, clearCheckoutPrefill);
    } catch (err) {
      // The booking is saved (it shows in the admin panel as Unpaid and in
      // the customer's account) — only the payment hand-off failed.
      toast.error(
        getErrorMessage(err, "Your booking is saved, but we couldn't open the payment page. Please try again."),
      );
      setIsBooking(false);
    }
  }

  if (!slug) {
    return (
      <Container className="flex min-h-[50vh] flex-col items-center justify-center gap-3 py-16 text-center">
        <h1 className="font-heading text-2xl">No puja selected for checkout</h1>
        <p className="text-sm text-muted-foreground">Please choose a puja to book first.</p>
        <Button asChild className="mt-2">
          <Link href="/poojas">Browse Pujas</Link>
        </Button>
      </Container>
    );
  }

  if (isLoadingService || !checkedPrefill) {
    return (
      <Container className="flex min-h-[50vh] items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </Container>
    );
  }

  if (!service) {
    return (
      <Container className="flex min-h-[50vh] flex-col items-center justify-center gap-3 py-16 text-center">
        <h1 className="font-heading text-2xl">We couldn&apos;t find that puja</h1>
        <Button asChild className="mt-2">
          <Link href="/poojas">Browse Pujas</Link>
        </Button>
      </Container>
    );
  }

  const detailsComplete = hasRequiredDetails(prefill);
  const showEditForm = isEditing || !detailsComplete;

  return (
    <Container className="py-8">
      <Breadcrumb items={[{ label: "Checkout" }]} />

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-sm">
            <Sparkles size={20} />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold sm:text-3xl">Checkout</h1>
            <p className="text-sm text-muted-foreground">Booking {service.name}</p>
          </div>
        </div>
        <CheckoutSteps current={showEditForm ? 1 : 2} />
      </div>

      <AppPromoBanner location="checkout" wrap={false} className="mt-6" />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
        <div id="checkout-your-details" className="scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-6 py-4">
            <h2 className="font-heading flex items-center gap-2 text-lg">
              <User size={18} className="text-primary" /> Your Details
            </h2>
            {showEditForm ? (
              detailsComplete ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                  <X size={14} /> Cancel
                </Button>
              ) : null
            ) : (
              <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(prefill)}>
                <Pencil size={14} /> Edit
              </Button>
            )}
          </div>

          <div className="p-6">
            {showEditForm ? (
              <ContactDetailsFields
                register={registerEdit}
                errors={editErrors}
                watch={watchEdit}
                setValue={setEditValue}
                serviceType={type}
                muhuratOptions={editMuhuratOptions}
                isLoadingMuhurats={isLoadingEditMuhurats}
              />
            ) : hasRequiredDetails(prefill) ? (
              <YourDetailsSummary prefill={prefill} />
            ) : null}
          </div>
        </div>

        <div className="h-fit overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:sticky lg:top-24">
          <div className="border-b border-border bg-muted/30 px-6 py-4">
            <h2 className="font-heading text-lg">Booking Summary</h2>
          </div>

          <div className="p-6">
            <div className="flex flex-col gap-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Pooja Price</span>
                <span className="font-semibold text-foreground">₹{poojaPrice.toLocaleString("en-IN")}</span>
              </div>
              {selectedSamagriItems.length > 0 ? (
                <div className="flex flex-col gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => setShowSamagriDetails((prev) => !prev)}
                    className="flex items-center justify-between gap-2 text-left"
                  >
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      Samagri Price ({selectedSamagriItems.length} item{selectedSamagriItems.length === 1 ? "" : "s"})
                      {showSamagriDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </span>
                    <span className="font-semibold text-foreground">₹{samagriTotal.toLocaleString("en-IN")}</span>
                  </button>
                  {showSamagriDetails && (
                    <ul className="flex flex-col gap-1">
                      {selectedSamagriItems.map((item) => (
                        <li key={item.name} className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{item.name}</span>
                          <span>₹{item.price.toLocaleString("en-IN")}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Samagri Price</span>
                  {servicePackage?.samagriIncluded ? (
                    <span className="text-xs font-semibold text-emerald-600">Included</span>
                  ) : (
                    <span className="text-xs font-semibold text-muted-foreground">Not Included</span>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Travel Charge</span>
                <span className="font-semibold text-emerald-600">Free</span>
              </div>
              {platformFee > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Booking fee</span>
                  <span className="font-semibold text-foreground">₹{platformFee.toLocaleString("en-IN")}</span>
                </div>
              ) : null}
              {coupon ? (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>
                    {COUPON_LINE_LABEL[coupon.component]} ({coupon.code})
                  </span>
                  <span className="font-semibold">-₹{coupon.discount.toLocaleString("en-IN")}</span>
                </div>
              ) : null}
            </div>

            <div className="mt-4 border-t border-border pt-4">
              {coupon ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <Tag size={14} /> <strong>{coupon.code}</strong> applied
                  </span>
                  <button type="button" onClick={() => setCoupon(null)} className="text-xs font-bold underline">
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void applyCoupon();
                  }}
                  className="flex flex-col gap-1.5"
                >
                  <Label htmlFor="coupon-code" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Have a coupon?
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="coupon-code"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError("");
                      }}
                      placeholder="Enter coupon code"
                      autoComplete="off"
                      className="uppercase"
                      aria-invalid={Boolean(couponError)}
                      aria-describedby={couponError ? "coupon-error" : undefined}
                    />
                    <Button type="submit" variant="outline" disabled={isApplyingCoupon}>
                      {isApplyingCoupon ? <Loader2 size={14} className="animate-spin" /> : "Apply"}
                    </Button>
                  </div>
                  {couponError ? (
                    <p id="coupon-error" role="alert" className="text-xs text-destructive">
                      {couponError}
                    </p>
                  ) : null}
                </form>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
              <span className="font-heading text-base">Total Amount</span>
              <span className="font-heading text-2xl text-primary">₹{estimatedTotal.toLocaleString("en-IN")}</span>
            </div>

            <div className="mt-5 flex flex-col gap-1.5">
              <Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Payment</Label>
              {advanceAvailable ? (
                <PaymentOptionSelector
                  value={paymentOption}
                  onChange={setPaymentOption}
                  fullAmountLabel={estimatedTotal > 0 ? `₹${estimatedTotal.toLocaleString("en-IN")}` : "Full Amount"}
                />
              ) : (
                <p className="rounded-lg border border-input bg-background px-3 py-2 text-sm font-semibold">
                  Pay full amount ₹{estimatedTotal.toLocaleString("en-IN")} now
                </p>
              )}
            </div>

            <BookingPolicyNote className="mt-5" showBookingFee={platformFee > 0} />

            <Button
              type="button"
              size="lg"
              disabled={isBooking}
              onClick={handleBookNow}
              className="mt-5 w-full font-ui font-bold"
            >
              {isBooking ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Redirecting to payment…
                </>
              ) : (
                `Book Now — Pay ₹${(chosenOption === "advance" ? advanceAmount : estimatedTotal).toLocaleString("en-IN")}`
              )}
            </Button>
          </div>
        </div>
      </div>
    </Container>
  );
}
