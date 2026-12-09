"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettings, useUpdateSettings, type AppPromoSettings } from "@/features/admin/api/use-settings";
import { getErrorMessage } from "@/features/admin/lib/get-error-message";

const LOCATIONS: { value: string; label: string }[] = [
  { value: "home", label: "Homepage" },
  { value: "poojas", label: "Puja listing" },
  { value: "pooja_detail", label: "Puja detail" },
  { value: "checkout", label: "Booking / checkout" },
  { value: "footer", label: "Website footer" },
  { value: "popup", label: "Mobile pop-up (once a week)" },
];
const day = (v?: string | null) => (v ? v.slice(0, 10) : "");

/** The "download the app" banner: wording, image, where it shows and when. Store links are in the Mobile App card above. */
export function AppPromoSettingsCard() {
  const { data: settings } = useSettings();
  const update = useUpdateSettings();
  const [form, setForm] = useState<AppPromoSettings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (settings?.appPromo) setForm({ ...settings.appPromo, startDate: day(settings.appPromo.startDate), endDate: day(settings.appPromo.endDate) });
  }, [settings]);
  if (!form) return null;

  const set = <K extends keyof AppPromoSettings>(key: K, value: AppPromoSettings[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const stores = settings?.app;

  const onSave = async () => {
    if (!form.title.trim() || !form.description.trim()) return setError("Add a title and a description");
    if (form.startDate && form.endDate && form.endDate < form.startDate) return setError("The end date is before the start date");
    setError("");
    try {
      await update.mutateAsync({
        appPromo: { ...form, startDate: form.startDate || null, endDate: form.endDate ? `${form.endDate}T23:59:59.000+05:30` : null },
      } as never);
      toast.success("App banner saved");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>App Offer Banner</CardTitle>
        <CardDescription>
          Promotes the app (and the app-offer coupon) on the website. It only shows when a store link is set in the Mobile App card, an app-offer coupon is active, and the dates below allow.
          {!stores?.android?.storeUrl && !stores?.ios?.storeUrl ? " No store link is set yet, so the banner is hidden." : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.enabled} onChange={(e) => set("enabled", e.target.checked)} />
          Show the banner
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="promo-title">Title</Label>
            <Input id="promo-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-image">Image link (optional)</Label>
            <Input id="promo-image" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://…" />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="promo-desc">Description</Label>
            <Input id="promo-desc" value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-gp">Google Play button text</Label>
            <Input id="promo-gp" value={form.googlePlayText} onChange={(e) => set("googlePlayText", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-as">App Store button text</Label>
            <Input id="promo-as" value={form.appStoreText} onChange={(e) => set("appStoreText", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-start">Show from</Label>
            <Input id="promo-start" type="date" value={form.startDate ?? ""} onChange={(e) => set("startDate", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-end">Show until</Label>
            <Input id="promo-end" type="date" value={form.endDate ?? ""} onChange={(e) => set("endDate", e.target.value)} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="promo-campaign">Pop-up campaign</Label>
            <div className="flex gap-2">
              <Input id="promo-campaign" value={form.campaignId} onChange={(e) => set("campaignId", e.target.value)} />
              <Button type="button" variant="outline" onClick={() => set("campaignId", String(Date.now()))}>
                Show again to everyone
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">A visitor who closes the pop-up never sees it again. Press the button and save to start a new campaign, so it shows once more to everyone.</p>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="promo-scheme">App link start (for “Open in app”)</Label>
            <Input id="promo-scheme" value={form.deepLinkScheme} onChange={(e) => set("deepLinkScheme", e.target.value)} placeholder="pujaridekho://" />
            <p className="text-xs text-muted-foreground">Leave empty until the app team confirms the link the app opens. Puja pages then try the app first and fall back to the store.</p>
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-medium">Where it shows</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {LOCATIONS.map((l) => (
              <label key={l.value} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.locations.includes(l.value)}
                  onChange={() => set("locations", form.locations.includes(l.value) ? form.locations.filter((x) => x !== l.value) : [...form.locations, l.value])}
                />
                {l.label}
              </label>
            ))}
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="button" onClick={onSave} disabled={update.isPending}>
          {update.isPending && <Loader2 className="size-4 animate-spin" />}
          Save banner
        </Button>
      </CardContent>
    </Card>
  );
}
