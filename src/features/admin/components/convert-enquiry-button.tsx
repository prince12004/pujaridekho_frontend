"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type CrmInquiry, useConvertCrmInquiry } from "@/features/admin/api/use-crm-inquiries";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

export function ConvertEnquiryButton({ enquiry }: { enquiry: CrmInquiry }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const convert = useConvertCrmInquiry();

  const onConfirm = async () => {
    try {
      const booking = await convert.mutateAsync(enquiry.id);
      toast.success(`Booking ${booking.bookingId} created`);
      router.push(`/admin/bookings/${booking._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setOpen(false);
    }
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <CalendarCheck /> Convert to booking
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert into a confirmed booking?</DialogTitle>
            <DialogDescription>
              {enquiry.clientName} · {enquiry.pujaName} ·{" "}
              {enquiry.pujaDate ? new Date(enquiry.pujaDate).toLocaleDateString("en-IN") : "no puja date yet: edit the enquiry and add one first"}
              <br />
              Amount ₹{enquiry.totalAmount.toLocaleString("en-IN")}, advance ₹{enquiry.tokenAmount.toLocaleString("en-IN")}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={convert.isPending}>
              Not yet
            </Button>
            <Button onClick={onConfirm} disabled={convert.isPending || !enquiry.pujaDate}>
              {convert.isPending && <Loader2 className="size-4 animate-spin" />}
              Create booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
