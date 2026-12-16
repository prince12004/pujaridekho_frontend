"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import {
  downloadCollectionReport,
  useCollectionBookings,
  useCollectionOverview,
  useCollectionSettlements,
  type CollectionBooking,
  type CollectionFilters,
  type CollectionPanditSummary,
  type CollectionSettlement,
  type CollectionSummary,
} from "@/features/admin/api/use-pandit-collections";
import { formatCurrency } from "@/features/account/lib/format";

export type Section = "dashboard" | "pandits" | "pujas" | "online" | "offline" | "settlements";

const SECTION_LABELS: Record<Section, string> = {
  dashboard: "Collection Dashboard",
  pandits: "Pandit-wise Pending",
  pujas: "Puja-wise Collection",
  online: "Online Collection",
  offline: "Offline Collection",
  settlements: "Settlement History",
};

const SECTION_LINKS: { key: Section; href: string }[] = [
  { key: "dashboard", href: "/admin/collections" },
  { key: "pandits", href: "/admin/collections/pandits" },
  { key: "pujas", href: "/admin/collections/pujas" },
  { key: "online", href: "/admin/collections/online" },
  { key: "offline", href: "/admin/collections/offline" },
  { key: "settlements", href: "/admin/collections/settlements" },
];

const EMPTY_SUMMARY: CollectionSummary = {
  totalPayable: 0,
  collectedByPandit: 0,
  reportedByPandit: 0,
  settledWithAdmin: 0,
  onlineCollected: 0,
  platformOnlineCollected: 0,
  offlineCollected: 0,
  pendingToCollect: 0,
  panditShare: 0,
  adminCommission: 0,
  remainingPending: 0,
};

function metricCards(summary: CollectionSummary) {
  return [
    { label: "Total puja amount", value: summary.totalPayable },
    { label: "Customer payments recorded", value: summary.collectedByPandit },
    { label: "Reported by pandits", value: summary.reportedByPandit },
    { label: "Received online", value: summary.onlineCollected },
    { label: "Online via platform", value: summary.platformOnlineCollected },
    { label: "Received cash / offline", value: summary.offlineCollected },
    { label: "Settled with admin", value: summary.settledWithAdmin },
    { label: "Pending settlement", value: summary.remainingPending },
    { label: "Admin commission", value: summary.adminCommission },
  ];
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === "settled" ? "default" : status === "pending" ? "destructive" : "outline";
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
}

