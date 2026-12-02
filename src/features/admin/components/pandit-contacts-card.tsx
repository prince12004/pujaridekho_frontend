"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, Phone, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { downloadPanditContactsCsv, usePanditContacts } from "@/features/admin/api/use-pandits";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const PAGE_SIZE = 25;

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** "9876543210" → "98765 43210" */
function formatMobile(mobile: string) {
  return mobile.length === 10 ? `${mobile.slice(0, 5)} ${mobile.slice(5)}` : mobile;
}

/**
 * Phone contacts the pandit's app uploaded (name + mobile + when). These are other people's
 * numbers: shown only to admins with the "pandit_contacts:view" permission; opening and
 * exporting the list is recorded in the audit log.
 */
export function PanditContactsCard({ panditId, panditName }: { panditId: string; panditName: string }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  // Search after a short pause, from page 1.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isFetching, error } = usePanditContacts(panditId, { page, search });
  const status = (error as { response?: { status?: number } } | null)?.response?.status;

  const onExport = async () => {
    setExporting(true);
    try {
      await downloadPanditContactsCsv(panditId);
      toast.success("Contacts exported");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not export the contacts"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Phone className="size-4" /> Phone contacts
            {data ? <Badge variant="secondary">{data.totalSaved.toLocaleString("en-IN")}</Badge> : null}
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Name and mobile number uploaded from {panditName}&apos;s phone in the Pandit app.
            {data?.lastUploadedAt ? ` Last upload: ${formatDateTime(data.lastUploadedAt)}.` : ""}
          </p>
        </div>
        {data && data.totalSaved > 0 ? (
          <Button variant="outline" size="sm" onClick={onExport} disabled={exporting}>
            {exporting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />}
            Export CSV
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {status === 403 ? (
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              You don&apos;t have permission to view pandit contacts. Ask a Super Admin to give your role the
              &quot;pandit_contacts:view&quot; permission (Admin → Roles).
            </span>
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">{getErrorMessage(error, "Could not load the contacts.")}</p>
        ) : isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : data && data.totalSaved === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No contacts uploaded yet. They arrive when the pandit allows contact access and taps Start Puja in the app.
          </p>
        ) : (
          <>
            <div className="relative mb-4 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search name or number…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search contacts"
              />
            </div>
            <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Uploaded</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No contacts match &quot;{search}&quot;.
                      </TableCell>
                    </TableRow>
                  ) : null}
                  {data?.items.map((c, i) => (
                    <TableRow key={c.id}>
                      <TableCell className="text-muted-foreground">{(data.page - 1) * PAGE_SIZE + i + 1}</TableCell>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>
                        <a href={`tel:+91${c.mobile}`} className="text-primary hover:underline">
                          +91 {formatMobile(c.mobile)}
                        </a>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDateTime(c.uploadedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <AdminPagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
