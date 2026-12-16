"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BarChart3, Loader2, Pencil, Plus, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader } from "@/features/admin/components/page-header";
import { DeleteRecordButton } from "@/features/admin/components/delete-record-button";
import { PLATFORM_LABELS, useCoupons, useCreateCoupon, useUpdateCoupon, type Coupon, type CouponPlatform } from "@/features/admin/api/use-coupons";
import { usePoojaCategories } from "@/features/admin/api/use-pooja-categories";
import { adminApiClient } from "@/lib/admin-api-client";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const selectClass = "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none";
const COMPONENT_LABELS = { total: "Whole booking", pandit: "Pandit fee only", samagri: "Samagri only" } as const;

interface FormState {
  code: string;
  description: string;
  type: Coupon["type"];
  component: Coupon["component"];
  value: string;
  minOrderValue: string;
  maxDiscount: string;
  validFrom: string;
  validTo: string;
  usageLimit: string;
  perUserLimit: string;
  firstBookingOnly: boolean;
  platforms: CouponPlatform[];
  categories: string[];
  status: Coupon["status"];
  isAppOffer: boolean;
}

const EMPTY: FormState = {
  code: "", description: "", type: "flat", component: "total", value: "", minOrderValue: "", maxDiscount: "", validFrom: "", validTo: "",
  usageLimit: "", perUserLimit: "", firstBookingOnly: false, platforms: [], categories: [], status: "active", isAppOffer: false,
};

const day = (v?: string) => (v ? v.slice(0, 10) : "");
const toForm = (c: Coupon): FormState => ({
  code: c.code, description: c.description ?? "", type: c.type, component: c.component, value: String(c.value ?? ""),
  minOrderValue: c.minOrderValue ? String(c.minOrderValue) : "", maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "",
  validFrom: day(c.validFrom), validTo: day(c.validTo), usageLimit: c.usageLimit ? String(c.usageLimit) : "",
  perUserLimit: c.perUserLimit ? String(c.perUserLimit) : "", firstBookingOnly: c.firstBookingOnly, platforms: c.platforms ?? [],
  categories: c.categories ?? [], status: c.status, isAppOffer: c.isAppOffer,
});

function describe(c: Coupon) {
  const what = c.type === "full" ? "100% off" : c.type === "percentage" ? `${c.value}% off` : `₹${c.value} off`;
  return `${what} · ${COMPONENT_LABELS[c.component]}`;
}