function Filters({
  values,
  onChange,
  onClear,
  includePuja,
  includePaymentType,
  includeStatus,
}: {
  values: CollectionFilters;
  onChange: (key: keyof CollectionFilters, value: string) => void;
  onClear: () => void;
  includePuja: boolean;
  includePaymentType: boolean;
  includeStatus: boolean;
}) {
  const inputClass = "h-9 min-w-36";
  return (
    <Card>
      <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Input aria-label="Pandit name" className={inputClass} placeholder="Pandit name" value={values.panditName ?? ""} onChange={(e) => onChange("panditName", e.target.value)} />
        {includePuja && <Input aria-label="Puja or service" className={inputClass} placeholder="Puja / service" value={values.pujaName ?? ""} onChange={(e) => onChange("pujaName", e.target.value)} />}
        <Input aria-label="Booking ID" className={inputClass} placeholder="Booking ID" value={values.bookingId ?? ""} onChange={(e) => onChange("bookingId", e.target.value)} />
        <Input aria-label="From date" className={inputClass} type="date" value={values.from ?? ""} onChange={(e) => onChange("from", e.target.value)} />
        <Input aria-label="To date" className={inputClass} type="date" value={values.to ?? ""} onChange={(e) => onChange("to", e.target.value)} />
        {includePaymentType && (
          <select
            aria-label="Payment type"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={values.paymentType ?? "all"}
            onChange={(e) => onChange("paymentType", e.target.value)}
          >
            <option value="all">All payment types</option>
            <option value="online">Online</option>
            <option value="offline">Cash / offline</option>
          </select>
        )}
        {includeStatus && (
          <select
            aria-label="Settlement status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={values.status ?? "all"}
            onChange={(e) => onChange("status", e.target.value)}
          >
            <option value="all">All settlement statuses</option>
            <option value="pending">Pending</option>
            <option value="partially_settled">Partially settled</option>
            <option value="settled">Settled</option>
          </select>
        )}
        <div className="flex items-center gap-2 xl:col-span-6">
          <Button type="button" variant="outline" size="sm" onClick={onClear}>
            <Search className="mr-2 size-4" /> Clear filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryCards({ summary }: { summary: CollectionSummary }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metricCards(summary).map((metric) => (
        <Card key={metric.label}>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{metric.label}</p>
            <p className="mt-1 font-heading text-lg font-bold text-secondary dark:text-brand-gold-soft">
              {formatCurrency(metric.value)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function PanditTable({ rows }: { rows: CollectionPanditSummary[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-14">S.No</TableHead>
          <TableHead>Pandit</TableHead>
          <TableHead>Bookings</TableHead>
          <TableHead>Completed pujas</TableHead>
          <TableHead>Payable</TableHead>
          <TableHead>Collected</TableHead>
          <TableHead>Submitted</TableHead>
          <TableHead>Settled</TableHead>
          <TableHead>Pending</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={row.panditId}>
            <TableCell className="text-muted-foreground">{index + 1}</TableCell>
            <TableCell>
              <p className="font-medium">{row.panditName}</p>
              <p className="text-xs text-muted-foreground">{row.mobile}</p>
            </TableCell>
            <TableCell>{row.bookingCount}</TableCell>
            <TableCell>{row.pujaCount}</TableCell>
            <TableCell>{formatCurrency(row.totalPayable)}</TableCell>
            <TableCell>{formatCurrency(row.collectedByPandit)}</TableCell>
            <TableCell>{formatCurrency(row.reportedByPandit)}</TableCell>
            <TableCell>{formatCurrency(row.settledWithAdmin)}</TableCell>
            <TableCell className="font-semibold text-destructive">{formatCurrency(row.remainingPending)}</TableCell>
            <TableCell>
              <Button asChild size="sm" variant="outline">
                <Link href={`/admin/pandits/${row.panditId}`}>Financial details</Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
        {rows.length === 0 && <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">No completed puja collections match these filters.</TableCell></TableRow>}
      </TableBody>
    </Table>
  );
}

function BookingTable({ rows, start }: { rows: CollectionBooking[]; start: number }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-14">S.No</TableHead>
          <TableHead>Pandit</TableHead>
          <TableHead>Puja / service</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead>Booking ID</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Booking date</TableHead>
          <TableHead>Completed</TableHead>
          <TableHead>Puja amount</TableHead>
          <TableHead>Online</TableHead>
          <TableHead>Platform online</TableHead>
          <TableHead>Pandit-reported online</TableHead>
          <TableHead>Cash / offline</TableHead>
          <TableHead>Admin commission</TableHead>
          <TableHead>Pandit share</TableHead>
          <TableHead>Reported</TableHead>
          <TableHead>Submitted</TableHead>
          <TableHead>Settled</TableHead>
          <TableHead>Pending</TableHead>
          <TableHead>Payment status</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={row.id}>
            <TableCell className="text-muted-foreground">{start + index + 1}</TableCell>
            <TableCell>{row.panditName}</TableCell>
            <TableCell className="max-w-48 truncate">{row.pujaName}</TableCell>
            <TableCell>{row.quantity}</TableCell>
            <TableCell>{row.bookingId}</TableCell>
            <TableCell>{row.customerName}</TableCell>
            <TableCell>{new Date(row.bookingDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
            <TableCell>{new Date(row.completedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
            <TableCell>{formatCurrency(row.totalAmount)}</TableCell>
            <TableCell>{formatCurrency(row.onlineAmount)}</TableCell>
            <TableCell>{formatCurrency(row.platformOnlineAmount)}</TableCell>
            <TableCell>{formatCurrency(row.panditOnlineReported)}</TableCell>
            <TableCell>{formatCurrency(row.offlineAmount)}</TableCell>
            <TableCell>{formatCurrency(row.commission)}</TableCell>
            <TableCell>{formatCurrency(row.panditShare)}</TableCell>
            <TableCell>{formatCurrency(row.reportedAmount)}</TableCell>
            <TableCell>{formatCurrency(row.submittedToAdmin)}</TableCell>
            <TableCell>{formatCurrency(row.settledAmount)}</TableCell>
            <TableCell>{formatCurrency(row.pendingAmount)}</TableCell>
            <TableCell className="capitalize">{row.paymentStatus}</TableCell>
            <TableCell><StatusBadge status={row.settlementStatus} /></TableCell>
          </TableRow>
        ))}
        {rows.length === 0 && <TableRow><TableCell colSpan={21} className="py-8 text-center text-muted-foreground">No completed puja collections match these filters.</TableCell></TableRow>}
      </TableBody>
    </Table>
  );
}

function SettlementTable({ rows, start }: { rows: CollectionSettlement[]; start: number }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-14">S.No</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Pandit</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Mode</TableHead>
          <TableHead>Reference</TableHead>
          <TableHead>Bookings</TableHead>
          <TableHead>Recorded via</TableHead>
          <TableHead>Recorded by</TableHead>
          <TableHead>Remarks</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={row.id}>
            <TableCell className="text-muted-foreground">{start + index + 1}</TableCell>
            <TableCell>{new Date(row.paidAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
            <TableCell>{row.panditName}</TableCell>
            <TableCell className="font-semibold">{formatCurrency(row.amount)}</TableCell>
            <TableCell className="capitalize">{row.method.replace(/_/g, " ")}</TableCell>
            <TableCell>{row.transactionRef || "—"}</TableCell>
            <TableCell className="max-w-56 truncate">{row.bookings.map((booking) => booking.bookingId).join(", ") || "—"}</TableCell>
            <TableCell className="capitalize">{row.source.replace(/_/g, " ")}</TableCell>
            <TableCell>{row.recordedBy || "Pandit app"}</TableCell>
            <TableCell className="max-w-56 truncate">{row.remarks || "—"}</TableCell>
          </TableRow>
        ))}
        {rows.length === 0 && <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">No settlements found.</TableCell></TableRow>}
      </TableBody>
    </Table>
  );
}

export function CollectionWorkspace({ section, initialPanditId }: { section: Section; initialPanditId?: string }) {
  const [filters, setFilters] = useState<CollectionFilters>(() => ({
    page: 1,
    limit: 25,
    status: "all",
    panditId: initialPanditId || undefined,
  }));
  const query = useMemo<CollectionFilters>(
    () => ({ ...filters, view: section === "online" || section === "offline" || section === "settlements" ? section : "all" }),
    [filters, section],
  );
  const isOverview = section === "dashboard" || section === "pandits";
  const overview = useCollectionOverview(query, isOverview);
  const bookings = useCollectionBookings(query, !isOverview && section !== "settlements");
  const settlements = useCollectionSettlements(query, section === "settlements");
  const activePage = section === "settlements" ? settlements.data : bookings.data;
  const summary = isOverview ? overview.data?.summary : bookings.data?.summary ?? EMPTY_SUMMARY;
  const loading = isOverview ? overview.isLoading : section === "settlements" ? settlements.isLoading : bookings.isLoading;
  const error = isOverview ? overview.isError : section === "settlements" ? settlements.isError : bookings.isError;

  const changeFilter = (key: keyof CollectionFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value || undefined, page: 1 }));
  };
  const clearFilters = () => setFilters({ page: 1, limit: 25, status: "all" });
  const download = async (format: "xls" | "pdf") => {
    try {
      await downloadCollectionReport({
        ...query,
        view: section === "online" || section === "offline" || section === "settlements" ? section : "all",
      }, format);
    } catch {
      toast.error("Could not export this collection report.");
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={SECTION_LABELS[section]}
        description="Live collection and settlement ledger based on completed bookings, gateway payments, and recorded settlements."
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => void download("xls")}><Download className="mr-2 size-4" /> Excel</Button>
            <Button type="button" variant="outline" onClick={() => void download("pdf")}><Download className="mr-2 size-4" /> PDF</Button>
          </>
        }
      />

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Collection pages">
        {SECTION_LINKS.map((item) => (
          <Button key={item.key} asChild size="sm" variant={section === item.key ? "default" : "outline"} className="shrink-0">
            <Link href={item.href}>{SECTION_LABELS[item.key]}</Link>
          </Button>
        ))}
      </nav>

      <Filters
        values={filters}
        onChange={changeFilter}
        onClear={clearFilters}
        includePuja={!isOverview && section !== "settlements"}
        includePaymentType={!isOverview && section !== "online" && section !== "offline"}
        includeStatus={section !== "settlements"}
      />

      {summary && <SummaryCards summary={summary} />}
      {loading ? (
        <div className="flex h-40 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
      ) : error ? (
        <p className="text-sm text-destructive">Could not load collection data. Check your finance permissions and API connection.</p>
      ) : (
        <Card>
          <CardContent className="p-0">
            {isOverview ? (
              <PanditTable rows={overview.data?.pandits ?? []} />
            ) : section === "settlements" ? (
              <SettlementTable rows={settlements.data?.items ?? []} start={((filters.page ?? 1) - 1) * (filters.limit ?? 25)} />
            ) : (
              <BookingTable rows={bookings.data?.items ?? []} start={((filters.page ?? 1) - 1) * (filters.limit ?? 25)} />
            )}
          </CardContent>
          {activePage && (
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
              <span>{activePage.total} records · Page {activePage.page} of {activePage.totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={activePage.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: Math.max(1, (current.page ?? 1) - 1) }))}>Previous</Button>
                <Button size="sm" variant="outline" disabled={activePage.page >= activePage.totalPages} onClick={() => setFilters((current) => ({ ...current, page: (current.page ?? 1) + 1 }))}>Next</Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export function CollectionSummaryCards({ summary }: { summary?: CollectionSummary }) {
  return <SummaryCards summary={summary ?? EMPTY_SUMMARY} />;
}
