"use client";

import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDeleteBooking } from "@/features/admin/api/use-bookings";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

export interface BookingToDelete {
  _id: string;
  bookingId: string;
  customerName?: string;
}

/** Confirmation before permanently deleting a booking. The server refuses paid or performed bookings. */
export function DeleteBookingDialog({
  booking,
  onClose,
  onDeleted,
}: {
  booking: BookingToDelete | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const deleteMutation = useDeleteBooking();

  const onConfirm = async () => {
    if (!booking) return;
    try {
      await deleteMutation.mutateAsync(booking._id);
      toast.success(`Booking ${booking.bookingId} deleted`);
      onClose();
      onDeleted?.();
    } catch (err) {
      // e.g. "…can't be deleted because a payment has been recorded for it. Cancel it instead…"
      toast.error(getErrorMessage(err, "Could not delete the booking"));
    }
  };

  return (
    <Dialog open={!!booking} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete booking {booking?.bookingId}?</DialogTitle>
          <DialogDescription>
            {booking?.customerName ? `${booking.customerName}'s booking ` : "This booking "}
            will be removed permanently and disappear from the list, the pandit&apos;s app and the customer&apos;s account. A copy is kept in
            the audit log. Bookings that have a payment or a performed puja can&apos;t be deleted: cancel those instead.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={deleteMutation.isPending}>
            Keep booking
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={deleteMutation.isPending}>
            {deleteMutation.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
            Delete booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
