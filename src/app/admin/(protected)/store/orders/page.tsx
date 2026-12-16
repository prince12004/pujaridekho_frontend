"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPagination, serialNumber } from "@/features/admin/components/admin-pagination";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { useStoreOrders, useUpdateStoreOrder, type StoreOrder } from "@/features/admin/api/use-store";

const STATUSES = ["PLACED", "PAID", "READY_FOR_PICKUP", "COLLECTED", "CANCELLED"];
const label = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

function statusBadge(status: string) {
  if (status === "CANCELLED") return <Badge variant="destructive">{label(status)}</Badge>;
  if (status === "COLLECTED") return <Badge>{label(status)}</Badge>;
  return <Badge variant="outline">{label(status)}</Badge>;
}

function paymentText(o: StoreOrder) {
  if (o.payment_status === "refund_pending") return "Refund pending";
  if (o.payment_status === "refunded") return "Refunded";
  if (o.payment_status === "paid") return o.payment_method === "PAY_AT_SHOP" ? "Paid at shop" : "Paid online";
  return o.payment_method === "PAY_AT_SHOP" ? "Pay at shop" : "Unpaid (online)";
}

export default function StoreOrdersPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useStoreOrders({ status: status || undefined, page });
  const update = useUpdateStoreOrder();

  const run = async (id: string, input: { status?: string; payment_status?: "refunded" }, ok: string) => {
    try {
      await update.mutateAsync({ id, input });
      toast.success(ok);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <AdminPageHeader title="Store Orders" description="Pandit orders, all picked up at a partner shop. The shop marks an order collected when it enters the pickup code." />

      <div className="mb-4">
        <select
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">S.No</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Pandit</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pickup code</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.data.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground">
                        No orders yet.
                      </TableCell>
                    </TableRow>
                  )}
                  {data?.data.map((o, index) => {
                    const canReady = (o.status === "PLACED" || o.status === "PAID") && (o.payment_method === "PAY_AT_SHOP" || o.payment_status === "paid");
                    const canCancel = ["PLACED", "PAID", "READY_FOR_PICKUP"].includes(o.status);
                    return (
                      <TableRow key={o.id}>
                        <TableCell className="text-muted-foreground">{serialNumber(page, index, 20)}</TableCell>
                        <TableCell className="font-medium">
                          {o.id}
                          <div className="text-xs font-normal text-muted-foreground">{new Date(o.created_at).toLocaleDateString("en-IN")}</div>
                        </TableCell>
                        <TableCell>
                          {o.pandit_name ?? "—"}
                          <div className="text-xs text-muted-foreground">{o.pandit_mobile}</div>
                        </TableCell>
                        <TableCell className="max-w-56 text-sm text-muted-foreground">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</TableCell>
                        <TableCell>₹{o.total.toLocaleString("en-IN")}</TableCell>
                        <TableCell className="text-sm">{paymentText(o)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            {statusBadge(o.status)}
                            {o.stock_shortfall && (
                              <span className="flex items-center gap-1 text-xs text-destructive" title="Paid, but the stock had run out before the payment came in">
                                <TriangleAlert className="size-3" /> Stock ran short
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{o.redemption_code ?? "—"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {canReady && (
                              <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => run(o.id, { status: "READY_FOR_PICKUP" }, "Marked ready for pickup")}>
                                Ready for pickup
                              </Button>
                            )}
                            {o.status === "READY_FOR_PICKUP" && (
                              <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => run(o.id, { status: "COLLECTED" }, "Marked collected")}>
                                Mark collected
                              </Button>
                            )}
                            {o.payment_status === "refund_pending" && (
                              <Button
                                size="sm"
                                disabled={update.isPending}
                                onClick={() => confirm(`Mark the refund of ₹${o.total.toLocaleString("en-IN")} for ${o.id} as done? Do this after you have refunded it in PayU.`) && run(o.id, { payment_status: "refunded" }, "Refund marked as done")}
                              >
                                Refund done
                              </Button>
                            )}
                            {canCancel && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={update.isPending}
                                onClick={() => confirm(`Cancel order ${o.id}? Its stock goes back on sale.`) && run(o.id, { status: "CANCELLED" }, "Order cancelled")}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <AdminPagination page={page} totalPages={data?.total_pages ?? 1} total={data?.data.length ?? 0} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
