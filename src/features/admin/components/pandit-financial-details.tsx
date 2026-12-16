"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/features/account/lib/format";
import {
  usePanditCollectionLedger,
  useRecordCollectionSettlement,
} from "@/features/admin/api/use-pandit-collections";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const summaryLabels = [
  ["totalPayable", "Completed puja amount"],
  ["collectedByPandit", "Collected from customers"],
  ["reportedByPandit", "Reported by pandit"],
  ["settledWithAdmin", "Received by admin"],
  ["onlineCollected", "Online collection"],
  ["offlineCollected", "Cash / offline collection"],
  ["adminCommission", "Admin commission"],
  ["panditShare", "Pandit's share"],
  ["remainingPending", "Pending settlement"],
] as const;

export function PanditFinancialDetails({ panditId }: { panditId: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("upi");
  const [transactionRef, setTransactionRef] = useState("");
  const [remarks, setRemarks] = useState("");
  const [settlementDate, setSettlementDate] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
  const [idempotencyKey, setIdempotencyKey] = useState<string>();
  const { data, isLoading, isError } = usePanditCollectionLedger(panditId, { page: 1, limit: 50 });
  const settlementMutation = useRecordCollectionSettlement();
  const summary = data?.summary;

  const submitSettlement = async () => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a settlement amount greater than zero.");
      return;
    }
    try {
      const requestKey = idempotencyKey ?? crypto.randomUUID();
      setIdempotencyKey(requestKey);
      await settlementMutation.mutateAsync({
        panditId,
        amount: numericAmount,
        method,
        transactionRef: transactionRef.trim() || undefined,
        remarks: remarks.trim() || undefined,
        settlementDate,
        idempotencyKey: requestKey,
      });
      toast.success("Settlement recorded and allocated to pending bookings.");
      setDialogOpen(false);
      setAmount("");
      setTransactionRef("");
      setRemarks("");
      setIdempotencyKey(undefined);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not record settlement."));
    }
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Pandit Financial Details</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Completed bookings, direct customer collections, and admin settlements.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline"><Link href={`/admin/collections/pandits?panditId=${panditId}`}>Full ledger</Link></Button>
          <Button size="sm" disabled={!summary?.remainingPending} onClick={() => { setAmount(String(summary?.remainingPending ?? "")); setDialogOpen(true); }}>
            <Wallet className="mr-2 size-4" /> Record settlement
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
        ) : isError || !data ? (
          <p className="text-sm text-destructive">Could not load financial details. Check finance permissions.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summaryLabels.map(([key, label]) => (
                <div key={key} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className={`mt-1 font-heading text-lg font-bold ${key === "remainingPending" && (summary?.[key] ?? 0) > 0 ? "text-destructive" : "text-secondary dark:text-brand-gold-soft"}`}>
                    {formatCurrency(summary?.[key])}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Completed puja collections</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">S.No</TableHead>
                    <TableHead>Puja / booking</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Online</TableHead>
                    <TableHead>Platform online</TableHead>
                    <TableHead>Cash / offline</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Settled</TableHead>
                    <TableHead>Pending</TableHead>
                    <TableHead>Payment status</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.bookings.items.map((row, index) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="max-w-56">
                        <p className="truncate font-medium">{row.pujaName}</p>
                        <p className="text-xs text-muted-foreground">{row.bookingId}</p>
                      </TableCell>
                      <TableCell>{row.customerName}</TableCell>
                      <TableCell>{new Date(row.completedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
                      <TableCell>{formatCurrency(row.totalAmount)}</TableCell>
                      <TableCell>{formatCurrency(row.onlineAmount)}</TableCell>
                      <TableCell>{formatCurrency(row.platformOnlineAmount)}</TableCell>
                      <TableCell>{formatCurrency(row.offlineAmount)}</TableCell>
                      <TableCell>{formatCurrency(row.submittedToAdmin)}</TableCell>
                      <TableCell>{formatCurrency(row.settledAmount)}</TableCell>
                      <TableCell>{formatCurrency(row.pendingAmount)}</TableCell>
                      <TableCell className="capitalize">{row.paymentStatus}</TableCell>
                      <TableCell>
                        <Badge variant={row.settlementStatus === "settled" ? "default" : row.settlementStatus === "pending" ? "destructive" : "outline"}>
                          {row.settlementStatus.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.bookings.items.length === 0 && <TableRow><TableCell colSpan={13} className="py-6 text-center text-muted-foreground">No completed bookings.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Settlement history</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">S.No</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Mode</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Booking allocations</TableHead>
                    <TableHead>Recorded by</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.settlements.items.map((settlement, index) => (
                    <TableRow key={settlement.id}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell>{new Date(settlement.paidAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
                      <TableCell className="font-semibold">{formatCurrency(settlement.amount)}</TableCell>
                      <TableCell className="capitalize">{settlement.method.replace(/_/g, " ")}</TableCell>
                      <TableCell>{settlement.transactionRef || "—"}</TableCell>
                      <TableCell className="max-w-56 truncate">
                        {settlement.bookings.map((booking) => `${booking.bookingId} (${formatCurrency(booking.amount)})`).join(", ") || "—"}
                      </TableCell>
                      <TableCell>{settlement.recordedBy || "Pandit app"}</TableCell>
                      <TableCell className="max-w-48 truncate">{settlement.remarks || "—"}</TableCell>
                    </TableRow>
                  ))}
                  {data.settlements.items.length === 0 && <TableRow><TableCell colSpan={8} className="py-6 text-center text-muted-foreground">No settlements recorded.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record settlement</DialogTitle>
            <DialogDescription>
              This records money received by the admin and allocates it oldest-pending-booking first. Repeated submissions are protected by a unique request key.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="settlement-amount">Settlement amount</Label>
              <Input id="settlement-amount" type="number" min="0.01" step="0.01" max={summary?.remainingPending} value={amount} onChange={(event) => { setIdempotencyKey(undefined); setAmount(event.target.value); }} />
              <p className="text-xs text-muted-foreground">Outstanding: {formatCurrency(summary?.remainingPending)}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settlement-date">Settlement date</Label>
              <Input id="settlement-date" type="date" value={settlementDate} onChange={(event) => { setIdempotencyKey(undefined); setSettlementDate(event.target.value); }} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settlement-mode">Payment mode</Label>
              <select id="settlement-mode" value={method} onChange={(event) => { setIdempotencyKey(undefined); setMethod(event.target.value); }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="net_banking">Net banking</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settlement-reference">Transaction / reference ID</Label>
              <Input id="settlement-reference" value={transactionRef} onChange={(event) => { setIdempotencyKey(undefined); setTransactionRef(event.target.value); }} maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settlement-remarks">Remarks</Label>
              <Input id="settlement-remarks" value={remarks} onChange={(event) => { setIdempotencyKey(undefined); setRemarks(event.target.value); }} maxLength={500} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="button" disabled={settlementMutation.isPending || !summary?.remainingPending} onClick={() => void submitSettlement()}>
              {settlementMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              Confirm settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
