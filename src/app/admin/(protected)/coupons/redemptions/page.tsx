"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Download, Loader2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPagination, serialNumber } from "@/features/admin/components/admin-pagination";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { DateFilter, EMPTY_DATE_FILTER } from "@/features/admin/components/date-filter";
import { dateRangeFor } from "@/features/admin/lib/date-presets";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";
import { PLATFORM_LABELS, downloadRedemptionsCsv, useCouponDashboard, useCoupons, useRedemptions } from "@/features/admin/api/use-coupons";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const selectClass = "h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none";

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-secondary">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function CouponUsagePage() {
  const [dates, setDates] = useState(EMPTY_DATE_FILTER);
  const [code, setCode] = useState("");
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState("redeemed");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const range = dateRangeFor(dates.preset, dates.from, dates.to);
  const params = { code: code || undefined, platform: platform || undefined, status: status || undefined, search: search.trim() || undefined, ...range };
  const { data: coupons } = useCoupons();
  const { data: dash } = useCouponDashboard(range);
  const { data, isLoading } = useRedemptions({ ...params, page });
  const reset = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await downloadRedemptionsCsv(params);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not export"));
    } finally {
      setExporting(false);
    }
  };

  const app = dash?.appOffer;
  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-2" asChild>
        <Link href="/admin/coupons">
          <ArrowLeft /> Back to coupons
        </Link>
      </Button>
      <AdminPageHeader title="Coupon usage & analytics" description="Counts cover paid bookings that used a coupon, for the dates chosen below." />

      <div className="mb-4 flex flex-wrap gap-2">
        <DateFilter value={dates} onChange={reset(setDates)} />
      </div>

      {dash ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Total coupons" value={dash.coupons.total} />
            <Stat label="Active coupons" value={dash.coupons.active} />
            <Stat label="Expired coupons" value={dash.coupons.expired} />
            <Stat label="Redemptions" value={dash.redemptions.total} hint={`${rupees(dash.redemptions.discountGiven)} given as discount`} />
            <Stat label="Website coupon use" value={dash.byPlatform.website.redemptions} hint={rupees(dash.byPlatform.website.discount)} />
            <Stat label="Android app coupon use" value={dash.byPlatform.android.redemptions} hint={rupees(dash.byPlatform.android.discount)} />
            <Stat label="iOS app coupon use" value={dash.byPlatform.ios.redemptions} hint={rupees(dash.byPlatform.ios.discount)} />
            <Stat label={`${app?.code ?? "App offer"} redemptions`} value={app?.redemptions ?? 0} hint={app?.code ? undefined : "No app offer set"} />
          </div>

          <h2 className="mb-2 font-heading text-base font-bold text-secondary">App offer</h2>
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Customers who booked in the app" value={app?.appCustomersWhoBooked ?? 0} hint="Registrations by first app booking" />
            <Stat label="App bookings (all)" value={app?.appBookings ?? 0} />
            <Stat label="Paid app bookings" value={app?.paidAppBookings ?? 0} hint={`Android ${app?.androidBookings ?? 0} · iOS ${app?.iosBookings ?? 0} · Website ${app?.websiteBookings ?? 0}`} />
            <Stat label="App booking revenue" value={rupees(app?.appRevenue ?? 0)} />
            <Stat label="Offer conversion" value={`${app?.conversionRate ?? 0}%`} hint="Paid app bookings that used the offer" />
          </div>
        </>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Customer / mobile / booking ID" className="w-64 pl-8" value={search} onChange={(e) => reset(setSearch)(e.target.value)} />
        </div>
        <select aria-label="Coupon" className={selectClass} value={code} onChange={(e) => reset(setCode)(e.target.value)}>
          <option value="">All coupons</option>
          {coupons?.map((c) => (
            <option key={c._id} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
        <select aria-label="Platform" className={selectClass} value={platform} onChange={(e) => reset(setPlatform)(e.target.value)}>
          <option value="">All platforms</option>
          {Object.entries(PLATFORM_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select aria-label="Redemption" className={selectClass} value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
          <option value="redeemed">Used (paid)</option>
          <option value="reserved">Held (awaiting payment)</option>
          <option value="released">Released</option>
          <option value="">All</option>
        </select>
        <Button variant="outline" onClick={onExport} disabled={exporting}>
          {exporting ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
        </Button>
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
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Coupon</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Booking amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground">
                        No redemptions found.
                      </TableCell>
                    </TableRow>
                  )}
                  {data?.items.map((r, index) => (
                    <TableRow key={r._id}>
                      <TableCell className="text-muted-foreground">{serialNumber(page, index, data?.limit)}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{new Date(r.redeemedAt ?? r.createdAt).toLocaleDateString("en-IN")}</TableCell>
                      <TableCell>
                        <div className="font-medium capitalize">{r.customerName ?? "—"}</div>
                        <div className="text-xs text-muted-foreground">{r.customerMobile}</div>
                      </TableCell>
                      <TableCell className="font-medium">{r.couponCode}</TableCell>
                      <TableCell>
                        <Link href={`/admin/bookings/${r.booking}`} className="text-primary">
                          {r.bookingId ?? "—"}
                        </Link>
                        <div className="text-xs capitalize text-muted-foreground">{r.paymentStatus?.replace("_", " ")}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{PLATFORM_LABELS[r.platform]}</TableCell>
                      <TableCell>{rupees(r.discountAmount)}</TableCell>
                      <TableCell>{rupees(r.bookingAmount)}</TableCell>
                      <TableCell>
                        <Badge variant={r.status === "redeemed" ? "default" : "outline"}>{r.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <AdminPagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
