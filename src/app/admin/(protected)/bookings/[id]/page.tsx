"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DatePicker } from "@/components/shared/date-picker";
import { TimePicker } from "@/components/shared/time-picker";
import { ALL_RECORDS_LIMIT } from "@/features/admin/components/admin-pagination";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import {
  useAddBookingNote,
  useAddBookingPayment,
  useAssignPandit,
  useBooking,
  useUpdateBookingDetails,
  useUpdateBookingStatus,
} from "@/features/admin/api/use-bookings";
import { usePandits } from "@/features/admin/api/use-pandits";
import { useMuhurat } from "@/features/admin/api/use-muhurats";
import { BOOKING_STATUS_LABELS, BOOKING_STATUSES, PAYMENT_METHODS } from "@/features/admin/lib/booking-status";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { ADVANCE_AMOUNT } from "@/components/shared/payment-option-selector";
import { DeleteBookingDialog } from "@/features/admin/components/delete-booking-dialog";
import { useAdminAuth } from "@/features/admin/auth/admin-auth-context";
import { BookingRequestsCard } from "@/features/admin/components/booking-requests-card";
import { BookingReviewCard } from "@/features/admin/components/booking-review-card";
import { getPaymentState, paymentStateBadgeClass, paymentStateLabel } from "@/features/admin/lib/payment-state";

const CONFIRMABLE_STATUSES = ["pending_payment", "payment_received"];