export default function CouponsPage() {
  const { data: coupons, isLoading } = useCoupons();
  const { data: categories } = usePoojaCategories();
  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState("");

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const toggle = <T extends string>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const busy = createMutation.isPending || updateMutation.isPending;

  const generate = async () => {
    try {
      const res = await adminApiClient.get<{ data: { code: string } }>("/coupons/generate-code");
      set("code", res.data.data.code);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const value = Number(form.value || 0);
    if (form.code.trim().length < 3) return setError("Enter a code (at least 3 characters) or press Generate");
    if (form.type !== "full" && !(value > 0)) return setError("Enter the discount value");
    if (form.type === "percentage" && value > 100) return setError("A percentage can't be more than 100");
    if (form.validFrom && form.validTo && form.validTo < form.validFrom) return setError("The expiry date is before the start date");
    setError("");

    const input = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || undefined,
      type: form.type,
      value: form.type === "full" ? 0 : value,
      component: form.component,
      minOrderValue: form.minOrderValue === "" ? 0 : Number(form.minOrderValue),
      maxDiscount: form.maxDiscount === "" ? null : Number(form.maxDiscount),
      applicableTo: "poojas",
      platforms: form.platforms,
      categories: form.categories,
      firstBookingOnly: form.firstBookingOnly,
      validFrom: form.validFrom || null,
      validTo: form.validTo ? `${form.validTo}T23:59:59.000+05:30` : null,
      usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      perUserLimit: form.perUserLimit === "" ? null : Number(form.perUserLimit),
      status: form.status,
      isAppOffer: form.isAppOffer,
    };
    try {
      if (editing) await updateMutation.mutateAsync({ id: editing._id, input });
      else await createMutation.mutateAsync(input);
      toast.success(editing ? "Coupon updated" : "Coupon created");
      setForm(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (c: Coupon) => {
    try {
      await updateMutation.mutateAsync({ id: c._id, input: { status: c.status === "active" ? "inactive" : "active" } });
      toast.success(c.status === "active" ? "Coupon deactivated" : "Coupon activated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        description="Pandit-fee, samagri and app-offer coupons for puja bookings. Everything here applies to the website and the app."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/admin/coupons/redemptions">
                <BarChart3 /> Usage & Analytics
              </Link>
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setForm(EMPTY);
                setError("");
              }}
            >
              <Plus /> Add Coupon
            </Button>
          </>
        }
      />

      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">S.No</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Where</TableHead>
                  <TableHead>Rules</TableHead>
                  <TableHead>Used</TableHead>
                  <TableHead>Valid till</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      No coupons yet.
                    </TableCell>
                  </TableRow>
                )}
                {coupons?.map((c, index) => {
                  const expired = c.validTo && new Date(c.validTo) < new Date();
                  return (
                    <TableRow key={c._id}>
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell>
                        <div className="font-medium">{c.code}</div>
                        {c.isAppOffer ? <Badge variant="secondary">App offer</Badge> : null}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{describe(c)}</TableCell>
                      <TableCell className="text-muted-foreground">{c.platforms.length ? c.platforms.map((p) => PLATFORM_LABELS[p]).join(", ") : "All"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {[c.firstBookingOnly && "First booking", c.perUserLimit && `${c.perUserLimit} per customer`, c.minOrderValue ? `Min ₹${c.minOrderValue}` : null, c.categories.length ? `${c.categories.length} categories` : null].filter(Boolean).join(" · ") || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.usedCount}
                        {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                        {c.reservedCount ? <span className="text-xs"> (+{c.reservedCount} pending)</span> : null}
                      </TableCell>
                      <TableCell className={expired ? "text-destructive" : "text-muted-foreground"}>{c.validTo ? new Date(c.validTo).toLocaleDateString("en-IN") : "No expiry"}</TableCell>
                      <TableCell>
                        <Badge variant={c.status === "active" && !expired ? "default" : "outline"}>{expired ? "expired" : c.status}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button variant="ghost" size="sm" onClick={() => toggleStatus(c)} disabled={updateMutation.isPending}>
                          {c.status === "active" ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${c.code}`}
                          onClick={() => {
                            setEditing(c);
                            setForm(toForm(c));
                            setError("");
                          }}
                        >
                          <Pencil />
                        </Button>
                        <DeleteRecordButton path={`/coupons/${c._id}`} name={`the coupon ${c.code}`} note="A coupon that has been used can't be deleted; deactivate it instead." />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {form ? (
        <Dialog open onOpenChange={(open) => !open && setForm(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? `Edit ${editing.code}` : "New Coupon"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="c-code">Coupon code *</Label>
                  <div className="flex gap-2">
                    <Input id="c-code" value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} className="uppercase" />
                    <Button type="button" variant="outline" onClick={generate} title="Generate a unique code">
                      <Wand2 />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-status">Status</Label>
                  <select id="c-status" value={form.status} onChange={(e) => set("status", e.target.value as Coupon["status"])} className={selectClass}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="c-desc">Description (shown to customers)</Label>
                  <Input id="c-desc" value={form.description} onChange={(e) => set("description", e.target.value)} />
                </div>
              </div>

              <fieldset className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-3">
                <legend className="px-1 text-xs font-bold uppercase text-muted-foreground">Discount</legend>
                <div className="space-y-1.5">
                  <Label htmlFor="c-component">Takes money off</Label>
                  <select id="c-component" value={form.component} onChange={(e) => set("component", e.target.value as Coupon["component"])} className={selectClass}>
                    {Object.entries(COMPONENT_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-type">Discount type</Label>
                  <select id="c-type" value={form.type} onChange={(e) => set("type", e.target.value as Coupon["type"])} className={selectClass}>
                    <option value="flat">Fixed amount (₹)</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="full">100% discount</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-value">{form.type === "percentage" ? "Percent" : "Amount (₹)"}</Label>
                  <Input id="c-value" type="number" min={0} disabled={form.type === "full"} value={form.type === "full" ? "" : form.value} onChange={(e) => set("value", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-min">Minimum booking (₹)</Label>
                  <Input id="c-min" type="number" min={0} value={form.minOrderValue} onChange={(e) => set("minOrderValue", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-max">Maximum discount (₹)</Label>
                  <Input id="c-max" type="number" min={0} value={form.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} />
                </div>
              </fieldset>

              <fieldset className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                <legend className="px-1 text-xs font-bold uppercase text-muted-foreground">Limits and dates</legend>
                <div className="space-y-1.5">
                  <Label htmlFor="c-from">Starts on</Label>
                  <Input id="c-from" type="date" value={form.validFrom} onChange={(e) => set("validFrom", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-to">Expires on</Label>
                  <Input id="c-to" type="date" value={form.validTo} onChange={(e) => set("validTo", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-limit">Total uses allowed</Label>
                  <Input id="c-limit" type="number" min={0} placeholder="Unlimited" value={form.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-peruser">Uses per customer</Label>
                  <Input id="c-peruser" type="number" min={0} placeholder="Unlimited" value={form.perUserLimit} onChange={(e) => set("perUserLimit", e.target.value)} />
                </div>
              </fieldset>

              <fieldset className="space-y-3 rounded-lg border border-border p-3">
                <legend className="px-1 text-xs font-bold uppercase text-muted-foreground">Who can use it</legend>
                <div className="flex flex-wrap gap-4 text-sm">
                  <span className="text-muted-foreground">Works on (none ticked = everywhere):</span>
                  {(Object.keys(PLATFORM_LABELS) as CouponPlatform[]).map((p) => (
                    <label key={p} className="flex items-center gap-1.5">
                      <input type="checkbox" checked={form.platforms.includes(p)} onChange={() => set("platforms", toggle(form.platforms, p))} />
                      {PLATFORM_LABELS[p]}
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.firstBookingOnly} onChange={(e) => set("firstBookingOnly", e.target.checked)} />
                  First-time customers only (no earlier confirmed booking)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isAppOffer} onChange={(e) => set("isAppOffer", e.target.checked)} />
                  This is the app-download offer (the website promotes it; only one coupon can be the app offer)
                </label>
                {categories && categories.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-sm text-muted-foreground">Only for these puja categories (none ticked = all):</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                      {categories.map((cat) => (
                        <label key={cat._id} className="flex items-center gap-1.5">
                          <input type="checkbox" checked={form.categories.includes(cat._id)} onChange={() => set("categories", toggle(form.categories, cat._id))} />
                          {cat.name}
                        </label>
                      ))}
                    </div>
                  </div>
                ) : null}
              </fieldset>

              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForm(null)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {editing ? "Save changes" : "Create coupon"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
