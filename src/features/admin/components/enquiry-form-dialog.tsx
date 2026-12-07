"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ALL_RECORDS_LIMIT } from "@/features/admin/components/admin-pagination";
import { type CrmInquiry, useCreateCrmInquiry, useUpdateCrmInquiry } from "@/features/admin/api/use-crm-inquiries";
import { usePoojas } from "@/features/admin/api/use-poojas";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const SOURCES = ["other", "website", "whatsapp", "instagram", "facebook"] as const;
const selectClass = "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none";

// The CRM app stores local date-times as text: "YYYY-MM-DDTHH:mm:00.000".
const toStored = (value: string) => (value ? (value.length === 10 ? `${value}T00:00:00.000` : `${value.slice(0, 16)}:00.000`) : null);
const nowStored = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, -1);

function initialValues(enquiry?: CrmInquiry) {
  return {
    clientName: enquiry?.clientName ?? "",
    phone: enquiry?.phone ?? "",
    pujaName: enquiry?.pujaName ?? "",
    pujaDate: enquiry?.pujaDate?.slice(0, 10) ?? "",
    pujaTime: enquiry?.pujaTime ?? "",
    address: enquiry?.address ?? "",
    packagePrice: enquiry ? String(enquiry.packagePrice ?? (enquiry.totalAmount || "")) : "",
    tokenAmount: enquiry?.tokenAmount ? String(enquiry.tokenAmount) : "",
    source: enquiry?.source ?? "other",
    nextCallDate: enquiry?.nextCallDate?.slice(0, 16) ?? "",
    notes: enquiry?.notes ?? "",
  };
}

/** Add a new enquiry, or edit one. Mount it only while open so it starts fresh. */
export function EnquiryFormDialog({ enquiry, onClose }: { enquiry?: CrmInquiry; onClose: () => void }) {
  const [values, setValues] = useState(() => initialValues(enquiry));
  const [error, setError] = useState("");
  const sending = useRef(false);
  const createMutation = useCreateCrmInquiry();
  const updateMutation = useUpdateCrmInquiry();
  const { data: poojas } = usePoojas({ limit: ALL_RECORDS_LIMIT });
  const busy = createMutation.isPending || updateMutation.isPending;

  const field = (key: keyof ReturnType<typeof initialValues>) => ({
    id: `enquiry-${key}`,
    value: values[key],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value })),
  });

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const phone = values.phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!values.clientName.trim()) return setError("Enter the customer's name");
    if (phone.length !== 10) return setError("Enter a 10-digit mobile number");
    if (!values.pujaName.trim()) return setError("Enter the puja they are asking about");
    if (Number(values.packagePrice) < 0 || Number(values.tokenAmount) < 0) return setError("Amounts can't be negative");
    if (sending.current) return;
    sending.current = true;
    setError("");

    const payload: Record<string, unknown> = {
      clientName: values.clientName.trim(),
      phone,
      pujaName: values.pujaName.trim(),
      pujaDate: toStored(values.pujaDate),
      pujaTime: values.pujaTime || null,
      address: values.address.trim() || null,
      tokenAmount: Number(values.tokenAmount || 0),
      source: values.source,
      nextCallDate: toStored(values.nextCallDate),
      notes: values.notes.trim() || null,
    };
    if (values.packagePrice !== "") payload.packagePrice = Number(values.packagePrice);

    try {
      if (enquiry) await updateMutation.mutateAsync({ id: enquiry.id, version: enquiry.version, ...payload });
      else await createMutation.mutateAsync({ ...payload, status: "inquiry", createdAt: nowStored() });
      toast.success(enquiry ? "Enquiry updated" : "Enquiry added");
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      sending.current = false;
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{enquiry ? "Edit enquiry" : "Add enquiry"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-clientName">Customer name *</Label>
              <Input {...field("clientName")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-phone">Mobile *</Label>
              <Input inputMode="tel" {...field("phone")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="enquiry-pujaName">Puja *</Label>
              <Input list="enquiry-pujas" {...field("pujaName")} />
              <datalist id="enquiry-pujas">
                {poojas?.items.map((p) => <option key={p._id} value={p.name} />)}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-pujaDate">Puja date</Label>
              <Input type="date" {...field("pujaDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-pujaTime">Puja time</Label>
              <Input type="time" {...field("pujaTime")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-packagePrice">Quoted price (₹)</Label>
              <Input type="number" min={0} {...field("packagePrice")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-tokenAmount">Token / advance (₹)</Label>
              <Input type="number" min={0} {...field("tokenAmount")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-source">Source</Label>
              <select {...field("source")} className={selectClass}>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s === "other" ? "Phone / other" : s[0].toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enquiry-nextCallDate">Follow-up on</Label>
              <Input type="datetime-local" {...field("nextCallDate")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="enquiry-address">Address</Label>
              <Input {...field("address")} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="enquiry-notes">Remarks</Label>
              <textarea {...field("notes")} rows={3} className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none" />
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {enquiry ? "Save changes" : "Add enquiry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
