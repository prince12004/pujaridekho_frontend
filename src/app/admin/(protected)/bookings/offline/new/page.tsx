"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/shared/date-picker";
import { TimePicker } from "@/components/shared/time-picker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ALL_RECORDS_LIMIT } from "@/features/admin/components/admin-pagination";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { useCreateOfflineBooking } from "@/features/admin/api/use-bookings";
import { usePoojas, type Pooja } from "@/features/admin/api/use-poojas";
import { useFestivals } from "@/features/admin/api/use-festivals";
import { usePandits } from "@/features/admin/api/use-pandits";
import { BOOKING_SERVICE_TYPES, BOOKING_SOURCES, PAYMENT_METHODS } from "@/features/admin/lib/booking-status";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { ADVANCE_AMOUNT } from "@/components/shared/payment-option-selector";
import { SelectedPujas, catalogPrice, defaultPackageName, rowName, unitPriceOf, type PujaRow } from "@/features/admin/components/selected-pujas";

const offlineBookingSchema = z.object({
  customerName: z.string().min(1, "Required"),
  customerMobile: z.string().min(10, "Enter a valid mobile number"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  serviceType: z.enum(BOOKING_SERVICE_TYPES),
  pooja: z.string().optional(),
  festival: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  landmark: z.string().optional(),
  pincode: z.string().optional(),
  gotra: z.string().optional(),
  specialInstructions: z.string().optional(),
  poojaDate: z.string().min(1, "Required"),
  poojaTime: z.string().optional(),
  pandit: z.string().optional(),
  packagePrice: z.coerce.number().min(0).optional(),
  marketPrice: z.coerce.number().min(0).optional(),
  discount: z.coerce.number().min(0).optional(),
  advanceAmount: z.coerce.number().min(0).optional(),
  initialPaymentAmount: z.coerce.number().min(0).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  bookingSource: z.enum(BOOKING_SOURCES),
  referredBy: z.string().optional(),
});

type OfflineBookingValues = z.infer<typeof offlineBookingSchema>;

export default function CreateOfflineBookingPage() {
  const router = useRouter();
  const [poojaSearch, setPoojaSearch] = useState("");
  const { data: poojasResult } = usePoojas({ search: poojaSearch || undefined, status: "published", limit: ALL_RECORDS_LIMIT });
  const [rows, setRows] = useState<PujaRow[]>([]);
  const [addingAnother, setAddingAnother] = useState(false);
  const [pujaError, setPujaError] = useState<string | null>(null);
  // Set synchronously, so a very fast double click can't send the form twice.
  const sending = useRef(false);
  // One id per opened form: a double click or retried request can't create a second booking.
  const requestId = useRef(`offline-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);
  const { data: festivalsResult } = useFestivals({ status: "published", limit: ALL_RECORDS_LIMIT });
  const { data: panditsResult } = usePandits({ verificationStatus: "verified", limit: ALL_RECORDS_LIMIT });
  const createOfflineBooking = useCreateOfflineBooking();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof offlineBookingSchema>, unknown, OfflineBookingValues>({
    resolver: zodResolver(offlineBookingSchema),
    defaultValues: {
      serviceType: "pooja",
      paymentMethod: "cash",
      bookingSource: "phone",
    },
  });

  const serviceType = watch("serviceType");
  const city = watch("city");
  const selectedFestivalId = watch("festival");
  const watchedPackagePrice = watch("packagePrice");
  const watchedDiscount = watch("discount");
  const selectedFestival = useMemo(
    () => festivalsResult?.items.find((f) => f._id === selectedFestivalId),
    [festivalsResult, selectedFestivalId],
  );
  const usesPujaList = serviceType !== "festival";
  const hasItems = usesPujaList && rows.length > 0;
  const itemsTotal = rows.reduce((sum, row) => sum + unitPriceOf(row, city) * (Number(row.quantity) || 0), 0);
  const effectivePackagePrice = hasItems ? itemsTotal : Number(watchedPackagePrice || selectedFestival?.startingPrice || 0);
  const previewFinalAmount = Math.max(effectivePackagePrice - Number(watchedDiscount || 0) + ADVANCE_AMOUNT, 0);

  const addPuja = (pooja: Pooja) => {
    setRows((current) => [
      ...current,
      { key: `${pooja._id}-${Date.now()}`, pooja, customName: "", packageName: defaultPackageName(pooja), quantity: "1", price: null },
    ]);
    setPoojaSearch("");
    setAddingAnother(false);
    setPujaError(null);
  };

  const addOtherPuja = () => {
    setRows((current) => [...current, { key: `other-${Date.now()}`, pooja: null, customName: "", packageName: "", quantity: "1", price: null }]);
    setPoojaSearch("");
    setAddingAnother(false);
    setPujaError(null);
  };

  /** Returns the problem with the selected pujas, or null when they're fine. */
  const checkPujas = (discount: number): string | null => {
    if (serviceType === "pooja" && rows.length === 0) return "Select at least one puja.";
    if (!hasItems) return null;
    for (const row of rows) {
      const quantity = Number(row.quantity);
      if (!row.pooja) {
        if (row.customName.trim().length < 2) return "Enter the Puja Name for the \"Other\" puja.";
        if (row.price === null || row.price.trim() === "") return `${rowName(row)}: enter the price.`;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return `${rowName(row)}: quantity must be a whole number from 1 to 99.`;
      if (row.price !== null && (row.price.trim() === "" || Number(row.price) < 0)) return `${rowName(row)}: enter a valid price.`;
      if (row.pooja?.packages?.length && !row.packageName) return `${rowName(row)}: select a package.`;
    }
    if (discount > itemsTotal) return "The discount can't be more than the total of the selected pujas.";
    return null;
  };

  const onSubmit = async (values: OfflineBookingValues) => {
    const problem = checkPujas(values.discount ?? 0);
    setPujaError(problem);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (sending.current) return;
    sending.current = true;
    try {
      const payments = values.initialPaymentAmount
        ? [{ amount: values.initialPaymentAmount, method: values.paymentMethod, status: "success" as const }]
        : [];
      const isFestival = values.serviceType === "festival";

      const created = await createOfflineBooking.mutateAsync({
        offlineRequestId: requestId.current,
        customer: { name: values.customerName, mobile: values.customerMobile, email: values.customerEmail || undefined },
        serviceType: values.serviceType,
        // The server prices the selected pujas and works out their total.
        items: hasItems
          ? rows.map((row) => ({
              pooja: row.pooja?._id,
              customName: row.pooja ? undefined : row.customName.trim(),
              packageName: row.pooja?.packages?.length ? row.packageName : undefined,
              quantity: Number(row.quantity),
              unitPrice: row.price === null ? undefined : Number(row.price),
            }))
          : undefined,
        festival: isFestival ? values.festival || undefined : undefined,
        package:
          isFestival && selectedFestival ? { name: "Standard", price: values.packagePrice || selectedFestival.startingPrice } : undefined,
        address: values.address,
        city: values.city,
        landmark: values.landmark,
        pincode: values.pincode,
        gotra: values.gotra,
        specialInstructions: values.specialInstructions,
        poojaDate: values.poojaDate,
        poojaTime: values.poojaTime,
        pandit: values.pandit || undefined,
        pricing: {
          packagePrice: hasItems ? undefined : (values.packagePrice || selectedFestival?.startingPrice || 0),
          marketPrice: values.marketPrice || undefined,
          discount: values.discount ?? 0,
          advanceAmount: values.advanceAmount ?? 0,
        },
        payments,
        bookingSource: values.bookingSource,
        referral: values.referredBy ? { referredBy: values.referredBy } : undefined,
      });
      toast.success("Offline booking created");
      router.push(`/admin/bookings/${created._id}`);
    } catch (err) {
      sending.current = false;
      // Nothing typed is cleared — fix and submit again.
      toast.error(getErrorMessage(err, "The booking could not be saved"));
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Create Offline Booking"
        description="For bookings taken over phone, WhatsApp, or in person. Uses the same booking pipeline as the website."
      />

      {/* noValidate: our own messages explain problems (the browser popups would hide them). */}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>1. Customer</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input {...register("customerName")} placeholder="E.g. Ramesh Sharma" />
              {errors.customerName && <p className="text-xs text-destructive">{errors.customerName.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Mobile</Label>
              <Input type="tel" inputMode="numeric" {...register("customerMobile")} placeholder="10-Digit Mobile, E.g. 9876543210" />
              {errors.customerMobile && <p className="text-xs text-destructive">{errors.customerMobile.message}</p>}
              <p className="text-xs text-muted-foreground">Existing customers are matched automatically by mobile number.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Email (optional)</Label>
              <Input type="email" {...register("customerEmail")} placeholder="E.g. Ramesh@example.com" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Service</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Service type</Label>
              <select {...register("serviceType")} className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none">
                {BOOKING_SERVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            {serviceType === "festival" ? (
              <div className="space-y-1.5 md:col-span-2">
                <Label>Festival Pooja</Label>
                <select {...register("festival")} className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none">
                  <option value="">Select a Festival Pooja (Optional)</option>
                  {festivalsResult?.items.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} — ₹{f.startingPrice}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {usesPujaList ? (
              <div className="md:col-span-3">
                <SelectedPujas
                  rows={rows}
                  city={city}
                  required={serviceType === "pooja"}
                  search={poojaSearch}
                  onSearch={setPoojaSearch}
                  options={poojasResult?.items ?? []}
                  showPicker={rows.length === 0 || addingAnother}
                  onShowPicker={setAddingAnother}
                  onAdd={addPuja}
                  onAddOther={addOtherPuja}
                  onChange={(key, patch) => {
                    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
                    setPujaError(null);
                  }}
                  onRemove={(key) => setRows((current) => current.filter((row) => row.key !== key))}
                  error={pujaError}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Date & Location</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Pooja date</Label>
              <DatePicker value={watch("poojaDate") ?? ""} onChange={(v) => setValue("poojaDate", v, { shouldValidate: true })} placeholder="Select Pooja Date" />
              {errors.poojaDate && <p className="text-xs text-destructive">{errors.poojaDate.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Pooja time</Label>
              <TimePicker value={watch("poojaTime") ?? ""} onChange={(v) => setValue("poojaTime", v)} placeholder="Select Pooja Time" />
            </div>
            <div className="space-y-1.5">
              <Label>Gotra</Label>
              <Input {...register("gotra")} placeholder="E.g. Kashyap" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Address</Label>
              <Input {...register("address")} placeholder="House No., Street, Area" />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input {...register("city")} placeholder="E.g. Varanasi" />
            </div>
            <div className="space-y-1.5">
              <Label>Landmark</Label>
              <Input {...register("landmark")} placeholder="E.g. Near Shiv Mandir" />
            </div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <Input inputMode="numeric" {...register("pincode")} placeholder="6-Digit Pincode, E.g. 221001" />
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <Label>Special instructions</Label>
              <Textarea rows={2} {...register("specialInstructions")} placeholder="Any Special Requests, E.g. Samagri to Arrange, Language Preference, Parking Info" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Pricing & Payment</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Package price (₹)</Label>
              {hasItems ? (
                <>
                  <Input type="number" value={itemsTotal} readOnly disabled aria-label="Total of selected pujas" />
                  <p className="text-xs text-muted-foreground">Total of the {rows.length === 1 ? "selected puja" : `${rows.length} selected pujas`}.</p>
                </>
              ) : (
                <Input type="number" {...register("packagePrice")} placeholder={selectedFestival ? `Default: ${selectedFestival.startingPrice}` : "Enter Package Price, E.g. 2100"} />
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Market price (₹, optional)</Label>
              <Input type="number" {...register("marketPrice")} placeholder="MRP Shown as a Strikethrough, E.g. 3100" />
            </div>
            <div className="space-y-1.5">
              <Label>Discount (₹)</Label>
              <Input type="number" {...register("discount")} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>Final amount (₹)</Label>
              <Input type="number" value={previewFinalAmount} disabled readOnly />
              <p className="text-xs text-muted-foreground">
                Package price − discount + ₹{ADVANCE_AMOUNT} platform fee, calculated automatically.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Advance / agreed amount (₹)</Label>
              <Input type="number" {...register("advanceAmount")} placeholder="Agreed Advance, E.g. 500" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount received now (₹)</Label>
              <Input type="number" {...register("initialPaymentAmount")} placeholder="Amount Collected Today, E.g. 500" />
            </div>
            <div className="space-y-1.5">
              <Label>Payment method</Label>
              <select {...register("paymentMethod")} className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5. Booking Source & Pandit</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Booking source</Label>
              <select {...register("bookingSource")} className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none">
                {BOOKING_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Referred by (optional)</Label>
              <Input {...register("referredBy")} placeholder="Name of Person Who Referred" />
            </div>
            <div className="space-y-1.5">
              <Label>Assign pandit (optional)</Label>
              <select {...register("pandit")} className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none">
                <option value="">Assign Later</option>
                {panditsResult?.items.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName} ({p.mobile})
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || createOfflineBooking.isPending}>
            {(isSubmitting || createOfflineBooking.isPending) && <Loader2 className="size-4 animate-spin" />}
            Create booking
          </Button>
        </div>
      </form>
    </div>
  );
}