interface EditFormValues {
  poojaDate: string;
  poojaTime: string;
  address: string;
  city: string;
  landmark: string;
  pincode: string;
  gotra: string;
  specialInstructions: string;
  packagePrice: number;
  marketPrice: number;
  discount: number;
  advanceAmount: number;
}

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAdminAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data: booking, isLoading } = useBooking(params.id);
  const { data: pandits } = usePandits({ verificationStatus: "verified", limit: ALL_RECORDS_LIMIT });
  const { data: muhurat } = useMuhurat(booking?.muhuratSlot?.muhurat);
  const updateStatus = useUpdateBookingStatus();
  const updateDetails = useUpdateBookingDetails();
  const assignPandit = useAssignPandit();
  const addPayment = useAddBookingPayment();
  const addNote = useAddBookingNote();

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [noteText, setNoteText] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editSamagri, setEditSamagri] = useState<{ name: string; price: number }[]>([]);

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    watch: watchEdit,
    setValue: setEditValue,
    formState: { isSubmitting: isSavingEdit },
  } = useForm<EditFormValues>();

  if (isLoading || !booking) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const serviceName = booking.pujaItems?.length
    ? booking.pujaItems.map((p) => p.name).join(" + ")
    : (booking.pooja?.name ?? booking.festival?.name ?? "—");

  const samagriCatalogue: { name: string; price: number }[] =
    booking.pooja?.samagriTemplate?.includedItems.map((item) => ({ name: item.itemName, price: item.estimatedPrice })) ??
    booking.festival?.samagri ??
    [];

  const toggleSamagriItem = (item: { name: string; price: number }) => {
    setEditSamagri((prev) =>
      prev.some((s) => s.name === item.name) ? prev.filter((s) => s.name !== item.name) : [...prev, item],
    );
  };

  const openEdit = () => {
    resetEdit({
      poojaDate: booking.poojaDate?.slice(0, 10) ?? "",
      poojaTime: booking.poojaTime ?? "",
      address: booking.address ?? "",
      city: booking.city ?? "",
      landmark: booking.landmark ?? "",
      pincode: booking.pincode ?? "",
      gotra: booking.gotra ?? "",
      specialInstructions: booking.specialInstructions ?? "",
      packagePrice: Number(booking.pricing?.packagePrice ?? 0),
      marketPrice: Number(booking.pricing?.marketPrice ?? 0),
      discount: Number(booking.pricing?.discount ?? 0),
      advanceAmount: Number(booking.pricing?.advanceAmount ?? 0),
    });
    setEditSamagri(booking.selectedSamagri ?? []);
    setEditOpen(true);
  };

  const onSaveEdit = async (values: EditFormValues) => {
    try {
      await updateDetails.mutateAsync({
        id: booking._id,
        input: {
          poojaDate: values.poojaDate,
          poojaTime: values.poojaTime,
          address: values.address,
          city: values.city,
          landmark: values.landmark,
          pincode: values.pincode,
          gotra: values.gotra,
          specialInstructions: values.specialInstructions,
          selectedSamagri: editSamagri,
          pricing: {
            packagePrice: values.packagePrice,
            marketPrice: values.marketPrice || undefined,
            discount: values.discount,
            advanceAmount: values.advanceAmount,
          },
        },
      });
      toast.success("Booking updated");
      setEditOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onConfirmBooking = async () => {
    try {
      await updateStatus.mutateAsync({ id: booking._id, status: "booking_confirmed" });
      toast.success("Booking confirmed");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onStatusChange = async (status: string) => {
    try {
      await updateStatus.mutateAsync({ id: booking._id, status });
      toast.success("Status updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onAssignPandit = async (panditId: string) => {
    if (!panditId) return;
    try {
      await assignPandit.mutateAsync({ id: booking._id, panditId });
      toast.success("Pandit assigned");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onAddPayment = async () => {
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }
    try {
      await addPayment.mutateAsync({ id: booking._id, input: { amount, method: paymentMethod, status: "success" } });
      toast.success("Payment recorded");
      setPaymentAmount("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onAddNote = async () => {
    if (!noteText.trim()) return;
    try {
      await addNote.mutateAsync({ id: booking._id, note: noteText.trim() });
      toast.success("Note added");
      setNoteText("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const finalAmount = Number(booking.pricing?.finalAmount ?? 0);
  const marketPrice = Number(booking.pricing?.marketPrice ?? 0);
  const totalPaid = booking.payments.filter((p) => p.status !== "failed").reduce((sum, p) => sum + p.amount, 0);
  const editSamagriTotal = editSamagri.reduce((sum, item) => sum + item.price, 0);
  const editPreviewFinalAmount = Math.max(
    Number(watchEdit("packagePrice") ?? 0) + editSamagriTotal - Number(watchEdit("discount") ?? 0) + ADVANCE_AMOUNT,
    0,
  );

  return (
    <div>
      <AdminPageHeader
        title={booking.bookingId}
        description={`${booking.serviceType} booking · ${booking.bookingChannel} · via ${booking.bookingSource}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{BOOKING_STATUS_LABELS[booking.status] ?? booking.status}</Badge>
            {CONFIRMABLE_STATUSES.includes(booking.status) && (
              <Button size="sm" onClick={onConfirmBooking} disabled={updateStatus.isPending}>
                <CheckCircle2 /> Confirm Booking
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={openEdit}>
              <Pencil /> Edit Booking
            </Button>
            {hasPermission("bookings:delete") ? (
              <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 /> Delete
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Booking Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Booking ID</p>
                <p className="font-medium">{booking.bookingId}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Service Type</p>
                <p className="font-medium capitalize">{booking.serviceType}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Channel</p>
                <p className="font-medium capitalize">{booking.bookingChannel}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Source</p>
                <p className="font-medium capitalize">{booking.bookingSource.replace(/_/g, " ")}</p>
              </div>
              {/* Offline bookings are taken by the admin, so there is no website/app to show. */}
              {booking.bookingChannel !== "offline" ? (
                <div>
                  <p className="text-xs text-muted-foreground">Booked from</p>
                  <p className="font-medium">{{ website: "Website", android_app: "Android app", ios_app: "iOS app" }[booking.bookingPlatform ?? "website"] ?? booking.bookingPlatform}</p>
                </div>
              ) : null}
              {booking.pricing?.couponCode ? (
                <div>
                  <p className="text-xs text-muted-foreground">Coupon</p>
                  <p className="font-medium">
                    {String(booking.pricing.couponCode)} · −₹{Number(booking.pricing.couponDiscount ?? 0).toLocaleString("en-IN")}
                    <span className="ml-1 text-xs capitalize text-muted-foreground">({String(booking.pricing.discountComponent ?? "total")})</span>
                  </p>
                </div>
              ) : null}
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="font-medium">{new Date(booking.createdAt).toLocaleString("en-IN")}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium capitalize">{booking.customerSnapshot?.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mobile</p>
                <p className="font-medium">{booking.customerSnapshot?.mobile}</p>
              </div>
              {booking.customerSnapshot?.email && (
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{booking.customerSnapshot.email}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pooja Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">{booking.festival ? "Festival Pooja" : "Pooja"}</p>
                  <p className="font-medium">{serviceName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date & Time</p>
                  <p className="font-medium">
                    {new Date(booking.poojaDate).toLocaleDateString("en-IN")} {booking.poojaTime ?? ""}
                  </p>
                </div>
                {booking.gotra && (
                  <div>
                    <p className="text-xs text-muted-foreground">Gotra</p>
                    <p className="font-medium">{booking.gotra}</p>
                  </div>
                )}
                {booking.specialInstructions && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Special Instructions</p>
                    <p className="font-medium">{booking.specialInstructions}</p>
                  </div>
                )}
              </div>

              {(booking.pujaItems?.length ?? 0) > 0 && (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <p className="px-3 pt-2 font-semibold">Pujas in this booking ({booking.pujaItems!.length})</p>
                  <table className="w-full min-w-[480px] text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground">
                        <th className="px-3 py-2 font-semibold">S.No</th>
                        <th className="px-3 py-2 font-semibold">Puja</th>
                        <th className="px-3 py-2 font-semibold">Package</th>
                        <th className="px-3 py-2 text-right font-semibold">Qty</th>
                        <th className="px-3 py-2 text-right font-semibold">Price</th>
                        <th className="px-3 py-2 text-right font-semibold">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {booking.pujaItems!.map((p, index) => (
                        <tr key={p._id} className="border-t border-border">
                          <td className="px-3 py-2 text-muted-foreground">{index + 1}</td>
                          <td className="px-3 py-2 font-medium">{p.name}</td>
                          <td className="px-3 py-2 text-muted-foreground">{p.packageName ?? "—"}</td>
                          <td className="px-3 py-2 text-right">{p.quantity}</td>
                          <td className="px-3 py-2 text-right">₹{p.unitPrice.toLocaleString("en-IN")}</td>
                          <td className="px-3 py-2 text-right font-semibold text-primary">₹{p.subtotal.toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {booking.package?.name && !booking.pujaItems?.length && (
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <span>
                    Package: <span className="font-semibold">{booking.package.name}</span>
                  </span>
                  <span className="font-semibold text-primary">₹{Number(booking.package.price ?? 0).toLocaleString("en-IN")}</span>
                </div>
              )}
              {booking.selectedSamagri.length > 0 && (
                <div className="rounded-lg border border-border px-3 py-2">
                  <p className="mb-1.5 font-semibold">Selected Samagri</p>
                  {booking.selectedSamagri.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-muted-foreground">
                      <span>{item.name}</span>
                      <span>₹{item.price.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              )}
              {booking.referral?.referredBy && <p className="text-muted-foreground">Referred by: {booking.referral.referredBy}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pandit Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {booking.pandit ? (
                <>
                    <p className="font-medium">{booking.pandit.fullName}</p>
                    <p className="text-muted-foreground">{booking.pandit.mobile}</p>
                </>
              ) : (
                <p className="text-muted-foreground">No Pandit assigned yet.</p>
              )}
              <select
                defaultValue=""
                onChange={(e) => onAssignPandit(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
              >
                <option value="" disabled>
                  {booking.pandit ? "Reassign Pandit..." : "Assign a verified pandit..."}
                </option>
                {pandits?.items.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName} ({p.mobile})
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Address Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">City</p>
                <p className="font-medium">{booking.city || "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Address</p>
                <p className="font-medium">{booking.address || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pincode</p>
                <p className="font-medium">{booking.pincode || "—"}</p>
              </div>
              {booking.landmark && (
                <div className="sm:col-span-4">
                  <p className="text-xs text-muted-foreground">Landmark</p>
                  <p className="font-medium">{booking.landmark}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {booking.muhuratSlot && (
            <Card>
              <CardHeader>
                <CardTitle>Muhurat Details</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {(() => {
                  const slot = muhurat?.slots.find((s) => s._id === booking.muhuratSlot?.slotId);
                  if (!slot) return <p className="text-muted-foreground">Loading Muhurat details...</p>;
                  return (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Time Slot</p>
                        <p className="font-medium">
                          {slot.startTime} – {slot.endTime}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Capacity</p>
                        <p className="font-medium">{slot.capacity != null ? `${slot.bookedCount} / ${slot.capacity}` : "Unlimited"}</p>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Payment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Final amount</p>
                  <p className="font-medium">
                    {marketPrice > finalAmount && (
                      <span className="mr-1.5 text-xs text-muted-foreground line-through">₹{marketPrice.toLocaleString("en-IN")}</span>
                    )}
                    ₹{finalAmount.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Paid so far</p>
                  <p className="font-medium">₹{totalPaid.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Balance</p>
                  <p className="font-medium">₹{Math.max(finalAmount - totalPaid, 0).toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Payment status</p>
                  <Badge variant="outline" className={paymentStateBadgeClass(getPaymentState(booking))}>
                    {paymentStateLabel(getPaymentState(booking))}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                {booking.payments.length === 0 && <p className="text-sm text-muted-foreground">No payments recorded yet.</p>}
                {(booking.paymentAttempts ?? []).length > 0 && (
                  <div className="space-y-1 rounded-lg border border-dashed border-border px-3 py-2">
                    <p className="text-xs font-medium text-muted-foreground">Online payment attempts (PayU)</p>
                    {[...(booking.paymentAttempts ?? [])].reverse().map((attempt) => (
                      <div key={attempt.txnid} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>
                          ₹{attempt.amount.toLocaleString("en-IN")} ·{" "}
                          <span
                            className={
                              attempt.status === "success"
                                ? "text-emerald-600"
                                : attempt.status === "failed"
                                  ? "text-red-600"
                                  : "text-amber-600"
                            }
                          >
                            {attempt.status === "initiated" ? "Pending (no response from gateway)" : attempt.status}
                          </span>
                        </span>
                        <span className="text-muted-foreground">{new Date(attempt.initiatedAt).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                )}
                {booking.payments.map((payment, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                    <span>
                      ₹{payment.amount.toLocaleString("en-IN")} via {payment.method}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(payment.recordedAt).toLocaleString("en-IN")}</span>
                  </div>
                ))}
                {booking.panditExecution?.paymentProofUrl && (
                  <a
                    className="inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
                    href={booking.panditExecution.paymentProofUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View pandit-submitted payment proof
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
                <div className="w-32 space-y-1">
                  <Label className="text-xs">Amount (₹)</Label>
                  <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} />
                </div>
                <div className="w-40 space-y-1">
                  <Label className="text-xs">Method</Label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <Button onClick={onAddPayment} disabled={addPayment.isPending}>
                  Record payment
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {booking.timeline.map((event, i) => (
                <div key={i} className="border-b border-dashed border-border pb-2 text-xs last:border-0">
                  <p className="font-medium">{BOOKING_STATUS_LABELS[event.status] ?? event.status}</p>
                  {event.note && <p className="text-muted-foreground">{event.note}</p>}
                  <p className="text-muted-foreground">{new Date(event.changedAt).toLocaleString("en-IN")}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {booking.internalNotes.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
              {booking.internalNotes.map((note, i) => (
                <div key={i} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <p>{note.note}</p>
                  <p className="text-xs text-muted-foreground">{new Date(note.addedAt).toLocaleString("en-IN")}</p>
                </div>
              ))}
              <div className="flex gap-2">
                <Textarea rows={2} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add an internal note..." />
                <Button onClick={onAddNote} disabled={addNote.isPending}>
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <BookingRequestsCard booking={booking} />
          <BookingReviewCard bookingId={params.id} />
          <Card>
            <CardHeader>
              <CardTitle>Booking Status</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                value={booking.status}
                onChange={(e) => onStatusChange(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none"
              >
                {BOOKING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {BOOKING_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Booking</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit(onSaveEdit)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Pooja date</Label>
                <DatePicker value={watchEdit("poojaDate") ?? ""} onChange={(v) => setEditValue("poojaDate", v)} />
              </div>
              <div className="space-y-1.5">
                <Label>Pooja time</Label>
                <TimePicker value={watchEdit("poojaTime") ?? ""} onChange={(v) => setEditValue("poojaTime", v)} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Gotra</Label>
                <Input {...registerEdit("gotra")} />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input {...registerEdit("city")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Textarea rows={2} {...registerEdit("address")} />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Landmark</Label>
                <Input {...registerEdit("landmark")} />
              </div>
              <div className="space-y-1.5">
                <Label>Pincode</Label>
                <Input {...registerEdit("pincode")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Special instructions</Label>
              <Textarea rows={2} {...registerEdit("specialInstructions")} />
            </div>
            {samagriCatalogue.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>
                    Samagri {editSamagriTotal > 0 && <span className="text-muted-foreground">(₹{editSamagriTotal.toLocaleString("en-IN")})</span>}
                  </Label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary hover:underline"
                      onClick={() => setEditSamagri(samagriCatalogue)}
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-muted-foreground hover:underline"
                      onClick={() => setEditSamagri([])}
                    >
                      Clear all
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 rounded-lg border border-border p-2 sm:grid-cols-2">
                  {samagriCatalogue.map((item) => {
                    const checked = editSamagri.some((s) => s.name === item.name);
                    return (
                      <label
                        key={item.name}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSamagriItem(item)}
                          className="size-4 shrink-0 accent-primary"
                        />
                        <span className="flex-1 truncate">{item.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">₹{item.price.toLocaleString("en-IN")}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  If the customer didn&apos;t pick samagri at booking time and wants it added now, check the items here.
                </p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Package price (₹)</Label>
                <Input
                  type="number"
                  {...registerEdit("packagePrice", { valueAsNumber: true })}
                  readOnly={(booking.pujaItems?.length ?? 0) > 1 || (booking.pujaItems?.[0]?.quantity ?? 1) > 1}
                />
                {(booking.pujaItems?.length ?? 0) > 1 || (booking.pujaItems?.[0]?.quantity ?? 1) > 1 ? (
                  <p className="text-xs text-muted-foreground">Total of the pujas in this booking. Use the discount to adjust the amount.</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label>Market price (₹)</Label>
                <Input type="number" {...registerEdit("marketPrice", { valueAsNumber: true })} />
              </div>
              <div className="space-y-1.5">
                <Label>Discount (₹)</Label>
                <Input type="number" {...registerEdit("discount", { valueAsNumber: true })} />
              </div>
              <div className="space-y-1.5">
                <Label>Final amount (₹)</Label>
                <Input type="number" value={editPreviewFinalAmount} disabled readOnly />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Final amount = package price + samagri − discount + ₹{ADVANCE_AMOUNT} platform fee, calculated automatically.
            </p>
            <div className="space-y-1.5">
              <Label>Advance / agreed amount (₹)</Label>
              <Input type="number" className="max-w-[200px]" {...registerEdit("advanceAmount", { valueAsNumber: true })} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isSavingEdit}>
                {isSavingEdit && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <DeleteBookingDialog
        booking={deleteOpen ? { _id: booking._id, bookingId: booking.bookingId, customerName: booking.customerSnapshot?.name } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push("/admin/bookings")}
      />
    </div>
  );
}
